---
title: "2026 年 12 月 3–4 日，比特币到底发生了什么"
seoTitle: "2026 年 12 月比特币跌破 5 万美元复盘：密码学警告、杠杆踩踏与哪些币真正暴露"
description: "从工程师视角拆解 2026 年 12 月 3–4 日比特币跌破 5 万美元：美国机构与 AI 实验室披露了什么、比特币哪些输出类型会暴露公钥、一条长期警告为何引发连环清算，以及软分叉修复要面对什么。"
pubDate: 2026-12-04T22:00:00Z
tags: ["bitcoin", "crypto", "cryptography", "security", "post-quantum", "markets"]
draft: false
---

2026 年 12 月 3 日（周四），比特币下跌 12%，跌至约 52,124 美元（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)）。周五，它两年来首次跌破 50,000 美元，盘中最低触及 **47,468 美元**（[CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)）。媒体标题的说法是：AI 要攻破加密了。

原始声明说的要窄得多。美国政府机构警告，AI 辅助的数学进展影响了部分现役密码学，但同一份声明也明确说，这并不构成迫切且广泛的威胁。这条警告落在了一个已经从高点腰斩、连跌八周、正靠在最后一道重要支撑带上的市场。密码学风险是真实的，但属于长期问题；跌得这么快，靠的是杠杆和仓位结构。公开信息里没有任何证据表明比特币的签名算法在这一周被攻破。

下面依次讲清楚：到底披露了什么、比特币哪些输出真正暴露、价格为什么跌得这么狠，以及协议层面要怎么修。

---

## 到底披露了什么

12 月 2 日（周三），美国国家安全局（NSA）、网络安全和基础设施安全局（CISA）与白宫国家网络总监办公室（ONCD）发布联合声明称，前沿 AI 模型已经能够求解一些“最复杂且此前未解”的数学难题，这对保障数字基础设施安全的密码学体系有“现实影响”（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)）。声明说，AI 公司近期披露的发现“影响了部分现役密码学的安全性”，并呼吁升级到**后量子密码学（Post-Quantum Cryptography，PQC）**。据[美联社](https://apnews.com/article/bitcoin-cryptocurrencies-cryptography-anthropic-nsa-openai-1e6abba3256a98cad39f81ef2f42677d)报道，做出这些披露的是 **OpenAI** 和 **Anthropic**。

同一批报道里，有三个细节和标题同样重要：

- **没有立即可用的破解。** 几家机构表示，这些进展“并不构成对该密码学的迫切且广泛的威胁”，也没有点名受影响的具体标准（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)）。
- **唯一公开的结果是理论性的，而且针对的是 PQC。** Anthropic 表示，未发布版本的 Claude 协助发现了后量子密码学中的理论弱点，但测试结果“对当今的现实安全系统没有实际影响”（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)）。至于那些私下披露究竟影响了哪些标准，政府机构没有说明。
- **行业表态仍然让情绪升温。** Anthropic、苹果、谷歌、亚马逊、微软、OpenAI、甲骨文和 Cloudflare 发表联合声明，支持政府的迁移呼吁（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)；[CoinDesk](https://www.coindesk.com/markets/2026/12/03/bitcoin-sinks-to-lowest-since-2024-as-nsa-and-cloudflare-warnings-stoke-cryptography-fears)）。Cloudflare CEO Matthew Prince 在社交媒体上说，他们听到的简报是件“大事（big deal）”，并提醒大家默认所有使用 RSA 或椭圆曲线密码学的系统都受影响（[CoinDesk](https://www.coindesk.com/markets/2026/12/03/bitcoin-sinks-to-lowest-since-2024-as-nsa-and-cloudflare-warnings-stoke-cryptography-fears)）。

在安全工程师看来，这更像是时间表提前，而不是安全事故。各国政府本来就在推进为期多年的 RSA 与椭圆曲线密码学替换计划，原因之一是今天截获的流量将来可能被解密。[BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) 引用了其中两个时间节点：CNSA 2.0 要求软件和网络设备在 2030 年前切换到后量子方案；NIST IR 8547 计划在 2035 年后禁止美国联邦政府使用椭圆曲线密码学。AI 辅助的密码分析把这张时间表往前推了，但它不是一个正在线上网络里盗取私钥的零日漏洞。

---

## 比特币哪里暴露，哪里没有

比特币不用 RSA，也不对账本加密，每一笔交易本来就是公开的。它的安全依赖两类原语，二者的失效方式完全不同：

1. **基于 `secp256k1` 的数字签名。** 传统输出和 SegWit v0 用 ECDSA，Taproot 用 Schnorr（BIP 340）。签名的作用是证明你掌握公钥 `Q = d * G` 背后的私钥 `d`，同时不泄露 `d`。攻破椭圆曲线离散对数问题（ECDLP），就意味着能从 `Q` 反推出 `d`。
2. **哈希函数（`SHA-256`、`RIPEMD-160`）。** 用于工作量证明、区块与交易 ID，以及大多数地址类型对公钥或脚本的承诺。P2PKH 和 P2WPKH 承诺的是 `HASH160(pubkey) = RIPEMD160(SHA256(pubkey))`，P2WSH 承诺的是 `SHA256(script)`。

关键在于：**ECDLP 的突破需要拿到公钥本身。** 它对 `SHA-256` 和 `HASH160` 毫无作用。一个在链上只以哈希形式出现过的公钥，在主人花费它之前，攻击者是够不着的。

由此，比特币的 UTXO 分成了 [BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) 所说的两类：**长期暴露（long exposure）** 和 **短期暴露（short exposure）**。

| 输出类型 | 花费前公钥是否上链？ | 暴露类型 |
| :--- | :--- | :--- |
| **P2PK**（包括早期区块奖励输出）与裸多签（P2MS） | **是。** 原始公钥直接写在 `scriptPubKey` 里。 | **长期：** 攻击者有无限的离线时间。 |
| **复用地址**（任何已经花费过的 P2PKH、P2SH、P2WPKH 或 P2WSH 地址） | **是。** 之前的花费已在 `scriptSig` 或 witness 中公开了公钥或脚本。 | **长期：** 地址上的余额和之后转入的资金，都躲在一个已公开的公钥后面。 |
| **Taproot**（`bc1p...`，P2TR） | **是。** 输出里直接存放 32 字节的 x-only 调整后输出公钥（tweaked output key）。 | **长期：** 谁能求出这个公钥的离散对数，谁就能签出密钥路径花费，即使主人原本只打算走脚本路径。 |
| **从未花费过的哈希输出**（P2PKH、P2SH、原生隔离见证 `bc1q...` 的 P2WPKH / P2WSH） | **否。** 链上只有哈希。 | **仅短期：** 公钥在广播花费交易时才出现，并在内存池中可见直到确认（平均出块约 10 分钟，手续费低的交易会等更久）。 |

公钥也可能在链下泄露。BIP-360 特别提到，扩展公钥（xpub）和钱包描述符（descriptor）同样会暴露公钥信息。把 xpub 交给某个只读观察钱包服务，就等于把由它派生的所有地址的公钥都交给了这个服务，以及任何可能从它那里泄露数据的人。

由此可以得出两个结论：

- **从未花费过的哈希输出并没有“裸奔”。** 如果将来出现一种又慢又贵的 ECDLP 破解手段，它首先会瞄准那些公钥已经公开的币：P2PK、复用地址、Taproot 输出。要盗取一个从未花费过的 `bc1q...` 地址，攻击者必须在交易广播到确认之间的窗口内求出私钥，再让一笔冲突交易抢先被打包。门槛要高得多。
- **现实中没有任何东西被攻破。** QCP Group 高级销售交易员 Jayke Kyndrede 对 [CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html) 表示，“没有公开证据表明这种加密已被破解”；但他也补充说，比特币和以太坊都依赖椭圆曲线密码学，“这个行业确实需要为后量子密码学做准备”。

---

## 既然没被攻破，为什么跌得这么狠

如果什么都没被攻破，比特币为什么一天跌掉 12%，第二天又跌穿 50,000 美元？因为这条警告落在了一个绷得很紧、普遍浮亏、正踩在多年支撑位上的市场。

### 两天的行情

- **12 月 3 日（周四）。** CNBC 周四发稿时，比特币下跌 12%，报 52,124 美元；盘中最低 **50,910.18 美元**，为 2024 年 8 月以来最低（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)；[CoinDesk](https://www.coindesk.com/markets/2026/12/03/bitcoin-sinks-to-lowest-since-2024-as-nsa-and-cloudflare-warnings-stoke-cryptography-fears)）。据 Coinglass 统计，此前 24 小时的清算金额超过 20 亿美元，大部分是多头仓位（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)）。按 CNBC 周五的统计口径，周四全市场加密货币清算总额超过 **27 亿美元**（[CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)）。
- **创纪录的已实现亏损。** Glassnode 称周四是比特币“有史以来最大的投降日”：持有者当天已实现亏损 **40 亿美元**，超过 2022 年 6 月 **32 亿美元**的峰值，同时录得五年来最大规模的清算（[CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)，援引 Glassnode）。
- **12 月 4 日（周五）。** 比特币两年来首次跌破 50,000 美元，最低触及 **47,468.29 美元**，CNBC 发稿时报 48,256 美元，跌 7%（[CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)）。[法新社](https://www.afp.com/en/bitcoin-slumps-10-fall-below-50000-tech-doubts-deepen)给出的跌幅约为 10%，并指出市场对科技股的疑虑在加深。

### 警告之前的市场底色

Glassnode 第 48 周报告 [*Fear at the Floor*](https://research.glassnode.com/the-week-onchain-week-48-2026/)（数据截至 12 月 1 日）描述了这条警告落下时的市场。当时价格刚从 54,000–59,000 美元支撑带上沿反弹到约 61,000 美元，而几乎其他所有指标都绷得很紧：

```text
  12 月 3 日之前（Glassnode，数据截至 12/1）   12 月 3–4 日
  ──────────────────────────────────────────   ──────────────────────────────────
  • 较 2025 年 10 月高点（>$126K）约腰斩       1. NSA/CISA/ONCD 警告、科技巨头
  • 周线连续 8 周收跌                             联合声明、Cloudflare CEO 发帖
  • 正踩在 $54K–$59K 支撑带上                  2. 价格跌破 $54K 下沿
  • 现货 ETF 11 月创最大单月流出；             3. 清算超 $27 亿，
    持有者平均浮亏约 25%                          已实现亏损 $40 亿
  • 美元走强；市场预期美联储加息               4. 12 月 4 日 AI/科技股抛售加码
```

- **深度回撤。** 比特币在 2025 年 10 月创下 126,000 美元以上的历史高点，此后已下跌超过 60%（[CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)）。Miller Value Partners 首席投资官 Bill Miller 对 CNBC 说，持有者的心态“本来就很脆弱，毕竟价格已经从高点腰斩”。
- **关键支撑带上的八连跌。** 比特币自 10 月中旬起周线连续八周收跌，历史上只有 2022 年 5 月 Luna 崩盘前的九连跌比这更长。54,000–59,000 美元这条支撑带自 2024 年以来扛住了每一轮抛售，而周线收盘价远低于约 68,000 美元的 200 周均线（[Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)）。
- **ETF 流出与基差交易平仓。** 11 月，美国现货比特币 ETF 录得上市以来最大单月流出，自 11 月中旬起每个交易日都在流出，ETF 持有者平均浮亏约 25%。10 月初以来，对冲基金在 CME 比特币期货上平掉的空头，约相当于同期 ETF 流出币量的 40%。也就是说，最多有这么大比例的流出可能来自基差交易平仓：这类卖盘对比特币后市没有任何方向性判断（[Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)）。
- **期权已经定价了恐慌。** 3 个月期权偏度升至只在 2022 年三箭资本和 FTX 崩盘前后、以及今年 2 月和 6 月抛售期间出现过的水平（[Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)）。
- **偏紧的宏观环境。** 美元指数自 9 月起持续走强，升至 2025 年 3 月以来最高；市场预期美联储将在下周的议息会议上加息（[Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)）。CNBC 也指出，美联储利率走高、投资者注意力转向 AI 股，一直在压制比特币价格（[CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)）。
- **周五 AI 股的外溢。** 12 月 4 日，《华尔街日报》报道 OpenAI 未达到内部第四季度营收目标，AI 与科技股随之抛售，进一步推动比特币跌破 50,000 美元（[法新社](https://www.afp.com/en/bitcoin-slumps-10-fall-below-50000-tech-doubts-deepen)）。

需要说明的是，Glassnode 并没有预言暴跌。只要价格守住支撑带，它的判断偏多；它给出的失守信号是周线收于 54,000 美元下方，届时约 53,000 美元的已实现价格（全部比特币的平均持仓成本）将成为下一个参照，并可能开启多年级别的下行趋势。周四的抛售已经让价格跌穿了这个位置，但截至本文写作时，周线还没有收盘。

### 美股对同一条消息的解读截然不同

周四联合声明发布后，CrowdStrike、Palo Alto Networks、IBM 和 IonQ 在盘前上涨 6% 到 10%（[CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)）。网络安全与量子计算股把这份警告当作即将到来的升级周期来交易；而高杠杆、连跌八周、估值直接建立在密码学信任之上的加密市场，把同一份警告交易成了清算导火索。周五则不同：AI 股抛售打压的是整个风险资产。

---

## 比特币能修好吗

技术上可以，而且不需要硬分叉。SegWit 预留了 0 到 16 号 witness 版本；旧节点会把未知版本的输出视为任何人可花费（anyone-can-spend），因此新的输出类型和验证规则可以通过软分叉加入。Taproot 用的就是 witness 版本 1。

目前最具体的提案是 **[BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki)（Pay-to-Merkle-Root，P2MR）**，一份软分叉草案。P2MR 输出使用 witness 版本 2（地址以 `bc1z...` 开头），保留 Taproot 的脚本树和 tapscript，但去掉了密钥路径花费：输出只承诺一个默克尔根，在某个叶子脚本被花费之前，链上不会出现任何公钥。它的设计目标不只针对量子计算机，也包括“未来可能攻破比特币所用椭圆曲线密码学（ECC）的密码分析方法”，这正是本周警告所描述的情形。作者明确说明，P2MR 只解决长期暴露；要保护在内存池中暴露的公钥，可能需要引入后量子签名，他们计划另起一份提案。代价是体积：每次 P2MR 花费都是脚本路径花费，深度为 1 的 P2MR witness 为 135 字节，而 P2TR 密钥路径花费只要 66 字节。

真正难的地方都很实在，而且都快不了：

1. **签名体积。** Schnorr 签名是 64 字节。NIST 标准中，ML-DSA-44 的签名为 2,420 字节（[FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)），SLH-DSA-SHA2-128s 为 7,856 字节（[FIPS 205](https://csrc.nist.gov/pubs/fips/205/final)），分别约为 Schnorr 签名的 38 倍和 123 倍。无论采用哪种，都要在见证权重、区块容量、手续费和全节点验证成本之间做取舍。
2. **社会共识。** 银行或 CDN 可以靠行政命令在几个季度内换掉 TLS 加密套件，比特币做不到。软分叉激活需要开发者、钱包维护者、交易所、节点运营者和矿工之间形成大致共识，以往的升级都是以年计，而不是以周计。
3. **已暴露旧币的迁移。** 即使后量子输出类型上线，每个持有者也得自己动手迁移 UTXO。最难的问题是，那些公钥早已在 P2PK 输出中公开的沉睡币、丢失币和中本聪时代的币该怎么办：要么不动它们，接受第一个有能力的攻击者把它们扫走并抛售；要么设定冻结或退役期限，而这直接违背比特币不可篡改的共识。

这是一个需要数年推进的工程与治理问题，不是一夜之间判协议死刑。

---

## 持有者现在能做什么

面对一个以年为周期的技术风险，恐慌是很差的应对方式。比起盯着五分钟 K 线，下面三件事更有用：

1. **做好地址卫生。** 不要复用地址，谨慎对待把 xpub 交给谁。如果你有币放在 P2PK 输出、复用地址或 Taproot 输出里，又想消除静态的公钥暴露，把它们转到全新、从未使用过的原生隔离见证地址（`bc1q...`，P2WPKH）就能做到。转出时旧公钥会在确认窗口内出现一次；新输出在你花费之前，链上只有哈希。
2. **不要在强制清算中跟着抛。** 单日 40 亿美元已实现亏损、超过 27 亿美元清算的行情，主导价格的是追加保证金和止损连锁触发，而不是对密码学时间表的冷静重估。如果你的判断变了，等订单簿不再自由落体时再重新评估。
3. **按波动和尾部风险控制仓位。** 比特币过去的熊市底部都在高点下方四分之三甚至更深（[Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)），后量子迁移又额外叠加了一层多年期的治理风险。不加杠杆、控制仓位，才不会让一个长期隐患在 24 小时内变成被迫离场。

*免责声明：本文仅为技术与市场结构复盘，仅供参考，不构成任何投资或财务建议。*
