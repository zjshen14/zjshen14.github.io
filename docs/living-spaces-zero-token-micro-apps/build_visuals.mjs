// Native bilingual SVG diagrams and share covers for living-spaces-zero-token-micro-apps.
// Run from the blogs repo root: node docs/living-spaces-zero-token-micro-apps/build_visuals.mjs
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
    <marker id="arr-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${teal}"/>
    </marker>
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: Zero-Token Compilation + 3-Layer Sandbox Security Model
function compilerAndSecurityDiagram(lang) {
  const zh = lang === 'zh';
  const W = 760;
  const H = 568;
  let out = '';

  out += text(
    24,
    38,
    zh
      ? 'Living Spaces 确定性编译器与 3 层安全隔离护栏'
      : 'Living Spaces: 0-Token Compiler Pipeline & 3-Layer Security Isolation',
    zh ? 18 : 17.4,
    ink,
    700
  );
  out += text(
    24,
    62,
    zh
      ? 'AI 仅负责产出一份结构化 space.json；样式、组件、Goal 账本同步与安全沙箱全部由 Go 编译锁定'
      : 'Model authors clean space.json once; Go deterministically compiles, refreshes, and sandboxes every micro-app in 0 LLM tokens',
    12.3,
    muted
  );

  // Top Pipeline: space.json -> Compiler -> Output (unified pill header alignment at y=98!)
  out += rect(24, 84, 214, 154, '#ffffff', 12, `stroke="${purpleStroke}" stroke-width="1.8"`);
  out += rect(36, 98, 190, 28, purpleBg, 6);
  out += text(48, 117, zh ? '输入：space.json（唯一契约）' : 'Input: space.json Schema', 12.2, purple, 700);
  const inRows = zh
    ? ['· 8 类可组合交互积木', '· 5 套皮肤 + 深浅双色', '· EN / 中文双语 LocalizedText', '· dataSources 实时数据源钩子']
    : ['· 8 Typed Composable Blocks', '· 5 Themes + Light / Dark', '· Bilingual EN/中文 Text Nodes', '· Live Vault dataSources Hooks'];
  let y1 = 148;
  for (const r of inRows) {
    out += text(38, y1, r, 11.4, ink);
    y1 += 20;
  }

  out += line(238, 160, 266, 160, teal, 2.4, 'marker-end="url(#arr-teal)"');

  out += rect(272, 84, 216, 154, '#ffffff', 12, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += rect(284, 98, 192, 28, tealBg, 6);
  out += text(296, 117, zh ? 'Go 编译器 (0 Token)' : 'Go Compiler (0 Tokens)', 12.2, teal, 700);
  const compRows = zh
    ? ['hq space create --from-json', 'hq space refresh (数据刷新)', 'hq space sync-goal (账本同步)', 'hq space export-artifact']
    : ['hq space create --from-json', 'hq space refresh (dataSources)', 'hq space sync-goal (Goals)', 'hq space export-artifact'];
  let y2 = 148;
  for (const r of compRows) {
    out += text(286, y2, r, 11.2, ink, 600);
    y2 += 20;
  }

  out += line(488, 160, 516, 160, teal, 2.4, 'marker-end="url(#arr-teal)"');

  out += rect(522, 84, 214, 154, '#ffffff', 12, `stroke="${blueStroke}" stroke-width="1.8"`);
  out += rect(534, 98, 190, 28, blueBg, 6);
  out += text(544, 117, zh ? '产物：单文件 index.html' : 'Output: Single index.html', 12.2, blue, 700);
  const outRows = zh
    ? ['· 点击图钉 / 切换视图视角', '· 表头客户端点击排序', '· localStorage + 同步 CLI 条', '· 纯静态文件随时浏览器打开']
    : ['· Interactive SVG Pin Tour', '· Clickable Column Sorting', '· Checklist + CLI Sync Banner', '· Zero-Network Portable HTML'];
  let y3 = 148;
  for (const r of outRows) {
    out += text(536, y3, r, 11.4, ink);
    y3 += 20;
  }

  // Bottom 3-Layer Security Defense-in-Depth
  out += rect(24, 262, 712, 284, '#ffffff', 14, `stroke="${coralStroke}" stroke-width="2"`);
  out += rect(40, 278, 680, 34, coralBg, 8);
  out += text(54, 300, zh ? '纵深防御架构：为什么 AI 产出的富交互 HTML 无法越权、偷窃凭证或外传数据？' : '3-Layer Isolation: Keeping Model-Generated Dashboards Away from HQ Secrets', 12.3, coral, 700);

  const secLayers = zh
    ? [
        [
          'Layer 1 · Go 编译期转义与几何/URL 白名单（internal/living）',
          'html.EscapeString 自动转义全部文本；由 reSafeTone · safeViewBox · safeSVGPoints 严格校检地图路径',
          'safeHref 只放行 http(s) 与 conversation://；reDataImageURI 验证 StoryCard Base64，阻断 javascript: XSS'
        ],
        [
          'Layer 2 · 127.0.0.1:4242 无源凭证 iframe 沙箱（刻意省去 allow-same-origin）',
          '<iframe sandbox="allow-scripts" src="/living-spaces/.../raw"> 将页面强制降入匿名 null 源（opaque null origin）',
          '即便空间脚本被攻破，浏览器同源策略也彻底禁止其读取母页 Console Cookie、x-sidecar-token 或写入接口'
        ],
        [
          'Layer 3 · 出站网络全封锁 Content-Security-Policy 响应头',
          "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
          '浏览器底层阻断一切 fetch()、XHR、外部图片与表单提交，物理截断隐私数据向公网回传通道'
        ]
      ]
    : [
        [
          'Layer 1 · Compile-Time Escaping & Allowlists (internal/living)',
          'html.EscapeString escapes all text; reSafeTone / safeViewBox / safeSVGPoints sanitize SVG map geometry',
          'safeHref allows http(s) + conversation://; reDataImageURI checks StoryCard data:image/* URIs'
        ],
        [
          'Layer 2 · Opaque Null-Origin Sandbox on :4242 (<iframe sandbox="allow-scripts">)',
          'Deliberately OMITS allow-same-origin, forcing /living-spaces/<slug>/raw into an isolated null origin',
          'Even arbitrary scripts cannot touch Console x-sidecar-token headers, CSRF tokens, or approval endpoints'
        ],
        [
          'Layer 3 · Strict Outbound Lockdown Content-Security-Policy',
          "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
          'Zero network egress allowed in browser: fetch, XHR, WebSockets, beacons, and form posts are hard-blocked at runtime'
        ]
      ];

  let sy = 326;
  for (const [hdr, l1, l2] of secLayers) {
    out += rect(40, sy, 680, 64, slateBg, 9, `stroke="${slateStroke}" stroke-width="1"`);
    out += text(54, sy + 20, hdr, 12.2, ink, 700);
    out += text(54, sy + 38, l1, 9.8, blue, 600);
    out += text(54, sy + 54, l2, 10.5, muted);
    sy += 72;
  }

  return svg(
    W,
    H,
    zh ? 'Living Spaces 零 Token 编译流水线与三层安全隔离图' : 'Living Spaces Compiler & 3-Layer Security Isolation',
    zh ? '从结构化 JSON 编译为便携 HTML 微应用，并通过编译校验、无同源沙箱与 CSP default-src none 实现隔离。' : 'Pipeline compiling space.json in 0 tokens plus Go escaping, null-origin iframe sandbox, and outbound CSP lockdown.',
    out
  );
}

function cover(lang) {
  const zh = lang === 'zh';
  let out = '';
  out += rect(36, 36, 1128, 558, '#ffffff', 24, `stroke="${slateStroke}" stroke-width="2"`);
  out += rect(64, 66, 345, 38, amberBg, 19);
  out += text(82, 91, 'COMPILER · DETERMINISTIC MICRO-APPS', 13, amber, 700);

  out += text(
    64,
    162,
    zh ? '告别一次性聊天表格：' : 'Living Spaces: Zero-Token Composable Micro-Apps',
    zh ? 42 : 40,
    ink,
    700
  );
  out += text(
    64,
    220,
    zh ? 'Living Spaces 如何用一份 JSON 确定性编译交互式微应用' : 'Compiled from JSON with Goals Sync & Strict Sandboxing',
    37,
    amber,
    700
  );

  // 3 highlight cards
  out += rect(64, 268, 340, 232, purpleBg, 16, `stroke="${purpleStroke}" stroke-width="1.6"`);
  out += text(86, 308, zh ? '结构化交互积木' : '8 Typed Blocks · 5 Themes', 19, purple, 700);
  out += text(86, 366, 'Map · Table · Check', 26, ink, 700);
  out += text(86, 408, zh ? 'SVG 图钉路由 · 可排序对照表' : 'Interactive SVG pins · sortable matrix', 14.5, muted);
  out += text(86, 434, zh ? 'KPI 倒计时 · 双语一键即时切换' : 'Warn/crit metric bars · EN/中文 flip', 14.5, muted);

  out += rect(430, 268, 340, 232, tealBg, 16, `stroke="${tealStroke}" stroke-width="1.6"`);
  out += text(452, 308, zh ? '零模型消耗刷新' : 'Deterministic Updates', 19, teal, 700);
  out += text(452, 366, '0 LLM Tokens', 30, teal, 700);
  out += text(452, 408, zh ? 'hq space refresh / sync-goal' : 'hq space refresh & sync-goal run', 14.5, muted);
  out += text(452, 434, zh ? '状态变更直连本地 Goals 账本' : 'straight in Go without waking the model', 14.5, muted);

  out += rect(796, 268, 340, 232, coralBg, 16, `stroke="${coralStroke}" stroke-width="1.6"`);
  out += text(818, 308, zh ? '三层浏览器沙箱' : '3-Layer Isolation', 19, coral, 700);
  out += text(818, 366, "CSP 'none' + No Origin", 24, coral, 700);
  out += text(818, 408, zh ? '移除 allow-same-origin 阻断凭证读取' : '<iframe sandbox="allow-scripts">', 14.5, muted);
  out += text(818, 434, zh ? 'default-src none 截断任何网络外发' : 'Locks out cookies, APIs & net egress', 14.5, muted);

  out += text(
    64,
    556,
    zh
      ? '实测 Q4 切换面板真机双语截图 + JSON 编译规范与安全边界 → github.com/zjshen14/agy-hq'
      : 'Live Bilingual Demo Screenshots + Security Model → github.com/zjshen14/agy-hq',
    18.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh ? 'Living Spaces：用一份 JSON 确定性编译零 Token 交互式微应用' : 'Living Spaces: Zero-Token Composable Micro-Apps Compiled from JSON',
    zh ? '介绍 agy-hq 的 8 类声明式组件、Goal 清单联动与三层零外链沙箱模型。' : 'How agy-hq compiles structured JSON specs into interactive bilingual HTML micro-apps in 0 LLM tokens with strict iframe isolation.',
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
fs.mkdirSync('docs/living-spaces-zero-token-micro-apps/assets', { recursive: true });

for (const lang of ['en', 'zh']) {
  const d1 = `public/diagrams/living-spaces-compiler-security-${lang}.svg`;
  const cv = `public/images/living-spaces-zero-token-micro-apps-${lang}.svg`;
  const cvPng = `public/images/living-spaces-zero-token-micro-apps-${lang}.png`;

  fs.writeFileSync(d1, compilerAndSecurityDiagram(lang));
  fs.writeFileSync(cv, cover(lang));

  renderPngFromSvg(cv, cvPng, 1200, 630);
  renderPngFromSvg(d1, `docs/living-spaces-zero-token-micro-apps/assets/living-spaces-compiler-security-${lang}.png`, 760, 568);
}

console.log('Generated Living Spaces visuals.');
