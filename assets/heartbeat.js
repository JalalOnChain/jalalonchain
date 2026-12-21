/* JalalOnChain: chain heartbeat (top bar)
   Live Bitcoin block height + age and Ethereum gas, straight from public endpoints.
   The little trace beats once for every new Ethereum block (~12 s) and gives a big
   orange beat when a new Bitcoin block lands (~10 min). */
(function(){
  "use strict";
  var root = document.getElementById("hb");
  if (!root) return;
  var $ = function(id){ return document.getElementById(id); };
  var SIM = window.HB_SIM || null; // preview only: fake blocks, faster
  var BTC_URL = "https://mempool.space/api/v1/blocks";
  var FEE_URL = "https://mempool.space/api/v1/fees/recommended";
  var ETH_RPC = "https://ethereum-rpc.publicnode.com";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var btc = { h: 0, ts: 0, fee: null }, eth = { n: 0, gwei: null }, ok = { btc: false, eth: false };

  function fmt(n){ return n.toLocaleString("en-US"); }
  function ago(ts){
    var s = Math.max(0, Math.floor(Date.now() / 1000 - ts));
    if (s < 60) return s + "s ago";
    var m = Math.floor(s / 60); if (m < 60) return m + "m ago";
    return Math.floor(m / 60) + "h ago";
  }
  function gwei(g){ return g == null ? "\u2014" : (g < 1 ? g.toFixed(2) : g < 10 ? g.toFixed(1) : Math.round(g)) + " gwei"; }
  function flip(el, text){
    if (!el || el.textContent === text) return;
    el.textContent = text;
    if (reduce) return;
    el.classList.remove("hb-flip"); void el.offsetWidth; el.classList.add("hb-flip");
  }

  function paint(){
    flip($("hbBtc"), btc.h ? "#" + fmt(btc.h) : "\u2014");
    flip($("hbEth"), eth.n ? "#" + fmt(eth.n) : "\u2014");
    var bl = $("hbBtcLink"), el = $("hbEthLink");
    if (bl){ bl.href = btc.h ? "https://mempool.space/block/" + btc.h : "https://mempool.space/"; bl.title = btc.h ? "Bitcoin block " + fmt(btc.h) + (btc.ts ? ", mined " + ago(btc.ts) : "") + (btc.fee != null ? ". Next-block fee " + btc.fee + " sat/vB" : "") + ". Opens on mempool.space" : "mempool.space"; }
    if (el){ el.href = eth.n ? "https://etherscan.io/block/" + eth.n : "https://etherscan.io/blocks"; el.title = eth.n ? "Ethereum block " + fmt(eth.n) + ". Gas " + gwei(eth.gwei) + ". Opens on Etherscan" : "Etherscan"; }
    flip($("hbFee"), btc.fee == null ? "\u2014" : btc.fee + " sat/vB");
    flip($("hbGas"), gwei(eth.gwei));
    root.classList.toggle("hb-down", !ok.btc && !ok.eth);
  }

  /* ---- the trace ---- */
  var cv = $("hbEkg"), cx = cv && cv.getContext ? cv.getContext("2d") : null, beats = [], W = 40, H = 20, last = 0;
  if (cx){ var d = Math.min(2, window.devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cx.scale(d, d); }
  function beat(kind){ beats.push({ x: W + 4, big: kind === "btc" }); }
  function css(v, fb){ var s = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return s || fb; }
  function drawEkg(now){
    if (!cx) return;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    beats.forEach(function(b){ b.x -= dt * 26; });
    beats = beats.filter(function(b){ return b.x > -14; });
    cx.clearRect(0, 0, W, H);
    var mid = H * 0.62, line = css("--hud", "#34D399");
    cx.lineWidth = 1.4; cx.lineJoin = "round"; cx.lineCap = "round";
    // base line with the beats cut into it
    cx.strokeStyle = line; cx.globalAlpha = 0.9; cx.beginPath(); cx.moveTo(0, mid);
    beats.slice().sort(function(a, b){ return a.x - b.x; }).forEach(function(b){
      var x = b.x, a = b.big ? 8 : 5;
      cx.lineTo(x - 4, mid); cx.lineTo(x - 2.5, mid + 2); cx.lineTo(x - 1, mid - a); cx.lineTo(x + 1, mid + a * 0.55); cx.lineTo(x + 2.5, mid);
    });
    cx.lineTo(W, mid); cx.stroke();
    // big Bitcoin beats get an orange overlay
    beats.forEach(function(b){ if (!b.big) return; cx.strokeStyle = "#F5B93A"; cx.globalAlpha = 1; cx.beginPath();
      cx.moveTo(b.x - 4, mid); cx.lineTo(b.x - 2.5, mid + 2); cx.lineTo(b.x - 1, mid - 8); cx.lineTo(b.x + 1, mid + 4.4); cx.lineTo(b.x + 2.5, mid); cx.stroke(); });
    // fade the left edge
    cx.globalAlpha = 1; cx.globalCompositeOperation = "destination-out";
    var g = cx.createLinearGradient(0, 0, 18, 0); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    cx.fillStyle = g; cx.fillRect(0, 0, 18, H); cx.globalCompositeOperation = "source-over";
  }
  function loop(now){ drawEkg(now); requestAnimationFrame(loop); }

  /* ---- data ---- */
  function getBtc(){
    if (SIM) return;
    fetch(BTC_URL, { cache: "no-store" }).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(a){
      var b = a && a[0]; if (!b || !b.height) throw 0;
      if (btc.h && b.height > btc.h) beat("btc");
      btc.h = b.height; btc.ts = b.timestamp; ok.btc = true; paint();
    }).catch(function(){ ok.btc = false; paint(); });
    fetch(FEE_URL, { cache: "no-store" }).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(f){
      if (f && typeof f.fastestFee === "number"){ btc.fee = f.fastestFee; paint(); }
    }).catch(function(){});
  }
  function getEth(){
    if (SIM) return;
    fetch(ETH_RPC, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify([{ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }, { jsonrpc: "2.0", id: 2, method: "eth_gasPrice", params: [] }]) })
    .then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(res){
      var by = {}; (res || []).forEach(function(x){ by[x.id] = x.result; });
      var n = parseInt(by[1], 16), g = parseInt(by[2], 16) / 1e9;
      if (!n || isNaN(g)) throw 0;
      if (eth.n && n > eth.n) for (var i = 0; i < Math.min(3, n - eth.n); i++) setTimeout(function(){ beat("eth"); }, i * 900);
      eth.n = n; eth.gwei = g; ok.eth = true; paint();
    }).catch(function(){ ok.eth = false; paint(); });
  }

  var timers = [];
  function start(){
    stop();
    getBtc(); getEth();
    timers.push(setInterval(getBtc, 30000), setInterval(getEth, 12000), setInterval(paint, 15000));
  }
  function stop(){ timers.forEach(clearInterval); timers = []; }
  document.addEventListener("visibilitychange", function(){ if (document.hidden) stop(); else start(); });

  if (SIM){ // preview: sample numbers, an Ethereum beat every 1.6 s and a Bitcoin block every 9 s
    btc = { h: SIM.btc || 927100, ts: Date.now() / 1000 - 240, fee: SIM.fee || 3 }; eth = { n: SIM.eth || 24100000, gwei: SIM.gwei || 0.9 }; ok.btc = ok.eth = true; paint();
    setInterval(function(){ eth.n++; eth.gwei = Math.max(0.3, eth.gwei + (Math.random() - 0.5) * 0.3); beat("eth"); paint(); }, 1600);
    setInterval(function(){ btc.h++; btc.ts = Date.now() / 1000; beat("btc"); paint(); }, 9000);
  } else start();
  if (!reduce) requestAnimationFrame(loop); else drawEkg(0);
})();
