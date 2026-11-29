---
title: "Living Spaces：为什么、以及如何用 0 模型 Token 编译交互式微应用"
seoTitle: "Living Spaces：为什么需要、以及如何用 JSON 编译 0 Token 微应用"
description: "为什么跨天长程规划会击垮聊天与模型手写 HTML？讲清适用场景、日常四步用法（桌面/手机打开、勾选回填、0 Token 保鲜），再拆解编译积木与三层 CSP 沙箱隔离。"
ogImage: "/images/living-spaces-zero-token-micro-apps-zh.png"
ogImageAlt: "Living Spaces：由结构化 JSON 确定性编译交互式微应用、Goal 清单联动与三层零外链 CSP 安全隔离架构。"
pubDate: 2026-11-27T12:00:00Z
tags: ["ai", "agent", "ui", "security", "golang", "architecture", "engineering", "productivity"]
draft: false
---

写日常短代码 diff、跑一键测试或查一条简单事实时，纯聊天消息与原生 Markdown 文件往往是最快的解法。

可一旦遇到**会持续演进好几天的工作流**——比如跨区域上线切换作战室、全家出游的 **5 天京都行程表**、不断加权打分的方案对照矩阵，或者跨周追踪的研究看板——线性聊天流立刻就会拖垮效率：想翻回周二的行程要往上滑 40 条对话；刚核对完一个卡点，让大模型重新吐出一整张大表不仅慢、烧数千 Token，还会把你刚筛选、排序到一半的状态彻底冲掉。

在零依赖纯 Go 工具 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 中 *（见[《第一篇》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)与[《第二篇》](/zh/blog/agy-hq-monitoring-dashboard-console/)）*，我们用 **Living Spaces**（`internal/living/`）来承接这类长程视图——一种由精简 JSON 确定性编译、跑在三层浏览器沙箱里的单文件交互微应用。

这篇重点讲清楚两件最实用的事：**为什么**需要这种微应用（而不是直接写 Markdown 或让 AI 临场手写网页），以及普通用户和 Agent 日常到底**怎么创建、怎么打开、怎么交互并 0 Token 持续更新**。

---

## 一、为什么不直接用聊天、Markdown，或让 AI 临场写 HTML？

既然大模型本身就能写 Markdown 表格，也能随口写出一段 React 页面，中间为什么要多加一层确定性编译器？

| 方案对比 | 每次更新烧 Token 吗？ | 能跨天保留视图与交互状态吗？ | 挨着本地敏感控制台安全吗？ | 手机离线能正常交互吗？ |
|---|---|---|---|---|
| **纯聊天 / Markdown** | 每次改表重排都要重新生成 | 只有静态文字，无法点按排序或切换视角 | 安全（纯文本） | 能看清，但没有交互能力 |
| **让 AI 临场手写 HTML / React** | 每次改数都要模型重吐整页代码 | 很容易越改越乱、暗黑模式与手机排版漂移 | 直接访问同源 `:4242` 时极易越权泄密 | 依赖外部 CDN 或本地端口时打不开 |
| **Living Space（`space.json` -> Go）** | 模型**只在开局写一次** JSON；后续刷新 **0 Token** | 持久存在 `vault/`，自带视角切换、排序、搜索与账本联动 | 三层沙箱 + 匿名 `null` 源强制隔离 | 导出单文件 `space_<slug>.html` 离线秒开 |

有两个切身体验让我们下定决心做这套方案：

1. **同一份复杂计划，不同角色与场景需要“即时切面”，而不是再问一轮 AI：** 上线切换面板里，一线研发想看 P99 延迟柱状图和分支状态，负责人只想看就绪度进度条（**2 / 3**）和放行清单；家庭出游规划里，同行家人可能需要手机 **中文** 版，而你想按 **成人 / 儿童** 视角筛选行程。点一下按钮毫秒切换，远比来回发十几条提示词省心得多。
2. **计划的生命周期比单次对话长得多：** 聊天会话会归档或被上下文压缩，而编译好的微应用安静躺在私有库（`<vault>/living_spaces/<slug>/index.html`）里，挂载在多日目标（`hq goals`）上，后台仓库改动后直接用本地 CLI 零 Token 重算刷新。

> **什么时候 *不该* 用微应用：** 临时问答、代码片段评审或随手笔记，直接用聊天或 Markdown 就够了。只有当同一份结构化计划**需要连续几天反复查看、筛选、排序和逐项打勾**时，Living Space 才真正回本。

---

## 二、日常到底怎么用：从一句话创建到 0 Token 续命

下面按真实使用顺序走一遍（桌面与手机两端完全打通）：

### 第 1 步：正常发一句话需求（模型只写这一次 `space.json`）

你不需要自己手写 HTML，也不用背完整 Schema。像平时一样在对话里提需求即可，例如：

- *“搭一个 Q4 边缘网关切换面板，追踪 US-West、EU-Central、APAC 节点延迟和上线卡点清单。”*
- *“整理一份 5 天京都家庭行程，带成人/儿童视角切换和实时中英切换。”*

触发规则启发式后，主控 Agent 会先创建或关联一个多日目标（`q4-edge-cutover`），把结构化信息写进一份小巧的 `space.json` *（数组为便于阅读已做节选）*，并调用 `hq space create --from-json=space.json`：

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

命令行在本地瞬时编译出 `index.html`，**从这一刻起，大模型就不需要再为这套界面耗费哪怕 1 个 Token。** 如果创建的是跨国旅行或异地现场项目，给 `hq space create` 带上 `--tz=<IANA> --window-start=... --window-end=...`（比如京都行程传入 `--tz=Asia/Tokyo`），还会在本地自动建好带时区的关联目标，让倒计时、早报和免打扰时段同步切到当地时间。

### 第 2 步：在桌面端和手机上随手打开

编译完成后，沿着[《第一篇》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)与[《第二篇》](/zh/blog/agy-hq-monitoring-dashboard-console/)的双端通道，这张微应用会自动出现在两个入口：

- **桌面端：** 切到 HQ Console 的 **Work** 页签，直接点击 **Open Sandboxed Space ↗**，即可在 IDE 侧栏或浏览器里就地操作；
- **手机端（Remote Control）：** 执行 `hq space export-artifact q4-edge-cutover`，会把单文件 `space_q4-edge-cutover.html` 推进当前对话的 Artifact 目录；出门在外打开手机端 **Artifact Pane** 就能离线交互，完全不依赖开发机的 `localhost`。

![使用上述 JSON 在独立隔离环境下实际编译出的 Q4 边缘网关切换作战室（中文视角，heritage 典藏主题）上半屏实拍图：包含页眉标题徽章、English/中文即时切换与明暗模式钮、工程实施/负责人多视角筛选栏、上线就绪度 2/3（不含已跳过的 1 项折叠墓碑）与 7d 0h 59m 切换倒计时、纯 SVG 绘制的灰度流量拓扑图与选中 Stage 2 的导览卡片。](/images/screenshots/living-space-top-zh.png)

### 第 3 步：筛选视角、点按排序，并安全核销待办

页面打开后，所有交互全在浏览器本地毫秒完成：

- **自由切片与翻译：** 上方切 **工程实施视角 / 负责人概览**，右上角毫秒互译 **English / 中文**，中间步进点开 SVG 拓扑图钉（**← Prev** / **Next →**），或点表头按 **P99 延迟 ↑** 升降序排列；
- **打勾只生成命令、绝不暗中写库：** 在 `checklist_ledger` 里勾选卡点后，页面顶部立刻亮出绛红边框的同步条，点击 **Copy Sync Cmd** 复制出精确的 CLI 命令（`hq goals check-off <goalSlug> <itemID>`）粘回聊天执行——**微应用前端永远没有权限擅自改写你的本地数据。**

![Q4 边缘网关切换作战室下半屏实拍图（已勾选待办项后）：顶部亮出绛红边框的 Local checklist updated 与 Copy Sync Cmd 命令行复制栏，包含 Confirmed 已确认与折叠中的 Skipped 永不重复建议墓碑条目、按 P99 延迟升序排列的区域边缘节点对照表，以及带有 Warn/Crit 红黄阈值标记线的延迟余量柱状条。](/images/screenshots/living-space-blocks-zh.png)

*基于真实 `--demo` 编译产物（切换原生 **中文** 按钮并勾选待办后）：其中 **READINESS** 显示 **2 / 3 (66%)**，因为被标成 **Skipped**（不再推荐）的项会自动剔除出分母，进度条绝不虚胖。*

同一份内联响应式 CSS 网格布局丢进手机 Remote Control，在 390×840 窄屏下自动垂直堆叠，零横向溢出：

![在 390x840 手机视口下实拍的 Q4 边缘网关切换作战室中文移动端效果，实拍勾选全部卡点升至 3/3 (100%) 后，顶部中英切换钮、筛选胶囊与 KPI 就绪卡垂直堆叠无横向溢出。](/images/screenshots/living-space-mobile-zh.png)

*移动端 390×840 效果（实拍勾选全部卡点升至 **3 / 3 (100%)** 后的中文视图）：手机上随时点按浏览，零横向滚动条错位。*

### 第 4 步：过两天数据变了怎么更新？（0 LLM Token 保鲜）

你可以把 `space.json` 里的 `dataSources` 看成电子表格里的公式——代码合并、实时状态监控变化或待办核销后，四条瞬时 Go 命令原地刷新页面：

- **`hq space refresh <slug>`：** 在 Go 里直接重算绑定的数据源（工作树 `workspaces`、活跃目标 `goals`、代理队列 `delegates`、活跃任务计数 `obs`、实时监控 `monitors` 或白名单校验通过的 `trusted_argv` 只读脚本）并重编 HTML；
- **`hq space sync-goal <slug>`：** 把关联目标的最新三态卡点（**Open** / **Confirmed** / **Skipped**）同步进 KPI 与核查列表；
- **`hq space note <slug> --title=... --text=... --tone=...`：** 直接向页面的 `owner-notes` 区块追加一条带时间戳的状态笔记（可选 `info` / `warn` / `ok`）并原子重编，不用手动改 JSON；
- **`hq space export-artifact <slug>`：** 把更新后的单文件 `space_<slug>.html` 覆盖导出到会话 Artifact 目录供手机查阅。

每条 `{ "en": "...", "zh": "..." }` 文本都会被编进页内 `data-i18n` 字典供前端瞬时切换。*（诚实边界：编译器内置的 “All Views”、“Filter this space…”、“READINESS” 等骨架按钮以及来自单语 `goals.json` 的清单标题，目前在页面上仍保持英文原文。）*

---

## 三、编译器里有什么：8 类积木与 5 套内置主题

把模型限制在强类型积木里，换来的是跨设备一致的深浅色质感、无错位排版与零维护成本。每份 `space.json` 可以自由混搭 8 类积木与 5 套主题（`modern`、`editorial`、`heritage`、`ocean`、`forest` 外加明暗切换 **◐** 按钮）：

| 组件类型 | 它的用途 |
|---|---|
| `kpi_strip` | 关键数字卡墙、时区倒计时与目标就绪度百分比 |
| `interactive_map` | SVG 区域图钉、虚实线连线与 **← Prev** / **Next →** 步进导览 |
| `checklist_ledger` | **Open** / **Confirmed** / **Skipped**（不再推荐）三态核查单，配命令行回填条 |
| `comparison_table` | 支持表头原地升降序点击重排（↑/↓）的对照表 |
| `metric_bars` | 附带红黄告警竖向刻度线的进度柱状条 |
| `timeline_accordion` | 行程或上线运维 Runbook 时间线折叠手风琴 |
| `callout_notes` | 自带深链跳转和一键复制 CLI 命令的高亮提示卡 |
| `story_cards` | 重点摘录卡，可和图钉一起受顶部视角与标签胶囊联动筛选 |

---

## 四、纵深防御：如何把 AI 编出来的微应用关进安全笼子里？

只要旁边这台本地 Web 服务器（`127.0.0.1:4242`）还守着 **GitHub PR 合并、Gmail 草稿、Google Chat 与各种 SHA-256 批准路由**，你就必须把任何 AI 生成的网页当作**不可信代码**来看待。哪怕有人往 `inbox/` 投递了一封恶意邮件，试图诱导模型往 `space.json` 里混入异常字段，它也绝不该有机会摸到主控台凭证或代点 **Approve**。

`agy-hq` 从编译到浏览器运行铺了三道互不依赖的安全边界：

![三层纵深防御架构图：顶部流水线展示 space.json 经 Go 确定性编译器生成无外链 index.html；下半部分重点标注三道防御壁垒——Layer 1 Go 编译期转义与几何/URL 白名单拦截、Layer 2 本地 :4242 宿主页面使用刻意省去 allow-same-origin 的 iframe 沙箱将微应用强制隔离进匿名 null 源（/living-spaces/<slug>/raw）、Layer 3 下发严格的出站全封锁 CSP 头截断全部 fetch/XHR/表单外发。](/diagrams/living-spaces-compiler-security-zh.svg)

*自由交互与控制平面安全之间的三道边界。*

1. **Layer 1 · Go 编译期字符转义与严格白名单（`internal/living/`）：**  
   编译器用纯 Go 拼接文本并对每个输出字段先过 HTML 转义，不存在原样放行的模板洞。同时对模型能触碰的每一项形状做死检 *(见 `internal/living/` 的 `safeHref` 等校验)*：
   - **色板名：** 只许小写字母、数字、`-` 和 `_`，绝无机会逃出 CSS `class`；
   - **SVG 坐标：** 只许有限浮点数，杜绝把非法标签偷渡进路线图；
   - **链接：** 只放行 `http://`、`https://` 与 `conversation://`，拒绝一切 `javascript:` / `data:` 跳转载荷；
   - **图片：** 只许经过格式检查的内嵌 Base64 图像，禁止外部远程图片 URL。

2. **Layer 2 · `:4242` 上的匿名 `null` 源 `<iframe>` 沙箱：**  
   从 HQ Console 点击 **Open Sandboxed Space ↗** 时，外层容器返回的是：
   ```html
   <iframe sandbox="allow-scripts" src="/living-spaces/q4-edge-cutover/raw"></iframe>
   ```
   这里故意**漏掉了最重要的属性：`allow-same-origin`**。缺了它，浏览器就会按标准把整张页面关进匿名 `null` 源——就像一位锁在没配钥匙房间里的客人。即便万一有恶意脚本绕过了第一层，也读不到母页 Cookie、够不着 `window.parent`、拿不到侧栏密钥或任何写接口。*（`null` 源还有一个小副作用：浏览器会拒绝访问 `localStorage`，因此清单勾选按钮经由 `try/catch` 自动切为内存临时状态，勾选丝毫不卡。）*

3. **Layer 3 · HTTP 响应头封锁一切出站网络（`Content-Security-Policy`）：**  
   每个 `/living-spaces/<slug>/raw` 路由都会挂上严苛的无出口 CSP 策略：
   ```text
   default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
   ```
   哪怕有人绕开外层框直接在新标签页打开这个 `/raw` 链接，浏览器内核依然直接拦截掉全部 `fetch()`、`XMLHttpRequest`、WebSocket、外部字体/图片与表单提交，断掉一切数据外泄的口子。

---

## 取舍、30 秒本地上手与三部曲收官

保留克制比盲目炫技更重要：
- **显式刷新与 `'unsafe-inline'` 的诚实代价：** 底层数据变动后需命令行刷新（**0** 模型消耗），且单文件打包为了零外链而允许了内联脚本（`script-src 'unsafe-inline'`）——正因如此，才用 Layer 2（匿名 `null` 源）与 Layer 3（`default-src 'none'`）把主机权限和网络出口双双锁死。
- **短平快事务继续用 Markdown / 聊天：** 随手小段代码或单次提问无需写 JSON；只有持续推进多天、需要高频对比筛选和清单核对的工作流才值得编译 Living Space。

回顾三部曲的全貌：**第一篇**用一套模板跑通桌面侧栏与手机快照双表面；**第二篇**把监控面板打磨成不瞎算账的五大核心控制平面；**第三篇**则让 AI 在不动手写 HTML、不触碰机密凭证的前提下生成可长期复用的微应用。背后一以贯之的思路只有一句话：**模型负责决定展示什么（what），确定性代码永远免费、稳妥地搞定怎么展示（how）。**

### 30 秒本地实操体验

初始化独立沙箱环境，顺手编一份绑定了实时工作区数据源的微应用，跑一次零 Token 刷新后在 **Work → Open Sandboxed Space ↗** 里亲自点开查看：

```sh
./bin/hq init --demo
cat > cutover.json <<'EOF'
{
  "schemaVersion": 1,
  "slug": "q4-edge-cutover",
  "theme": "heritage",
  "title": { "en": "Q4 Edge Proxy Cutover", "zh": "Q4 边缘网关切换作战室" },
  "locales": ["en", "zh"],
  "dataSources": [
    { "id": "ds-ws", "kind": "hq_builtin", "target": "workspaces" }
  ],
  "blocks": [
    { "id": "kpis", "type": "kpi_strip", "dataSourceId": "ds-ws", "countdownAt": "2026-12-05T17:00:00Z" },
    { "id": "ws-table", "type": "comparison_table", "title": { "en": "Live Workspaces", "zh": "工作区状态" }, "dataSourceId": "ds-ws" }
  ]
}
EOF
./bin/hq space create --from-json=cutover.json
./bin/hq space refresh q4-edge-cutover && ./bin/hq webui
```

### 系列全集
- **第一篇 —— 双端载体底座：** [《一套模板、两种界面：Antigravity 桌面 Sidecar、手机 Artifact 与首轮水合拦截》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)
- **第二篇 —— 监控面板全景：** [《HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准》](/zh/blog/agy-hq-monitoring-dashboard-console/)
- **项目源码仓库：** **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**
