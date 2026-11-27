// Native bilingual SVG diagrams and share covers for antigravity-ui-console-and-living-spaces.
// Run from the blogs repo root: node docs/antigravity-ui-console-and-living-spaces/build_visuals.mjs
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
    <marker id="arr-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${teal}"/>
    </marker>
    <marker id="arr-purple" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${purple}"/>
    </marker>
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: One Go Engine, Two Antigravity UI Surfaces
function dualSurfaceArchitecture(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 576;
  let out = '';

  out += text(
    24,
    40,
    zh
      ? '一套纯 Go 核心，同时驱动桌面插件与手机 HTML 工件'
      : 'One Pure-Go Engine Driving Desktop Webviews & Offline Phone HTML',
    zh ? 19 : 18.2,
    ink,
    700
  );
  out += text(
    24,
    64,
    zh
      ? '两条原生通路共用一套模板：桌面走 Sidecar 实时代理，移动端走零外链 HTML 工件（Artifact）'
      : 'How live IDE sidecar plugins and zero-network mobile HTML artifacts share one deterministic Go backend',
    12.5,
    muted
  );

  // Top shared Go core box
  out += rect(24, 84, 712, 92, '#ffffff', 14, `stroke="${slateStroke}" stroke-width="1.8"`);
  out += rect(40, 96, 166, 26, slateBg, 13, `stroke="${slateStroke}"`);
  out += text(52, 113, zh ? '共享 Go · 0 Token' : 'GO CORE · 0 TOKENS', 11, muted, 700);
  out += text(
    218,
    113,
    zh
      ? '首轮 {{HQ_SYNC}}：模型仅输出 ~60 tokens 触发钩子，Go 自动填充面板'
      : 'Turn-1 {{HQ_SYNC}}: ~60 model tokens trigger exact Go fill (vs. ~9.5k)',
    12.1,
    ink,
    600
  );
  out += rect(40, 132, 214, 32, purpleBg, 8, `stroke="${purpleStroke}"`);
  out += text(52, 152, 'console.html (Single Template)', 12.2, purple, 600);
  out += rect(266, 132, 230, 32, tealBg, 8, `stroke="${tealStroke}"`);
  out += text(278, 152, 'space.json → RenderHTML()', 12.2, teal, 600);
  out += rect(508, 132, 212, 32, amberBg, 8, `stroke="${amberStroke}"`);
  out += text(520, 152, 'Local Vault State (127.0.0.1)', 12.2, amber, 600);

  out += line(200, 176, 200, 212, purple, 2.2, 'marker-end="url(#arr-purple)"');
  out += line(560, 176, 560, 212, teal, 2.2, 'marker-end="url(#arr-teal)"');

  // Left Surface: Desktop Sidecar Aux Pane
  out += rect(24, 218, 344, 250, '#ffffff', 14, `stroke="${purpleStroke}" stroke-width="2"`);
  out += rect(40, 232, 228, 24, purpleBg, 12);
  out += text(52, 248, zh ? '通路 A · 桌面端 UI 插件 (Sidecar)' : 'SURFACE A · DESKTOP UI PLUGIN', 11.2, purple, 700);
  out += text(40, 278, zh ? '1. 对话流一键跳转胶囊' : '1. One-click chat pill entrypoint', 13.8, ink, 700);
  out += text(52, 298, 'sidecar://agy-hq-console/ (AUX_PANE)', 11.8, muted, 600);
  out += text(40, 328, zh ? '2. launch.sh → Go 代理 + preload.js' : '2. hq sidecar console + preload.js', 13.8, ink, 700);
  out += text(
    52,
    348,
    zh
      ? '注入 x-sidecar-token 令牌，preload.js 同步主题'
      : 'x-sidecar-token + preload.js theme-change CSS',
    11.6,
    muted
  );
  out += text(40, 378, zh ? '3. 双向实时控制面板' : '3. Live mutating control plane', 13.8, ink, 700);
  out += text(
    52,
    398,
    zh
      ? '5 秒状态轮询 · 一键审批、剪裁记忆、停启 Cron'
      : '5s JSON poll · Approve, prune memory, pause cron',
    11.6,
    muted
  );
  out += rect(40, 420, 312, 30, purpleBg, 8);
  out += text(
    52,
    440,
    zh ? '沙箱 iframe：:4242/living-spaces/<slug>' : 'Sandboxed iframe: :4242/living-spaces/<slug>',
    11.8,
    purple,
    600
  );

  // Right Surface: Mobile Remote Control & HTML Artifacts
  out += rect(392, 218, 344, 250, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(408, 232, 244, 24, tealBg, 12);
  out += text(420, 248, zh ? '通路 B · 手机端 HTML 工件 (StaticMode)' : 'SURFACE B · MOBILE HTML ARTIFACT', 11.2, teal, 700);
  out += text(408, 278, zh ? '1. 手机远程无法直连 localhost:4242' : '1. Phone cannot reach localhost:4242', 13.8, ink, 700);
  out += text(
    420,
    298,
    zh ? '远程控制中 127.0.0.1 与 sidecar:// 均不可达' : '127.0.0.1 and sidecar:// fail over Remote Control',
    11.6,
    muted
  );
  out += text(408, 328, zh ? '2. 纯内联 HTML 工件零网络依赖' : '2. Self-contained inline JSON snapshot', 13.8, ink, 700);
  out += text(
    420,
    348,
    zh
      ? '自动镜像 hq_console_live.html 与 space_<slug>.html'
      : 'Auto-syncs hq_console_live.html & space_<slug>.html',
    11.6,
    muted
  );
  out += text(408, 378, zh ? '3. 点击按钮即复制确定性 CLI 命令' : '3. Tap actions copy exact CLI commands', 13.8, ink, 700);
  out += text(
    420,
    398,
    zh
      ? '复制 hq approve ... --sha256=... 贴回对话执行'
      : 'Copies hq approve ... --sha256=... to paste in chat',
    11.6,
    muted
  );
  out += rect(408, 420, 312, 30, tealBg, 8);
  out += text(
    420,
    440,
    zh ? "CSP default-src 'none' · 禁止外链与表单提交" : "CSP default-src 'none' · blocks external egress",
    11.8,
    teal,
    600
  );

  // Bottom invariant bar
  out += rect(24, 484, 712, 54, amberBg, 12, `stroke="${amberStroke}" stroke-width="1.5"`);
  out += text(
    42,
    507,
    zh
      ? '彻底淘汰 841 行重复 Go 字符串模板：状态未变的常规回合跳过磁盘重写，桌面与手机共用五标签面板'
      : 'Retired 841 lines of duplicate Go strings: unchanged turns skip artifact rewrites,',
    12.3,
    amber,
    700
  );
  out += text(
    42,
    525,
    zh
      ? 'Antigravity 对话内嵌卡片限高 500px，独立工件面板支持全高度滚动浏览。'
      : 'and in Antigravity chat, inline embeds (<500px) coexist with full-height side-pane artifacts.',
    11.8,
    muted
  );

  out += text(736, 562, 'agy-hq · github.com/zjshen14/agy-hq', 11, muted, 600, 'text-anchor="end"');

  return svg(
    W,
    H,
    zh ? 'Antigravity 双端 UI 架构图' : 'Antigravity Dual-Surface UI Architecture',
    zh
      ? '展示桌面侧边 UI 插件与手机端静态 HTML 工件如何共享同一 Go 模板与零 Token 填充机制。'
      : 'Desktop Sidecar UI plugin vs. Mobile StaticMode HTML artifacts from one pure-Go backend.',
    out
  );
}

// Diagram 2: Unified 5-Tab HQ Console Live Architecture & 639-Conversation Audit Fixes
function consoleFiveTabs(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 576;
  let out = '';

  out += text(
    24,
    40,
    zh
      ? '统一五标签 HQ Console：用 639 段真实对话审计修掉看板偏差'
      : 'The 5-Tab HQ Console: Auditing 639 Sessions Fixed What the UI Hid',
    zh ? 18.8 : 18,
    ink,
    700
  );
  out += text(
    24,
    64,
    zh
      ? '用同一控制面板收拢审批收件箱、工作树、记忆金库、校准 Token 与后台运维'
      : 'Needs Me · Work · Memory · Tokens · Ops — one control plane replacing scattered chat Markdown',
    12.5,
    muted
  );

  // Audit Strip (Top metrics)
  out += rect(24, 82, 712, 62, coralBg, 12, `stroke="${coralStroke}" stroke-width="1.5"`);
  out += text(
    40,
    105,
    zh
      ? '审计暴露出的三个失真（639 会话 / 2.93B 总 Token / 90.845% 缓存命中）：'
      : '3 Distortions Caught Before Refactor (639 convs / 2.93B gross / 90.845% cache hit):',
    12.3,
    coral,
    700
  );
  out += text(
    40,
    127,
    zh
      ? '54.0% 非缓存用量被后续模型覆盖 · 28.9% 角色标签错算倍率 · 原进度条错写 256k 上限（实为 512k）'
      : '54.0% uncached multi-model overwrite · 28.9% role-tier billing drift · 256k bar hiding 512k ceiling',
    12,
    ink
  );

  // Mock Browser Window Header + 5 Tabs (draw fill BEFORE stroke border to avoid gaps)
  out += rect(24, 160, 712, 48, slateBg, 14);
  out += rect(24, 194, 712, 16, slateBg, 0);
  out += rect(24, 210, 712, 330, '#ffffff', 0);
  out += rect(24, 160, 712, 380, 'none', 14, `stroke="${slateStroke}" stroke-width="2"`);
  out += line(24, 210, 736, 210, slateStroke, 1.2);

  const tabs = zh
    ? [
        { name: '1. Needs Me', x: 38, w: 132, col: amber, bg: amberBg, st: amberStroke },
        { name: '2. Work', x: 176, w: 128, col: purple, bg: purpleBg, st: purpleStroke },
        { name: '3. Memory', x: 310, w: 134, col: teal, bg: tealBg, st: tealStroke },
        { name: '4. Tokens', x: 450, w: 134, col: blue, bg: blueBg, st: blueStroke },
        { name: '5. Ops', x: 590, w: 130, col: muted, bg: '#ffffff', st: slateStroke }
      ]
    : [
        { name: '1. Needs Me', x: 38, w: 132, col: amber, bg: amberBg, st: amberStroke },
        { name: '2. Work', x: 176, w: 128, col: purple, bg: purpleBg, st: purpleStroke },
        { name: '3. Memory', x: 310, w: 134, col: teal, bg: tealBg, st: tealStroke },
        { name: '4. Tokens', x: 450, w: 134, col: blue, bg: blueBg, st: blueStroke },
        { name: '5. Ops', x: 590, w: 130, col: muted, bg: '#ffffff', st: slateStroke }
      ];

  for (const t of tabs) {
    out += rect(t.x, 169, t.w, 32, t.bg, 8, `stroke="${t.st}" stroke-width="1.4"`);
    out += text(t.x + 12, 190, t.name, 12.2, t.col, 700);
  }

  // Card 1: Needs Me + Work
  out += rect(40, 224, 328, 134, '#ffffff', 10, `stroke="${amberStroke}" stroke-width="1.6"`);
  out += text(54, 248, zh ? 'Needs Me & Work（审批与隔离）' : 'Needs Me & Work (Action + Isolation)', 13.6, amber, 700);
  out += text(54, 272, zh ? '• 完整引文 + PII 告警，SHA-256 一键授权' : '• Pending SHA-256 approvals + quote preview', 11.6, ink);
  out += text(54, 294, zh ? '• 过期提案重开 24h，决策卡片直接投票' : '• Expired proposals (Re-open 24h) + Decision Cards', 11.6, ink);
  out += text(54, 316, zh ? '• Git worktree 锁、脏状态、PR 与 Space 入口' : '• Worktree locks, PR links & Living Space entries', 11.6, ink);
  out += text(54, 338, zh ? '• 有待办默认开 Needs Me，否则进 Work' : '• Smart default tab: Needs Me or active Work', 11.4, muted);

  // Card 2: Memory Vault Tab
  out += rect(384, 224, 336, 134, '#ffffff', 10, `stroke="${tealStroke}" stroke-width="1.6"`);
  out += text(398, 248, zh ? 'Memory（实时检索与隐私红线）' : 'Memory Tab (Search + Privacy Wall)', 13.6, teal, 700);
  out += text(398, 272, zh ? '• MEMORY.md 40 行 / 2.2 KB 预算与告警' : '• 40-line / 2.2 KB MEMORY.md meter + alerts', 11.6, ink);
  out += text(398, 294, zh ? '• 秒搜 + Global/Repo/Domain/≤72h 筛选' : '• Instant search + Global/Repo/Domain/≤72h', 11.6, ink);
  out += text(398, 316, zh ? '• 5 秒轮询保留目录折叠状态；支持裁剪压缩' : '• Preserves fold state on poll; Prune/Compact', 11.5, ink);
  out += text(398, 338, zh ? '• 红线隔离：private/ 永不渲染进 HTML' : '• Redline: private/ NEVER renders in HTML', 11.5, coral, 600);

  // Card 3: Tokens Tab (512k Gauge visual — fill inside healthy blue <120k!)
  out += rect(40, 372, 430, 150, '#ffffff', 10, `stroke="${blueStroke}" stroke-width="1.6"`);
  out += text(54, 396, zh ? 'Tokens（512k 双刻度 + 步级真实归因）' : 'Tokens Tab (512k Gauge & Model Split)', 13.6, blue, 700);
  out += text(54, 418, zh ? 'Today/7d/30d/All · 互斥子代理树不重算 · SVG 柱图' : 'Today/7d/30d/All · Disjoint subagent trees · SVG charts', 11.4, muted);
  out += rect(54, 436, 398, 22, slateBg, 6, `stroke="${slateStroke}"`);
  out += rect(54, 436, 76, 22, '#60a5fa', 6);
  out += line(147, 431, 147, 463, amber, 2.2);
  out += line(194, 431, 194, 463, coral, 2.2);
  out += text(142, 478, zh ? '120k 警戒' : '120k warn', 10.8, amber, 700, 'text-anchor="end"');
  out += text(199, 478, zh ? '180k 危急' : '180k crit', 10.8, coral, 700, 'text-anchor="start"');
  out += text(448, 478, zh ? '512k 上限' : '512k ceil', 10.8, ink, 700, 'text-anchor="end"');
  out += text(54, 504, zh ? '高亮 ≥50k 冷唤醒尖峰，按真实执行模型计费与省 cache' : 'Surfaces >=50k cold spikes & bills actual step-level models', 11.4, ink);

  // Card 4: Ops Tab
  out += rect(484, 372, 236, 150, '#ffffff', 10, `stroke="${slateStroke}" stroke-width="1.6"`);
  out += text(498, 396, zh ? 'Ops（守护进程与僵尸清理）' : 'Ops Tab (Control + Hygiene)', 13.6, ink, 700);
  out += text(498, 422, zh ? '• 后台自动派生每日配额熔断' : '• Daily auto-spawn quota guard', 11.6, ink);
  out += text(498, 444, zh ? '• Core OS Daemon 启停触发' : '• Core OS Daemons: Pause / Run', 11.6, ink);
  out += text(498, 466, zh ? '• 识别并一键移除失效对话 Cron' : '• Detects & removes stale chat crons', 11.6, ink);
  out += text(498, 488, zh ? '• 委托审计与当日对话轮次日志' : '• Peer delegate audit & Turn journal', 11.6, ink);
  out += text(498, 510, zh ? '• 每 5 秒无闪烁状态刷新' : '• 5s state poll (no flash)', 11.3, muted);

  out += text(736, 562, 'agy-hq · github.com/zjshen14/agy-hq', 11, muted, 600, 'text-anchor="end"');

  return svg(
    W,
    H,
    zh ? '五标签 HQ Console 架构图' : '5-Tab HQ Console Live Architecture',
    zh ? '展示 Needs Me、Work、Memory、Tokens 与 Ops 五个标签页的设计与 639 次会话审计修复。' : 'Overview of Needs Me, Work, Memory, Tokens, and Ops console tabs plus 639-session audit fixes.',
    out
  );
}

// Diagram 3: Living Spaces Composable Pipeline
function livingSpacesArchitecture(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 576;
  let out = '';

  out += text(
    24,
    40,
    zh
      ? 'Living Spaces：把多日变化的结构化状态编译成零 Token 微应用'
      : 'Living Spaces: Compiling JSON Plans into Zero-Token Micro-Apps',
    zh ? 18.8 : 18.2,
    ink,
    700
  );
  out += text(
    24,
    64,
    zh
      ? '模型只修改轻量 space.json，Go 在 0 Token 内完成转义与编译并双端交付'
      : 'Agents edit lightweight space.json; pure Go compiles 8 XSS-escaped interactive blocks for desktop & phone',
    12.5,
    muted
  );

  // Column 1
  out += rect(24, 92, 206, 214, '#ffffff', 12, `stroke="${amberStroke}" stroke-width="1.8"`);
  out += rect(38, 106, 134, 22, amberBg, 11);
  out += text(48, 121, zh ? '1. 结构化真相源' : '1. JSON SOURCES', 11, amber, 700);
  out += text(38, 148, 'space.json', 14.5, ink, 700);
  out += text(38, 168, zh ? '5 套皮肤 · 多视角 · 双语词典' : '5 themes · views · EN/中文 dicts', 11.5, muted);
  out += text(38, 202, 'goals.json (Linked Goal)', 13.5, ink, 700);
  out += text(38, 222, zh ? '三态清单同步：确认 / 待办 / 跳过' : '3-state checklists & cutoffs', 11.5, muted);
  out += text(38, 256, 'dataSources (0-token CLI)', 13.2, ink, 700);
  out += text(38, 276, zh ? 'hq space refresh 原地刷指标' : 'hq space refresh updates KPIs', 11.4, muted);

  out += line(230, 198, 258, 198, '#64748b', 2.2, 'marker-end="url(#arr)"');

  // Column 2
  out += rect(264, 92, 226, 214, '#ffffff', 12, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += rect(278, 106, 186, 22, tealBg, 11);
  out += text(288, 121, zh ? '2. 纯 Go 编译器 (0 Token)' : '2. GO COMPILER · 0 TOKENS', 11, teal, 700);
  out += text(278, 150, zh ? '模板转义防 XSS + CSP 锁外联：' : 'Go Escaping + Outbound CSP Lock:', 12, teal, 700);
  out += rect(278, 160, 198, 42, tealBg, 8);
  out += text(286, 177, "default-src 'none';", 11.3, ink, 600);
  out += text(286, 193, "base-uri 'none'; form-action 'none'", 10.6, muted);
  out += text(278, 224, zh ? '• 净化 viewBox/坐标防 SVG 注入' : '• Sanitizes SVG viewBox & coords', 11.4, ink);
  out += text(278, 245, zh ? '• 白名单校验跳转链接与图片' : '• Allowlists https & data:image', 11.4, ink);
  out += text(278, 266, zh ? '• 离线勾选 + 复制 goals 同步指令' : '• Offline checks + 1-tap sync cmd', 11.4, ink);
  out += text(278, 287, zh ? '• 无外部字体/CDN，明暗主题切换' : '• Zero external CDNs · light/dark', 11.2, muted);

  out += line(490, 198, 518, 198, '#64748b', 2.2, 'marker-end="url(#arr)"');

  // Column 3
  out += rect(524, 92, 212, 214, '#ffffff', 12, `stroke="${purpleStroke}" stroke-width="1.8"`);
  out += rect(538, 106, 148, 22, purpleBg, 11);
  out += text(548, 121, zh ? '3. 自动双端交付' : '3. DUAL DELIVERY', 11, purple, 700);
  out += text(538, 148, zh ? '桌面沙箱视图' : 'Desktop WebUI', 14, purple, 700);
  out += text(538, 168, ':4242/living-spaces/<slug>', 11.6, ink, 600);
  out += text(538, 186, zh ? '无 allow-same-origin 隔离 iframe' : 'sandbox="allow-scripts" iframe', 11.3, muted);
  out += line(538, 206, 720, 206, slateStroke, 1.2);
  out += text(538, 228, zh ? '手机端 Artifact 工件' : 'Mobile Artifact Pane', 14, teal, 700);
  out += text(538, 248, 'space_<slug>.html', 11.8, ink, 600);
  out += text(538, 268, zh ? '自动同步至主对话，离线直接打开' : 'Auto-mirrored to Front Desk artifacts;', 11.3, muted);
  out += text(538, 286, zh ? '保留完整排序、筛选与地图导览' : 'full map/table/checklist offline', 11.3, muted);

  // Bottom Grid: 8 Composable Block Types
  out += text(
    24,
    336,
    zh
      ? '内置 8 类可组合交互区块（发布作战室、架构对比、项目清单或路线图示例）：'
      : '8 Composable Block Types (release war-rooms, vendor matrices, trackers & vector maps):',
    12.8,
    ink,
    700
  );

  const blocks = zh
    ? [
        ['1. kpi_strip', '倒计时 + 实时就绪条', 24, 354],
        ['2. timeline_accordion', '多日/分期手风琴时间轴', 205, 354],
        ['3. comparison_table', '客户端数字/字母多列排序', 386, 354],
        ['4. checklist_ledger', '勾选同步 hq goals 状态', 567, 354],
        ['5. interactive_map', '纯 SVG 路线图可点图钉', 24, 444],
        ['6. metric_bars', '带 Warn/Crit 刻度的占比条', 205, 444],
        ['7. story_cards', '专题卡片 + 展开深入阅读', 386, 444],
        ['8. callout_notes', '带一键复制命令的决策提示卡', 567, 444]
      ]
    : [
        ['1. kpi_strip', 'Countdowns + readiness bar', 24, 354],
        ['2. timeline_accordion', 'Collapsible phases + tips', 205, 354],
        ['3. comparison_table', 'Client-side sortable grid', 386, 354],
        ['4. checklist_ledger', 'Checks → hq goals sync', 567, 354],
        ['5. interactive_map', 'Pure-SVG pins + Prev/Next', 24, 444],
        ['6. metric_bars', 'Progress w/ Warn/Crit ticks', 205, 444],
        ['7. story_cards', 'Spotlight cards + <details>', 386, 444],
        ['8. callout_notes', 'Tone cards w/ CLI copy', 567, 444]
      ];

  for (const [idx, [title, desc, x, y]] of blocks.entries()) {
    const isHighlight = idx === 3 || idx === 4;
    const st = isHighlight ? tealStroke : slateStroke;
    const col = idx === 4 ? purple : idx === 3 ? teal : ink;
    out += rect(x, y, 169, 78, '#ffffff', 10, `stroke="${st}" stroke-width="1.6"`);
    out += text(x + 12, y + 28, title, 12.6, col, 700);
    out += text(x + 12, y + 52, desc, 11, muted);
  }

  out += text(
    24,
    544,
    zh
      ? '5 套主题：modern · editorial · heritage · ocean · forest   |   内置过滤、视角胶囊与键盘导览'
      : '5 Editorial Themes: modern · editorial · heritage · ocean · forest   |   Built-in filter, views & keyboard nav',
    11.5,
    muted,
    600
  );

  out += text(736, 564, 'agy-hq · github.com/zjshen14/agy-hq', 11, muted, 600, 'text-anchor="end"');

  return svg(
    W,
    H,
    zh ? 'Living Spaces 架构与八大组件图' : 'Living Spaces Architecture and 8 Block Types',
    zh ? '展示 Living Spaces 如何将 JSON 数据零 Token 编译为严格外联受限的交互微应用与八种组件。' : 'Diagram showing space.json compiled in zero tokens into 8 composable blocks across `:4242` and mobile artifacts.',
    out
  );
}

// OG / Social Cover (1200 x 630)
function cover(lang) {
  const zh = lang === 'zh';
  let out = rect(64, 54, zh ? 388 : 362, 40, tealBg, 20, `stroke="${tealStroke}" stroke-width="1.5"`);
  out += text(
    84,
    80,
    zh ? 'AGY-HQ 工程笔记 · DUAL-SURFACE AGENT UI' : 'AGY-HQ NOTES · DUAL-SURFACE AGENT UI',
    14.5,
    teal,
    700
  );

  out += text(
    64,
    158,
    zh ? '一套纯 Go 引擎驱动桌面与手机 Agent UI：' : 'Beyond Chat Walls: Dual-Surface Agent UIs',
    zh ? 43 : 42,
    ink,
    700
  );
  out += text(
    64,
    216,
    zh ? '五标签 HQ Console 与零 Token Living Spaces' : 'From One Zero-Dependency Go Binary',
    zh ? 41 : 41,
    ink,
    700
  );

  out += rect(64, 274, 344, 246, '#ffffff', 20, `stroke="${purpleStroke}" stroke-width="2"`);
  out += rect(428, 274, 344, 246, '#ffffff', 20, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(792, 274, 344, 246, '#ffffff', 20, `stroke="${amberStroke}" stroke-width="2"`);

  out += text(92, 326, zh ? '桌面插件 + 手机工件' : 'Desktop Webview + Phone', 20, muted, 600);
  out += text(92, 402, zh ? '双端共用一源码' : 'One Template', zh ? 35 : 35, purple, 700);
  out += text(92, 462, zh ? '桌面实时 :4242，手机离线复制 CLI' : 'Live desktop Sidecar + offline mobile HTML', 15, muted);

  out += text(456, 326, zh ? '639 段会话真实审计' : '639-Session Telemetry', 20, muted, 600);
  out += text(456, 402, zh ? '5 标签全统一' : 'Unified 5 Tabs', zh ? 35 : 35, teal, 700);
  out += text(456, 462, zh ? '首轮省 ~9.5k tokens · 512k 校准' : '512k gauge · Memory · ~9.5k tok saved', 15, muted);

  out += text(820, 326, zh ? '结构化 JSON 编排' : 'Zero-Token Micro-Apps', 20, muted, 600);
  out += text(820, 402, zh ? '8 大交互积木' : '8 Living Blocks', zh ? 35 : 35, amber, 700);
  out += text(820, 462, zh ? 'SVG 地图 · 排序表 · 清单同步 · 禁外链' : 'SVG maps · sortable grids · CSP sandbox', 15, muted);

  out += text(
    64,
    584,
    zh
      ? '零第三方依赖纯 Go · 严格外联 CSP 沙箱 · Apache 2.0 开源 → github.com/zjshen14/agy-hq'
      : 'Zero Go dependencies · Sandboxed iframe & Offline HTML · Open Source → github.com/zjshen14/agy-hq',
    19.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh
      ? '一套纯 Go 引擎驱动桌面与手机 Agent UI：五标签 HQ Console 与零 Token Living Spaces'
      : 'Beyond Chat Walls: Dual-Surface Agent UIs From One Zero-Dependency Go Binary',
    zh
      ? '解析 Antigravity 侧边 UI 插件与 HTML 工件机制，及 agy-hq 在其上构建的五标签控制台和 Living Spaces。'
      : 'How one zero-dependency Go binary compiles live Antigravity desktop panels and offline mobile HTML artifacts across a 5-tab console and Living Spaces.',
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
fs.mkdirSync('docs/antigravity-ui-console-and-living-spaces/assets', { recursive: true });

for (const lang of ['en', 'zh']) {
  const d1 = `public/diagrams/ui-antigravity-dual-surface-${lang}.svg`;
  const d2 = `public/diagrams/ui-hq-console-5tabs-${lang}.svg`;
  const d3 = `public/diagrams/ui-living-spaces-anatomy-${lang}.svg`;
  const cv = `public/images/antigravity-ui-console-and-living-spaces-${lang}.svg`;
  const cvPng = `public/images/antigravity-ui-console-and-living-spaces-${lang}.png`;

  fs.writeFileSync(d1, dualSurfaceArchitecture(lang));
  fs.writeFileSync(d2, consoleFiveTabs(lang));
  fs.writeFileSync(d3, livingSpacesArchitecture(lang));
  fs.writeFileSync(cv, cover(lang));

  renderPngFromSvg(cv, cvPng, 1200, 630);
  renderPngFromSvg(d1, `docs/antigravity-ui-console-and-living-spaces/assets/ui-dual-surface-${lang}.png`, 760, 576);
  renderPngFromSvg(d2, `docs/antigravity-ui-console-and-living-spaces/assets/ui-console-5tabs-${lang}.png`, 760, 576);
  renderPngFromSvg(d3, `docs/antigravity-ui-console-and-living-spaces/assets/ui-living-spaces-${lang}.png`, 760, 576);
}

console.log('Generated updated UI blog bilingual SVGs and PNGs.');
