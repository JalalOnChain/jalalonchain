/* JalalOnChain — address / transaction type detection.
   Shared by the homepage search box and the Wallet Check tool. */
(function(global){
  "use strict";
  var B58 = "[1-9A-HJ-NP-Za-km-z]";
  var EVM_NETS = ["Ethereum", "BNB Chain", "Arbitrum", "Base", "Optimism", "Polygon", "Avalanche", "Linea", "zkSync"];

  // Each rule: kind (address|tx|name), key, label, networks, ofac (OFAC list keys), explorers
  var RULES = [
    { re: /^0x[0-9a-fA-F]{40}$/, kind: "address", key: "evm", label: "EVM address",
      nets: EVM_NETS, ofac: ["ETH", "USDT", "USDC", "BSC", "ARB", "ETC"],
      explorers: [["Etherscan", "https://etherscan.io/address/"], ["BscScan", "https://bscscan.com/address/"], ["Arbiscan", "https://arbiscan.io/address/"], ["Basescan", "https://basescan.org/address/"], ["Polygonscan", "https://polygonscan.com/address/"]] },
    { re: /^0x[0-9a-fA-F]{64}$/, kind: "tx", key: "evm", label: "EVM transaction hash",
      nets: EVM_NETS,
      explorers: [["Etherscan", "https://etherscan.io/tx/"], ["BscScan", "https://bscscan.com/tx/"], ["Arbiscan", "https://arbiscan.io/tx/"], ["Basescan", "https://basescan.org/tx/"], ["Polygonscan", "https://polygonscan.com/tx/"]] },
    { re: /^[a-z0-9-]+(\.[a-z0-9-]+)*\.eth$/i, kind: "name", key: "ens", label: "ENS name",
      nets: ["Ethereum"], explorers: [["Etherscan", "https://etherscan.io/name-lookup-search?id="], ["ENS app", "https://app.ens.domains/"]] },
    { re: /^(bc1[02-9ac-hj-np-z]{11,87}|[13][1-9A-HJ-NP-Za-km-z]{25,33})$/, kind: "address", key: "btc", label: "Bitcoin address",
      nets: ["Bitcoin"], ofac: ["XBT"], note: "Legacy addresses starting with 1 or 3 can also be Bitcoin Cash or Bitcoin SV.",
      explorers: [["mempool.space", "https://mempool.space/address/"], ["Blockchair", "https://blockchair.com/bitcoin/address/"]] },
    { re: /^(ltc1[02-9ac-hj-np-z]{11,87}|[LM][1-9A-HJ-NP-Za-km-z]{26,33})$/, kind: "address", key: "ltc", label: "Litecoin address",
      nets: ["Litecoin"], ofac: ["LTC"], explorers: [["Blockchair", "https://blockchair.com/litecoin/address/"]] },
    { re: /^(bitcoincash:)?[qp][02-9ac-hj-np-z]{41}$/, kind: "address", key: "bch", label: "Bitcoin Cash address",
      nets: ["Bitcoin Cash"], ofac: ["BCH"], explorers: [["Blockchair", "https://blockchair.com/bitcoin-cash/address/"]] },
    { re: new RegExp("^T" + B58 + "{33}$"), kind: "address", key: "tron", label: "Tron address",
      nets: ["Tron", "USDT on Tron (TRC-20)"], ofac: ["TRX", "USDT"], explorers: [["Tronscan", "https://tronscan.org/#/address/"]] },
    { re: new RegExp("^[48]" + B58 + "{94}$"), kind: "address", key: "xmr", label: "Monero address",
      nets: ["Monero"], ofac: ["XMR"], note: "Monero hides balances and history, so only the sanctions check applies.", explorers: [] },
    { re: new RegExp("^X" + B58 + "{33}$"), kind: "address", key: "dash", label: "Dash address",
      nets: ["Dash"], ofac: ["DASH"], explorers: [["Blockchair", "https://blockchair.com/dash/address/"]] },
    { re: new RegExp("^t1" + B58 + "{33}$"), kind: "address", key: "zec", label: "Zcash address",
      nets: ["Zcash"], ofac: ["ZEC"], explorers: [["Blockchair", "https://blockchair.com/zcash/address/"]] },
    { re: new RegExp("^r" + B58 + "{24,34}$"), kind: "address", key: "xrp", label: "XRP address",
      nets: ["XRP Ledger"], ofac: ["XRP"], explorers: [["XRPScan", "https://xrpscan.com/account/"]] },
    { re: /^[0-9a-fA-F]{64}$/, kind: "tx", key: "btc", label: "Bitcoin transaction hash",
      nets: ["Bitcoin"], note: "A 64-character hash without 0x is usually Bitcoin, but Litecoin and other UTXO chains use the same format.",
      explorers: [["mempool.space", "https://mempool.space/tx/"], ["Blockchair", "https://blockchair.com/search?q="]] },
    { re: new RegExp("^" + B58 + "{86,88}$"), kind: "tx", key: "sol", label: "Solana transaction signature",
      nets: ["Solana"], explorers: [["Solscan", "https://solscan.io/tx/"], ["Solana Explorer", "https://explorer.solana.com/tx/"]] },
    { re: new RegExp("^" + B58 + "{32,44}$"), kind: "address", key: "sol", label: "Solana address",
      nets: ["Solana", "SPL tokens (USDC, USDT…)"], ofac: ["SOL"], explorers: [["Solscan", "https://solscan.io/account/"], ["Solana Explorer", "https://explorer.solana.com/address/"]] }
  ];

  function detect(raw){
    var q = (raw || "").trim();
    if (!q) return null;
    for (var i = 0; i < RULES.length; i++){
      if (RULES[i].re.test(q)){
        var r = RULES[i];
        return { value: q, kind: r.kind, key: r.key, label: r.label, nets: r.nets, ofac: r.ofac || [], note: r.note || "", explorers: r.explorers };
      }
    }
    return { value: q, kind: "unknown", key: "unknown", label: "Not recognised", nets: [], ofac: [], explorers: [] };
  }

  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }

  // Small "Detected: … · works on …" line for under a search box
  function detectHtml(d){
    if (!d) return "";
    if (d.kind === "unknown") return '<span class="det-tag det-unknown">Not a format we recognise yet</span> <span class="det-nets">Paste a full address or transaction hash.</span>';
    var chips = d.nets.map(function(n){ return '<span class="det-chip">' + esc(n) + '</span>'; }).join("");
    return '<span class="det-tag">' + esc(d.label) + '</span><span class="det-nets">' + chips + '</span>';
  }

  global.JOCDetect = { detect: detect, detectHtml: detectHtml, esc: esc, EVM_NETS: EVM_NETS };
})(window);
