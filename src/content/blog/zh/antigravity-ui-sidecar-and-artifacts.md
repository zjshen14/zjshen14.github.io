---
title: "桌面 Sidecar 插件、移动端 HTML 工件与 {{HQ_SYNC}}：Antigravity 双端 UI 架构拆解"
seoTitle: "Antigravity UI 插件、HTML 工件与 {{HQ_SYNC}} 原理"
description: "拆解 Antigravity 如何打通桌面 AUX_PANE 侧栏 Webview 与移动端离线 HTML 工件，用一套纯 Go 模板 + {{HQ_SYNC}} 实现双端交互且首轮输出 Token 直降 99%。"
ogImage: "/images/antigravity-ui-sidecar-and-artifacts-zh.png"
ogImageAlt: "Antigravity 双端 UI 架构：桌面 AUX_PANE Sidecar 插件、移动端 StaticMode HTML 工件与首轮 {{HQ_SYNC}} 拦截水合机制。"
pubDate: 2026-11-27T10:00:00Z
tags: ["ai", "agent", "antigravity", "ui", "golang", "architecture", "engineering", "productivity"]
draft: false
---

一旦 Agent harness 开始真正并行跑起后台任务，纯文本对话窗口很快就会撞上一堵体验墙：每回合在回复里刷屏输出一长串分支列表、待审批命令和 Token 日志，不仅白白烧掉数千个输出 Token，还会把真正该讨论的问题彻底淹没。

可当你转身把仪表盘搬上 `http://127.0.0.1:4242` 本地端口，离开工位掏出手机的那一秒，立刻就会撞上第二堵墙：**手机端根本连不上开发机上的 `127.0.0.1`**。

在构建纯 Go、零第三方依赖的 Google Antigravity 个人助理扩展层 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 时 *（此前我们已经拆解过[微内核 Hooks](/zh/blog/agent-harness-microkernel/)、[四层记忆体系](/zh/blog/building-agent-memory-agy-hq/)以及[安全的自我进化评估回路](/zh/blog/building-safe-self-improving-agent-harness-rsi/)）*，我们必须把同一套控制台界面同时铺在 **Antigravity 的两条原生 UI 通路上**：

1. **桌面 IDE Sidecar 插件：** 在编辑器代码旁运行具备实时双向读写能力的交互面板；
2. **对话级 HTML 工件（Artifact）：** 当开发机本地回环不可达时，经由 Antigravity 手机端 **Remote Control** 自动同步的自包含可交互网页。

本文将重点拆解：**Antigravity 的双端 UI 载体底层是怎么运作的、我们为什么砍掉 841 行独立适配器 `console_space.go` 改为 `StaticMode` 单模板、以及一个仅 ~60 Token 的占位符 `{{HQ_SYNC}}` 如何彻底免去模型手抄 HTML。**

---

## 一、30 秒理解 Antigravity 的双端 UI 原语

如果你平时用 Claude Code、Cursor 或 OpenCode，没实际在 Antigravity 上开发过插件，可以先建立一个简单的交互心智模型：Antigravity 由 **Electron 桌面 IDE** 和手机配套的 **Remote Control** 组成。Remote Control 会通过官方中继同步对话消息以及生成在 `<appDataDir>/brain/<conversation-id>/` 目录下的**工件（Artifact）**，但**并不会暴露你电脑上的 `127.0.0.1` 任意 TCP 端口**。

为了适配这个边界，Antigravity 为扩展系统提供了两条互补的展示通道：

![架构图：对比 Antigravity 的两条 UI 通路。左侧桌面 Sidecar 插件由 sidecar.json 声明 AUX_PANE，launch.sh 优先拉起纯 Go hq sidecar console（Node main.mjs 兜底），preload.js 通过 sidecar.fetch 注入令牌并转发 theme-change 同步 4 个主题 CSS 变量后直连 127.0.0.1:4242；右侧手机端通过 Artifact Pane 传输由 StaticMode 渲染的 SSR HTML 与 #hq-bootstrap-state 图表 JSON，并将写操作优雅降级为复制带 SHA-256 的终端命令。](/diagrams/ui-sidecar-dual-surface-zh.svg)

*同一套 Go 后端同时供给两条界面通路：桌面走本机回环 Live 面板，移动端走随会话携带的零外链静态工件。*

### 通路 A：桌面 IDE Sidecar UI 插件（`AUX_PANE`）

在 `.agents/plugins/agy-hq/sidecars/agy-hq-console/` 目录下，扩展通过 `sidecar.json` 声明了一个侧栏 UI 插件：

1. **宿主面板注册（`SIDECAR_UI_ENTRYPOINT_AUX_PANE`）：** 告诉 Antigravity 将界面挂载在 IDE 辅助侧边栏中，用户只需在 Antigravity 聊天界面点击原生面板快捷胶囊（`` `[Interactive Console](sidecar://agy-hq-console/)` ``）即可拉起控制台；
2. **纯 Go 首选启动链（`launch.sh`）：** 优先运行编译好的零依赖二进制 `hq sidecar console`，只有环境变量未就绪时才自动降级为 Node 脚本 `main.mjs`；
3. **会话密钥与明暗主题桥接（`preload.js`）：** Antigravity 为每个 Sidecar 会话分配独立密钥 `x-sidecar-token`。`preload.js` 将令牌挂载到 **`window.sidecar.fetch`** 供页面请求调用，同时监听 IDE 的 `theme-change` 事件并将其写入根元素的 CSS 自定义属性——`console.html` 直接读取其中的 `--background`、`--card-bg`、`--border-color` 与 `--foreground` 四个变量，让嵌入面板与宿主编辑器的明暗配色浑然一体；
4. **回环代理连接 `127.0.0.1:4242`：** 在桌面上打开面板时，前端每 5 秒轮询 `/api/state` 获取完整状态，页面上的审批、暂停守护进程与立即触发按钮均可实时完成写入。

### 通路 B：HTML 工件与移动端“本地回环断崖”

不少人看到这里会问：*“为什么不干脆让用户自己搭一套 Tailscale 或内网穿透，手机 Safari 直接打开 `:4242` 呢？”*

原因在于实际开发生活中存在两道绕不过去的现实限制：
- **合盖与休眠断联：** 即使配置了 Mesh VPN，一旦你合上笔记本去喝杯咖啡，休眠机器根本不会响应手机发来的 HTTP 请求；
- **受管设备网络受限：** 公司配发的笔记本和受管手机端，往往不允许安装任意 Mesh VPN 或在工作机上常驻反向穿透隧道。

而 Antigravity 对会话内的 **HTML 工件**早已铺好了无感穿透链路：任何写入当前会话 Artifact 目录的独立网页文件（如 `hq_console_live.html`），都会以嵌入式交互预览的形式直接出现在手机 **Artifact Pane** 里——无需配置 SSH 隧道，不暴露本机端口，也完全不依赖外网连通。

唯一的新问题是：**在沙箱隔离的手机离线工件视图中，`127.0.0.1:4242` 完全不通。** 如果照搬桌面版 `POST /api/approve`，在手机上按按钮只会静默失败。*（顺带一提：`hq_console_live.html` 文件名里保留 `_live` 属于历史约定——用于把它和纯文本 `hq_console.md` 区分开来，哪怕它在手机上跑的是离线 `StaticMode` 快照。）*

---

## 二、砍掉 841 行独立适配器 `console_space.go`：一个 `StaticMode` 开关打通双端

我们早期在工程上犯过一个典型错误：桌面 `:4242` 跑的是 `internal/webui/assets/console.html`，而手机端 `hq_console_live.html` 却另起炉灶写了 **`841` 行的 `internal/webui/console_space.go`**，借用 Living Spaces 适配器去生成一份完全独立的静态页。

不出两周，`console_space.go` 就成了纯粹的维护噩梦。每次我们在 Live WebUI 上加一张新卡片或一个监控指标，静态适配器要么忘掉同步、要么交互行为错位。

最后我们在提交 `2a03953` 中果断删掉了整整 **`841` 行 `console_space.go`**，把双端全部收敛进 **一份约 `110 KB` 的共享 Go HTML 模板（`console.html`）**，仅通过一个布尔标志位 `StaticMode` 控制运行模式：

- **共用的底层数据读取：** 桌面 Live 服务与静态 HTML 渲染都走同一套 Go 状态加载管道（`loadState` / `RenderStaticConsoleHTML`），对 `local/private/` 隐私字段的 DOM 隔离红线完全一致；
- **SSR 整页输出 + `#hq-bootstrap-state` 局部水合：** 当 `StaticMode: true` 时，Go 在编译阶段把全部页签直出成完整的 SSR HTML，并只把图表与记忆检索所需的紧凑 JSON 内嵌进 `<script id="hq-bootstrap-state" type="application/json">`（`StateBootstrapJSON`），零外部脚本或样式外链；同时把桌面绿色的 **`LIVE`** 状态牌替换为青色 **`SNAPSHOT`** 徽标，并隐藏 5 秒 `/api/state` 后台轮询；
- **离线客户端交互无损保留：** 在手机端切换 `Needs Me`、`Work`、`Memory`、`Tokens`、`Ops` 五大页签，或是展开折叠详情树，依然全部零网络毫秒响应；
- **写操作优雅降级为顶部剪贴板指令：** 点击快照页面里的 `Approve`、`Reject` 或 `Run Now`，不会向不存在的回环端口发起死请求——前端会直接把带完整 **SHA-256 校验前缀**的终端指令（如 `hq approve prop-demo-acme-q3-alert --sha256=...`）写入手机剪贴板，并在视口**顶部**（`#flash-container`）弹出提示横幅，回到手机对话粘贴即可触发安全授权。

![在 390x800 手机视口下实拍的离线 StaticMode hq_console_live.html 工件截图：顶部显示青色 SNAPSHOT 状态牌、顶部绿色复制提示条 “Copied command (paste in chat): hq approve prop-demo-acme-q3-alert --sha256=e951958440e4”，以及下方精简版 Needs Me 待审批队列。](/images/screenshots/ui-mobile-static-toast.png)

*基于 `--demo` 数据实机渲染的 `390x800` 移动端 `hq_console_live.html`：组件结构与桌面版同源，青色 `SNAPSHOT` 徽标与顶部一键复制横幅让离线审批无缝闭环。*

---

## 三、`{{HQ_SYNC}}` 首轮水合拦截：输出 Token 从 ~9,500 砍到 ~60

双端模板统一了，却暴露出钉在侧栏的主路由对话（`[HQ] Front Desk`）在**首轮启动（Turn 1）**时的另一个荒谬瓶颈。

在 Antigravity 中，Agent 必须通过 `write_file` 将 `hq_console.md` 和 `hq_console_live.html` 写入 `<appDataDir>/brain/<conversation-id>/`，Artifact Pane 才能立刻把面板渲染给用户。最初，模型真的会老老实实把控制台状态和长篇 Markdown 表格、甚至 HTML 源码重排进工具参数里——一开场白白烧掉 **~`9,500` 个输出 Token**，而且模型在长转义文本里一不小心就会抄错哈希前缀或文件路径。

说到底：**大语言模型不该沦为确定性序列化字节的“复读机”**——无论你是做 **Claude Code Hooks** 还是 **OpenCode 插件**，只要想把丰富状态稳定同步给无头或移动端视图，这套模式都可以直接复用。

![对比流程图：改造前模型需重吐长文本并维护 841 行独立适配器 console_space.go（首轮耗费约 9,500 Token 且极易产生幻觉漂移）；改造后模型仅调用 write_file 输出约 60 Token 的 '{{HQ_SYNC}}' 占位符，由 Go 编写的 PreToolUse 钩子 hydrateConsoleSyncContent 在落盘前拦截并调用 RenderStaticConsoleHTML(StaticMode: true)，通过 hook 响应的 overwrite 原位写盘。](/diagrams/ui-hq-sync-turn1-zh.svg)

*在 `PreToolUse` 层就地拦截 `{{HQ_SYNC}}`：首轮输出直降 99%（~`9,500` → ~`60` Token），同时消除抄写错误与双套逻辑漂移。*

在 `agy-hq` 内核里，首轮同步链路只有三步：

1. 会话首轮初始化时，主控协调器只需**并行发起两次极短的 `write_file` 调用**，把目标 `hq_console.md` 与 `hq_console_live.html` 的内容写成固定哨兵 `"{{HQ_SYNC}}"`——**总共消耗 ~`60` 个输出 Token**；
2. 文件落盘前的 `PreToolUse` 钩子（`hydrateConsoleSyncContent`）一旦命中 `Content == "{{HQ_SYNC}}"`，若本地尚未生成就原地补跑一次 `RenderStaticConsoleHTML` / Markdown 刷新，并把精确的地面真相字节塞进 hook 响应的 **`overwrite`** 字段原位覆盖写入；
3. 此后每当外部触发 `hq status`、`hq approve` 或目标状态更新，Go 二进制会直接用原子替换静默刷新这两份工件文件——不唤醒模型、零 Token 消耗，当你随时切去手机端 Remote Control 时，最新面板永远已经在 Artifact Pane 就位。

---

## 本地快速体验与系列后续

桌面有 `127.0.0.1` 的低延迟代理，手机只有靠会话同步递送的 Artifact Pane——这是所有本地优先（local-first）Agent 框架在多端协同上共同面对的物理边界。用同一份 `console.html` 配合 `StaticMode` 开关，再结合 `PreToolUse` 层的 `{{HQ_SYNC}}` 哨兵水合，就能做到**一套模板、两条通路、零首轮拷贝开销**。

想直接运行这套纯 Go 控制台与双端快照流水线，可以在隔离沙箱里一键拉起（不会碰任何真实 `~/.gemini` 或个人 Vault）：

```sh
./bin/hq init --demo && ./bin/hq webui
```

底层双端通道打通了，接下来真正值得仔细看看的是：**这扇面板里面到底在监控什么？**

- **第二篇 —— 监控仪表盘全景拆解：** [《HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准》](/zh/blog/agy-hq-monitoring-dashboard-console/)
- **第三篇 —— 告别一次性对话表格：** [《Living Spaces：用一份 JSON 在 0 模型 Token 下确定性编译交互式微应用》](/zh/blog/living-spaces-zero-token-micro-apps/)
- **开源代码：** 零第三方依赖纯 Go 实现尽在 [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)
