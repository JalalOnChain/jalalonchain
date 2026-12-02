/* JalalOnChain — Wallet Check
   Runs entirely in the browser. Talks only to: this site's own label files,
   Etherscan, GoPlus, mempool.space and (for .eth names) ensideas. */
(function(){
  "use strict";
  var D = window.JOCDetect, esc = D.esc;

  var ETHERSCAN_KEY = "F4JZ76GDDH4HN1KDGZ9F3W532QAS46JCZ3";
  var ETHERSCAN = "https://api.etherscan.io/v2/api";
  var GOPLUS = "https://api.gopluslabs.io/api/v1/address_security/";
  var MEMPOOL = "https://mempool.space/api/";
  var LABELS = "/data/labels/";

  var $q = document.getElementById("q"), $go = document.getElementById("go"),
      $det = document.getElementById("detect"), $out = document.getElementById("out");

  // ---------- label data ----------
  var cache = {};
  function getJSON(url){
    if (!cache[url]) cache[url] = fetch(url, { cache: "force-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); });
    return cache[url];
  }
  function risk(){ return getJSON(LABELS + "risk.json").catch(function(){ return {}; }); }
  function ofac(){ return getJSON(LABELS + "ofac.json").then(function(j){ return j.lists || {}; }).catch(function(){ return {}; }); }
  function entity(addr){
    var a = addr.toLowerCase();
    return getJSON(LABELS + "ent/" + a.slice(2, 4) + ".json").then(function(m){ return m[a] || null; }).catch(function(){ return null; });
  }

  var CAT = {
    sanctioned: { rank: 5, tag: "Sanctioned", cls: "sev" },
    hack:       { rank: 4, tag: "Hack / exploit", cls: "sev" },
    scam:       { rank: 4, tag: "Scam / drainer", cls: "sev" },
    mixer:      { rank: 3, tag: "Mixer / privacy pool", cls: "med" },
    frozen:     { rank: 2, tag: "Frozen by issuer", cls: "med" },
    watch:      { rank: 1, tag: "Flagged", cls: "med" }
  };
  var SRC = { ofac: "OFAC SDN list", scamsniffer: "Scam Sniffer", etherscan: "Etherscan label", jalalonchain: "JalalOnChain", goplus: "GoPlus Security" };

  // ---------- Etherscan ----------
  var lastCall = 0;
  function es(params){
    var wait = Math.max(0, lastCall + 230 - Date.now());
    lastCall = Date.now() + wait;
    return new Promise(function(res){ setTimeout(res, wait); }).then(function(){
      var u = new URL(ETHERSCAN);
      u.searchParams.set("chainid", "1");
      Object.keys(params).forEach(function(k){ u.searchParams.set(k, params[k]); });
      u.searchParams.set("apikey", ETHERSCAN_KEY);
      return fetch(u).then(function(r){ return r.json(); });
    }).then(function(j){
      if (j && j.jsonrpc) { if (j.error) throw new Error(j.error.message); return j.result; }
      if (j.status === "1") return j.result;
      if (j.message === "No transactions found" || (Array.isArray(j.result) && !j.result.length)) return [];
      throw new Error(typeof j.result === "string" ? j.result : (j.message || "Etherscan error"));
    });
  }

  // ---------- GoPlus ----------
  var GP_FLAGS = {
    sanctioned: ["sanctioned", "Sanctioned"], stealing_attack: ["hack", "Theft / stealing attack"],
    phishing_activities: ["scam", "Phishing"], blackmail_activities: ["scam", "Blackmail / extortion"],
    cybercrime: ["hack", "Cybercrime"], money_laundering: ["hack", "Money laundering"],
    financial_crime: ["hack", "Financial crime"], darkweb_transactions: ["hack", "Darkweb transactions"],
    fake_kyc: ["scam", "Fake KYC"], malicious_mining_activities: ["scam", "Malicious mining"],
    honeypot_related_address: ["scam", "Linked to honeypot tokens"], fake_token: ["scam", "Fake token"],
    blacklist_doubt: ["watch", "Suspected blacklist"], mixer: ["mixer", "Mixer use"],
    gas_abuse: ["watch", "Gas abuse"], reinit: ["watch", "Contract re-initialised"]
  };
  function goplus(addr){
    return fetch(GOPLUS + addr + "?chain_id=1").then(function(r){ return r.json(); }).then(function(j){
      if (!j || j.code !== 1 || !j.result) throw new Error("no result");
      var out = [];
      Object.keys(GP_FLAGS).forEach(function(k){ if (String(j.result[k]) === "1") out.push({ cat: GP_FLAGS[k][0], name: GP_FLAGS[k][1] }); });
      if (Number(j.result.number_of_malicious_contracts_created) > 0) out.push({ cat: "scam", name: "Created " + j.result.number_of_malicious_contracts_created + " malicious contract(s)" });
      return { ok: true, flags: out, source: j.result.data_source || "" };
    }).catch(function(){ return { ok: false, flags: [] }; });
  }

  // ---------- formatting ----------
  function short(a){ return a.length > 16 ? a.slice(0, 8) + "…" + a.slice(-6) : a; }
  function weiToEth(w, dec){
    dec = dec == null ? 18 : dec;
    try {
      var b = BigInt(w), base = BigInt(10) ** BigInt(dec), whole = b / base, fs = (b % base).toString().padStart(dec, "0"), nz = fs.search(/[1-9]/), keep = whole > 0n ? 4 : Math.max(4, nz + 2), frac = fs.slice(0, keep).replace(/0+$/, "");
      return whole.toLocaleString("en-US") + (frac ? "." + frac : "");
    } catch(e){ return String(w); }
  }
  function when(ts){ var d = new Date(Number(ts) * 1000); return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
  function ago(ts){
    var days = Math.floor((Date.now() / 1000 - Number(ts)) / 86400);
    if (days < 1) return "today"; if (days < 60) return days + " days ago";
    if (days < 730) return Math.round(days / 30) + " months ago"; return (days / 365).toFixed(1) + " years ago";
  }
  function link(href, text){ return '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(text) + '</a>'; }
  function addrLink(a){ return '<a class="addr" href="?q=' + esc(a) + '">' + esc(short(a)) + '</a>'; }
  function tagHtml(cat){ var c = CAT[cat] || CAT.watch; return '<span class="flag ' + c.cls + '">' + c.tag + '</span>'; }

  function verdictHtml(level, title, sub){
    return '<div class="verdict v-' + level + '"><div class="v-title">' + esc(title) + '</div><div class="v-sub">' + sub + '</div></div>';
  }
  function section(title, inner){ return '<div class="panel"><h2>' + esc(title) + '</h2>' + inner + '</div>'; }
  function explorersHtml(d, value){
    if (!d.explorers || !d.explorers.length) return "";
    return '<div class="explorers">Open in: ' + d.explorers.map(function(e){ return link(e[1] + value, e[0]); }).join(" · ") + '</div>';
  }
  function loading(msg){ $out.innerHTML = '<div class="panel"><span class="spinner"></span>' + esc(msg) + '</div>'; }

  // ---------- EVM address ----------
  function checkEvm(addr, d, ensName){
    var a = addr.toLowerCase();
    loading("Checking labels, sanctions lists and on-chain history…");
    return Promise.all([risk(), entity(a), goplus(a)]).then(function(r){
      var R = r[0], ent = r[1], gp = r[2];
      var flags = [];
      if (R[a]) flags.push({ cat: R[a][0], name: R[a][1], src: SRC[R[a][2]] || R[a][2] });
      gp.flags.forEach(function(f){
        if (!flags.some(function(x){ return x.cat === f.cat && x.src === SRC.goplus; })) flags.push({ cat: f.cat, name: f.name, src: SRC.goplus + (gp.source ? " (" + gp.source + ")" : "") });
      });
      var hist = { ok: false };
      var calls = [
        es({ module: "account", action: "balance", address: a, tag: "latest" }),
        es({ module: "proxy", action: "eth_getCode", address: a, tag: "latest" }),
        es({ module: "proxy", action: "eth_getTransactionCount", address: a, tag: "latest" }),
        es({ module: "account", action: "txlist", address: a, sort: "asc", page: 1, offset: 5 }),
        es({ module: "account", action: "txlistinternal", address: a, sort: "asc", page: 1, offset: 3 }),
        es({ module: "account", action: "txlist", address: a, sort: "desc", page: 1, offset: 1000 }),
        es({ module: "account", action: "txlistinternal", address: a, sort: "desc", page: 1, offset: 500 }),
        es({ module: "account", action: "tokentx", address: a, sort: "desc", page: 1, offset: 1000 })
      ];
      return Promise.all(calls.map(function(p){ return p.catch(function(e){ return { error: e.message }; }); })).then(function(res){
        hist.balance = res[0]; hist.code = res[1]; hist.nonce = res[2];
        hist.firstTx = Array.isArray(res[3]) ? res[3] : []; hist.firstInt = Array.isArray(res[4]) ? res[4] : [];
        hist.txs = Array.isArray(res[5]) ? res[5] : []; hist.ints = Array.isArray(res[6]) ? res[6] : []; hist.toks = Array.isArray(res[7]) ? res[7] : [];
        hist.ok = !res[0].error;
        hist.err = res[0].error || res[5].error;
        return analyse(a, d, ensName, R, ent, gp, flags, hist);
      });
    });
  }

  function analyse(a, d, ensName, R, ent, gp, flags, h){
    var isContract = h.code && typeof h.code === "string" && h.code !== "0x";
    // first funder: earliest incoming tx (normal or internal)
    var cand = [];
    h.firstTx.forEach(function(t){ if ((t.to || "").toLowerCase() === a) cand.push(t); });
    h.firstInt.forEach(function(t){ if ((t.to || "").toLowerCase() === a) cand.push(t); });
    cand.sort(function(x, y){ return Number(x.timeStamp) - Number(y.timeStamp); });
    var funder = cand[0] || null;
    var firstSeen = [h.firstTx[0], h.firstInt[0]].filter(Boolean).map(function(t){ return Number(t.timeStamp); }).sort()[0];

    // counterparties
    var cp = {};
    function add(other, dir, ts, val, sym){
      if (!other) return; other = other.toLowerCase(); if (other === a) return;
      var c = cp[other] || (cp[other] = { n: 0, inN: 0, outN: 0, last: 0, sample: "" });
      c.n++; if (dir === "in") c.inN++; else c.outN++;
      if (Number(ts) > c.last){ c.last = Number(ts); c.sample = val + " " + sym; }
    }
    h.txs.forEach(function(t){ var dir = (t.from || "").toLowerCase() === a ? "out" : "in"; add(dir === "out" ? t.to : t.from, dir, t.timeStamp, weiToEth(t.value), "ETH"); });
    h.ints.forEach(function(t){ var dir = (t.from || "").toLowerCase() === a ? "out" : "in"; add(dir === "out" ? t.to : t.from, dir, t.timeStamp, weiToEth(t.value), "ETH"); });
    h.toks.forEach(function(t){ var dir = (t.from || "").toLowerCase() === a ? "out" : "in"; add(dir === "out" ? t.to : t.from, dir, t.timeStamp, weiToEth(t.value, Number(t.tokenDecimal) || 0), t.tokenSymbol || "tokens"); });

    var exposure = [];
    Object.keys(cp).forEach(function(k){ if (R[k]) exposure.push({ addr: k, cat: R[k][0], name: R[k][1], src: SRC[R[k][2]] || R[k][2], c: cp[k] }); });
    exposure.sort(function(x, y){ return (CAT[y.cat].rank - CAT[x.cat].rank) || (y.c.n - x.c.n); });

    var top = Object.keys(cp).sort(function(x, y){ return cp[y].n - cp[x].n; }).slice(0, 8);
    var names = top.concat(funder ? [funder.from.toLowerCase()] : []);
    return Promise.all(names.map(function(x){ return entity(x).then(function(e){ return [x, e]; }); })).then(function(pairs){
      var N = {}; pairs.forEach(function(p){ N[p[0]] = p[1]; });
      render(a, d, ensName, ent, gp, flags, h, isContract, funder, firstSeen, exposure, top, cp, N, R);
    });
  }

  function render(a, d, ensName, ent, gp, flags, h, isContract, funder, firstSeen, exposure, top, cp, N, R){
    var direct = flags.slice().sort(function(x, y){ return CAT[y.cat].rank - CAT[x.cat].rank; });
    var worst = direct[0] ? direct[0].cat : null;
    var sevExp = exposure.filter(function(e){ return CAT[e.cat].cls === "sev"; });
    var mixExp = exposure.filter(function(e){ return e.cat === "mixer"; });
    var funderFlag = funder && R[funder.from.toLowerCase()];
    var level, title, sub;
    var who = ent ? esc(ent[0]) : "This address";
    if (worst === "sanctioned"){ level = "sev"; title = "Sanctioned address"; sub = who + " is on the US Treasury OFAC sanctions list. Dealing with it can be illegal for US persons and most regulated businesses."; }
    else if (worst === "hack" || worst === "scam"){ level = "sev"; title = worst === "hack" ? "Linked to a hack or exploit" : "Reported scam / drainer"; sub = who + " is directly flagged (" + esc(direct[0].name) + "). Do not send funds here."; }
    else if (worst === "mixer" || worst === "frozen" || worst === "watch"){ level = "med"; title = worst === "mixer" ? "Mixer or privacy pool" : "Flagged address"; sub = who + " is flagged as " + esc(CAT[worst].tag.toLowerCase()) + " (" + esc(direct[0].name) + ")."; }
    else if (sevExp.length || funderFlag){ level = "med"; title = "Has dealt with flagged addresses"; sub = "The address itself isn't flagged, but it has traded with " + (sevExp.length || 1) + " address" + ((sevExp.length || 1) === 1 ? "" : "es") + " tied to sanctions, hacks or scams. See exposure below."; }
    else if (mixExp.length){ level = "low"; title = "Mixer activity found"; sub = "No direct red flags, but it has sent to or received from a mixer or privacy pool."; }
    else { level = "ok"; title = "No red flags found"; sub = ent ? "Known as <b>" + esc(ent[0]) + "</b>. Not on any sanctions, hack or scam list we check." : "Not on any sanctions, hack or scam list we check. That means nothing is known about it, not that it is safe."; }
    if (firstSeen && level === "ok" && (Date.now() / 1000 - firstSeen) < 7 * 86400) sub += " Note: this wallet is less than a week old.";

    var html = verdictHtml(level, title, sub);

    // identity
    var idRows = [];
    idRows.push(["Address", '<span class="addr full">' + esc(a) + '</span>' + (ensName ? ' <span class="muted">(' + esc(ensName) + ')</span>' : "")]);
    idRows.push(["Type", esc(d.label) + (h.ok ? (isContract ? " · smart contract" : " · wallet (EOA)") : "")]);
    idRows.push(["Known as", ent ? '<b>' + esc(ent[0]) + '</b> <span class="muted">' + esc(ent[1]) + '</span>' : '<span class="muted">No public name tag</span>']);
    idRows.push(["Same address on", d.nets.map(function(n){ return '<span class="det-chip">' + esc(n) + '</span>'; }).join("")]);
    html += section("Who is it", table(idRows) + explorersHtml(d, a));

    // flags
    var fl = direct.length ? '<ul class="flags">' + direct.map(function(f){ return '<li>' + tagHtml(f.cat) + ' ' + esc(f.name) + (f.src !== f.name ? ' <span class="muted">· ' + esc(f.src) + '</span>' : "") + '</li>'; }).join("") + '</ul>'
      : '<p class="small">No direct flags on this address.</p>';
    fl += '<p class="small muted">Checked: OFAC SDN list, Scam Sniffer, Etherscan labels' + (gp.ok ? ", GoPlus Security (live)" : ' <span class="warn-txt">· GoPlus didn\'t respond, so its live check was skipped</span>') + '.</p>';
    html += section("Direct flags", fl);

    // history
    if (h.ok){
      var rows = [];
      rows.push(["ETH balance", weiToEth(h.balance) + " ETH"]);
      if (firstSeen) rows.push(["First activity", when(firstSeen) + ' <span class="muted">(' + ago(firstSeen) + ')</span>']);
      if (typeof h.nonce === "string") rows.push(["Transactions sent", parseInt(h.nonce, 16).toLocaleString("en-US")]);
      if (funder){
        var fa = funder.from.toLowerCase(), fn = N[fa], ff = R[fa];
        rows.push(["First funded by", addrLink(fa) + (fn ? ' <b>' + esc(fn[0]) + '</b>' : "") + (ff ? " " + tagHtml(ff[0]) : "") + ' <span class="muted">· ' + weiToEth(funder.value) + ' ETH on ' + when(funder.timeStamp) + '</span>']);
      }
      rows.push(["Counterparties seen", Object.keys(cp).length.toLocaleString("en-US") + ' <span class="muted">(latest ' + (h.txs.length + h.ints.length + h.toks.length).toLocaleString("en-US") + ' transfers)</span>']);
      html += section("History on Ethereum", table(rows));
    } else {
      html += section("History on Ethereum", '<p class="small warn-txt">Couldn\'t load on-chain history right now' + (h.err ? " (" + esc(h.err) + ")" : "") + '. The label checks above still apply.</p>');
    }

    // exposure
    if (exposure.length){
      var t = '<table class="list"><tr><th>Counterparty</th><th>Flag</th><th>Direction</th><th>Last</th></tr>' + exposure.slice(0, 25).map(function(e){
        var dir = (e.c.outN ? "sent " + e.c.outN + "×" : "") + (e.c.inN && e.c.outN ? ", " : "") + (e.c.inN ? "received " + e.c.inN + "×" : "");
        return '<tr><td>' + addrLink(e.addr) + '<div class="muted small">' + esc(e.name) + '</div></td><td>' + tagHtml(e.cat) + '</td><td>' + dir + '</td><td class="muted">' + when(e.c.last) + '</td></tr>';
      }).join("") + '</table>';
      html += section("Exposure to flagged addresses", t + '<p class="small muted">Based on the latest transfers only (up to 1,000 normal, 500 internal and 1,000 token transfers).</p>');
    } else if (h.ok){
      html += section("Exposure to flagged addresses", '<p class="small">None of its recent counterparties are on our lists.</p>');
    }

    // top counterparties
    if (top.length){
      var tt = '<table class="list"><tr><th>Address</th><th>Name</th><th>Transfers</th></tr>' + top.map(function(k){
        var n = N[k], r = R[k];
        return '<tr><td>' + addrLink(k) + '</td><td>' + (n ? esc(n[0]) : '<span class="muted">unknown</span>') + (r ? " " + tagHtml(r[0]) : "") + '</td><td>' + cp[k].n + '</td></tr>';
      }).join("") + '</table>';
      html += section("Who it deals with most", tt);
    }
    $out.innerHTML = html;
  }

  function table(rows){ return '<table class="kv">' + rows.map(function(r){ return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join("") + '</table>'; }

  // ---------- EVM transaction ----------
  var TOKENS = {
    "0xdac17f958d2ee523a2206206994597c13d831ec7": ["USDT", 6], "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48": ["USDC", 6],
    "0x6b175474e89094c44da98b954eedeac495271d0f": ["DAI", 18], "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2": ["WETH", 18],
    "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599": ["WBTC", 8]
  };
  function checkEvmTx(hash, d){
    loading("Looking up the transaction on Ethereum…");
    return es({ module: "proxy", action: "eth_getTransactionByHash", txhash: hash }).then(function(tx){
      if (!tx){
        $out.innerHTML = verdictHtml("info", "Not found on Ethereum mainnet", "This hash isn't an Ethereum mainnet transaction. It may be on another EVM chain; open it below.") + section("Look it up on", explorersHtml(d, hash));
        return;
      }
      return Promise.all([
        es({ module: "proxy", action: "eth_getTransactionReceipt", txhash: hash }).catch(function(){ return null; }),
        tx.blockNumber ? es({ module: "proxy", action: "eth_getBlockByNumber", tag: tx.blockNumber, boolean: "false" }).catch(function(){ return null; }) : null,
        risk()
      ]).then(function(r){
        var rc = r[0], blk = r[1], R = r[2];
        var from = tx.from.toLowerCase(), to = (tx.to || "").toLowerCase(), input = tx.input || "0x";
        var what, parties = [["From", from], ["To", to || (rc && rc.contractAddress) || ""]];
        var sel = input.slice(0, 10), extra = null;
        if (input === "0x") what = "Sent " + weiToEth(BigInt(tx.value).toString()) + " ETH";
        else if (sel === "0xa9059cbb" || sel === "0x095ea7b3"){
          var p1 = "0x" + input.slice(34, 74), amt = BigInt("0x" + (input.slice(74, 138) || "0")), tk = TOKENS[to] || [null, null];
          var sym = tk[0] || "tokens", amtTxt = tk[1] != null ? weiToEth(amt.toString(), tk[1]) : amt.toString() + " (raw units)";
          if (sel === "0xa9059cbb"){ what = "Transferred " + amtTxt + " " + sym; parties.push(["Token recipient", p1]); }
          else {
            var unlimited = amt >= (BigInt(2) ** BigInt(255));
            what = "Approved " + (unlimited ? "UNLIMITED" : amtTxt) + " " + sym + " for another address to spend";
            parties.push(["Spender", p1]);
            if (unlimited) extra = "Unlimited approvals are how most drainers empty wallets. If you didn't mean to grant this, revoke it at revoke.cash.";
          }
          parties[1][0] = "Token contract";
        } else if (!tx.to) what = "Deployed a smart contract";
        else what = "Called a smart contract (method " + sel + ")" + (BigInt(tx.value) > 0n ? " with " + weiToEth(BigInt(tx.value).toString()) + " ETH" : "");
        var status = rc ? (rc.status === "0x1" ? "Success" : "Failed") : "Pending";
        var ts = blk && blk.timestamp ? parseInt(blk.timestamp, 16) : null;
        return Promise.all(parties.map(function(p){ return p[1] ? entity(p[1]) : null; })).then(function(names){
          var worst = null;
          parties.forEach(function(p){ var f = R[(p[1] || "").toLowerCase()]; if (f && (!worst || CAT[f[0]].rank > CAT[worst[1][0]].rank)) worst = [p, f]; });
          var level = "ok", title = "No flagged parties", sub = "None of the addresses in this transaction are on the sanctions, hack or scam lists we check.";
          if (worst){
            var c = CAT[worst[1][0]];
            level = c.cls === "sev" ? "sev" : "med";
            title = worst[0][0] + " address is flagged: " + c.tag;
            var srcName = SRC[worst[1][2]] || worst[1][2];
            sub = esc(worst[1][1]) + (srcName !== worst[1][1] ? " (" + esc(srcName) + ")" : "") + ".";
          } else if (extra){ level = "med"; title = "Unlimited token approval"; sub = esc(extra); }
          var html = verdictHtml(level, title, sub);
          var rows = [["What happened", "<b>" + esc(what) + "</b>"], ["Status", status], ["When", ts ? when(ts) + ' <span class="muted">(' + ago(ts) + ')</span>' : "Not yet mined"]];
          parties.forEach(function(p, i){
            if (!p[1]) return;
            var n = names[i], f = R[p[1].toLowerCase()];
            rows.push([p[0], addrLink(p[1]) + (n ? " <b>" + esc(n[0]) + "</b>" : "") + (f ? " " + tagHtml(f[0]) : "")]);
          });
          if (rc && rc.gasUsed && tx.gasPrice) rows.push(["Fee", weiToEth((BigInt(rc.gasUsed) * BigInt(rc.effectiveGasPrice || tx.gasPrice)).toString()) + " ETH"]);
          html += section("Transaction on Ethereum", table(rows) + (extra && worst ? '<p class="small warn-txt">' + esc(extra) + '</p>' : "") + explorersHtml(d, hash));
          $out.innerHTML = html;
        });
      });
    });
  }

  // ---------- Bitcoin ----------
  function checkBtc(addr, d){
    loading("Checking the sanctions list and Bitcoin history…");
    return Promise.all([ofac(), fetch(MEMPOOL + "address/" + addr).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; })]).then(function(r){
      var hit = ofacHit(r[0], d, addr), info = r[1];
      var html = hit ? verdictHtml("sev", "Sanctioned address", "This Bitcoin address is on the US Treasury OFAC sanctions list.")
        : verdictHtml("ok", "Not on the sanctions list", "This address isn't on the OFAC SDN list. Hack and scam labels for Bitcoin are limited here, so treat this as a sanctions check.");
      var rows = [["Address", '<span class="addr full">' + esc(addr) + '</span>'], ["Type", esc(d.label)]];
      if (info && info.chain_stats){
        var s = info.chain_stats, bal = s.funded_txo_sum - s.spent_txo_sum;
        rows.push(["Balance", (bal / 1e8).toLocaleString("en-US", { maximumFractionDigits: 8 }) + " BTC"]);
        rows.push(["Transactions", s.tx_count.toLocaleString("en-US")]);
        rows.push(["Total received", (s.funded_txo_sum / 1e8).toLocaleString("en-US", { maximumFractionDigits: 8 }) + " BTC"]);
      }
      if (d.note && /^[13]/.test(addr)) rows.push(["Note", '<span class="muted">' + esc(d.note) + '</span>']);
      $out.innerHTML = html + section("Details", table(rows) + explorersHtml(d, addr));
    });
  }
  function checkBtcTx(hash, d){
    loading("Looking up the transaction on Bitcoin…");
    return Promise.all([ofac(), fetch(MEMPOOL + "tx/" + hash).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; })]).then(function(r){
      var tx = r[1], lists = r[0];
      if (!tx){ $out.innerHTML = verdictHtml("info", "Not found on Bitcoin", "It may be from another chain that uses the same hash format.") + section("Look it up on", explorersHtml(d, hash)); return; }
      var sanc = {}; (lists.XBT || []).forEach(function(x){ sanc[x] = 1; });
      var ins = tx.vin.map(function(v){ return v.prevout && v.prevout.scriptpubkey_address; }).filter(Boolean);
      var outs = tx.vout.filter(function(v){ return v.scriptpubkey_address; });
      var hits = ins.concat(outs.map(function(o){ return o.scriptpubkey_address; })).filter(function(x){ return sanc[x]; });
      var total = outs.reduce(function(s, o){ return s + o.value; }, 0);
      var html = hits.length ? verdictHtml("sev", "Involves a sanctioned address", hits.length + " address(es) in this transaction are on the OFAC SDN list.")
        : verdictHtml("ok", "No sanctioned addresses", "None of the inputs or outputs are on the OFAC SDN list.");
      var uniqIn = ins.filter(function(x, i){ return ins.indexOf(x) === i; });
      var rows = [["Status", tx.status && tx.status.confirmed ? "Confirmed" + (tx.status.block_time ? " · " + when(tx.status.block_time) : "") : "Unconfirmed"],
        ["Moved", (total / 1e8).toLocaleString("en-US", { maximumFractionDigits: 8 }) + " BTC"], ["Fee", (tx.fee / 1e8) + " BTC"],
        ["From", uniqIn.slice(0, 6).map(function(x){ return addrLink(x) + (sanc[x] ? " " + tagHtml("sanctioned") : ""); }).join("<br>") + (uniqIn.length > 6 ? "<br>+" + (uniqIn.length - 6) + " more" : "")],
        ["To", outs.slice(0, 8).map(function(o){ return addrLink(o.scriptpubkey_address) + ' <span class="muted">' + (o.value / 1e8) + ' BTC</span>' + (sanc[o.scriptpubkey_address] ? " " + tagHtml("sanctioned") : ""); }).join("<br>") + (outs.length > 8 ? "<br>+" + (outs.length - 8) + " more" : "")]];
      $out.innerHTML = html + section("Transaction", table(rows) + explorersHtml(d, hash));
    });
  }

  // ---------- 64-hex hash: Bitcoin, Tron, or an EVM hash missing its 0x ----------
  var TRONGRID = "https://api.trongrid.io/wallet/";
  var TRC20 = { "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t": ["USDT", 6, "Tether: USDT contract"], "TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8": ["USDC", 6, "Circle: USDC contract"] };
  function tronGet(method, hash){
    return fetch(TRONGRID + method + "?value=" + hash).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function checkHexTx(hash, d){
    loading("Looking the hash up on Bitcoin and Tron…");
    var h = hash.toLowerCase();
    return Promise.all([
      fetch(MEMPOOL + "tx/" + h).then(function(r){ return r.ok ? "btc" : null; }).catch(function(){ return null; }),
      tronGet("gettransactionbyid", h).then(function(j){ return j && j.txID ? j : null; })
    ]).then(function(r){
      if (r[1]) return renderTronTx(h, r[1], d);
      if (r[0]) return checkBtcTx(h, Object.assign({}, d, { explorers: [["mempool.space", "https://mempool.space/tx/"], ["Blockchair", "https://blockchair.com/bitcoin/transaction/"]] }));
      // last try: an Ethereum hash pasted without the 0x
      return es({ module: "proxy", action: "eth_getTransactionByHash", txhash: "0x" + h }).catch(function(){ return null; }).then(function(tx){
        if (tx) return checkEvmTx("0x" + h, D.detect("0x" + h));
        $out.innerHTML = verdictHtml("info", "Not found on Bitcoin, Tron or Ethereum", "It may be from another chain that uses the same hash format, or not confirmed yet.") + section("Look it up on", explorersHtml(d, h));
      });
    });
  }
  function renderTronTx(hash, tx, d){
    return Promise.all([ofac(), tronGet("gettransactioninfobyid", hash)]).then(function(r){
      var lists = r[0], info = r[1] || {};
      var sanc = {}; (lists.TRX || []).concat(lists.USDT || []).forEach(function(x){ sanc[x] = 1; });
      var c = (tx.raw_data && tx.raw_data.contract && tx.raw_data.contract[0]) || {}, v = (c.parameter && c.parameter.value) || {};
      var from = v.owner_address ? D.tronFromHex(v.owner_address) : "", to = "", what = c.type || "Transaction", tokenTo = "";
      if (c.type === "TransferContract"){ to = D.tronFromHex(v.to_address); what = "Sent " + (v.amount / 1e6).toLocaleString("en-US", { maximumFractionDigits: 6 }) + " TRX"; }
      else if (c.type === "TransferAssetContract"){ to = D.tronFromHex(v.to_address); what = "Sent " + v.amount + " units of a TRC-10 token"; }
      else if (c.type === "TriggerSmartContract"){
        to = D.tronFromHex(v.contract_address);
        var data = v.data || "", tk = TRC20[to];
        if (data.slice(0, 8) === "a9059cbb"){
          tokenTo = D.tronFromHex(data.slice(32, 72));
          var amt = BigInt("0x" + (data.slice(72, 136) || "0"));
          what = "Transferred " + (tk ? weiToEth(amt.toString(), tk[1]) + " " + tk[0] : amt.toString() + " token units");
        } else if (data.slice(0, 8) === "095ea7b3"){
          tokenTo = D.tronFromHex(data.slice(32, 72));
          var amt2 = BigInt("0x" + (data.slice(72, 136) || "0"));
          what = "Approved " + (amt2 >= (BigInt(2) ** BigInt(255)) ? "UNLIMITED " : weiToEth(amt2.toString(), tk ? tk[1] : 0) + " ") + (tk ? tk[0] : "tokens") + " for another address to spend";
        } else what = "Called a smart contract";
      }
      var ok = tx.ret && tx.ret[0] && tx.ret[0].contractRet;
      var ts = info.blockTimeStamp || (tx.raw_data && tx.raw_data.timestamp);
      var parties = [["From", from], [c.type === "TriggerSmartContract" ? "Contract" : "To", to]];
      if (tokenTo) parties.push([what.indexOf("Approved") === 0 ? "Spender" : "Token recipient", tokenTo]);
      var hit = parties.filter(function(p){ return p[1] && sanc[p[1]]; });
      var html = hit.length ? verdictHtml("sev", hit[0][0] + " address is sanctioned", "This Tron transaction involves an address on the US Treasury OFAC sanctions list.")
        : verdictHtml("ok", "No sanctioned addresses", "None of the addresses in this Tron transaction are on the OFAC SDN list. Hack and scam labels for Tron are limited here.");
      var rows = [["Network", '<span class="det-chip">Tron</span>'], ["What happened", "<b>" + esc(what) + "</b>"], ["Status", ok === "SUCCESS" ? "Success" : esc(ok || "Unknown")]];
      if (ts) rows.push(["When", when(Math.floor(ts / 1000)) + ' <span class="muted">(' + ago(Math.floor(ts / 1000)) + ')</span>']);
      parties.forEach(function(p){
        if (!p[1]) return;
        var tk = TRC20[p[1]];
        rows.push([p[0], '<a class="addr" href="?q=' + esc(p[1]) + '">' + esc(short(p[1])) + '</a>' + (tk ? " <b>" + tk[2] + "</b>" : "") + (sanc[p[1]] ? " " + tagHtml("sanctioned") : "")]);
      });
      if (info.fee) rows.push(["Fee", (info.fee / 1e6) + " TRX"]);
      $out.innerHTML = html + section("Transaction on Tron", table(rows) + '<div class="explorers">Open in: ' + link("https://tronscan.org/#/transaction/" + hash, "Tronscan") + '</div>');
    });
  }

  // ---------- other chains: sanctions only ----------
  function ofacHit(lists, d, addr){
    var a = d.key === "bch" ? addr.replace(/^bitcoincash:/, "") : addr;
    return d.ofac.some(function(k){ return (lists[k] || []).some(function(x){ return x === a || x === "bitcoincash:" + a || x.replace(/^bitcoincash:/, "") === a; }); });
  }
  function checkOther(addr, d){
    loading("Checking the sanctions list…");
    return ofac().then(function(lists){
      var hit = ofacHit(lists, d, addr);
      var html = hit ? verdictHtml("sev", "Sanctioned address", "This " + esc(d.label) + " is on the US Treasury OFAC sanctions list.")
        : verdictHtml("ok", "Not on the sanctions list", "This " + esc(d.label) + " isn't on the OFAC SDN list. Detailed history and scam labels for this chain aren't covered yet, so use the explorer links to dig further.");
      var rows = [["Address", '<span class="addr full">' + esc(addr) + '</span>'], ["Type", esc(d.label)], ["Network", d.nets.map(function(n){ return '<span class="det-chip">' + esc(n) + '</span>'; }).join("")]];
      if (d.note) rows.push(["Note", '<span class="muted">' + esc(d.note) + '</span>']);
      $out.innerHTML = html + section("Details", table(rows) + explorersHtml(d, addr));
    });
  }
  function checkTxOther(hash, d){
    $out.innerHTML = verdictHtml("info", d.label, "Detailed checks for this chain aren't available yet. Open it on an explorer:") + section("Look it up on", explorersHtml(d, hash));
    return Promise.resolve();
  }

  // ---------- ENS ----------
  function checkEns(name, d){
    loading("Resolving " + name + "…");
    return fetch("https://api.ensideas.com/ens/resolve/" + encodeURIComponent(name.toLowerCase())).then(function(r){ return r.json(); }).then(function(j){
      if (!j || !j.address) throw new Error("not found");
      return checkEvm(j.address, D.detect(j.address), name);
    }).catch(function(){
      $out.innerHTML = verdictHtml("info", "Couldn't resolve " + name, "Either the name isn't registered or the lookup service is down. Paste the 0x address instead.") + section("Look it up on", explorersHtml(d, name));
    });
  }

  // ---------- wiring ----------
  function run(value, push){
    var d = D.detect(value);
    $det.innerHTML = D.detectHtml(d);
    if (!d){ return; }
    if (push){ var u = new URL(location.href); u.searchParams.set("q", d.value); history.pushState(null, "", u); }
    document.title = (d.kind === "unknown" ? "Wallet Check" : short(d.value) + " — Wallet Check") + " · JalalOnChain";
    if (d.key === "badsum"){ $out.innerHTML = verdictHtml("info", "That address has a typo", "It's in a valid address format, but the built-in checksum doesn't match, so at least one character is wrong. Copy it again from the source."); return; }
    if (d.kind === "unknown"){ $out.innerHTML = verdictHtml("info", "We don't recognise that format", "Paste a full wallet address (0x…, bc1…, T…, a Solana address) or a transaction hash."); return; }
    $go.disabled = true;
    var p;
    if (d.kind === "name") p = checkEns(d.value, d);
    else if (d.key === "evm") p = d.kind === "tx" ? checkEvmTx(d.value, d) : checkEvm(d.value, d);
    else if (d.key === "hex64") p = checkHexTx(d.value, d);
    else if (d.key === "btc") p = d.kind === "tx" ? checkBtcTx(d.value, d) : checkBtc(d.value, d);
    else p = d.kind === "tx" ? checkTxOther(d.value, d) : checkOther(d.value, d);
    p.catch(function(e){ $out.innerHTML = '<div class="notice bad">Something went wrong: ' + esc(e.message || e) + '. Wait a moment and try again.</div>'; })
     .then(function(){ $go.disabled = false; });
  }

  $q.addEventListener("input", function(){ $det.innerHTML = D.detectHtml(D.detect($q.value)); });
  $q.addEventListener("keydown", function(e){ if (e.key === "Enter") run($q.value, true); });
  $go.addEventListener("click", function(){ run($q.value, true); });
  document.querySelectorAll("a.eg").forEach(function(el){
    el.addEventListener("click", function(e){ e.preventDefault(); var v = new URL(el.href).searchParams.get("q"); $q.value = v; run(v, true); window.scrollTo({ top: 0, behavior: "smooth" }); });
  });
  $out.addEventListener("click", function(e){
    var el = e.target.closest("a.addr");
    if (!el || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); var v = new URL(el.href).searchParams.get("q"); $q.value = v; run(v, true); window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("popstate", function(){ var v = new URL(location.href).searchParams.get("q") || ""; $q.value = v; if (v) run(v, false); else $out.innerHTML = ""; });

  getJSON(LABELS + "meta.json").then(function(m){
    document.getElementById("metaLine").textContent = "Label lists last refreshed " + new Date(m.updatedAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) + ": " +
      m.riskAddresses.toLocaleString("en-US") + " flagged EVM addresses, " + m.ofacAddresses.toLocaleString("en-US") + " sanctioned addresses across all chains, " + m.entityAddresses.toLocaleString("en-US") + " named addresses.";
  }).catch(function(){});

  var start = new URL(location.href).searchParams.get("q");
  if (start){ $q.value = start; run(start, false); }
})();
