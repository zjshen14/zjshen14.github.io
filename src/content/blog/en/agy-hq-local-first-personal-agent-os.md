---
title: "A Local-First Personal Agent OS That Mostly Stays Asleep"
seoTitle: "agy-hq: A Local-First Personal Agent OS That Mostly Stays Asleep"
description: "Why always-on personal agents stall chat, burn idle tokens, and leak context—and how I built agy-hq, a stdlib-only Go microkernel with a private vault, plus the measurements from running it."
pubDate: 2026-12-04
tags: ["ai", "agent", "architecture", "golang", "systems", "local-first", "engineering"]
draft: false
---

In an early audit of my own agent logs (68 conversations, 4,894 model steps, 505.8 million gross tokens), one pair of numbers changed how I think about personal agents. A 130-step coding subagent burned 15.2 million gross tokens across a long debugging run, yet only 396k of those tokens were uncached fresh input (97.4% prefix-cache hit rate). Because it stepped every 3 to 8 seconds, it stayed inside a ~5-minute prompt-cache window the entire time.

Meanwhile, my main coordinator chat had quietly drifted to 207k context tokens. I left it idle for 11 minutes, asked one quick question, left it idle for 29 minutes, and asked another. Those two wakeup steps billed 414k uncached input tokens—more fresh input than the entire 130-step coding worker.

That failure sums up why most "always-on" personal agent setups feel sluggish and expensive in daily use. The bottleneck is rarely model intelligence. It is the plumbing around the model: context growth, cache eviction, blocked chats, idle polling, and personal data bleeding into prompts or git history.

I built **[`agy-hq`](https://github.com/zjshen14/agy-hq)** to attack those failure modes directly. It is a local-first personal agent OS—a zero-dependency Go binary paired with a git-ignored private vault—and this post covers how it is built, what I measured while running it, and where it still hurts.

## What it is, and how to try it

`agy-hq` (Apache 2.0) is a single Go binary (`cmd/hq`) built strictly on the Go 1.24 standard library (`go.mod` has zero external modules), paired with a plugin bundle and a git-ignored private vault (`local/`). The full agent loop currently plugs into **Google Antigravity**, a desktop coding-agent app with lifecycle hooks, background subagents, sidecar panes, and a mobile remote-control UI, much like an extension plugs into VS Code or a terminal.

You do not need Google Antigravity to inspect the system. On macOS or Linux with Git and Go 1.24+, you can compile the binary and launch the local Console against synthetic `[Sample]` data in under a minute:

```sh
git clone https://github.com/zjshen14/agy-hq.git headquarter && cd headquarter
go build -o ./bin/hq ./cmd/hq
./bin/hq init --demo && ./bin/hq webui
```

Open `http://127.0.0.1:4242` to browse the five-tab Console (Needs Me, Work, Memory, Tokens, Ops) populated with synthetic demo fixtures—a sample ACME filing, sample tasks, a staged SHA-256 approval, and memory budget gauges—without connecting any real accounts. To inspect a vault without background tickers or mutating routes, pass `--read-only`:

```sh
./bin/hq webui --read-only
```

If you do run Google Antigravity on macOS or Linux and want the full hook, plugin, and daemon setup with that same synthetic vault:

```sh
git clone https://github.com/zjshen14/agy-hq.git headquarter && cd headquarter && ./scripts/bootstrap.sh --demo
```

Omit `--demo` for a clean empty vault.

## Why I built it

I wanted one personal workspace I could reach from my desk or phone across code, notes, inbox triage, and routine admin. After running plain coding-agent threads and cron scripts for a few weeks, I kept hitting three mechanical failures:

1. **Long jobs block the main chat.** Ask one thread to check your calendar, read a filing, and fix a failing test in another repo, and it vanishes for ten minutes. Prompt rules telling the agent to "stay responsive and delegate" hold for an hour and then collapse the moment the model decides it can just inspect one more file.
2. **Idle background loops waste quota.** Wiring a cron job straight to an LLM wakes a model every few minutes just to read "0 new messages." When two triggers overlap or a rate limit hits mid-run, files vanish or the same alert fires twice under slightly different phrasing.
3. **Personal state leaks into prompts and git.** Mixing notes, preferences, and credentials inside a working tree eventually pushes personal details into a commit, feeds a coding subagent unrelated personal reminders instead of build rules, or exposes credentials to an untrusted attachment.

None of these are model problems. They are scheduling, isolation, permission, and memory-budget problems—and they are far easier to enforce in deterministic Go code than in system prompts.

## How it is put together

The repo separates into two strict layers. Layer 1 is the public engine (`cmd/hq/`, `internal/`, `scripts/bootstrap.sh`, `templates/`, and `.agents/plugins/agy-hq/`). Layer 2 is `local/`, a git-ignored private vault (also its own private git repo, or placed under a global vault path). Personal memory, files, and credentials stay in that git-ignored vault (`local/USER.md`, `local/MEMORY.md`, `local/config.yaml`, `local/triggers.yaml`, `local/inbox/`, `local/notes/`, `local/worktrees/`, `local/private/`, and `local/memory/`).

```text
  Antigravity (Desktop / Mobile)        Local Daemon (launchd / systemd)
  ├── [HQ] Front Desk (<=3 reads,       ├── 15s Go poller (0 LLM tokens)
  │    0 edits/builds via PreToolUse)   │   timers, local/inbox/, hash checks
  ├── Subagents & Task Threads          └── hq webui (127.0.0.1:4242)
  │    └── local/worktrees/<repo>-<task>/
  └── Hooks (.agents/plugins/agy-hq/hooks.json)
                 │
                 ▼
  bin/hq (Go 1.24 stdlib microkernel: cmd/hq + internal/*)
   ├── internal/hooks     Front Desk caps, taint & credential blocks
   ├── internal/approvals staged outbound queue + SHA-256 verification
   ├── internal/vault     4-layer memory, BM25 search, cascading forget
   └── internal/obs       local transcript.jsonl token & cache parser
                 │
                 ▼
  local/ (git-ignored private vault: USER.md, MEMORY.md, memory/*, private/)
```

Four mechanisms do the heavy lifting (full details live in `docs/architecture.md`):

1. **Non-blocking Front Desk and worktrees.** One pinned `[HQ] Front Desk` thread answers quick questions. Coding and deep research fan out to background subagents or dedicated task threads working inside isolated git worktrees at `local/worktrees/<repo>-<task>/`. `PreToolUse` hooks in `internal/hooks` enforce this mechanically: on Front Desk, inline lookups cap at 3 calls per turn, and direct source edits or heavy build and test commands are blocked.
2. **A 0-token idle loop.** `hq daemon` runs as a macOS LaunchAgent or Linux systemd user service. Its 15-second pure-Go poller checks timers, `local/inbox/`, and feed hashes without calling a model when nothing changed. Workers wake only on real deltas, respecting Quiet Hours. The daemon also serves `hq webui` on `http://127.0.0.1:4242` (mounted as an Antigravity sidecar too). Core skills (`morning-brief`, `sleep-consolidate`, `inbox-triage`) live in `.agents/plugins/agy-hq/skills/`, while opt-in starters (`swe-pulse`, `gchat`, `thesis-check`, `filing-diff`, `ledger-ingest`, `tax-prep`) live in `templates/skills/` and install via `hq skill add`.
3. **Approval-bound outbound.** Across sessions, hooks block direct outbound mutations (email, chat, third-party PR merges) and raw reads of `local/private/`. Workers stage the exact command via `hq propose` with a payload preview; `hq approve` (`internal/approvals`) verifies a SHA-256 prefix in Go before executing anything.
4. **Four-layer memory without a vector database.** Everything stays in plain Markdown and JSONL (`internal/vault`): an injected index (`local/MEMORY.md`, hard-capped at 40 lines, 2.2 KB, and `<= 180` bytes/line, alongside human-owned `local/USER.md` that dreaming never rewrites) → topic wiki pages (`local/memory/topics/*.md`, each with an Active Playbook `<= 25` lines; scoped tasks load `<= 1.2 KB` and skip personal priorities) → scoped, optionally expiring facts (`local/memory/facts.jsonl`) → raw `transcript.jsonl` logs. Contact dossiers (`local/memory/entities/*.md`) load only on demand. Late at night, `sleep-consolidate` runs silently ("dreaming"), checks turn claims against raw transcripts, and rolls findings into the morning brief. `hq memory forget` scrubs across layers, and `hq obs tokens` parses local transcripts in process for zero model tokens.

## What I measured

Numbers from personal setups only mean something with denominators, so each block below names the exact dataset it came from.

### Always-on spend (Nov 15, 2026: 186 conversations)

Running `./bin/hq obs tokens -since=all -by=kind` across **186 conversations**, **1,346 turns**, and **31,296 model steps** totaled **1,507,060,386 gross tokens** (~1.51B): **1,377,191,631** `cache_read_tokens`, **119,935,963** `input_tokens`, and **9,932,792** `output_tokens` (**92.0%** overall prefix-cache hit rate).

| Kind | Quota share | Detail |
| :--- | ---: | :--- |
| Deep task threads | 75.6% | 33 threads, 91.5% cache hit |
| Delegated subagents | 19.8% | 130 workers, 94.5% cache hit |
| `[HQ] Front Desk` | 4.2% | 586 turns, 86.6% cache hit |
| `[Auto]` background runs | **0.41%** | 22 unattended runs from 59 queued events |

Almost all spend went to work I asked for. The `[Auto]` runs used **6,734,349 gross / 982,905 fresh input tokens** across 22 unattended runs from 59 queued inbox events. Twenty-three unchanged polls stopped at a 15-second shell hash check for **0 LLM tokens** (**2.7×** fewer wakeups, **0** dropped events). The same snapshot recorded **47** hash-locked outbound approval decisions, with **9** rejections looping back to redraft.

### Cache timing vs. step count (Nov 11, 2026: 68 conversations)

The opening anecdote came from an earlier audit of **68 conversations**, **4,894 model steps**, and **505.8M gross tokens** (**92.1%** workspace-wide cache hit: 462.5M cached reads vs. 39.8M fresh input). The 130-step worker spent **15.2M gross / 396k uncached** (97.4% cache hit), and a 151-step sibling spent **20.6M gross / 430k uncached** (97.9% cache hit)—both stepping every 3 to 8 seconds inside the ~5-minute cache window. Two idle wakeups on a 207k-token Front Desk after 11- and 29-minute gaps billed **414k** uncached input. Nudging `/compact` (or a shift handover) once Front Desk crosses **160k tokens** cut cold wakeups from **252k down to 27k tokens** (**89.2%** less per wakeup), with `local/MEMORY.md` holding continuity.

### Startup memory bloat (Nov 19, 2026: 226 conversations)

After **12 days** of daily use (**226 conversations**, **1,337 turns**), startup injection swelled to **30.9 KB (~7,700 tokens)**. A naive "load the latest 8 facts" rule for lightweight workers evicted **all 8/8 architecture invariants and all 4/4 UX invariants** while feeding unrelated personal calendar notes into coding subagents. That failure forced the 40-line / 2.2 KB `MEMORY.md` cap, the `<= 25`-line Active Playbook slice, and strict scope isolation.

### Auditing the scoreboard itself (Nov 27, 2026: 639 sessions)

An audit script over **639 real sessions** (**2.93B gross tokens**, **90.845%** pooled prefix-cache hit rate) uncovered **four silent telemetry bugs**. In the worst one, across **13** mixed-model sessions, **153.4M of 284.32M uncached tokens (54.0%)** were attributed to the wrong model because raw steps omitted model names and the collector walked journals alphabetically. The other three were **28.9%** role-tier pricing drift on **34** mismatched sessions (billing the tier hint instead of what ran), subagent-tree double-counting in "top expensive" tables, and a stale **256k** compaction ceiling vs. an empirical **~512k** ceiling even as cold wakeups already hurt around **120k–180k**. The takeaway was simple: attribute cost to what actually ran, never to what you expected to run.

## Limits and trade-offs

Here are the sharp edges I still run into:

- **Google Antigravity dependency.** The Console demo (`./bin/hq init --demo && ./bin/hq webui`) runs with only Go and Git, but the full agent loop—hooks, subagents, sidecar, and mobile remote control—currently depends on Google Antigravity on desktop. `bin/hq` is not a standalone model runner.
- **macOS and Linux only.** Service installation targets `launchd` and `systemd`, and vault permissions assume Unix semantics. Windows is not supported in the current prerequisites.
- **Closed laptop lids pause schedules.** Always-on polling assumes a machine that stays awake, such as a Mac mini or a Linux box.
- **Cold-cache tax on long threads.** The 160k-token compaction nudge helps, but any long Front Desk thread left idle past ~5 minutes still pays full uncached input on its next turn.
- **Early project, lexical search, synthetic demo.** The public repo has only been out since mid-November 2026. The `--demo` vault uses synthetic `[Sample]` data, and pure-Go BM25 search misses semantic paraphrases a vector index would catch.

## What feedback I want

If you build or run personal agent harnesses, four open questions I would like input on:

1. **Memory budget shape:** Are a 40-line / 2.2 KB root index and a 25-line scoped playbook the right caps, or have you found a better way to bound startup context without evicting invariants?
2. **Approval UX:** SHA-256 payload verification prevents surprise mutations, but adds a round trip. Where do you draw the boundary between reversible auto-execution and explicit sign-off?
3. **Zero-token idle polling:** Is a local pure-Go precheck loop the right architecture for single-user automation, or does polling eventually lose to webhooks even at personal scale?
4. **Standalone path:** Would a host-agnostic adapter layer—decoupling `hq` hooks and approvals from Google Antigravity for CLI coding agents—be worth the added surface area?

The repo is at **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**. To inspect the local Console without Antigravity:

```sh
git clone https://github.com/zjshen14/agy-hq.git headquarter && cd headquarter
go build -o ./bin/hq ./cmd/hq
./bin/hq init --demo && ./bin/hq webui
```

For deeper dives on two parts of the data above, see the separate writeups on the [always-on sleep-wake loop and 1.51B-token audit](/en/blog/always-on-agents-local-first/) and [building four-layer local agent memory without a vector database](/en/blog/building-agent-memory-agy-hq/).
