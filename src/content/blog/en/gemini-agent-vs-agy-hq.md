---
title: "Google Just Gave Away Half My Agent Harness. Here's the Half I'm Keeping."
seoTitle: "Gemini Agent vs. Local Agent Harness: What Cloud Wins, What Survives, and What We're Building Next"
description: "Google's free Gemini agent (Dec 14, 2026) covers half of what I built in agy-hq. A concise teardown with four diagrams: what Google got right, why a thin local harness still matters (including cloud browser blocks like x.com), and what we're shipping in RFC-0037 and RFC-0038."
ogImage: "/images/gemini-agent-vs-agy-hq-en.png"
ogImageAlt: "Google Just Gave Away Half My Agent Harness: $0 Always-On Gemini Agent, 3 Permanent Fault Lines (Custody, Audit, Local), and RFC-0037 + RFC-0038 (Pocket, Capsules, Live Radar)."
pubDate: 2026-12-16
tags: ["ai", "agent", "gemini", "antigravity", "golang", "systems", "local-first", "architecture"]
draft: false
---

On December 4, in my [four-week retrospective on agy-hq](/en/blog/agy-hq-four-weeks-in/), I wrote that neither Gemini nor Antigravity *"offers that persistent mechanism out of the box."*

That sentence lasted ten days.

On December 14, 2026, Google launched the free **[Gemini agent](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)** (following its Dec 9 Workspace agent and customizable "minis" rollout). I had spent the previous month building a local version in pure-stdlib Go on top of Google Antigravity (**335** commits, **65** end-to-end tests, **~125K** lines of Go). Google now gives the consumer layer away for $0.

Instead of defending sunk cost, this post answers three questions concisely, with four diagrams:

> **The short version:**
> 1. **We studied Gemini Agent closely, and cloud wins consumer life admin outright.** If your data already lives in Google and you don't code daily, use the free Gemini agent and stop here.
> 2. **A local harness still earns its keep**—today because Gemini and Antigravity are two separate apps with two quota pools, and permanently on three fault lines that survive even if Google merges them: **Custody**, **Auditability**, and **Reach**.
> 3. **What we're building next (RFC-0037 & RFC-0038):** Drop consumer overlap and close the three real gaps exposed by Gemini Agent and our telemetry—a **Telegram Pocket Front Desk**, **<= 8 KiB Stateless Watch Capsules**, **headless IDE-closed continuity**, and a **0-token Live Top-of-Mind Radar + Prep-First Console feed** (whose security hardening and connector resilience already landed on `main`).

---

## 1. Studying Gemini Agent: What Google Got Right (and Wins Outright)

Credit first—the [December 14 launch](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/) (rolling out free in the U.S., Canada, Australia, and South Korea, alongside global `Gemini 4 Live` upgrades across 70+ languages) nails the personal-agent UX most chatbot wrappers missed:

- **One continuous Agent tab, separate from deep chats:** Runs across web, Android, iOS, macOS, and Windows without resetting context, while focused chats stay clean.
- **Quiet until it counts:** A morning rundown from Gmail and Calendar, then silence—interrupting only for concrete snags like an unpaid invoice, a double-booking, or a hotel with no rental car.
- **Real-world reach + background execution:** Signs into sites via Google Password Manager without exposing your password, tracks prices and checks out with Google Pay (U.S.), calls local businesses for quotes or bookings (U.S., CA, AU, NZ), adds an upcoming Google Messages Android beta (U.S. Google AI subscribers), and keeps running inside hardware-isolated Google Cloud VMs (and Gemini Live) even when your phone is locked—with live takeover and voice or 1-tap confirmations.

That overlaps directly with `agy-hq`'s front desk, morning brief, quiet outbox, and approval gate. Rather than a threat, it validates the interaction pattern—and makes four consumer jobs pointless to rebuild locally: **always-on uptime** (a laptop sleeps when the lid shuts), **Google-native life admin** (no expiring local CLI tokens), **phone calls and payment rails**, and **zero-setup onboarding** vs. maintaining 125K lines of Go.

![Comparison of free cloud Gemini Agent vs. local agy-hq on Antigravity across quota pools and capabilities.](/diagrams/gemini-agent-split-map-en.svg)

---

## 2. Why a Local Harness Is Still Valuable (Today — and After a Merge)

### Today: two apps, two quota pools

A mundane detail most takes miss: **the Gemini app and Google Antigravity are two different apps with two separate quota pools.** Gemini Agent is cloud-only inside the Gemini app; Antigravity supports both cloud sessions and local workstation execution—and when run locally with your filesystem, terminal, desktop browser, MCP servers, subagents, and lifecycle hooks (`SessionStart`, `PreToolUse`, `Stop`), that is where `agy-hq` plugs in.

Today, Gemini Agent cannot see your repos, run your tests, or stop a coding task from freezing your chat. Better yet, sending life errands to Gemini Agent saves your Antigravity quota for engineering.

Still, that's a **fragile argument**. Google could merge the apps or add local hooks next year. What stays true even if they do?

### Permanently: three fault lines that don't disappear

![Three permanent fault lines—Custody, Auditability, and Reach—mapped to real failure modes and deterministic Go defenses.](/diagrams/gemini-agent-fault-lines-en.svg)

Strip away the two apps, and three architectural boundaries remain—each tied to a real failure mode:

- **1. Custody (who holds your memory?):** Fine to leave your calendar in the cloud; different trade for tax packets, investment theses, or work transcripts. `agy-hq` stores all personal state in a git-ignored `local/` folder (its own private git repo of plain Markdown and JSONL). You can `grep` it, `git diff` overnight edits, search locally in <15 ms, and scrub a fact across every layer in one command.
- **2. Auditability (code you read vs. policy you trust):** Google's cloud VMs and confirmations are real engineering, but you trust a vendor policy rather than auditing code. In `agy-hq`, reading an untrusted email immediately **taints** the session: Go hooks mechanically refuse memory writes, `local/private/` reads, and outbound calls, while OS sandboxing (`bwrap` / Seatbelt) hides `~/.ssh`. Outbound actions lock the exact `argv` with **SHA-256** and run directly in Go at **0 model tokens**—so neither a prompt-injected invoice nor a post-approval tweak can slip through.
- **3. Reach (local-only tools, desktop browser & non-blocking engineering):** Private CLIs, self-hosted services, internal repos, and local GPUs live on your machine—and so does your real desktop browser session. When I tried browsing `x.com` with Gemini Agent, it got blocked, hitting the exact same anti-bot wall I ran into earlier with Grok Bot: cloud browser-use runs from datacenter IPs that many sites block on sight, whereas running locally on your desktop (`localhost`) avoids that friction completely. Meanwhile, on the pinned main chat (the "Front Desk"), `PreToolUse` caps inline reads at **3 per turn** and blocks edits or tests outright, pushing heavy work into isolated `git worktree` sandboxes so your main thread never locks up—while deterministic shell prechecks keep idle background polls at **0 tokens** (**0.41%** of weighted quota across **1.51B** measured tokens in our [four-week study](/en/blog/agy-hq-four-weeks-in/)).

---

## 3. 30-Second Check: How to Split Your Stack

This test works for any setup—Antigravity, Claude Code, Codex, OpenClaw, or just the Gemini app:

![30-second flowchart aggregating four questions to choose between free Gemini Agent only or a split cloud-plus-local stack.](/diagrams/gemini-agent-decision-flow-en.svg)

My own stack isn't either/or—it splits cleanly across both apps and quota pools:

| Workload | Where it runs | Why |
| :--- | :--- | :--- |
| Calendar/email morning glance (laptop shut) | **Gemini Agent** | Free, always on, zero setup |
| Calls, price tracking, Google Pay, saved logins | **Gemini Agent** | Native telephony, payment rails, Password Manager |
| Camera or voice errands on the move | **Gemini Live** | Native mobile + Gemini quota pool |
| Multi-repo coding, tests, parallel worktrees | **`agy-hq` on Antigravity** | Runs next to the code; main chat never freezes |
| Finances, tax packets, untrusted-input triage, local CLIs, cloud-blocked sites (`x.com`) | **`agy-hq` on Antigravity** | Plain-text vault, taint lock, SHA-256 gate, real desktop session |

---

## 4. What We're Building Next: RFC-0037, RFC-0038 & Beyond

Studying Gemini Agent alongside a fresh 7-day telemetry audit of `agy-hq` (**85.6M** uncached tokens/week) exposed our three real gaps:

1. **IDE-trapped UX:** Reaching your Front Desk thread or approving actions meant opening desktop Antigravity or its Remote Control webview—and closing the IDE paused background runs.
2. **Stateful watch thrash:** Recurring watch threads re-woke 200k–400k-token conversations after cache expiry, burning **~65%** of our weekly uncached spend.
3. **Daytime reactivity:** Between the 7:30 AM brief and nightly consolidation, alerts still landed as passive notifications instead of tracking intraday focus and prepping reversible work ahead of time.

Instead of competing with Gemini Agent on consumer errands, we paired two focused RFCs in pure-stdlib Go—**RFC-0037** (v0.5 design review on the [`agy-hq` roadmap](https://github.com/zjshen14/agy-hq/blob/main/docs/roadmap.md)) and **[RFC-0038](https://github.com/zjshen14/agy-hq/blob/main/docs/design/0038-live-radar-extensible-signals-and-work-ahead.md)** (merged on `main`, with Ring-0 security hardening and multi-channel poll resilience already shipped):

![RFC-0037 and RFC-0038 pillars, 7-day uncached token reduction bar chart (85.6M to <35M), and v0.6/v0.7 roadmap.](/diagrams/gemini-agent-rfc0037-roadmap-en.svg)

- **RFC-0037 · Pocket Front Desk & Headless Continuity:** An outbound long-polling Telegram Go bridge (0 open ports) puts redacted alerts, one-tap snooze holds, and 1-tap SHA-256 approvals on your phone—under a lower mobile trust tier that auto-taints forwards, bots, and links—while `hq daemon` falls back to headless `agy -p --sandbox` runs with full `PreToolUse` hooks when the desktop IDE closes.
- **RFC-0037 · Stateless Watch Capsules (<= 8 KiB):** Replace 200k–400k-token watch threads with short-lived runs hydrated from tiny JSON capsules written atomically by the Go dispatcher (sticky taint + optional 0-token shell/API prechecks)—targeting an **85–90%** cut in watch burn (**85.6M → <35M** uncached tokens/week).
- **RFC-0038 · Live Top-of-Mind Radar & Prep-First Console (shipping now):** A 0-token intraday focus radar with idle/OOO backoff, a resilient multi-channel signal bus (Gmail, Calendar, GitHub PRs/CI/Issues, local Git), and a **"Prepared for You"** Console feed that runs reversible read-only prep first and waits for 1-click 0-token SHA-256 approval—with split human vs. learned rules.
- **Looking ahead (v0.6 → v0.7):** Next comes `hq teach` (compiling one interactive demo into a least-privilege routine gated by 3-for-3 replay tests, `pass^3`), multi-week deadline/conflict tracking ("Matters"), and **`hq mcp serve`** so the local Vault and SHA-256 approval kernel work with Claude Code, Codex, Gemini CLI, or OpenClaw—not only Antigravity.

---

Google didn't make a local harness obsolete. It made the consumer half optional—leaving a sharper job for the half that remains: small, auditable, portable, and verifiably yours.

The Apache 2.0 Go source is at **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**. You can inspect the demo console on synthetic data without touching any real files:

```sh
git clone https://github.com/zjshen14/agy-hq.git
cd agy-hq && go build -o ./bin/hq ./cmd/hq
./bin/hq init --demo && ./bin/hq webui
```
