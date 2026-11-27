---
title: "How Antigravity UI Plugins, HTML Artifacts & {{HQ_SYNC}} Work Together"
seoTitle: "Antigravity UI Sidecar Plugins, HTML Artifacts & {{HQ_SYNC}}"
description: "How Antigravity separates desktop AUX_PANE webview plugins from mobile HTML artifacts—and how one pure-Go template + Turn-1 {{HQ_SYNC}} serves both surfaces."
ogImage: "/images/antigravity-ui-sidecar-and-artifacts-en.png"
ogImageAlt: "How Antigravity UI Plugins, HTML Artifacts and {{HQ_SYNC}} Work: AUX_PANE Desktop Sidecar, StaticMode Phone Snapshots, and PreToolUse Hydration."
pubDate: 2026-11-27T10:00:00Z
tags: ["ai", "agent", "antigravity", "ui", "golang", "architecture", "engineering", "productivity"]
draft: false
---

If you build coding harnesses or agent orchestrators, plain chat walls hit an ergonomic cliff the moment your agent does real background work. Dumping branch tables, pending approvals, and token logs into every turn burns thousands of output tokens and buries the actual conversation.

But moving that dashboard to `http://127.0.0.1:4242` reveals a second cliff the minute you walk away from your desk: **your phone cannot reach `127.0.0.1`**.

While building **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**—a zero-dependency Go companion harness for Google Antigravity *(alongside earlier deep dives into [hooks](/en/blog/agent-harness-microkernel/), [memory](/en/blog/building-agent-memory-agy-hq/), and [safe RSI](/en/blog/building-safe-self-improving-agent-harness-rsi/))*—I had to wire one UI architecture across **two completely different Antigravity delivery surfaces**:

1. **Desktop IDE Sidecar UI Plugins** running live interactive webviews beside your code.
2. **Conversation HTML Artifacts** relayed automatically by Antigravity's mobile **Remote Control** companion when desktop localhost is unreachable.

Here is how Antigravity's dual-surface UI mechanism works under the hood, why we retired an 841-line `console_space.go` adapter in favor of `StaticMode`, and how a 60-token Turn-1 sentinel (`{{HQ_SYNC}}`) stopped the model from rewriting 100 KB of HTML in chat.

---

## 1. Antigravity in 30 Seconds: Sidecar Webviews vs. HTML Artifacts

If you normally work in Claude Code, Cursor, or OpenCode, Antigravity splits the operator experience across two native shells:

- **Desktop IDE:** An Electron editor where plugins can register custom panels directly beside the chat pane.
- **Mobile Remote Control:** A companion phone client that syncs conversation turns and rendered **Artifacts** (files inside `<appDataDir>/brain/<conversation-id>/`) over Antigravity's relay—*without* forwarding arbitrary local TCP ports from your workstation.

![Architecture diagram comparing Antigravity's two UI surfaces: on desktop, sidecar.json AUX_PANE launches launch.sh (Go hq sidecar console primary, Node main.mjs fallback) and preload.js provides sidecar.fetch token injection plus theme CSS variables; on mobile Remote Control, StaticMode renders SSR HTML plus #hq-bootstrap-state JSON inside hq_console_live.html with clipboard command buttons.](/diagrams/ui-sidecar-dual-surface-en.svg)

*One Go backend feeds two delivery paths: live loopback sidecar proxies on desktop, and zero-network self-contained HTML artifacts on mobile.*

### Surface A: Inside an Antigravity UI Sidecar Plugin (`AUX_PANE`)

In `.agents/plugins/agy-hq/sidecars/agy-hq-console/`, the plugin registers a UI sidecar cleanly via `sidecar.json`:

1. **Declarative entrypoint (`SIDECAR_UI_ENTRYPOINT_AUX_PANE`):** Tells Antigravity to host the panel in the IDE's auxiliary pane and lets users open it via a native chat pill rendered inside Antigravity (`[Interactive Console](sidecar://agy-hq-console/)`).
2. **Go-first launcher (`launch.sh`):** Prefers our compiled zero-dependency binary (`hq sidecar console`), automatically falling back to Node `main.mjs` if the CLI binary isn't on `PATH` yet.
3. **Ephemeral auth + IDE theme bridge (`preload.js`):** Antigravity allocates an isolated per-session secret (`x-sidecar-token`), and `preload.js` attaches it inside **`window.sidecar.fetch`** (invoked by our dashboard client) while forwarding Antigravity IDE `theme-change` events into CSS custom properties on `document.documentElement`—which `console.html` maps onto `--background`, `--card-bg`, `--border-color`, and `--foreground` so the panel blends cleanly with light and dark themes.
4. **Loopback proxy on `127.0.0.1:4242`:** Reads and mutations inside the desktop sidecar hit the live Go HTTP server (`./bin/hq webui`), polling `/api/state` every 5 seconds with full interactive approve/pause/run buttons.

### Surface B: HTML Artifacts & the Mobile `localhost` Cliff

Why not just tell mobile users to run Tailscale or Cloudflare Tunnels and open `:4242` in Safari?

Because two everyday constraints break port forwarding cleanly:
- **Workstations sleep and close lids:** Even with a mesh VPN, a sleeping laptop isn't serving HTTP requests while you check alerts away from your desk.
- **Managed devices block inbound tunnels:** Corporate laptops and locked-down phones often forbid persistent reverse tunnels or VPN side-loading altogether.

Antigravity already solves transport for **conversation Artifacts**: any standalone HTML file written inside the conversation's artifact directory (`hq_console_live.html`) syncs automatically as an embedded interactive preview inside the mobile **Artifact Pane**—with no SSH tunnel, no exposed local port, and no outbound network assumption.

The catch? Because an HTML Artifact renders inside a sandboxed offline viewer with zero access to `127.0.0.1:4242`, any button that expects `POST /api/approve` would silently fail on mobile unless the page itself adapts cleanly. *(Note: `hq_console_live.html` keeps `_live` in its filename for historical continuity—distinguishing interactive HTML from plain Markdown `hq_console.md` even when compiled offline in `StaticMode`.)*

---

## 2. Retiring an 841-Line Adapter (`console_space.go`) with `StaticMode`

Our first attempt split desktop and mobile rendering cleanly—too cleanly: `internal/webui/assets/console.html` powered `127.0.0.1:4242`, while an **`841`-line Living Space adapter (`internal/webui/console_space.go`)** built `hq_console_live.html` separately for mobile snapshots.

Within two weeks, maintaining two views of the same agent state turned into pure drift. Every new panel, warning threshold, or telemetry column landed on `:4242` first and lagged behind in `console_space.go`.

So we deleted all **`841` lines of `console_space.go`** *(commit `2a03953`)* and unified both surfaces behind **one dual-mode ~110 KB Go HTML template (`console.html`)** toggled by a single boolean (`StaticMode: true | false`):

- **Identical Go data loader:** Both desktop `webui` and offline artifact renders pull from the same Go state loader (`loadState` / `RenderStaticConsoleHTML`), omitting `local/private/` raw credentials identically.
- **SSR HTML + `#hq-bootstrap-state` hydration:** When `StaticMode` is `true`, Go SSR-renders all tabs into `hq_console_live.html` and embeds compact observability and memory bootstrap JSON inside `<script id="hq-bootstrap-state" type="application/json">` (`StateBootstrapJSON`) so offline SVG charts and search filters initialize with zero external script or network dependencies. Where **`LIVE`** sits on desktop, mobile shows a cyan **`SNAPSHOT`** badge and disables the 5-second `/api/state` poller.
- **Client-side tabs still work 100% offline:** Tapping between `Needs Me`, `Work`, `Memory`, `Tokens`, and `Ops` or expanding `<details>` trees remains instantaneous in the Artifact viewer.
- **Graceful write degradation:** Clicking any action button (`Approve`, `Reject`, `Run Now`) inside a static snapshot does *not* fire a dead loopback fetch. Instead, it copies the exact verified CLI command—complete with its **SHA-256 hash prefix** (`hq approve prop-demo-acme-q3-alert --sha256=...`)—to the clipboard and pops a green toast banner right at the **top** of the viewport (`#flash-container`) so you can paste and authorize directly in mobile chat.

![Synthetic mobile screenshot (390x800) of the offline StaticMode hq_console_live.html artifact showing the cyan SNAPSHOT header pill, the top green flash toast reading Copied command (paste in chat): hq approve prop-demo-acme-q3-alert --sha256=e951958440e4, and the condensed Needs Me approval queue.](/images/screenshots/ui-mobile-static-toast.png)

*Real `--demo` `390x800` render of `hq_console_live.html` in `StaticMode`: identical layout to the desktop dashboard, with a cyan `SNAPSHOT` badge and top clipboard toast fallback.*

---

## 3. Cut Turn-1 Token Waste by 99%: `{{HQ_SYNC}}` Hook Hydration

Unifying desktop and mobile HTML solved template drift, but exposed a ridiculous bottleneck on **Turn 1** of our pinned main routing chat (`[HQ] Front Desk`).

For Antigravity to surface Artifacts automatically in the Artifact Pane, the coordinator must write `hq_console.md` and `hq_console_live.html` via `write_file` inside `<appDataDir>/brain/<conversation-id>/`. Initially, the model read our console summary and **re-emitted thousands of tokens of Markdown tables and raw HTML into tool arguments**. Even in our smaller early snapshot, that burned **~`9,500` output tokens** on Turn 1 and risked typos inside SHA-256 approval digests.

Worse: LLM output tokens are lossy relays for deterministic state. Models shouldn't re-type serialized bytes they never invented—a pattern equally useful in **Claude Code hooks** or **OpenCode plugins** whenever rich local state must sync to headless or mobile clients.

![Flowchart comparing Before (~9,500 output tokens + 841-line duplicate console_space.go lagging behind WebUI) vs After (model calls write_file with sentinel '{{HQ_SYNC}}' using ~60 output tokens; PreToolUse hook hydrateConsoleSyncContent swaps in pre-rendered RenderStaticConsoleHTML(StaticMode: true) bytes via hook overwrite JSON).](/diagrams/ui-hq-sync-turn1-en.svg)

*Intercepting `{{HQ_SYNC}}` in `PreToolUse` drops Turn-1 UI hydration from ~`9,500` output tokens to ~`60` while eliminating copy-paste drift.*

Here is the hook flow in `agy-hq`'s Go kernel:

1. On Turn 1 initialization, the coordinator sends two tiny parallel `write_file` calls targeting `hq_console.md` and `hq_console_live.html` with `Content: "{{HQ_SYNC}}"`, costing **~`60` total output tokens**.
2. Before Antigravity writes either file to disk, our `PreToolUse` hook (`hydrateConsoleSyncContent`) intercepts `write_file` when `Content` is `{{HQ_SYNC}}`, ensures `RenderStaticConsoleHTML` / Markdown sync bytes are hydrated on disk if missing, and swaps exact ground-truth content in-place via the hook response's **`overwrite`** payload.
3. Subsequent CLI runs (`hq status`, `hq approve`, goal updates) refresh both artifact files silently via atomic swaps in `0` LLM tokens—so whenever you open Remote Control from your phone, an up-to-date `hq_console_live.html` is already waiting.

---

## Quickstart & What Comes Next

Want to inspect the sidecar and static artifact pipeline locally? One Go binary spins up a seeded offline sandbox (`~/.gemini` and real vaults untouched):

```sh
./bin/hq init --demo && ./bin/hq webui
```

Now that both delivery transports are clear, **Part 2** tours the actual monitoring dashboard rendered inside them—before opening the hood on its 5s polling loop and 639-session calibration:

- **Part 2 — Monitoring Dashboard:** [Inside `HQ Console Live`: The 5-Tab Monitoring Dashboard for Personal Agent Systems](/en/blog/agy-hq-monitoring-dashboard-console/)
- **Part 3 — Composable Micro-Apps:** [Living Spaces: Zero-Token Composable Micro-Apps Compiled from JSON](/en/blog/living-spaces-zero-token-micro-apps/)
- **Source Code:** Zero-dependency pure Go implementation on [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)
