---
title: "一套模板、两种界面：Antigravity 桌面 Sidecar、手机 Artifact 与首轮水合拦截"
seoTitle: "Antigravity UI 插件、HTML 工件与首轮水合拦截原理"
description: "拆解 Antigravity 如何打通桌面 AUX_PANE 侧栏 Webview 与移动端离线 HTML 工件，用一套 ~110 KB 纯 Go 模板与 PreToolUse 首轮水合实现双端交互且输出 Token 直降 99%。"
ogImage: "/images/antigravity-ui-sidecar-and-artifacts-zh.png"
ogImageAlt: "Antigravity 双端 UI 架构：桌面 AUX_PANE Sidecar 插件、移动端 StaticMode HTML 工件与首轮 PreToolUse 水合拦截机制。"
pubDate: 2026-11-27T10:00:00Z
tags: ["ai", "agent", "antigravity", "ui", "golang", "architecture", "engineering", "productivity"]
draft: false
---

一旦 Agent harness 开始并行跑起后台任务，纯文本对话窗口很快就会撞上一堵墙：每回合在回复里刷屏输出分支列表、待审批命令和 Token 日志，不仅白白烧掉数千个输出 Token，还会把真正该讨论的问题彻底淹没。

可当你转身把仪表盘搬上 `http://127.0.0.1:4242` 本地端口，离开工位掏出手机的那一秒，立刻会撞上第二堵墙：**手机端根本连不上开发机上的 `127.0.0.1`**。

在构建纯 Go、零第三方依赖的 Google Antigravity 个人助理扩展层 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 时，我们必须把同一套控制台界面同时铺在 **Antigravity 的两条原生 UI 通路上**：编辑器代码旁的实时侧栏，以及手机 **Remote Control** 自动同步的离线 HTML 工件。

这篇文章讲透三件事：Antigravity 的两种界面载体底层怎么运作、我们为什么砍掉 841 行独立适配器 `console_space.go` 改为一套 ~110 KB 单模板，以及一个仅 ~60 Token 的工具执行前占位符如何让模型在首轮彻底免去重抄 HTML。

---

## 一、30 秒看懂 Antigravity 的两种界面载体

如果你平时主要用 Claude Code、Cursor 或 OpenCode，可以先记住这句直观比喻：**桌面 Sidecar 像一块接着电源的驾驶舱仪表，能实时读写；手机端 Artifact（保存在 `<appDataDir>/brain/<conversation-id>/` 下、随对话云端中继的文件）像一张随信寄出的快照明信片——能看、但不能回拨你的电脑。**

我们要解决的工程问题，就是让**同一张网页**既能当仪表，也能当明信片。

![架构图：对比 Antigravity 的两条 UI 通路。左侧桌面 Sidecar 插件由 sidecar.json 声明 AUX_PANE，launch.sh 优先拉起纯 Go hq sidecar console（Node main.mjs 兜底），preload.js 通过 sidecar.fetch 注入令牌并转发 theme-change 同步 4 个主题 CSS 变量后直连 127.0.0.1:4242；右侧手机端通过 Artifact Pane 传输由 StaticMode 渲染的 SSR HTML 与 #hq-bootstrap-state 图表 JSON，并将写操作优雅降级为复制带 SHA-256 的终端命令。](/diagrams/ui-sidecar-dual-surface-zh.svg)

*同一套 Go 后端同时供给两条界面通路：桌面走本机回环 Live 面板，移动端走随会话携带的零外链静态工件。*

### 通路 A：桌面 IDE Sidecar 插件（`AUX_PANE`）

在 `.agents/plugins/agy-hq/sidecars/agy-hq-console/` 目录下，扩展通过 `sidecar.json` 注册面板：

1. **挂载侧栏入口：** 声明 `SIDECAR_UI_ENTRYPOINT_AUX_PANE` 把面板放到聊天旁侧边栏，在聊天界面点击原生面板快捷胶囊（`[Interactive Console](sidecar://agy-hq-console/)`）即可打开；
2. **Go 优先启动（`launch.sh`）：** 优先拉起编译好的 `hq sidecar console` 二进制；只有在本机找不到 `hq` 二进制时，才自动回退到 Node 脚本 `main.mjs`；
3. **令牌与主题自动接好（`preload.js`）：** Antigravity 为每个 Sidecar 会话分配一把独立密钥（`x-sidecar-token`），`preload.js` 会在页面通过 `window.sidecar.fetch` 发请求时自动带上它，同时把 IDE 的 `theme-change` 明暗切换转成 CSS 变量，让面板配色自然融入编辑器；
4. **回环实时代理（`127.0.0.1:4242`）：** 在桌面上每 5 秒轮询一次 `hq webui` 的 `/api/state`，审批、暂停守护进程与立即触发按钮均可实时写入。

### 通路 B：HTML 工件与移动端“本地回环断崖”

为什么不干脆建议用户配一套 Tailscale 或内网穿透，手机 Safari 直接连 `:4242`？

原因在于日常使用的两道现实限制：
- **合盖与休眠断联：** 哪怕配了 Mesh VPN，合上笔记本喝杯咖啡时，休眠机器根本不会回 HTTP 请求；
- **受管设备禁止打洞：** 公司电脑与受管手机常常禁止运行反向穿透或第三方 VPN 守护进程。

Antigravity 对会话内的 **Artifact（工件）** 早已铺好了无感穿透链路：写进会话 Artifact 目录的独立网页（`hq_console_live.html`），会自动作为嵌入式交互预览呈现在手机 **Artifact Pane** 中——零隧道配置，也不暴露本地端口。

代价在于网络彻底隔离：沙箱视图里的按钮根本摸不到 `127.0.0.1:4242`，如果照搬桌面 `POST` 请求只会静默报错。

---

## 二、砍掉 841 行独立适配器 `console_space.go`：一个 `StaticMode` 开关打通双端

我们最早踩过双套代码的坑：桌面 `:4242` 用 `console.html`，而给手机端导出 `hq_console_live.html` 时另写了 **841 行的 `internal/webui/console_space.go`**。很快，任何新加的监控卡或指标都会先上桌面，移动端则一路滞后。

于是我们在提交 `2a03953` 中直接删光了 **841 行 `console_space.go`**，将双端收敛进**同一份约 110 KB 的 Go 模板（`console.html`）**，仅用布尔开关 `StaticMode` 切换模式：

- **共用的状态读取管线：** 桌面侧栏与静态工件跑在同一套 Go 数据收集逻辑上（`loadState` / `RenderStaticConsoleHTML`），遵循一致的 `local/private/` 隔离边界；
- **单文件整页交付：** 开启 `StaticMode` 时，Go 在服务端预先渲染全部页签 HTML，并将图表与检索所需数据塞入页内 `<script id="hq-bootstrap-state">` 区块完成本地水合（hydration，即前端读取内嵌数据把静态页面“激活”），零外链即可秒开；桌面绿色的 **LIVE** 状态标切换为青色 **SNAPSHOT**，同时关掉 5 秒轮询；
- **离线点按不缩水：** 在手机端自由切换 **Needs Me**、**Work**、**Memory**、**Tokens**、**Ops** 五大页签或展开详情折叠树依然毫秒响应；
- **写操作降级为顶部复制提示：** 点击快照里的 **Approve**、**Reject** 或 **Run Now**，会自动复制带完整 **SHA-256 校验前缀**的命令到手机剪贴板，并在视口**顶部**弹出绿色提示条（“Copied command (paste in chat)...”），回到聊天窗一粘即批。

![在 390x800 手机视口下实拍的离线 StaticMode hq_console_live.html 工件截图：顶部显示青色 SNAPSHOT 状态牌、顶部绿色复制提示条 “Copied command (paste in chat): hq approve prop-demo-acme-q3-alert --sha256=e951958440e4”，以及下方精简版 Needs Me 待审批队列。](/images/screenshots/ui-mobile-static-toast.png)

*基于 `--demo` 数据实机渲染的 390×800 移动端 `hq_console_live.html`：组件结构与桌面同源，青色 **SNAPSHOT** 徽标与顶部复制条让离线审批无缝闭环。*

---

## 三、PreToolUse 首轮水合拦截：输出 Token 从 ~9,500 砍到 ~60

双端模板统一后，立刻暴露了首轮初始化的性能黑洞：在固定侧栏的主控调度会话 **[HQ] Front Desk** 第一轮启动时，模型为了让 Artifact Pane 显示面板，不得不调用 `write_file` 把上百 KB 的 Markdown 表格和 HTML 一字字重排吐进工具参数——一开场白白烧掉 **~9,500 个输出 Token**，还随时可能抄错哈希字符。

> **核心原则：** 既然 Go 已经握有精确字节，模型就不该再当“复读机”。重抄不仅白烧 Token 还会出错，而在 SHA-256 前缀里抄错一个字符就足以让审批失效。只要你的框架支持工具执行前拦截，这套机制同样适用于 **Claude Code Hooks** 和 **OpenCode 插件**。

![对比流程图：改造前模型需重吐长文本并维护 841 行独立适配器 console_space.go（首轮耗费约 9,500 Token 且极易产生幻觉漂移）；改造后模型仅调用 write_file 输出约 60 Token 的 '{{HQ_SYNC}}' 占位符，由 Go 编写的 PreToolUse 钩子 hydrateConsoleSyncContent 在落盘前拦截并调用 RenderStaticConsoleHTML(StaticMode: true)，通过 hook 响应的 overwrite 原位写盘。](/diagrams/ui-hq-sync-turn1-zh.svg)

*在 `PreToolUse` 层就地拦截 `{{HQ_SYNC}}`：首轮输出直降 99%（~9,500 → ~60 Token），并消除抄写误差。*

实际落盘只有干净的三步：

1. **首轮仅输出哨兵：** 协调器并行发起两次极短的 `write_file`，分别将 `hq_console.md` 和 `hq_console_live.html` 内容写成 `"{{HQ_SYNC}}"`，共消耗 **~60 个输出 Token**；
2. **`PreToolUse` 原地代写：** 文件落盘前，Go 钩子认出该占位符后直接读取 Go 事先渲染好放在磁盘上的控制台文件，通过 hook 响应里的 **`overwrite`** 字段把工具参数整体替换掉——模型从头到尾没碰过这些真实字节；
3. **日常零成本自动刷新：** 之后每次执行 `hq status`、`hq approve` 或目标状态更新，Go 二进制都会静默原子刷新两份文件（**0** 模型消耗），手机端的 Artifact Pane 随时都是最新态。

---

## 小结与本地快速体验

桌面享有低延迟的 `127.0.0.1` 驾驶舱，手机只能靠随会话同步递送的 Artifact 快照明信片——这是所有本地优先（local-first）Agent 框架在多端协同上绕不开的物理边界。用同一份 ~110 KB 模板配合 `StaticMode` 开关，叠加工具执行前钩子的占位符替换，就能做到**一套模板、两条通路、近零首轮开销**。

想在隔离沙箱里跑起这套通道，两条命令即可就位（不会碰任何真实 `~/.gemini` 或个人 Vault），然后点击对话里的 **Interactive Console** 胶囊或查看 `hq_console_live.html`：

```sh
./bin/hq init --demo && ./bin/hq webui
```

*（如果只想只读查看现有工作区而不触发后台轮询和 HTTP 写入，可以改跑 `./bin/hq webui --read-only`，会自动启用 `--no-heartbeat`。）*

### 延伸阅读
- **第二篇 —— 监控仪表盘全景：** [《HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准》](/zh/blog/agy-hq-monitoring-dashboard-console/)
- **第三篇 —— 零 Token 编译微应用：** [《Living Spaces：为什么、以及如何用 0 模型 Token 编译交互式微应用》](/zh/blog/living-spaces-zero-token-micro-apps/)
- **早期基础设施手记：** [微内核 Hooks](/zh/blog/agent-harness-microkernel/) · [四层记忆体系](/zh/blog/building-agent-memory-agy-hq/) · [安全自我进化（RSI）](/zh/blog/building-safe-self-improving-agent-harness-rsi/)
- **开源代码：** [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)
