// Native SVG diagrams and OG share covers for bitcoin-dec-2026-crash-cryptography-panic.
// Every figure traces to inline cited primary sources in the EN/ZH blog posts.
// Run from repository root: node docs/bitcoin-dec-2026-crash-cryptography-panic/build_visuals.mjs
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
    <marker id="arr-coral" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0 0 L8 4 L0 8 Z" fill="${coral}"/>
    </marker>
  </defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>${defs}<rect width="${w}" height="${h}" fill="${bg}" rx="16"/><g font-family="Noto Sans CJK SC, Noto Sans, system-ui, -apple-system, sans-serif">${body}</g></svg>\n`;
}

// Diagram 1: Bitcoin Exposure Map (Long Exposure vs. Short Exposure)
function exposureMap(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '比特币的密码学暴露面：长期暴露 vs. 短期暴露'
    : 'Bitcoin Cryptographic Surface: Long Exposure vs. Short Exposure';
  const subtitle = zh
    ? '攻破 secp256k1 必须拿到公钥 Q —— 它无法逆向 SHA-256 或 HASH160'
    : 'Breaking secp256k1 requires the public key Q — it does not invert SHA-256 or HASH160';

  let out = text(28, 42, title, zh ? 19.5 : 18.5, ink, 700);
  out += text(28, 66, subtitle, zh ? 13.5 : 13, muted);

  // Left Column: Long Exposure (x=24..352)
  out += rect(24, 86, 328, 344, '#ffffff', 14, `stroke="${coralStroke}" stroke-width="1.8"`);
  out += rect(38, 100, 300, 36, coralBg, 8, `stroke="${coralStroke}" stroke-width="1.2"`);
  out += text(
    188,
    123,
    zh ? '长期暴露：公钥已在链上公开' : 'Long Exposure: Public Key On-Chain',
    zh ? 13.5 : 13.2,
    coral,
    700,
    'text-anchor="middle"'
  );
  out += text(
    188,
    154,
    zh ? '攻击者拥有无限离线时间去破解 Q' : 'Attacker has unlimited offline time to work on Q',
    11.5,
    muted,
    500,
    'text-anchor="middle"'
  );

  const longCards = zh
    ? [
        ['1. 早期 P2PK 与裸多签（P2MS）', '原始公钥直接写在 scriptPubKey 里', '含早期区块奖励输出'],
        ['2. 复用过的地址', '此前花费已在 scriptSig / witness 公开公钥', '余额与后续转入均处于暴露状态'],
        ['3. Taproot（bc1p... / P2TR）', '输出直接存放 32 字节 tweaked 公钥', '即使只打算走脚本路径，密钥路径仍暴露']
      ]
    : [
        ['1. Legacy P2PK & Bare Multisig (P2MS)', 'Raw keys sit directly in scriptPubKey', 'Includes early coinbase outputs'],
        ['2. Reused Addresses', 'Prior spend revealed key/script in witness', 'Remaining & future deposits stay exposed'],
        ['3. Taproot (bc1p... / P2TR)', '32-byte tweaked output key on-chain at rest', 'Exposes key-path even if script-path planned']
      ];

  longCards.forEach(([h, l1, l2], i) => {
    const y = 166 + i * 72;
    out += rect(38, y, 300, 62, coralBg, 10, `stroke="${coralStroke}" stroke-width="1.2"`);
    out += text(50, y + 20, h, 12.2, ink, 700);
    out += text(50, y + 38, l1, 11.2, ink, 500);
    out += text(50, y + 53, l2, 10.6, muted);
  });

  out += rect(38, 384, 300, 34, slateBg, 8, `stroke="${slateStroke}" stroke-width="1.2"`);
  out += text(
    188,
    405,
    zh ? '链下泄露：共享 xpub 或钱包描述符同样暴露公钥' : 'Off-chain leak: shared xpubs & descriptors expose keys',
    10.8,
    muted,
    600,
    'text-anchor="middle"'
  );

  // Right Column: Short Exposure (x=368..696)
  out += rect(368, 86, 328, 344, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += rect(382, 100, 300, 36, tealBg, 8, `stroke="${tealStroke}" stroke-width="1.2"`);
  out += text(
    532,
    123,
    zh ? '仅短期暴露：未花费时只有哈希' : 'Short Exposure Only: Hashed at Rest',
    zh ? 13.5 : 13.2,
    teal,
    700,
    'text-anchor="middle"'
  );
  out += text(
    532,
    154,
    zh ? '在发起花费前，公钥从不出现在链上' : 'Public key stays hidden until you broadcast a spend',
    11.5,
    muted,
    500,
    'text-anchor="middle"'
  );

  // Card A: Hashed at rest
  out += rect(382, 166, 300, 82, tealBg, 10, `stroke="${tealStroke}" stroke-width="1.4"`);
  out += text(394, 187, zh ? '从未花费过的哈希输出' : 'Never-Spent Hashed Outputs', 12.6, teal, 700);
  out += text(394, 206, zh ? '• 原生隔离见证 bc1q...（P2WPKH / P2WSH）' : '• Native SegWit bc1q... (P2WPKH / P2WSH)', 11.3, ink, 600);
  out += text(394, 223, zh ? '• 未花费的传统 P2PKH / P2SH 地址' : '• Never-spent P2PKH / P2SH outputs', 11.3, ink, 500);
  out += text(394, 239, zh ? '链上仅存 HASH160(pubkey) 或 SHA256(script)' : 'On-chain: HASH160(pubkey) or SHA256(script) only', 10.6, muted);

  // Arrow down
  out += line(532, 248, 532, 274, amber, 2.2, 'marker-end="url(#arr-amber)"');

  // Card B: Mempool window
  out += rect(382, 278, 300, 74, amberBg, 10, `stroke="${amberStroke}" stroke-width="1.4"`);
  out += text(394, 298, zh ? '广播花费 → 内存池短暂窗口' : 'Spend Broadcast → Mempool Window', 12.4, amber, 700);
  out += text(394, 317, zh ? '广播交易后公钥才在 mempool 中可见' : 'Key revealed only from broadcast to confirmation', zh ? 11.1 : 10.8, ink, 500);
  out += text(394, 335, zh ? '平均出块约 10 分钟（低手续费交易等待更久）' : 'Blocks avg ~10 min (low-fee txs wait longer)', 10.8, muted);

  // Bottom bar: High attack bar
  out += rect(382, 366, 300, 52, '#ffffff', 10, `stroke="${tealStroke}" stroke-width="1.4"`);
  out += text(394, 387, zh ? '攻击门槛高得多' : 'Much Higher Attack Bar', 12.2, teal, 700);
  out += text(
    394,
    406,
    zh ? '需在出块前算完私钥并让冲突交易抢先打包' : 'Crack key & mine conflicting tx before confirmation',
    zh ? 10.8 : 10.5,
    ink,
    500
  );

  return svg(
    720,
    450,
    title,
    zh
      ? '对比比特币链上的长期暴露输出（P2PK、复用地址、Taproot）与仅短期暴露的未花费哈希输出（bc1q 原生隔离见证等）。'
      : 'Comparison of Bitcoin long-exposure outputs (P2PK, reused addresses, Taproot) versus short-exposure never-spent hashed outputs (bc1q native SegWit, P2PKH, P2SH).',
    out
  );
}

// Diagram 2: Why the Tape Snapped (Setup -> Catalyst -> Divergence & Cascade)
function marketCascade(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '一份“非迫切威胁”的警告，为何引发 40 亿美元单日投降'
    : 'How a "Not Immediate" Warning Set Off a $4B Capitulation';
  const subtitle = zh
    ? '脆弱仓位（Glassnode 第 48 周，截至 12/1）撞上 12 月 2–4 日冲击；美股与加密市场反应截然相反'
    : 'Fragile positioning (Glassnode Week 48, as of Dec 1) meeting Dec 2–4 shocks; stocks & crypto diverged';

  let out = text(28, 42, title, zh ? 19.2 : 18.2, ink, 700);
  out += text(28, 66, subtitle, zh ? 13 : 12.6, muted);

  // Col 1: Before Dec 3 (x=24, w=210)
  out += rect(24, 88, 210, 326, '#ffffff', 14, `stroke="${amberStroke}" stroke-width="1.8"`);
  out += rect(36, 100, 186, 34, amberBg, 8, `stroke="${amberStroke}" stroke-width="1.2"`);
  out += text(129, 122, zh ? '1. 12/3 前的脆弱底色' : '1. Setup Entering Dec 3', 12.8, amber, 700, 'text-anchor="middle"');

  const setupItems = zh
    ? [
        ['已从高点腰斩', '较 2025/10 >$126K 高点'],
        ['周线 8 连跌', '仅次于 2022 Luna 前 9 连跌'],
        ['紧贴 $54K–$59K 支撑', '远低于 ~$68K 的 200 周均线'],
        ['11 月 ETF 创纪录流出', 'ETF 持有者平均浮亏 ~25%'],
        ['美元走强 + 加息预期', '3M 期权偏度已达恐慌高位']
      ]
    : [
        ['~50% off Oct 2025 high', 'Peak above $126K (CNBC)'],
        ['8 lower weekly closes', 'Longest since May 2022 (9)'],
        ['On $54K–$59K support', 'Well below ~$68K 200W MA'],
        ['Record Nov ETF outflow', 'Avg ETF holder ~25% down'],
        ['Strong USD & Fed hike', '3M options skew near 2022']
      ];

  setupItems.forEach(([h, sub], i) => {
    const y = 146 + i * 51;
    out += rect(36, y, 186, 43, amberBg, 8, `stroke="${amberStroke}" stroke-width="1"`);
    out += text(46, y + 18, h, 11.6, ink, 700);
    out += text(46, y + 34, sub, 10.3, muted);
  });

  // Arrow 1->2
  out += line(236, 250, 252, 250, '#64748b', 2.2, 'marker-end="url(#arr)"');

  // Col 2: Catalyst (x=256, w=206)
  out += rect(256, 88, 206, 326, '#ffffff', 14, `stroke="${purpleStroke}" stroke-width="1.8"`);
  out += rect(268, 100, 182, 34, purpleBg, 8, `stroke="${purpleStroke}" stroke-width="1.2"`);
  out += text(359, 122, zh ? '2. 12 月 2–4 日催化' : '2. Dec 2–4 Catalysts', 12.8, purple, 700, 'text-anchor="middle"');

  out += rect(268, 146, 182, 92, purpleBg, 10, `stroke="${purpleStroke}" stroke-width="1.2"`);
  out += text(278, 166, zh ? '12/2 政府联合声明' : 'Dec 2 Agency Statement', 11.8, purple, 700);
  out += text(278, 184, zh ? 'NSA / CISA / ONCD：AI' : 'NSA / CISA / ONCD: AI math', 10.8, ink, 500);
  out += text(278, 200, zh ? '进展影响部分现役密码学，' : 'affects some active crypto;', 10.8, ink, 500);
  out += text(278, 216, zh ? '但“非迫切且广泛的威胁”' : '"not an immediate threat"', 10.8, purple, 700);
  out += text(278, 231, zh ? '呼吁加快迁移至 PQC' : 'Urged faster PQC migration', 10.2, muted);

  out += rect(268, 248, 182, 74, slateBg, 10, `stroke="${slateStroke}" stroke-width="1.2"`);
  out += text(278, 268, zh ? '科技巨头 + Cloudflare' : 'Big Tech + Cloudflare', 11.8, ink, 700);
  out += text(278, 286, zh ? '8 家科技公司联合支持迁移' : '8 firms backed PQC move', 10.8, ink, 500);
  out += text(278, 303, zh ? 'Prince 称默认 RSA/ECC' : 'Prince: assume RSA & ECC', 10.8, ink, 500);
  out += text(278, 316, zh ? '均受影响，推升市场紧张' : 'affected — raised alarm', 10.2, muted);

  out += rect(268, 332, 182, 70, coralBg, 10, `stroke="${coralStroke}" stroke-width="1.2"`);
  out += text(278, 352, zh ? '12/4 AI 科技股抛售' : 'Dec 4 AI-Stock Selloff', 11.8, coral, 700);
  out += text(278, 370, zh ? 'WSJ 称 OpenAI 未达 Q4' : 'WSJ: OpenAI missed Q4', 10.8, ink, 500);
  out += text(278, 386, zh ? '营收目标，风险资产普跌' : 'revenue target (AFP)', 10.6, muted);

  // Split arrows 2->3
  out += line(464, 180, 480, 160, teal, 2.2, 'marker-end="url(#arr-teal)"');
  out += line(464, 290, 480, 300, coral, 2.2, 'marker-end="url(#arr-coral)"');

  // Col 3 Top: Equities Dec 3 (x=484, w=212, h=118)
  out += rect(484, 88, 212, 118, '#ffffff', 14, `stroke="${tealStroke}" stroke-width="1.8"`);
  out += rect(496, 100, 188, 30, tealBg, 8, `stroke="${tealStroke}" stroke-width="1.2"`);
  out += text(590, 120, zh ? '美股 12/3：当利好交易' : 'Equities Dec 3: Upgrade Play', 12, teal, 700, 'text-anchor="middle"');
  out += text(590, 156, zh ? '盘前涨 6%–10%' : '+6%–10% Premarket', zh ? 18 : 16.5, teal, 700, 'text-anchor="middle"');
  out += text(590, 178, zh ? 'CrowdStrike · Palo Alto' : 'CrowdStrike · Palo Alto', 10.8, ink, 500, 'text-anchor="middle"');
  out += text(590, 194, zh ? 'IBM · IonQ（CNBC 12/3）' : 'IBM · IonQ (CNBC Dec 3)', 10.4, muted, 500, 'text-anchor="middle"');

  // Col 3 Bottom: Crypto Dec 3-4 (x=484, w=212, h=196)
  out += rect(484, 218, 212, 196, '#ffffff', 14, `stroke="${coralStroke}" stroke-width="1.8"`);
  out += rect(496, 230, 188, 30, coralBg, 8, `stroke="${coralStroke}" stroke-width="1.2"`);
  out += text(590, 250, zh ? '加密 12/3–4：连环踩踏' : 'Crypto Dec 3–4: Cascade', 12, coral, 700, 'text-anchor="middle"');

  const cryptoStats = zh
    ? [
        ['12/3 跌 12%', '最低 $50,910 · 穿破 $54K'],
        ['12/4 跌破 $50K', '两年新低 $47,468'],
        ['周四清算 >$27 亿', '多头为主（Coinglass）'],
        ['$40 亿已实现亏损', 'Glassnode 历史最大投降日']
      ]
    : [
        ['Dec 3: -12%', '$50,910 low · broke $54K'],
        ['Dec 4: <$50K', '2-yr low $47,468 (CNBC)'],
        ['>$2.7B liquidated', 'Mostly longs (Coinglass)'],
        ['$4B realized loss', 'Record day (vs $3.2B 2022)']
      ];

  cryptoStats.forEach(([v, sub], i) => {
    const y = 268 + i * 35;
    out += rect(496, y, 188, 29, coralBg, 6);
    out += text(504, y + 13, v, 11.4, coral, 700);
    out += text(504, y + 25, sub, 9.8, ink, 500);
  });

  return svg(
    720,
    434,
    title,
    zh
      ? '展示 12 月 3 日前的市场脆弱指标如何与 12 月 2–4 日的密码学警告及 AI 科技股抛售碰撞，导致美股网络安全股大涨而加密市场爆发超 27 亿美元清算和 40 亿美元已实现亏损。'
      : 'Flow showing fragile pre-Dec 3 market positioning colliding with Dec 2–4 cryptography warnings and AI selloff, driving cyber/quantum stocks up 6-10% premarket while triggering >$2.7B in crypto liquidations and $4B in realized losses.',
    out
  );
}

// Diagram 3: Signature Size Comparison (Why PQ isn't a weekend patch)
function pqSignatureSizes(lang) {
  const zh = lang === 'zh';
  const title = zh
    ? '为什么后量子签名不是周末就能上线的补丁：签名体积对比'
    : 'Why Post-Quantum Signatures Are Hard: Signature Size Comparison';
  const subtitle = zh
    ? '比特币现役 Schnorr 签名（BIP 340）对比 NIST 后量子标准（FIPS 204 / FIPS 205）'
    : 'Bitcoin Schnorr (BIP 340) versus NIST post-quantum standards (FIPS 204 / FIPS 205)';

  let out = text(28, 42, title, zh ? 18.8 : 18.2, ink, 700);
  out += text(28, 66, subtitle, zh ? 13 : 12.6, muted);

  out += rect(24, 86, 672, 166, '#ffffff', 14, `stroke="${slateStroke}" stroke-width="1.6"`);

  // Proportional bar layout: label x=40..215, bar starts x=224, max width 340 for 7,856 B
  const maxBytes = 7856;
  const maxW = 330;
  const rows = [
    {
      label: zh ? 'Schnorr（BIP 340）' : 'Schnorr (BIP 340)',
      sub: zh ? '比特币现役签名' : 'Current Bitcoin sig',
      bytes: 64,
      valText: zh ? '64 字节（1×）' : '64 B (1×)',
      color: teal,
      bg: tealBg
    },
    {
      label: 'ML-DSA-44 (FIPS 204)',
      sub: zh ? '格密码签名标准' : 'Lattice-based NIST std',
      bytes: 2420,
      valText: zh ? '2,420 字节（~38×）' : '2,420 B (~38×)',
      color: purple,
      bg: purpleBg
    },
    {
      label: 'SLH-DSA-SHA2-128s',
      sub: zh ? '哈希签名标准（FIPS 205）' : 'Hash-based (FIPS 205)',
      bytes: 7856,
      valText: zh ? '7,856 字节（~123×）' : '7,856 B (~123×)',
      color: coral,
      bg: coralBg
    }
  ];

  rows.forEach((r, i) => {
    const y = 104 + i * 48;
    const barW = Math.max(6, Math.round((r.bytes / maxBytes) * maxW));
    out += text(40, y + 16, r.label, 12.6, ink, 700);
    out += text(40, y + 32, r.sub, 10.6, muted);
    // Track background
    out += rect(224, y + 6, maxW, 24, slateBg, 6);
    // Actual bar
    out += rect(224, y + 6, barW, 24, r.color, 6);
    // Value label right of bar (or right column)
    const labelX = Math.min(224 + barW + 10, 566);
    out += text(labelX, y + 23, r.valText, 12.2, r.color, 700);
  });

  // Bottom callout for BIP-360
  out += rect(24, 266, 672, 54, purpleBg, 12, `stroke="${purpleStroke}" stroke-width="1.4"`);
  out += text(
    40,
    288,
    zh
      ? '第一步草案 · BIP-360（P2MR，witness v2 / bc1z...）：去掉 Taproot 密钥路径，消除长期暴露'
      : 'First-step draft · BIP-360 (P2MR, witness v2 / bc1z...): drops Taproot key-path to stop long exposure',
    zh ? 12.2 : 11.9,
    purple,
    700
  );
  out += text(
    40,
    308,
    zh
      ? '代价：深度为 1 的 P2MR witness 为 135 字节（对比 P2TR 密钥路径 66 字节）；抗短期 mempool 攻击仍需后续后量子签名软分叉'
      : 'Trade-off: 135 B vs. 66 B witness (P2TR key-path) · Mempool defense still needs a separate PQ-sig soft fork',
    zh ? 11 : 10.6,
    ink,
    500
  );

  return svg(
    720,
    338,
    title,
    zh
      ? '按比例对比比特币 64 字节 Schnorr 签名、FIPS 204 ML-DSA-44（2,420 字节，约 38 倍）与 FIPS 205 SLH-DSA-SHA2-128s（7,856 字节，约 123 倍）的体积差异，并说明 BIP-360 的定位。'
      : 'Proportional bar comparison of 64-byte Bitcoin Schnorr signatures against NIST ML-DSA-44 (2,420 bytes, ~38x) and SLH-DSA-SHA2-128s (7,856 bytes, ~123x), plus BIP-360 scope.',
    out
  );
}

// OG Social Share Cover (1200 x 630)
function cover(lang) {
  const zh = lang === 'zh';
  let out = '';

  out += text(
    64,
    78,
    zh ? '研发手记 · 比特币、密码学与市场结构' : 'DevLog · Bitcoin, Cryptography & Market Structure',
    24,
    purple,
    600
  );

  out += text(
    64,
    152,
    zh ? 'AI 没攻破比特币加密，' : 'Bitcoin Broke $50K on an AI Warning.',
    zh ? 50 : 48,
    ink,
    700
  );
  out += text(
    64,
    218,
    zh ? '为什么它还是跌穿了 5 万美元？' : 'Nothing Actually Broke.',
    zh ? 46 : 48,
    ink,
    700
  );

  // 3 metric cards
  out += rect(64, 274, 344, 246, '#ffffff', 20, `stroke="${coralStroke}" stroke-width="2"`);
  out += rect(428, 274, 344, 246, '#ffffff', 20, `stroke="${tealStroke}" stroke-width="2"`);
  out += rect(792, 274, 344, 246, '#ffffff', 20, `stroke="${purpleStroke}" stroke-width="2"`);

  // Card 1: Market Cascade
  out += text(92, 328, zh ? '12 月 3–4 日行情与清算' : 'Dec 3–4 Tape & Liquidation', 20.5, muted, 600);
  out += text(92, 408, zh ? '$40 亿已实现亏损' : '$4B Realized Loss', zh ? 35 : 34, coral, 700);
  out += text(
    92,
    468,
    zh ? '低点 $47,468 · 周四清算超 $27 亿' : 'Low $47,468 · >$2.7B Thu liquidations',
    16,
    muted
  );

  // Card 2: Cryptographic Boundary
  out += text(456, 328, zh ? '密码学现实边界' : 'Cryptographic Reality', 20.5, muted, 600);
  out += text(456, 408, zh ? '0 起已证实破解' : '0 Proven Breaks', zh ? 36 : 36, teal, 700);
  out += text(
    456,
    468,
    zh ? '未花费 bc1q 地址在链上仅存哈希' : 'Never-spent bc1q stays hashed at rest',
    16,
    muted
  );

  // Card 3: Protocol Path
  out += text(820, 328, zh ? '后量子升级工程约束' : 'Post-Quantum Engineering', 20.5, muted, 600);
  out += text(820, 408, zh ? '签名大 38–123×' : '38×–123× Sigs', zh ? 34 : 36, purple, 700);
  out += text(
    820,
    468,
    zh ? 'BIP-360 软分叉 + 多年迁移共识' : 'BIP-360 soft fork + multi-year consensus',
    15.5,
    muted
  );

  out += text(
    64,
    582,
    zh
      ? 'zjshen14.github.io · 一手信源：NSA/CISA 声明、CNBC、Glassnode、BIP-360、NIST FIPS 204/205'
      : 'zjshen14.github.io · Primary sources: NSA/CISA, CNBC, Glassnode, BIP-360, NIST FIPS 204/205',
    20.5,
    ink,
    600
  );

  return svg(
    1200,
    630,
    zh
      ? 'AI 没攻破比特币加密，为什么它还是跌穿了 5 万美元？'
      : 'Bitcoin Broke $50K on an AI Cryptography Warning. Nothing Broke.',
    zh
      ? '2026 年 12 月 3–4 日比特币跌破 5 万美元的工程师复盘：40 亿美元创纪录已实现亏损、0 起已证实破解、暴露面边界与后量子软分叉路径。'
      : 'Engineer breakdown of Bitcoin falling below $50,000 on Dec 3–4, 2026: $4B record realized losses, zero proven cryptographic breaks, address exposure boundaries, and BIP-360 / post-quantum soft-fork trade-offs.',
    out,
    '#f4f0e8'
  );
}

fs.mkdirSync('public/diagrams', { recursive: true });
fs.mkdirSync('public/images', { recursive: true });

for (const lang of ['en', 'zh']) {
  fs.writeFileSync(`public/diagrams/btc-dec-2026-exposure-${lang}.svg`, exposureMap(lang));
  fs.writeFileSync(`public/diagrams/btc-dec-2026-cascade-${lang}.svg`, marketCascade(lang));
  fs.writeFileSync(`public/diagrams/btc-dec-2026-pq-sizes-${lang}.svg`, pqSignatureSizes(lang));
  fs.writeFileSync(`public/images/bitcoin-dec-2026-crash-cryptography-panic-${lang}.svg`, cover(lang));
}

console.log('Generated 6 bilingual inline SVG diagrams and 2 bilingual OG cover SVGs.');
