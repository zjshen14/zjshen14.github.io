---
title: "Living Spaces：用一份 JSON 在 0 模型 Token 下确定性编译交互式微应用"
seoTitle: "Living Spaces：0 Token JSON 编译交互微应用与沙箱安全"
description: "为什么跨天长程规划会击垮纯文本对话？拆解 agy-hq 如何把一份 space.json 编译为交互地图、可排序矩阵、Goal 联动清单，并用三层 CSP 沙箱彻底隔离。"
ogImage: "/images/living-spaces-zero-token-micro-apps-zh.png"
ogImageAlt: "Living Spaces：由结构化 JSON 确定性编译交互式微应用、Goal 清单联动与三层零外链 CSP 安全隔离架构。"
pubDate: 2026-11-27T12:00:00Z
tags: ["ai", "agent", "ui", "security", "golang", "architecture", "engineering", "productivity"]
draft: false
---

写日常短代码 diff、跑一键脚本测试或查一条简单事实时，纯聊天消息与原生 Markdown 文件往往是最快的解法。

可一旦遇到**持续好几天的多区域上线切换计划**、跨国行程安排，或者随调研推移不断变化的方案对比矩阵，线性聊天流立刻就会卡壳：每次改一个延迟目标或划掉一条待办，让大模型重新吐出几百行 Markdown 表格甚至重写一页 HTML，既慢又烧 Token，还随时丢掉你刚筛选、排序到一半的浏览状态。

在零依赖纯 Go 工具 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 中 *（见[《第一篇》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)与[《第二篇》](/zh/blog/agy-hq-monitoring-dashboard-console/)）*，我们用 **`Living Spaces`**（`internal/living/`）来解决这类长程视图——一个自带三层安全沙箱的**确定性微应用编译器**。

这里先说清楚 **“0 Token” 的准确边界**：模型只在**第一次**写出 `space.json` 时消耗 Token；那之后无论编译网页、刷新数据源、同步清单、换皮肤还是切换语言，全由 Go 在本地确定性完成，不再调用模型。这套“模型写 *What*、编译器管 *How*”的设计，同样适合迁移进 Claude Code 或各类 MCP UI 工具链。

---

## 一、先看成品效果：一份小巧的 JSON 能编出什么微应用？

下面就是模型与编译器之间全部契约 *（数组为便于阅读已做节选）*。这是模型唯一需要生成的内容——只声明 **展示什么**，完全不碰 **怎么排版**：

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

把这份规范交给 `hq space create --from-json=space.json`，不耗费 **`1` 个大模型输出 Token**，直接产出支持前端零延迟中文切换的交互式网页（点右上角 **`中文`** 即刻切换）：

![使用上述 JSON 在独立隔离环境下实际编译出的 Q4 边缘网关切换作战室（中文视角，heritage 典藏主题）上半屏实拍图：包含页眉标题徽章、English/中文即时切换与明暗模式钮、工程实施/负责人多视角筛选栏、上线就绪度 2/3（不含已跳过的 1 项折叠墓碑）与 7d 0h 59m 切换倒计时、纯 SVG 绘制的灰度流量拓扑图与选中 Stage 2 的导览卡片。](/images/screenshots/living-space-top-zh.png)

![Q4 边缘网关切换作战室下半屏实拍图（已勾选待办项后）：顶部亮出绛红边框的 Local checklist updated 与 Copy Sync Cmd 命令行复制栏，包含 Confirmed 已确认与折叠中的 Skipped 永不重复建议墓碑条目、按 P99 延迟升序排列的区域边缘节点对照表，以及带有 Warn/Crit 红黄阈值标记线的延迟余量柱状条。](/images/screenshots/living-space-blocks-zh.png)

*基于真实 `--demo` 编译产物（切换原生 `中文` 按钮并勾选一条清单后的效果）：SVG 图钉导览、绛红色命令行同步条、客户端表头排序（`P99 延迟 ↑`）与带报警刻度线的性能条开箱即用；其中 `READINESS` 显示 `2 / 3 (66%)`，因为被标成 `Skipped`（不再推荐）的项不会算进分母里。*

同一份自包含 CSS 网格布局的网页，丢进手机 **Remote Control** 的 Artifact Pane 也能直接适应 `390x840` 窄屏：

![在 390x840 手机视口下实拍的 Q4 边缘网关切换作战室中文移动端效果，实拍勾选全部卡点升至 3/3 (100%) 后，顶部中英切换钮、筛选胶囊与 KPI 就绪卡垂直堆叠无横向溢出。](/images/screenshots/living-space-mobile-zh.png)

*移动端 `390x840` 效果（实拍勾选全部卡点升至 `3 / 3 (100%)` 后的中文视图）：手机上随时点按浏览，零横向滚动条错位。*

---

## 二、编译器里有什么：8 类组件、5 套主题与 `0` Token 维护

为什么执意把模型限制在强类型 JSON 里，而不是让它每次自由发挥写一套 React？因为**大模型擅长把事实结构化**，而**编译器擅长守住视觉质感、交互手感和零成本刷新**。

| 组件类型 | 它的用途 |
|---|---|
| **`kpi_strip`** | 关键数字卡墙、时区倒计时与目标就绪度百分比 |
| **`interactive_map`** | SVG 区域图钉、虚实线连线与 `← Prev` / `Next →` 步进导览 |
| **`checklist_ledger`** | `Open` / `Confirmed` / `Skipped`（不再推荐）三态核查单，配命令行回填条 |
| **`comparison_table`** | 支持表头原地升降序点击重排（`↑`/`↓`）的对照表 |
| **`metric_bars`** | 附带红黄告警竖向刻度线的进度柱状条 |
| **`timeline_accordion`** | 行程或上线运维 Runbook 时间线折叠手风琴 |
| **`callout_notes`** | 自带深链跳转和一键复制 CLI 命令的高亮提示卡 |
| **`story_cards`** | 重点摘录卡，可和图钉一起受顶部视角与标签胶囊联动筛选 |

在 `checklist_ledger` 里勾选复选框时，只会先把网页状态改好并弹出高亮条，给你一条可以直接复制粘贴回聊天的 **`hq goals check-off <goalSlug> <itemID>`** 指令——**网页本身永远不会擅自修改你的底层数据。**

### 像电子表格公式一样的零 Token 刷新机制

`space.json` 除了定义五套内置皮肤之一（`modern`、`editorial`、`heritage`、`ocean`、`forest` 外加明暗反转 `◐`），还像电子表格里写好公式一样，在本地通过三条零 Token 命令持续保鲜：

- **`hq space refresh <slug>`：** 在 Go 里直接重算声明的数据源（如工作树、`goals`、代理统计、Token 遥测及受白名单保护的只读命令）并重新编译 HTML；
- **`hq space sync-goal <slug>`：** 把关联目标的最新三态核查条目同步进 `kpi_strip` 与清单区块；
- **`hq space export-artifact <slug>`：** 将单文件 HTML 导出到会话 Artifact 目录，立刻出现在手机 Remote Control 上。

三条命令全在 Go 进程里瞬时跑完，**零模型调用**。而所有用 `{ "en": "...", "zh": "..." }` 写的双语文本都会编进页内字典，点击 **`English` / `中文`** 毫秒切换。*（诚实边界：编译器内置的 `All Views`、`Filter this space…`、`READINESS` 等骨架按钮以及来自单语 `goals.json` 的清单标题，目前在页面上仍保持英文原文。）*

---

## 三、纵深防御：如何把 AI 编出来的微应用关进安全笼子里？

只要旁边这台本地 Web 服务器还守着 **GitHub PR 合并、Gmail 草稿、Google Chat 与各种 SHA-256 批准路由**，你就必须把任何 AI 生成的网页当作**不可信代码**来看待。哪怕有人往 `inbox/` 投递了一封恶意邮件，试图诱导模型往 `space.json` 里混入异常字段，它也绝不该有机会摸到主控台凭证或代点 `Approve`。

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
   从 HQ Console 点击 `Open Sandboxed Space ↗` 时，外层容器返回的是：
   ```html
   <iframe sandbox="allow-scripts" src="/living-spaces/q4-edge-cutover/raw"></iframe>
   ```
   这里故意**漏掉了最重要的属性：`allow-same-origin`**。缺了它，浏览器就会按标准把整张页面关进匿名 **`null` 源**——就像一位锁在没配钥匙房间里的客人。即便万一有恶意脚本绕过了第一层，也读不到母页 Cookie、够不着 `window.parent`、拿不到侧栏密钥或任何写接口。*（`null` 源还有一个小副作用：浏览器会拒绝访问 `localStorage`，因此清单勾选按钮经由 `try/catch` 自动切为内存临时状态，勾选丝毫不卡。）*

3. **Layer 3 · HTTP 响应头封锁一切出站网络（`Content-Security-Policy`）：**  
   每个 `/living-spaces/<slug>/raw` 路由都会挂上严苛的无出口 CSP 策略：
   ```text
   default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
   ```
   哪怕有人绕开外层框直接在新标签页打开这个 `/raw` 链接，浏览器内核依然直接拦截掉全部 `fetch()`、`XMLHttpRequest`、WebSocket、外部字体/图片与表单提交，断掉一切数据外泄的口子。

---

## 取舍、本地体验与三部曲收官

保留克制比盲目炫技更重要：
- **短平快事务继续用 Markdown / 聊天：** 随手小段代码或单次提问无需写 JSON；只有持续推进多天、需要高频对比筛选和清单核对的工作流才值得编译 Living Space。
- **静态重编与 `'unsafe-inline'` 的诚实代价：** 底层数据变动后需命令行刷新（`0` 模型消耗），且单文件打包为了零外链而允许了内联脚本（`script-src 'unsafe-inline'`）——正因如此，才用 Layer 2（匿名 `null` 源）与 Layer 3（`default-src 'none'`）把主机权限和网络出口双双锁死。

回顾三部曲的全貌：**第一篇**用一套模板跑通桌面侧栏与手机快照双表面；**第二篇**把监控面板打磨成不瞎算账的五大核心控制平面；**第三篇**则让 AI 在不动手写 HTML、不触碰机密凭证的前提下生成可长期复用的微应用。背后一以贯之的思路只有一句话：**模型负责决定展示什么（what），确定性代码永远免费、稳妥地搞定怎么展示（how）。**

立刻拉起本地沙箱体验——启动后进 **Work → Open Sandboxed Space ↗**，亲自点开上面的 `q4-edge-cutover`：

```sh
./bin/hq init --demo && ./bin/hq webui
```

### 系列全集
- **第一篇 —— 双端载体底座：** [《一套模板、两种界面：Antigravity 桌面 Sidecar、手机 Artifact 与 `{{HQ_SYNC}}`》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)
- **第二篇 —— 监控面板全景：** [《HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准》](/zh/blog/agy-hq-monitoring-dashboard-console/)
- **项目源码仓库：** **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**
