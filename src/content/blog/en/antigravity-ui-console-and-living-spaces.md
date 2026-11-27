---
title: "Beyond Chat Walls: Dual-Surface Agent UIs in Pure Go (Desktop Webviews & Offline Mobile HTML)"
seoTitle: "Dual-Surface Agent UIs in Go: Desktop Sidecar & Mobile HTML"
description: "Auditing 639 sessions showed why chat tables fail. How one Go engine compiles Antigravity desktop panels, a 5-tab console, and Living Spaces in zero tokens."
ogImage: "/images/antigravity-ui-console-and-living-spaces-en.png"
ogImageAlt: "Beyond Chat Walls: Dual-Surface Agent UIs from One Zero-Dependency Go Binary — 5-Tab HQ Console Live & 8-Block Living Spaces."
pubDate: 2026-11-27
tags: ["ai", "agent", "antigravity", "ui", "golang", "architecture", "engineering", "productivity"]
draft: false
---

Text chat is a surprisingly hostile interface once an agent starts running real background work.

The moment you have two subagents editing separate repositories, an approval queue waiting on a signature, and token budgets ticking upward across turns, plain Markdown starts fighting you on three fronts:

1. **Chat spam vs. situational awareness:** Having the model dump status tables, branch lists, and pending checks into every reply burns thousands of output tokens and buries the actual conversation.
2. **The `localhost` phone cliff:** A clean dashboard served on `127.0.0.1:4242` works great at your desk and dies the second you switch to mobile—unless you run inbound network tunnels or expose auth ports on a work laptop.
3. **Structured plans stuck in prose:** When you need a sortable comparison matrix, an interactive route diagram, or a multi-phase countdown checklist, a linear chat stream forces the LLM to regenerate wall-after-wall of fragile text or HTML on every tiny edit.

While building **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**—a zero-dependency Go companion harness for Google Antigravity *(following earlier notes on [hooks](/en/blog/agent-harness-microkernel/), [sleep cycles](/en/blog/always-on-agents-local-first/), and [four-layer memory](/en/blog/building-agent-memory-agy-hq/))*—I redesigned our frontend layer to solve all three constraints with **one pure-Go template engine**.

---

## 1. Two Native UI Surfaces (Antigravity in 30 Seconds)

If you normally use Claude Code, Cursor, or OpenCode and haven't built on Google Antigravity, here is the 30-second mental model: Antigravity pairs an Electron desktop IDE with a cloud-relayed phone companion called **Remote Control**. Remote Control syncs conversation messages and file-based **Artifacts**, *not* arbitrary `127.0.0.1` TCP ports on your workstation.

Because of that split, Antigravity gives plugins and workspaces **two complementary UI primitives** that map cleanly to universal dual-surface constraints:

![Architecture diagram showing one pure-Go engine driving both Antigravity Desktop Sidecar UI Plugins (hq sidecar console proxy, preload.js x-sidecar-token + theme-change CSS) and Mobile HTML Artifacts (StaticMode inline JSON snapshots with 1-tap CLI clipboard buttons and outbound CSP lock), hydrated on Turn 1 via {{HQ_SYNC}}.](/diagrams/ui-antigravity-dual-surface-en.svg)

*One pure-Go compiler serving two UI surfaces: a live local Sidecar webview on desktop and a zero-network HTML Artifact on mobile—both rendered from the same underlying structs and template.*

### Surface A: Desktop Sidecar Aux Panes (`sidecar://`)

Think of a Sidecar Aux Pane like a VS Code Webview View inside an IDE sidebar. A plugin declares `"entrypoint": "SIDECAR_UI_ENTRYPOINT_AUX_PANE"` and `"has_web_ui": true` in `sidecar.json`, letting any turn drop a lightweight jump pill such as `` `[HQ Console](sidecar://agy-hq-console/)` `` without cluttering chat.

In `agy-hq`, `launch.sh` boots a pure-Go loopback proxy via **`hq sidecar console`** (falling back to Node `main.mjs` if needed) that lazily supervises our local daemon on `127.0.0.1:4242`. Inside the browser frame, **`preload.js`** does two essential jobs:

- **Authenticated mutating calls:** Attaches `x-sidecar-token` onto `window.sidecar.fetch` calls alongside CSRF checks so actions (approving proposals, pruning memory, pausing cron daemons) never leak across origins.
- **Live IDE theme inheritance:** Listens for Antigravity `theme-change` messages and forwards CSS variables (`--background`, `--card-bg`, `--border-color`, `--foreground`) directly into `:root`, matching light and dark editor themes cleanly.

### Surface B: Self-Contained HTML Artifacts (`generative_ui`)

*"Why not just run Tailscale or a Cloudflare Tunnel back to `:4242` from your phone?"* On a personal box with always-awake networking, tunneling works—until you are on a locked-down laptop, behind restrictive firewalls, or checking workspace state after your laptop sleeps.

Instead, Antigravity renders any `.html` file paired with `.metadata.json` (`"userFacing": true`) directly inside the **Artifact Pane** on both desktop and Mobile Remote Control—no inbound ports, tunnels, or external servers required. Inline chat embeds (`<agent-embed>`) cap cleanly at `500px` height; standalone artifacts open full-height for deep browsing.

### Killing Duplicate Templates & the `{{HQ_SYNC}}` Turn-1 Trick

Before this refactor, `:4242` ran `console.html` while a separate **841-line Go string-builder renderer** generated a stripped-down static snapshot—so tabs constantly drifted. Worse, having the assistant write pinned console files verbatim during Turn 1 burned roughly **`9,500` output tokens** per fresh thread.

Wait: if Go already holds the state, why not let `SessionStart` write `hq_console_live.html` straight to disk and leave the LLM out of it? **Platform constraint:** Antigravity only registers and surfaces an interactive Artifact card in the conversation UI when an agent tool call (`write_file` with `ArtifactMetadata`) creates the file inside that conversation's runtime artifact directory.

So we solved both cleanly:

- **One template, dual mode (`StaticMode`):** We deleted all 841 lines of the duplicate renderer. The exact same `console.html` (~110 KB raw template) now serves `:4242` **with 5-second `/api/state` JSON polling** (while preserving keyed `<details>` fold states in DOM) **or** compiles an offline `hq_console_live.html` snapshot (`StaticMode: true`) with inline `<script id="hq-bootstrap-state" type="application/json">` hydration and zero external network calls. On mobile, tapping **Approve**, **Reject**, **Prune**, **Compact**, or **Remove** copies the exact deterministic CLI command (`hq approve <id> --sha256=<prefix>`) to your clipboard to paste straight into chat.
- **`{{HQ_SYNC}}` Turn-1 hydration:** On Turn 1 of `[HQ] Front Desk`, the assistant issues two tiny `write_file` calls whose body is just `"{{HQ_SYNC}}"` (`~60` output tokens total). Our `PreToolUse` Go hook intercepts both writes, registers the UI artifacts natively in Antigravity, and swaps in the freshly rendered `hq_console.md` and `hq_console_live.html` bytes—while unchanged subsequent turns skip disk rewrites altogether.

---

## 2. Auditing 639 Real Sessions Fixed What the Console Hid

Before redesigning the dashboard layout, I audited **639 real sessions** in our local workspace logs (`2.93B` gross / `284.32M` uncached tokens at a `90.845%` pooled prefix-cache hit ratio). Three silent telemetry bugs popped right out of the data:

- **`54.0%` overwritten multi-model attribution:** Whenever one conversation routed turns across frontier reasoning models and lighter workers (`13` multi-model threads covering `153.4M` of our `284.32M` uncached tokens), our scanner sorted turn filenames lexicographically (`-10.json` before `-2.json`) and stamped the entire thread with one trailing model label.
- **`28.9%` role-tier billing drift:** Role prefixes (`"deep"` / `"quick"`) overrode the *actual* model that executed a step—charging cheap fast-tier worker calls at `5×` heavy-model quota weights (`28.9%` gross distortion).
- **A `256k` gauge hiding a `512k` ceiling:** The progress bar clamped against a stale `256k` denominator even though host compaction actually triggered near **`512k`**—while real uncached spend spikes (`>= 50k` cold wakeups after prefix-cache expiry) hit much earlier, which we now mark explicitly at **`120k warn`** and **`180k crit`**.

![Overview of the unified 5-tab HQ Console Live (Needs Me, Work, Memory, Tokens, Ops), showing the 3 telemetry fixes from 639 conversations, 40-line / 2.2 KB Memory Vault search with private/ DOM exclusion, calibrated 512k gauge with 120k/180k ticks, and stale chat cron removal.](/diagrams/ui-hq-console-5tabs-en.svg)

*One unified `console.html` template across 5 operational tabs: fixing broken attribution upfront turns telemetry into something you actually trust.*

Each of the **five tabs** earns its spot around concrete daily actions:

1. **`Needs Me` (Action Inbox):** Pending `SHA-256` outbound approvals rendered with full unescaped message blockquotes and PII risk warnings, expired proposals you can re-open for another 24 hours, 1-tap `Decision Cards`, and an Ideas backlog (`promote`, `snooze`, `dismiss`). When anything needs your sign-off, the console opens here; when queues are clear and branches are active, it lands on `Work`.
2. **`Work` (Tasks, Worktrees & Spaces):** Active tasks beside live `git worktree` and workspace status (clean/dirty state, writer locks, linked PRs), plus launchers into active **Living Spaces** (`Open Sandboxed Space ↗` on desktop, or copy-command buttons + `space_<slug>.html` offline artifacts under `StaticMode`).
3. **`Memory` (Vault Browser + Privacy Wall):** Paired directly with our four-layer memory design: shows `MEMORY.md`'s **`40`-line / `2,200`-byte** dual budget bar, broken-link alerts, instant client-side search, and scope pills (`All`, `Global`, `Repo`, `Domain`, `Pinned`, `Expiring <=72h`) across verified facts, collapsible Topic Wiki + Playbook accordions (`<details>` fold states preserved across 5-second polls), and entity dossiers—with **Prune** and **Compact Facts** actions. Crucially, personal autofill fields in `local/private/` are **never serialized into the HTML DOM**; the UI displays only an aggregate count plus a `CLI-only` note (`hq memory profile get`), guarded by regression tests.
4. **`Tokens` (Calibrated Multi-Model View):** `Today / 7d / 30d / All` windows, step-accurate model/family breakdowns, **disjoint coordinator and subagent trees** (zero double-counting child usage into parent totals), hoverable pure-SVG `7d` / `24h` bar charts, and the `512k` context bar with `120k` / `180k` markers.
5. **`Ops` (Daemons vs. Conversation Crons):** Daily background auto-spawn quota meter, persistent **Core OS Daemons** (`Pause`, `Resume`, `Run Now`), automated **stale `Conversation Crons`** detection with 1-click removal, delegated peer audit entries, and today's turn journal.

---

## 3. Declarative Micro-Apps Without LLM CSS Hallucination (`Living Spaces`)

Dashboards solve operational plumbing, but multi-day plans with shifting structure—vendor comparisons, launch war-rooms, interactive route maps—fail differently in plain chat: every checklist update forces an LLM to burn tokens re-emitting brittle Markdown or bespoke HTML.

So we built **Living Spaces** (`hq space`): agents maintain a concise typed JSON file (`local/living_spaces/<slug>/space.json`), and Go deterministically compiles a self-contained HTML5 micro-app in **0 extra LLM tokens**.

![Living Spaces pipeline diagram showing space.json, linked goals.json, and 0-token CLI dataSources compiled in pure Go into 8 composable blocks under strict XSS escaping, outbound CSP lock, sandbox="allow-scripts" iframe wrapping, and automatic Mobile Artifact mirroring.](/diagrams/ui-living-spaces-anatomy-en.svg)

*Zero LLM HTML generation: agents edit structured JSON once, and Go compiles sandboxed, offline-capable interactive apps identically for `:4242` and mobile panes.*

Here is what a minimal interactive space with a `goals`-synced checklist and `0`-token CLI `dataSources` actually looks like on disk:

```json
{
  "schemaVersion": 1,
  "slug": "q4-release-warroom",
  "theme": "modern",
  "locales": ["en", "zh"],
  "goalSlug": "q4-cutover",
  "dataSources": [
    { "id": "ds-ws", "kind": "hq_builtin", "target": "workspaces" }
  ],
  "blocks": [
    { "id": "kpis", "type": "kpi_strip", "showReadiness": true, "countdownAt": "2026-12-01T17:00:00Z" },
    { "id": "gates", "type": "checklist_ledger", "items": [{ "id": "tag-rc1", "title": { "en": "Freeze main & tag rc1" }, "status": "open" }] },
    { "id": "route", "type": "interactive_map", "map": { "viewBox": "0 0 800 400", "pins": [] } }
  ]
}
```

### Eight Composable Primitives Under Defense-in-Depth Isolation

Instead of unbounded DOM codegen, `internal/living` provides **8 structured blocks**:

| Block Type | Interactive Behavior Built Into Pure Go |
| :--- | :--- |
| **`kpi_strip`** | Status counters, target countdown timers, and live readiness meter |
| **`checklist_ledger`** | 3-state items (`confirmed` / `open` / `skipped`); offline toggles persist in `localStorage`, recompute readiness %, and generate `hq goals check-off <goal> <id>` copy buttons |
| **`comparison_table`** | Client-side numeric and lexical multi-column sorting (`↕ / ↑ / ↓`) |
| **`interactive_map`** | Pure inline SVG zones, solid/dashed polylines, and keyboard-navigable pins wired to a `← Prev / Next →` detail rail |
| **`timeline_accordion`** | Multi-phase schedules with `Expand all` / `Collapse all` and callouts |
| **`metric_bars`** | Proportional bars with configurable `warnMarkerPct` / `critMarkerPct` ticks |
| **`story_cards` & `callout_notes`** | Spotlight cards with `<details>` expansions plus copy-command decision boxes |

Every compiled page also bundles **5 editorial themes** (`modern`, `editorial`, `heritage`, `ocean`, `forest`), persistent light/dark mode (`◐`), `perspectives` tabs, `groups` pills, text search, zero-request `data-i18n` language toggles (`English / 中文`), and `hq space refresh <slug>` CLI updates via `dataSources`.

Security deserves clear wording rather than buzzwords here. Because self-contained offline artifacts use inline JS for sorting and maps without external `<script src>` fetches, the raw HTML response carries:

```text
Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
```

That CSP header alone does **not** block XSS if raw HTML weren't escaped (`script-src 'unsafe-inline'` allows inline execution). Instead, defense-in-depth splits cleanly into three layers:

1. **Injection prevention in Go:** Strict typed structs, Go `html/template` escaping, JSON `</script>` breakout neutralization, and `viewBox`/point/`href` (`https://`, `http://`, `conversation://` allowlist) + `data:image` sanitization stop arbitrary markup or SVG script smuggling.
2. **Origin isolation on desktop (`living_spaces_http.go`):** `/living-spaces/<slug>` wraps `/living-spaces/<slug>/raw` inside **`<iframe sandbox="allow-scripts">`**—explicitly **omitting `allow-same-origin`** so rendered spaces run in a unique opaque origin and cannot access `:4242` mutating APIs or `x-sidecar-token` *(while `console.html` itself escapes all `Needs Me` previews via `html/template` and JS `escapeHTML`)*.
3. **Egress & form lock:** `default-src 'none'`, `base-uri 'none'`, and `form-action 'none'` prevent outbound `fetch`, external scripts, nested frames, and HTML form exfiltration across both browser tabs and Antigravity Mobile.

---

## 4. Honest Trade-Offs & Patterns Portable Outside Antigravity

Choosing pure Go `html/template` rendering and offline snapshots over a React + WebSocket stack keeps `agy-hq` fast and zero-dependency, with two real UX compromises:

1. **Eight structured schemas vs. free-form canvas apps:** Living Spaces handle checklists, sortable matrices, phased timelines, and vector maps cleanly on the first try; if you truly need bespoke canvas physics or dynamic forms, open-ended HTML artifacts fit better.
2. **Mobile `StaticMode` uses copy-paste CLI commands, not 1-tap silent RPCs:** Because phones don't reach `127.0.0.1:4242`, checking off an item or clicking **Approve** copies a deterministic `hq ...` command you paste into Antigravity chat—which does add a paste-and-dispatch step over real push buttons, though it keeps every mobile state mutation auditable in conversation logs.

If you are building with **Claude Code, Cursor, Codex CLI, or OpenCode**, three pieces transfer cleanly without Antigravity:

- Serving one template as both a live loopback app and a zero-network `<script type="application/json">` offline snapshot with copyable CLI buttons.
- Replacing `9k`-token LLM boilerplate writes with a 1-line placeholder intercepted inside pre-tool hooks.
- Compiling LLM-edited JSON schemas in backend code instead of asking models to rewrite raw HTML/CSS per state tick.

---

## Try It Locally in 60 Seconds (`--demo`)

Everything—the pure-Go `hq sidecar console`, `{{HQ_SYNC}}` Turn-1 hydration, unified 5-tab `HQ Console Live`, calibrated `512k` token observability, `Memory` privacy redline, and 8-block `Living Spaces` compiler—is open source (Apache 2.0, zero external Go dependencies) at **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**.

```bash
git clone https://github.com/zjshen14/agy-hq.git && cd agy-hq
./scripts/bootstrap.sh --demo
./bin/hq status
./bin/hq webui          # launches the 5-tab Console & sandboxed /living-spaces/ on 127.0.0.1:4242
```

Inside Antigravity, open the repo, send one message in `[HQ] Front Desk`, and trigger `` `[HQ Console](sidecar://agy-hq-console/)` `` alongside auto-hydrated mobile artifacts in the right pane.
