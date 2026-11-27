---
title: "跳出纯文本聊天刷屏：一套纯 Go 引擎同时驱动 Agent 桌面面板与手机离线交互 UI"
seoTitle: "跳出纯文本聊天：一套纯 Go 引擎驱动桌面 Sidecar 与手机交互 UI"
description: "639 段会话审计后，我用零依赖 Go 同时驱动 Antigravity 桌面面板、五标签控制台与 Living Spaces，首轮省约 9.5k tokens。"
ogImage: "/images/antigravity-ui-console-and-living-spaces-zh.png"
ogImageAlt: "一套纯 Go 引擎驱动桌面与手机 Agent UI：五标签 HQ Console 与零 Token Living Spaces。"
pubDate: 2026-11-27
tags: ["ai", "agent", "antigravity", "ui", "golang", "architecture", "engineering", "productivity"]
draft: false
---

一旦 Agent 开始在后台真正跑多任务，纯文本聊天窗口很快就会从助手变成阻力。

当你同时放两个子代理在不同仓库修 Bug、审批池里躺着待签名的外部指令、Token 配额每轮都在跳表，纯聊天界面会同时在三个地方拖垮体验：

1. **聊天刷屏与上下文浪费：** 让模型每轮汇报进度都在对话流里吐出长段 Markdown 表格，每次回复都在烧无效输出 Token，还会把真正重要的人机对话淹没。
2. **`localhost` 手机断崖：** 桌面跑 `127.0.0.1:4242` 很顺手，出门切手机立刻打不开——除非你愿意在工作笔记本上常驻内网穿透并暴露鉴权端口。
3. **复杂结构塞不进线性消息流：** 多维对比排序表、交互式路线图、带倒计时的发布核对清单，只要放在纯聊天里，每改一个状态就得让大模型重新吐几千行脆弱的文本或 HTML。

在持续打磨开源本地个人助理架构 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**（此前分别记录过[Hook 微内核](/zh/blog/agent-harness-microkernel/)、[夜间睡眠循环](/zh/blog/always-on-agents-local-first/)与[四层记忆金库](/zh/blog/building-agent-memory-agy-hq/)）的过程中，我用一套**零第三方依赖纯 Go 引擎**重做了前端层，一次解决这三个约束。

---

## 一、30 秒理解 Antigravity 的两条原生 UI 通路（及通用架构映射）

如果平时主要用 Claude Code、Cursor 或 OpenCode，可以先这样对齐认知：Google Antigravity 桌面端是一个带辅助边栏与工件面板的 IDE，手机端则提供云端中继的 **Remote Control（远程控制）**。手机远程模式同步的是对话流和文件形态的 **HTML 工件（Artifacts）**，并不能直连你笔记本上的 `127.0.0.1`。

为了同时服务桌面和手机，我把整个界面层建在两条互补的原生 UI 能力之上：

![展示同一套纯 Go 核心同时驱动桌面 Sidecar 侧边插件与手机端离线 HTML 工件的架构图，包含 hq sidecar console、preload.js、Turn-1 {{HQ_SYNC}} 原地填充及 CSP 防外联锁。](/diagrams/ui-antigravity-dual-surface-zh.svg)

*同一份 Go 源码同时供给双端：桌面端走实时本地代理插件，手机端走零网络依赖的纯内联 HTML 工件。*

### 通路 A：桌面端侧边栏 UI 插件（Sidecar AUX Pane）

概念上非常接近 VS Code 扩展里的侧边 Webview 视图。插件在 `sidecar.json` 声明 `"entrypoint": "SIDECAR_UI_ENTRYPOINT_AUX_PANE"` 与 `"has_web_ui": true`，对话中只需要丢出一枚轻量的跳转胶囊（如 `` `[HQ Console](sidecar://agy-hq-console/)` ``），点一下就能展开控制面板，不占对话楼层。

在 `agy-hq` 里，`launch.sh` 会优先拉起纯 Go 实现的 **`hq sidecar console`** 代理（无 Go 时回退到 Node `main.mjs`），在需要时自动托管 `127.0.0.1:4242`。浏览器页面内部则由 **`preload.js`** 兜住两件事：

- **本地鉴权透明注入：** 拦截 `window.sidecar.fetch` 请求自动附带 `x-sidecar-token`（配合同源与 CSRF 校验），保证确认审批、裁剪记忆、启停定时任务等操作可信可控。
- **实时同步 IDE 主题：** `preload.js` 监听 Antigravity 下发的 `theme-change` 消息，直接把 `--background`、`--card-bg`、`--border-color`、`--foreground` 等 CSS 变量写入页面根节点，自然贴合编辑器深浅色皮肤。

### 通路 B：自包含 HTML 工件（`generative_ui`）

看到这里可能会有工程师发问：*"为什么不在笔记本上挂个 Tailscale 或内网穿透从手机直接连 `:4242`？"* 自用测试机当然可以，但在企业受限网络、不想多开常驻守护进程，或者笔记本休眠后仍想在手机翻看最新计划与清单快照时，回环隧道就不够稳了。

而只要把 `.html` 文件配一份 `.metadata.json`（`"userFacing": true`）写入当前对话的 Artifact 目录，桌面辅助栏与手机 Remote Control 都会原生渲染它——对话流里支持 `<agent-embed>`（限高 `500px`），单独打开则支持全屏自由滚动。

### 砍掉 841 行重复模板与 Turn-1 `{{HQ_SYNC}}` 原地填充

重构前，`:4242` 用 `console.html`，移动端快照却在 Go 里另起炉灶硬拼了一段 **841 行字符串模板**，两边越改越不一致；更痛的是，第一轮对话初始化固定在侧栏的控制台文件时，让模型原样输出网页正文直接烧掉约 **`9,500` 个输出 Token**。

*"既然 Go 已经知道全部状态，为什么不在 `SessionStart` 阶段直接偷偷把文件写进盘里，非要模型插一手？"*  
原因在于 IDE 机制：Antigravity 只有在对话工具调用（携带 `ArtifactMetadata` 的 `write_file`）落盘该会话运行时的 Artifact 目录时，才会把这个交互网页正式注册为对话右侧可一键点开的工件卡片；单纯的启动钩子拿不到每个新开会话的卡片注册权。

于是我把两边彻底合并：

- **一套模板，双模式输出（`StaticMode`）：** 彻底删掉 841 行重复模板。同一份 `console.html`（完整源码约 `110 KB`）在线时跑 **5 秒完整 JSON 状态轮询（`/api/state`）**（仅在重绘 DOM 时按 ID 记忆 `<details>` 展开状态，不闪烁）；切成 `StaticMode: true` 输出 `hq_console_live.html` 时，Go 把完整状态灌进内联 `<script id="hq-bootstrap-state" type="application/json">`，剥离外部脚本与回环请求。手机端点任意操作按钮时，自动复制精准 CLI 命令（如 `hq approve <id> --sha256=<prefix>`）到剪贴板，回聊粘贴即可执行。
- **`{{HQ_SYNC}}` 首轮原地填充（Hydration）：** 在 `[HQ] Front Desk` 第一轮对话里，模型只输出极短的占位符 `"{{HQ_SYNC}}"` 并发写向 `hq_console.md` 和 `hq_console_live.html`（总共只花约 `60` 输出 tokens）。`PreToolUse` 钩子在写入磁盘前当场拦截并替换为最新渲染字节——后续若状态毫无变化，更是直接跳过硬盘写入。

---

## 二、639 段会话真实审计：修掉老看板里的三个“谎言”

动手画新控制台前，我先拿本地工具拉了一遍 **639 段真实历史对话**（`2.93B` 总 Token / `284.32M` 非缓存 Token，平均前缀缓存命中率 `90.845%`），直接揪出三个非常隐蔽的统计失真：

- **`54.0%` 非缓存用量被后续模型覆盖：** 只要一个长任务在强推理模型和轻量工作模型之间来回切换（涉及 `13` 条多模型会话、共占全部非缓存 Token 的 **`54.0%`**），老索引器按字典序扫日志目录（`-10.json` 排在 `-2.json` 前面）把整条会话粗暴钉死在某一个尾随模型名下。
- **`28.9%` 角色标签错算倍率（`M-3`）：** 计费器先看了任务或子代理标题上的 `"deep"` / `"quick"` 标签，再覆盖真正执行那一步的模型价格表，结果把大量跑在轻量快模型上的任务错按 `5×` 重度倍率计费（造成 `28.9%` 总配额失真）。
- **`256k` 进度条盖住了真正的 `512k` 压缩悬崖：** 进度条以前卡死在过时的 `256k` 上限，实际会话却能跑到 **`512k` 才自动压缩**；真正伤钱包的其实是闲置超时（前缀缓存过期）后再次唤醒触发的 **`>= 50k` 非缓存重灌尖峰**，所以我直接在进度条上标出了 **`120k warn`** 与 **`180k crit`** 两条警戒线。

![展示统一五标签 HQ Console Live 的架构图：列出 639 会话审计修掉的 3 个偏差、Memory 40 行/2.2 KB 双预算与 private/ 红线，以及 512k 双刻度进度条。](/diagrams/ui-hq-console-5tabs-zh.svg)

*五标签 `HQ Console Live`：把老统计口径全校准一遍之后，面板数字才真正具备日常参考价值。*

五个标签页各自对应一类真实决策：

1. **`Needs Me`（待我拍板）：** 列出带完整消息正文引文与 PII 告警的 `SHA-256` 审批单、过期后可一键续命 24 小时的提案、后台 `Decision Cards` 投票单与低优先级 Ideas  backlog。只要有待办默认停在这里，清空且手头有任务时自动切进 `Work`。
2. **`Work`（任务、Worktree 与空间）：** 实时展示在跑任务和各个仓库独立的 `git worktree` 状态（干净/脏文件、写入锁与关联 PR），并汇聚所有 **Living Spaces** 入口。
3. **`Memory`（可检索金库与隐私隔离墙）：** 与[上一篇本地记忆设计](/zh/blog/building-agent-memory-agy-hq/)对齐：展示 `MEMORY.md` 的 **`40` 行 / `2,200` 字节**双预算进度条、断链告警、前端即时检索与作用域胶囊过滤（`All / Global / Repo / Domain / Pinned / <=72h`），跨 5 秒刷新保持 `<details>` 目录展开状态，支持一键 **Prune / Compact**。核心底线：`local/private/` 里的个人隐私填表字段**绝不注入 HTML DOM**，界面仅保留总数计数与 `CLI-only` 提示（`hq memory profile get`），并有单测死守。
4. **`Tokens`（步级真实观测）：** `Today / 7d / 30d / All` 窗口切换、按每步真实执行模型还原用量、**互斥的任务/子代理树（零重复统计）**、纯 SVG 可悬停趋势图，以及带双刻度的 `512k` 上下文水位条。
5. **`Ops`（常驻守护与过期定时清理）：** 每日后台自动派生配额熔断条，区分常驻 **Core OS Daemons**（Pause / Resume / Run Now）与会话级 **`Conversation Crons`**（自动揪出失去宿主或失效的过期定时任务一键移除），外加代理委托审计和当日对话轮次日志。

---

## 三、声明式可交互微应用：`Living Spaces`

如果说控制台解决的是研发和运维监控，另一类高频场景在纯文字聊天里同样难受：**需要多日迭代、带着比较排序和互动地图的复杂计划**（例如版本发布作战室、架构方案比选矩阵、行程路线或长期追踪看板）。

为了不让模型每变一个小数字就吐一遍 `4,000` tokens 手写 HTML/CSS，也为了绝不让外部文本里的脚本在本地沙箱横冲直撞，我写了 **Living Spaces**（`hq space`）：模型只需要改几行结构化 `space.json`，Go 在 **0 模型 Token** 下编出单页交互 HTML5 微应用。

![展示 Living Spaces 从 space.json、goals.json 与 0-token CLI dataSources 编译出 8 类组件的流程图，说明模板转义、outbound CSP 锁与 sandbox iframe 双端交付边界。](/diagrams/ui-living-spaces-anatomy-zh.svg)

*告别模型现拼网页：Agent 只操作 `space.json`，Go 在 0 Token 下编出受严格隔离的交互网页，自动挂上桌面沙箱和手机侧栏。*

磁盘上的最小可用配置长这样（以一个关联了目标和 `0`-token `dataSources` 的演示用例为例）：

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

### 八类纯 Go 积木与纵深安全隔离

`internal/living` 沉淀了 **8 种可自由组合的结构化组件**：

| 组件名 (`type`) | 纯 Go 编译提供的交互能力 |
| :--- | :--- |
| **`kpi_strip`** | 核心指标卡、目标倒计时与实时就绪度进度条 |
| **`checklist_ledger`** | 三态（`confirmed` / `open` / `skipped`）清单；离线勾选自动存 `localStorage`、现场重算完成率，并生成一键复制命令 `hq goals check-off <goal> <id>` |
| **`comparison_table`** | 纯前端多列数字/字母升降序排列（`↕ / ↑ / ↓`） |
| **`interactive_map`** | 纯内联 SVG 分区、实/虚线路径与键盘可达数字图钉，联动 `← Prev / Next →` 详情导览栏 |
| **`timeline_accordion`** | 多日/分期折叠时间轴，附带全部展开/收起与提示卡 |
| **`metric_bars`** | 支持 `warnMarkerPct` / `critMarkerPct` 警戒刻度的横向进度条 |
| **`story_cards` & `callout_notes`** | 带分类角标、可展开 `<details>` 正文及双复制按钮的卡片组 |

除此之外还自带 **5 套编辑风格主题（`modern` / `editorial` / `heritage` / `ocean` / `forest`）**、深浅色一键切换（`◐`）、多视角/分组筛选胶囊、纯本地检索、零网络切换的 `data-i18n` **English / 中文**双语词典，以及通过 `hq space refresh <slug>` 运行 `dataSources` 原地刷新数字。

安全机制上一定要把边界讲实：为了允许手机离线 HTML 执行排序表和地图点击，`/raw` 响应头带上：

```text
Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
```

必须明确一点：**`script-src 'unsafe-inline'` 放行了内联脚本，意味着光靠这条 CSP 头部本身并不足以阻止 XSS**。我们依靠的是三层纵深隔离来真正兜底：

1. **Go 编译期阻断注入：** 强类型 Struct + Go `html/template` 转义 + `</script>` 逃逸中和 + `viewBox`/坐标/`href`（白名单仅放行 `https://`、`http://`、`conversation://`）与 `data:image` 严格校验，不让恶意标签混进 HTML。
2. **桌面 Origin 硬隔离（`living_spaces_http.go`）：** 访问 `/living-spaces/<slug>` 时，外层页面用 **`<iframe sandbox="allow-scripts">`** 加载 `/raw`，**故意不给 `allow-same-origin` 权限**——这意味着渲染出来的空间页面处于独立不透明 Origin 下，碰不到 `:4242` 写接口和 `x-sidecar-token` *（`console.html` 自身所有引文同样经过 `html/template` 与 `escapeHTML` 双重转义）*。
3. **锁死网络外泄：** `default-src 'none'`、`base-uri 'none'` 与 `form-action 'none'` 彻底堵死跨域请求、外部脚本、内嵌框架与表单窃取。

---

## 四、坦诚取舍，以及 3 条能直接搬出 Antigravity 的模式

坚持零第三方 JS 构建链、零前端框架和离线快照，带来极高便携性，也留下两个清晰代价：

1. **8 类固定组件不如完整前端工程自由：** 只要场景贴合清单、比选矩阵、时间轴、矢量地图和指标卡，一次编译零 Bug 出图；遇到复杂物理画布或动态多步向导，开放式 HTML 工件仍然更灵活。
2. **移动端采用“复制命令行回聊执行”，而非静默后台点击：** 因为手机不能直连 `:4242`，手机页勾完清单或点完审批会帮你把精确命令写进剪贴板，需要手动贴回聊天让助手分派执行——比原生 Push 审批多一步粘贴动作，换来所有变更都留在对话审计记录里。

如果你日常用的是 **Claude Code、Cursor、Codex CLI 或 OpenCode**，下面三个做法不依赖 Antigravity 也能直接复用：

- **同源多面（`StaticMode`）模式：** 同一份后端模板，在本地起交互式 Web 面板的同时，顺手落盘零外链的 JSON 内联快照（点击按钮改生成可执行 CLI 字符串）。
- **轻量占位符 + 前置工具钩子水合：** 不让模型浪费 9k token 复制模板，改让模型写 1 行 `{{PLACEHOLDER}}` 在工具拦截期原位展开。
- **把高复用 UI 从大模型生成降级为结构体 + 后端编译器：** 模型负责修改小型 `space.json`，渲染安全、样式一致性和双语切换交给传统确定性代码。

---

## 60 秒本地试跑（`--demo` 内置样例沙箱）

文中的纯 Go `hq sidecar console`、首轮 `{{HQ_SYNC}}` 钩子、五标签 `HQ Console Live`、校准后 `512k` Token 看板、`Memory` 隐私墙与 8 组件 `Living Spaces` 编译器，已用 **Apache 2.0 协议、零第三方 Go 依赖**全部开源在 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**。

拉取后用内置样例数据即可一键拉起本地界面亲自体验：

```bash
git clone https://github.com/zjshen14/agy-hq.git && cd agy-hq
./scripts/bootstrap.sh --demo
./bin/hq status
./bin/hq webui          # 在 127.0.0.1:4242 打开五标签控制台与沙箱化 /living-spaces/ 页面
```

如果在 Antigravity 里打开工作区并和 `[HQ] Front Desk` 聊一句，还能点开聊天中的 `` `[HQ Console](sidecar://agy-hq-console/)` `` 对比桌面实时边栏和右侧离线 HTML 工件的双端同步效果。
