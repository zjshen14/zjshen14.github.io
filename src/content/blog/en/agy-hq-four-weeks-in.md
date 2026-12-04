---
title: "agy-hq, Four Weeks In: What Worked, What Broke, and What I Measured"
seoTitle: "agy-hq, Four Weeks In: What Worked, What Broke, and What I Measured"
description: "Four weeks of daily-driving agy-hq, a stdlib-only Go personal-assistant harness on top of Google Antigravity—covering architecture, measurements, three real postmortems, and current limits."
pubDate: 2026-12-04
tags: ["ai", "agent", "antigravity", "golang", "systems", "local-first", "architecture", "engineering"]
draft: false
---

I already use Google Antigravity every day and already pay for a Google AI subscription—so why pay for a separate personal-assistant subscription on top? I wanted a personal-assistant experience out of the tools and quota I already pay for. Consumer personal-assistant agents are starting to appear (xAI has Grok Bot, and Claude reportedly has something similar), yet neither Gemini nor Antigravity offers that persistent mechanism out of the box. Antigravity is built as a desktop coding IDE: open one repo, start one thread, and wait while it edits code and runs tests.

Four weeks and ~280 commits after my [initial intro post](/en/blog/introducing-agy-hq/), **[agy-hq](https://github.com/zjshen14/agy-hq)** has grown from a small hook helper into my daily-driver harness layer on top of Google Antigravity. It turns a Mac or Linux workstation into one persistent home that triages, schedules, remembers, and delegates across personal tasks and git repos—keeping personal files in a git-ignored private vault (`local/`), reachable from your laptop or Antigravity's mobile remote control. This post is the four-week retrospective: how the pieces fit together now, what I measured, three failures that forced redesigns, and what still hurts. (Individual subsystems have deeper writeups linked along the way.)

In daily use, that means talking from your phone to one pinned main chat that stays responsive: check whether your 2 PM slot is open, drop a filing or receipt into `local/inbox/` to summarize against your notes, and kick off bug fixes across two repos in isolated git worktrees—while the main chat can still take your next question. Overnight, background jobs watch your inbox without waking a model on idle polls, verify yesterday's notes against raw transcripts, and roll everything into a 7:30 AM brief. Any outbound email, chat reply, or third-party PR merge pauses for a hash-locked approval before running.

I dogfooded `agy-hq`'s own worktree coding agents to build most of it. The live loop plugs into Antigravity's hooks and sidecar UI, though the patterns—hook caps, file-locked queues, SHA-256 approvals, bounded memory—port to any hookable harness. You do not need Antigravity to inspect the Console (`--demo` loads synthetic `[Sample]` data at `http://127.0.0.1:4242`):

```sh
git clone https://github.com/zjshen14/agy-hq.git
cd agy-hq && go build -o ./bin/hq ./cmd/hq
./bin/hq init --demo && ./bin/hq webui
```

---

## Why Naive Personal Agents Feel Slow and Expensive

My first attempt inside Antigravity was pure prompt rules in `AGENTS.md`: *act as a front desk, answer quick questions inline, delegate coding to subagents, keep notes organized, ask before sending messages.* In two-turn tests, that worked. In real multitasking, it collapsed within an hour—ask why a test failed, and the main thread reads "just one file," edits code, runs `go test`, and locks your phone chat for ten minutes.

In week one, auditing 68 local conversations explained the economics too. A 130-step coding subagent burned 15.2M gross tokens across a long debugging run, yet only **396K** were uncached fresh input (**97.4%** prefix-cache hit rate)—stepping every few seconds kept it inside a ~5-minute cache window. Meanwhile, my main coordinator chat had drifted to ~207K tokens; leaving it idle for 11 minutes, asking one quick question, waiting 29 minutes, and asking another billed **~414K** uncached input tokens combined—more fresh input than the entire 130-step worker.

The bottleneck is rarely model intelligence. It is the plumbing around the model: blocked chats, cache eviction, idle polling, memory bloat, broken telemetry, and personal data bleeding into prompts or git history. Prompts are advice; lifecycle hooks enforced in Go are rules.

More detail: [Turning Google Antigravity into a Multitasking Personal Agent](/en/blog/agent-harness-microkernel/) and [Introducing agy-hq](/en/blog/introducing-agy-hq/).

---

## Architecture: Stdlib Go Plus a Private Vault

Instead of building a custom chat server or model runner, I kept Antigravity for its UI, mobile remote control, subagents, and lifecycle hooks (`SessionStart`, `PreToolUse`, `Stop`), and attached a single Apache-licensed Go binary (`bin/hq`) built strictly on the Go standard library (`go.mod` has zero external dependencies). The repo splits into two layers: the tracked public engine and a git-ignored private vault (`local/`, its own private git repo) holding personal memory, notes, worktrees, and credentials.

```text
  Antigravity (Desktop / Mobile)        Local Daemon (launchd / systemd)
  ├── [HQ] Front Desk (<=3 reads,       ├── 15s Go poller (0 LLM tokens idle)
  │    0 edits/builds via hooks)        └── hq webui (127.0.0.1:4242)
  ├── Subagents & Task Threads (local/worktrees/<repo>-<task>/)
  └── Lifecycle Hooks (SessionStart / PreToolUse / Stop)
                 │
                 ▼
  bin/hq (stdlib-only Go binary, 0 external deps)
   ├── Hooks & Policy     Front Desk caps, taint & credential guards
   ├── Outbound Queue     staged actions + SHA-256 verification
   ├── 4-Layer Memory     bounded index, scoped playbooks, BM25, forget
   ├── Event Runtime      file-locked queue & timers
   └── Observability      local transcript token & cache parser
                 │
                 ▼
  local/ (git-ignored private vault: USER.md, MEMORY.md, memory/*, private/)
```

Keeping personal files next to a public repo invites leaks, and in week one an automated skill edit slipped onto `main` because my initial 18 sandbox tests recompiled `bin/hq` per test (10.5s total). Compiling once via `sync.Once` cut them to **1.8 seconds**, making a `pre-commit` / `pre-push` gate painless: privacy and history scans, hook probes, static dead-code/lock checks, and today's **61 sandbox tests**.

---

## Keeping One Thread Responsive

Four guardrails keep the main chat fast:

- **One Front Desk lease:** Opening two chats used to make both act as coordinators and race on the shared dashboard. A single intake lease pins `[HQ] Front Desk` to one thread (rotating via `hq release-desk`), while every other thread runs unrestricted.
- **Hard tool caps:** `PreToolUse` caps inline reads on Front Desk at **3 calls per turn** and denies edits or test runs outright, forcing clean handoffs: inline answers (`<= 3` reads), background subagents for one-shot work, or sidebar Task threads (`hq spawn`) for multi-turn design and coding—with tiered model/depth routing plus explicit overrides.
- **Worktrees and a depth-1 Task Board:** Parallel coding tasks run in isolated git worktrees (`local/worktrees/<repo>-<task>/`). Only top-level tasks and direct Front Desk subagents appear on the Task Board; nested helpers stay ephemeral.
- **Closing the cold-cache loop:** `SessionStart` nudges context summarization (`/compact`) or rotating threads past **160K tokens**. On a live Front Desk thread where a cold morning wakeup billed **252K** uncached tokens, compaction cut the next cold prompt to **27K tokens** (**89.2%** less), with `local/MEMORY.md` preserving continuity.

---

## Staying Asleep Until Something Changes

Wiring cron straight to an LLM breaks fast: overlapping runs clobber files, rate limits drop inbox items, idle polls burn quota reading "0 new messages," and alerts repeat. I rebuilt the background loop in pure Go—no Postgres, no Redis, no Docker.

A local daemon (`launchd` / `systemd`) checks timers, `local/inbox/`, and scheduled prechecks every 15 seconds. Prechecks hash shell output before waking any model: unchanged feeds stay asleep at **0 LLM tokens**, while failing prechecks surface expired logins loudly. Real deltas enter a file-locked JSON queue with leases, batching, and retries; the daemon owns only the three core loops (inbox watch, morning brief, nightly consolidation) plus bounded monitors, while user reminders live in Antigravity's native chat scheduler. Background runs (`[Auto]`) route output across four tiers (`interrupt`, `brief_rollup`, `ideas_feed`, `silent_ledger`), respecting Quiet Hours and deduplicating repeat alerts.

On a week-2 snapshot of **186 conversations and ~1.51B gross tokens** (**92.0%** cache hit), `./bin/hq obs tokens -since=all -by=kind` broke down model-weighted quota (1x fast, 5x deep) like this:

| Conversation Kind | Quota Share | Detail |
| :--- | ---: | :--- |
| Deep task threads | 75.6% | 33 threads, 91.5% cache hit |
| Delegated subagents | 19.8% | 130 workers, 94.5% cache hit |
| `[HQ] Front Desk` | 4.2% | 1 thread, 586 turns, 86.6% cache hit |
| `[Auto]` background runs | **0.41%** | 22 unattended runs from 59 queued events |

All 22 unattended runs combined used **0.41%** of weighted quota, 23 unchanged scheduled prechecks stopped at the hash check for **0 LLM tokens**, and batching 59 events into 22 runs cut wakeups **2.7x** with zero drops. *(Collected before the week-3 telemetry audit below; those attribution bugs hit multi-phase interactive threads, not single-model `[Auto]` runs.)*

More detail: [Your "Always-On" Agent Should Sleep 99% of the Time](/en/blog/always-on-agents-local-first/).

---

## Taint Tracking and SHA-256 Outbound Approvals

Reading untrusted content in the same runtime that holds personal notes and credentials is the core safety problem for a personal assistant. `agy-hq` splits untrusted reads from irreversible actions in two layers:

- **Hook policy + OS sandboxing:** Reading an email, chat thread, or inbox drop marks the session **tainted** permanently for that run, blocking memory writes, outbound CLI calls, and reads of `local/private/`. Because shell regexes alone can be bypassed by arbitrary code, `hq exec-sandboxed` wraps subprocesses in OS path sandboxes (`bwrap` on Linux, `sandbox-exec` on macOS) masking `~/.ssh` and `local/private/`.
- **Hash-locked outbound execution:** Hooks block direct outbound mutations (email, chat, third-party PR merges, releases) across all sessions. Workers stage the exact command (or `argv` array plus hashed payload) with a chat preview; approving verifies the SHA-256 prefix in Go and runs with **0 LLM tokens**:

```sh
./bin/hq propose --type=messaging --summary="Send Q3 digest" --cmd='...'
./bin/hq approve prop-demo-acme-q3-alert --sha256=e951958440e4
```

This defends against prompt-injected or mistaken agent actions, not a compromised local user. Owned-repo pushes flow normally in interactive turns while unattended and tainted sessions fail closed. In week two, **47** hash-locked proposals went through this queue (**9** rejections looped back to redraft).

---

## Memory Without a Vector Database

A single `MEMORY.md` works for a weekend. After **12 days** (226 conversations, 1,337 turn-journal files), startup injection bloated to **30.9 KB (~7,700 tokens)**, and a naive "load the latest 8 facts" slice evicted **all 8/8 architecture invariants** while feeding coding subagents personal errands. Optimistic self-summaries ("fixed the build" when a test failed) also compounded into false memories.

I rebuilt memory into four plain-text layers (Markdown and JSONL—no vector DB, no embedding server, no CGo): a **40-line** root index (`local/MEMORY.md`, 2.2 KB) paired with human-owned `local/USER.md`; scoped topic pages with **25-line Active Playbooks** (so coding threads skip personal priorities); temporal scoped facts plus on-demand contact dossiers; and deterministic turn journals verified against raw transcripts by a silent nightly consolidation job. Direct-scan **BM25 search** (`hq memory search`) handles code identifiers and CJK/English text in under 15 ms, `hq memory forget` scrubs every layer, and `hq memory eval` checks budgets, leakage, and expiries.

More detail: [How We Built Agent Memory Without a Vector Database](/en/blog/building-agent-memory-agy-hq/).

---

## One HTML Console for Desktop and Offline Mobile

Dumping approvals, worktrees, and token logs into chat wastes output tokens, yet `http://127.0.0.1:4242` breaks the moment you leave your desk: **your phone cannot reach `127.0.0.1`**.

My first attempt built two renderers—one for desktop's embedded sidecar pane and an **841-line Go adapter** for mobile's offline HTML Artifact—and they drifted within a week. I deleted the 841-line adapter and unified both behind **one Go HTML template** covering five tabs (**Needs Me**, **Work**, **Memory**, **Tokens**, **Ops**): live 5-second polling on desktop, pre-rendered offline HTML with click-to-copy SHA-256 commands on mobile. To avoid re-typing **~9,500 output tokens** when pinning the dashboard on Turn 1, the model writes a `{{HQ_SYNC}}` sentinel (~60 tokens) and `PreToolUse` swaps in Go-rendered bytes in place. The same compiler powers **Living Spaces**, turning ~60 lines of JSON into sandboxed interactive HTML (`<iframe sandbox="allow-scripts">` + strict HTTP CSP) that refreshes checklists and live data in **0 LLM tokens**.

More detail: [Antigravity Sidecars, Artifacts & Hook Hydration](/en/blog/antigravity-ui-sidecar-and-artifacts/), [Inside HQ Console Live](/en/blog/agy-hq-monitoring-dashboard-console/), and [Living Spaces: Zero-Token Interactive Micro-Apps](/en/blog/living-spaces-zero-token-micro-apps/).

---

## What Failed: Three Real Postmortems

The bugs that actually changed my design looked completely healthy on the surface.

### 1. Four Silent Bugs in My Own Token Scoreboard (639 Sessions, 2.93B Gross Tokens)

Two weeks after shipping token observability, an audit script checked **639 real sessions** (**2.93B gross tokens**, **90.8%** pooled cache hit) against raw step logs and caught **four silent bugs**:

1. **54.0% single-model overwrite:** Raw step logs omitted model names; the collector walked turn journals alphabetically (`-10.json` before `-2.json`) and pinned each conversation to one model. Across 13 mixed-model sessions totaling **153.4M** of the corpus's **284.3M** uncached tokens (**54.0%**), earlier phases were overwritten with whichever model ran last.
2. **Role-tier pricing drift:** On 34 mismatched sessions, the collector trusted the *requested* tier hint ahead of the executed model, billing cheap-tier turns at 5x weight.
3. **Subagent-tree double-counting:** Ranking roots, children, and grandchildren in one flat table put a single audit tree in **5 of the top 10 rows**.
4. **Stale 256K ceiling and averaging dilution:** Hardcoding a 256K auto-compaction ceiling after the host moved to ~512K broke fill gauges while Front Desk hit 519K tokens. Meanwhile, cumulative turn cache-hit ratio let a 250K cold Step 1 followed by three warm steps average past a 70% alert threshold without firing.

Fix: attribute cost per turn strictly to what executed, rank disjoint root trees, separate the ~512K host ceiling from the 120K/180K cold-wakeup zone, and measure Step-1 cold prefill directly.

More detail: [Inside HQ Console Live: 639-Session Telemetry Audit](/en/blog/agy-hq-monitoring-dashboard-console/).

### 2. The Naive Self-Improvement Loop That Rotted Silently

Early on, I built a friction miner to scan failures and propose edits to skills or targeted Go fixes. After 17 days, reading raw logs (1,274 failure clusters) showed how fast naive self-improvement rots: timestamps shattered identical errors into fake singletons (hiding 90 repeated connector CLI bugs that needed Go fixes, not prompt tips); normal TDD red runs and `grep` exit-1s polluted the queue; runaway turns exiting `0` were invisible to stderr miners; raw shell dumps leaked into a catch-all prompt file; and 13 of 15 saved repro checks pointed at deleted paths.

I rebuilt it around four walls: frozen rings around kernel hooks, authz, and quarantine skills; deterministic critics plus Go AST and baseline-fail checks so patches cannot weaken tests or downgrade security (`curl -k`, `--no-verify`); six SHA-256 diff-bound regression probes before human review via `hq propose`; and a 50/50 split-half held-out evaluator (`hq rsi eval`) that exempts user-correction rules from idle pruning.

More detail: [Safe Recursive Self-Improvement in Go](/en/blog/building-safe-self-improving-agent-harness-rsi/).

### 3. The Four-Zombie Overnight Consolidation Cascade

Just days ago, one nightly consolidation job multiplied into **four overlapping `[Auto]` workers**, three of which stalled for nearly nine hours before waking together and mutating the Vault concurrently from stale plans:

1. `[Auto]` workers run inside the host's sandbox, hiding sibling transcripts—so `hq memory verify-transcript` failed with `ENOENT`.
2. Because full dumps were ~160 KB, the worker piped it while requesting a sandbox bypass; `PreToolUse` only auto-approved single unpiped `hq` commands, so the call paused on an interactive host modal while I was asleep.
3. Leases expired after 15 minutes with no tool calls, so the reaper spawned replacements **without revoking stalled attempts**. Attempts 1–3 stacked on modals; attempt 4 skipped the bypass and finished unverified.
4. Eight and a half hours later, clearing the modals woke attempts 1–3 together with full write rights, mutating `MEMORY.md`, facts, and Vault git concurrently.

```text
23:30  Attempt 1 spawned ─▶ verify-transcript ENOENT ─▶ sandbox bypass ─▶ [BLOCKED ON MODAL]
23:45  Lease expires (15m) ─▶ Attempt 2 spawned (Attempt 1 NOT fenced) ─▶ [BLOCKED ON MODAL]
00:00  Lease expires (15m) ─▶ Attempt 3 spawned (Attempt 2 NOT fenced) ─▶ [BLOCKED ON MODAL]
00:15  Lease expires (15m) ─▶ Attempt 4 skips bypass & finishes (unverified)
08:30  Modals cleared ─▶ Zombies 1, 2, 3 wake concurrently & mutate Vault from stale plans
```

The fix took four Go invariants: a **No-Prompt invariant** denying sandbox bypasses immediately in unattended or tainted sessions; **Fence-Before-Respawn**, marking reaped attempts and child subagents `fail_closed` before re-leasing (blocking every subsequent tool call and `hq` verb); **Single-Committer Consolidation Runs** with a run lock and compare-and-set commits against the watermark; and **pre-staged transcript digests** (`<= 8 KB` each) written by the unsandboxed daemon so verification runs cleanly inside the sandbox.

---

## Limits, Tradeoffs, and Sharp Edges

After four weeks of daily driving, here is what still hurts:

- **Google Antigravity coupling.** The `--demo` Console needs only Go and Git, yet the live loop depends on Antigravity on desktop.
- **macOS and Linux only.** Daemons target `launchd` and `systemd`, and sandboxing assumes Unix (`bwrap` / `sandbox-exec`). No Windows support.
- **Closed laptop lids pause schedules.** Always-on polling assumes an awake machine; on a sleeping laptop nothing drops, but morning jobs wait until wake.
- **Cold-cache tax never hits zero.** Compaction nudges cut the worst spikes, yet any long thread idle past ~5 minutes still pays full uncached input.
- **The 3-lookup Front Desk cap is blunt.** Occasionally a simple phone question needs a fourth read and triggers a subagent handoff.
- **Direct-scan BM25 misses paraphrases.** Without embeddings, "quota exhaustion" will not match "rate-limit throttling" unless a wiki page bridges both terms.
- **Agent-assisted codebase gravity.** Dogfooding `agy-hq`'s coding subagents grew the repo to ~107K lines of Go plus ~45K lines of tests across 38 packages (~5,400 LOC/day). Four compaction sweeps and static gates cut dead code and unlocked writes, yet several core files still run 1,500–2,300 lines. This is no longer a 500-line weekend script.

---

## Try It, Roadmap, and Open Questions

The repo is at **[https://github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**. Read-only vault inspection and full Antigravity bootstrap:

```sh
./bin/hq webui --read-only
./scripts/bootstrap.sh --demo   # omit --demo for a clean personal vault
```

Next up: an optional Telegram companion bridge (long-polling with signed approve/reject callbacks), a repeatable task-replay eval runner (`pass^3`), and an optional SQLite full-text index once multi-year vaults outgrow linear BM25 scans.

If you build or daily-drive a personal agent harness, three questions I would love to compare notes on:

1. **Memory caps:** Have you found a better way to bound startup context than a 40-line index plus a 25-line scoped playbook without evicting invariants?
2. **Approval friction:** SHA-256 verification catches surprise mutations at the cost of a round trip—where do you draw the line between auto-execution and sign-off?
3. **Host-agnostic adapters:** Would decoupling `hq`'s hooks, approvals, and memory from Antigravity for CLI coding agents be worth the adapter layer, or is the value tied too tightly to the mobile UI and sidecar?
