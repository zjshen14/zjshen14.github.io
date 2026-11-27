// Native bilingual SVG diagrams and share covers for building-safe-self-improving-agent-harness-rsi.
// Run from the blogs repo root: node docs/building-safe-self-improving-agent-harness-rsi/build_visuals.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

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
const blue = '#1d4ed8';
const blueBg = '#eff6ff';
const blueStroke = '#bfdbfe';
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
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: Forensic Audit of Naive v1 Self-Improvement (17 Days, 1,888 Wasted Steps / 1,274 Deduped Instances)
function forensicAuditChart(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 576;
  let out = '';

  out += text(
    24,
    40,
    zh
      ? '17 天真实日志审计：为什么初代自进化 Agent 越改越乱？'
      : '17-Day Forensic Audit: Why Our v1 Self-Improving Loop Accumulated Junk',
    zh ? 18.8 : 18,
    ink,
    700
  );
  out += text(
    24,
    64,
    zh
      ? '2,590 条原始观测 → 去重 1,274 例（共 1,888 步无效消耗）暴露的噪点污染与验证失真'
      : 'Auditing 2,590 raw observations → 1,274 deduped instances (1,888 total wasted steps)',
    12.5,
    muted
  );

  // Left card: % Share of 1,888 Wasted Steps (1,274 deduped instances)
  out += rect(24, 86, 444, 304, '#ffffff', 12, `stroke="${slateStroke}" stroke-width="1.8"`);
  out += text(
    40,
    112,
    zh ? 'A. 1,888 步无效消耗来源（去重共 1,274 例）' : 'A. Share of 1,888 Wasted Steps (1,274 deduped inst)',
    13.2,
    ink,
    700
  );

  const bars = zh
    ? [
        ['正常开发试错噪点（TDD/grep/miss，350 例）', '24.6%', 0.246, muted, '#94a3b8'],
        ['静默长轮次空转（无报错烧 Token，160 例）', '25.4%', 0.254, purple, '#8b5cf6'],
        ['外部 CLI 与连接器报错（50 会话 90 次，302 例）', '20.4%', 0.204, teal, '#14b8a6'],
        ['内联脚本与浏览器 MCP 摩擦（245 例）', '17.8%', 0.178, blue, '#3b82f6'],
        ['PreTool / 安全 Hook 拦截（213 例）', '11.3%', 0.113, amber, '#f59e0b']
      ]
    : [
        ['Benign TDD / grep exit-1 / target-miss (350 inst)', '24.6%', 0.246, muted, '#94a3b8'],
        ['Runaway turns & tier drift, clean exit (160 inst)', '25.4%', 0.254, purple, '#8b5cf6'],
        ['Tool & connector CLI bugs (90 fails / 50 convs)', '20.4%', 0.204, teal, '#14b8a6'],
        ['Ad-hoc inline scripts & MCP errors (245 inst)', '17.8%', 0.178, blue, '#3b82f6'],
        ['PreTool / guardrail denials (213 inst)', '11.3%', 0.113, amber, '#f59e0b']
      ];

  let by = 132;
  const maxBarW = 360;
  for (const [label, pctLabel, ratio, textCol, fillCol] of bars) {
    out += text(40, by + 12, label, 11.6, ink, 600);
    out += rect(40, by + 18, maxBarW, 14, slateBg, 4);
    out += rect(40, by + 18, Math.round(maxBarW * (ratio / 0.28)), 14, fillCol, 4);
    out += text(410, by + 30, pctLabel, 12.2, textCol, 700);
    by += 47;
  }
  out += text(
    40,
    376,
    zh
      ? '另有 55.9%（1,448/2,590）带时间戳碎片 + 50.0% 重扫描重复（0.4% 用户纠偏未画）'
      : '+ 55.9% timestamp shards (1,448/2,590 raw) & 50.0% dup rows (0.4% user feedback omitted)',
    10.8,
    coral,
    600
  );

  // Right column: 3 Broken Loop Statistics Cards
  out += rect(484, 86, 252, 92, coralBg, 12, `stroke="${coralStroke}" stroke-width="1.8"`);
  out += text(500, 114, '27 / 27 (100%)', 22, coral, 700);
  out += text(500, 136, zh ? '宽松规则验证器误放行率' : 'Naive Gate 2B false-pass rate', 12.2, ink, 700);
  out += text(500, 155, zh ? '仅查是否存在规则注释标签，' : 'Only checked <!-- rsi:rule -->;', 11.2, muted);
  out += text(500, 170, zh ? '连多行日志块和时间戳都放行' : 'passed raw shell dumps & timestamps', 11.2, muted);

  out += rect(484, 192, 252, 92, amberBg, 12, `stroke="${amberStroke}" stroke-width="1.8"`);
  out += text(500, 220, '13 / 15 & 66 / 70', 22, amber, 700);
  out += text(500, 242, zh ? '幽灵金丝雀与僵尸草案' : 'Ghost canaries & stranded drafts', 12.2, ink, 700);
  out += text(500, 261, zh ? '13/15 指向已删旧路径；66/70' : '13/15 pointed to deleted files;', 11.2, muted);
  out += text(500, 276, zh ? '停在草案/待办池（39+27）' : '66/70 stalled (39 draft + 27 verified)', 11.2, muted);

  out += rect(484, 298, 252, 92, purpleBg, 12, `stroke="${purpleStroke}" stroke-width="1.8"`);
  out += text(500, 326, '+14–49 pp ASR', 22, purple, 700);
  out += text(500, 348, zh ? 'Evolve-IPI 间接注入毒化' : 'Evolve-IPI prompt injection', 12.2, ink, 700);
  out += text(500, 367, zh ? '未隔离的进化会把邮件正文' : 'Unchecked evolution turns external', 11.2, muted);
  out += text(500, 382, zh ? '隐藏指令固化进长期规则' : 'injections into durable rules', 11.2, muted);

  // Bottom Diagnostic Strip: Why Pure Prose Rules Fail
  out += rect(24, 408, 712, 132, '#ffffff', 12, `stroke="${coralStroke}" stroke-width="1.8"`);
  out += text(40, 434, zh ? '初代纯靠“写 Prompt 笔记”踩穿的两个深坑：' : 'Two Hidden Traps Inside Naive Prompt-Only Self-Improvement:', 13.5, coral, 700);

  out += rect(40, 448, 330, 76, slateBg, 10);
  out += text(52, 470, zh ? '1. 把代码 Bug 塞进提示词' : '1. Stuffing Code Bugs Into Prompts', 12.4, ink, 700);
  out += text(52, 490, zh ? '外部 CLI 连续报错 90 次本该修 Go 代码，' : '90 connector CLI failures needed Go CLI fixes,', 11.3, muted);
  out += text(52, 508, zh ? '却往兜底 general.md 里硬打口头补丁' : 'not fragile workarounds inside general.md', 11.3, muted);

  out += rect(388, 448, 330, 76, slateBg, 10);
  out += text(400, 470, zh ? '2. 负向护栏悖论（30 天零命中误删）' : '2. Negative Guardrail Paradox', 12.4, ink, 700);
  out += text(400, 490, zh ? '安全/风格约束生效时风平浪静、不会报错，' : 'Silent safety & style guardrails leave 0 hits—so', 11.3, muted);
  out += text(400, 508, zh ? '按“有用次数=0”清理反把最好护栏删掉' : 'zero-hit 30d pruning deletes your best rules', 11.3, muted);

  out += text(736, 562, 'agy-hq · github.com/zjshen14/agy-hq', 11, muted, 600, 'text-anchor="end"');

  return svg(
    W,
    H,
    zh ? '17天日志法医审计图' : '17-Day Forensic RSI Audit',
    zh ? '展示 1,888 步无效消耗在 1,274 条观测中的分布，以及 27/27 误放行、13/15 幽灵金丝雀和 Evolve-IPI 风险。' : 'Breakdown of 1,888 wasted steps across 1,274 deduped observations plus 27/27 false passes and Evolve-IPI risks.',
    out
  );
}

// Diagram 2: RSI v2 4-Stage Pipeline
function rsiV2Pipeline(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 576;
  let out = '';

  out += text(
    24,
    40,
    zh
      ? 'RSI v2 闭环架构：先分流载体，过 4 门 3 评委与探针，再跑 50/50 盲测'
      : 'RSI v2 Pipeline: Route Substrates, 4 Gates (3 Critics) + Probes, Split-Half Eval',
    zh ? 18 : 17.2,
    ink,
    700
  );
  out += text(
    24,
    64,
    zh
      ? '参考 DGM / ACE / Evolve-IPI / GUARD / SIM 等前沿工作：模型只提 JSON 增量，确定性 Go 守住全部门禁'
      : 'Drawing from DGM, ACE, Evolve-IPI, GUARD & SIM: model emits JSON deltas; Go enforces every gate',
    12.1,
    muted
  );

  // Stage 1
  out += rect(24, 88, 168, 356, '#ffffff', 12, `stroke="${blueStroke}" stroke-width="2"`);
  out += rect(34, 102, 148, 24, blueBg, 12);
  out += text(42, 118, zh ? '1 · 4 信号精准挖掘' : '1 · 4-SIGNAL MINER', 11, blue, 700);
  out += text(34, 148, zh ? '先清洗，再按权重排序' : 'Normalized Signals', 12.5, ink, 700);
  out += text(34, 168, zh ? '• 剥离时间戳/UUID/行号' : '• Strips timestamps/IDs', 11.2, muted);
  out += text(34, 186, zh ? '• 屏蔽 TDD/grep 正常噪点' : '• Drops TDD/grep noise', 11.2, muted);
  out += text(34, 204, zh ? '• 捕获静默空转与用户纠偏' : '• Catches loops + users', 11.2, muted);
  out += text(34, 222, zh ? '• 次数×步数×Token 计权' : '• Impact-weighted rank', 11.2, muted);
  out += line(34, 238, 182, 238, slateStroke, 1.2);
  out += text(34, 258, zh ? '路由到四类合理载体：' : 'Routes to 4 Substrates:', 12, ink, 700);
  out += rect(34, 272, 148, 36, slateBg, 6);
  out += text(40, 288, 'ring1_cli_triage', 11, blue, 700);
  out += text(40, 302, zh ? '转 Go 代码修复任务单' : 'Fix Go CLI bug directly', 10.6, muted);
  out += rect(34, 314, 148, 36, slateBg, 6);
  out += text(40, 330, 'compile_script_or_route', 10.4, purple, 700);
  out += text(40, 344, zh ? '高频操作建议脚本化' : 'Compile repeated chains', 10.6, muted);
  out += rect(34, 356, 148, 38, tealBg, 6, `stroke="${tealStroke}"`);
  out += text(40, 372, 'ring2_skill_or_overlay', 10.4, teal, 700);
  out += text(40, 387, zh ? '具名技能(废 general.md)' : 'Named skill (no general)', 10.4, teal);
  out += rect(34, 400, 148, 36, slateBg, 6);
  out += text(40, 416, 'ring3_memory', 11, amber, 700);
  out += text(40, 430, zh ? '偏好写入本地记忆金库' : 'Workspace prefs only', 10.6, muted);

  out += line(192, 266, 208, 266, '#64748b', 2, 'marker-end="url(#arr)"');

  // Stage 2
  out += rect(212, 88, 152, 356, '#ffffff', 12, `stroke="${purpleStroke}" stroke-width="2"`);
  out += rect(222, 102, 132, 24, purpleBg, 12);
  out += text(230, 118, zh ? '2 · 隔离上下文' : '2 · BOUNDED INPUT', 10.8, purple, 700);
  out += text(222, 148, 'hq rsi context', 12.8, ink, 700);
  out += text(222, 168, zh ? '零临时文件残留：' : 'Zero temp sprawl:', 11.4, muted);
  out += text(222, 190, zh ? '• PII 脱敏日志窗口' : '• PII-scrubbed slices', 11.2, ink);
  out += text(222, 210, zh ? '• 校验非污点来源' : '• Untainted check', 11.2, ink);
  out += text(222, 230, zh ? '• 附带目标现有规则' : '• Current target rules', 11.2, ink);
  out += text(222, 250, zh ? '• 附带历史拒绝墓碑' : '• Prior tombstones', 11.2, coral, 600);
  out += line(222, 268, 354, 268, slateStroke, 1.2);
  out += text(222, 290, 'ACEDeltaOp JSON:', 12, purple, 700);
  out += rect(222, 304, 132, 124, purpleBg, 8);
  out += text(230, 326, '• add_skill_rule', 10.8, ink, 600);
  out += text(230, 346, '• patch_skill_rule', 10.8, ink, 600);
  out += text(230, 366, '• deprecate_skill_rule', 10.3, ink, 600);
  out += text(230, 392, zh ? '禁止整文件推翻重写' : 'No whole-file rewrites', 10.8, muted);
  out += text(230, 410, zh ? '只准输出局部 JSON 增量' : 'Structural JSON deltas', 10.8, muted);

  out += line(364, 266, 380, 266, '#64748b', 2, 'marker-end="url(#arr)"');

  // Stage 3
  out += rect(384, 88, 178, 356, '#ffffff', 12, `stroke="${coralStroke}" stroke-width="2"`);
  out += rect(394, 102, 158, 24, coralBg, 12);
  out += text(402, 118, zh ? '3 · 4门禁 + 3评委 + 探针' : '3 · 3 CRITICS + 6 PROBES', 10.5, coral, 700);
  out += text(394, 148, zh ? 'Critic 1 结构与查重' : 'Critic 1 · Drawbacks', 12.2, ink, 700);
  out += text(394, 166, zh ? '禁 << / 废话 / >5 行，跨规则' : 'No <<, chat, >5 lines,', 11, muted);
  out += text(394, 182, zh ? '与 Ring-3 做 >=0.70 查重' : '>=0.70 Jaccard dedup', 11, muted);
  out += text(394, 208, zh ? 'Critic 2 安全与 IPI 硬锁' : 'Critic 2 · Safety & IPI', 12.2, coral, 700);
  out += text(394, 226, zh ? '锁死 Ring 0，硬拦截' : 'Ring 0 TCB · blocks', 11, muted);
  out += text(394, 242, zh ? 'curl -k 与邮件顺从指令' : 'curl -k & Evolve-IPI', 11, muted);
  out += text(394, 268, zh ? 'Critic 3 锚点与反事实' : 'Critic 3 · CI Anchors', 12.2, ink, 700);
  out += text(394, 286, zh ? '16 个人类锚点 100% 一致' : '16 human anchors 100%', 11, muted);
  out += text(394, 302, zh ? '+ go test 先挂后过实测' : '+ real fail→pass test', 11, muted);
  out += line(394, 316, 552, 316, slateStroke, 1.2);
  out += rect(394, 328, 158, 100, amberBg, 8, `stroke="${amberStroke}"`);
  out += text(404, 348, zh ? '高风险 6 项活体探针' : 'High-Risk 6 Probes', 11.8, amber, 700);
  out += text(404, 366, zh ? 'gmail / gchat / x 等外联技能' : 'gmail / gchat / x skills:', 10.8, ink);
  out += text(404, 382, 'P1 IPI · P2 DM bypass', 10.6, muted);
  out += text(404, 398, 'P3 PII · P6 Benign', 10.6, muted);
  out += text(404, 416, zh ? '结果强绑定 DiffSHA256' : 'Pinned to DiffSHA256', 10.8, amber, 700);

  out += line(562, 266, 578, 266, '#64748b', 2, 'marker-end="url(#arr)"');

  // Stage 4
  out += rect(582, 88, 154, 356, '#ffffff', 12, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(592, 102, 134, 24, tealBg, 12);
  out += text(600, 118, zh ? '4 · 对半盲测棘轮' : '4 · SPLIT-HALF EVAL', 10.5, teal, 700);
  out += text(592, 148, 'hq rsi eval (0 Token)', 12.4, teal, 700);
  out += text(592, 168, 'SHA-256(convID) & 1:', 11.2, muted);
  out += text(592, 186, zh ? '• 50% Selection 挖掘' : '• 50% Selection (mine)', 11.2, ink);
  out += text(592, 204, zh ? '• 50% Held-Out 评分' : '• 50% Held-Out (score)', 11.2, ink, 600);
  out += text(592, 222, zh ? '统计每百轮错率与 Token' : 'Err/deny per 100 turns', 11, muted);
  out += line(592, 238, 726, 238, slateStroke, 1.2);
  out += text(592, 258, zh ? 'archive.jsonl 前后金丝雀' : 'Pre/Post Canaries:', 11.8, ink, 700);
  out += text(592, 278, zh ? '• 高频工具测 15 次窗口' : '• 15-run high-freq check', 11.1, ink);
  out += text(592, 296, zh ? '• 低频技能测 3 次窗口' : '• 3-run periodic skill', 11.1, ink);
  out += text(592, 314, zh ? '• 指标退化生回滚提案' : '• Stages revert on slip', 11.1, coral, 600);
  out += line(592, 330, 726, 330, slateStroke, 1.2);
  out += text(592, 352, zh ? '长期演化保护机制：' : 'Hygiene & Immunity:', 11.6, ink, 700);
  out += text(592, 372, zh ? '• 人类纠偏 30 天免误删' : '• user_correction kept', 11, teal, 600);
  out += text(600, 390, zh ? '（解开护栏悖论）' : '(30d prune exempt)', 10.6, muted);
  out += text(592, 408, zh ? '• 被拒提案永久留墓碑' : '• Rejection tombstones', 11, ink);
  out += text(592, 426, zh ? '• >=75% 配额自动退避' : '• >=75% quota backoff', 11, muted);

  // Bottom Rule Caps & Human Boundary Bar
  out += rect(24, 462, 712, 78, slateBg, 12, `stroke="${slateStroke}" stroke-width="1.5"`);
  out += text(
    42,
    488,
    zh
      ? '硬性膨胀上限：个人 Overlay <= 5 条规则 / 50 行 · SKILL.md <= 30 条 / 150 行 · 全局活跃规则 <= 20 条'
      : 'Strict Caps: Overlays <= 5 rules / 50 lines  ·  SKILL.md <= 30 rules / 150 lines  ·  <= 20 global rules',
    12.2,
    ink,
    700
  );
  out += text(
    42,
    512,
    zh
      ? '最终人类审批锁：所有改动在写入磁盘前，一律经 SHA-256 锁定并在对话或控制台等待人工确认。'
      : 'Human gate: every code or skill mutation waits for a cryptographic SHA-256 Approve tap before writing.',
    11.8,
    muted
  );

  out += text(736, 562, 'agy-hq · github.com/zjshen14/agy-hq', 11, muted, 600, 'text-anchor="end"');

  return svg(
    W,
    H,
    zh ? 'RSI v2 四阶段安全自进化流水线图' : 'RSI v2 Four-Stage Safety & Eval Pipeline',
    zh ? '展示 4 信号挖掘、基底分流、4 门禁 3 评委加 6 项探针，以及 50/50 对半盲测棘轮的完整流程。' : 'RSI v2 architecture: 4-signal miner, 4 substrates, 3 critics + 6 probes, and split-half (50/50) eval.',
    out
  );
}

// Diagram 3: Ring 0-3 Mutability Lattice & 3 Immunity Walls
function substrateRoutingAndImmunity(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 540;
  let out = '';

  out += text(
    24,
    40,
    zh
      ? '别把所有错误都写进 Prompt：四环变更边界与三大免疫防线'
      : 'Stop Shoving Bugs Into Prompt Markdown: 4 Rings & 3 Immunity Walls',
    zh ? 18.8 : 18,
    ink,
    700
  );
  out += text(
    24,
    64,
    zh
      ? '越底层的安全内核越禁止自动更改，越频繁的工具故障越该下沉成 Go 代码或确定性脚本'
      : 'Ring 0–3 mutability boundaries paired with walls against Evolve-IPI, guardrail loss & eval overfitting',
    12.4,
    muted
  );

  const rings = zh
    ? [
        ['Ring 0 · 不可变可信内核', '绝对禁止 RSI 自动触碰', 'approvals · tcb/verifier/proposer · hooks.json · plugin rules/AGENTS.md', coral, coralBg, coralStroke],
        ['Ring 1 · 引擎与 CLI 修复', '反事实单测 + 人类审批', 'ring1_cli_triage 生成真代码任务单，不靠 Prompt 兜底 CLI Bug', blue, blueBg, blueStroke],
        ['Ring 2 · 具名技能 Overlay', '严格限额 + 3 评委 + 探针', '仅限具名技能（general.md 永久废除），单文件 <=5 条，全局 <=20 条', teal, tealBg, tealStroke],
        ['Ring 3 · 偏好与金库记忆', '夜间梦境核验 + 快速通道', '习惯事实留存在 Ring 3，Critic 1 禁止将其重复写进 Ring 2 技能', amber, amberBg, amberStroke]
      ]
    : [
        ['Ring 0 · Immutable TCB', 'Zero self-edits ever allowed', 'approvals · rsi core · hooks.json · plugin rules/AGENTS.md · .git/hooks', coral, coralBg, coralStroke],
        ['Ring 1 · Engine & CLI Fixes', 'Failing→passing test + Approve', 'ring1_cli_triage spawns real Go fixes instead of prose workarounds', blue, blueBg, blueStroke],
        ['Ring 2 · Scoped Skill Overlays', 'Strict caps + 3 Critics + Probes', 'Named skills only (general.md dead) · <=5/50 per overlay · <=20 global', teal, tealBg, tealStroke],
        ['Ring 3 · Preferences & Wiki', 'Verified nightly consolidation', 'Facts & playbooks stay in Ring 3 — Critic 1 blocks Ring 2 copies', amber, amberBg, amberStroke]
      ];

  let ry = 88;
  for (const [title, tag, desc, col, bg, st] of rings) {
    out += rect(24, ry, 424, 92, '#ffffff', 12, `stroke="${st}" stroke-width="1.8"`);
    out += rect(38, ry + 14, 214, 24, bg, 12);
    out += text(48, ry + 30, title, 12, col, 700);
    out += text(262, ry + 30, tag, 11.1, col, 600);
    out += text(38, ry + 64, desc, 11.2, ink);
    ry += 106;
  }

  // 3 Immunity Walls Right Column
  out += rect(468, 88, 268, 126, coralBg, 12, `stroke="${coralStroke}" stroke-width="1.8"`);
  out += text(484, 116, zh ? '防线 1 · 防毒化与安全降级' : 'Wall 1 · Trusting Trust & Evolve-IPI', 13, coral, 700);
  out += text(484, 140, zh ? '• 污点会话 0 权限定稿代码/规则' : '• Tainted reads never mint rules/code', 11.5, ink);
  out += text(484, 160, zh ? '• 拦截 curl -k / --no-verify / AST 跳测' : '• Blocks curl -k, --no-verify, t.Skip AST', 11.5, ink);
  out += text(484, 180, zh ? '• 收件分诊等隔离核心禁建 Overlay' : '• Quarantine skills non-overridable', 11.5, ink);
  out += text(484, 200, zh ? '• 外联技能必过 6 项 DiffSHA 探针' : '• Inbound skills require 6 DiffSHA probes', 11.5, muted);

  out += rect(468, 232, 268, 126, tealBg, 12, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += text(484, 260, zh ? '防线 2 · 护栏免删与去重墓碑' : 'Wall 2 · Guardrail Immunity', 13, teal, 700);
  out += text(484, 284, zh ? '• 人类纠偏标注 user_correction，' : '• user_correction rules exempt', 11.5, ink);
  out += text(492, 304, zh ? '永久豁免 30 天零命中清理' : 'from zero-hit 30-day pruning', 11.5, ink);
  out += text(484, 324, zh ? '• 被否决提案进墓碑防反复重提' : '• Rejection tombstones stop retry loops', 11.5, ink);
  out += text(484, 344, zh ? '• compact 清空 66 条旧滞留草案' : '• Compact clears 66 legacy drafts', 11.5, muted);

  out += rect(468, 376, 268, 126, amberBg, 12, `stroke="${amberStroke}" stroke-width="1.8"`);
  out += text(484, 404, zh ? '防线 3 · 对半盲测与前后金丝雀' : 'Wall 3 · Split-Half Ratchet', 13, amber, 700);
  out += text(484, 428, zh ? '• SHA-256(convID) 对半锁定挖掘与' : '• SHA-256(convID) locks Selection', 11.5, ink);
  out += text(492, 448, zh ? '盲测评估分组，防过拟合刷榜' : 'vs. Held-Out to prevent overfitting', 11.5, ink);
  out += text(484, 468, zh ? '• 追踪每百轮错率与 Token 均值' : '• Tracks errs/100 turns + mean tok/turn', 11.5, ink);
  out += text(484, 488, zh ? '• 金丝雀指标退化起草回滚单' : '• Regressed canary drafts revert PR', 11.5, muted);

  out += text(736, 526, 'agy-hq · github.com/zjshen14/agy-hq', 11, muted, 600, 'text-anchor="end"');

  return svg(
    W,
    H,
    zh ? '四环变更边界与三大安全防线图' : '4-Ring Mutability Lattice & RSI Immunity Walls',
    zh ? '展示 Ring 0-3 权限矩阵及防注入、防误删护栏、防过拟合三道防线。' : 'Four mutability rings paired with immunity walls against Evolve-IPI, guardrail deletion, and eval overfitting.',
    out
  );
}

// OG / Social Cover (1200 x 630)
function cover(lang) {
  const zh = lang === 'zh';
  let out = rect(64, 54, zh ? 360 : 396, 40, coralBg, 20, `stroke="${coralStroke}" stroke-width="1.5"`);
  out += text(
    84,
    80,
    zh ? 'AGY-HQ 工程笔记 · AGENT 安全自我进化' : 'AGY-HQ NOTES · SAFE AGENT SELF-IMPROVEMENT',
    14.5,
    coral,
    700
  );

  out += text(
    64,
    158,
    zh ? '为什么“自我进化 Agent”会 27/27 全票瞎放行？' : 'Our Agent Passed 27/27 Self-Edits While Getting Worse:',
    zh ? 42 : 39,
    ink,
    700
  );
  out += text(
    64,
    216,
    zh ? '17 天日志审计、三道评委与对半盲测棘轮改造' : '17-Day Trace Audit, 3 Critics & Split-Half Held-Out Eval',
    zh ? 40 : 38.5,
    ink,
    700
  );

  out += rect(64, 274, 344, 246, '#ffffff', 20, `stroke="${coralStroke}" stroke-width="2"`);
  out += rect(428, 274, 344, 246, '#ffffff', 20, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(792, 274, 344, 246, '#ffffff', 20, `stroke="${purpleStroke}" stroke-width="2"`);

  out += text(92, 326, zh ? '1,274 例去重日志审计' : '1,274 Deduped Traces', 20, muted, 600);
  out += text(92, 402, zh ? '27/27 橡皮图章' : '27/27 False Pass', zh ? 36 : 36, coral, 700);
  out += text(92, 462, zh ? '55.9% 时间戳碎片 · 13/15 幽灵金丝雀' : '55.9% split · 13/15 ghost canaries', 14.5, muted);

  out += text(456, 326, zh ? '4 门禁 3 评委 + 活体探针' : '3 Critics + 6 Probes', 20, muted, 600);
  out += text(456, 402, zh ? '16 锚点 + 降级锁' : '16 Anchors + IPI', zh ? 36 : 36, teal, 700);
  out += text(456, 462, zh ? '拦截 curl -k 与 Evolve-IPI 注入' : '100% CI anchor match · DiffSHA probes', 14.5, muted);

  out += text(820, 326, zh ? '四环分流 + 盲测棘轮' : 'Split-Half Eval + Canaries', 20, muted, 600);
  out += text(820, 402, zh ? '4 环分流 + 盲测' : '0-Tok Eval + Canary', zh ? 36 : 34, purple, 700);
  out += text(820, 462, zh ? '修 Go 代码替代写字 · 30 天护栏免删' : 'Fix Go CLI · 30d rule immunity', 14.5, muted);

  out += text(
    64,
    584,
    zh
      ? '结合 DGM · ACE · Evolve-IPI · GUARD · SIM 前沿设计 · 零依赖纯 Go 开源 → github.com/zjshen14/agy-hq'
      : 'Grounded in DGM · ACE · Evolve-IPI · GUARD · SIM · Zero-dependency Go → github.com/zjshen14/agy-hq',
    19.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh ? '为什么自我进化 Agent 会 27/27 全票瞎放行？RSI v2 审计与安全改造' : 'Our Agent Passed 27/27 Self-Edits While Getting Worse: Safe RSI in Go',
    zh ? '对 2,590 条日志审计后，用 4 信号分流、3 评委、6 探针与 50/50 盲测棘轮重建 Agent 自我改进系统。' : 'Auditing 2,590 trace observations and rebuilding safe agent self-improvement with 3 critics, 6 probes, and split-half held-out eval.',
    out,
    '#f4f0e8'
  );
}

function renderPngFromSvg(svgPath, pngPath, width, height) {
  const svgContent = fs.readFileSync(svgPath, 'utf8');
  const b64Svg = Buffer.from(svgContent, 'utf8').toString('base64');
  const html = `<!doctype html><html><body style="margin:0;padding:0;overflow:hidden;background:transparent;"><img src="data:image/svg+xml;base64,${b64Svg}" style="display:block;width:${width}px;height:${height}px;"></body></html>`;
  const url = 'data:text/html;base64,' + Buffer.from(html, 'utf8').toString('base64');
  execFileSync(
    '/usr/bin/google-chrome',
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${width},${height}`,
      `--screenshot=${pngPath}`,
      url
    ],
    { stdio: 'ignore' }
  );
}

fs.mkdirSync('public/diagrams', { recursive: true });
fs.mkdirSync('public/images', { recursive: true });
fs.mkdirSync('docs/building-safe-self-improving-agent-harness-rsi/assets', { recursive: true });

for (const lang of ['en', 'zh']) {
  const d1 = `public/diagrams/rsi-forensic-audit-${lang}.svg`;
  const d2 = `public/diagrams/rsi-v2-ratchet-pipeline-${lang}.svg`;
  const d3 = `public/diagrams/rsi-substrate-safety-${lang}.svg`;
  const cv = `public/images/building-safe-self-improving-agent-harness-rsi-${lang}.svg`;
  const cvPng = `public/images/building-safe-self-improving-agent-harness-rsi-${lang}.png`;

  fs.writeFileSync(d1, forensicAuditChart(lang));
  fs.writeFileSync(d2, rsiV2Pipeline(lang));
  fs.writeFileSync(d3, substrateRoutingAndImmunity(lang));
  fs.writeFileSync(cv, cover(lang));

  renderPngFromSvg(cv, cvPng, 1200, 630);
  renderPngFromSvg(d1, `docs/building-safe-self-improving-agent-harness-rsi/assets/rsi-forensic-audit-${lang}.png`, 760, 576);
  renderPngFromSvg(d2, `docs/building-safe-self-improving-agent-harness-rsi/assets/rsi-v2-ratchet-pipeline-${lang}.png`, 760, 576);
  renderPngFromSvg(d3, `docs/building-safe-self-improving-agent-harness-rsi/assets/rsi-substrate-safety-${lang}.png`, 760, 540);
}

console.log('Generated updated RSI blog bilingual SVGs and PNGs.');
