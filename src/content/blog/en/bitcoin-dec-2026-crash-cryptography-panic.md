---
title: "What Happened to Bitcoin on December 3–4, 2026"
seoTitle: "Bitcoin's December 2026 Crash: Cryptography Warnings, Leverage, and Which Coins Are Exposed"
description: "An engineer's breakdown of Bitcoin's fall below $50,000 on December 3–4, 2026: what U.S. agencies and AI labs disclosed, which Bitcoin outputs expose public keys, why a long-dated warning set off a liquidation cascade, and what a soft-fork fix would involve."
pubDate: 2026-12-04T22:00:00Z
tags: ["bitcoin", "crypto", "cryptography", "security", "post-quantum", "markets"]
draft: false
---

On Thursday, December 3, 2026, Bitcoin fell 12% to about $52,124 ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)). On Friday it broke below $50,000 for the first time in two years, touching **$47,468** ([CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)). The headlines said AI was about to break encryption.

The primary statements say something narrower. U.S. agencies warned that AI-assisted mathematics affects some cryptography in use today, and in the same statement said it is not an immediate, widespread threat. That warning hit a market already down about half from its peak, eight weeks into a losing streak, and leaning on its last major support band. The cryptographic risk is real but long-dated. The speed of the drop came from leverage and positioning, and nothing in the public record shows that Bitcoin's signatures were broken this week.

This post covers what was disclosed, which Bitcoin outputs are actually exposed, why the price fell so hard, and what a protocol fix would take.

---

## What Was Disclosed

On Wednesday, December 2, the National Security Agency (NSA), the Cybersecurity and Infrastructure Security Agency (CISA), and the White House Office of the National Cyber Director (ONCD) said in a joint statement that frontier AI models have demonstrated the ability to solve some of the "most complex and previously unsolved" math problems, with "real implications" for the cryptographic systems that secure digital infrastructure ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)). The agencies said AI firms had recently disclosed discoveries that "impact the security of some cryptography currently in use," and urged an upgrade to **post-quantum cryptography (PQC)**. [AP News](https://apnews.com/article/bitcoin-cryptocurrencies-cryptography-anthropic-nsa-openai-1e6abba3256a98cad39f81ef2f42677d) reported that the disclosures came from **OpenAI** and **Anthropic**.

Three details in the same coverage matter as much as the headline:

- **No immediate break.** The agencies said the advances "do not present an immediate and widespread threat to that cryptography," and did not name which standards are affected ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)).
- **The one public result is theoretical, and it is about PQC.** Anthropic said unreleased versions of Claude helped uncover theoretical weaknesses in post-quantum cryptography, and that the results "do not have practical, real-world consequences for today's security systems" ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)). The agencies have not said which standards the private disclosures affect.
- **Industry statements raised the temperature anyway.** Anthropic, Apple, Google, Amazon, Microsoft, OpenAI, Oracle, and Cloudflare issued a joint statement backing the government's call to migrate ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html); [CoinDesk](https://www.coindesk.com/markets/2026/12/03/bitcoin-sinks-to-lowest-since-2024-as-nsa-and-cloudflare-warnings-stoke-cryptography-fears)). Cloudflare CEO Matthew Prince posted that what they had been briefed on was a "big deal" and told people to assume anything using RSA or elliptic-curve cryptography is affected ([CoinDesk](https://www.coindesk.com/markets/2026/12/03/bitcoin-sinks-to-lowest-since-2024-as-nsa-and-cloudflare-warnings-stoke-cryptography-fears)).

To a security engineer, this reads as a schedule change, not a breach. Governments were already planning a multi-year move off RSA and elliptic-curve cryptography, partly because traffic recorded today can be decrypted later. [BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) cites two of those deadlines: CNSA 2.0 requires software and networking equipment to move to post-quantum schemes by 2030, and NIST IR 8547 plans to disallow elliptic-curve cryptography in the U.S. federal government after 2035. AI-assisted cryptanalysis pulls that schedule forward. It is not a zero-day draining keys on live networks.

---

## Where Bitcoin Is Exposed, and Where It Isn't

Bitcoin does not use RSA, and it does not encrypt its ledger; every transaction is public. Its security rests on two primitives that fail in different ways:

1. **Signatures over `secp256k1`.** ECDSA for legacy and SegWit v0 outputs, Schnorr (BIP 340) for Taproot. A signature proves you know the private key `d` behind the public key `Q = d * G` without revealing `d`. Breaking the elliptic-curve discrete logarithm problem (ECDLP) means recovering `d` from `Q`.
2. **Hash functions (`SHA-256`, `RIPEMD-160`).** Used for proof of work, block and transaction IDs, and for committing to keys or scripts in most address types. P2PKH and P2WPKH commit to `HASH160(pubkey) = RIPEMD160(SHA256(pubkey))`; P2WSH commits to `SHA256(script)`.

The distinction that matters: **an ECDLP break needs the public key itself.** It does nothing against `SHA-256` or `HASH160`, so a key that has only ever appeared on-chain as a hash stays out of reach until its owner reveals it by spending.

That splits Bitcoin's UTXOs into the two classes [BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) calls **long exposure** and **short exposure**:

| Output type | Public key on-chain before spending? | Exposure |
| :--- | :--- | :--- |
| **P2PK** (including early coinbase outputs) and bare multisig (P2MS) | **Yes.** Raw keys sit in `scriptPubKey`. | **Long:** an attacker has unlimited offline time. |
| **Reused addresses** (any P2PKH, P2SH, P2WPKH, or P2WSH address that has been spent from) | **Yes.** The earlier spend revealed the key or script in `scriptSig` or the witness. | **Long:** remaining and future deposits sit behind a public key. |
| **Taproot** (`bc1p...`, P2TR) | **Yes.** The output holds a 32-byte x-only tweaked output key. | **Long:** anyone who recovers that key's discrete log can sign a key-path spend, even if the owner only planned script-path spends. |
| **Never-spent hashed outputs** (P2PKH, P2SH, native SegWit `bc1q...` P2WPKH / P2WSH) | **No.** Only a hash is on-chain. | **Short only:** the key appears when a spend is broadcast and stays visible in the mempool until confirmation (blocks average about 10 minutes; low-fee transactions wait longer). |

Keys can also leak off-chain. BIP-360 notes that extended public keys (xpubs) and wallet descriptors reveal the same information, so an xpub shared with a watch-only service exposes every address derived from it to that service and anyone it leaks to.

Two practical conclusions:

- **Never-spent hashed outputs are not sitting exposed.** A slow or expensive ECDLP break would go after keys that are already public: P2PK coins, reused addresses, Taproot outputs. Stealing from a never-spent `bc1q...` address means recovering the key between broadcast and confirmation, then getting a conflicting transaction mined first. That is a much higher bar.
- **Nothing has been broken in the wild.** QCP Group senior sales trader Jayke Kyndrede told [CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html) there is "no public evidence that this encryption has been broken," while adding that because Bitcoin and Ethereum rely on elliptic-curve cryptography, "the sector does need to prepare for post-quantum cryptography."

---

## Why the Price Fell So Hard

If nothing broke, why did Bitcoin fall 12% in a day and break $50,000 the next? Because the warning landed on a market that was stretched, underwater, and sitting on multi-year support.

### Two days of trading

- **Thursday, December 3.** Bitcoin was down 12% at $52,124 in CNBC's Thursday report, after an intraday low of **$50,910.18**, its lowest since August 2024 ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html); [CoinDesk](https://www.coindesk.com/markets/2026/12/03/bitcoin-sinks-to-lowest-since-2024-as-nsa-and-cloudflare-warnings-stoke-cryptography-fears)). Coinglass counted more than $2 billion in liquidations over the preceding 24 hours, mostly long positions ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)). By CNBC's Friday count, Thursday's liquidations across all cryptocurrencies topped **$2.7 billion** ([CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)).
- **Record realized losses.** Glassnode called Thursday Bitcoin's "largest capitulation day ever": holders realized **$4 billion** in losses, above the **$3.2 billion** peak of June 2022, alongside Bitcoin's largest liquidation in five years ([CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html), citing Glassnode).
- **Friday, December 4.** Bitcoin fell below $50,000 for the first time in two years, hitting **$47,468.29** and last trading at $48,256, down 7%, in CNBC's report ([CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)). [AFP](https://www.afp.com/en/bitcoin-slumps-10-fall-below-50000-tech-doubts-deepen) put the fall at about 10% as doubts about tech stocks deepened.

### The setup before the headline

Glassnode's Week 48 report, [*Fear at the Floor*](https://research.glassnode.com/the-week-onchain-week-48-2026/) (data as of December 1), describes the market the warning hit. Price had bounced to about $61K off the top of the $54K–$59K band, and almost every other gauge was strained:

```text
  Before Dec 3 (Glassnode, data as of Dec 1)    Dec 3–4
  ──────────────────────────────────────────    ──────────────────────────────────
  • ~50% below Oct 2025 peak (>$126K)           1. NSA/CISA/ONCD warning, Big Tech
  • 8 straight lower weekly closes                 statement, Cloudflare CEO posts
  • Sitting on $54K–$59K support band           2. Price trades below the $54K floor
  • Spot ETFs: record Nov outflow;              3. >$2.7B liquidations,
    avg holder ~25% underwater                     $4B realized losses
  • Strong dollar; Fed hike expected            4. Dec 4: AI/tech selloff adds to it
```

- **Deep drawdown.** Bitcoin peaked above $126,000 in October 2025 and is down more than 60% since ([CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)). Bill Miller, chief investment officer at Miller Value Partners, told CNBC that owners' psyche "was already fragile, given that the price had already been cut in half from its peak."
- **Eight red weeks on a key band.** Bitcoin had closed lower for eight consecutive weeks since mid-October; only the nine-week run into the May 2022 Luna collapse was longer. The $54K–$59K band had held every sell-off since 2024, and the weekly close sat well below the 200-week moving average near $68K ([Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)).
- **ETF outflows and basis-trade unwinds.** November brought the largest monthly outflow for U.S. spot Bitcoin ETFs since launch, with outflows every session since mid-November and the average ETF holder about 25% underwater. Hedge-fund shorts closed in CME Bitcoin futures since early October add up to around 40% of the coins the ETFs lost over the same weeks, so up to that share of the outflow could be basis trades unwinding: selling with no view on where Bitcoin goes next ([Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)).
- **Fear already priced into options.** Three-month skew had climbed to a level reached only around the 2022 Three Arrows Capital and FTX collapses and this year's February and June sell-offs ([Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)).
- **Tight macro.** The U.S. Dollar Index had climbed since September to its highest level since March 2025, and the Fed was expected to raise rates at its meeting the following week ([Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)). CNBC also points to higher Fed rates and investor attention shifting to AI stocks as pressure on Bitcoin ([CNBC](https://www.cnbc.com/2026/12/04/bitcoin-price-today-quantum-fears.html)).
- **Friday's AI-stock spillover.** On December 4, AI and tech stocks sold off after a *Wall Street Journal* report that OpenAI missed its internal fourth-quarter revenue target, adding to Bitcoin's slide below $50,000 ([AFP](https://www.afp.com/en/bitcoin-slumps-10-fall-below-50000-tech-doubts-deepen)).

Glassnode did not call a crash. It leaned bullish while price held the band, and named a weekly close below $54K as the break that would bring the Realized Price (the average cost basis of all coins, near $53K) into view and could start a multi-year downtrend. Thursday's selling took price through that level; the weekly close is still pending as I write this.

### Equities read the same news differently

On Thursday, after the joint statement, CrowdStrike, Palo Alto Networks, IBM, and IonQ climbed between 6% and 10% in premarket trading ([CNBC](https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html)). Security and quantum-computing stocks traded the advisory as a coming upgrade cycle. Crypto, leveraged, eight weeks into a decline, and priced directly on trust in its cryptography, traded the same advisory as a liquidation trigger. Friday was different: the AI-stock selloff hit risk assets broadly.

---

## Can Bitcoin Fix It?

Technically, yes, and without a hard fork. SegWit reserved witness versions 0 through 16; older nodes treat outputs with an unknown version as anyone-can-spend, so new output types and verification rules can be added by soft fork. Taproot was witness version 1.

The most concrete proposal is **[BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) (Pay-to-Merkle-Root, P2MR)**, a draft soft fork. P2MR outputs use witness version 2 (`bc1z...` addresses) and keep Taproot's script trees and tapscript, but remove the key-path spend: the output commits only to a Merkle root, so no public key is on-chain until a leaf script is spent. Its stated goal covers both quantum computers and "future cryptanalytic approaches that may compromise the elliptic curve cryptography (ECC) used by Bitcoin", which is the scenario this week's warnings describe. The authors are explicit that P2MR addresses long exposure only. Protecting keys exposed in the mempool may require post-quantum signatures, which they plan to cover in a separate proposal. The trade-off is size: every P2MR spend is a script-path spend, so a depth-1 P2MR witness is 135 bytes against 66 bytes for a P2TR key-path spend.

The hard parts are real, and none of them are quick:

1. **Signature size.** A Schnorr signature is 64 bytes. NIST's ML-DSA-44 signature is 2,420 bytes ([FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)) and SLH-DSA-SHA2-128s is 7,856 bytes ([FIPS 205](https://csrc.nist.gov/pubs/fips/205/final)), roughly 38 and 123 times larger. Adopting either means trade-offs in witness weight, block capacity, fees, and full-node validation cost.
2. **Social consensus.** A bank or CDN can roll out new TLS cipher suites in a few quarters by mandate. Bitcoin cannot. Soft-fork activation needs rough consensus among developers, wallet maintainers, exchanges, node operators, and miners, and past upgrades took years, not weeks.
3. **Migrating exposed coins.** Even after a post-quantum output type ships, every holder has to move their own UTXOs. The hardest question is what to do with dormant, lost, or Satoshi-era coins whose keys are already public in P2PK outputs: leave them, accepting that the first capable attacker could sweep and sell them, or set a freeze or sunset deadline that cuts against Bitcoin's immutability norm.

That is a multi-year engineering and governance problem. It is not an overnight death sentence for the protocol.

---

## What a Holder Can Do Now

Panic is a poor response to a multi-year technical risk. Three habits are more useful than watching five-minute candles:

1. **Fix address hygiene.** Don't reuse addresses, and be careful who gets your xpub. If you hold coins in P2PK outputs, reused addresses, or Taproot outputs and want to remove at-rest key exposure, moving them to fresh, never-used native SegWit (`bc1q...`, P2WPKH) addresses does that today. The spend reveals the old key once during confirmation; the new output shows only a hash until you spend it.
2. **Don't sell into forced liquidation.** A day with $4 billion in realized losses and more than $2.7 billion in liquidations is driven by margin calls and stop-loss cascades, not a calm repricing of cryptography timelines. If your thesis changes, reassess when order books are not in freefall.
3. **Size for volatility and tail risk.** Past Bitcoin bear markets bottomed three quarters or more below their highs ([Glassnode](https://research.glassnode.com/the-week-onchain-week-48-2026/)), and the post-quantum transition adds a multi-year governance risk on top. Sizing without leverage keeps a long-term overhang from turning into a forced exit within 24 hours.

*Disclaimer: This post is an engineering and market-structure note for informational purposes only, and is not financial or investment advice.*
