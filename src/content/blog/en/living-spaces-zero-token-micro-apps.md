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

For quick answers, coding diffs, and single-turn research lookups, plain chat and Markdown files are unbeatable.

But once you start managing a **multi-day launch cutover**, a multi-country travel itinerary, or an evolving technical trade-off matrix, linear chat breaks down immediately. Every time a latency target moves or one checklist item gets confirmed, asking the LLM to regenerate a massive comparison table or bespoke React widget wastes thousands of tokens, scrambles formatting, and drops the user's active filter state.

Inside **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** *(the companion Go harness covered in [Part 1](/en/blog/antigravity-ui-sidecar-and-artifacts/) and [Part 2](/en/blog/agy-hq-monitoring-dashboard-console/))*, we solved that with **`Living Spaces`** (`internal/living/`): a **zero-token deterministic micro-app compiler** that turns structured JSON specs into portable, interactive, bilingual HTML applications—isolated behind a three-layer browser sandbox. It is a pattern you can adopt cleanly on top of Claude Code, MCP apps, or any local agent harness.

---

## 1. Show, Don't Tell: One Compact `space.json` Compiled Live

Before unpacking compiler internals, look at what `hq space create --from-json=space.json` builds from a declarative `SpaceDoc` JSON spec *(arrays trimmed below for readability)*:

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

Fed into the Go compiler in **`0` LLM output tokens**, that specification emits an offline-ready responsive HTML application:

![Live Desktop screenshot of the compiled q4-edge-cutover Living Space in the heritage theme showing Hero banner, EN/中文 language toggle, light/dark toggle, perspective and region filter pills, live Cutover Window countdown (7d 0h 59m), 2/3 readiness bar (with 1 open and 1 skipped excluded from denominator), and pure-SVG Rollout Traffic Topology interactive_map with Pin 2 selected and Previous/Next inspector card.](/images/screenshots/living-space-top-en.png)

![Lower half of the compiled q4-edge-cutover Living Space after checking off the open milestone: showing the burgundy Local checklist updated sync bar with Copy Sync Cmd button, confirmed and collapsed Skipped rows, p99-sorted Regional POP Telemetry table, and SLO Headroom metric bars with warn and crit cutoff markers.](/images/screenshots/living-space-blocks-en.png)

*Real `--demo` desktop compilation of `q4-edge-cutover`: zero-network bilingual switching, SVG pin inspection, interactive goal checklist + sync command bar, client-sorted matrix (`P99 LATENCY ↑`), and warn/crit SLO bars. Note `READINESS` counts `2 / 3 (66%)` because the `Skipped` tombstone item (`won't re-suggest`) is excluded cleanly from the denominator.*

Because the compiled HTML uses inline responsive flexbox and grid CSS with zero external stylesheets or CDNs, the exact same file stacks cleanly at phone width (`390x840`) inside mobile **Remote Control**:

![Mobile 390x840 responsive screenshot of the q4-edge-cutover Living Space showing stacked hero language pills, wrapped perspective filters, search bar, and KPI readiness cards showing 3/3 (100%) after checking off the open gate.](/images/screenshots/living-space-mobile-en.png)

*Mobile viewport (`390x840`): wraps cleanly for on-the-go status inspection inside Antigravity Remote Control without horizontal scrolling.*

---

## 2. Inside the Compiler: 8 Blocks, 5 Themes & 0-Token Maintenance

Why restrict the model to typed JSON instead of asking it to write bespoke React or Tailwind on every request?

Because **models excel at structuring domain facts**, whereas **deterministic compilers excel at visual hierarchy, accessibility, state safety, and zero-cost refreshes**. Compiling inside `internal/living/` means those ergonomics stay consistent across every workflow:

- **8 Typed Composable Blocks:**
  1. `kpi_strip`: High-signal summary cards, timezone-aware countdown timers (`hq-countdown`), and live goal readiness meter.
  2. `interactive_map`: Pure-SVG zones, dashed/solid routes, clickable numbered pins, legend pills, `← Prev` / `Next →` tour rail, and detail inspector cards.
  3. `checklist_ledger`: Three-state operational ledger separating **`Open`**, **`Confirmed`**, and **`Skipped`** *(tombstone: "won't re-suggest")* rows. Clicking a checkbox updates state client-side and reveals the accented **`✓ Local checklist updated · 📋 Copy Sync Cmd`** bar—emitting `hq goals check-off <goalSlug> <id>` so explicit vault mutations remain copy-pasted and deliberate *(inside a `null`-origin iframe sandbox where `localStorage` throws `SecurityError`, the UI gracefully falls back to in-memory toggle state via `try/catch`)*.
  4. `comparison_table`: Multi-column matrix with client-side column header sorting (`↑`/`↓`).
  5. `metric_bars`: Percentage bars with threshold tick marks (`warnMarkerPct`, `critMarkerPct`).
  6. `timeline_accordion`: Sequential runbooks and itineraries with an Expand All toggle.
  7. `callout_notes`: Focused alert cards supporting deep links and one-tap CLI copy buttons.
  8. `story_cards`: Narrative highlights (supporting optional verified Base64 `ImageDataURI` previews) filtered jointly alongside map pins by `perspectives` and `groups`.
- **5 Built-In Themes + Client Dark Mode:** Switchable across `modern`, `editorial`, `heritage` (featured above), `ocean`, and `forest`, plus an instant `◐` dark/light toggle.
- **Zero-Token Live Refresh (`refresh` & `sync-goal`):**  
  - Running `hq space refresh <slug>` re-evaluates declared `dataSources` (`workspaces`, `goals`, `delegates`, `obs`, or allowlisted `trusted_argv` commands) directly inside Go and recompiles HTML in **zero model tokens**.
  - Running `hq space sync-goal <slug>` pulls the linked `hq goals checklist` (`open` | `confirmed` | `skipped` items managed via `hq goals checklist <add|confirm|skip|list>`) straight from `local/memory/goals.json` into `kpi_strip` and `checklist_ledger` in **zero model tokens**.
- **Bilingual `data-i18n` Switching (Honest Detail):** Every `LocalizedText` object (`{ "en": "...", "zh": "..." }`) compiles into inline dictionaries swapped cleanly in-browser via **`English` / `中文`** toggle buttons with zero reload. Built-in UI chrome labels (such as `All Views`, `Filter this space…`, and `READINESS`) and single-string entries pulled from `goals.json` remain English in `render.go` today.

---

## 3. Defense-in-Depth: Sandboxing Model-Authored Micro-Apps Away from HQ Secrets

If you allow an AI assistant to assemble rich HTML UIs—and view them inside the same `hq webui` host that guards **GitHub PR merges, Gmail drafts, Google Chat, and SHA-256 approvals**—you must treat every Space artifact as **untrusted HTML/JS**. One poisoned PDF inside `inbox/` manipulating a `space.json` field should never be able to read a CSRF token or click `Approve`.

`agy-hq` isolates Living Spaces across three explicit security boundaries:

![Three-layer defense-in-depth architecture diagram: space.json compiles via Go strings.Builder and html.EscapeString plus SVG/URL allowlists into standalone index.html, renders inside an iframe omitting allow-same-origin for an isolated null origin at /living-spaces/<slug>/raw, and locks down network egress with Content-Security-Policy default-src 'none'.](/diagrams/living-spaces-compiler-security-en.svg)

*Three enforcement boundaries between a Living Space and `agy-hq`'s privileged control plane.*

1. **Layer 1 — Strict Compile-Time Escaping & Allowlists (`internal/living`):**  
   Compiled via Go's **`strings.Builder`** with **`html.EscapeString`** and safe JS string literals (no unescaped template holes). Inside `interactive_map` and cards, **`reSafeTone`** restricts CSS class tones to `[a-z0-9_-]+`, **`safeViewBox`** parses strictly four finite dimensions, **`safeSVGPoints`** strips invalid polyline coordinates, **`safeHref`** allows only `http://`, `https://`, and sanitized **`conversation://`** deep links *(rejecting `javascript:` and `data:` navigation XSS)*, and **`reDataImageURI`** restricts `StoryCard` images strictly to verified Base64 `data:image/*` URIs.
2. **Layer 2 — Opaque Null-Origin `<iframe>` Sandbox on `127.0.0.1:4242`:**  
   Clicking `Open Sandboxed Space ↗` inside HQ Console (`internal/webui/living_spaces_http.go`) serves the compiled page inside:
   ```html
   <iframe sandbox="allow-scripts" src="/living-spaces/q4-edge-cutover/raw"></iframe>
   ```
   Notice what flag is **deliberately omitted**: **`allow-same-origin`**. Without it, Chromium forces the Living Space into an opaque **`null` origin**. Even if a hypothetical Layer-1 bypass somehow injected arbitrary JavaScript, the browser physically blocks it from reading parent Console cookies, touching `window.parent`, accessing `x-sidecar-token`, or calling HQ Console's `POST` endpoints.
3. **Layer 3 — Outbound Network Lockdown (`Content-Security-Policy`):**  
   Every `/living-spaces/<slug>/raw` response ships a strict CSP header:
   ```text
   default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
   ```
   Even when opened standalone directly off disk or at `/raw`, `fetch()`, `XMLHttpRequest`, WebSockets, remote fonts, remote `<img src>`, `<base>` hijacking, and HTML form submissions are **blocked cleanly at the browser runtime**.

---

## Trade-offs, Limits & Full 3-Part Series

Two honest design boundaries keep `Living Spaces` practical:
- **Reach for Markdown first on single-turn work:** Quick diffs, scratch scripts, and one-off lookups belong in plain notes or chat, not JSON schemas. Living Spaces pay off on **multi-day, revisit-heavy workflows** where structured filters, checklists, and tables evolve over time.
- **Static re-compile + inline CSP trade-off:** Updating data requires re-running `hq space refresh` or `sync-goal` (`0` tokens) rather than pushing over live sockets, and bundling inline interactivity uses `script-src 'unsafe-inline'`—which is precisely why Layer 2 (`null` origin) and Layer 3 (`default-src 'none'`) isolate both host privileges and network egress.

Reproduce the full demo workspace locally in one command:

```sh
./bin/hq init --demo && ./bin/hq webui
```

- **Part 1 — Delivery Surfaces:** [How Antigravity UI Plugins, HTML Artifacts & `{{HQ_SYNC}}` Work Together](/en/blog/antigravity-ui-sidecar-and-artifacts/)
- **Part 2 — Monitoring Dashboard:** [Inside `HQ Console Live`: The 5-Tab Monitoring Dashboard for Personal Agent Systems](/en/blog/agy-hq-monitoring-dashboard-console/)
- **Source Code:** **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**
