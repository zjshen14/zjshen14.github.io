---
title: "Notes on Anthropic’s ‘Building Always-On Agents’—and How We Build One Locally in agy-hq"
seoTitle: "Building Local-First Always-On Agents: Anthropic’s 5 Primitives in agy-hq"
description: "Reading Anthropic’s guide to always-on agents alongside agy-hq: how the five core primitives—event inbox, two-class timers, anti-repetition memory, unattended permissions, and a paced outbox—translate from cloud databases to a zero-dependency local workstation."
ogImage: "/images/always-on-agents-local-first-en.png"
ogImageAlt: "Building Always-On Agents, Translated to a Local Workstation: 0-token polls with a flock Event Inbox and Follow-Up timers, anti-repetition memory with reported.jsonl and progress/ handoffs, and OS sandboxing with round-trip approvals and 10/10 outbox evals."
pubDate: 2026-11-15
tags: ["ai", "agent", "architecture", "antigravity", "golang", "systems", "engineering", "productivity"]
draft: false
---

A couple of days ago, William Hu at Anthropic published [*Building always-on agents*](https://claude.com/resources/articles/building-always-on-agents)—one of the clearest systems write-ups so far on what separates a chat-triggered assistant from a stateful, proactive one.

The best line in the piece is right near the top: **an "always-on" agent is not actually always on.** That phrase describes how it feels to the user, not a model burning tokens in an infinite loop. Under the hood, a healthy proactive agent spends more than 99% of its life completely asleep at zero compute. It wakes up briefly when an event arrives, works inside a session, writes down what changed, and goes right back to sleep.

The agent loop itself is ordinary. Almost all of the real engineering lives in **five surrounding primitives** that decide *when* the agent wakes up, *what* survives between runs, and *how* its work reaches you without turning into notification spam:

1. An **Event Inbox**
2. **Timers** (`Schedules` vs. `Follow-ups`)
3. **Memory** (pointers, task progress, and a record of what was already reported)
4. **Permissions** (credential isolation and deferred approvals)
5. A paced **Outbox**

Reading Anthropic's blueprint felt like comparing field notes from two opposite ends of the deployment spectrum. Their reference architecture naturally assumes a **cloud service stack**: HTTP handlers writing into relational database tables, object storage for memory files, container sandboxes behind an external credential-injecting proxy, and background worker pools.

In **[`agy-hq`](https://github.com/zjshen14/agy-hq)**—the open-source personal assistant workspace I run daily on **Google Antigravity** ([intro post](/en/blog/introducing-agy-hq/))—I needed those exact same five guarantees, but under a very different constraint: **everything runs locally on a single Mac or Linux workstation**, compiled into one static Go binary (`./bin/hq`) with **zero external `go.mod` dependencies**, keeping every personal note, credential, and transcript inside a git-ignored `local/` vault.

Walking through the five primitives side by side shows both *why* naive cron-plus-prompt setups quietly fall apart in daily use, and how cleanly those primitives translate to plain local files, advisory locks, and lightweight OS hooks.

![Comparison of the 5 always-on agent primitives between Anthropic's cloud database/proxy blueprint and agy-hq's local-first zero-dependency workstation implementation.](/diagrams/always-on-cycle-en.svg)

*Same sleep-wake loop, opposite substrate: translating relational tables, object stores, and HTTP credential proxies into `0`-token shell prechecks, `flock`-locked local JSON queues, and native OS sandboxes.*

## 1. Event Inbox—plus `0`-token shell prechecks before an event even exists

When people wire up their first proactive agent, the most tempting shortcut is letting every trigger—a cron job, a watched folder, or a mail script—invoke the agent directly. Anthropic calls out two classic ways that breaks:

- **Competing runs:** If a file lands in a watched folder at the exact moment a scheduled check fires, two workers wake up simultaneously and clobber the same state.
- **Silent drops on crash or throttling:** If a watcher moves a file or advances its sync cursor *before* handing off to the agent, and the agent crashes mid-turn (or hits a daily quota cap), that event is lost forever.

Anthropic's answer is a relational **Event Inbox** table: handlers acknowledge quickly and append `pending` rows, at most **one active worker** processes a given inbox at a time, multiple pending messages for the same session batch into one turn, and rows are marked `done` **only after** the run completes.

In `agy-hq`, we implement that exact state machine on disk without spinning up Postgres or Redis:

- **Crash-safe `pending → leased → done` file queue:** Every trigger—dropping a PDF into `local/inbox/`, a channel watcher, a due timer, or a local Git/CI hook calling `./bin/hq events enqueue`—appends an event to `local/memory/events.json` under an ordered advisory `flock` (`local/memory/.events.lock`), with completed history rolled into `events_archive.jsonl`.
- **Per-scope single-worker leases & session batching:** The dispatcher acquires a `15`-minute lease per `scopeKey` so two `swe-pulse` or `inbox-triage` runs never overlap, merges up to `25` pending events targeting the same `sessionId` into a single prompt turn, and advances `leased → done` only after the worker exits cleanly (retrying up to `5` times on transient failures or tripped quota circuit breakers).
- **A local-first twist—`0`-token shell gatekeepers *upstream* of the inbox:** Cloud platforms receive push webhooks; a personal workstation often has to poll local Git remotes, CLI connectors, or watchlists. Waking an LLM every few minutes just to read `"0 unread"` wastes both money and prefix caches. Before a recurring watcher enqueues anything, `hq` runs a deterministic `15`-second shell/Go `precheck_cmd` and hashes its output (`stdout_sha256`). When nothing changed, the check finishes in milliseconds at **`0` LLM tokens**—while tracking `ConsecutiveErrors` separately so an expired auth token surfaces as a health warning on `hq_console.md` instead of masquerading as a quiet inbox.

## 2. Timers: recurring `Schedules` vs. agent-set `Follow-Ups`

The second distinction in Anthropic's guide is subtle and easy to miss: **not all timers are cron jobs, and timers don't belong inside the Event Inbox.**

Keeping future deadlines in a separate **Timers** store ensures the Event Inbox only holds work that is ready to execute *right now*. More importantly, timers split into two different categories:

- **Schedules** are recurring cadences configured for standing routines (such as a `7:30 AM` morning briefing or an `11:30 PM` memory pass).
- **Follow-ups** are one-shot deadlines *the agent sets for itself during a run*—for example, *"check in 25 minutes whether the staging deploy passed"* or *"check Thursday at 5pm whether the counterparty replied."*

If an agent relies only on in-memory session timers, any follow-up dies the moment an ephemeral background worker exits (or whenever the desktop app restarts overnight). In `agy-hq`, `./bin/hq timers` persists both `follow_up` and `schedule` entries in `local/memory/timers.json`:

```bash
./bin/hq timers set --in=25m --scope=deploy-check --session="$CONV_ID" \
  --title="Verify staging healthcheck" \
  --prompt="Check whether the staging deploy finished cleanly and summarize any errors."
```

Once set, the worker exits immediately and drops to `0` tokens. When `dueAt` arrives, `hq daemon` never spawns a model directly—it marks the follow-up `done` (or advances a recurring schedule's next run time) and **enqueues a standard event into `events.json`**, inheriting single-worker locking, retries, and session resumption for free.

On a personal desktop, we also found it helpful to keep scheduling ownership explicit: system-level `0`-token watchers, `morning-brief`, and `sleep-consolidate` belong to `hq daemon` (`triggers.yaml`), whereas ad-hoc personal reminders you ask for in conversation use Antigravity's native chat `schedule` UI so they stay visible and one-click cancellable in the sidebar.

## 3. Memory: pointers, `reported` anti-repetition, and cache-warm prefixes

Anthropic's memory section distills four practical rules for agents that wake up across dozens of disjointed runs:

1. **Save pointers, not copies:** Memory should store only what the agent cannot look up again; if state already lives in Git or an issue tracker, keep a pointer.
2. **Separate "loaded every run" from "read on demand":** Load compact instructions, a short directory index, and **past reported messages** at startup; pull topic notes and per-task progress files only when relevant.
3. **Flush before compaction:** Context compaction is lossy, so durable decisions and task progress belong on disk *before* older turns are summarized away.
4. **Add offline dreaming:** Periodically review past transcripts to prune outdated facts and surface patterns that span multiple sessions.

![Two-zone prompt prefix and progressive-disclosure memory layout in agy-hq: static Zone 1 for cache hits, Zone 2 reported.jsonl anti-repetition digest, on-demand progress/<slug>.md handoffs, and verified nightly dreaming.](/diagrams/always-on-memory-prefix-en.svg)

*How `agy-hq` lays out startup context and local memory: static files lead the prefix for prompt caching, `reported.jsonl` stops consecutive runs from repeating alerts, and `progress/<slug>.md` + nightly transcript checks handle long-horizon continuity.*

Mapping those four rules onto `agy-hq`'s local vault highlights how tightly memory layout interacts with both **notification hygiene** and **prompt caching**:

- **Why `reported.jsonl` is essential for background runs:** Suppose a `9:00 AM` check spots a broken build and sends *"PR #42 CI Failing."* At `2:00 PM`, a fresh background run wakes up, sees the same red check, and phrases its alert as *"CI Failure on PR #42."* Exact title hashing misses the paraphrase—and without shared short-term memory, the agent pings you twice. Injecting a bounded `48`-hour digest of the last `12` delivered items from `local/memory/reported.jsonl` (paired with token-overlap dedup in the outbox) lets each new run see what you were already told.
- **Two-zone static-first prefixes & lean `[Auto]` profiles:** Every byte loaded at startup is billed across runs unless it hits prefix cache. `HandleSessionStart` places stable files (`AGENTS.md`, `local/USER.md`, and the Go-capped `<= 80`-line `local/MEMORY.md` pointer index) in **Zone 1** ahead of dynamic state in **Zone 2**, and gives narrow `[Auto]` background runs a stripped-down startup profile instead of dumping the entire task board and worktree inventory into a 20-second triage turn.
- **Bounded `progress/<slug>.md` handoffs + verified dreaming:** Ongoing multi-session tasks save structured `<= 60`-line checkpoints via `./bin/hq progress save` (`Goal`, `Completed & Verified`, `Next Steps`, `Pointers`), with automatic watermark nudges at `160k` tokens so progress lands on disk before `/compact`. At `11:30 PM`, `sleep-consolidate` cross-checks the day's turn summaries against raw `transcript.jsonl` tool outputs—so an unverified claim never hardens into long-term `topics/*.md` or bi-temporal `facts.jsonl`—and silently commits the vault to `local/.git`.

## 4 & 5. Unattended Permissions and a Paced Outbox

Permissions and delivery are where always-on agents earn or lose trust fastest. Because background runs operate while you are away from your keyboard, Anthropic pairs **credential isolation** and **risk classification** with **Deferred Tool Calls**—pausing a run at zero idle compute when human input is needed, then **routing the user's answer back through the Event Inbox to resume the saved session**. And on the output side, every run ends in one of three explicit states—**Nothing to say**, **Send** (to a paced Outbox), or **Ask**—calibrated by offline signal-to-noise evaluations.

![Unattended permissions and 4-tier outbox diagram: top shows OS credential masking, CommandArgv SHA-256 proposals, and round-trip resumption via events.json; bottom shows 4-tier pacing and 10/10 hq outbox eval metrics.](/diagrams/always-on-permissions-outbox-en.svg)

*Closing the loop locally: OS sandboxes hide private keys from child processes, `SHA-256` `CommandArgv` decisions flow back into `events.json` to wake the sleeping session, and `hq outbox eval` tests routing rules in milliseconds.*

Translating those two primitives onto a local workstation led to three concrete patterns in `agy-hq`:

1. **OS-level credential masking + provenance taint (without a cloud proxy):** On a personal machine, there is no separate VPC proxy—any child script launched under your normal user account could try to read `~/.ssh` or `local/private/`. To bring Anthropic's *"brain vs. sandboxed hands"* separation to a workstation without Docker overhead, `./bin/hq exec-sandboxed` wraps unattended commands inside Linux `bwrap` or macOS `sandbox-exec` (Seatbelt) profiles that mask `~/.ssh` and `local/private/` at the OS level. Meanwhile, any session that reads untrusted external email or inbox files is marked **tainted** (`tainted_<conv>.json`), blocking file writes, child-subagent escapes, and gray-zone mutating CLI verbs (`curl -X POST`, `gh pr create`, `git push --force`).
2. **Explicit `CommandArgv` locks & round-trip deferred resumption (`--resume-on-decide`):** When an agent wants to send an email, post a message, or merge a PR, `./bin/hq propose` locks an explicit `CommandArgv []string` array (or a content-hashed JSON draft file) under a `SHA-256` digest and executes under a scrubbed environment allowlist—avoiding shell `$VAR` or glob expansion surprises in `sh -c`. Crucially, `./bin/hq approve` and `./bin/hq reject --reason="Move Tuesday to Thursday at 2pm"` aren't terminal dead ends: when `--resume-on-decide` is set, your tap enqueues a resumption event straight into `events.json`, waking the original sleeping session so it can revise the draft from your rejection note or register a follow-up `wait-on` SLA automatically.
3. **A 4-tier Outbox backed by millisecond signal-to-noise evals (`./bin/hq outbox eval`):** Healthy background checks end silently most of the time. When a run *does* have something to report, `hq outbox` routes it across four attention tiers:
   - `interrupt` — delivered immediately to `[HQ] Front Desk` (automatically downgraded during Quiet Hours unless marked `--critical`, and never allowed from tainted sessions);
   - `brief_rollup` — held quietly for the single `7:30 AM` Morning Brief;
   - `ideas_feed` — low-urgency suggestions where a `>= 60%` dismissal rate flags noisy skills for cleanup; and
   - `silent_ledger` — audit-only logs and suppressed duplicates.

   Taking Anthropic's eval recommendation literally, `./bin/hq outbox eval` runs a built-in `10`-case golden corpus in a few milliseconds—verifying `100%` urgent recall, `100%` quiet-hours holding, `100%` semantic duplicate suppression, and `0%` false interrupts before you tweak attention settings.

## What still differs when you run locally

Even with all five primitives in place, running an always-on agent on your own workstation comes with two honest physical trade-offs compared with a cloud deployment:

1. **Machine sleep bounds schedule exactness.** On an always-on desktop Mac mini or Linux box, `launchd` and `systemd` fire right on the minute. On a laptop closed in your backpack at `7:30 AM`, due schedules wait until you pop the lid open—durable in `timers.json` so nothing is dropped, just delayed until wake.
2. **Lightweight OS sandboxes aren't full microVMs.** Wrapping commands in `bwrap` or `sandbox-exec` cleanly hides `~/.ssh` and `local/private/` with zero setup, though strict LAN firewalling against arbitrary local ports still requires dedicated namespace/firewall rules if you execute untrusted code.

What struck me most reading Anthropic's guide is how almost every frustrating failure people blame on "proactive agents being flaky"—missed triggers, duplicate pings, forgotten follow-ups, or rejected drafts that go nowhere—turns out not to be a model-intelligence bug at all. It is almost always one of those five surrounding primitives missing from the runtime. Whether your stack is Postgres in the cloud or a zero-dependency Go binary over local files, the sleep-wake checklist is remarkably universal.

If you want to poke around the local implementation—or borrow individual pieces like the `flock` event inbox, `timers.json`, `reported.jsonl`, or `hq outbox eval`—everything is open source under Apache 2.0 at **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**.

<details>
<summary>Want the exact file paths, CLI commands, and verification numbers?</summary>

Prepared with AI assistance. References William Hu's [*Building always-on agents*](https://claude.com/resources/articles/building-always-on-agents) (Anthropic, November 13, 2026) alongside [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq) as of November 15, 2026. Exact parameters used in the diagrams are recorded in [summary.json](/experiments/always-on-agents-local-first/summary.json).

- **Event Inbox (`internal/events` & `internal/kernel/gatekeeper.go`):** Active events persist in `local/memory/events.json` (`pending` → `leased` → `done`/`dropped`) with completed history in `local/memory/events_archive.jsonl` under ordered advisory `flock` (`local/memory/.events.lock`). Defaults: `15m` per-scope lease TTL, up to `5` retry attempts, up to `25` batched events per same-session turn, and `7`-day deduplication window. Upstream `precheck_cmd` checks run with a `15s` timeout (`0` LLM tokens when `stdout_sha256` is unchanged) and track `ConsecutiveErrors` / `LastError` separately from `zeroTokenSaves`. CLI: `./bin/hq events <enqueue|list|inspect|retry|drop|dispatch|token>`.
- **Two-class Timers (`internal/timers`):** Stored in `local/memory/timers.json` (`follow_up` one-shot deadlines with `>= 1m` horizon, capped at `50` active; plus recurring `schedule` entries synced with `local/triggers.yaml`). Due timers transition atomically and enqueue into `events.json`. CLI: `./bin/hq timers <set|list|cancel>` and `./bin/hq triggers <list|pause|resume|fire>`.
- **Memory, `reported` & `progress` (`internal/vault/progress.go`, `internal/outbox/reported.go`, `internal/hooks`):** `SessionStart` orders static files (`AGENTS.md`, `local/USER.md`, `<= 80`-line `local/MEMORY.md`) in Zone 1 ahead of dynamic Zone 2 sections, applying a lean profile for `[Auto]` background sessions. `local/memory/reported.jsonl` retains up to `100` entries over `72h` and injects up to `12` delivered items from the past `48h`. Task handoffs (`./bin/hq progress <save|show|list|archive>`) cap `local/memory/progress/<slug>.md` at `<= 60` lines, paired with `160k`-token compaction watermarks and `11:30 PM` transcript-verified `sleep-consolidate`.
- **Permissions & Outbox (`internal/sandbox`, `internal/approvals`, `internal/outbox`):** `./bin/hq exec-sandboxed [--net-isolated] -- <cmd>` uses Linux `bwrap` or macOS `sandbox-exec` to mask `~/.ssh` and `local/private/`. Outbound proposals (`24h` TTL, `>= 8`-hex `SHA-256` prefix) bind explicit `CommandArgv []string` under a scrubbed environment and enqueue resumption events into `events.json` on `approve` or `reject --reason` when `--resume-on-decide` is enabled. `./bin/hq outbox eval` verifies `10/10` built-in golden routing cases (`100%` urgent recall, `100%` quiet-hours suppression, `100%` semantic duplicate suppression, `0%` false interrupts), backed by `38` end-to-end isolated sandbox tests (`go test ./internal/e2e`) and `6` pre-push privacy checks.

</details>
