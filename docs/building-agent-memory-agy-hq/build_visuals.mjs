// Native bilingual SVG diagrams and share covers for building-agent-memory-agy-hq.
// Run from the blogs repo root: node docs/building-agent-memory-agy-hq/build_visuals.mjs
import fs from 'node:fs';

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

const text = (x, y, v, size = 16, fill = ink, weight = 400, more = '') =>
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
    <marker id="arr-coral" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${coral}"/>
    </marker>
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: 5 Major Labs + Local-First agy-hq Comparison Matrix
function memoryLandscape(lang) {
  const zh = lang === 'zh';
  const W = 720;
  const H = 550;
  let out = text(
    22,
    42,
    zh
      ? '主流 Agent 记忆路线对比：五大流派与本地 agy-hq 的取舍'
      : 'Agent Memory Landscape: 5 Major Labs & Our Local Setup',
    zh ? 19.5 : 19,
    ink,
    700
  );
  out += text(
    22,
    66,
    zh
      ? '拆解 Anthropic、OpenAI、xAI、Meta、Google 的设计思路，以及单人本地 agy-hq 的共识与取舍'
      : 'How Anthropic, OpenAI, xAI, Meta, and Google compare—and where our local-first agy-hq setup fits',
    zh ? 13.0 : 12.8,
    muted
  );

  // Label(18, w=102), 5 labs(w=90, gap=5: 126..596), dashed divider at x=604, agy-hq(x=612, w=94)
  const cols = zh
    ? [
        { name: 'Anthropic', sub: 'Claude Code', x: 126, w: 90, hl: false },
        { name: 'OpenAI', sub: 'dots', x: 221, w: 90, hl: false },
        { name: 'xAI', sub: 'Grok Bot/Build', x: 316, w: 90, hl: false },
        { name: 'Meta', sub: 'Muse', x: 411, w: 90, hl: false },
        { name: 'Google', sub: 'Gemini', x: 506, w: 90, hl: false },
        { name: 'agy-hq', sub: '本地自建', x: 612, w: 94, hl: true }
      ]
    : [
        { name: 'Anthropic', sub: 'Claude Code', x: 126, w: 90, hl: false },
        { name: 'OpenAI', sub: 'dots', x: 221, w: 90, hl: false },
        { name: 'xAI', sub: 'Grok Bot/Build', x: 316, w: 90, hl: false },
        { name: 'Meta', sub: 'Muse', x: 411, w: 90, hl: false },
        { name: 'Google', sub: 'Gemini', x: 506, w: 90, hl: false },
        { name: 'agy-hq', sub: 'Our Local Take', x: 612, w: 94, hl: true }
      ];

  // Header row (y=84..128)
  out += rect(18, 84, 102, 44, slateBg, 8, `stroke="${slateStroke}"`);
  out += text(69, 111, zh ? '设计维度' : 'Design Axis', 12.5, ink, 700, 'text-anchor="middle"');

  // Subtle vertical dashed divider separating the 5 major labs from our local setup
  out += line(604, 84, 604, 510, '#94a3b8', 1.4, 'stroke-dasharray="4 4"');

  cols.forEach(c => {
    out += rect(
      c.x,
      84,
      c.w,
      44,
      c.hl ? tealBg : '#ffffff',
      8,
      `stroke="${c.hl ? teal : slateStroke}" stroke-width="${c.hl ? 2 : 1.2}"`
    );
    out += text(c.x + c.w / 2, 103, c.name, 12.4, c.hl ? teal : ink, 700, 'text-anchor="middle"');
    out += text(c.x + c.w / 2, 119, c.sub, 10.0, c.hl ? teal : muted, 500, 'text-anchor="middle"');
  });

  // Pill tone helpers: good (teal), mid (amber), warn (coral), neutral (slate), accent (purple)
  const tones = {
    good: [tealBg, tealStroke, teal],
    mid: [amberBg, amberStroke, amber],
    warn: [coralBg, coralStroke, coral],
    neutral: [slateBg, slateStroke, ink],
    accent: [purpleBg, purpleStroke, purple]
  };

  const rows = zh
    ? [
        {
          axis: ['存储位置', '数据归属'],
          cells: [
            ['本地 / 云端', 'Markdown', 'good'],
            ['云端', 'MicroVM', 'neutral'],
            ['云端 + 本地', '~/.grok', 'mid'],
            ['云端 VM', 'DB + 向量', 'neutral'],
            ['云端 + 本地', 'GEMINI.md', 'mid'],
            ['100% 本地', 'Git 私有库', 'good']
          ]
        },
        {
          axis: ['透明与删除', 'Glass-Box'],
          cells: [
            ['高 (Code)', '文件可见', 'good'],
            ['黑盒不可删', '需删整个 Dot', 'warn'],
            ['中高', '分角色/本地', 'mid'],
            ['高', 'MEMORY+forget', 'good'],
            ['高', '卡片+临时窗', 'good'],
            ['100% 透明', '级联 forget', 'good']
          ]
        },
        {
          axis: ['作用域隔离', '防串味'],
          cells: [
            ['全局 + 仓库', '项目目录', 'mid'],
            ['全局 + 单 Dot', '按实例', 'mid'],
            ['角色通道制', '每仓独立记忆', 'accent'],
            ['全局 + Spaces', '跨渠道聚合', 'mid'],
            ['全局 + 仓库', '云端分域', 'mid'],
            ['总管 vs 专员', '1:1 仓剧本', 'good']
          ]
        },
        {
          axis: ['写入节奏', '快慢分层'],
          cells: [
            ['随手记 / 夜间', 'Dreaming', 'accent'],
            ['闲时后台', '主动预研', 'mid'],
            ['自动抽取', '随任务沉淀', 'mid'],
            ['持续环境', 'Active Mem', 'mid'],
            ['即时写入', '+ 异步压缩', 'accent'],
            ['双速写入', '人快 / 机慢', 'good']
          ]
        },
        {
          axis: ['原始日志核验', '防幻觉'],
          cells: [
            ['有', '核对 Transcript', 'good'],
            ['无', '自写笔记', 'warn'],
            ['无', '无公开核验', 'neutral'],
            ['无', '依赖摘要', 'warn'],
            ['部分', 'patch 审阅', 'mid'],
            ['有 (0 Token)', '先核再沉淀', 'good']
          ]
        },
        {
          axis: ['检索方式', '召回机制'],
          cells: [
            ['Wiki + 搜索', '61% 最优', 'good'],
            ['连接器搜索', '私有笔记', 'neutral'],
            ['SQLite/向量', '+ MCP', 'mid'],
            ['关系 + 向量', '云端索引', 'mid'],
            ['向量 + 实时', 'App 直查', 'accent'],
            ['Wiki + BM25', '纯词法 <15ms', 'mid']
          ]
        },
        {
          axis: ['外部防注入', '污染隔离'],
          cells: [
            ['执行沙箱', '无记忆污点锁', 'mid'],
            ['后台扫邮件', '注入风险高', 'warn'],
            ['代理 + 审批', '凭证隔离', 'mid'],
            ['安全过滤', '曾曝 PII 泄露', 'warn'],
            ['DLP + 确认', '权限卡', 'mid'],
            ['单调污点锁', '0 读写隔离', 'good']
          ]
        }
      ]
    : [
        {
          axis: ['Residency', 'Ownership'],
          cells: [
            ['Local / Cloud', 'Markdown', 'good'],
            ['Cloud', 'MicroVM', 'neutral'],
            ['Cloud + Local', '~/.grok', 'mid'],
            ['Cloud VM', 'DB + Vector', 'neutral'],
            ['Cloud + Local', 'GEMINI.md', 'mid'],
            ['100% Local', 'Git Vault', 'good']
          ]
        },
        {
          axis: ['Inspect &', 'Forget'],
          cells: [
            ['High (Code)', 'Editable MD', 'good'],
            ['Black Box', 'Wipe full Dot', 'warn'],
            ['Med-High', 'Per-bot / local', 'mid'],
            ['High', 'MD + forget', 'good'],
            ['High', 'Cards + Temp', 'good'],
            ['Glass-Box', 'Cascade forget', 'good']
          ]
        },
        {
          axis: ['Scoping', 'Isolation'],
          cells: [
            ['Global + Repo', 'Project dirs', 'mid'],
            ['Global + Dot', 'Per instance', 'mid'],
            ['Role Lanes', 'Per-repo mem', 'accent'],
            ['Account-wide', '+ Spaces', 'mid'],
            ['Global + Repo', 'Scoped cloud', 'mid'],
            ['Chief vs Lane', '1:1 Playbook', 'good']
          ]
        },
        {
          axis: ['Write Speed', 'Sync vs Async'],
          cells: [
            ['In-turn or', 'Dreaming', 'accent'],
            ['Idle scans', 'Proactive', 'mid'],
            ['Auto extract', 'On turns', 'mid'],
            ['Continuous', 'Active Mem', 'mid'],
            ['Instant save', '+ async delta', 'accent'],
            ['Dual-Speed', 'Human / Night', 'good']
          ]
        },
        {
          axis: ['Ground-Truth', 'Verification'],
          cells: [
            ['Yes', 'vs Transcript', 'good'],
            ['No', 'Self-notes', 'warn'],
            ['No', 'Unverified', 'neutral'],
            ['No', 'Summary-only', 'warn'],
            ['Partial', 'Patch review', 'mid'],
            ['Yes (0-tok)', 'Verify first', 'good']
          ]
        },
        {
          axis: ['Retrieval', 'Recall'],
          cells: [
            ['Wiki + Search', '61% best', 'good'],
            ['Connectors', '+ Priv notes', 'neutral'],
            ['SQLite/Vec', '+ MCP', 'mid'],
            ['DB + Vector', 'Cloud index', 'mid'],
            ['Vector + Live', 'App Grounding', 'accent'],
            ['Wiki + BM25', 'Lexical <15ms', 'mid']
          ]
        },
        {
          axis: ['Untrusted', 'Input Safety'],
          cells: [
            ['Exec sandbox', 'No mem taint', 'mid'],
            ['Email scans', 'Injection risk', 'warn'],
            ['Proxy + gate', 'Cred vault', 'mid'],
            ['Safety filter', 'PII leak risk', 'warn'],
            ['DLP + cards', 'Confirmations', 'mid'],
            ['Taint Lock', '0B mem R/W', 'good']
          ]
        }
      ];

  rows.forEach((row, rIdx) => {
    const y = 136 + rIdx * 54;
    out += rect(18, y, 102, 48, '#ffffff', 8, `stroke="${slateStroke}"`);
    out += text(69, y + 21, row.axis[0], 11.6, ink, 700, 'text-anchor="middle"');
    out += text(69, y + 37, row.axis[1], 10.0, muted, 500, 'text-anchor="middle"');

    row.cells.forEach(([l1, l2, tone], cIdx) => {
      const c = cols[cIdx];
      const [bg, st, fg] = tones[tone];
      const sw = c.hl ? 1.8 : 1.1;
      out += rect(c.x, y, c.w, 48, bg, 8, `stroke="${c.hl ? (tone === 'mid' ? amberStroke : teal) : st}" stroke-width="${sw}"`);
      out += text(c.x + c.w / 2, y + 21, l1, zh ? 11.1 : 10.9, fg, 700, 'text-anchor="middle"');
      out += text(c.x + c.w / 2, y + 37, l2, zh ? 9.7 : 9.5, muted, 500, 'text-anchor="middle"');
    });
  });

  // Footer note (y=520..542)
  out += rect(18, 518, 688, 22, slateBg, 6);
  out += text(
    362,
    533,
    zh
      ? '注：绿色为强可控/经核验项，紫色为各家标志性设计，黄色为折中取舍，红色为公开报道过的黑盒或安全隐患。'
      : 'Teal = strong local/verified guarantee · Purple = standout lab pattern · Amber = trade-off · Coral = known black-box/safety trap',
    10.4,
    muted,
    500,
    'text-anchor="middle"'
  );

  return svg(
    W,
    H,
    zh ? '五大主流 Agent 记忆路线与本地 agy-hq 对比矩阵' : 'Agent Memory Landscape: 5 Major Labs and Local agy-hq',
    zh
      ? '从数据归属、透明删除、作用域隔离、写入节奏、原始日志核验、检索方式与防注入七个维度对比 Anthropic、OpenAI、xAI、Meta、Google 与本地自建 agy-hq。'
      : 'Comparison of Anthropic, OpenAI dots, xAI Grok, Meta Muse, and Google Gemini alongside our local-first agy-hq setup across 7 memory axes.',
    out
  );
}

// Diagram 2: 4-Layer Local Vault & Role-Aware Startup Context
function fourLayerArchitecture(lang) {
  const zh = lang === 'zh';
  const W = 720;
  const H = 565;

  let out = text(
    26,
    42,
    zh
      ? 'agy-hq 四层本地记忆栈：单一事实来源 + 按角色配额注入'
      : 'agy-hq 4-Layer Local Memory: Single Source of Truth + Role Budgets',
    zh ? 19.5 : 18.5,
    ink,
    700
  );
  out += text(
    26,
    66,
    zh
      ? '零外部数据库，纯 Markdown + JSONL；每类记忆只归属一个权威文件，彻底杜绝重复注入与串味'
      : 'Zero databases, plain Markdown + JSONL; every fact has one canonical home and role-scoped loading',
    zh ? 13.4 : 13.0,
    muted
  );

  // Layer 1 (Top): Role-Aware Startup Injection (y=84..210)
  out += rect(20, 84, 680, 128, tealBg, 12, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += text(
    34,
    107,
    zh ? '第 1 层 · 按角色分流启动注入 (<10ms，硬性行数 + 字节双上限)' : 'Layer 1 · Role-Aware Startup Injection (<10ms, Line + Byte Caps)',
    13.5,
    teal,
    700
  );

  const roles = zh
    ? [
        ['主前台 (Chief of Staff)', '<= 12 KB', 'USER.md + 优先事项 (<=40行)', '主题索引 + 跨领域事实 (<=3/类)', '0 字节仓库剧本 (不混代码细节)', '#ffffff', tealStroke, teal],
        ['专职任务 / 后台子代理', '<= 4.8 KB', '直接跳过个人 MEMORY.md', '仅载入本仓 1:1 Active Playbook', '仅载入本域事实 + 置顶铁律', '#ffffff', purpleStroke, purple],
        ['外部污染会话 (Tainted)', '<= 800 B', '读过外部邮件/附件即锁死', '0 字节私有记忆读取', '0 字节持久记忆写入 (防投毒)', coralBg, coralStroke, coral]
      ]
    : [
        ['Main Front Desk', '<= 12 KB', 'USER.md + Priorities (<=40L)', 'Topic Index + <=3 facts/topic', '0 B repo playbooks (high-level)', '#ffffff', tealStroke, teal],
        ['Scoped Subagent', '<= 4.8 KB', 'Omits personal MEMORY.md', 'ONLY 1:1 repo Active Playbook', 'Scoped facts + pinned rules', '#ffffff', purpleStroke, purple],
        ['Tainted Session', '<= 800 B', 'Triggered by untrusted inbox', '0 bytes of Vault memory read', '0 bytes of memory written', coralBg, coralStroke, coral]
      ];

  roles.forEach(([title, cap, b1, b2, b3, bg, st, col], i) => {
    const rx = 32 + i * 221;
    out += rect(rx, 118, 212, 84, bg, 8, `stroke="${st}" stroke-width="1.3"`);
    out += text(rx + 10, 136, title, 11.4, col, 700);
    out += text(rx + 202, 136, cap, 10.2, muted, 700, 'text-anchor="end"');
    out += text(rx + 10, 155, '• ' + b1, 9.8, ink, 500);
    out += text(rx + 10, 172, '• ' + b2, 9.8, ink, 500);
    out += text(rx + 10, 189, '• ' + b3, 9.8, muted, 500);
  });

  // Upward arrow L2 -> L1
  out += line(360, 232, 360, 215, teal, 2.2, 'marker-end="url(#arr-teal)"');

  // Layer 2: Curated Wiki, Playbooks, Entities & BM25 Search (y=234..346)
  out += rect(20, 234, 680, 112, purpleBg, 12, `stroke="${purpleStroke}" stroke-width="1.6"`);
  out += text(
    34,
    257,
    zh ? '第 2 层 · 结构化知识层与按需检索 (Wiki + 纯 Go BM25 搜索)' : 'Layer 2 · Curated Representations & On-Demand Hybrid Retrieval',
    13.5,
    purple,
    700
  );

  const l2Boxes = zh
    ? [
        ['topics/*.md (百科)', '深研 + 顶部 Active Playbook', '每仓/领域 1:1 唯一归属'],
        ['entities/*.md (档案)', '启动 0 Token；按需 lookup', '联系人渠道偏好与历史'],
        ['skills/ & 策略覆写', '多步骤工作流与个人规则', '人类审批，后台不可私改'],
        ['hq memory search', '<15ms 纯 Go Okapi BM25', '中英分词 + 行号溯源']
      ]
    : [
        ['topics/*.md (Wiki)', 'Deep notes + Active Playbook', '1:1 playbook owner/scope'],
        ['entities/*.md', '0 idle tokens; lookup only', 'Per-person style & channel'],
        ['skills/ & Overlays', 'Workflows & policy rules', 'Human-approved only'],
        ['hq memory search', '<15ms pure-Go BM25', 'EN+CJK, line provenance']
      ];

  l2Boxes.forEach(([t, s1, s2], i) => {
    const bx = 32 + i * 166;
    out += rect(bx, 268, 158, 68, '#ffffff', 8, `stroke="${purpleStroke}" stroke-width="1.2"`);
    out += text(bx + 9, 286, t, 10.6, purple, 700);
    out += text(bx + 9, 304, s1, 9.4, ink, 500);
    out += text(bx + 9, 321, s2, 9.1, muted, 400);
  });

  // Upward arrow L3 -> L2
  out += line(360, 366, 360, 349, purple, 2.2, 'marker-end="url(#arr-purple)"');

  // Layer 3: Episodic Journals & Bi-Temporal Facts (y=368..458)
  out += rect(20, 368, 680, 90, amberBg, 12, `stroke="${amberStroke}" stroke-width="1.6"`);
  out += text(
    34,
    391,
    zh ? '第 3 层 · 零 Token 流水日志与双时态原子事实 (文件锁写入 + 自动归档)' : 'Layer 3 · Zero-Token Episodic Logs & Bi-Temporal Ledger (Atomic + Locked)',
    13.5,
    amber,
    700
  );

  const l3Boxes = zh
    ? [
        ['journal/ (每日日志)', '0 Token Stop 记录；14 天滚动归档'],
        ['facts.jsonl (原子事实)', 'scope + expires_at 自动过期 + 置顶'],
        ['progress/*.md (接力卡)', '防压缩丢进度；完结自动归档']
      ]
    : [
        ['journal/ (Turn Logs)', '0-token Stop capture; 14d archive'],
        ['facts.jsonl (Ledger)', 'scope + expires_at + pinned rules'],
        ['progress/*.md (Cards)', 'Survives compaction; auto-archives']
      ];

  l3Boxes.forEach(([t, s], i) => {
    const bx = 32 + i * 221;
    out += rect(bx, 402, 212, 46, '#ffffff', 8, `stroke="${amberStroke}" stroke-width="1.2"`);
    out += text(bx + 10, 421, t, 10.8, amber, 700);
    out += text(bx + 10, 438, s, 9.5, ink, 500);
  });

  // Upward arrow L4 -> L3
  out += line(360, 478, 360, 461, '#64748b', 2.2, 'marker-end="url(#arr)"');

  // Layer 4: Immutable Raw Ground Truth (y=480..546)
  out += rect(20, 480, 680, 66, slateBg, 12, `stroke="${slateStroke}" stroke-width="1.6"`);
  out += text(
    34,
    505,
    zh ? '第 4 层 · 不可篡改的原始事实底座 (Raw Transcripts)' : 'Layer 4 · Immutable Ground Truth (Raw Session Transcripts)',
    13.5,
    ink,
    700
  );
  out += text(
    34,
    528,
    zh
      ? '完整保留每一步用户输入、工具报错与文件改动；模型无权修改，专供夜间 Dreaming 交叉核验真伪'
      : 'Full chronological log of user corrections, tool errors, and file edits; read-only audit trail for nightly verification',
    11.5,
    muted,
    500
  );

  return svg(
    W,
    H,
    zh ? 'agy-hq 四层本地记忆架构图' : 'agy-hq 4-Layer Local Memory Architecture',
    zh
      ? '展示第 4 层原始记录、第 3 层回合日志与双时态事实、第 2 层知识百科与 BM25 搜索、以及第 1 层按角色配额注入与污点隔离。'
      : 'Four-layer local memory stack from immutable transcripts to episodic logs, curated wiki + BM25 search, and role-aware startup budgets.',
    out
  );
}

// Diagram 3: Dual-Speed Write Path, Negative Guardrail Paradox & Taint Quarantine
function dualSpeedAndSafety(lang) {
  const zh = lang === 'zh';
  const W = 720;
  const H = 475;

  let out = text(
    26,
    42,
    zh
      ? '双速写入闭环：人类规则秒级生效，Agent 经验经核验再沉淀'
      : 'Dual-Speed Memory Loop: Instant Human Truth, Verified Agent Experience',
    zh ? 19.5 : 18.2,
    ink,
    700
  );
  out += text(
    26,
    66,
    zh
      ? '同时避开“等半夜才记住用户纠正”的延迟，与“任务中途瞎写幻觉笔记”的污染'
      : 'Solves both stale-until-midnight user edits and noisy mid-task self-summaries—with strict taint gates',
    zh ? 13.4 : 13.0,
    muted
  );

  // Left Track: Fast Path (Human Truth) (x=20, w=330, y=86..298)
  out += rect(20, 86, 330, 212, tealBg, 12, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += text(
    36,
    111,
    zh ? '快通道 · 人类直接口述 (0 秒跨会话生效)' : 'Fast Path · Human Truth (0s Cross-Tab)',
    13.5,
    teal,
    700
  );

  const fastSteps = zh
    ? [
        ['1. 自然语言说出偏好或纠正', '“以后 X 回复别放链接，语气像真人聊天”'],
        ['2. 毫秒级静默写入 facts.jsonl', '带 verified=true + 时间戳 + scope + 过期时间'],
        ['3. 新事实自动覆盖旧摘要', '所有平行标签页立即可见，不用等半夜整理']
      ]
    : [
        ['1. User states a rule in plain chat', '"Keep X replies casual; no link in post 1"'],
        ['2. Silent <5ms write to facts.jsonl', 'Stamped verified=true + valid_from + scope/TTL'],
        ['3. Newer fact overrides older prose', 'Visible across all tabs immediately (0s delay)']
      ];

  fastSteps.forEach(([h, s], i) => {
    const sy = 124 + i * 56;
    out += rect(34, sy, 302, 46, '#ffffff', 8, `stroke="${tealStroke}" stroke-width="1.2"`);
    out += text(44, sy + 19, h, 11.4, ink, 700);
    out += text(44, sy + 36, s, 10.0, muted, 500);
    if (i < 2) {
      out += line(185, sy + 47, 185, sy + 55, teal, 2, 'marker-end="url(#arr-teal)"');
    }
  });

  // Right Track: Slow Path (Agent Experience) (x=370, w=330, y=86..298)
  out += rect(370, 86, 330, 212, purpleBg, 12, `stroke="${purpleStroke}" stroke-width="1.8"`);
  out += text(
    386,
    111,
    zh ? '慢通道 · Agent 经验 (夜间核验 Dreaming)' : 'Slow Path · Verified Dreaming (Nightly)',
    13.2,
    purple,
    700
  );

  const slowSteps = zh
    ? [
        ['1. 回合结束 0 Token 记账 + 空闲跳过', '没新活动时 precheck 输出空，0 Token 休眠'],
        ['2. 核对原始 Transcript (破除幻觉陷阱)', '比对真实报错与用户打回记录，不轻信自报喜讯'],
        ['3. 注入“拒绝负约束”后写入 Wiki', '用户拒过的提案绝不重提；提交成功才推进游标']
      ]
    : [
        ['1. 0-token Stop log + idle pre-check', 'Quiet nights emit 0 bytes -> 0 LLM tokens spent'],
        ['2. Verify against raw transcript', 'Checks real tool errors & user corrections first'],
        ['3. Feed rejected proposals as guardrails', 'Never re-encodes rejected rules; commits safely']
      ];

  slowSteps.forEach(([h, s], i) => {
    const sy = 124 + i * 56;
    out += rect(384, sy, 302, 46, '#ffffff', 8, `stroke="${purpleStroke}" stroke-width="1.2"`);
    out += text(394, sy + 19, h, 11.4, ink, 700);
    out += text(394, sy + 36, s, 10.0, muted, 500);
    if (i < 2) {
      out += line(535, sy + 47, 535, sy + 55, purple, 2, 'marker-end="url(#arr-purple)"');
    }
  });

  // Bottom Left Callout: Negative Guardrail Paradox (x=20, w=330, y=314..456)
  out += rect(20, 314, 330, 142, amberBg, 12, `stroke="${amberStroke}" stroke-width="1.6"`);
  out += text(
    36,
    339,
    zh ? '负向护栏悖论：为何弃用“命中衰减”？' : 'The Negative Guardrail Paradox',
    12.8,
    amber,
    700
  );
  out += rect(34, 351, 302, 92, '#ffffff', 8, `stroke="${amberStroke}"`);
  out += text(44, 372, zh ? '规则：“开盘 15 分钟内绝不挂市价单”' : 'Rule: "Never place market orders at open"', 11.0, ink, 700);
  out += text(44, 392, zh ? '• Agent 完美遵守 -> 输出文本里 0 次出现该词' : '• Agent obeys perfectly -> 0 keyword hits in output', 10.2, coral, 600);
  out += text(44, 411, zh ? '• 计数器误判“没用” -> 自动删掉最关键护栏！' : '• Naive counter thinks "unused" -> demotes safety rule!', 10.2, coral, 600);
  out += text(44, 431, zh ? '解法：改用确定性 作用域 + 置顶 + 到期时间 排序' : 'Fix: deterministic Scope + Pinned + Expiry sorting', 10.3, teal, 700);

  // Bottom Right Callout: Taint Quarantine + Forget (x=370, w=330, y=314..456)
  out += rect(370, 314, 330, 142, coralBg, 12, `stroke="${coralStroke}" stroke-width="1.6"`);
  out += text(
    386,
    339,
    zh ? '外部防投毒 + 彻底遗忘 (Taint & Forget)' : 'Untrusted Quarantine & Cascading Forget',
    12.5,
    coral,
    700
  );
  out += rect(384, 351, 302, 92, '#ffffff', 8, `stroke="${coralStroke}"`);
  out += text(394, 372, zh ? '• 外部邮件/附件会话自动打上 Tainted 污点锁' : '• External email/attachment locks session Tainted', 10.3, ink, 600);
  out += text(394, 392, zh ? '• 污点态禁止任何记忆读写，防间接提示词注入' : '• Blocks all memory R/W to stop indirect injection', 10.3, ink, 500);
  out += text(394, 412, zh ? '• --ephemeral 临时脑暴不进夜间整理' : '• --ephemeral scratch chats skip nightly dreaming', 10.3, ink, 500);
  out += text(394, 432, zh ? '• hq memory forget 跨事实/百科/归档彻底抹除' : '• hq memory forget scrubs facts, wiki & archives', 10.3, teal, 700);

  return svg(
    W,
    H,
    zh ? '双速记忆写入、负向护栏悖论与污点隔离图' : 'Dual-Speed Memory Writes, Negative Guardrail Paradox & Taint Isolation',
    zh
      ? '对比人类口述的快通道与夜间核验的慢通道，并说明负向护栏悖论与外部污点隔离机制。'
      : 'Fast human-truth writes vs. transcript-verified nightly dreaming, plus why hit-count decay breaks negative rules and how taint isolation blocks injection.',
    out
  );
}

// Share Cover (1200x630)
function cover(lang) {
  const zh = lang === 'zh';
  let out = rect(64, 56, zh ? 322 : 332, 42, tealBg, 21, `stroke="${tealStroke}" stroke-width="1.5"`);
  out += text(
    84,
    83,
    zh ? 'AGY-HQ 实践笔记 · 四层本地 Agent 记忆' : 'AGY-HQ NOTES · LOCAL AGENT MEMORY',
    14.5,
    teal,
    700
  );

  out += text(
    64,
    162,
    zh ? '不装向量库，如何做好 Agent 记忆？' : 'Agent Memory Without a Vector DB:',
    zh ? 46 : 44,
    ink,
    700
  );
  out += text(
    64,
    220,
    zh ? '四层本地实践与五大流派的共识和取舍' : '4 Local Layers & 5 Industry Patterns',
    zh ? 42 : 42,
    ink,
    700
  );

  out += rect(64, 276, 344, 246, '#ffffff', 20, `stroke="${purpleStroke}" stroke-width="2"`);
  out += rect(428, 276, 344, 246, '#ffffff', 20, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(792, 276, 344, 246, '#ffffff', 20, `stroke="${amberStroke}" stroke-width="2"`);

  out += text(92, 330, zh ? '按角色隔离、不串味' : 'Role-Scoped Budgets', 21, muted, 600);
  out += text(92, 408, zh ? '总管 vs 专员' : 'Chief vs. Lane', zh ? 38 : 37, purple, 700);
  out += text(92, 468, zh ? '主聊看全局，子代理只载本仓剧本' : 'Front Desk broad; workers scoped 1:1', 15.5, muted);

  out += text(456, 330, zh ? '人快机慢、先核再记' : 'Dual-Speed & Verified', 21, muted, 600);
  out += text(456, 408, zh ? '0 秒生效 + 核验' : '0s + Dreaming', zh ? 36 : 37, teal, 700);
  out += text(456, 468, zh ? '人类口述秒生效，夜间核对原始日志' : 'Instant user rules + transcript audit', 15.5, muted);

  out += text(820, 330, zh ? '纯文本透明可控' : 'Glass-Box & Safe', 21, muted, 600);
  out += text(820, 408, zh ? 'Wiki + BM25' : 'Wiki + BM25', 38, amber, 700);
  out += text(820, 468, zh ? '<15ms 纯 Go 检索 + 污点锁 + 真遗忘' : '<15ms pure Go + taint lock + forget', 15.5, muted);

  out += text(
    64,
    584,
    zh
      ? '对照 Anthropic · OpenAI · xAI · Meta · Google · 开源 → github.com/zjshen14/agy-hq'
      : 'Anthropic · OpenAI · xAI · Meta · Google · Open-source → github.com/zjshen14/agy-hq',
    20.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh ? '不装向量库，如何做好 Agent 记忆？四层本地实践与五大流派的共识和取舍' : 'How We Built Agent Memory Without a Vector Database (4 Local Layers & 5 Industry Patterns)',
    zh
      ? '拆解 Anthropic、OpenAI、xAI、Meta、Google 的 Agent 记忆思路，以及本地开源 agy-hq 的共识与取舍。'
      : 'Comparing agent memory across Anthropic, OpenAI, xAI, Meta, and Google alongside our local-first setup in agy-hq.',
    out,
    '#f4f0e8'
  );
}

fs.mkdirSync('public/diagrams', { recursive: true });
fs.mkdirSync('public/images', { recursive: true });

for (const lang of ['en', 'zh']) {
  fs.writeFileSync(`public/diagrams/agent-memory-landscape-${lang}.svg`, memoryLandscape(lang));
  fs.writeFileSync(`public/diagrams/agent-memory-4layer-${lang}.svg`, fourLayerArchitecture(lang));
  fs.writeFileSync(`public/diagrams/agent-memory-dual-speed-${lang}.svg`, dualSpeedAndSafety(lang));
  fs.writeFileSync(`public/images/building-agent-memory-agy-hq-${lang}.svg`, cover(lang));
}

console.log('Generated six bilingual agent-memory diagrams and two share-cover SVGs.');
