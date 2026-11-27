// Native bilingual SVG diagrams and share covers for agy-hq-monitoring-dashboard-console.
// Run from the blogs repo root: node docs/agy-hq-monitoring-dashboard-console/build_visuals.mjs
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

function svg(w, h, title, desc, body, bg = '#fbfaf7') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc><rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: 5-Tab Console State Pipeline + 639-Session Telemetry Calibration
function consoleArchitectureAndAudit(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 576;
  let out = '';

  out += text(
    24,
    38,
    zh
      ? '控制台背后的数据链路与 639 次真实会话遥测校准'
      : 'Under the Hood: Live Console State Engine & 639-Session Telemetry Calibration',
    zh ? 18 : 17,
    ink,
    700
  );
  out += text(
    24,
    62,
    zh
      ? '左侧：零构建单模板 5 秒轮询与 PII 隔离；右侧：从 2.93B 总 Token 历史日志中修复的四大遥测失真'
      : 'Left: 5s DOM-preserving poll & PII redline · Right: Four telemetry fixes across 2.93B gross tokens',
    12.3,
    muted
  );

  // Left card: State collection & Frontend Sync
  out += rect(24, 84, 344, 466, '#ffffff', 14, `stroke="${blueStroke}" stroke-width="2"`);
  out += rect(40, 100, 312, 34, blueBg, 8);
  out += text(50, 122, zh ? '1. 实时看板架构（零构建、状态保留）' : '1. Console Arch (Zero Build, Stateful DOM)', 12.1, blue, 700);

  const archRows = zh
    ? [
        ['全 Vault 状态采集 Go 内核', 'Approvals · Goals · Workspaces · Memory · Ops'],
        ['PII 与 private/ 硬红线隔离', '私密字段绝不入 HTML，仅统计条目并走 CLI 提取'],
        ['5 秒 /api/state 全量轮询', '单模板首屏 SSR，每 5 秒刷新面板并保留状态'],
        ['折叠树保护与独立筛选栏', '重绘前后按 ID 还原已展开 <details>；搜索框外置'],
        ['双端一致安全契约', 'Sidecar Token 鉴权 + 写操作独立 CSRF 校验']
      ]
    : [
        ['Pure-Go loadState Builder', 'Aggregates approvals, goals, worktrees, memory, ops'],
        ['local/private/ HTML Redline', 'Sensitive creds stay CLI-only; UI renders count only'],
        ['5s Full /api/state JSON Poll', 'Instant SSR shell followed by 5s background refreshes'],
        ['<details> Lock & Stable Search', 'Preserves expanded <details> IDs; inputs sit outside'],
        ['Dual Auth & Write Safety', 'x-sidecar-token header + CSRF tokens on POST actions']
      ];

  let ay = 148;
  for (const [k, v] of archRows) {
    out += rect(40, ay, 312, 66, slateBg, 9, `stroke="${slateStroke}" stroke-width="1"`);
    out += text(52, ay + 23, k, 12.2, ink, 700);
    out += text(52, ay + 45, v, 11.0, muted);
    ay += 76;
  }

  // Right card: 639-Session Calibration Findings
  out += rect(392, 84, 344, 466, '#ffffff', 14, `stroke="${amberStroke}" stroke-width="2"`);
  out += rect(408, 100, 312, 34, amberBg, 8);
  out += text(420, 122, zh ? '2. 639 会话遥测校准（2.93B 总 Token）' : '2. 639-Session Telemetry Audit (2.93B)', 12.6, amber, 700);

  // Finding A
  out += rect(408, 148, 312, 92, coralBg, 10, `stroke="${coralStroke}" stroke-width="1.4"`);
  out += text(420, 169, zh ? 'Bug A · 54.0% 多模型混用归因覆写' : 'Bug A · 54.0% Multi-Model Overwrite Bug', 12, coral, 700);
  out += text(420, 188, zh ? '此前用最后一轮模型覆盖整场 13 次混合会话' : 'Tail turn overwrote earlier models across 13 convs', 11, ink);
  out += text(420, 206, zh ? '153.4M / 284.32M 未缓存用量张冠李戴' : 'Misattributed 153.4M / 284.32M uncached tokens', 11, muted);
  out += text(420, 224, zh ? '→ 修复：按单条 step 独立累加（90.845% CHR）' : '→ Fix: Per-step model lookup (90.845% pooled CHR)', 11, teal, 700);

  // Finding B
  out += rect(408, 250, 312, 92, purpleBg, 10, `stroke="${purpleStroke}" stroke-width="1.4"`);
  out += text(420, 271, zh ? 'Bug B · 28.9% 角色层级定价漂移' : 'Bug B · 28.9% Role-Tier Pricing Drift', 12, purple, 700);
  out += text(420, 290, zh ? 'NormalizeTier 误以任务层级代替物理模型计价' : 'NormalizeTier prioritized task tier over model ID', 11, ink);
  out += text(420, 308, zh ? '导致高估毛权重配额（28.9% 总权重虚高）' : 'Inflated gross weight budget by 28.9% (23.0% net)', 11, muted);
  out += text(420, 326, zh ? '→ 修复：ModelRatesPerMillion 按物理模型计费' : '→ Fix: Derive rates strictly via ModelRatesPerMillion', 11, teal, 700);

  // Finding C
  out += rect(408, 352, 312, 86, blueBg, 10, `stroke="${blueStroke}" stroke-width="1.4"`);
  out += text(420, 373, zh ? 'Bug C · 父子任务消费树重复计账' : 'Bug C · Subagent Tree Double-Counting', 12, blue, 700);
  out += text(420, 392, zh ? '子智能体与父协调器在 Top 榜同列重复汇总' : 'Child subagents counted standalone & inside parents', 11, ink);
  out += text(420, 411, zh ? '→ 修复：不相交 Self 与 Subagents 消费树' : '→ Fix: Disjoint coordinator Self vs. Subagent trees', 11, teal, 700);
  out += text(420, 427, zh ? '彻底消除父节点重算子任务的虚高开销' : 'Zero duplicate spawn burn across hierarchy', 10.8, muted);

  // Finding D
  out += rect(408, 448, 312, 86, tealBg, 10, `stroke="${tealStroke}" stroke-width="1.4"`);
  out += text(420, 469, zh ? 'Bug D · 512k 上限与冷唤醒红黄预警线' : 'Bug D · 512k Ceiling & Cold-Wakeup Ticks', 12, teal, 700);
  out += text(420, 488, zh ? '实测自动压缩逼近 ~512k，>5m 闲置则击穿缓存' : 'Compaction nears ~512k; >5m idle evicts warm prefix', 11, ink);
  out += text(420, 507, zh ? '→ 标尺：120k Warn / 180k Crit / 512k + A1–A5' : '→ 120k Warn · 180k Crit · 512k Ceiling + A1–A5', 10.2, blue, 700);
  out += text(420, 523, zh ? '提前告警 FrontDeskContextBloat 防高价冷唤醒' : 'Flags FrontDeskContextBloat before cache thrash', 10.8, muted);

  return svg(
    W,
    H,
    zh ? 'HQ Console 监控架构与 639 次会话校准图' : 'HQ Console Monitoring Architecture & 639-Session Telemetry Calibration',
    zh ? '左侧展示控制台双模状态流与隐私红线，右侧展示从 2.93B 总 Token 历史中发现并修复的四大遥测偏差。' : 'State sync architecture alongside fixes for multi-model overwrites, role-tier pricing drift, subagent double-counting, and 512k calibration.',
    out
  );
}

function cover(lang) {
  const zh = lang === 'zh';
  let out = '';
  out += rect(36, 36, 1128, 558, '#ffffff', 24, `stroke="${slateStroke}" stroke-width="2"`);
  out += rect(64, 66, 392, 38, blueBg, 19);
  out += text(82, 91, 'OBSERVABILITY · AGENT MONITORING DASHBOARD', 13, blue, 700);

  out += text(
    64,
    162,
    zh ? '给个人多智能体操作系统装上全链路监控仪表盘：' : 'Inside HQ Console Live: The 5-Tab Monitoring Dashboard',
    zh ? 40 : 39,
    ink,
    700
  );
  out += text(
    64,
    220,
    zh ? '从 5 大视图设计到 639 次会话真实遥测校准' : 'and How Its 5s State Engine & 639-Session Telemetry Work',
    zh ? 38 : 37,
    blue,
    700
  );

  // 3 highlight cards
  out += rect(64, 268, 340, 232, slateBg, 16, `stroke="${slateStroke}" stroke-width="1.6"`);
  out += text(86, 308, zh ? '一目了然控制全局' : '5-Tab Control Surface', 19, muted, 600);
  out += text(86, 366, 'Needs Me · Work · Ops', 24, ink, 700);
  out += text(86, 408, zh ? 'SHA-256 审批 · 隔离工作树' : 'SHA-256 approvals · worktrees', 14.5, muted);
  out += text(86, 434, zh ? '记忆限额 · 守护进程调度全可视化' : 'memory caps · daemon heartbeats', 14.5, muted);

  out += rect(430, 268, 340, 232, coralBg, 16, `stroke="${coralStroke}" stroke-width="1.6"`);
  out += text(452, 308, zh ? '639 会话审计纠偏' : '639-Session Audit', 19, coral, 700);
  out += text(452, 366, '54.0% · 28.9% Fixed', 26, coral, 700);
  out += text(452, 408, zh ? '修复多模型逐会话覆写与定价漂移' : '153.4M / 284.3M multi-model overwrite', 14.5, muted);
  out += text(452, 434, zh ? '90.845% 缓存命中与不相交树归因' : 'Disjoint trees · 90.845% pooled CHR', 14.5, muted);

  out += rect(796, 268, 340, 232, tealBg, 16, `stroke="${tealStroke}" stroke-width="1.6"`);
  out += text(818, 308, zh ? '纯 Go 零构建前端' : '110 KB Single Template', 19, teal, 700);
  out += text(818, 366, '512k Context Gauge', 26, teal, 700);
  out += text(818, 408, zh ? '120k / 180k 冷唤醒双预警刻度' : '120k warn / 180k crit wakeup ticks', 14.5, muted);
  out += text(818, 434, zh ? 'private/ 不落入 DOM 的隔离红线' : 'Zero host PII/private leak into DOM', 14.5, muted);

  out += text(
    64,
    556,
    zh
      ? '实机五大视图全图解 + 纯 Go 遥测引擎深挖 → github.com/zjshen14/agy-hq'
      : 'Full 5-Tab Walkthrough + Telemetry Architecture → github.com/zjshen14/agy-hq',
    18.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh ? 'HQ Console Live：5 视图监控仪表盘与 639 次会话遥测校准' : 'Inside HQ Console Live: The 5-Tab Monitoring Dashboard & Telemetry Engine',
    zh ? '全景拆解 agy-hq 控制台的五大监控板块、5 秒零构建刷新架构及 2.93B Token 审计纠偏。' : 'Walking through agy-hq console Needs Me, Work, Memory, Tokens, and Ops views plus the 639-session calibration.',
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
fs.mkdirSync('docs/agy-hq-monitoring-dashboard-console/assets', { recursive: true });

for (const lang of ['en', 'zh']) {
  const d1 = `public/diagrams/console-system-architecture-${lang}.svg`;
  const cv = `public/images/agy-hq-monitoring-dashboard-console-${lang}.svg`;
  const cvPng = `public/images/agy-hq-monitoring-dashboard-console-${lang}.png`;

  fs.writeFileSync(d1, consoleArchitectureAndAudit(lang));
  fs.writeFileSync(cv, cover(lang));

  renderPngFromSvg(cv, cvPng, 1200, 630);
  renderPngFromSvg(d1, `docs/agy-hq-monitoring-dashboard-console/assets/console-system-architecture-${lang}.png`, 760, 576);
}

console.log('Generated HQ Console Monitoring Dashboard visuals.');
