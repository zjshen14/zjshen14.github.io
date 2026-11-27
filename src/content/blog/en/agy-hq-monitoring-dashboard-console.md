---
title: "Inside HQ Console Live: The 5-Tab Monitoring Dashboard for Personal Agent Systems"
seoTitle: "Inside HQ Console Live: 5-Tab Agent Monitoring Dashboard"
description: "What agy-hq's monitoring dashboard tracks across every subsystem (Needs Me, Work, Memory, Tokens, Ops)—plus its 5s Go state engine and 639-session telemetry calibration."
ogImage: "/images/agy-hq-monitoring-dashboard-console-en.png"
ogImageAlt: "Inside HQ Console Live: Full 5-Tab Agent Monitoring Dashboard Walkthrough, 5s Stateful Polling Architecture, and 639-Session Telemetry Calibration."
pubDate: 2026-11-27T11:00:00Z
tags: ["ai", "agent", "observability", "monitoring", "telemetry", "golang", "architecture", "engineering"]
draft: false
---

When an agent runtime stops being a single chat thread—when it starts spawning isolated git worktrees, holding SHA-256 outbound approvals, enforcing `MEMORY.md` size limits, and running scheduled background heartbeats—you lose situational awareness surprisingly fast.

Without a monitoring dashboard, answering basic operational questions turns into `cat` archaeology across half a dozen JSON ledgers:
- *Is any outbound email, PR merge, or shell command blocked waiting for my sign-off?*
- *Which subagents are alive right now, and which git worktree is dirty?*
- *How close is my long-lived coordinator thread to blowing its context cache or `MEMORY.md` cap?*
- *Why did yesterday's spend spike across models, and are background crons stale or rate-limited?*

Inside **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** (our zero-dependency Go harness for personal AI workflows; *see [Part 1](/en/blog/antigravity-ui-sidecar-and-artifacts/) for how Antigravity delivers it as both a desktop sidecar and static mobile artifact `_live.html`*), **`HQ Console Live`** (`./bin/hq webui`) is the **unified monitoring dashboard** illustrating *every running subsystem of the agent OS in one control surface*.

First, let's walk through what this monitoring dashboard actually shows across all five tabs using real sandboxed `--demo` captures. Then we'll explain **how it is built** in pure Go—and **four telemetry bugs** exposed only after auditing **`639` real sessions (`2.93B` gross tokens)**.

---

## Part 1: Touring the Monitoring Dashboard (5 Views of the Entire OS)

Rather than dumping raw logs into one scrolling telemetry wall, `HQ Console Live` intentionally splits the agent OS into **five orthogonal monitoring planes** beneath a shared 4-card KPI header (`Action Required`, `Active Work`, `Today Uncached · Cache Hit`, `Today Est. Cost · Cache Saved`):

1. **`Needs Me`** — Human-in-the-loop approvals, escalations, and blocked goals *(what's waiting on you)*.
2. **`Work`** — Active task threads, worktree write locks, domain pulses, and Sandboxed Spaces *(what's running now)*.
3. **`Memory`** — Root index caps, bi-temporal facts, dossiers, and `private/` isolation *(what persists in context)*.
4. **`Tokens`** — Context cache pressure, model mix, disjoint trees, and historical burn *(what it costs)*.
5. **`Ops`** — Daily spawn quotas, OS daemons, stale chat schedules, and turn logs *(whether automation stayed healthy)*.

### 1. `Needs Me` — Human-in-the-Loop Triage & Outbound Safety

The default landing tab answers the highest-priority operator question first: ***What requires a human decision before work can proceed?***

![HQ Console Needs Me tab captured from a synthetic demo environment showing KPI header cards, an ACME Q3 Digest SHA-256 approval card with Approve/Reject controls, an urgent canary promotion decision card, an active Q4 Edge Proxy Cutover goal tracker card, and a queued Living Space idea card.](/images/screenshots/console-needs-me.png)

*Tab 1 (`Needs Me`): Human attention queue—isolating cryptographic approvals, interrupt decisions, goal timers, and low-urgency suggestions.*

Instead of burying prompts inside scrolling chat history, `Needs Me` structures triage cleanly into four panels:
- **Pending Approvals:** Every high-blast-radius CLI command staged by `hq propose` renders its plain summary, exact shell command, and cryptographic digest (`sha256:e951958440e4`), wired to `Approve` and `Reject` controls that enforce zero TOCTOU drift between what you inspect and what Go executes.
- **Urgent Decisions (`Interrupts`):** Background workers escalating genuine blockers render recommended vs. alternate actions (for instance, opening a 50% canary investigation subagent vs. holding at 10%).
- **Active Goals & Reply SLAs:** Tracks multi-day goals (`q4-edge-cutover`), completion targets, and overdue `waiting-on` replies (people or PRs blocking progress) so stalled dependencies surface automatically.
- **Ideas Backlog:** Captures low-urgency background suggestions (`Promote`, `Snooze`, `Dismiss`) without interrupting active coding turns.

### 2. `Work` — Live Threads, Isolated Worktrees & Active Spaces

Once approvals are clear, `Work` monitors every active workspace and thread running across repositories:

![HQ Console Work tab showing the Live Task Board with active coordinator RFC tasks and tracked top-level subagents, Active Workspaces git worktrees with dirty/clean status badges and write locks, an Active Console Spaces pulse summary with 2/3 milestones, and a Sandboxed Living Space launcher.](/images/screenshots/console-work.png)

*Tab 2 (`Work`): Coordinated tasks, writer locks on git worktrees, scoped Console Spaces (`2/3 milestones`), and sandboxed Living Space launchers.*

- **Live Task Board:** Lists dedicated multi-turn task threads and tracked top-level subagents (rather than noisy helper calls) alongside their model ID, conversation link, uncached token burn, cache hit %, and last turn summary (`Complete` / `Archive` controls inline).
- **Active Workspaces (`core/git-worktree`):** Displays every checked-out isolated worktree (`clean` vs. `dirty`), base branch, writer task lock (`🔒`), and open PR state—making parallel multi-repo ownership visible at a glance.
- **Active Console Spaces & Living Spaces:** Contrasts scheduled domain pulse cards (like `Active Engineering Pulse`, tracking dirty branches and `(2/3 milestones)` targets) with compiled HTML **Living Spaces** launched via `Open Sandboxed Space ↗` (covered in [Part 3](/en/blog/living-spaces-zero-token-micro-apps/)).

### 3. `Memory` — Compaction Health & Private Vault Redlines

Long-lived agent memory degrades silently when always-loaded prompt indexes bloat or when confidential personal files accidentally reach HTML views. `Memory` monitors **both index saturation and DOM isolation boundaries**:

![HQ Console Memory tab captured from the demo environment showing the MEMORY.md budget tile (6/40 lines, 321/2200 bytes), single dual-cap utilization progress bar at 15% HEALTHY, Compact Facts action button, 1 private profile field (CLI-only) count, Verified Facts cards with Prune controls, Topic Wiki and Contact Dossiers sections, and the bottom dashed Private Household Profile Boundary footer with Copy CLI button.](/images/screenshots/console-memory.png)

*Tab 3 (`Memory`): Tracking `MEMORY.md` against its `40`-line / `2,200`-byte cap, pruning expiring facts, and enforcing the `private/` DOM boundary.*

- **Hard `MEMORY.md` Budget Meter:** Visualizes the always-loaded root index (`6 / 40 lines`, `321 / 2200 B`) against strict **`40`-line** and **`2,200`-byte** hard caps on one combined utilization bar (`15% · HEALTHY`), warning long before bloated prose crowds out working context.
- **Private Profile Boundary Guard:** Explicitly confirms how many `private/` household/profile fields exist on disk (`1 private profile fields (CLI-only)` in the KPI strip, plus the bottom dashed **Private Household Profile Boundary** panel offering a one-click **`📋 Copy CLI`** button for `hq memory profile get`) without ever serializing sensitive values into Console JSON or HTML.
- **Facts, Topic Wiki, Entity Dossiers & Compaction:** Lists durable `[PINNED]` rules alongside expiring operational constraints (each with a **`Prune`** button and top-level **`🧹 Compact Facts`** trigger), followed by searchable accordions for **Topic Wiki & Active Playbooks** and **Contact & Channel Dossiers**.

### 4. `Tokens` — Context Pressure, Disjoint Trees & Activity Charts

Agent bills and latency spikes usually hide inside three places: creeping context windows, silent subagent fan-out, and evicted prefix caches. `Tokens` turns raw JSONL transcripts into real-time cost and cache awareness:

![HQ Console Tokens tab displaying daily uncached burn (94k / 50.00M), 88.8% prefix cache hit ratio, Front Desk 512k context gauge sitting at 148k with 120k warn and 180k crit cold-wakeup tick marks, model/family stacked bar (Claude, Gemini Pro, Gemini Flash), and disjoint Front Desk coordinator vs subagent trees.](/images/screenshots/console-tokens.png)

![Lower half of the Tokens tab showing pure-SVG 7-day daily uncached bar chart, 24-hour hourly bar chart, and an active A1 FrontDeskContextBloat warning card explaining the 148k context length and 5-minute cold-wakeup cache risk.](/images/screenshots/console-tokens-charts.png)

*Tab 4 (`Tokens`): `~512k` context gauge (`120k`/`180k` cold-wakeup ticks), disjoint tree attribution, pure-SVG 7d/24h charts, and A1–A5 hygiene alerts.*

Four concrete gauges live here:
- **Context Pressure & Cold-Wakeup Ticks:** Shows the live coordinator thread against its **`~512k` auto-compaction ceiling** (`148k / 512k`) with **`120k warn`** and **`180k crit`** markers—placed specifically because upstream prompt caches typically expire after ~5 minutes of idle time, turning a lightweight follow-up at `148k+` into an expensive uncached prefill.
- **Per-Model & Family Attribution:** Breaks down turns, uncached input + output, cache read (`% hit`), estimated API-equivalent cost, and prefix-cache savings without vendor lock-in.
- **Disjoint Coordinator & Task Trees:** Separates parent `Self` spend from child `Subagents` without counting subagent turns twice under the coordinator total.
- **7-Day / 24-Hour SVG Trends & Hygiene Alerts:** Renders zero-library hoverable SVG bar charts alongside rule-based **A1–A5** warnings (`FrontDeskContextBloat`, recommending `/compact` or `hq release-desk`).

### 5. `Ops` — Gatekeeper Quota, Daemons & Turn Journal

Finally, `Ops` gives SRE-style visibility into background scheduling and automation health:

![HQ Console Ops tab displaying Background Auto Spawns Today (1/15) with BUDGET OK badge and HEARTBEAT_OK status, Scheduled Automations showing gmail-inbox-watch, morning-brief, and sleep-consolidate daemons alongside an overdue stale ad-hoc-cron card with Remove button, and Today's Turn Journal.](/images/screenshots/console-ops.png)

*Tab 5 (`Ops`): Daily auto-spawn quota meter (`1 / 15`), Core OS daemons (`Pause`/`Run Now`), overdue `stale` conversation-cron warning, and Turn Journal.*

- **Daily Auto-Spawn Circuit Breaker:** Enforces the background automation budget (`1 / 15` auto spawns today with `HEARTBEAT_OK`) and flips to `CIRCUIT OPEN` if runaway loops ever approach daily limits.
- **Scheduled Automations (Daemons + Chat Crons):** Separates managed OS triggers (`gmail-inbox-watch`, `morning-brief`, `sleep-consolidate`) with `Pause`/`Run Now` controls from recurring **conversation crons** (`ad-hoc-cron`)—flagging orphaned schedules whose conversation missed multiple runs with an amber **`stale`** badge and `Remove` button, while surfacing live connector auth expiry warnings inline.
- **Turn Journal & System Health:** Streams `Today's Turn Journal` chronologically right above the `hq doctor` System Health diagnostic grid.

---

## Part 2: How the Monitoring Dashboard Is Built & Calibrated

Building a five-tab dashboard covering approvals, worktrees, memory caps, and token analytics didn't require a single JavaScript framework dependency or external Go package.

![Two-column architecture diagram: Left shows the zero-build Go console state engine (internal/webui loadState, local/private/ redline, 5s /api/state JSON poll, <details> ID lock with outside inputs, x-sidecar-token + CSRF checks); Right shows the 639-session audit (2.93B gross tokens) fixing the 54.0% multi-model overwrite bug, 28.9% role-tier pricing drift, disjoint subagent tree double-counting, and 512k / 120k / 180k context thresholds.](/diagrams/console-system-architecture-en.svg)

*Under the hood: one zero-build Go template with stateful 5s DOM reconciliation, paired with telemetry math calibrated against 639 real sessions.*

### 1. Zero-Build Go Backend with Non-Destructive 5-Second Polling

We kept `go.mod` at **zero external dependencies**. Everything runs from a single ~`110 KB` HTML/CSS/Vanilla-JS template compiled straight into the `hq` binary:

- **SSR first paint + 5s `/api/state` poll:** Hitting `:4242` serves complete SSR HTML instantaneously, then refreshes JSON state every `5` seconds in the background.
- **Non-destructive `<details>` & input state:** Naive 5-second DOM swaps slam accordions shut while you read a topic dossier. Before swapping dynamic list markup, the client captures open `<details>` IDs (`openSet`, `openTopics`, `openEnts`) and restores them in place, while keeping filter inputs and buttons outside the replaced list containers so typing never drops focus.
- **PII & Write Isolation:** `internal/webui` surfaces `private/` counts (`CLI-only`) without ever serializing private values into JSON or HTML. Every state-mutating route (`Approve`, `Pause`, `Prune`) requires both `x-sidecar-token` (or same-origin loopback access) and per-page CSRF tokens.

### 2. Four Telemetry Bugs Uncovered by Auditing 639 Sessions (`2.93B` Gross Tokens)

When we built the `Tokens` tab, our earliest figures looked completely plausible—until we audited **`639` historical sessions (`2.93B` gross tokens, `90.845%` pooled prefix-cache hit ratio)** directly against raw JSONL step logs. Four real bugs surfaced immediately:

1. **The `54.0%` Multi-Model Session Overwrite Bug:**  
   Raw `transcript.jsonl` steps omit the model string, while per-turn `journal/*.json` files were scanned via `os.ReadDir` in lexical order (sorting `-10.json` ahead of `-2.json`) and collapsed into a single `ConversationMetrics.Model`. Whenever a thread mixed fast routing with heavier model reviews, one turn overwrote the entire conversation—misattributing **`153.4M` of `284.32M` uncached tokens (`54.0%`)** across just `13` mixed-model sessions.  
   *Fix:* Resolve and accumulate usage **per individual transcript step** keyed by that turn's executed model ID.

2. **`28.9%` Role-Tier Pricing Drift:**  
   Spawn metadata carries workflow tier labels (`quick`, `standard`, `deep`). Our early `NormalizeTier(tier, model)` checked role metadata *before* the actual model string—billing lightweight flash runs dispatched under `[Deep]` tasks at `5.0x` deep weight and distorting gross quota weights by **`28.9%`** (`23.0%` net across `34` mismatched sessions).  
   *Fix:* Derive pricing and multipliers strictly from the executed model via `ModelRatesPerMillion` and `ComputeQuotaCostAndSavings`.

3. **Subagent Tree Double-Counting:**  
   Ranked cost tables previously listed standalone child subagents alongside parent root tasks whose totals already folded in child spawns—allowing one root audit plus its workers to occupy multiple overlapping top rows.  
   *Fix:* Aggregate coordinator trees into strictly **disjoint `Self` vs. `Subagents` buckets** (`TopRootTrees`) with zero double-counting.

4. **Stale `256k` Compaction Ceilings vs. Empirical `~512k` & Cold Wakeups:**  
   Drawing the coordinator context bar out of `256k` proved wrong empirically once traces showed auto-compaction kicking in near **`~512k`**. Yet waiting until `400k+` to warn missed the real day-to-day failure mode: after `120k–180k`, any `>5m` break evicts upstream warm prefix cache and forces cold prefill wakeups.  
   *Fix:* Calibrate the ceiling to **`512k`** while marking **`120k warn`** and **`180k crit`** tick thresholds directly on the bar.

---

## Trade-offs & Quickstart

Polling full `/api/state` JSON every 5 seconds trades push-level sub-second updates for rock-solid simplicity—there is zero WebSocket connection state to recover across laptop sleep, and one JSON endpoint powers both integration tests and the live UI. Once vaults grow much larger, splitting cold 7-day trend aggregation from hot operational state is straightforward.

Try the full 5-tab monitoring dashboard locally in 30 seconds on an isolated synthetic workspace:

```sh
./bin/hq init --demo && ./bin/hq webui
```

- **Part 1 — Delivery Surfaces:** [How Antigravity UI Plugins, HTML Artifacts & `{{HQ_SYNC}}` Work Together](/en/blog/antigravity-ui-sidecar-and-artifacts/)
- **Part 3 — Composable Micro-Apps:** [Living Spaces: Zero-Token Composable Micro-Apps Compiled from JSON](/en/blog/living-spaces-zero-token-micro-apps/)
- **Source Code:** [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)
