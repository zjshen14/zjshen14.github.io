---
title: "HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准"
seoTitle: "HQ Console Live：个人 Agent 系统 5 视图监控仪表盘"
description: "先带看 agy-hq 控制台究竟在监控什么（Needs Me / Work / Memory / Tokens / Ops 五大板块实图拆解），再深挖不打断阅读的 5 秒轮询与 639 次会话遥测纠偏。"
ogImage: "/images/agy-hq-monitoring-dashboard-console-zh.png"
ogImageAlt: "HQ Console Live 全解：五大系统监控视图（Needs Me / Work / Memory / Tokens / Ops）与 639 次会话遥测校准实战。"
pubDate: 2026-11-27T11:00:00Z
tags: ["ai", "agent", "observability", "monitoring", "telemetry", "golang", "architecture", "engineering"]
draft: false
---

一旦个人 Agent 不再只是一个聊天窗口，开始异步派发子智能体、挂载隔离的 Git worktree（工作树）、把高风险外发拦在 SHA-256 审批门外，并让后台定时任务默默运行——**对整个系统的可观测性（Observability）立刻就成了瓶颈。**

没有一块统一的监控仪表盘，连回答最基本的日常状态都要在终端里翻半天 JSON 文件：
- *此时此刻，有哪些命令、邮件或 PR 合并被安全门卡住、正等着我批准？*
- *哪些隔离目录里还有子智能体正在改代码、谁此刻还处于 `dirty` 未提交状态？*
- *常驻主控会话距离 `MEMORY.md` 上限或提示词缓存失效还有多远？*
- *昨天的花费为什么突然飙升，后台定时任务有没有悄悄过期掉线？*

在零依赖纯 Go 引擎 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 里，**`HQ Console Live`**（`./bin/hq webui`）就是为了回答这几个问题而生的**全局监控中心**，把运行中的每个关键组件一次性铺到眼前。*（[《第一篇》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)专门讲了这张面板如何同时投放到桌面与手机端。）*

先用 `--demo` 实机截图逐页看五个视图各管什么，再讲背后如何做到 5 秒无感刷新，以及对着 **`639` 次真实会话（`2.93B` 总 Token）**揪出的四个统计 Bug。

---

## 导览：五个页签，回答五个问题

为了不把运维日志糊成一锅无重点的信息瀑布，控制台顶部共用一条 4 卡系统总览带（待处理事项、活跃工作、当日未缓存 Token 与缓存命中率、预估费用与节省额度），下面按职责切分成五个页签，**一页只回答一个问题**：

| 页签 | 它专门回答的问题 |
|---|---|
| **`Needs Me`** | 现在有什么事必须等**我**拍板？ |
| **`Work`** | 此刻有哪些任务在跑、各自占了哪块目录？ |
| **`Memory`** | Agent 记住了什么，根索引快装满了吗？ |
| **`Tokens`** | 这轮到底花了多少成本，浪费出在哪里？ |
| **`Ops`** | 后台自动化任务与守护进程还健康吗？ |

### 1. `Needs Me` — 人机审批闸口与待裁决队列

打开控制台的默认首页，先把人类最紧迫的注意力入口摆出来：

![HQ Console Needs Me 页签实拍图（基于独立隔离的 --demo 环境）：展示顶部 KPI 四连卡、带 SHA-256 哈希核验和 Approve/Reject 按钮的 ACME Q3 审批卡片、高优推荐决策卡、Q4 Edge Proxy Cutover 多日目标追踪卡，以及排期中的 Ideas 待办池。](/images/screenshots/console-needs-me.png)

*Tab 1（`Needs Me`）：人类注意力入口——隔离密码学审批、紧急决策、长期目标追踪与低干扰建议。*

- **Pending Approvals：** 每次高风险 CLI 操作经 `hq propose` 暂存后，都在这列出可读摘要、精确 shell 命令和 **`sha256` 校验摘要**。核验哈希保证**你点的同意与最终落盘执行的命令一字节不差**，不会出现点击到执行之间的偷偷掉包。
- **Urgent Decisions：** 后台任务遇到阻塞升级时弹出裁决卡片，推荐分支直接高亮在前（例如派发 50% 灰度排查 vs. 先按兵不动）。
- **Active Goals & Overdue Replies：** 追踪跨天项目目标（如 `q4-edge-cutover`），并自动揪出长期未收到回复的卡点（超时的人或 PR）。
- **Ideas Backlog：** 接住低紧急度的优化灵感（`Promote`、`Snooze`、`Dismiss`），不让碎念打断正常写代码。

### 2. `Work` — 活跃线程、Git 工作树与两类“Space”

审批清空后，切到 `Work` 查看所有并行跑着的任务与代码仓库状态：

![HQ Console Work 页签截图：显示 Live Task Board 上并行运行的主任务会话与受管顶层子智能体、带 dirty/clean 状态标和写入锁标识的 Active Workspaces Git 工作树、显示 2/3 milestones 的 Active Console Spaces 卡片以及 Sandboxed Living Space 启动卡。](/images/screenshots/console-work.png)

*Tab 2（`Work`）：全局视角看清活跃对话、Git worktree 排他写锁、领域巡检卡（`2/3 milestones`）与沙箱入口。*

- **Live Task Board：** 汇总受管多轮对话与核心派发子智能体（过滤掉噪点型的辅助小调用），直观列出模型、会话跳转、未缓存用量、缓存命中率与最近一轮摘要，并支持原地 `Complete` / `Archive`。
- **Active Workspaces（`core/git-worktree`）：** 以只读安全的方式显示每棵 Git worktree 的分支状态（`clean` / `dirty`）、写入锁持有人（`🔒`）及关联 PR，杜绝两个 Agent 撞进同一个目录改乱代码。
- **两种 “Spaces” 的区别：** **Console Spaces** 是按时间窗口出现的小状态摘要卡（例如工作日 `10:00–18:00` 现身的 `Active Engineering Pulse`，帮你盯着脏分支和 `2/3 milestones` 进度）；而 **Living Spaces** 则是点击 `Open Sandboxed Space ↗` 在独立沙箱里打开的完整可交互微应用（详见[《第三篇》](/zh/blog/living-spaces-zero-token-micro-apps/)）。

### 3. `Memory` — 索引限额与 `private/` 不进网页的隔离红线

长期记忆常见两种坏法：常驻根索引 `MEMORY.md` 越写越胖把窗口挤爆，或是私人档案误泄入网页前端：

![HQ Console Memory 页签完整截图：显示 MEMORY.md 的 6/40 行与 321/2200 B 预算卡、15% HEALTHY 双上限总占用率进度条、右上角 Compact Facts 按钮、1 private profile fields (CLI-only) 计数、带 Prune 按钮的 VERIFIED FACTS 卡片列表，以及下方可折叠展开的 Topic Wiki、Contact & Channel Dossiers 与虚线边框的 Private Household Profile Boundary 底部护栏（含 Copy CLI 按钮）。](/images/screenshots/console-memory.png)

*Tab 3（`Memory`）：盯紧 `40` 行 / `2,200` 字节综合占用条、剪枝过期事实，并守住 `private/` 数据不进浏览器 DOM 的红线。*

- **根索引预算条（`40` 行 / `2,200` 字节）：** 用一条综合占用率进度条监控每次开局必载的 `MEMORY.md`（图例显示 `6 / 40 lines`、`321 / 2200 B`，状态 `15% · HEALTHY`），膨胀前提前报警。
- **隐私数据留在浏览器之外：** 页面只告诉你磁盘上共有**几条**高敏档案字段（如 `1 private profile fields (CLI-only)`），**明细本身永远不进 Console 的 JSON 和 HTML**。真要查内容时，点底部虚线卡里的 **`📋 Copy CLI`** 复制 `hq memory profile get` 回终端读即可。
- **事实卡片、`Topic Wiki` 与实体档案：** 区分 `[PINNED]` 常驻规则与带过期时间的短期限制（每条支持 **`Prune`** 删枝，右上角提供 **`🧹 Compact Facts`** 梳理库），往下则是可搜索展开的 **Topic Wiki & Active Playbooks** 与 **Contact & Channel Dossiers**。

### 4. `Tokens` — 上下文水压、精准归因与冷唤醒陷阱

卡顿与高额账单往往藏在逐渐膨胀的对话窗口、静默扩散的子智能体和失效的前缀缓存里：

![HQ Console Tokens 页签上半部分实拍图：展示今日 uncached 消耗（94k / 50.00M）、88.8% 前缀缓存命中率、148k/512k 的协调器上下文压力条及 120k warn / 180k crit 冷唤醒阈值线、分模型族横向堆叠比例（Claude、Gemini Pro、Gemini Flash）与父子进程完全去重的协调器消耗树。](/images/screenshots/console-tokens.png)

![HQ Console Tokens 页签下半部分图表实拍图：包含纯手写零库 SVG 绘制的 7 天每日用量柱状图、24 小时每小时用量柱状图，以及当前激活的 A1 FrontDeskContextBloat 阈值告警卡。](/images/screenshots/console-tokens-charts.png)

*Tab 4（`Tokens`）：实测 `~512k` 标尺叠加 `120k/180k` 冷唤醒线、去重树归因、纯 SVG 时序图与内置健康告警。*

> **为什么压缩上限明明在 `~512k`，`120k` 就要开始报警？** 模型服务商的热前缀缓存通常在 **闲置约 5 分钟** 后失效。只要一个 `150k` 上下文的对话停下来等你去倒杯咖啡，回来再发一句短问题，就会被迫重算全部 `150k` 未缓存上下文——这就是 **冷唤醒（Cold Wakeup）**。这两条刻度标出的就是“喝杯咖啡就会很贵”的临界区。

- **按模型与树状归因：** 按实际模型拆解未缓存读写、命中比与预估费用，并把协调器自身回合（`Self`）与派生出的子智能体（`Subagents`）分开统计，**不重算任何一笔开销**。
- **趋势图与五项规则告警：** 原生手写 SVG 绘制 7 日/24 小时柱状趋势，下方配合 **`A1–A5` 五条规则预警**（比如图中的 `A1 · FrontDeskContextBloat`，提示及时运行 `/compact` 或执行 `hq release-desk` 换班）。

### 5. `Ops` — 日配额熔断器、守护进程与回合日志

最后一页专注看“后台有没有脱离安全护栏”：

![HQ Console Ops 页签实拍图：展示 1/15 今日后台自动派生预算条与 BUDGET OK 绿标及 HEARTBEAT_OK 心跳状态、Scheduled Automations 卡片列出 gmail-inbox-watch / morning-brief / sleep-consolidate 三大守护进程以及一个带黄色 stale 过期警告的 ad-hoc-cron 卡片（含 Remove 按钮），以及按时间倒序排列的 Today's Turn Journal。](/images/screenshots/console-ops.png)

*Tab 5（`Ops`）：每日后台派发配额（`1 / 15`）、Core OS 守护进程、`stale` 孤儿定时任务清洗与倒序 Turn 日志。*

- **日配额熔断器：** 监控当日后台自动派发次数（`1 / 15` 配 `HEARTBEAT_OK` 心跳），超限时熔断亮牌防止死循环烧光额度。
- **核心 OS 守护进程：** 管理 `gmail-inbox-watch`、`morning-brief` 与 `sleep-consolidate`，提供一键 `Pause` / `Run Now`，并在邮箱凭证过期等异常发生时直接原位告警。
- **对话定时任务与流水账：** 把旧对话遗忘清理、连续误期的临时 `ad-hoc-cron` 挂上醒目 **`stale`** 标签配 **`Remove`** 按钮；下方则按**时间倒序**展示 `Today's Turn Journal` 以及 `hq doctor` 环境体检项。

---

## 内幕：怎么搭、怎么校准

五个视图都基于[《第一篇》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)拆解的那份 `~110 KB` 纯 Go 单模板，桌面实时交互与手机静态快照共用同源逻辑。下面只聚焦两件专属于“整天开着盯盘的控制台”的工程实战。

![双栏底层架构图：左侧展示面向五块监控平面的 Go 状态聚合与保留折叠态的 5 秒无损刷新架构，并索引回第一篇的双端传输方案；右侧展示基于 639 次历史会话（2.93B 总 Token）校准修复的四大遥测 Bug（54.0% 多模型混用覆盖、28.9% 角色层级定价漂移、子智能体树重复计费与 512k/120k/180k 上下文重标）。](/diagrams/console-system-architecture-zh.svg)

*技术底座：不打断阅读态的 5 秒轮询设计，加上对着 639 次会话历史实查抠出的四大遥测校准。*

### 1. 每 5 秒刷新一次，怎么做到不毁掉读者现场？

- **为什么用 5 秒 JSON 轮询取代 WebSocket：** 每 `5` 秒拉一次完整 `/api/state`，换来的是合盖休眠、切网络唤醒后**零断连重建烦恼**；同一条 JSON 接口同时兼顾首屏 SSR、侧栏实时态与自动化集成测试。
- **刷新不收面板、打字不丢焦点：** 页面在替换动态卡片区之前会默默记住当前打开了哪些折叠详情块，渲染完当场替你重新撑开；搜索过滤框故意摆在局部刷新区外面，哪怕边打字边撞上第 5 秒刷新也完全不丢焦点，同时一切写操作加上逐页 CSRF 保护。

### 2. 对着 `639` 次真实会话（`2.93B` 总 Token）修出的四个遥测 Bug

监控看板最怕的不是素颜，而是**数据算错**。我们跑脚本拿历史上积累的 **`639` 次真实会话、`2.93B` 总 Token**（整体缓存命中率 **`90.845%`**）跟原始记录逐条核对后，当场揪出四颗统计暗雷：

1. **54.0% 多模型混用覆写 Bug：**  
   *症状：* 明明一场对话混用过多个模型，图表上却全算在其中一个模型头上。  
   *原因：* 早期按文件名字典序扫描日志（把 `-10.json` 排在 `-2.json` 前面），拿最后一个读到的模型名直接覆盖整场会话，仅在 `13` 次混合会话里就把 **`153.4M / 284.32M` 未缓存 Token（`54.0%`）**张冠李戴。  
   *修复：* 将每个转录步骤通过其所属 Turn 的 `journal` 记录（记录着精确步骤区间和实际运行模型）独立关联，按真实执行模型分步入账。

2. **28.9% 角色层级定价漂移：**  
   *症状：* 混合工作流看起来算力权重异常虚高。  
   *原因：* 早期 `NormalizeTier` 在算权重时先信了任务的意图标签（`quick` / `standard` / `deep`），而不是看底层真跑的模型——于是哪怕在一个 `[Deep]` 任务里派了一步轻量模型，也被按 `5.0x` 高倍权重计费，跨 `34` 场错配会话拉偏了 **`28.9%`** 总权重（净偏差 `23.0%`）。  
   *修复：* 费率与权重彻底脱钩意图标签，严按实际执行的物理模型计费。

3. **父子消费树重复计账：**  
   *症状：* 排行榜里一场带子任务的代码审查同时占着好几行“高消费榜单”。  
   *原因：* Top 列表曾经一边单列子智能体行，一边在父级协调器行里又把子智能体费用加进去再排一次。  
   *修复：* 严格将父节点自身（`Self`）与派发子任务（`Subagents`）彻底拆成互不重叠的独立层级统计。

4. **拍脑袋的 `256k` 压缩条 vs. 实测 `~512k`：**  
   *症状：* 进度条早早就顶到头，但真正最疼的卡顿反而悄悄提前发生。  
   *原因：* 真实日志里的自动压缩线贴近 **`~512k`** 而非 `256k`；可令人肉疼的冷唤醒退化早在 **`120k–180k`** 就会触发。  
   *修复：* 把进度条上限改为实测的 `~512k`，并把前文提到的 **`120k warn`** 与 **`180k crit`** 冷唤醒警示线直接标进轨道。

> **四颗 Bug 背后同一条铁律：** 算账时永远统计**实际跑了什么**，而不是**当初打算让它跑什么**。

---

## 本地快速体验

两行命令在隔离的演示环境里拉起全套监控面板——启动后先从 **`Needs Me`** 看起，再一路点进 `Work`、`Memory`、`Tokens` 和 `Ops`：

```sh
./bin/hq init --demo && ./bin/hq webui
```

### 延伸阅读
- **第一篇 —— 双端载体底座：** [《一套模板、两种界面：Antigravity 桌面 Sidecar、手机 Artifact 与 `{{HQ_SYNC}}`》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)
- **第三篇 —— 零 Token 编译微应用：** [《Living Spaces：用一份 JSON 在 0 模型 Token 下确定性编译交互式微应用》](/zh/blog/living-spaces-zero-token-micro-apps/)
- **项目源码仓库：** [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)
