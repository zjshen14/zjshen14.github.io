// Native bilingual SVG diagrams and share covers for antigravity-ui-sidecar-and-artifacts.
// Run from the blogs repo root: node docs/antigravity-ui-sidecar-and-artifacts/build_visuals.mjs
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
const slateBg = '#f4f6f8';
const slateStroke = '#d5dce2';
const blue = '#1d4ed8';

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
    <marker id="arr-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${teal}"/>
    </marker>
    <marker id="arr-purple" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${purple}"/>
    </marker>
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: Antigravity's Two UI Surfaces (Sidecar Plugin vs HTML Artifact)
function dualSurfaceDiagram(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 560;
  let out = '';

  out += text(
    24,
    38,
    zh
      ? 'Antigravity 的两条 UI 通路：桌面 Sidecar 插件 vs. 移动端 HTML 工件'
      : "Antigravity's Two UI Surfaces: Desktop Sidecar Plugin vs. Mobile HTML Artifact",
    zh ? 18 : 17.2,
    ink,
    700
  );
  out += text(
    24,
    62,
    zh
      ? '同一套 Go 模板与数据状态，按运行环境切换实时读写（127.0.0.1:4242）与离线静态快照（StaticMode）'
      : 'One Go template serving live bidirectional IDE sidecars (127.0.0.1:4242) and zero-network remote-control HTML artifacts',
    12,
    muted
  );

  // Top shared box: Go core + console.html
  out += rect(24, 82, 712, 86, slateBg, 12, `stroke="${slateStroke}" stroke-width="1.8"`);
  out += text(42, 108, zh ? '1. 共享内核：纯 Go HTTP/渲染后端 + ~110 KB 双模 console.html' : '1. Shared Go Core: internal/webui + Single ~110 KB Dual-Mode console.html', 14, ink, 700);
  out += text(
    42,
    131,
    zh
      ? '实时收集审批、目标、工作树、记忆上限与算力指标；通过 StaticMode bool 切换客户端模式'
      : 'Reads identical state (approvals, goals, worktrees, memory caps, tokens); StaticMode toggles runtime',
    11.4,
    muted
  );
  out += text(
    42,
    152,
    zh ? '零第三方 Go 依赖 · 无构建工具链 · 桌面实时模式与离线工件共享同一套 CSS/HTML 组件' : 'Zero npm build step · Zero Go external deps · Zero duplicated template markup',
    11.5,
    purple,
    600
  );

  // Branch arrows down
  out += line(198, 168, 198, 206, teal, 2.3, 'marker-end="url(#arr-teal)"');
  out += line(562, 168, 562, 206, purple, 2.3, 'marker-end="url(#arr-purple)"');

  // Left Surface: Desktop Sidecar Plugin
  out += rect(24, 212, 344, 322, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(40, 228, 312, 36, tealBg, 8);
  out += text(54, 251, zh ? 'A. 桌面 IDE Sidecar 插件 (AUX_PANE)' : 'A. Desktop IDE Sidecar Plugin (AUX_PANE)', 13.5, teal, 700);

  const leftSteps = zh
    ? [
        ['入口声明 sidecar.json', 'SIDECAR_UI_ENTRYPOINT_AUX_PANE 绑定面板'],
        ['启动链路 launch.sh', '首选 Go hq sidecar console，降级 Node main.mjs'],
        ['preload.js 桥接注入', 'sidecar.fetch 注入令牌，theme-change 同步主题 CSS 变量'],
        ['双向控制 (StaticMode: false)', '直连 127.0.0.1:4242 · 5 秒 /api/state 全量轮询'],
        ['主题变量映射', '实时写入 --background / --card-bg 等 4 个宿主色值变量']
      ]
    : [
        ['sidecar.json Contract', 'Declares SIDECAR_UI_ENTRYPOINT_AUX_PANE panel'],
        ['launch.sh Runner', 'Prefers pure-Go hq sidecar console, main.mjs fallback'],
        ['preload.js Bridge', 'Provides sidecar.fetch token + forwards theme-change'],
        ['Live Loop (StaticMode: false)', 'Talks to 127.0.0.1:4242 via 5s /api/state full JSON poll'],
        ['IDE Theme Sync', 'Maps theme CSS vars (--background, --card-bg, etc.)']
      ];

  let ly = 282;
  for (const [k, v] of leftSteps) {
    out += rect(40, ly, 312, 42, slateBg, 8, `stroke="${slateStroke}" stroke-width="1"`);
    out += text(52, ly + 17, k, 12, ink, 700);
    out += text(52, ly + 33, v, 10.6, muted);
    ly += 49;
  }

  // Right Surface: Mobile / Artifact Surface
  out += rect(392, 212, 344, 322, '#ffffff', 14, `stroke="${purpleStroke}" stroke-width="2"`);
  out += rect(408, 228, 312, 36, purpleBg, 8);
  out += text(422, 251, zh ? 'B. HTML 工件与手机远程 (Remote Control)' : 'B. HTML Artifacts & Phone Remote Control', 13, purple, 700);

  const rightSteps = zh
    ? [
        ['网络现实约束', '休眠笔记本与受管网络上 127.0.0.1 不可达'],
        ['Artifact Pane 投递通道', 'Remote Control App 自动同步会话内的可交互 HTML 工件'],
        ['离线快照 StaticMode: true', 'SSR 全量 DOM 并内嵌 #hq-bootstrap-state 图表 JSON'],
        ['安全降级操作', '显示青色 SNAPSHOT 标 · 点按按钮复制精确 CLI 命令'],
        ['零盲执行保证', '用户回到手机对话粘贴带 SHA-256 前缀的指令确认执行']
      ]
    : [
        ['Why Localhost Fails on Phones', '127.0.0.1 is unreachable from sleeping laptops / MDM'],
        ['Artifact Pane Transport', 'Remote App relays conversation HTML Artifacts directly'],
        ['StaticMode: true Snapshot', 'SSR HTML + #hq-bootstrap-state JSON in hq_console_live.html'],
        ['Clipboard Fallback UX', 'Cyan SNAPSHOT pill; buttons copy CLI cmd + top flash'],
        ['Zero Blind Execution', 'User pastes SHA-256 command in mobile chat to authorize']
      ];

  let ry = 282;
  for (const [k, v] of rightSteps) {
    out += rect(408, ry, 312, 42, slateBg, 8, `stroke="${slateStroke}" stroke-width="1"`);
    out += text(420, ry + 17, k, 12, ink, 700);
    out += text(420, ry + 33, v, 10.6, muted);
    ry += 49;
  }

  return svg(
    W,
    H,
    zh ? 'Antigravity Sidecar 与 HTML 工件双通路架构' : 'Antigravity Dual-Surface UI Plugin and Artifact Architecture',
    zh ? '对比桌面 Sidecar 实时后端代理与手机端自包含 HTML 快照工件的职责分工。' : 'Architecture comparing Antigravity AUX_PANE live sidecar webview with standalone StaticMode HTML artifacts.',
    out
  );
}

// Diagram 2: Retiring 841 lines of console_space.go + Turn-1 {{HQ_SYNC}} Hook Hydration
function hqSyncTurn1Diagram(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 508;
  let out = '';

  out += text(
    24,
    38,
    zh
      ? '首轮初始化加速：用 PreToolUse 哨兵水合取代大模型手写 9,500 Token HTML'
      : 'Cut First-Turn Startup from ~9,500 Tokens to ~60 via Sentinel Hook Hydration',
    zh ? 17.5 : 17.2,
    ink,
    700
  );
  out += text(
    24,
    62,
    zh
      ? 'PreToolUse 钩子拦截哨兵占位符并原地水合真实二进制渲染结果，同时砍掉 841 行独立适配器'
      : 'PreToolUse hydrates exact Go bytes in-place via hook overwrite, retiring 841 lines of duplicate console_space.go',
    12,
    muted
  );

  // Left card: Before
  out += rect(24, 86, 344, 394, '#ffffff', 14, `stroke="${coralStroke}" stroke-width="2"`);
  out += rect(40, 102, 312, 34, coralBg, 8);
  out += text(52, 124, zh ? '改造前：模型搬运 + 双套逻辑漂移' : 'Before: LLM Relaying & Dual UI Builders', 12.2, coral, 700);

  out += rect(40, 150, 312, 74, slateBg, 10);
  out += text(54, 173, zh ? '1. 让模型 write_file 生成控制台' : '1. LLM calls write_file from context', 12.2, ink, 700);
  out += text(54, 193, zh ? '读取状态再重吐 HTML + Markdown 表格' : 'Reads & re-emits HTML + Markdown tables', 11.4, muted);
  out += text(54, 211, zh ? '→ 首轮白白烧掉 ~9,500 输出 Token' : '→ Burns ~9,500 output tokens on Turn 1', 11.4, coral, 600);

  out += rect(40, 236, 312, 74, slateBg, 10);
  out += text(54, 259, zh ? '2. 幻觉篡改风险' : '2. Deterministic facts become lossy', 12.2, ink, 700);
  out += text(54, 279, zh ? '长 HTML 里容易抄错 SHA-256 前缀与路径' : 'Typos in SHA-256 digests or JSON break', 11.4, muted);
  out += text(54, 297, zh ? '与审批按钮绑定命令' : 'copied approval commands', 11.4, muted);

  out += rect(40, 322, 312, 142, amberBg, 10, `stroke="${amberStroke}" stroke-width="1.4"`);
  out += text(54, 346, zh ? '3. console_space.go（841 行独立适配器）' : '3. Separate 841-line console_space.go', 12.2, amber, 700);
  out += text(54, 368, zh ? '静态快照靠 Living Space 适配器另起一套，' : 'Built mobile snapshot via Living Spaces', 11.4, muted);
  out += text(54, 386, zh ? '每次 Live WebUI 改版都会出现功能落后' : 'instead of console.html, lagging behind UI', 11.4, muted);
  out += text(54, 416, zh ? '已彻底删除（git 删除净减 841 行代码）' : 'Status: Deleted (-841 lines removed in 2a03953)', 11.5, coral, 700);

  // Right card: After
  out += rect(392, 86, 344, 394, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(408, 102, 312, 34, tealBg, 8);
  out += text(420, 124, zh ? '改造后：哨兵拦截 + StaticMode 单模板' : 'After: PreToolUse Sentinel + StaticMode', 12.4, teal, 700);

  out += rect(408, 150, 312, 66, slateBg, 10);
  out += text(422, 173, zh ? 'Step 1 · 模型仅输出 ~60 Token 占位符' : 'Step 1 · Model outputs ~60-token calls', 12.2, ink, 700);
  out += text(422, 193, 'write_file("hq_console_live.html", "{{HQ_SYNC}}")', 10.8, blue, 600);

  out += line(564, 216, 564, 234, teal, 2, 'marker-end="url(#arr-teal)"');

  out += rect(408, 236, 312, 94, slateBg, 10);
  out += text(422, 258, zh ? 'Step 2 · PreToolUse 原地替换真实字节' : 'Step 2 · PreToolUse Hook Swaps Bytes', 12.2, ink, 700);
  out += text(422, 277, zh ? '钩子命中占位符并读取 Go 已渲染落盘的' : 'Hook spots sentinel & reads pre-rendered', 11.2, muted);
  out += text(422, 296, zh ? '控制台文件（StaticMode HTML / Markdown）' : 'console bytes already on disk from Go CLI', 11.2, teal, 600);
  out += text(422, 315, zh ? '通过 hook overwrite 原位覆盖写入，模型零参与' : 'Returns bytes via hook overwrite payload', 11.2, muted);

  out += line(564, 330, 564, 348, teal, 2, 'marker-end="url(#arr-teal)"');

  out += rect(408, 350, 312, 114, tealBg, 10, `stroke="${tealStroke}" stroke-width="1.4"`);
  out += text(422, 374, zh ? '单份 console.html · 零漂移收益' : 'One console.html · Zero UI Drift', 12.2, teal, 700);
  out += text(422, 396, zh ? '✓ 输出成本：~9,500 → ~60 Tokens' : '✓ Startup Cost: ~9,500 → ~60 output tokens', 11.4, ink, 600);
  out += text(422, 416, zh ? '✓ 代码统一：删去 841 行 console_space.go' : '✓ Codebase: 841-line console_space.go removed', 11.4, ink, 600);
  out += text(422, 436, zh ? '✓ 离线交互保留，写操作降级为剪贴板指令' : '✓ Cyan SNAPSHOT pill + top copy toast UX', 11.4, ink, 600);

  return svg(
    W,
    H,
    zh ? 'PreToolUse 首轮水合机制对比图' : 'PreToolUse Sentinel Turn-1 Hydration Architecture',
    zh ? '展示 Antigravity PreToolUse 钩子如何通过 overwrite 将哨兵占位符实时替换为纯 Go StaticMode 渲染字节。' : 'Flowchart showing PreToolUse replacing a lightweight sentinel string via overwrite with exact StaticMode HTML/Markdown bytes.',
    out
  );
}

// 1200x630 Cover Image
function cover(lang) {
  const zh = lang === 'zh';
  let out = '';
  out += rect(36, 36, 1128, 558, '#ffffff', 24, `stroke="${slateStroke}" stroke-width="2"`);
  out += rect(64, 66, 368, 38, tealBg, 19);
  out += text(82, 91, 'ENGINEERING · ANTIGRAVITY UI ARCHITECTURE', 13, teal, 700);

  out += text(
    64,
    162,
    zh ? '桌面走 Sidecar 插件，手机靠 HTML 工件：' : 'Desktop Webviews & Mobile HTML Artifacts:',
    zh ? 42 : 40,
    ink,
    700
  );
  out += text(
    64,
    220,
    zh ? 'Antigravity 双端 UI 架构是如何用纯 Go 打通的' : 'How Antigravity UI Plugins & Hook Hydration Work',
    38,
    teal,
    700
  );

  // 3 highlight cards
  out += rect(64, 268, 340, 232, slateBg, 16, `stroke="${slateStroke}" stroke-width="1.6"`);
  out += text(86, 308, zh ? 'IDE 原生侧栏' : 'AUX_PANE Sidecar', 19, muted, 600);
  out += text(86, 366, 'Go → Node Fallback', 26, ink, 700);
  out += text(86, 408, zh ? 'launch.sh 优选零依赖 Go 二进制' : 'window.sidecar.fetch + x-sidecar-token', 14.5, muted);
  out += text(86, 434, zh ? '并经由 preload.js 映射宿主主题 CSS 变量' : '+ theme-change live CSS variable sync', 14.5, muted);

  out += rect(430, 268, 340, 232, purpleBg, 16, `stroke="${purpleStroke}" stroke-width="1.6"`);
  out += text(452, 308, zh ? '移动端远程兜底' : 'Phone Artifact Snapshot', 19, purple, 700);
  out += text(452, 366, 'StaticMode: true', 28, purple, 700);
  out += text(452, 408, zh ? 'SSR HTML 内嵌 #hq-bootstrap-state' : 'SSR hq_console_live.html + bootstrap JSON', 14, muted);
  out += text(452, 434, zh ? '删去 841 行独立 console_space.go' : 'Retires 841-line console_space.go', 14.5, muted);

  out += rect(796, 268, 340, 232, amberBg, 16, `stroke="${amberStroke}" stroke-width="1.6"`);
  out += text(818, 308, zh ? '首轮水合拦截' : 'Turn-1 Hook Hydration', 19, amber, 700);
  out += text(818, 366, '~9,500 → ~60 tok', 28, amber, 700);
  out += text(818, 408, zh ? 'PreToolUse 用 overwrite 原位替换字节' : 'PreToolUse swaps sentinel via overwrite', 14.2, muted);
  out += text(818, 434, zh ? '零模型输出幻觉，100% 确定性刷新' : 'Zero copy-paste drift from model', 14.5, muted);

  out += text(
    64,
    556,
    zh
      ? '实测架构拆解与真机截图 · 零依赖纯 Go 开源实现 → github.com/zjshen14/agy-hq'
      : 'Architecture Deep Dive · Pure-Go Open-Source Harness → github.com/zjshen14/agy-hq',
    18.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh ? 'Antigravity UI 插件与 HTML 工件双端架构' : 'How Antigravity UI Plugins, HTML Artifacts & Hook Hydration Work',
    zh ? '从 Sidecar AUX_PANE、StaticMode 到首轮 PreToolUse 水合机制。' : 'Inside Antigravity UI sidecars, mobile StaticMode artifacts, and Turn-1 PreToolUse sentinel hydration.',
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
fs.mkdirSync('docs/antigravity-ui-sidecar-and-artifacts/assets', { recursive: true });

for (const lang of ['en', 'zh']) {
  const d1 = `public/diagrams/ui-sidecar-dual-surface-${lang}.svg`;
  const d2 = `public/diagrams/ui-hq-sync-turn1-${lang}.svg`;
  const cv = `public/images/antigravity-ui-sidecar-and-artifacts-${lang}.svg`;
  const cvPng = `public/images/antigravity-ui-sidecar-and-artifacts-${lang}.png`;

  fs.writeFileSync(d1, dualSurfaceDiagram(lang));
  fs.writeFileSync(d2, hqSyncTurn1Diagram(lang));
  fs.writeFileSync(cv, cover(lang));

  renderPngFromSvg(cv, cvPng, 1200, 630);
  renderPngFromSvg(d1, `docs/antigravity-ui-sidecar-and-artifacts/assets/ui-sidecar-dual-surface-${lang}.png`, 760, 560);
  renderPngFromSvg(d2, `docs/antigravity-ui-sidecar-and-artifacts/assets/ui-hq-sync-turn1-${lang}.png`, 760, 508);
}

console.log('Generated UI Sidecar & Artifacts visuals.');
