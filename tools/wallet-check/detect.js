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
    { re: /^$/, kind: "address", key: "doge", label: "Dogecoin address",
      nets: ["Dogecoin"], ofac: [], explorers: [["Blockchair", "https://blockchair.com/dogecoin/address/"], ["DogeChain", "https://dogechain.info/address/"]] },
    { re: /^$/, kind: "address", key: "b58unknown", label: "Base58 address (chain not recognised)",
      nets: [], ofac: [], note: "The checksum is valid, but the version byte doesn't match a chain we know.", explorers: [["Blockchair search", "https://blockchair.com/search?q="]] },
    { re: /^[0-9a-fA-F]{64}$/, kind: "tx", key: "hex64", label: "Transaction hash",
      nets: ["Bitcoin", "Tron", "Litecoin", "Dogecoin"], note: "Bitcoin, Tron and other UTXO chains all use this 64-character format, so the tool looks it up on each one.",
      explorers: [["mempool.space", "https://mempool.space/tx/"], ["Tronscan", "https://tronscan.org/#/transaction/"], ["Blockchair", "https://blockchair.com/search?q="]] },
    { re: new RegExp("^" + B58 + "{86,88}$"), kind: "tx", key: "sol", label: "Solana transaction signature",
      nets: ["Solana"], explorers: [["Solscan", "https://solscan.io/tx/"], ["Solana Explorer", "https://explorer.solana.com/tx/"]] },
    { re: new RegExp("^" + B58 + "{32,44}$"), kind: "address", key: "sol", label: "Solana address",
      nets: ["Solana", "SPL tokens (USDC, USDT…)"], ofac: ["SOL"], explorers: [["Solscan", "https://solscan.io/account/"], ["Solana Explorer", "https://explorer.solana.com/address/"]] }
  ];

  // ---- base58 + checksum, so look-alike formats (Dogecoin vs Solana, etc.) are told apart properly ----
  var ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  function b58decode(str){
    var bytes = [0];
    for (var i = 0; i < str.length; i++){
      var v = ALPHA.indexOf(str[i]); if (v < 0) return null;
      var carry = v;
      for (var j = 0; j < bytes.length; j++){ carry += bytes[j] * 58; bytes[j] = carry & 255; carry >>= 8; }
      while (carry){ bytes.push(carry & 255); carry >>= 8; }
    }
    for (var k = 0; k < str.length && str[k] === "1"; k++) bytes.push(0);
    return bytes.reverse();
  }
  function sha256(bytes){
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var m = bytes.slice(), l = bytes.length * 8; m.push(0x80);
    while ((m.length % 64) !== 56) m.push(0);
    for (var s = 56; s >= 0; s -= 8) m.push(s >= 32 ? 0 : (l >>> s) & 255);
    var w = new Array(64);
    for (var off = 0; off < m.length; off += 64){
      for (var i = 0; i < 16; i++) w[i] = (m[off+4*i]<<24)|(m[off+4*i+1]<<16)|(m[off+4*i+2]<<8)|m[off+4*i+3];
      for (i = 16; i < 64; i++){
        var a0 = w[i-15], a1 = w[i-2];
        var s0 = ((a0>>>7)|(a0<<25)) ^ ((a0>>>18)|(a0<<14)) ^ (a0>>>3);
        var s1 = ((a1>>>17)|(a1<<15)) ^ ((a1>>>19)|(a1<<13)) ^ (a1>>>10);
        w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (i = 0; i < 64; i++){
        var S1 = ((e>>>6)|(e<<26)) ^ ((e>>>11)|(e<<21)) ^ ((e>>>25)|(e<<7));
        var t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var S0 = ((a>>>2)|(a<<30)) ^ ((a>>>13)|(a<<19)) ^ ((a>>>22)|(a<<10));
        var t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
      }
      H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
    }
    var out = []; H.forEach(function(x){ out.push((x>>>24)&255,(x>>>16)&255,(x>>>8)&255,x&255); }); return out;
  }
  // returns {version:[bytes], ok:true} for a valid base58check string, or {raw:bytes} if no valid checksum
  function b58check(str){
    var b = b58decode(str); if (!b) return null;
    if (b.length >= 5){
      var body = b.slice(0, -4), sum = sha256(sha256(body)).slice(0, 4), tail = b.slice(-4);
      if (sum.every(function(x, i){ return x === tail[i]; })) return { ok: true, bytes: body };
    }
    return { ok: false, bytes: b };
  }

  function b58encode(bytes){
    var digits = [0];
    for (var i = 0; i < bytes.length; i++){
      var carry = bytes[i];
      for (var j = 0; j < digits.length; j++){ carry += digits[j] << 8; digits[j] = carry % 58; carry = (carry / 58) | 0; }
      while (carry){ digits.push(carry % 58); carry = (carry / 58) | 0; }
    }
    var out = ""; for (var k = 0; k < bytes.length && bytes[k] === 0; k++) out += "1";
    for (var m = digits.length - 1; m >= 0; m--) out += ALPHA[digits[m]];
    return out;
  }
  // "41" + 20-byte hex (or bare 20-byte hex) -> T... address
  function tronFromHex(hex){
    hex = (hex || "").replace(/^0x/, "").toLowerCase();
    if (hex.length === 40) hex = "41" + hex;
    if (hex.length !== 42) return hex;
    var b = []; for (var i = 0; i < 42; i += 2) b.push(parseInt(hex.substr(i, 2), 16));
    return b58encode(b.concat(sha256(sha256(b)).slice(0, 4)));
  }

  // version byte(s) of a 25-byte base58check address -> rule key
  var VERSIONS = { "0": "btc", "5": "btc3", "48": "ltc", "50": "ltc", "30": "doge", "22": "doge", "76": "dash", "16": "dash", "65": "tron", "7352": "zec", "7357": "zec" };

  function out(q, r){ return { value: q, kind: r.kind, key: r.key, label: r.label, nets: r.nets, ofac: r.ofac || [], note: r.note || "", explorers: r.explorers }; }
  function byKey(key, kind){ for (var i = 0; i < RULES.length; i++) if (RULES[i].key === key && RULES[i].kind === (kind || "address")) return RULES[i]; return null; }
  function detect(raw){
    var q = (raw || "").trim();
    if (!q) return null;
    // Base58 strings: decode and check the checksum first, because many chains share
    // the same alphabet and length (a Dogecoin address looks like a Solana one).
    if (/^[1-9A-HJ-NP-Za-km-z]{25,44}$/.test(q) && !/^r/.test(q)){
      var c = b58check(q);
      if (c && c.ok){
        var vb = c.bytes.length === 22 ? String(c.bytes[0] * 256 + c.bytes[1]) : (c.bytes.length === 21 ? String(c.bytes[0]) : null);
        var key = vb != null ? VERSIONS[vb] : null;
        if (key === "btc3"){ var r3 = out(q, byKey("btc")); r3.note = "Addresses starting with 3 are used by Bitcoin, and also by Litecoin's older format, Bitcoin Cash and Bitcoin SV."; return r3; }
        if (key) return out(q, byKey(key));
        if (vb != null) return out(q, byKey("b58unknown"));
      }
      if (c && !c.ok && c.bytes.length === 32) return out(q, byKey("sol"));
      if (c && !c.ok && c.bytes.length === 25 && !/^[48]/.test(q)) return { value: q, kind: "unknown", key: "badsum", label: "Checksum doesn't match", nets: [], ofac: [], explorers: [] };
    }
    for (var i = 0; i < RULES.length; i++){
      if (RULES[i].key === "sol" && RULES[i].kind === "address") continue; // only via the 32-byte check above
      if (RULES[i].re.test(q)) return out(q, RULES[i]);
    }
    return { value: q, kind: "unknown", key: "unknown", label: "Not recognised", nets: [], ofac: [], explorers: [] };
  }

  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }

  // Small "Detected: … · works on …" line for under a search box
  function detectHtml(d){
    if (!d) return "";
    if (d.key === "badsum") return '<span class="det-tag det-unknown">Checksum doesn\'t match</span> <span class="det-nets">Looks like an address but one character is probably wrong. Check for a typo.</span>';
    if (d.kind === "unknown") return '<span class="det-tag det-unknown">Not a format we recognise yet</span> <span class="det-nets">Paste a full address or transaction hash.</span>';
    var chips = d.nets.map(function(n){ return '<span class="det-chip">' + esc(n) + '</span>'; }).join("");
    return '<span class="det-tag">' + esc(d.label) + '</span><span class="det-nets">' + chips + '</span>';
  }

  global.JOCDetect = { tronFromHex: tronFromHex, detect: detect, detectHtml: detectHtml, esc: esc, EVM_NETS: EVM_NETS };
})(window);
