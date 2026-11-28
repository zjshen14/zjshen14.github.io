---
title: "Living Spaces: Zero-Token Composable Interactive Micro-Apps Compiled from JSON"
seoTitle: "Living Spaces: Zero-Token JSON Micro-Apps with CSP Sandboxing"
description: "Why long-horizon plans choke prose chat—and how agy-hq compiles one space.json into bilingual interactive HTML micro-apps in 0 LLM tokens inside a 3-layer CSP sandbox."
ogImage: "/images/living-spaces-zero-token-micro-apps-en.png"
ogImageAlt: "Living Spaces: Zero-Token Composable Micro-Apps with SVG Pin Maps, Sortable Matrices, Goal-Synced Checklists, and 3-Layer Null-Origin CSP Isolation."
pubDate: 2026-11-27T12:00:00Z
tags: ["ai", "agent", "ui", "security", "golang", "architecture", "engineering", "productivity"]
draft: false
---

For quick answers, code diffs, and one-off lookups, plain chat and Markdown files are unbeatable.

But once you start managing a **multi-day launch cutover**, a multi-city itinerary, or an evolving comparison matrix, linear chat breaks down fast. Every time a latency target shifts or one gate gets checked off, asking the LLM to regenerate a massive table or bespoke web page burns thousands of tokens, scrambles formatting, and resets the filters you were looking at.

Inside **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** *(following [Part 1](/en/blog/antigravity-ui-sidecar-and-artifacts/) and [Part 2](/en/blog/agy-hq-monitoring-dashboard-console/))*, we solved that with **`Living Spaces`** (`internal/living/`): a **deterministic micro-app compiler** locked inside a three-layer browser sandbox.

To be precise about **"0 tokens"**: the model spends tokens **once**, authoring a small structured `space.json` spec. Everything after that—compiling the HTML, refreshing live data, syncing checklists, switching languages, and re-theming—runs in Go with **zero model tokens**. That *"model writes what; compiler handles how"* pattern transfers cleanly to Claude Code, MCP apps, or any local agent harness.

---

## 1. Show, Don't Tell: One Compact `space.json` Compiled Live

Here is the entire contract between the model and the compiler *(arrays trimmed below for readability)*. It is all the model writes—listing *what* to display and nothing about *how*:

```json
{
  "schemaVersion": 1,
  "slug": "q4-edge-cutover",
  "theme": "heritage",
  "goalSlug": "q4-edge-cutover",
  "title": { "en": "Q4 Edge Proxy Cutover (Demo)", "zh": "Q4 边缘网关切换作战室（演示）" },
  "locales": ["en", "zh"],
  "perspectives": [
    { "id": "eng",  "label": { "en": "Engineering Detail", "zh": "工程实施视角" } },
    { "id": "exec", "label": { "en": "Executive Summary",  "zh": "负责人概览" } }
  ],
  "dataSources": [
    { "id": "ds-ws", "kind": "hq_builtin", "target": "workspaces" }
  ],
  "blocks": [
    { "id": "readiness-kpis", "type": "kpi_strip", "countdownAt": "2026-12-05T17:00:00Z", "showReadiness": true },
    { "id": "topology-map",   "type": "interactive_map", "map": { "zones": [], "paths": [], "pins": [] } },
    { "id": "checklist",      "type": "checklist_ledger", "title": { "en": "Cutover Gate Checklist" } },
    { "id": "region-matrix",  "type": "comparison_table", "columns": [], "rows": [] },
    { "id": "lat-bars",       "type": "metric_bars", "bars": [] }
  ]
}
```

Running `hq space create --from-json=space.json` deterministically compiles that JSON into an offline-capable HTML app in **`0` LLM output tokens**:

![Live Desktop screenshot of the compiled q4-edge-cutover Living Space in the heritage theme showing Hero banner, EN/中文 language toggle, light/dark toggle, perspective and region filter pills, live Cutover Window countdown (7d 0h 59m), 2/3 readiness bar (with 1 open and 1 skipped excluded from denominator), and pure-SVG Rollout Traffic Topology interactive_map with Pin 2 selected and Previous/Next inspector card.](/images/screenshots/living-space-top-en.png)

![Lower half of the compiled q4-edge-cutover Living Space after checking off the open milestone: showing the burgundy Local checklist updated sync bar with Copy Sync Cmd button, confirmed and collapsed Skipped rows, p99-sorted Regional POP Telemetry table, and SLO Headroom metric bars with warn and crit cutoff markers.](/images/screenshots/living-space-blocks-en.png)

*Real `--demo` desktop compilation of `q4-edge-cutover`: zero-network bilingual switching, clickable SVG pin tour, interactive checklist + sync bar, client-sorted telemetry table (`P99 LATENCY ↑`), and threshold markers. `READINESS` reads `2 / 3 (66%)` because the `Skipped` ("won't re-suggest") item is excluded from the denominator.*

Because layout styling ships inline with responsive CSS grid and flexbox, the exact same file stacks cleanly at phone width (`390x840`) inside mobile **Remote Control**:

![Mobile 390x840 responsive screenshot of the q4-edge-cutover Living Space showing stacked hero language pills, wrapped perspective filters, search bar, and KPI readiness cards showing 3/3 (100%) after checking off the open gate.](/images/screenshots/living-space-mobile-en.png)

*Mobile viewport (`390x840`): stacks cleanly for quick phone review inside Remote Control with zero horizontal scroll.*

---

## 2. Inside the Compiler: 8 Blocks, 5 Themes & 0-Token Maintenance

Why restrict the model to typed JSON instead of asking it to code bespoke React components every time? Because **models excel at structuring facts**, while **deterministic compilers guarantee layout consistency, accessibility, state safety, and free refreshes**.

| Block | What it's for |
|---|---|
| **`kpi_strip`** | Headline numbers, timezone countdown timer, and live goal readiness meter |
| **`interactive_map`** | SVG zones and paths with clickable numbered pins and a `← Prev` / `Next →` tour |
| **`checklist_ledger`** | Three-state ledger (`Open` / `Confirmed` / `Skipped` tombstones) that hands you a sync command |
| **`comparison_table`** | Client-side sortable multi-column matrix (`↑`/`↓` on any header) |
| **`metric_bars`** | Percentage bars overlaid with warn and critical threshold ticks |
| **`timeline_accordion`** | Step-by-step runbooks or itineraries with Expand All toggle |
| **`callout_notes`** | Action cards with deep links and copy-to-clipboard CLI buttons |
| **`story_cards`** | Narrative highlight cards filtered jointly alongside map pins by perspective and tag |

Ticking a box in `checklist_ledger` only updates the page visually. To make the change stick in your vault, the banner reveals a one-line **`hq goals check-off <goalSlug> <itemID>`** command to paste in chat—**the page never mutates your vault behind your back**.

### Think of Refreshes Like Live Spreadsheet Formulas

Once the JSON declares *where* dynamic data comes from and sets one of five built-in themes (`modern`, `editorial`, `heritage`, `ocean`, `forest`, plus dark/light `◐`), three zero-token CLI commands keep the compiled HTML current:

- **`hq space refresh <slug>`:** Re-evaluates declared data sources (worktrees, goals, delegates, token stats, or allowlisted `trusted_argv` commands) and recompiles the page locally.
- **`hq space sync-goal <slug>`:** Pulls the latest three-state checklist items from the linked goal cleanly into `kpi_strip` and `checklist_ledger`.
- **`hq space export-artifact <slug>`:** Exports the self-contained HTML into the active conversation directory so it appears on mobile Remote Control.

None of these call the model. And for bilingual views, every `{ "en": "...", "zh": "..." }` string compiles into inline `data-i18n` dictionaries switched immediately via **`English` / `中文`**. *(Honest boundary: built-in UI chrome like `All Views`, `Filter this space…`, and single-string entries synced from `goals.json` still render in English today.)*

---

## 3. Defense-in-Depth: Sandboxing Model-Authored Apps Away from HQ Secrets

If your local web server hosts **GitHub PR merges, Gmail drafts, Google Chat, and SHA-256 approvals**, you must treat every Living Space HTML file as **untrusted code**. One poisoned PDF inside `inbox/` manipulating a `space.json` field must never be able to read a CSRF token or trigger `Approve`.

`agy-hq` enforces three independent isolation boundaries:

![Three-layer defense-in-depth architecture diagram: space.json compiles via Go strings.Builder and html.EscapeString plus SVG/URL allowlists into standalone index.html, renders inside an iframe omitting allow-same-origin for an isolated null origin at /living-spaces/<slug>/raw, and locks down network egress with Content-Security-Policy default-src 'none'.](/diagrams/living-spaces-compiler-security-en.svg)

*Three enforcement boundaries between a Living Space and `agy-hq`'s privileged control plane.*

1. **Layer 1 — Strict Compile-Time Escaping & Allowlists (`internal/living/`):**  
   Every string passes through Go's `strings.Builder` and `html.EscapeString`, with zero raw template holes. Each field the model controls is held to a strict shape *(enforced by `safeHref` and helpers in `internal/living/`)*:
   - **Color tones:** lowercase letters, digits, `-` and `_` only—nothing can break out of a CSS class.
   - **SVG geometry:** finite numbers only—nothing can be smuggled into map coordinates.
   - **Links:** `http://`, `https://`, or `conversation://` only (`javascript:` and `data:` links are rejected).
   - **Images:** verified inline Base64 images only—no external URLs.

2. **Layer 2 — Opaque `null`-Origin `<iframe>` Sandbox on `:4242`:**  
   Clicking `Open Sandboxed Space ↗` inside HQ Console wraps the compiled space inside:
   ```html
   <iframe sandbox="allow-scripts" src="/living-spaces/q4-edge-cutover/raw"></iframe>
   ```
   Notice the flag we deliberately **omitted**: **`allow-same-origin`**. Without it, the browser treats the Space as coming from nowhere (an opaque **`null` origin**)—like a guest in a locked room with no keys. Even if script slipped past Layer 1, it cannot read parent cookies, touch `window.parent`, see `x-sidecar-token`, or reach Console write APIs. *(A clean side effect of that `null` origin: `localStorage` throws `SecurityError`, so checklist ticks gracefully fall back to in-memory state via `try/catch`.)*

3. **Layer 3 — Outbound Network Lockdown (`Content-Security-Policy`):**  
   Every `/living-spaces/<slug>/raw` HTTP response ships a zero-egress CSP header:
   ```text
   default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
   ```
   Even if someone opens the `/raw` URL directly in its own browser tab outside the iframe, the runtime blocks `fetch()`, `XMLHttpRequest`, WebSockets, remote fonts or images, `<base>` hijacking, and HTML form posts.

---

## Trade-offs, Quickstart & Series Takeaways

Two practical boundaries keep `Living Spaces` honest:
- **Reach for Markdown first on single-turn work:** Quick diffs and one-off lookups belong in plain text or chat. Living Spaces pay off on multi-day plans revisited repeatedly with structured filters and checklists.
- **Static re-compiles & inline scripts:** Data updates require re-running `hq space refresh` or `sync-goal` (`0` tokens), and shipping one portable file uses inline scripts—so CSP must allow `'unsafe-inline'`. That's the explicit trade-off of a single-file app, and why Layers 2 and 3 lock down both host privileges and network egress.

Across all three parts: **Part 1** put one template across desktop and phone surfaces, **Part 2** turned that UI into an honest 5-plane monitoring dashboard, and **Part 3** let the agent generate interactive micro-apps without writing HTML or touching secrets. The common thread: **the model decides *what*; deterministic code handles *how*, every time, for free.**

Run the isolated demo locally, open **Work → Open Sandboxed Space ↗**, and click through `q4-edge-cutover`:

```sh
./bin/hq init --demo && ./bin/hq webui
```

### Full Series
- **Part 1 — Delivery Surfaces:** [One Template, Two Surfaces: How Antigravity Sidecars, Artifacts & `{{HQ_SYNC}}` Work](/en/blog/antigravity-ui-sidecar-and-artifacts/)
- **Part 2 — Monitoring Dashboard:** [Inside `HQ Console Live`: The 5-Tab Monitoring Dashboard for Personal Agent Systems](/en/blog/agy-hq-monitoring-dashboard-console/)
- **Source Code:** **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**
