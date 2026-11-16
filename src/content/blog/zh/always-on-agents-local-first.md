---
title: "读 Anthropic《构建全天候 Agent》笔记：在本地工作站用 agy-hq 落地这五个原语"
seoTitle: "本地优先的全天候 Agent：Anthropic 五大核心原语在 agy-hq 中的落地实践"
description: "对照阅读 Anthropic 最新发布的《Building always-on agents》与我日常自用的开源工作区 agy-hq：事件收件箱、双类定时器、防重复记忆、无人值守权限与节流发件箱这五大核心原语，如何从云端数据库架构平滑落地到零外部依赖的本地工作站。"
ogImage: "/images/always-on-agents-local-first-zh.png"
ogImageAlt: "读《构建全天候 Agent》：0 Token 预检与 flock 事件收件箱及双类定时器、reported 防重与 progress/ 进度接力、系统级沙箱与审批回流唤醒及 10/10 发件箱评测。"
pubDate: 2026-11-15
tags: ["ai", "agent", "architecture", "antigravity", "golang", "systems", "engineering", "productivity"]
draft: false
---

前两天，Anthropic 的 William Hu 发表了一篇非常扎实的工程总结——[*Building always-on agents*](https://claude.com/resources/articles/building-always-on-agents)（构建全天候 Agent）。这是近期我读过把“主动型 Agent 到底难在哪儿”拆解得最清爽的一篇文章。

全文最点睛的一句话就在开头：**所谓“全天候在线（Always-On）”的 Agent，其实根本不是一直在线。** “全天候”只是用户感受到的体验，绝不意味着后台有个大模型在 `while(true)` 死循环里烧 Token。恰恰相反，一个健康的常驻 Agent 超过 99% 的时间都处于**零算力的深度休眠**中——只有当事件到达时才短暂唤醒跑完一轮（Run），在持久会话（Session）里记下变化，然后立刻睡回去。

模型本身的推理循环其实非常普通。真正决定体验上限的，是包在模型外围的**五个系统原语（Primitives）**——它们管住了 Agent 什么时候该醒、跨轮之间留存什么，以及结果怎么送到你面前而不变成骚扰通知：

1. **事件收件箱（Event Inbox）**
2. **定时器（Timers：区分定期任务 `Schedule` 与自设跟进 `Follow-up`）**
3. **分层记忆（Memory：存指针、任务进度与“已汇报记录”）**
4. **无人值守权限（Permissions：凭据隔离与挂起审批续跑）**
5. **节流发件箱（Outbox）**

读这篇指南的过程，很像在和另一套完全不同技术底座的工程师对账。Anthropic 给出的参考架构天然面向**云端托管服务**：HTTP 接口把事件写进关系型数据库表、记忆目录挂在对象存储上、容器沙箱外架一层注入密钥的代理服务，再由后台 Worker 池消费队列。

而在我每天自用并开源在 **[`agy-hq`](https://github.com/zjshen14/agy-hq)** 的个人助理工作区（基于 **Google Antigravity** 构建，[介绍文章见此](/zh/blog/introducing-agy-hq/)）里，我需要完全相同的这五项可靠性保障，但约束条件刚好倒过来：**100% 跑在自己手头的一台 Mac 或 Linux 工作站上**，用仅靠 Go 标准库编译的单个静态二进制（`./bin/hq`，`go.mod` 零外部依赖）驱动，所有私人笔记、凭据和聊天轨迹严格锁在被 Git 忽略的本地 `local/` 私密库里。

把这五个原语逐一摆在一起对照，不仅能一眼看穿“为什么简单的定时脚本加提示词跑两天就会出乱子”，也能看清纯本地文件、文件锁与轻量系统钩子能把这套架构做到多干净。

![全天候 Agent 休眠唤醒循环与五大核心原语对比图：对比 Anthropic 云端数据库/容器代理参考方案与 agy-hq 本地零依赖文件锁、零 Token 预检、分层记忆、系统级沙箱及四级发件箱方案。](/diagrams/always-on-cycle-zh.svg)

*同样的“休眠—唤醒”闭环，截然不同的底层载体：把云端关系型表、对象存储与凭据代理，映射为本地 `0` Token 预检、`flock` 文件队列与原生系统沙箱。*

## 1. 事件收件箱——以及在生成事件之前先挡一道 `0` Token 预检

第一次动手搭主动型 Agent 时，最容易图省事的做法，就是让定时脚本、文件夹监听或收件箱脚本直接拉起模型会话。Anthropic 在文章里直接点出了这种直连模式的两个经典坑：

- **并发撞车：** 如果你往收件箱拖入一份 PDF 的同一秒刚好赶上定时巡检触发，两个后台实例会同时醒来争抢同一份状态。
- **崩溃或限流导致静默丢件：** 如果监听脚本在拉起模型*之前*就把文件移走或更新了游标，一旦模型中途崩溃或撞上单日配额熔断，那次事件就悄无声息地永久丢掉了。

Anthropic 的解法是一张标准的关系型 **Event Inbox** 表：入口快速落库标记为 `pending`，同一收件箱同一时刻只允许**唯一活跃 Worker** 取活，发往同一会话的多条待办自动合并成一轮输入，且**必须等整轮运行干净收尾后**才标记为 `done`。

在 `agy-hq` 里，我们不需要在本地装 Postgres 或 Redis，而是直接用磁盘状态机实现完全一致的语义：

- **防丢件的 `pending → leased → done` 本地队列：** 无论是往 `local/inbox/` 拖入文档、连接器收到新消息、定时器到期，还是本地 Git/CI 脚本调用 `./bin/hq events enqueue`，所有触发源都统一在有序 `flock` 文件锁（`local/memory/.events.lock`）保护下写入 `local/memory/events.json`，归档历史自动滚入 `events_archive.jsonl`。
- **按作用域加锁与同会话合批：** 调度器按 `scopeKey` 申请 `15` 分钟单实例租约，确保两个 `swe-pulse` 或 `inbox-triage` 任务绝不会并发踩踏；指向同一 `sessionId` 的最多 `25` 条积压事件会自动合并进同一轮提示词，正常退出了才将状态推进到 `done`（遇到异常或配额熔断最多自动重试 `5` 次）。
- **本地工作站特有的一步——收件箱上游的 `0` Token 外壳预检：** 云端服务有外部平台主动推 Webhook，而个人工作站往往得自己轮询本地代码仓或命令行收件箱。如果每隔五分钟就唤醒一次大模型去看一眼“没有新消息”，既烧配额又冲刷缓存。因此在周期任务进入事件收件箱之前，`hq` 会先跑一条限时 `15` 秒的确定性命令（`precheck_cmd`）并比对输出哈希（`stdout_sha256`）。只要外部状态没变，毫秒级直接睡回去，消耗 **`0` 个模型 Token**；同时把命令报错（`ConsecutiveErrors`）与正常跳过严格区分统计，一旦遇到登录态过期，右侧看板 `hq_console.md` 会立刻亮起异常提醒，而不会把“脚本挂了”误算成“风平浪静”。

## 2. 定时器：区分周期性 `Schedule` 与 Agent 自设的 `Follow-Up`

Anthropic 文中第二个极其实用的洞察是：**并不是所有定时需求都是 Cron，而且定时器绝不应该混进事件收件箱里。**

把“还没到点的未来计划”单独存放在 **Timers** 存储里，能保证事件收件箱里永远只装“现在立刻要干的活”。更关键的是，定时器天然分成两类：

- **周期日程（Schedules）：** 按固定节拍反复运行的常规事项（比如每天早上 `7:30` 的早间简报、晚上 `23:30` 的记忆整理）。
- **自设跟进（Follow-ups）：** Agent **在干活中途给自己定的一次性闹钟**——比如刚触发完测试环境部署后定一个“25 分钟后回来核对健康检查是否通过”，或者发完合作邮件后定一个“周四下午五点看看对方回信没”。

如果只靠聊天窗口内存里的临时定时器，后台子代理一跑完当前回合退出（或者夜里桌面客户端重启），内存里的跟进闹钟就全灭了。为此，`agy-hq` 通过 `./bin/hq timers` 把 `follow_up` 与 `schedule` 统一持久化在 `local/memory/timers.json` 中：

```bash
./bin/hq timers set --in=25m --scope=deploy-check --session="$CONV_ID" \
  --title="核验测试环境健康检查" \
  --prompt="检查刚才的部署是否已正常就绪，如有报错请汇总原因。"
```

定好闹钟后，后台会话当场结束、回归 `0` Token 休眠。等到 `dueAt` 到点，`hq daemon` 同样绝不直接拉起模型，而是原子地把一次性跟进标为 `done`（或把周期日程推算到下一次触发时间），然后**往 `events.json` 塞入一条标准唤醒事件**——顺理成章地复用同一套单实例锁、失败重试与原会话续接机制。

在个人桌面上，我们还顺手划清了一条归属边界：系统级 `0` Token 巡检、早报与夜间整理归后台 `hq daemon`（`triggers.yaml`）托管；而你在聊天时随口交代的个人提醒事项，则直接调用 Antigravity 原生界面里的 `schedule` 工具，让它在左侧边栏一目了然、随时能一键取消。

## 3. 记忆排布：存指针、`reported` 防重账本与缓存友好的双区前缀

面对横跨几十次零散唤醒的连续性难题，Anthropic 总结了四条非常克制的记忆设计原则：

1. **只存指针，不抄原文：** 已经在 Git 或任务系统里有据可查的内容只记路径或链接，记忆库只留那些无法重新查到的偏好与结论。
2. **严格切分“每轮必载”与“按需读取”：** 启动时只挂简短指令、目录索引，以及**过去已经向用户汇报过的消息**；专题笔记和单任务进度文件留到真正需要时再读。
3. **在上下文压缩前先行落盘：** 会话过长触发压缩（Compaction）时会丢失细节，关键进展必须在旧对话被摘要冲掉之前写进磁盘。
4. **后台离线“做梦”（Dreaming）：** 定期复盘历史原始会话，清理过时判断并提炼跨轮规律。

![全天候 Agent 记忆架构图：左侧展示每次唤醒加载的双区精简前缀（静态 Zone 1 保缓存命中、动态 Zone 2 含 reported.jsonl 防重复打扰），右侧展示按需读取的专题档案、60 行上限跨轮进度卡与深夜真实轨迹核验。](/diagrams/always-on-memory-prefix-zh.svg)

*`agy-hq` 的启动前缀与记忆分层：静态文件置顶吃满前缀缓存，`reported.jsonl` 堵住跨轮换词重复提醒，`progress/<slug>.md` 与深夜轨迹核验兜住长线连续性。*

把这四条落进 `agy-hq` 的本地私密库时，最直观的感受是**记忆结构直接决定了“吵不吵人”和“费不费缓存”**：

- **为什么后台运行少不了一份 `reported.jsonl`：** 设想早上 `9:00` 巡检发现构建挂了，发来一条 *“PR #42 CI 失败”*。到了下午 `14:00`，新一轮后台任务醒来看到同一个红叉，顺手换了个说法叫 *“PR #42 构建未通过”*。单靠标题精确哈希根本拦不住这种同义改写——没有共同短期记忆的两次运行就会把你连戳两遍。在启动时注入 `local/memory/reported.jsonl` 里近 `48` 小时最多 `12` 条已投递记录（配合发件箱的词元重合度去重），新一轮任务一眼就能看到“这事早上已经说过了”。
- **静态置顶的双区前缀与 `[Auto]` 极简启动配置：** 每次唤醒塞进头部的文本如果无法命中前缀缓存，日积月累就是最大的隐形账单。`HandleSessionStart` 把稳定不变的文件（`AGENTS.md`、`local/USER.md` 以及由 Go 硬性限高 `<= 80` 行的 `local/MEMORY.md` 指针目录）固定排在 **Zone 1** 最顶端，动态摘要放在 **Zone 2**；同时为职责单一的 `[Auto]` 后台分拣任务启用精简启动模板，不再把全量工作树与任务大表塞进只跑二十秒的小工会话里。
- **限高 `60` 行的 `progress/<slug>.md` 接力卡 + 真实轨迹核验：** 跨天或多轮长任务通过 `./bin/hq progress save` 维护不超过 `60` 行的结构化进度卡（`Goal`、`Completed & Verified`、`Next Steps`、`Pointers`），并在上下文达到 `160k` 水位线时提前提醒落盘后再执行 `/compact`。每晚 `23:30`，静默运行的 `sleep-consolidate` 会拿当天的回合小结去对照 `transcript.jsonl` 里的真实工具输出——确保未经证实的幻觉绝不写进长期 `topics/*.md` 或双时态 `facts.jsonl`，最后静默提交至私有 `local/.git`。

## 4 & 5. 无人值守权限与节流发件箱：把“挂起审批”闭环接回来

权限与发件箱，是决定你敢不敢让 Agent 在无人看管时真干活的最后一道门槛。Anthropic 在这部分把**凭据隔离**、**风险分类**与**挂起工具调用（Deferred Tool Calls）**组合在一起：遇到高风险决策时当场保存会话并结束运行（零闲置算力占用），等用户在交互卡片上拍板后，**把审批结果作为新事件塞回收件箱，重新唤醒原会话接着往下走**；而在出口端，每一轮运行只以三种明确状态收尾——**无话可说（Nothing to say）**、**推入发件箱（Send）** 或 **请求用户（Ask）**——并建议用离线信噪比评测盯住打扰频率，“先从安静做起，慢慢赢得注意力”。

![无人值守权限与四级发件箱闭环图：上方展示系统沙箱遮蔽私钥、CommandArgv 哈希锁提案及审批/拒绝回流 events.json 唤醒会话；下方展示四级注意力分流与 hq outbox eval 10/10 离线信噪比评测结果。](/diagrams/always-on-permissions-outbox-zh.svg)

*本地闭环实践：系统级沙箱对子进程遮蔽私钥，`CommandArgv` 哈希锁提案的批准与拒绝直接回流 `events.json` 唤醒原会话，配合 `hq outbox eval` 毫秒级校验四级路由信噪比。*

把这两个原语搬到本地工作站上，`agy-hq` 走出了三步非常顺手的组合：

1. **无需云端代理的系统级凭据遮蔽 + 污点围栏：** 在个人电脑上没有独立的远程网关，后台跑测试或脚本的子进程默认继承当前用户权限，理论上能顺手去读 `~/.ssh` 或 `local/private/`。为了不引入笨重的容器依赖就在本地实现“大脑与受限双手分离”，`./bin/hq exec-sandboxed` 直接调用 Linux 原生的 `bwrap` 或 macOS 原生的 `sandbox-exec`（Seatbelt），在操作系统层面把 `~/.ssh` 与 `local/private/` 遮蔽掉；同时任何读取过外部邮件或不可信附件的会话都会自动打上**污点标记**（`tainted_<conv>.json`），硬性拦截写文件、拉起干净子代理逃逸以及高风险灰区外发命令（如 `curl -X POST`、`gh pr create`、`git push --force`）。
2. **显式 `CommandArgv` 哈希锁与审批回流续跑（`--resume-on-decide`）：** 当 Agent 准备发邮件、发消息或合并 PR 时，`./bin/hq propose` 会对显式参数数组 `CommandArgv []string`（或带内容哈希的本地 JSON 草稿文件）计算 `SHA-256` 摘要，并在清洗后的白名单环境变量下直接执行——从根上绕开 `sh -c` 里的 `$VAR` 变量或通配符意外展开。更重要的是，`./bin/hq approve` 和 `./bin/hq reject --reason="把周二改到周四下午两点"` 不再是一锤子买卖的终点：开启 `--resume-on-decide` 后，你在手机上点下的决定会自动化作一条续跑事件写进 `events.json`，把原本休眠的会话重新叫醒——被拒了就照着你的批注改稿重提，批准了就顺手登记后续的回信跟进 SLA。
3. **四级注意力发件箱 + 毫秒级离线信噪比基准（`./bin/hq outbox eval`）：** 绝大多数健康的后台巡检都应该静默收尾。真正有内容要汇报时，`hq outbox` 按四级分流：
   - `interrupt`（即时推送到 `[HQ] Front Desk`；免打扰时段除非带 `--critical` 否则自动降级暂存，且污点会话一律禁止直推）；
   - `brief_rollup`（安静攒进队列，等次日 `7:30` 早间简报一次性汇总）；
   - `ideas_feed`（低优灵感卡；如果某项技能的卡片被忽略率 `>= 60%`，自动标记降噪收敛）；
   - `silent_ledger`（纯审计留痕与被拦截的重复提醒）。

   照着 Anthropic“用评测调优信噪比”的思路，`./bin/hq outbox eval` 内置了 `10` 组黄金测试集，几毫秒就能跑完一遍——在修改任何通知配置前，确定性校验紧急告警召回率 `100%`、夜间免打扰拦截率 `100%`、同义改写去重率 `100%` 以及误打断率 `0%`。

## 本地跑全天候 Agent，还有哪些坦诚的物理边界？

即便把五个原语全部补齐，在自己的机器上跑全天候 Agent 跟云端托管相比，依然有两个客观存在的物理取舍：

1. **机器盒盖休眠决定了定时精度上限。** 在常年不关机的桌面 Mac mini 或 Linux 主机上，`launchd` 和 `systemd` 能准点到秒；但如果你的笔记本早上七点半正合着盖子躺在背包里，到点的任务就只能等你掀开屏幕唤醒系统后再补跑——好在状态稳稳躺在 `timers.json` 与 `events.json` 里，只会顺延、不会丢件。
2. **轻量系统沙箱不等于完整微虚拟机。** `bwrap` 与 `sandbox-exec` 零配置就能把 `~/.ssh` 和 `local/private/` 遮得严严实实，但如果你要执行完全不可信的第三方代码并严格封死局域网内网端口探测，仍然需要配合专门的网络命名空间或防火墙规则。

读完 Anthropic 这篇总结最大的感触是：平时大家吐槽“主动型 Agent 老掉链子”的几乎所有症状——漏掉触发、同样的话反复弹窗、定好的后续检查石沉大海，或是点完拒绝后没了下文——回头细看，**几乎没有一个是模型不够聪明导致的，全都是外围这五个休眠唤醒原语缺了某一环**。无论你的底座是云端数据库集群，还是零外部依赖的本地 Go 小工具配几个 JSON 文件，这套检查清单都出奇地通用。

如果你也想在本地折腾自己的全天候个人助理，或者想直接拆走里面的 `flock` 事件队列、`timers.json`、`reported.jsonl` 与 `hq outbox eval` 评测骨架，完整代码都在 **[github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq)**（Apache 2.0 协议），欢迎随时交流！

<details>
<summary>想看具体的文件路径、CLI 命令与测试校验参数？展开这里</summary>

本文在 AI 协助下整理，对照参考了 William Hu 于 2026 年 11 月 13 日发表的 [*Building always-on agents*](https://claude.com/resources/articles/building-always-on-agents)（Anthropic）及截至 2026 年 11 月 15 日的 [github.com/zjshen14/agy-hq](https://github.com/zjshen14/agy-hq) 实现。图表对应参数记录在 [summary.json](/experiments/always-on-agents-local-first/summary.json) 中。

- **事件收件箱（`internal/events` 与 `internal/kernel/gatekeeper.go`）：** 活跃队列保存在 `local/memory/events.json`（状态机 `pending` → `leased` → `done`/`dropped`），历史归档写入 `local/memory/events_archive.jsonl`，由有序 `flock` 锁（`local/memory/.events.lock`）保护。默认参数：单作用域租约 `15` 分钟、最大重试 `5` 次、同会话单轮最多合并 `25` 条事件、去重窗口 `7` 天。上游 `precheck_cmd` 超时 `15` 秒（`stdout_sha256` 未变时消耗 `0` 模型 Token），并将 `ConsecutiveErrors` / `LastError` 与正常跳过独立统计。常用命令：`./bin/hq events <enqueue|list|inspect|retry|drop|dispatch|token>`。
- **双类持久化定时器（`internal/timers`）：** 存储于 `local/memory/timers.json`，同时支持 Agent 自设一次性 `follow_up`（最短提前量 `1` 分钟，活跃上限 `50` 条）与对齐 `local/triggers.yaml` 的周期性 `schedule`，到期后统一推入 `events.json`。常用命令：`./bin/hq timers <set|list|cancel>` 与 `./bin/hq triggers <list|pause|resume|fire>`。
- **分层记忆、`reported` 防重与 `progress` 进度卡（`internal/vault/progress.go`、`internal/outbox/reported.go`、`internal/hooks`）：** `SessionStart` 将静态文件（`AGENTS.md`、`local/USER.md`、`<= 80` 行 `local/MEMORY.md`）固定置于 Zone 1 顶部以保前缀缓存，并对 `[Auto]` 后台会话启用精简模板。`local/memory/reported.jsonl` 保留 `72` 小时内最多 `100` 条记录，每次启动注入近 `48` 小时最多 `12` 条已投递摘要。跨轮任务进度卡（`./bin/hq progress <save|show|list|archive>`）保存于 `local/memory/progress/<slug>.md`（上限 `<= 60` 行），配合 `160k` 上下文水位提醒与每晚 `23:30` 基于原始日志核验的 `sleep-consolidate`。
- **系统级沙箱、审批续跑与发件箱评测（`internal/sandbox`、`internal/approvals`、`internal/outbox`）：** `./bin/hq exec-sandboxed [--net-isolated] -- <cmd>` 通过 Linux `bwrap` 或 macOS `sandbox-exec` 遮蔽 `~/.ssh` 与 `local/private/`。外发提案（默认 `24h` 有效期、校验至少 `8` 位十六进制 `SHA-256` 前缀）支持绑定显式 `CommandArgv []string` 并在洁净环境变量下执行；启用 `--resume-on-decide` 时，`approve` 或 `reject --reason` 会自动往 `events.json` 写入续跑事件唤醒原会话。`./bin/hq outbox eval` 内置 `10/10` 黄金信噪比用例（紧急召回率 `100%`、免打扰拦截率 `100%`、语义重述去重率 `100%`、误打断率 `0%`），仓库配套 `38` 项隔离沙箱端到端测试（`go test ./internal/e2e`）与 `6` 项隐私扫描门禁。

</details>
