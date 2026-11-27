---
title: "HQ Console Live 全解：个人多智能体系统的五大监控视图与 639 次会话遥测校准"
seoTitle: "HQ Console Live：个人 Agent 系统 5 视图监控仪表盘"
description: "先带看 agy-hq 控制台究竟在监控什么（Needs Me / Work / Memory / Tokens / Ops 五大板块实图拆解），再深挖零构建 5 秒轮询架构与 639 次会话遥测纠偏。"
ogImage: "/images/agy-hq-monitoring-dashboard-console-zh.png"
ogImageAlt: "HQ Console Live 全解：五大系统监控视图（Needs Me / Work / Memory / Tokens / Ops）与纯 Go 639 次会话遥测校准实战。"
pubDate: 2026-11-27T11:00:00Z
tags: ["ai", "agent", "observability", "monitoring", "telemetry", "golang", "architecture", "engineering"]
draft: false
---

一旦个人 Agent 运行时跨出“单线程聊胜于无”的阶段，开始异步派发子智能体、挂载隔离 Git worktree（工作树）、把高风险外发操作挡在 SHA-256 审批门外，并让夜间后台守护进程定时做记忆蒸馏——**整套系统的可观测性（Observability）很快就会成为最大瓶颈。**

没有一块统一的监控仪表盘，连回答最基本的运行状态都要翻半天终端里的 JSON 账本：
- *此时此刻，有哪些命令、邮件或 PR 合并被安全门卡住、正等着我点同意？*
- *哪些隔离目录里还有子智能体正在改代码、谁此刻处于 `dirty` 未提交状态？*
- *常驻主控会话距离 `MEMORY.md` 上限或前缀缓存失效警戒线还有多远？*
- *昨天 Token 消耗为什么突然飙升，后台定时守护进程和老对话定时任务有没有掉线或过期？*

在零依赖纯 Go 个人助理引擎 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)** 中 *（双端投放与离线静态文件 `hq_console_live.html` 保留 `_live` 命名的历史原因及通道细节，见[《第一篇：Sidecar 插件与 HTML 工件》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)）*，**`HQ Console Live`**（`./bin/hq webui`）就是为了把整个系统运转中的所有核心部件集中呈现在眼前的**全局监控仪表盘**。

下面我们按最清晰的顺序拆解：**先逐页导览这块监控仪表盘本身——用 `--demo` 实机截图讲透五大视图各自在监控系统的哪些关键状态；然后再深入剖析背后是如何用零构建 Go 架构与 `639` 次历史会话（`2.93B` 总 Token）审计校准搭出来的。**

---

## 上篇：五大监控视图全景导览（仪表盘到底在监控什么？）

为了不把运维日志糊成一锅无重点的信息瀑布，`HQ Console Live` 在顶部共用一套 4 卡系统总览带（`Action Required` 待人工处理、`Active Work` 活跃任务工作树、`Today Uncached · Cache Hit` 当日未缓存消耗与命中率、`Today Est. Cost · Cache Saved` 预估费用与缓存节省费用）之下，把监控面明确切成五个正交平面：

1. **`Needs Me`** —— 人机协同审批、异常升级与阻塞目标 *(什么卡在等你)*；
2. **`Work`** —— 活跃线程、Git worktree 写入锁、领域巡检卡与沙箱空间 *(当前正运行什么)*；
3. **`Memory`** —— 根索引限额、事实生命周期、主题实体树与隐私边界 *(什么常驻记忆)*；
4. **`Tokens`** —— 上下文水压、冷唤醒线、模型分布与去重消耗树 *(算力花在哪儿)*；
5. **`Ops`** —— 自动派发日配额、核心守护进程、过期聊天 Cron 与回合流水 *(后台是否健康)*。

### 1. `Needs Me` — 人机协同审批闸口与待裁决队列

打开仪表盘的第一默认页签，只聚焦一个核心问题：***现在究竟有哪些事必须人类本人拍板才能继续？***

![HQ Console Needs Me 页签实拍图（基于独立隔离的 --demo 环境）：展示顶部 KPI 四连卡、带 SHA-256 哈希核验和 Approve/Reject 按钮的 ACME Q3 审批卡片、高优推荐决策卡、Q4 Edge Proxy Cutover 多日目标追踪卡，以及排期中的 Ideas 待办池。](/images/screenshots/console-needs-me.png)

*Tab 1（`Needs Me`）：人类注意力唯一入口——严格分离密码学高危审批、紧急分岔抉择、回复 SLA 追踪与低干扰建议。*

在这里，所有需要人为介入的系统事件被清晰分进四组卡片：
- **Pending Approvals（SHA-256 外发审批队列）：** 所有高影响 CLI 或连接器写入操作经 `hq propose` 暂存后，都在此处展示完整语义摘要、精确 shell 命令与校验哈希前缀（如 `sha256:e951958440e4`），确保你在点下 `Approve` 时与底层最终执行的字节完全一致，杜绝中途篡改风险。
- **Urgent Decisions（高优升级裁决卡）：** 后台自动化遇到严重分岔时推送的中断卡片，直接把系统最推荐分支高亮为首选项（例如派发 50% 灰度排查子智能体 vs. 保持现状）。
- **Active Goals & Waiting-On SLA：** 跟踪跨天工程或生活目标，并对外部联系人超时未回复的阻塞节点（逾期的人或 PR）高亮追踪。
- **Ideas Backlog：** 接收低紧急度的顺手优化建议（支持 `Promote`、`Snooze` 或 `Dismiss`），避免细碎杂念打断正在进行的深度编码。

### 2. `Work` — 实时任务线程、工作树锁与活跃空间

拍完审批，第二个页签 `Work` 展示此刻正在并发推进的全部执行实体与隔离环境：

![HQ Console Work 页签截图：显示 Live Task Board 上并行运行的主任务会话与受管顶层子智能体、带 dirty/clean 状态标和写入锁标识的 Active Workspaces Git 工作树、显示 2/3 milestones 的 Active Console Spaces 卡片以及 Sandboxed Living Space 启动卡。](/images/screenshots/console-work.png)

*Tab 2（`Work`）：全局视角看清活跃对话线程、Git worktree 排他写锁、领域巡检卡片（`2/3 milestones`）与沙箱微应用入口。*

- **Live Task Board：** 汇总受管多轮 Task 会话以及挂载在协调器下的顶层可跟踪子智能体（过滤掉噪点型的嵌套临时辅助调用），一眼看清各自的模型、会话链接、未缓存用量、缓存命中率及**最近一轮进展摘要**，并支持原地点击 `Complete` 或 `Archive`。
- **Active Workspaces（`core/git-worktree` 工作树账本）：** 以只读防误操作的方式实时巡检每棵 Git worktree：哪棵分支还是 `clean`、哪棵已经处于 `dirty` 未提交状态、当前由哪个 Task 持有排他写入锁（`🔒`），并直接透出关联 PR 与最新刷新时间，彻底告别智能体互踩目录。
- **Active Console Spaces & Living Spaces：** 将定时巡检领域动态的高亮卡（如每周工作日自动汇集 `dirty` 分支与目标 `2/3 milestones` 进度的 `Active Engineering Pulse`），和通过 `Open Sandboxed Space ↗` 打开的独立交互式 **Living Spaces**（详见[《第三篇：Living Spaces》](/zh/blog/living-spaces-zero-token-micro-apps/)）清晰关联呈现。

### 3. `Memory` — 记忆膨胀上限监控与隐私红线护栏

长期运行 Agent 最隐蔽的两类退化，要么是常驻根索引 `MEMORY.md` 越写越肿，把正常推理窗口挤垮；要么是个人高度敏感字段顺着普通日志流进浏览器的 HTML DOM。`Memory` 视图正是为此设立的**容量与红线双保险面板**：

![HQ Console Memory 页签完整截图：显示 MEMORY.md 的 6/40 行与 321/2200 B 预算卡、15% HEALTHY 双上限总占用率进度条、右上角 Compact Facts 按钮、1 private profile fields (CLI-only) 计数、带 Prune 按钮的 VERIFIED FACTS 卡片列表，以及下方可折叠展开的 Topic Wiki、Contact & Channel Dossiers 与虚线边框的 Private Household Profile Boundary 底部护栏（含 Copy CLI 按钮）。](/images/screenshots/console-memory.png)

*Tab 3（`Memory`）：`40` 行 / `2,200` 字节综合占用率计量条、事实有效期与 `Prune` 剪枝、以及底部明确划界的 `private/` 零落盘红线。*

- **热加载上限计量仪表（`40` 行 / `2,200` 字节）：** 紧盯每轮会话启动必载的根索引 `MEMORY.md`（图例显示 `6 / 40 lines`、`321 / 2200 B (~80 tok)`），用**一行与字节双重上限综合占用率进度条**（`15% · HEALTHY`）持续监控容量健康度。
- **Private Profile DOM 红线隔离护栏：** 顶部卡片直接提示 `1 private profile fields (CLI-only)`，底部虚线边框的 **`Private Household Profile Boundary`** 卡片则再次确认所有高度敏感的 `private/` 字段**绝不序列化进 Console JSON 或网页 DOM**——真要在终端提取时，只提供一颗复制 `hq memory profile get` 指令的 **`📋 Copy CLI`** 按钮。
- **Scoped Facts、Theme Wiki、实体档案与压缩：`VERIFIED FACTS`** 按 `[pinned]` 与截止时间戳清晰排布每条记忆，每张卡附带 **`Prune`** 删枝按钮，右上角配备 **`🧹 Compact Facts`** 触发历史事实清理；往下紧接可自由搜索及折叠展开的 **`Topic Wiki & Active Playbooks`** 与 **`Contact & Channel Dossiers`** 联系人树。

### 4. `Tokens` — 512k 上下文水压、精准树状归因与冷唤醒告警

Agent 的账单和响应迟滞几乎全藏在三个角落：越滚越大的上下文窗口、静默扩散的子智能体扇出（fan-out），以及闲置超时被驱逐的前缀缓存。`Tokens` 视图负责把枯燥的 JSONL 日志变成资源雷达：

![HQ Console Tokens 页签上半部分实拍图：展示今日 uncached 消耗（94k / 50.00M）、88.8% 前缀缓存命中率、148k/512k 的协调器上下文压力条及 120k warn / 180k crit 冷唤醒阈值线、分模型族横向堆叠比例（Claude、Gemini Pro、Gemini Flash）与父子进程完全去重的协调器消耗树。](/images/screenshots/console-tokens.png)

![HQ Console Tokens 页签下半部分图表实拍图：包含纯手写零库 SVG 绘制的 7 天每日用量柱状图、24 小时每小时用量柱状图，以及当前激活的 A1 FrontDeskContextBloat 阈值告警卡。](/images/screenshots/console-tokens-charts.png)

*Tab 4（`Tokens`）：`512k` 校准标尺叠加 `120k/180k` 冷唤醒红黄线、去重树归因、纯 SVG 时序图表与 A1–A5 异常预警。*

- **上下文压力计与冷唤醒双线（`120k warn` / `180k crit` / `~512k`）：** 当协调器窗口走到 `148k / 512k` 时立刻跨越黄色的 `120k warn` 警戒线。这背后的机理很直接：上游模型服务的前缀缓存通常在约 **5 分钟闲置** 后失效，一旦在 `148k+` 窗口停顿超过 5 分钟再发一句短追问，原本走缓存的上下文就会触发高价全量冷重算（Cold Wakeup），面板借此提醒早执行 `/compact` 或重置轮班（`hq release-desk`）。
- **分模型族占比条与精准详表：** 分列各模型实际调用轮次、未缓存输入/输出、缓存读取与命中比，以及等量 API 估算费用与缓存节省金额。
- **Disjoint Coordinator & Task Trees（不相交父子消费树）：** 严格拆开协调器自身 `Self` 与下属 `Subagents` 开销，杜绝同一笔费用在汇总表里算两遍。
- **纯 SVG 7 天/24 小时趋势与 A1–A5 异常侦测：** 无需任何前端图表库即绘制清晰的近 7 日及 24 小时柱状趋势，与底部的 **`A1 · FrontDeskContextBloat`** 等自检规则实时联动。

### 5. `Ops` — 每日预算熔断器、守护进程台与执行流水账

最后一个视图 `Ops`，专治后台长期运行的静默漂移焦虑：

![HQ Console Ops 页签实拍图：展示 1/15 今日后台自动派生预算条与 BUDGET OK 绿标及 HEARTBEAT_OK 心跳状态、Scheduled Automations 卡片列出 gmail-inbox-watch / morning-brief / sleep-consolidate 三大守护进程以及一个带黄色 stale 过期警告的 ad-hoc-cron 卡片（含 Remove 按钮），以及按时间倒序排列的 Today's Turn Journal。](/images/screenshots/console-ops.png)

*Tab 5（`Ops`）：每日后台自动派生预算（`1 / 15`）、Core OS 守护进程手动启停、过期孤儿 `ad-hoc-cron`（`stale`）清洗与实时 Turn 日志。*

- **自动派发日预算闸门（Quota Circuit Breaker）：** 监控 `Background Auto Spawns Today`（例如 `1 / 15` 含心跳状态 `HEARTBEAT_OK`），预算正常亮绿标，失控触发限流即亮熔断牌。
- **Scheduled Automations（守护进程 + 过期聊天 Cron 巡检）：** 既列出常驻的核心 OS 守护进程（`gmail-inbox-watch`、`morning-brief`、`sleep-consolidate` 并支持一键 `Pause` / `Run Now`，还能实时曝光诸如 Gmail 凭证过期之类的异常提示），也会把重开或遗忘后早已严重误期的临时对话定时任务 **`ad-hoc-cron`** 直接标成醒目的 **`stale`** 与过期天数（`overdue 4d`），点一下 **`Remove`** 即可清理。
- **Turn Journal & System Health：** 紧接着流水展示当天的每一轮执行摘要与关联会话 ID，页面最底部紧跟 `hq doctor` 探针清单检测本地环境就绪度。

---

## 下篇：这块监控仪表盘是怎么构建与校准的？

支撑上面一整套五大监控面板在桌面与离线手机端一致顺滑运行，并没有使用任何重型前端打包框架——**整份 Go 源码仓库 `go.mod` 维持 `0` 外部依赖。**

![双栏底层架构图：左侧展示零构建 Go 控制台引擎（internal/webui 的 loadState 状态收集、local/private/ 红线隔离、5 秒一次的 /api/state 全量 JSON 轮询、保持展开状态的 <details> 锁与外置搜索框、Sidecar+CSRF 双重安全校验）；右侧展示基于 639 次历史会话（2.93B 总 Token）校准修复的四大遥测 Bug（54.0% 多模型混用覆盖、28.9% 角色层级定价漂移、子智能体树重复计费与 512k/120k/180k 上下文重标）。](/diagrams/console-system-architecture-zh.svg)

*架构内幕：零打包的 Go 有状态 DOM 刷新机制，配合对着 2.93B 总 Token 历史日志抠出的四大遥测校准。*

### 1. 零构建（Zero-Build）单模板 + 不破坏阅读态的 5 秒轮询

所有界面全部收拢在一份随 Go 二进制打包的约 `110 KB` `console.html` 模板内：

- **SSR 秒开 + 5 秒后台 `/api/state` 静默换血：** 首次打开 `:4242` 直接吐出完整服务器端渲染 DOM，零白屏转圈；随后前端每 `5` 秒静默请求一次 `/api/state` 全量 JSON 刷新卡片。
- **折叠树保留与稳定的输入体验：** 写轮询页面最讨厌被吐槽的问题，就是读者正点开一段详情查看数据，结果 5 秒计时器一到页面整块重绘、“啪”一下把展开的面板收了回去。我们在替换列表容器前预先记住已展开的 `<details>` ID 列表（`openSet`、`openTopics`、`openEnts`）并重绘后原地恢复；搜索输入框与操作栏刻意放在被替换的列表外围，打字筛选永远不会丢焦点。
- **严格隐私与写保护：** `internal/webui` 只把 `private/` 键数量统计带去渲染层，明文永远留在磁盘终端作用域；一切 `Approve`、`Pause`、`Prune` 等写动作必须同时通过同源/Sidecar 密钥验证和逐页 CSRF 令牌验证。

### 2. 对着 `639` 次真实会话（`2.93B` 总 Token）揪出并修复的四大遥测失真

监控面板最危险的事，不是界面朴素，而是**上面的数字在一本正经地算假账**。第一版 `Tokens` 界面刚上线时数据看起来非常体面——直到我们写了一段脚本，对着历史上攒下的 **`639` 次真实会话、`2.93B`（29.3 亿）总 Token**（汇总池化缓存命中率 **`90.845%`**）逐条 step 做对账，结果当场揪出四颗实打实的统计暗雷：

1. **54.0% 多模型混用归因覆写 Bug：**  
   原始 `transcript.jsonl` 步骤里没有直接挂模型名，早期采集器按文件名 `os.ReadDir` 字典序扫逐轮 `journal/*.json`（会把 `-10.json` 排到 `-2.json` 前面），最后一把覆盖写入同一个 `ConversationMetrics.Model`。于是哪怕会话前期走轻量模型路由、只在当中某两轮切换高阶模型深挖再切回，整场费用也会全被一轮覆盖——仅在混用多模型的 `13` 次会话里，就有 **`153.4M / 284.32M` 未缓存用量（`54.0%`）**张冠李戴。  
   *修复办法：* 放弃会话尾部覆写，严格回溯到**逐条 transcript `step`**，按当轮实际执行模型独立入账。

2. **28.9% 角色层级定价漂移：**  
   工作流路由元数据上常挂着任务权重标签（`quick` / `standard` / `deep`）。早年的 `NormalizeTier(tier, model)` 竟然在看具体执行模型前先信了任务标签——只要一个 `deep` 任务里派生了几步轻量化执行，也会被按 `5.0x` 的高阶权重计价，硬生生把总预算权重拉偏 **`28.9%`**（跨越 `34` 场模型-层级错配会话，净口径失真 `23.0%`）。  
   *修复办法：* 费率与倍率严格通过 `ModelRatesPerMillion` 与 `ComputeQuotaCostAndSavings` 查实际执行的物理模型 ID 计算，彻底与任务偏好标签脱钩。

3. **父子消费树重复计账：**  
   排名前列的昂贵任务列表曾经同时统计“独立展示的子智能体行”和“已经把子智能体费用包含在内的父协调器汇总行”，结果一个带队审查任务加手下几个 Worker 能把 Top 榜刷成好几条重复假高耗。  
   *修复办法：* 将归因树严格拆进**互不重叠（disjoint）的 `Self` 与 `Subagents` 两栏**（`TopRootTrees`），一分一厘绝不重算。

4. **拍脑袋的 `256k` 压缩条 vs. 实测 `~512k` 与冷唤醒陷阱：**  
   最初进度条分母我们写死了 `256k`。可把真实会话里触发上下文截断的水位点一个个画出来后发现，系统自动压缩点实际贴在 **`~512k`** 左右；但让延迟和账单最伤筋动骨的临界点其实早在 **`120k–180k`**——在这个区间只要停顿超过 5 分钟让暖缓存过期，下一轮短追问就会引发十几万 Token 的全量冷唤醒重算。  
   *修复办法：* 把上线满额标定回 **`512k`**，同时把 **`120k warn`** 与 **`180k crit`** 直接作为告警刻度钉在进度条上。

---

## 取舍与本地快速体验

控制台选择每 `5` 秒全量拉取一次 `/api/state` JSON，而不是维护复杂的 WebSocket 推送长连接——这样换来的是电脑休眠唤醒零断连重建烦恼、前后端单接口零分叉，并且同一套 `/api/state` 即可完整覆盖端到端自动化验证；后续随着 Vault 日志量继续翻倍，只需把 7 天冷历史趋势拆到独立端点即可进一步减负。

只需两条命令，你就可以在完全隔离的沙箱里跑起整个五大视图控制台，亲手点开上面每一项指标与图表：

```sh
./bin/hq init --demo && ./bin/hq webui
```

- **第一篇 —— 双端 UI 投放底层：** [《桌面 Sidecar 插件、移动端 HTML 工件与 `{{HQ_SYNC}}`：Antigravity 双端 UI 架构拆解》](/zh/blog/antigravity-ui-sidecar-and-artifacts/)
- **第三篇 —— 零 Token 编译交互式微应用：** [《Living Spaces：用一份 JSON 在 0 模型 Token 下确定性编译交互式微应用》](/zh/blog/living-spaces-zero-token-micro-apps/)
- **开源项目首页：** [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)
