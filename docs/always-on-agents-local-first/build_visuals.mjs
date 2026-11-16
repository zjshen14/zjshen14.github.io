// Native SVG architecture, memory-prefix & round-trip outbox diagrams for always-on-agents-local-first.
// Numbers come from public/experiments/always-on-agents-local-first/summary.json.
// Run from the repository root: node docs/always-on-agents-local-first/build_visuals.mjs
import fs from 'node:fs';

const data = JSON.parse(
  fs.readFileSync('public/experiments/always-on-agents-local-first/summary.json', 'utf8')
);
if (
  data.local_runtime.external_go_dependencies !== 0 ||
  data.local_runtime.end_to_end_sandbox_workflows !== 38 ||
  data.primitives_metrics.outbox.eval_passed_cases !== 10 ||
  data.live_workspace_telemetry.conversations_analyzed !== 186 ||
  data.live_workspace_telemetry.by_role.always_on_auto_runs.share_of_quota_pct !== 0.41
) {
  throw new Error('Summary JSON invariants do not match expected diagram values');
}

const ink = '#1e293b';
const muted = '#52606d';
const purple = '#5b46b2';
const purpleBg = '#f2effb';
const purpleStroke = '#cbbef5';
const teal = '#14746a';
const tealBg = '#eaf6f3';
const tealStroke = '#b5dfd8';
const amber = '#9c5700';
const amberBg = '#fef6e7';
const amberStroke = '#f3d39c';
const coral = '#b84a39';
const coralBg = '#f9eae7';
const coralStroke = '#e5b8b0';
const slateBg = '#f4f6f8';
const slateStroke = '#d5dce2';

const esc = v =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const text = (x, y, v, size = 18, fill = ink, weight = 400, more = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" ${more}>${esc(v)}</text>`;

const rect = (x, y, w, h, fill, rx = 12, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;

const line = (x1, y1, x2, y2, color = '#64748b', width = 2.2, more = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${more}/>`;

function svg(w, h, title, desc, body, bg = '#fbfaf7') {
  const defs = `<defs>
    <marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="#64748b"/>
    </marker>
    <marker id="arr-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${teal}"/>
    </marker>
    <marker id="arr-purple" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${purple}"/>
    </marker>
    <marker id="arr-amber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${amber}"/>
    </marker>
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: The 5 Always-On Primitives — Cloud Reference vs. Local-First agy-hq
function cycleComparison(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '“全天候”其实是休眠—唤醒循环：五大原语的云端参考与本地落地对比'
    : 'Always-On Is a Sleep-Wake Cycle: 5 Primitives in Cloud vs. Local agy-hq';
  let out = text(28, 44, title, zh ? 20.5 : 19, ink, 700);
  out += text(
    28,
    70,
    zh
      ? '99%+ 时间处于 0 Token 休眠；按事件短暂唤醒运行，状态全部交给外围五大原语持久化'
      : 'Asleep at 0 tokens 99%+ of the time; brief runs rely on 5 surrounding primitives for state & safety',
    zh ? 14.2 : 13.6,
    muted
  );

  // Top Sleep-Wake Ribbon (y=88..154)
  out += rect(24, 88, 672, 64, '#ffffff', 12, `stroke="${slateStroke}" stroke-width="1.6"`);
  const steps = zh
    ? [
        ['1. 0 Token 休眠', '预检未变则不唤醒', slateBg, slateStroke, muted],
        ['2. 事件入队租约', '单实例按序取批', purpleBg, purpleStroke, purple],
        ['3. 短暂受控运行', '读前缀 + 沙箱执行', tealBg, tealStroke, teal],
        ['4. 写回并休眠', '进度/发件箱/定时器', amberBg, amberStroke, amber]
      ]
    : [
        ['1. Sleep (0 Tokens)', 'Skip unchanged polls', slateBg, slateStroke, muted],
        ['2. Lease Inbox Batch', '1 worker per scope', purpleBg, purpleStroke, purple],
        ['3. Bounded Run', 'Cached prefix + sandbox', tealBg, tealStroke, teal],
        ['4. Persist & Sleep', 'Memory, timer & outbox', amberBg, amberStroke, amber]
      ];
  steps.forEach(([s1, s2, bg, st, col], i) => {
    const sx = 36 + i * 165;
    out += rect(sx, 98, 150, 44, bg, 8, `stroke="${st}" stroke-width="1.4"`);
    out += text(sx + 75, 117, s1, 12.2, col, 700, 'text-anchor="middle"');
    out += text(sx + 75, 134, s2, 10.8, ink, 500, 'text-anchor="middle"');
    if (i < 3) {
      out += line(sx + 152, 120, sx + 163, 120, '#64748b', 2, 'marker-end="url(#arr)"');
    }
  });

  // Column headers for 5-row comparison matrix (y=170..204)
  out += rect(24, 168, 138, 34, slateBg, 8, `stroke="${slateStroke}"`);
  out += text(93, 190, zh ? '五大核心原语' : 'Core Primitive', 13, ink, 700, 'text-anchor="middle"');

  out += rect(170, 168, 232, 34, slateBg, 8, `stroke="${slateStroke}"`);
  out += text(286, 190, zh ? 'Anthropic 云端参考架构' : 'Anthropic Cloud Blueprint', 13, muted, 700, 'text-anchor="middle"');

  out += rect(410, 168, 286, 34, tealBg, 8, `stroke="${tealStroke}" stroke-width="1.5"`);
  out += text(553, 190, zh ? 'agy-hq 本地零依赖工作站方案' : 'agy-hq Local-First Workstation', 13, teal, 700, 'text-anchor="middle"');

  const rows = zh
    ? [
        [
          '1. 事件收件箱',
          'Event Inbox',
          'HTTP 写入关系型数据库表；',
          '单活跃 Worker 跑完再标记完成',
          '0 Token 哈希预检 + flock 锁 events.json',
          '15m 作用域租约，最多合并 25 条同会话事件',
          purple
        ],
        [
          '2. 双类定时器',
          'Timers',
          '独立数据库表区分定期任务与',
          'Agent 自设跟进，到期推入收件箱',
          'timers.json 持久化 Follow-Up 与 Schedule',
          'Agent 休眠或服务重启不丢，到期入队唤醒',
          teal
        ],
        [
          '3. 分层记忆库',
          'Memory',
          '对象存储/文件目录：指令、索引、',
          '已汇报记录常驻；进度按需加载',
          '<=80 行 MEMORY.md + 48h reported 防重',
          '按需读 progress/<slug>.md + 深夜日志核验',
          purple
        ],
        [
          '4. 无人值守权限',
          'Permissions',
          '容器外部代理注入凭据 + 自动分类',
          '+ Deferred 挂起等待用户卡片回复',
          'bwrap / Seatbelt 遮蔽私钥 + 污点隔离',
          'CommandArgv 哈希锁 + 审批/拒绝回流续跑',
          amber
        ],
        [
          '5. 节流发件箱',
          'Outbox',
          '独立发件表 + Dispatcher 控频投递',
          '+ 离线信噪比评测（宁静起步）',
          '4 级注意力路由 + 免打扰时段自动降级',
          '内置 hq outbox eval 10 例离线信噪比基准',
          teal
        ]
      ]
    : [
        [
          '1. Event Inbox',
          'Serialized queue',
          'HTTP handler -> relational DB table;',
          '1 active worker acks after run ends',
          '0-token SHA-256 precheck + flock events.json',
          '15m scope lease; batches <=25 session events',
          purple
        ],
        [
          '2. Timers',
          'Follow-up & Cron',
          'Separate DB table for Schedules &',
          'agent Follow-ups; enqueues on due',
          'Durable timers.json (Follow-Up + Schedule)',
          'Survives 0-token sleep & restarts -> Inbox',
          teal
        ],
        [
          '3. Memory',
          'Pointers & digest',
          'Instructions + index + reported loaded;',
          'notes/ & progress/ read on demand',
          '<=80-line MEMORY.md + 48h reported.jsonl',
          'progress/<slug>.md + verified night dreaming',
          purple
        ],
        [
          '4. Permissions',
          'Unattended safety',
          'External credential proxy + Auto mode',
          '+ Deferred tool call resumes session',
          'bwrap / Seatbelt hides keys + taint fence',
          'CommandArgv SHA-256 + round-trip resume',
          amber
        ],
        [
          '5. Outbox',
          'Pacing & evals',
          'Outbox table + Dispatcher pacing',
          '+ offline signal-to-noise evals',
          '4-tier routing + Quiet-Hours auto-hold',
          'Built-in hq outbox eval (10/10 golden suite)',
          teal
        ]
      ];

  rows.forEach(([rTitle, rSub, c1, c2, l1, l2, accent], idx) => {
    const ry = 212 + idx * 78;
    out += rect(24, ry, 138, 68, '#ffffff', 9, `stroke="${slateStroke}" stroke-width="1.4"`);
    out += text(36, ry + 28, rTitle, 13.2, accent, 700);
    out += text(36, ry + 49, rSub, 11.4, muted, 500);

    out += rect(170, ry, 232, 68, '#ffffff', 9, `stroke="${slateStroke}" stroke-width="1.2"`);
    out += text(182, ry + 28, c1, 11.8, ink, 500);
    out += text(182, ry + 49, c2, 11.6, muted, 400);

    out += rect(410, ry, 286, 68, '#ffffff', 9, `stroke="${tealStroke}" stroke-width="1.5"`);
    out += text(422, ry + 28, l1, 12, teal, 700);
    out += text(422, ry + 49, l2, 11.5, ink, 500);
  });

  out += text(
    360,
    616,
    zh
      ? '核心共识：模型循环本身很普通，决定全天候可靠性的，是外围这五件套能否扛住崩溃、并发与噪音。'
      : 'Takeaway: The LLM loop is ordinary—reliability comes from crash-safe queues, scoped memory, and quiet defaults.',
    zh ? 12.8 : 12.2,
    muted,
    600,
    'text-anchor="middle"'
  );

  return svg(
    720,
    636,
    title,
    zh
      ? '全天候 Agent 休眠唤醒循环与五大核心原语对比图：对比 Anthropic 云端数据库/容器代理参考方案与 agy-hq 本地零依赖文件锁、零 Token 预检、分层记忆、系统级沙箱及四级发件箱方案。'
      : 'Comparison of the 5 always-on agent primitives between Anthropic cloud database/proxy blueprint and agy-hq local-first zero-dependency implementation.',
    out
  );
}

// Diagram 2: Cache-Friendly Two-Zone Prefix, reported.jsonl Anti-Repetition & On-Demand Vault
function memoryPrefix(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '记忆与上下文排布：静态前缀保缓存、reported 防重复提醒、进度按需挂载'
    : 'Memory & Context: Cache-First Prefix, Anti-Repeat & Task Handoffs';
  let out = text(28, 44, title, zh ? 20 : 18.2, ink, 700);
  out += text(
    28,
    70,
    zh
      ? '把“每次必读”压到极简且静态前置；把“长篇细节与跨轮进度”留给按需读取与深夜核验'
      : 'Keep every-run overhead lean and static-first for prefix caching; pull notes & task progress on demand',
    zh ? 14 : 13.2,
    muted
  );

  // Left Column: Loaded Every Run (Prompt Prefix) x=26..352
  out += rect(26, 92, 328, 466, '#ffffff', 14, `stroke="${purpleStroke}" stroke-width="1.8"`);
  out += text(44, 120, zh ? '每次唤醒加载（精简前缀）' : 'Loaded Every Run (Lean Prefix)', 15, purple, 700);
  out += text(44, 140, zh ? '静态内容置顶，最大化命中 ~5m 前缀缓存' : 'Static-first layout maximizes ~5m prefix cache', 11.8, muted, 500);

  // Zone 1 box
  out += rect(42, 156, 296, 124, purpleBg, 10, `stroke="${purpleStroke}" stroke-width="1.5"`);
  out += text(56, 180, zh ? 'Zone 1：稳定不变层（高缓存命中）' : 'Zone 1: Static Prefix (Cache-Warm)', 13, purple, 700);
  out += text(56, 204, zh ? '• 系统与安全护栏规则 (AGENTS.md)' : '• Core behavioral rules (AGENTS.md)', 12, ink, 500);
  out += text(56, 226, zh ? '• 用户偏好画像 (local/USER.md)' : '• User preferences (local/USER.md)', 12, ink, 500);
  out += text(56, 248, zh ? '• <= 80 行指针总目录 (local/MEMORY.md)' : '• <= 80-line pointer index (MEMORY.md)', 12, ink, 600);
  out += text(56, 268, zh ? '  只存系统外部找不到的结论与文件指针' : '  Stores pointers, never copies raw tickets', 11, muted, 400);

  // Zone 2 box
  out += rect(42, 294, 296, 144, tealBg, 10, `stroke="${tealStroke}" stroke-width="1.5"`);
  out += text(56, 318, zh ? 'Zone 2：按角色裁剪的动态摘要' : 'Zone 2: Role-Scoped Dynamic Digest', 13, teal, 700);
  out += text(56, 342, zh ? '• reported.jsonl（近 48h 最多 12 条已发提醒）' : '• reported.jsonl (<=12 alerts in last 48h)', 12, ink, 600);
  out += text(56, 362, zh ? '  防止 9:00 与 14:00 换措辞重复报同一故障！' : '  Stops 9am & 2pm runs re-alerting PR #42!', 11.2, teal, 600);
  out += text(56, 386, zh ? '• 后台 [Auto] 任务启用极简启动配置' : '• Lean [Auto] profile skips full board dump', 12, ink, 500);
  out += text(56, 408, zh ? '• 160k 水位线提醒压缩前先落盘进度' : '• 160k watermark nudges pre-compact flush', 12, ink, 500);

  // Bottom left callout
  out += rect(42, 452, 296, 90, amberBg, 10, `stroke="${amberStroke}" stroke-width="1.4"`);
  out += text(56, 476, zh ? '为什么必须有 reported 账本？' : 'Why reported.jsonl Matters', 12.8, amber, 700);
  out += text(56, 498, zh ? '“PR #42 CI 挂了” 与 “PR #42 构建失败”' : '"PR #42 CI Failing" vs "CI Failure on PR #42"', 11.5, ink, 600);
  out += text(56, 518, zh ? '标题哈希不同，唯有注入已汇报摘要才能根治。' : 'bypass exact title hashes without shared history.', 11.3, muted, 500);

  // Right Column: Read On Demand & Offline Dreaming x=374..694
  out += rect(374, 92, 320, 466, '#ffffff', 14, `stroke="${slateStroke}" stroke-width="1.8"`);
  out += text(392, 120, zh ? '按需挂载与后台反刍（不占启动窗口）' : 'Read On Demand & Nightly Dreaming', 14.5, ink, 700);
  out += text(392, 140, zh ? '仅当任务相关时读取；跨轮接力零断档' : 'Loaded only when needed; survives compaction', 11.8, muted, 500);

  // Box R1: Topic & Entity Notes
  out += rect(390, 156, 288, 104, slateBg, 10, `stroke="${slateStroke}" stroke-width="1.4"`);
  out += text(404, 180, zh ? '1. 专题与联系人档案 (topics/ & entities/)' : '1. Topic & Contact Dossiers', 12.8, ink, 700);
  out += text(404, 203, zh ? '• 架构笔记、研究逻辑、协作者上下文' : '• Architecture notes, theses & contacts', 11.6, ink, 500);
  out += text(404, 224, zh ? '• 双时态 facts.jsonl 追踪有效/失效区间' : '• Bi-temporal facts.jsonl tracks validity', 11.6, ink, 500);
  out += text(404, 245, zh ? '• 支持 hq memory forget 四层彻底擦除' : '• 4-layer surgical hq memory forget', 11.4, muted, 500);

  // Box R2: Structured Progress Checkpoints
  out += rect(390, 274, 288, 126, purpleBg, 10, `stroke="${purpleStroke}" stroke-width="1.5"`);
  out += text(404, 298, zh ? '2. 跨轮任务进度卡 (progress/<slug>.md)' : '2. Task Handoffs (progress/<slug>.md)', 12.4, purple, 700);
  out += text(404, 321, zh ? '• 严格限高 <= 60 行，结构化四段：' : '• Bounded <= 60 lines via hq progress save:', 11.6, ink, 600);
  out += text(404, 342, zh ? '  目标 Goal / 已验证 Completed / 下一步 Next' : '  Goal / Completed & Verified / Next Steps', 11.3, purple, 600);
  out += text(404, 363, zh ? '• 会话压缩或次日新唤醒可直接无缝续接' : '• Fresh run or compacted chat picks right up', 11.6, ink, 500);
  out += text(404, 384, zh ? '• 任务归档时自动移入归档目录保持清爽' : '• Auto-archived once task completes', 11.4, muted, 500);

  // Box R3: Ground-Truth Dreaming
  out += rect(390, 414, 288, 128, tealBg, 10, `stroke="${tealStroke}" stroke-width="1.5"`);
  out += text(404, 438, zh ? '3. 23:30 深夜核验“做梦” (Dreaming)' : '3. 11:30 PM Verified Dreaming', 12.8, teal, 700);
  out += text(404, 461, zh ? '• Stop 钩子每轮 0 Token 记录原始日志摘要' : '• Stop hook logs turn stats in 0 LLM tokens', 11.6, ink, 500);
  out += text(404, 482, zh ? '• 夜间对照 transcript.jsonl 真实工具输出' : '• Verifies claims vs raw transcript.jsonl', 11.6, ink, 600);
  out += text(404, 503, zh ? '• 剔除过时条目，沉淀规律进次日 7:30 简报' : '• Prunes stale notes -> 7:30 AM brief', 11.6, teal, 600);
  out += text(404, 524, zh ? '• 全程后台静默提交至私有 local/.git' : '• Commits silently to private local/.git', 11.3, muted, 500);

  // Pointer arrow from Zone 1 index to Right Column
  out += line(338, 244, 386, 210, purple, 2.2, 'marker-end="url(#arr-purple)"');
  out += line(338, 252, 386, 326, purple, 2.2, 'marker-end="url(#arr-purple)"');

  return svg(
    720,
    580,
    title,
    zh
      ? '全天候 Agent 记忆架构图：左侧展示每次唤醒加载的双区精简前缀（静态 Zone 1 保缓存命中、动态 Zone 2 含 reported.jsonl 防重复打扰），右侧展示按需读取的专题档案、60 行上限跨轮进度卡与深夜真实轨迹核验。'
      : 'Two-zone prompt prefix and progressive-disclosure memory layout in agy-hq: static Zone 1 for cache hits, Zone 2 reported.jsonl anti-repetition digest, on-demand progress/<slug>.md handoffs, and verified nightly dreaming.',
    out
  );
}

// Diagram 3: OS Sandboxing, Round-Trip Deferred Approvals & 4-Tier Outbox (10/10 Eval)
function permissionsAndOutbox(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '无人值守权限与节流发件箱：审批闭环回流唤醒 + 10/10 离线信噪比评测'
    : 'Permissions & Paced Outbox: Round-Trip Deferral & 10/10 Evals';
  let out = text(28, 44, title, zh ? 20 : 18.2, ink, 700);
  out += text(
    28,
    70,
    zh
      ? '后台任务每轮只以三种状态收尾：无事静默、推入四级发件箱，或挂起等待审批并回流续跑'
      : 'Every background run ends in 1 of 3 states: Nothing to say, Paced Outbox, or Deferred Approval',
    zh ? 14 : 13.2,
    muted
  );

  // Top Section: Unattended Permissions & Round-Trip Deferred Approval Loop (y=92..322)
  out += rect(26, 92, 668, 224, '#ffffff', 14, `stroke="${amberStroke}" stroke-width="1.8"`);
  out += text(
    44,
    120,
    zh
      ? 'A. 本地权限隔离与“挂起—审批—回流唤醒”闭环（无需常驻占进程）'
      : 'A. Local Credential Masking & Round-Trip Deferred Approval Loop (0 Idle Compute)',
    14,
    amber,
    700
  );

  // Step box 1: Sandboxed Run
  out += rect(42, 138, 194, 158, slateBg, 10, `stroke="${slateStroke}" stroke-width="1.5"`);
  out += text(54, 162, zh ? '1. 系统级沙箱执行' : '1. Sandboxed Worker', 12.6, ink, 700);
  out += text(54, 185, zh ? '• Linux bwrap / macOS' : '• Linux bwrap / macOS', 11.4, ink, 500);
  out += text(54, 203, zh ? '  Seatbelt 遮蔽 ~/.ssh' : '  Seatbelt masks ~/.ssh', 11.4, ink, 500);
  out += text(54, 221, zh ? '  与 local/private/ 凭据' : '  & local/private/ keys', 11.4, ink, 500);
  out += text(54, 244, zh ? '• 污点会话封禁写文件与' : '• Taint fence blocks writes', 11.2, coral, 600);
  out += text(54, 262, zh ? '  高风险灰区外发命令' : '  & gray-zone mutations', 11.2, coral, 600);

  // Step box 2: hq propose --resume-on-decide
  out += rect(260, 138, 198, 158, amberBg, 10, `stroke="${amberStroke}" stroke-width="1.6"`);
  out += text(272, 162, zh ? '2. 哈希锁定提案并休眠' : '2. Stage & Sleep (0 Compute)', 12.4, amber, 700);
  out += text(272, 185, zh ? '• hq propose 锁定显式' : '• Locks explicit CommandArgv', 11.2, ink, 600);
  out += text(272, 203, zh ? '  CommandArgv 数组防展开' : '  (no sh -c $VAR expansion)', 11.2, ink, 500);
  out += text(272, 224, zh ? '• 手机端弹出完整正文预览' : '• Surfaces 1-tap phone card', 11.2, ink, 500);
  out += text(272, 242, zh ? '  与 SHA-256 确认卡' : '  with full payload preview', 11.2, ink, 500);
  out += text(272, 265, zh ? '• 当前运行立即结束释放槽位' : '• Run exits; worker stays free', 11.2, teal, 700);

  // Step box 3: User Approve / Reject -> Event Inbox Resumption
  out += rect(482, 138, 196, 158, purpleBg, 10, `stroke="${purpleStroke}" stroke-width="1.6"`);
  out += text(494, 162, zh ? '3. 决策回流事件收件箱' : '3. Decision Wakes Session', 12.4, purple, 700);
  out += text(494, 185, zh ? '• 批准：洁净环境变量执行' : '• Approve: scrubbed-env run', 11.2, teal, 700);
  out += text(494, 203, zh ? '  并唤醒原会话登记后续跟进' : '  & wake session for follow-up', 11.1, ink, 500);
  out += text(494, 226, zh ? '• 拒绝附理由 (--reason)：' : '• Reject (--reason note):', 11.2, coral, 700);
  out += text(494, 244, zh ? '  自动入队 events.json 唤醒' : '  enqueues Inbox event to', 11.1, ink, 500);
  out += text(494, 262, zh ? '  原会话按新意见重拟草稿！' : '  wake & redraft cleanly!', 11.1, purple, 700);

  out += line(236, 216, 256, 216, amber, 2.2, 'marker-end="url(#arr-amber)"');
  out += line(458, 216, 478, 216, purple, 2.2, 'marker-end="url(#arr-purple)"');

  // Bottom Section: 4-Tier Outbox + 10/10 Offline Signal-to-Noise Eval (y=334..564)
  out += rect(26, 334, 668, 232, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += text(
    44,
    362,
    zh
      ? 'B. 四级注意力发件箱与离线信噪比基准评测（hq outbox eval：10/10 全通过）'
      : 'B. 4-Tier Attention Outbox & Offline Signal-to-Noise Evals (hq outbox eval: 10/10)',
    14,
    teal,
    700
  );

  const tiers = zh
    ? [
        ['interrupt 紧急打断', '即时推送前台；夜间非紧急自动降级为早报', coralBg, coralStroke, coral],
        ['brief_rollup 早报汇总', '静默攒入队列，由 07:30 早间简报一次性呈递', tealBg, tealStroke, teal],
        ['ideas_feed 灵感建议', '低优卡片；若连续忽略 >=60% 自动触发降噪收敛', purpleBg, purpleStroke, purple],
        ['silent_ledger 静默归档', '无事发生或语义重复提醒自动拦截，0 打扰落盘', slateBg, slateStroke, muted]
      ]
    : [
        ['interrupt', 'Immediate push; Quiet Hours holds non-critical', coralBg, coralStroke, coral],
        ['brief_rollup', 'Held quietly for the 7:30 AM Morning Brief', tealBg, tealStroke, teal],
        ['ideas_feed', 'Low-urgency cards; >=60% dismissals tune rules', purpleBg, purpleStroke, purple],
        ['silent_ledger', 'Healthy no-ops & semantic duplicates land here', slateBg, slateStroke, muted]
      ];

  tiers.forEach(([tName, tDesc, bg, st, col], idx) => {
    const ty = 378 + idx * 42;
    out += rect(42, ty, 418, 36, bg, 8, `stroke="${st}" stroke-width="1.3"`);
    out += text(54, ty + 23, tName, 12, col, 700);
    out += text(zh ? 198 : 158, ty + 23, tDesc, 11.1, ink, 500);
  });

  // Right Eval Scorecard Box
  out += rect(474, 378, 204, 168, tealBg, 10, `stroke="${tealStroke}" stroke-width="1.6"`);
  out += text(576, 402, zh ? 'hq outbox eval 实测' : 'hq outbox eval Suite', 13, teal, 700, 'text-anchor="middle"');
  out += text(576, 434, '10 / 10', 28, teal, 700, 'text-anchor="middle"');
  out += text(576, 458, zh ? '紧急召回率：100%' : 'Urgent Recall: 100%', 11.6, ink, 600, 'text-anchor="middle"');
  out += text(576, 478, zh ? '免打扰拦截率：100%' : 'Quiet-Hours Hold: 100%', 11.6, ink, 600, 'text-anchor="middle"');
  out += text(576, 498, zh ? '语义重述去重：100%' : 'Semantic Dedup: 100%', 11.6, ink, 600, 'text-anchor="middle"');
  out += text(576, 518, zh ? '误打断率：0%' : 'False Interrupts: 0%', 11.6, teal, 700, 'text-anchor="middle"');
  out += text(576, 536, zh ? '（毫秒级本地回归门禁）' : '(ms local CI check)', 10.6, muted, 500, 'text-anchor="middle"');

  return svg(
    720,
    586,
    title,
    zh
      ? '无人值守权限与四级发件箱闭环图：上方展示系统沙箱遮蔽私钥、CommandArgv 哈希锁提案及审批/拒绝回流 events.json 唤醒会话；下方展示四级注意力分流与 hq outbox eval 10/10 离线信噪比评测结果。'
      : 'Unattended permissions and 4-tier outbox diagram: top shows OS credential masking, CommandArgv SHA-256 proposals, and round-trip resumption via events.json; bottom shows 4-tier pacing and 10/10 hq outbox eval metrics.',
    out
  );
}

// Diagram 4: Real-World Telemetry Graph Across 1.51B Tokens (./bin/hq obs)
function telemetryGraph(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '真实账单说话：15.1 亿 Token 实测中，全天候后台任务仅占 0.41% 配额'
    : 'Real Numbers Across 1.51B Tokens: Always-On Runs Used Just 0.41% of Quota';
  let out = text(28, 44, title, zh ? 19.5 : 17.8, ink, 700);
  out += text(
    28,
    70,
    zh
      ? '通过 ./bin/hq obs 统计本机 186 段真实会话（31,296 步，全局前缀缓存命中率 92.0%）'
      : 'Measured via ./bin/hq obs across 186 live sessions (31,296 steps · 92.0% overall prefix-cache hit)',
    zh ? 13.8 : 13.2,
    muted
  );

  // Top Card: Horizontal Bar Chart — Share of Workspace Quota by Session Role (y=90..356)
  out += rect(26, 90, 668, 266, '#ffffff', 14, `stroke="${slateStroke}" stroke-width="1.8"`);
  out += text(
    44,
    118,
    zh
      ? 'A. 配额到底花哪儿了？（按会话角色统计配额占比与前缀缓存命中率）'
      : 'A. Where Does Quota Actually Go? (Share of Workspace Quota & Cache Hit Rate)',
    14,
    ink,
    700
  );

  // X-axis subtle gridlines (0%, 25%, 50%, 75%) starting at x=212, scale: 80% = 304px (3.8px per 1%)
  const barX = 214;
  [0, 25, 50, 75].forEach(pct => {
    const gx = barX + Math.round(pct * 3.8);
    out += line(gx, 132, gx, 326, '#e2e8f0', 1, 'stroke-dasharray="3 3"');
    out += text(gx, 344, `${pct}%`, 10.5, muted, 500, 'text-anchor="middle"');
  });

  const bars = zh
    ? [
        {
          label: '深度任务会话',
          sub: '33 个独立分支 (13,631 步)',
          pct: 75.63,
          fill: purple,
          stat: '75.6% · 7.69 亿总 Token（91.5% 缓存）',
          statCol: ink
        },
        {
          label: '受托后台子代理',
          sub: '130 个并行小工 (14,484 步)',
          pct: 19.79,
          fill: teal,
          stat: '19.8% · 5.50 亿总 Token（94.5% 缓存）',
          statCol: teal
        },
        {
          label: '[HQ] 前台总控',
          sub: '1 个置顶主窗口 (586 轮)',
          pct: 4.17,
          fill: '#64748b',
          stat: '4.2% · 1.81 亿总 Token（86.6% 缓存）',
          statCol: muted
        },
        {
          label: '全天候 [Auto] 巡检',
          sub: '22 次自动唤醒 (351 步)',
          pct: 0.41,
          fill: amber,
          stat: '仅 0.41%！共 673 万（均值 ~45k 新输入/次）',
          statCol: amber,
          highlight: true
        }
      ]
    : [
        {
          label: 'Deep Task Threads',
          sub: '33 isolated threads (13,631 steps)',
          pct: 75.63,
          fill: purple,
          stat: '75.6% · 769.1M gross (91.5% cache)',
          statCol: ink
        },
        {
          label: 'Delegated Subagents',
          sub: '130 workers (14,484 steps)',
          pct: 19.79,
          fill: teal,
          stat: '19.8% · 549.8M gross (94.5% cache)',
          statCol: teal
        },
        {
          label: '[HQ] Front Desk',
          sub: '1 pinned chat (586 turns)',
          pct: 4.17,
          fill: '#64748b',
          stat: '4.2% · 181.4M gross (86.6% cache)',
          statCol: muted
        },
        {
          label: 'Always-On [Auto]',
          sub: '22 unattended runs (351 steps)',
          pct: 0.41,
          fill: amber,
          stat: 'Just 0.41%! · 6.7M gross (~45k fresh/run)',
          statCol: amber,
          highlight: true
        }
      ];

  bars.forEach((b, idx) => {
    const ry = 138 + idx * 48;
    if (b.highlight) {
      out += rect(36, ry - 4, 646, 42, amberBg, 8, `stroke="${amberStroke}" stroke-width="1.4"`);
    }
    out += text(44, ry + 13, b.label, 12.2, b.highlight ? amber : ink, 700);
    out += text(44, ry + 29, b.sub, 10.6, muted, 500);

    const bw = Math.max(5, Math.round(b.pct * 3.8));
    out += rect(barX, ry + 4, bw, 24, b.fill, 5);

    const labelX = barX + bw + 10;
    if (b.pct > 55) {
      // Put percentage inside the wide bar and token details neatly inside/above or compactly right
      out += text(barX + 12, ry + 21, zh ? '75.6% 配额（7.69 亿总 Token · 91.5% 缓存命中）' : '75.6% quota (769.1M gross · 91.5% cache)', 11.4, '#ffffff', 700);
    } else {
      out += text(labelX, ry + 21, b.stat, 11.5, b.statCol, b.highlight ? 700 : 600);
    }
  });

  // Bottom Card: 3-Stage Proactive Funnel Explaining the 0.41% Footprint (y=370..568)
  out += rect(26, 370, 668, 198, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += text(
    44,
    398,
    zh
      ? 'B. 为什么 24 小时挂着几乎不费钱？三层漏斗把无效唤醒挡在门外'
      : 'B. Why Leaving It On Costs Almost Nothing: The 3-Stage Wakeup Funnel',
    14,
    teal,
    700
  );

  const funnel = zh
    ? [
        [
          '第 1 关：外壳哈希预检',
          '23 次无变化轮询',
          '0 Token 直接跳过',
          '未变时不拉起任何模型会话',
          purpleBg,
          purpleStroke,
          purple
        ],
        [
          '第 2 关：事件队列合批',
          '59 条真实触发入队',
          '合并为 22 次运行',
          '压缩 2.7 倍唤醒，崩溃 0 丢件',
          tealBg,
          tealStroke,
          teal
        ],
        [
          '第 3 关：审批与防吵闹',
          '47 次人工哈希拍板',
          '10/10 评测零误报',
          '9 次拒绝自动回流原会话改稿',
          amberBg,
          amberStroke,
          amber
        ]
      ]
    : [
        [
          'Stage 1: Shell Prechecks',
          '23 unchanged polls',
          '0 LLM Tokens',
          'Stopped at 15s hash check',
          purpleBg,
          purpleStroke,
          purple
        ],
        [
          'Stage 2: Inbox Batching',
          '59 real events queued',
          '-> 22 [Auto] runs',
          '2.7x fewer wakeups · 0 lost',
          tealBg,
          tealStroke,
          teal
        ],
        [
          'Stage 3: Quiet Outbox',
          '47 SHA-256 decisions',
          '0% False Pings',
          '9 rejections looped back live',
          amberBg,
          amberStroke,
          amber
        ]
      ];

  funnel.forEach(([f1, f2, fBig, f4, bg, st, col], idx) => {
    const fx = 42 + idx * 218;
    out += rect(fx, 414, 198, 136, bg, 10, `stroke="${st}" stroke-width="1.5"`);
    out += text(fx + 99, 438, f1, 12.2, col, 700, 'text-anchor="middle"');
    out += text(fx + 99, 460, f2, 11.4, ink, 600, 'text-anchor="middle"');
    out += text(fx + 99, 496, fBig, zh ? 20 : 21, col, 700, 'text-anchor="middle"');
    out += text(fx + 99, 526, f4, 10.9, muted, 500, 'text-anchor="middle"');
    if (idx < 2) {
      out += line(fx + 200, 482, fx + 216, 482, '#64748b', 2.2, 'marker-end="url(#arr)"');
    }
  });

  return svg(
    720,
    586,
    title,
    zh
      ? '通过 ./bin/hq obs 统计 186 段真实会话（15.1 亿总 Token）：深度任务占 75.6% 配额，子代理占 19.8%（94.5% 缓存命中），前台占 4.2%，而 22 次全天候自动后台运行仅占 0.41% 配额（59 条事件合并压缩 2.7 倍，23 次无变化轮询 0 Token 跳过）。'
      : 'Empirical chart from ./bin/hq obs across 186 sessions (1.51B gross tokens): deep task threads used 75.6% of quota, subagents 19.8% (94.5% cache hit), Front Desk 4.2%, and all 22 unattended [Auto] always-on runs combined used just 0.41% of quota.',
    out
  );
}

// Cover Card (1200x630)
function cover(lang) {
  const zh = lang === 'zh';
  let out = text(
    64,
    78,
    zh
      ? '开源全天候个人助理实践 · github.com/zjshen14/agy-hq'
      : 'Open-Source Local Agent OS · github.com/zjshen14/agy-hq',
    24,
    purple,
    600
  );
  out += text(
    64,
    152,
    zh ? '好用的全天候 Agent，99% 时间都在睡觉' : "Your 'Always-On' Agent Should Sleep",
    zh ? 47 : 49,
    ink,
    700
  );
  out += text(
    64,
    220,
    zh ? '把 Anthropic 五大原语搬进你自己的电脑' : '99% of the Time: 5 Primitives, Built Locally',
    zh ? 44 : 43,
    ink,
    700
  );

  out += rect(64, 276, 344, 246, '#ffffff', 20, `stroke="${purpleStroke}" stroke-width="2"`);
  out += rect(428, 276, 344, 246, '#ffffff', 20, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(792, 276, 344, 246, '#ffffff', 20, `stroke="${amberStroke}" stroke-width="2"`);

  out += text(92, 330, zh ? '无需数据库也不断档' : 'No Postgres Required', 21, muted, 600);
  out += text(92, 410, zh ? '0 Token 巡检' : '0-Token Polls', zh ? 38 : 37, purple, 700);
  out += text(92, 470, zh ? '本地文件队列 + Agent 自设闹钟' : 'Local event queue + self-set timers', 16, muted);

  out += text(456, 330, zh ? '省缓存且不重复唠叨' : 'Smart Memory, No Nagging', 21, muted, 600);
  out += text(456, 410, zh ? '防重与改稿闭环' : 'Zero Repeat', zh ? 36 : 38, teal, 700);
  out += text(456, 470, zh ? '记住说过的话 + 拒绝意见回流重拟' : 'Anti-repeat log + round-trip approvals', 15.5, muted);

  out += text(820, 330, zh ? '15.1 亿真实 Token 实测' : '1.51B-Token Live Audit', 21, muted, 600);
  out += text(820, 410, zh ? '仅占 0.41%' : '0.41% Quota', zh ? 38 : 38, amber, 700);
  out += text(820, 470, zh ? '全天候后台巡检总消耗占比 (hq obs)' : 'Total background auto-run spend', 15.5, muted);

  out += text(
    64,
    584,
    zh
      ? '零外部依赖 Go 单文件 · 一行 ./scripts/bootstrap.sh --demo 60 秒上手 → github.com/zjshen14/agy-hq'
      : 'Zero external Go deps · Try in 60s (--demo) at github.com/zjshen14/agy-hq (Apache 2.0)',
    21.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh
      ? '真正好用的全天候 Agent，99% 的时间都在睡觉：把 Anthropic 的五大原语搬进你自己的电脑'
      : 'Your Always-On Agent Should Sleep 99% of the Time: Building Anthropic’s 5 Primitives Locally',
    zh
      ? '15.1 亿真实 Token 实测全天候后台仅占 0.41% 配额：用零依赖 Go 工具 agy-hq 在本地落地事件队列、自设闹钟、防重记忆与审批闭环。'
      : '1.51B real tokens audited (0.41% background spend): how agy-hq runs event queues, follow-up timers, anti-repeat memory, and round-trip approvals locally.',
    out,
    '#f4f0e8'
  );
}

fs.mkdirSync('public/diagrams', { recursive: true });
fs.mkdirSync('public/images', { recursive: true });

for (const lang of ['en', 'zh']) {
  fs.writeFileSync(`public/diagrams/always-on-cycle-${lang}.svg`, cycleComparison(lang));
  fs.writeFileSync(`public/diagrams/always-on-memory-prefix-${lang}.svg`, memoryPrefix(lang));
  fs.writeFileSync(`public/diagrams/always-on-permissions-outbox-${lang}.svg`, permissionsAndOutbox(lang));
  fs.writeFileSync(`public/diagrams/always-on-telemetry-${lang}.svg`, telemetryGraph(lang));
  fs.writeFileSync(`public/images/always-on-agents-local-first-${lang}.svg`, cover(lang));
}

console.log('Generated eight bilingual always-on-agents diagrams and two share-cover SVGs.');
