---
title: "Google 白送了我半个 Agent Harness，剩下那一半我为什么还留着"
seoTitle: "Gemini Agent 对比本地 Agent Harness：云端赢在哪里、本地为什么依然有价值，以及 RFC-0037 与 RFC-0038 下一步做什么"
description: "Google 12 月 14 日发布的免费 Gemini Agent 覆盖了我在 agy-hq 里搭的大半功能。用四张图把三件事讲清：我们怎么看 Gemini Agent、就算明天应用合并本地 Harness 为什么依然有价值（含云端访问 x.com 被拦实测），以及 RFC-0037 和 RFC-0038 正在做什么。"
ogImage: "/images/gemini-agent-vs-agy-hq-zh.png"
ogImageAlt: "Google 白送了我半个 Agent Harness，剩下那一半我为什么还留着：免费全天候 Gemini Agent、合并后仍存在的 3 条断层（托管、审计、本地），以及 RFC-0037 与 RFC-0038（口袋前台、无状态胶囊、实时雷达）。"
pubDate: 2026-12-16
tags: ["ai", "agent", "gemini", "antigravity", "golang", "systems", "local-first", "architecture"]
draft: false
---

12 月 4 日，我在[《agy-hq 跑满四周复盘》](/zh/blog/agy-hq-four-weeks-in/)里写过一句：*“Gemini 和 Antigravity 目前都没有开箱即用的常驻个人助理机制。”*

这句话只撑了十天。

2026 年 12 月 14 日，Google 正式发布了免费的消费级 **[Gemini Agent](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)**（紧随 12 月 9 日 Workspace 企业版 Agent 与可定制“Minis”上线之后）。过去一个月，我恰好在 Google Antigravity 之上用纯标准库 Go 搭了一套本地版本（**335** 个 commit、**65** 条端到端测试、约 **12.5 万**行 Go）。现在 Google 把消费级那一半直接免费开放了。

我不打算替沉没成本辩护。这篇直接用四张图，言简意赅回答三件事：

> **先说结论：**
> 1. **我们认真研究了 Gemini Agent——消费级生活琐事，云端直接赢。** 如果你不是每天写代码、数据本来就在 Google 里，直接用免费的 Gemini Agent 就够了。
> 2. **本地 Harness 依然有价值：** 今天是因为 Gemini App 和 Antigravity 是**两个应用、两套配额池**；长期看，哪怕 Google 明天把两者合并，**托管权、可审计性、本地可达范围**这三条断层也不会消失。
> 3. **接下来做什么（RFC-0037 与 RFC-0038）：** 砍掉和云端重合的消费级跑腿，直击这次对比与 7 天遥测暴露的三块短板——**Telegram 口袋前台**、**<= 8 KiB 无状态巡检胶囊**、**关掉 IDE 也能跑的无头沙箱运行**，以及 **0-Token 日内实时焦点雷达与预研先行的控制台卡片**（RFC-0038 的安全加固与多通道弹性轮询已合入 `main`）。

---

## 一、研究 Gemini Agent：Google 做对了什么，又在哪里直接胜出

先把该给的肯定给足。[12 月 14 日的发布](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)（首批面向美、加、澳、韩免费开放，同时在全球 70 多种语言升级由 `Gemini 4 Live` 驱动的 Gemini Live）把个人 Agent 该有的交互形态做对了，很多聊天套壳一直没做好：

- **一条常驻 Agent 标签页，和深度对话隔离：** 横跨网页、Android、iOS、macOS、Windows 持续运行不断线，需要干净上下文时照样可以开独立对话。
- **平时安静，真有事才出声：** 早上汇总 Gmail 和日历给你一份晨报，其余时间保持静默，只在出现具体风险时提醒——比如账单快过期、日程撞车、订了酒店忘了租车。
- **真实世界执行力 + 锁屏后台运行：** 经授权后通过 Google Password Manager 登录网站而不暴露密码，盯价并用 Google Pay 结账（美区），替你给本地商家打电话询价约时间（美、加、澳、新），即将向美区 Google AI 订阅者推出 Android 端 Google Messages 接入测试版，并跑在 Google Cloud 硬件隔离虚拟机（以及 Gemini Live）里——手机锁屏也能继续跑，支持实时接管与语音/一键确认。

这和 `agy-hq` 的前台主线、晨报、静默 Outbox 和审批闸门高度重合。我把这看成交互模式的验证，同时它也让四件事从此**不值得**在本地自己造：**全天候在线**（笔记本一合盖就休眠）、**Google 全家桶生活琐事**（免去维护过期的本地 CLI Token）、**线下打电话与支付**，以及手机里现成标签页的**零上手成本**（远胜自己维护 12.5 万行 Go）。

![对比图：免费云端 Gemini Agent 与 Antigravity 上的本地 Go Harness agy-hq 的能力边界与配额池划分。](/diagrams/gemini-agent-split-map-zh.svg)

---

## 二、为什么本地 Harness 依然有价值（今天，以及合并之后）

### 今天：两个应用，两套配额池

大多数讨论漏掉了一个最直接的事实：**Gemini App 和 Google Antigravity 是两个不同的应用，对应两套独立的配额池。** Gemini Agent 是 Gemini App 里的纯云端运行时；Antigravity 本身既支持云端运行，也支持跑在你自己的电脑上——而在本地模式下，它能直接访问文件系统、终端、本机浏览器、MCP 服务、子代理与生命周期钩子（`SessionStart`、`PreToolUse`、`Stop`），`agy-hq` 正是挂在这层本地钩子上的 Go 二进制。

今天，Gemini Agent 看不到你的本地仓库、跑不了测试，也救不了被编码任务卡死的主对话；反过来，把订餐和查日程交给 Gemini Agent，还能省下你的 Antigravity 配额留给深度开发。

但这个论点**并不牢固**——Google 明年完全可以把应用合并、配额打通。真正值得问的是：就算明天合并了，什么依然不会消失？

### 长期：合并也不会消失的三条断层

![架构图：合并后依然存在的三条断层（托管权、可审计性、可达范围）对应的真实翻车场景与本地 Go 硬防线。](/diagrams/gemini-agent-fault-lines-zh.svg)

拿掉“两个应用”之后，剩下的三条边界，每一条都对应一个具体的翻车场景：

- **1. 托管权（记忆在谁手里？）：** 日历放云端没问题，但财务笔记、报税材料、投资研究和原始工作转录不一样。`agy-hq` 把所有个人状态放在被 Git 忽略的 `local/` 目录（本身是一个独立私有 Git 仓库，全是纯文本 Markdown 和 JSONL）：随时 `grep`、`git diff` 看 Agent 昨晚改了什么，本地检索不到 15 ms，一条命令就能跨层彻底抹除。
- **2. 可审计性（能读能改的代码 vs. 只能信任的策略）：** 云端虚拟机和确认弹窗背后有扎实工程，但那是一份你只能选择信任的策略。在 `agy-hq` 里，只要会话读过一封不可信的外部邮件，就会立即被标为**污点（tainted）**——Go 钩子机械地拒绝写入记忆、读取 `local/private/` 和任何外发命令，同时系统沙箱（`bwrap` / Seatbelt）隐藏 `~/.ssh`。所有外发动作都会把精确 `argv` 参数用 **SHA-256** 锁定，你确认后由 Go 直接以 **0 模型 Token** 执行，注入邮件或“批准后微调参数”都过不去。
- **3. 可达范围（本地工具、本机浏览器与永不卡死的主对话）：** 私有 CLI、自建服务、内网仓库和本机 GPU 只存在于你的机器上——你的真实桌面浏览器环境也是。我刚拿 Gemini Agent 试了一下访问 `x.com`，直接被拦住了，和之前用 Grok Bot 踩到的坑一模一样：云端 browser use 跑在云端虚拟机和机房 IP 上，大量网站天然会反爬拦截；而在自己桌面本机（`localhost`）用真实浏览器会话就没有这种困扰。同时，在置顶主对话（前台线程）上，`PreToolUse` 钩子把每轮文件读取卡在 **3 次**、直接禁止改代码和跑测试，逼着重活进入独立的 `git worktree` 并行处理；后台 Shell 哈希预检在无变化时耗费 **0 Token**（[四周复盘](/zh/blog/agy-hq-four-weeks-in/)测得的 **15.1 亿**毛 Token 中，所有无人值守后台任务仅占加权配额的 **0.41%**）。

---

## 三、30 秒自测：你的工作流该怎么拆

不管你用 Antigravity、Claude Code、Codex、OpenClaw 还是只用 Gemini App，四问就能看清：

![30 秒自测流程图：统计四个问题的“是”数量，判断选用免费云端 Gemini Agent 或云端加薄本地层双栈方案。](/diagrams/gemini-agent-decision-flow-zh.svg)

我自己的方案不是二选一，而是按两个应用、两套配额池自然拆分：

| 场景 | 放哪边 | 原因 |
| :--- | :--- | :--- |
| 笔记本合盖时，早上扫一眼日历和邮件 | **Gemini Agent** | 免费、常驻在线、零配置 |
| 打电话、盯价、Google Pay 结账、已存密码跑腿 | **Gemini Agent** | 原生电话能力、支付通道与密码管理器 |
| 出门在外用镜头或语音随手派活 | **Gemini Live** | 原生移动端，走 Gemini 配额池 |
| 多仓库编码、跑测试、并行 `git worktree` | **Antigravity 上的 `agy-hq`** | 在代码旁边运行，主对话永不卡死 |
| 财务笔记、外部输入分拣、私有 CLI、云端被拦的网站（如 `x.com`） | **Antigravity 上的 `agy-hq`** | 纯文本私密库、污点锁、SHA-256 审批、本机真实浏览器会话 |

---

## 四、接下来我们准备做什么：RFC-0037、RFC-0038 与后续路线

把 Gemini Agent 拆解完，再回头看 `agy-hq` 最近 7 天的真实生产遥测（每周 **85.6M** 非缓存 Token），我们自己的三块短板一眼就看清了：

1. **被困在桌面 IDE 里：** 找前台主线对话或点审批，都得打开桌面 Antigravity 或 Remote Control 网页视图；桌面 IDE 一关，后台任务就停。
2. **长期巡检线程冷缓存浪费严重：** 定时巡检不断冷唤醒 200k–400k Token 的老对话，一家就吃掉了每周 **~65%** 的非缓存消耗。
3. **白天依然偏被动：** 在早 7:30 晨报与深夜整理之间，很多告警只是甩一条被动通知等你去问，没有结合当天焦点提前做只读预研。

所以我们不再和 Gemini Agent 拼消费级跑腿，而是用两份纯标准库 Go 的核心设计直击这三块短板——**RFC-0037**（v0.5 设计评审中，见 [`agy-hq` 路线图](https://github.com/zjshen14/agy-hq/blob/main/docs/roadmap.md)）与 **[RFC-0038](https://github.com/zjshen14/agy-hq/blob/main/docs/design/0038-live-radar-extensible-signals-and-work-ahead.md)**（已合入 `main`，其中内核安全加固与多通道弹性轮询已落地）：

![RFC-0037 与 RFC-0038 核心支柱、7 天非缓存 Token 压降柱状图（85.6M 降至 <35M），以及 v0.6/v0.7 路线图。](/diagrams/gemini-agent-rfc0037-roadmap-zh.svg)

- **RFC-0037 · 口袋前台与无头持续运行：** 纯标准库 Go 出站长轮询 Telegram 桥接（0 入站端口），把脱敏提醒、一键延后和一键 SHA-256 审批送到手机口袋（手机端权限低于桌面 IDE，转发消息/机器人/外链自动标污点）；桌面 IDE 关闭后，`hq daemon` 自动切到 `agy -p --sandbox` 无头沙箱运行，保留完整 `PreToolUse` 钩子。
- **RFC-0037 · 无状态巡检胶囊（<= 8 KiB）：** 用短生命周期单次运行替代几十万 Token 的老巡检线程——每次仅注入 Go 主控原子写入的微型 JSON 胶囊（污点只增不减 + 可选 0-Token 轻量预检），目标把巡检消耗压降 **85–90%**（周非缓存消耗 **85.6M → <35M**）。
- **RFC-0038 · 实时焦点雷达与预研先行控制台（落地中）：** 0-Token 日内焦点雷达配合空闲/休假自动退避，接通多通道弹性信号总线（Gmail、日历、GitHub PR/CI/Issue、本地 Git），并在控制台顶部提供 **“Prepared for You”** 卡片——先做可逆只读预研再等你一键 0-Token SHA-256 批准，同时把人类显式规则与夜间学习规则严格分权。
- **更远的路线（v0.6 → v0.7）：** 接着做 `hq teach`（跑通一次任务，编译成最小权限例程，经 3 次回放全过即 `pass^3` 才上线），以及跨周事项与冲突雷达，外加 **`hq mcp serve`**——让这套纯文本私密库和 SHA-256 审批内核不再绑定 Antigravity，直接开放给 Claude Code、Codex、Gemini CLI 或 OpenClaw。

---

Google 没有让本地 Harness 过时。它把消费级那一半变成了可选项，也把留下来那一半的职责划得更清楚：足够小、可审计、可随身带走，并且可以验证地属于你自己。

Go 源码以 Apache 2.0 开源在 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**。演示控制台只加载合成数据，不会碰你的任何真实文件：

```sh
git clone https://github.com/zjshen14/agy-hq.git
cd agy-hq && go build -o ./bin/hq ./cmd/hq
./bin/hq init --demo && ./bin/hq webui
```
