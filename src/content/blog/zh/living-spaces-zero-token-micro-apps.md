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

写日常短代码 diff、跑一键脚本测试或检索一条事实档案时，纯对话消息与原生 Markdown 文件完全够用，甚至最高效。

但一旦手头遇到**持续数天的多区域发布切换计划**、跨国行程编排，或是随调研推进不断演化的方案对比矩阵，线性聊天流的短板会瞬间爆发：每改一个延迟阈值或勾选一个卡点，大模型都要重新从零输出数百行的 Markdown 表格甚至整页 React/HTML，既慢又烧 Token，还随时丢掉原本的筛选和排序状态。

在零依赖纯 Go 个人助理引擎 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 中 *（见[《第一篇：双端 UI 通道》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)与[《第二篇：HQ Console Live 监控面板》](/zh/blog/agy-hq-monitoring-dashboard-console/)）*，我们用 **`Living Spaces`**（`internal/living/`）把交互生成彻底分层：**让 AI 只负责稳定产出一份结构化 `space.json`，页面样式、地图交互、客户端排序、双语切换与安全沙箱全部交给纯 Go 确定性编译器，在 `0` 个模型 Token 消耗下完成组装和刷新。** 这套“声明式 JSON → 沙箱微应用”范式，同样可直接迁移到 Claude Code 或任何支持 MCP/UI 面板的本地 Agent 框架中。

---

## 一、先看成品效果：一份小巧的 JSON 能编出什么微应用？

先不讲抽象语法，直接看传入一份精简版 `SpaceDoc` 声明式 JSON 后，执行 `hq space create --from-json=space.json` 会原位生成什么真实成品 *（下例数组为便于阅读已做节选）*：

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

只要这一份结构喂给二进制编译器，消耗 **`0` 个大模型推理 Token**，就能瞬间生成下面这张自带中文切换的响应式可交互网页（点选右上角 **`中文`** 零延迟切换）：

![使用上述 JSON 在独立隔离环境下实际编译出的 Q4 边缘网关切换作战室（中文视角，heritage 典藏主题）上半屏实拍图：包含页眉标题徽章、English/中文即时切换与明暗模式钮、工程实施/负责人多视角筛选栏、上线就绪度 2/3（不含已跳过的 1 项折叠墓碑）与 7d 0h 59m 切换倒计时、纯 SVG 绘制的灰度流量拓扑图与选中 Stage 2 的导览卡片。](/images/screenshots/living-space-top-zh.png)

![Q4 边缘网关切换作战室下半屏实拍图（已勾选待办项后）：顶部亮出绛红边框的 Local checklist updated 与 Copy Sync Cmd 命令行复制栏，包含 Confirmed 已确认与折叠中的 Skipped 永不重复建议墓碑条目、按 P99 延迟升序排列的区域边缘节点对照表，以及带有 Warn/Crit 红黄阈值标记线的延迟余量柱状条。](/images/screenshots/living-space-blocks-zh.png)

*基于真实 `--demo` 编译产物（切换页面原生 `中文` 按钮并勾选一条清单后的实拍效果）：SVG 图钉路线与步骤导览、绛红色同步命令条、客户端表头排序（`P99 延迟 ↑`）与带红黄警告刻度的性能余量条全部开箱可用；其中 `READINESS` 显示 `2 / 3 (66%)`，是因为被标为 `Skipped`（`won't re-suggest`）的任务不会拉低就绪分母。*

同一份无需任何 CDN 外链的单文件 HTML，放进手机端 `Artifact Pane` 也能完美适配 `390x840` 窄屏（实拍勾选全部卡点升至 `3 / 3 (100%)` 后的移动端中文视图）：

![在 390x840 手机视口下实拍的 Q4 边缘网关切换作战室中文移动端效果，顶部中英切换钮、筛选胶囊与 KPI 就绪卡（3/3 100%）垂直堆叠无横向溢出。](/images/screenshots/living-space-mobile-zh.png)

*移动端 `390x840` 中文视图适配效果：在 Antigravity Remote Control 上随时随地流畅点按，无横向滚动条错位。*

---

## 二、编译积木全览：8 类强类型区块、5 套皮肤与 `0` Token 运维生命周期

为什么执意用**强类型 JSON 编译器**代替“每次让大模型自由发挥手写一整套 React/CSS”？

原因非常现实：**大语言模型最擅长整理清晰的结构化事实，而确定性编译器最擅长保障布局质感、交互连贯、状态安全与零成本刷新。** 把呈现 grammar 收口进 `internal/living/` 一次打磨扎实，此后无论新建多少个项目仪表盘，都能直接继承全套能力：

- **8 类可自由组合的声明式组件：**
  1. `kpi_strip`：核心 KPI 指标墙，原生内置带时区支持的倒计时读秒（`hq-countdown`）与目标就绪百分比条；
  2. `interactive_map`：纯手写规范化 SVG 区域块、实线/虚线路径与可点击编号图钉，底部自带图钉按钮栏、详情卡与 `← Prev` / `Next →` 步进导览；
  3. `checklist_ledger`：区分 **`Open`**、**`Confirmed`** 与 **`Skipped`** *(持久化墓碑标签：`won't re-suggest`，不再重复推荐)* 的三态核查清单；在离线浏览器中点击复选框会更新客户端状态并弹出高对比高亮条 **`✓ Local checklist updated · 📋 Copy Sync Cmd`**，一键复制 **`hq goals check-off <goalSlug> <itemID>`** 回填后台账本 *（注：当网页被置于后文所述的无同源 `null`-origin 沙箱 `<iframe>` 中时，浏览器 `localStorage` 会抛出 `SecurityError`，此时前端经由 `try/catch` 自动降级为内存级即时切换态，界面流畅不受影响）*；
  4. `comparison_table`：点击表头即可原地升降序排序（`↑`/`↓`）的高密度多维对照表；
  5. `metric_bars`：带警告与危险阈值竖向刻度标尺（`warnMarkerPct` / `critMarkerPct`）的多维进度条；
  6. `timeline_accordion`：适合多阶段行程与上线运维 Runbook 的时间线折叠手风琴（附带一键全部展开/收起）；
  7. `callout_notes`：支持深链跳转与一键复制终端指令的执行提醒卡；
  8. `story_cards`：高信号重点摘录卡（支持附带经安全验证的 Base64 内嵌图像 `ImageDataURI`），并统一受顶部 **`perspectives`（视角）** 和 **`groups`（分组）** 胶囊的联动筛选。
- **5 套预设视觉主题 + 客户端深浅模式：** 开箱支持 `modern`、`editorial`、`heritage`（本文截图所采用的典藏衬线风）、`ocean`、`forest` 五套配色，右上角随手附带明暗色彩 `◐` 一键切换。
- **三大零模型 Token 维护入口：**
  - `hq space refresh <slug>`：由 Go 引擎重算 `space.json` 里声明的数据源 `dataSources`（内置支持 **`workspaces`、`goals`、`delegates`、`obs`** 以及白名单允许的 `trusted_argv` 只读命令），在本地原地重编出最新 HTML，消耗 **`0` 模型 Token**；
  - `hq space sync-goal <slug>`：从关联的 `local/memory/goals.json` 拉取最新 `hq goals checklist`（由 `hq goals checklist <add|confirm|skip|list>` 管理的三态条目），同步更新 `kpi_strip` 与清单面板，同样消耗 **`0` 模型 Token**；
  - `hq space export-artifact <slug>`：把自包含单网页导出归档至会话目录，立即同步至手机端 Remote Control。
- **一个诚实的双语细节说明：** 凡是在 `space.json` 中通过 `LocalizedText`（`{ "en": "...", "zh": "..." }`）编排的内容文本（标题、视角标签、图钉描述、表格单元格与指标名），都能通过 **`English` / `中文`** 按钮前端瞬间切换；而内置在编译器模板骨架里的控件文字（如 `All Views`、`Filter this space…`、`READINESS`）以及来自单语 `goals.json` 的清单标题，目前在 `render.go` 中仍保持英文原文。

---

## 三、纵深防御：如何隔离 AI 编出来的微应用，不让它窃取本地 Console 凭证？

让助手生成富交互 HTML 固然方便，但**安全边界必须算到最坏情况**——尤其当旁边的同一个 `hq webui` 控制面板同时管着 **GitHub PR 合并、Gmail 邮件草稿、Google Chat 以及全部 SHA-256 批准路由** 时，必须把每一份 Living Space 视为**不可信网页代码**。哪怕有一份混进 `inbox/` 的恶意文档诱导助手在生成 JSON 过程中注入异常 payload，它也绝对不能窃取主控台 Cookie 或偷偷代点 `Approve`。

为此，`agy-hq` 为 Living Spaces 立起了三道互不依赖的安全隔离边界：

![三层纵深防御架构图：顶部流水线展示 space.json 经 Go 确定性编译器生成无外链 index.html；下半部分重点标注三道防御壁垒——Layer 1 Go 编译期转义与几何/URL 白名单拦截、Layer 2 本地 :4242 宿主页面使用刻意省去 allow-same-origin 的 iframe 沙箱将微应用强制隔离进匿名 null 源（/living-spaces/<slug>/raw）、Layer 3 下发严格的出站全封锁 CSP 头截断全部 fetch/XHR/表单外发。](/diagrams/living-spaces-compiler-security-zh.svg)

*交互自由度与控制面安全之间的三道硬隔离边界：哪怕极少数字符侥幸突破前两层，浏览器仍会从内核层封死母页权限与一切网络出口。*

1. **Layer 1 · Go 编译期字符转义与几何/URL 白名单（`internal/living`）：**  
   编译器由纯 Go **`strings.Builder`** 拼接并在全部文本输出前强制过 **`html.EscapeString`** 与安全 JS 字符串转义；在地图与链接逻辑中，`reSafeTone` 将色板词条严格限制在 `[a-z0-9_-]+`，`safeViewBox` 校验严格四组有限浮点尺寸，`safeSVGPoints` 剔除一切非合法数字坐标，`safeHref` 仅放行 `http://`、`https://` 以及经过清洗的 **`conversation://`** 会话深链 *（直接拒绝 `javascript:` 与 `data:` 跳转型 XSS）*，而 `reDataImageURI` 仅限受检的 Base64 图像格式用于 `StoryCard` 预览图。
2. **Layer 2 · `:4242` 本地预览被强制锁入匿名无同源沙箱（`<iframe sandbox="allow-scripts">`）：**  
   当你在 Console `Work` 页点击 `Open Sandboxed Space ↗`（`internal/webui/living_spaces_http.go`），服务器下发的宿主容器页面是：
   ```html
   <iframe sandbox="allow-scripts" src="/living-spaces/q4-edge-cutover/raw"></iframe>
   ```
   最关键的安全细节在于**刻意不加 `allow-same-origin`**！缺了这个属性，浏览器的沙箱规则会把整页代码强行关进一个匿名的 **`null` 源（opaque origin）**：即便内部执行了攻击者诱导生成的恶意脚本，同源策略也会在底层将其与外层 `HQ Console` 的认证密钥、`x-sidecar-token`、CSRF 凭证及全部写接口彻底切断。
3. **Layer 3 · HTTP 响应头下发零出站网络策略（`Content-Security-Policy`）：**  
   全部 `/living-spaces/<slug>/raw` 路由都会强制注入如下 CSP 防护头：
   ```text
   default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'
   ```
   浏览器会在内核层直接拦截一切 `fetch()`、`XMLHttpRequest`、WebSocket、外部脚本加载与表单外发。即便页面上承载着高敏感规划明细，也绝不可能产生任何公网数据外泄信道。

---

## 适用边界与三部曲全集回顾

在推广 `hq space create` 之前，我们也实打实保留了两条克制的工程边界：
- **短平快事务请坚持用 Markdown / 纯聊天：** 随手代码片段、临时草稿和单轮事实速查根本用不着编写 JSON schema；只有当你面对**跨多天推进、要反复打开核对进度或做高维筛选对比的长期任务**时，Living Spaces 零 Token 编译的复用收益才会真正体现。
- **静态重编与内联 CSP 的权衡：** 每次底层数据源变化需要靠 CLI 重新触发一次 `refresh` 或 `sync-goal`（`0` Token），同时单文件便携打包保留了 `script-src 'unsafe-inline'`——也正是因为这一点，才务必借助外层的去同源 `null` 沙箱与 `default-src 'none'` 出站网络全锁守住安全防线。

想直接在本地零侵入沙箱体验完整 Demo？两条命令即可全套拉起：

```sh
./bin/hq init --demo && ./bin/hq webui
```

- **第一篇 —— 双端载体底座：** [《桌面 Sidecar 插件、移动端 HTML 工件与 `{{HQ_SYNC}}`：Antigravity 双端 UI 架构拆解》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)
- **第二篇 —— 监控面板全景：** [《HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准》](/zh/blog/agy-hq-monitoring-dashboard-console/)
- **项目源码仓库：** **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**
