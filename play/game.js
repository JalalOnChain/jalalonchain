/* Blockchain Runner — JalalOnChain
   A browser runner game. 100 levels in 10 worlds. All coins are pretend.
   ------------------------------------------------------------------ */
(function(){
  "use strict";

  /* ================= CONFIG ================= */
  var TOTAL_LEVELS = 100;

  var COIN = {
    btc: { sym: "\u20BF", name: "BTC", color: "#F5B93A", job: "Unlocks new worlds (rare)" },
    eth: { sym: "ETH", name: "ETH", color: "#9AA3FF", job: "Power-ups: boots, magnet, shield" },
    sol: { sym: "SOL", name: "SOL", color: "#3EE8B5", job: "Luck: revive chips, lucky miner" },
    trx: { sym: "TRX", name: "TRX", color: "#FF5A6A", job: "Hearts: armour and extra lives" }
  };
  var COIN_KEYS = ["btc", "eth", "sol", "trx"];

  var WORLDS = [
    { name: "Genesis Block",    bg: ["#0B1220", "#0f1b33"], accent: "#34D399", ground: "#1a2a44" },
    { name: "The Mempool",      bg: ["#0d1030", "#1a1f4d"], accent: "#818CF8", ground: "#24295a" },
    { name: "Bridge Crossing",  bg: ["#061a1f", "#0b2d35"], accent: "#2DD4BF", ground: "#12404a" },
    { name: "Mixer Maze",       bg: ["#150d24", "#25163d"], accent: "#C084FC", ground: "#34204f" },
    { name: "DeFi Canyon",      bg: ["#191208", "#2b1f0c"], accent: "#FBBF24", ground: "#3d2c10" },
    { name: "Layer 2 Skyway",   bg: ["#071827", "#0d2a44"], accent: "#38BDF8", ground: "#123a5c" },
    { name: "Validator Valley", bg: ["#081a10", "#0f2e1c"], accent: "#4ADE80", ground: "#164228" },
    { name: "Rug Pull Ridge",   bg: ["#04060b", "#0b0f1a"], accent: "#94A3B8", ground: "#161d2b" },
    { name: "Exploit Zone",     bg: ["#1c080c", "#310e16"], accent: "#FB7185", ground: "#4a1420" },
    { name: "The Final Block",  bg: ["#0f1220", "#1d2240"], accent: "#FDE68A", ground: "#2a3058" }
  ];
  var WORLD_COST_BTC = [0, 5, 8, 11, 14, 17, 20, 24, 28, 32]; // index = world (0-based)

  var UPGRADES = [
    { id: "armor",  name: "Armour plating", coin: "trx", desc: "+1 heart every run.", costs: [30, 70, 130, 210] },
    { id: "boots",  name: "Rocket boots",   coin: "eth", desc: "Double jump: tap jump again in the air.", costs: [30] },
    { id: "magnet", name: "Coin magnet",    coin: "eth", desc: "Pulls nearby coins in. Each level reaches further.", costs: [10, 20, 35, 55, 80] },
    { id: "lucky",  name: "Lucky miner",    coin: "sol", desc: "Chance to get double coins on every pickup.", costs: [25, 55, 95, 145, 210] }
  ];
  var GEAR = [
    { id: "heart",  name: "Spare heart",  coin: "trx", price: 8,  desc: "+1 heart for one run." },
    { id: "shield", name: "Firewall shield", coin: "eth", price: 8, desc: "Blocks the first hit in a run." },
    { id: "mega",   name: "Mega magnet",  coin: "eth", price: 12, desc: "Huge coin pull for the first 15 seconds." },
    { id: "revive", name: "Revive chip",  coin: "sol", price: 20, desc: "Keep running after you lose your last heart." }
  ];
  var GEAR_MAX = 9;
  // outfits are looks only; they don't change how the game plays
  var COSTUMES = [
    { id: "detective", name: "Investigator",       body: "coat",   hat: "fedora",  main: "#3b4a63", dark: "#2c384d", trim: "#34D399", how: "Free" },
    { id: "hoodie",    name: "Hoodie Analyst",     body: "hoodie", hat: "hood",    main: "#4a5568", dark: "#2d3748", trim: "#9AA3FF", coin: "trx", price: 60 },
    { id: "operator",  name: "Node Operator",      body: "vest",   hat: "hardhat", main: "#F97316", dark: "#c2570c", trim: "#F5F5F5", coin: "sol", price: 80 },
    { id: "officer",   name: "Compliance Officer", body: "suit",   hat: "none",    main: "#1f2937", dark: "#111827", trim: "#FF5A6A", coin: "eth", price: 60 },
    { id: "ninja",     name: "Whitehat Ninja",     body: "ninja",  hat: "band",    main: "#151a24", dark: "#0b0f17", trim: "#F5F5F5", coin: "btc", price: 4 },
    { id: "gold",      name: "Final Block Gold",   body: "armor",  hat: "miner",   main: "#E0A82E", dark: "#a8791a", trim: "#FDE68A", need: 50, how: "Clear level 50" }
  ];
  function costume(){ var id = (typeof save !== "undefined" && save && save.costume) || "detective"; return COSTUMES.filter(function(c){ return c.id === id; })[0] || COSTUMES[0]; }
  var BAD = ["SPAM", "SCAM", "PONZI", "EXPLOIT"];
  // moving threats. Every one that touches you costs a heart AND does its own damage.
  var THREAT = {
    spam:    { name: "SPAM",    from: 2, color: "#F5B93A", hit: "SPAMMED",   reward: { trx: 1 } },
    scam:    { name: "SCAM",    from: 4, color: "#3EE8B5", hit: "FAKE AIRDROP", reward: { sol: 1 } },
    poison:  { name: "POISON",  from: 5, color: "#4FD1FF", hit: "POISONED",  reward: { sol: 3 } },
    ponzi:   { name: "PONZI",   from: 6, color: "#C084FC", hit: "COLLAPSED", reward: { eth: 1, trx: 1 } },
    airdrop: { name: "AIRDROP", from: 3, color: "#FDE68A", hit: "FAKE AIRDROP", reward: { sol: 1 } },
    drainer: { name: "DRAINER", from: 8, color: "#FF4F7B", hit: "DRAINED",   reward: { eth: 1, sol: 1 } }
  };
  var DROP_REAL = ["\u2713 SOL AIRDROP", "\u2713 ETH AIRDROP", "\u2713 TRX AIRDROP", "\u2713 VERIFIED DROP"];
  var DROP_FAKE = ["FREE 1000 ETH!!", "CLAIM NOW \u23F0", "S0L AIRDR0P", "ETHH GIVEAWAY", "100x BONUS!!!", "CONNECT WALLET"];
  var THREAT_ORDER = ["spam", "airdrop", "scam", "poison", "ponzi", "drainer"];

  /* ================= SAVE (swap for a server store later) ================= */
  // To add player accounts later, implement a RemoteStore with the same
  // load()/save() shape (e.g. Supabase/Firebase) and pick it here.
  var LocalStore = {
    key: "jocBlockchainRunner.v1",
    load: function(){ try { return JSON.parse(localStorage.getItem(this.key) || "null"); } catch(e){ return null; } },
    save: function(data){ try { localStorage.setItem(this.key, JSON.stringify(data)); } catch(e){} }
  };
  var Store = LocalStore;

  function freshSave(){
    return { v: 1, coins: { btc: 0, eth: 0, sol: 0, trx: 0 }, maxLevel: 1, worlds: 1, stars: {},
             upg: { armor: 0, boots: 0, magnet: 0, lucky: 0 }, gear: { heart: 0, shield: 0, mega: 0, revive: 0 },
             sound: true, costume: "detective", owned: ["detective"] };
  }
  var save = Object.assign(freshSave(), Store.load() || {});
  if (!save.owned) save.owned = ["detective"]; if (!save.costume) save.costume = "detective";
  ["coins", "upg", "gear"].forEach(function(k){ save[k] = Object.assign(freshSave()[k], save[k] || {}); });
  function persist(){ Store.save(save); renderWallet(); }

  /* ================= DOM HELPERS ================= */
  var $ = function(id){ return document.getElementById(id); };
  function chip(k, n){ return '<span class="chip ' + k + '"><i>' + COIN[k].sym + '</i>' + (n == null ? COIN[k].name : n) + '</span>'; }
  function priceChip(k, n){ return '<span class="chip ' + k + '"><i>' + COIN[k].sym + '</i>' + n + (COIN[k].sym.length > 1 ? '' : ' ' + COIN[k].name) + '</span>'; }
  function renderWallet(){ $("wallet").innerHTML = COIN_KEYS.map(function(k){ return chip(k, Math.floor(save.coins[k])); }).join(""); }
  var toastT = 0;
  function toast(msg){ var t = $("toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(function(){ t.style.display = "none"; }, 1800); }
  var screens = ["scrTitle", "scrHelp", "scrMap", "scrShop", "scrPre", "scrPause", "scrWin", "scrLose"];
  function show(id){ screens.forEach(function(s){ $(s).classList.toggle("on", s === id); }); document.body.classList.toggle("playing", !id); }

  /* ================= SOUND ================= */
  var actx = null;
  function beep(freq, dur, type, vol){
    if (!save.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "square"; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.05, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch(e){}
  }
  var sfx = {
    jump: function(){ beep(520, .12, "square", .04); },
    coin: function(k){ beep({ btc: 1320, eth: 990, sol: 1180, trx: 880 }[k], .08, "triangle", .05); },
    hit: function(){ beep(140, .25, "sawtooth", .06); },
    win: function(){ [660, 880, 1100, 1320].forEach(function(f, i){ setTimeout(function(){ beep(f, .14, "triangle", .05); }, i * 110); }); },
    lose: function(){ [400, 300, 200].forEach(function(f, i){ setTimeout(function(){ beep(f, .2, "sawtooth", .05); }, i * 140); }); }
  };

  /* ================= LEVEL GENERATION ================= */
  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function worldOf(level){ return Math.floor((level - 1) / 10); }
  var HEX = "0123456789abcdef";
  function hx(R, n){ var o = ""; for (var i = 0; i < n; i++) o += HEX[Math.floor(R() * 16)]; return o; }
  function makeAddr(R){ return { a: hx(R, 4), m: hx(R, 4), z: hx(R, 4) }; }
  function fakeAddr(a, R){ var m; do { m = hx(R, 4); } while (m === a.m); return { a: a.a, m: m, z: a.z }; } // same start and end, different middle
  function addrStr(o){ return "0x" + o.a + "\u00B7" + o.m + "\u2026" + o.z; }

  function buildLevel(level){
    var R = rng(level * 9973 + 17), w = worldOf(level), boss = level % 10 === 0;
    var speed = 280 + level * 4;
    var length = Math.round(speed * (22 + level * 0.28) * (boss ? 1.25 : 1));
    var obs = [], coins = [];
    var types = ["block"];
    if (level >= 3) types.push("pit");
    if (w >= 1 || level >= 7) types.push("drone");
    if (w >= 2 || level >= 9) types.push("laser");
    var btcW = 0.03 + w * 0.002;
    function coinType(){ var r = R(); if (r < btcW) return "btc"; if (r < btcW + 0.15) return "eth"; if (r < btcW + 0.45) return "sol"; return "trx"; }
    function coinLine(x0, n, y){ for (var i = 0; i < n; i++) coins.push({ x: x0 + i * 34, y: y, k: coinType() }); }
    function coinArc(xc, span, peak){ for (var i = 0; i < 5; i++){ var t = i / 4; coins.push({ x: xc - span / 2 + span * t, y: GY - 34 - peak * Math.sin(Math.PI * t), k: coinType() }); } }

    var x = speed * 2.2;
    var minGapT = Math.max(0.78, 1.05 - level * 0.0035), maxGapT = Math.max(1.05, 1.75 - level * 0.007);
    while (x < length - speed * 1.6){
      var t = types[Math.floor(R() * types.length)];
      var o;
      if (t === "block"){
        var tall = w >= 3 && R() < 0.25;
        o = { t: "block", x: x, w: 46 + Math.floor(R() * 14), h: tall ? 72 + Math.floor(R() * 12) : 34 + Math.floor(R() * 30), lab: BAD[Math.floor(R() * BAD.length)] };
        coinArc(x + o.w / 2, speed * 0.55, o.h + 40);
      } else if (t === "pit" && w === 2 && R() < 0.6){
        // BRIDGE: a long gap between two chains with a moving relayer platform in it
        var gw = Math.round(speed * 1.15);
        o = { t: "pit", x: x, w: gw, lab: "BRIDGE", plat: { off: Math.round(speed * 0.33), w: Math.round(speed * 0.42), amp: 14 + level * 0.3, ph: R() * 6.28 } };
        coinLine(x + o.plat.off + 10, 3, GY - 70);
      } else if (t === "pit" && (w === 2 || w === 7) && R() < 0.5){
        // TX FAILED planks (bridge) / RUG PULL carpet (rug pull ridge): looks solid, then drops away
        o = { t: "drop", x: x, w: Math.round(Math.min(speed * 0.45, 200)), kind: w === 2 ? "tx" : "rug", gone: false, tm: 0 };
        coinArc(x + o.w / 2, o.w + 60, 90);
      } else if (t === "pit"){
        var pw = Math.min(70 + level * 1.3, speed * 0.42, 190);
        o = { t: "pit", x: x, w: Math.round(pw * (0.8 + R() * 0.2)), lab: w === 4 ? "LP POOL" : BAD[Math.floor(R() * BAD.length)], pool: w === 4 };
        coinArc(x + o.w / 2, o.w + 60, 90);
      } else if (t === "drone"){
        var low = R() < 0.4;
        o = { t: "drone", x: x, w: 34, cy: low ? GY - 22 : GY - 60, ph: R() * 6.28, low: low };
        if (low) coinArc(x + 17, speed * 0.5, 110); else coinLine(x - 40, 4, GY - 14);
      } else {
        o = { t: "laser", x: x, w: 22, ph: R() * 6.28 };
        coinLine(x - 50, 5, GY - 14);
      }
      if (w === 8 && (o.t === "block" || o.t === "laser")){ o.glitch = true; o.ph = R() * 6.28; } // EXPLOIT ZONE: things flicker in and out
      if (w === 4 && o.t === "block" && R() < 0.45){ // DEFI CANYON: a yield-boost pad before some blocks
        obs.push({ t: "boost", x: x - Math.round(speed * 0.28), w: 34 });
        coinArc(x + o.w / 2, speed * 0.7, 190);
      }
      obs.push(o);
      var gap = speed * (minGapT + R() * (maxGapT - minGapT));
      if (R() < 0.35) coinLine(x + o.w + gap * 0.35, 3, GY - 30 - Math.floor(R() * 3) * 26);
      x += o.w + gap;
    }
    obs.sort(function(a, b){ return a.x - b.x; });
    var mixers = [];
    if (w === 3 || (boss && w > 3)){
      var nm = w === 3 ? 3 : 1;
      for (var mi = 0; mi < nm; mi++){
        var mx = Math.round(length * (mi + 1) / (nm + 1)), R3 = rng(level * 31 + mi);
        obs = obs.filter(function(o){ return o.x + o.w < mx - speed * 0.9 || o.x > mx + speed * 0.9; });
        coins = coins.filter(function(c){ return c.x < mx - speed * 0.9 || c.x > mx + speed * 0.9; });
        var n = 8 + Math.floor(R3() * 3);
        mixers.push({ x: mx, n: n, traced: Math.floor(R3() * n), spin: 1.6 + level * 0.01, taken: [] });
      }
    }
    var threats = [], R2 = rng(level * 7919 + 3);
    var tTypes = THREAT_ORDER.filter(function(k){ return level >= THREAT[k].from; });
    if (level >= 2){
      // how many threat waves: grows steadily with level (2 at level 2, ~24 at level 100)
      var N = Math.min(26, Math.round(1.6 + level * 0.23)) + (boss ? 3 : 0);
      var span = length - speed * 7;
      for (var ti = 0; ti < N; ti++){
        // the newest threat type for this level shows up more often, so each level has a "theme"
        var newest = tTypes[tTypes.length - 1], tk = R2() < 0.35 ? newest : tTypes[Math.floor(R2() * tTypes.length)];
        var tx = speed * 4 + span * (ti + 0.2 + R2() * 0.6) / N;
        if (tk === "poison"){ // keep the two gates clear of obstacles
          for (var g = 0; g < 80; g++){ var clash = obs.some(function(o){ return o.x < tx + speed * 0.8 && o.x + o.w > tx - speed * 0.8; }); if (!clash) break; tx += 37; }
        }
        if (mixers.some(function(m){ return Math.abs(m.x - tx) < speed * 1.4; })) continue;
        threats.push({ k: tk, x: tx, n: tk === "spam" ? Math.min(5, 2 + Math.floor(level / 20)) : 1 });
      }
      threats.sort(function(a, b){ return a.x - b.x; });
    }
    var addr = makeAddr(R2), fake = fakeAddr(addr, R2);
    return { level: level, world: w, boss: boss, speed: speed, length: length, obs: obs, coins: coins, totalCoins: coins.length, threats: threats, addr: addr, mixers: mixers };
  }

  /* ================= CANVAS ================= */
  var cv = $("cv"), ctx = cv.getContext("2d");
  var H = 360, GY = 300, W = 640, scale = 1, PX = 120, offY = 0, MINW = 560;
  function resize(){
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    scale = Math.min(cv.height / H, cv.width / MINW); W = cv.width / scale; PX = Math.min(150, Math.max(90, W * 0.2));
    offY = Math.max(0, (cv.height - H * scale) * 0.42);
    if (state === "menu") drawIdle(0);
  }
  window.addEventListener("resize", resize);

  /* ================= GAME STATE ================= */
  var state = "menu", lv = null, run = null, lastT = 0, idleT = 0;
  var GRAV = 2600, JUMP_V = 860;

  function newRun(level, gearUse){
    lv = buildLevel(level);
    var hearts = 3 + save.upg.armor + (gearUse.heart ? 1 : 0);
    run = { d: 0, y: GY, vy: 0, ground: true, jumps: 0, slide: 0, hearts: hearts, maxHearts: hearts, hits: 0, inv: 0,
            shield: !!gearUse.shield, mega: gearUse.mega ? 15 : 0, got: { btc: 0, eth: 0, sol: 0, trx: 0 }, taken: 0,
            t: 0, fx: [], over: false, revived: false,
            foes: [], shots: [], cool: 0, flash: 0, poison: 0, spam: 0, ti: 0, wi: 0, banner: null, popups: [] };
    lv.coins.forEach(function(c){ c.taken = false; c.px = c.x; c.py = c.y; });
    lv.obs.forEach(function(o){ o.gone = false; o.tm = 0; o.used = false; o.hitDone = false; });
    lv.mixers.forEach(function(m){ m.taken = []; });
  }

  function playerBox(){
    var sl = run.slide > 0;
    var h = sl ? 26 : 54, w = sl ? 38 : 28;
    return { x0: run.d - w / 2 + 3, x1: run.d + w / 2 - 3, y0: run.y - h + 3, y1: run.y - 1 };
  }
  function overGround(x){
    for (var i = 0; i < lv.obs.length; i++){ var o = lv.obs[i]; if ((o.t === "pit" || (o.t === "drop" && o.gone)) && x > o.x + 6 && x < o.x + o.w - 6) return false; if (o.x > x + 400) break; }
    return true;
  }
  function platTop(o, t){ return GY - 26 - o.plat.amp * (0.5 + 0.5 * Math.sin(t * 1.6 + o.plat.ph)); }
  function glitchOn(o){ return !o.glitch || Math.sin(run.t * 3.2 + o.ph) > -0.3; }
  function jump(){
    if (state !== "run") return;
    var maxJ = save.upg.boots ? 2 : 1;
    if (run.ground || run.jumps < maxJ){
      if (!run.ground && run.jumps === 0) run.jumps = 1;
      run.vy = -JUMP_V * (run.jumps >= 1 && !run.ground ? 0.9 : 1); run.ground = false; run.jumps++; run.slide = 0; sfx.jump();
    }
  }
  function slide(){
    if (state !== "run") return;
    if (!run.ground){ run.vy = Math.max(run.vy, 900); }
    run.slide = 0.6;
  }
  function shoot(){
    if (state !== "run" || run.cool > 0) return;
    run.cool = 0.28; run.flash = 0.08;
    var low = run.slide > 0 && run.ground;
    run.shots.push({ rx: 18, y: run.y - (low ? 14 : 32), life: 0.9 });
    beep(1500, .05, "square", .03);
  }
  function takeCoins(k, n){ // from this run first, then from the wallet
    var fromRun = Math.min(run.got[k], n); run.got[k] -= fromRun;
    var rest = n - fromRun; if (rest > 0){ save.coins[k] = Math.max(0, save.coins[k] - rest); persist(); }
  }
  function foeHit(f){
    var T = THREAT[f.k], y = run.y - 80;
    if (run.inv > 0) return;
    if (run.shield){ run.shield = false; run.inv = 1.0; run.fx.push({ t: "txt", x: run.d, y: y, s: "SHIELD BLOCKED " + T.name, c: "#9AA3FF", life: 1.2 }); beep(300, .15, "triangle", .05); return; }
    (run.hitLog = run.hitLog || []).push(f.k);
    var msg = T.hit + "  -1 \u2665";
    if (f.k === "spam"){ run.spam = 3; takeCoins("trx", 1); msg += " -1 TRX"; run.popups = []; for (var i = 0; i < 5; i++) run.popups.push({ x: Math.random(), y: Math.random(), s: ["FREE AIRDROP!!", "CLAIM 1000 ETH", "YOU WON!!!", "CONNECT WALLET", "100x GEM \uD83D\uDE80"][i] }); }
    else if (f.k === "scam"){ takeCoins("sol", 2); msg += " -2 SOL"; }
    else if (f.k === "ponzi"){ COIN_KEYS.forEach(function(k){ var n = Math.ceil(run.got[k] * 0.3); if (n){ run.got[k] -= n; msg += " -" + n + " " + COIN[k].name; } }); }
    else if (f.k === "drainer"){ takeCoins("eth", 1); takeCoins("sol", 1); takeCoins("trx", 1); msg += " -1 ETH -1 SOL -1 TRX"; }
    run.fx.push({ t: "txt", x: run.d + 40, y: y, s: msg, c: T.color, life: 1.6 });
    run.hearts--; run.hits++; run.inv = 1.4; sfx.hit();
    if (run.hearts <= 0) lose();
  }
  function gatePass(f){ // address poisoning gates: pick the one that matches YOUR wallet
    var up = run.y < GY - 80, correct = up === f.upOK;
    var shown = up ? f.top : f.bot;
    if (correct){
      run.got.sol += 3; sfx.coin("sol");
      run.fx.push({ t: "txt", x: run.d + 30, y: run.y - 90, s: "\u2713 RIGHT ADDRESS  +3 SOL", c: "#4FD1FF", life: 1.4 });
    } else {
      if (run.inv > 0) return;
      if (run.shield){ run.shield = false; run.inv = 1.0; run.fx.push({ t: "txt", x: run.d, y: run.y - 90, s: "SHIELD BLOCKED POISON", c: "#9AA3FF", life: 1.2 }); return; }
      run.poison = 6; run.poisonTo = addrStr(shown);
      run.fx.push({ t: "txt", x: run.d + 40, y: run.y - 90, s: "POISONED  -1 \u2665  wrong address!", c: "#4FD1FF", life: 1.6 });
      (run.hitLog = run.hitLog || []).push("poison");
      run.hearts--; run.hits++; run.inv = 1.4; sfx.hit();
      if (run.hearts <= 0) lose();
    }
  }
  function catchDrop(f){
    if (f.real){
      run.got.sol += 3; run.got.eth += 1; sfx.coin("sol");
      run.fx.push({ t: "txt", x: run.d + 20, y: run.y - 90, s: "REAL AIRDROP \u2713  +3 SOL +1 ETH", c: "#34D399", life: 1.4 });
    } else {
      if (run.inv > 0) return;
      if (run.shield){ run.shield = false; run.inv = 1.0; run.fx.push({ t: "txt", x: run.d, y: run.y - 90, s: "SHIELD BLOCKED FAKE AIRDROP", c: "#9AA3FF", life: 1.2 }); return; }
      takeCoins("sol", 2); takeCoins("trx", 2);
      run.fx.push({ t: "txt", x: run.d + 30, y: run.y - 90, s: "FAKE AIRDROP! you signed a drainer  -1 \u2665 -2 SOL -2 TRX", c: "#FF5A6A", life: 1.8 });
      (run.hitLog = run.hitLog || []).push("airdrop");
      run.hearts--; run.hits++; run.inv = 1.4; sfx.hit();
      if (run.hearts <= 0) lose();
    }
  }
  function foeKilled(f){
    if (f.k === "airdrop" && f.real){
      run.fx.push({ t: "txt", x: run.d + f.rx, y: f.y - 22, s: "OOPS, THAT ONE WAS REAL", c: "#FDE68A", life: 1.1 });
      run.fx.push({ t: "boom", x: run.d + f.rx, y: f.y, c: "#FDE68A", life: 0.35 }); return;
    }
    var T = THREAT[f.k], parts = [];
    Object.keys(T.reward).forEach(function(k){ run.got[k] += T.reward[k]; parts.push("+" + T.reward[k] + " " + COIN[k].name); });
    run.fx.push({ t: "txt", x: run.d + f.rx, y: f.y - 22, s: "BLOCKED " + (f.k === "airdrop" ? "FAKE AIRDROP" : T.name), c: T.color, life: 0.9 });
    run.fx.push({ t: "txt", x: run.d + f.rx, y: f.y - 6, s: parts.join(" "), c: "#E7ECF5", life: 0.9 });
    run.fx.push({ t: "boom", x: run.d + f.rx, y: f.y, c: T.color, life: 0.35 });
    beep(220, .12, "sawtooth", .05);
  }

  function hurt(){
    if (run.inv > 0) return;
    if (run.shield){ run.shield = false; run.inv = 1.0; run.fx.push({ t: "txt", x: run.d, y: run.y - 70, s: "SHIELD", life: 1 }); beep(300, .15, "triangle", .05); return; }
    run.hearts--; run.hits++; run.inv = 1.4; sfx.hit();
    run.fx.push({ t: "txt", x: run.d, y: run.y - 70, s: "-1 \u2665", life: 1 });
    if (run.hearts <= 0) lose();
  }

  function update(dt){
    // VERIFY MODE: the game slows down while a poison gate or an airdrop needs checking
    // first a ~2 second near-pause with a scan animation, then slow motion until you've decided
    var need = 1, realDt = dt;
    run.foes.forEach(function(f){
      if (f.gate && !f.passed){
        if (!f.scanned && f.rx < Math.min(W * 0.55, W - PX - 150)){ f.scanned = true; f.scan = 1.0; run.scanGate = f; beep(520, .12, "sine", .04); }
        if (f.scan > 0){ f.scan -= realDt; need = Math.min(need, 0.04); }
      }
      if (f.k === "airdrop" && f.rx > -20 && f.rx < W - PX - 20){
        if (!f.scanned && f.y > 70){ f.scanned = true; f.scan = 0.5; beep(520, .12, "sine", .04); }
        if (f.scan > 0){ f.scan -= realDt; need = Math.min(need, 0.04); }
      }
    });
    run.ts = run.ts || 1; run.ts += (need - run.ts) * Math.min(1, dt * (need < run.ts ? 14 : 8));
    run.verify = need < 1;
    dt *= run.ts;
    run.t += dt;
    var sp = lv.speed;
    run.d += sp * dt;
    if (run.inv > 0) run.inv -= dt;
    if (run.slide > 0) run.slide -= dt;
    if (run.mega > 0) run.mega -= dt;

    // vertical
    var prevY = run.y;
    run.vy += GRAV * dt; run.y += run.vy * dt;
    var solid = overGround(run.d), landed = false;
    // moving bridge platforms
    for (var pi = 0; pi < lv.obs.length; pi++){ var po = lv.obs[pi]; if (po.x > run.d + 50) break; if (!po.plat) continue;
      var px0 = po.x + po.plat.off, top = platTop(po, run.t);
      if (run.d > px0 - 6 && run.d < px0 + po.plat.w + 6 && run.vy >= 0 && prevY <= top + 10 && run.y >= top){ run.y = top; run.vy = 0; run.ground = true; run.jumps = 0; landed = true; } }
    // drop-away planks: start falling once you're close (rug) or once you step on them (tx)
    for (var di = 0; di < lv.obs.length; di++){ var dob = lv.obs[di]; if (dob.x > run.d + lv.speed) break; if (dob.t !== "drop" || dob.gone) continue;
      var trig = dob.kind === "rug" ? run.d > dob.x - lv.speed * 0.35 : (run.d > dob.x + 4 && run.d < dob.x + dob.w && run.ground);
      if (trig || dob.tm > 0){ dob.tm += dt; if (dob.tm > (dob.kind === "rug" ? 0.25 : 0.3)){ dob.gone = true; run.fx.push({ t: "txt", x: dob.x + dob.w / 2, y: GY - 20, s: dob.kind === "rug" ? "RUG PULLED!" : "TX FAILED", c: "#FF5A6A", life: 1 }); } } }
    // yield boost pads
    for (var bi = 0; bi < lv.obs.length; bi++){ var bo = lv.obs[bi]; if (bo.x > run.d + 40) break; if (bo.t !== "boost" || bo.used) continue;
      if (run.ground && run.d > bo.x && run.d < bo.x + bo.w){ bo.used = true; run.vy = -1180; run.ground = false; run.jumps = 1; run.y -= 1; run.fx.push({ t: "txt", x: run.d, y: run.y - 70, s: "YIELD BOOST!", c: "#FBBF24", life: 0.8 }); beep(660, .15, "triangle", .05); } }
    if (!landed){
      if (solid && run.y >= GY && run.vy >= 0 && prevY <= GY + 4){ run.y = GY; run.vy = 0; run.ground = true; run.jumps = 0; } // once you drop into a gap you can't pop back out
      else if (!solid && run.y >= GY) { run.ground = false; }
      else if (run.y < GY && run.vy !== 0) run.ground = false;
    }
    if (run.y > GY + 90){ // fell through a broken link
      var p = null; for (var i = 0; i < lv.obs.length; i++){ var o = lv.obs[i]; if ((o.t === "pit" || o.t === "drop") && run.d > o.x - 10 && run.d < o.x + o.w + 10){ p = o; break; } }
      if (p) run.d = p.x + p.w + 16;
      run.y = GY; run.vy = 0; run.ground = true; run.jumps = 0;
      run.inv = 0; hurt();
      if (state !== "run") return;
    }

    // obstacles
    var b = playerBox();
    for (var j = 0; j < lv.obs.length; j++){
      var ob = lv.obs[j];
      if (ob.x > run.d + 60) break;
      if (ob.x + ob.w < run.d - 60) continue;
      var hit = false;
      if (!glitchOn(ob)) continue;
      if (ob.t === "block") hit = b.x1 > ob.x && b.x0 < ob.x + ob.w && b.y1 > GY - ob.h;
      else if (ob.t === "drone"){ var cy = ob.cy + Math.sin(run.t * 4 + ob.ph) * 5; hit = b.x1 > ob.x + 4 && b.x0 < ob.x + ob.w - 4 && b.y1 > cy - 13 && b.y0 < cy + 13; }
      else if (ob.t === "laser") hit = b.x1 > ob.x + 4 && b.x0 < ob.x + ob.w - 4 && b.y0 < GY - 40;
      if (hit && !ob.hitDone){ ob.hitDone = true; hurt(); if (state !== "run") return; }
    }

    // threats: positions are kept relative to the robot (rx = 0 is the robot)
    if (run.cool > 0) run.cool -= dt;
    if (run.flash > 0) run.flash -= dt;
    if (run.poison > 0) run.poison -= dt;
    if (run.spam > 0) run.spam -= dt;
    var edge = W - PX + 30;
    // warning banner ~1.6 s before each threat arrives
    while (run.wi < lv.threats.length && run.d >= lv.threats[run.wi].x - sp * 1.6){
      var wt = lv.threats[run.wi++]; run.banner = { k: wt.k, life: 1.6 };
    }
    if (run.banner){ run.banner.life -= dt; if (run.banner.life <= 0) run.banner = null; }
    while (run.ti < lv.threats.length && run.d >= lv.threats[run.ti].x){
      var th = lv.threats[run.ti++];
      for (var q = 0; q < th.n; q++){
        var f = { k: th.k, t: 0, alive: true, hp: th.k === "ponzi" || th.k === "drainer" ? 2 : 1 };
        if (th.k === "spam"){ f.rx = edge + q * 46; f.base = GY - 52 - (q % 2) * 12; f.ph = q * 1.3; f.y = f.base; }
        else if (th.k === "scam"){ f.rx = edge; f.y = GY - 12; }
        else if (th.k === "ponzi"){ f.rx = edge; f.y = GY - 18; f.vy = -420; }
        else if (th.k === "drainer"){ f.rx = edge; f.y = GY - 16; }
        else if (th.k === "airdrop"){ f.rx = edge * 0.8; f.y = -30; f.real = Math.random() < 0.5; f.hp = 1;
          f.txt = f.real ? DROP_REAL[Math.floor(Math.random() * DROP_REAL.length)] : DROP_FAKE[Math.floor(Math.random() * DROP_FAKE.length)]; }
        else if (th.k === "poison"){ f.rx = edge + 40; f.y = GY - 60; f.gate = true; f.upOK = Math.random() < 0.5;
          var fk = fakeAddr(lv.addr, Math.random); f.top = f.upOK ? lv.addr : fk; f.bot = f.upOK ? fk : lv.addr; }
        run.foes.push(f);
      }
    }
    var lvl = lv.level;
    run.foes.forEach(function(f){
      if (!f.alive) return;
      f.t += dt;
      if (f.k === "spam"){ f.rx -= (sp * 0.5 + 60 + lvl) * dt; f.y = f.base + Math.sin(f.t * 5 + f.ph) * 26; }
      else if (f.k === "scam"){ f.rx -= (sp * 0.85 + lvl) * dt; }
      else if (f.k === "ponzi"){ f.rx -= (sp * 0.7 + lvl) * dt; f.vy += 1500 * dt; f.y += f.vy * dt; if (f.y >= GY - 18){ f.y = GY - 18; f.vy = -380 - (f.t % 2 < 1 ? 60 : 0); } }
      else if (f.k === "drainer"){ f.rx -= (sp * 0.6 + lvl) * dt; }
      else if (f.k === "airdrop"){ // floats down on a parachute, then sits on the road
        if (f.y < GY - 16){ f.y = Math.min(GY - 16, f.y + 70 * dt); f.rx -= (sp * 0.45) * dt; } else f.rx -= sp * dt; } // crawls along the road towards you, slowly
      else if (f.k === "poison"){ f.rx -= sp * dt; if (!f.passed && f.rx <= 0){ f.passed = true; gatePass(f); } }
      if (f.rx < -PX - 60) f.alive = false;
    });
    // shots
    run.shots.forEach(function(s){
      s.rx += 760 * dt; s.life -= dt;
      // nodes lock on to the nearest threat ahead, so diving and flying ones can be hit
      var tgt = null, best = 1e9;
      run.foes.forEach(function(f){ if (!f.alive || f.gate) return; var dd = f.rx - s.rx; if (dd > -10 && dd < 340 && dd < best){ best = dd; tgt = f; } });
      if (tgt){ var vy = Math.max(-520, Math.min(520, (tgt.y - s.y) * 9)); s.y += vy * dt; }
      run.foes.forEach(function(f){
        if (!f.alive || s.life <= 0 || f.gate) return;
        var r = f.k === "ponzi" || f.k === "drainer" ? 20 : 15;
        if (Math.abs(s.rx - f.rx) < r + 8 && Math.abs(s.y - f.y) < r + 9){ s.life = 0; f.hp--; if (f.hp <= 0){ f.alive = false; foeKilled(f); } else { f.hurtT = 0.15; beep(500, .05, "square", .03); } }
      });
    });
    run.shots = run.shots.filter(function(s){ return s.life > 0 && s.rx < W; });
    var bb = playerBox(), x0 = bb.x0 - run.d, x1 = bb.x1 - run.d;
    run.foes.forEach(function(f){
      if (!f.alive || f.gate) return;
      var r = f.k === "ponzi" || f.k === "drainer" ? 16 : 12;
      if (f.rx + r > x0 && f.rx - r < x1 && f.y + r > bb.y0 && f.y - r < bb.y1){ f.alive = false; if (f.k === "airdrop") catchDrop(f); else foeHit(f); }
    });
    run.foes = run.foes.filter(function(f){ return f.alive; });

    // mixers: coins spin around a ring; grab what you can, and find the one you're tracing
    var pb2 = playerBox();
    lv.mixers.forEach(function(m){
      if (Math.abs(m.x - run.d) > 220) return;
      for (var i = 0; i < m.n; i++){
        if (m.taken[i]) continue;
        var a = run.t * m.spin + i * Math.PI * 2 / m.n, cx = m.x + Math.cos(a) * 78, cy = GY - 110 + Math.sin(a) * 78;
        if (cx + 11 > pb2.x0 && cx - 11 < pb2.x1 && cy + 11 > pb2.y0 && cy - 11 < pb2.y1){
          m.taken[i] = true;
          if (i === m.traced){ run.got.btc += 1; run.got.sol += 2; sfx.win(); run.fx.push({ t: "txt", x: cx, y: cy - 16, s: "TRACED IT! +1 \u20BF +2 SOL", c: "#F5B93A", life: 1.4 }); }
          else { var kk = ["trx", "sol", "trx", "eth"][i % 4]; run.got[kk] += 1; sfx.coin(kk); run.fx.push({ t: "txt", x: cx, y: cy - 10, s: "+1 " + COIN[kk].name, c: COIN[kk].color, life: 0.7 }); }
        }
      }
    });

    // coins
    var pull = Math.max(save.upg.magnet ? 30 + save.upg.magnet * 22 : 0, run.mega > 0 ? 190 : 0);
    var pcx = run.d, pcy = run.y - 26;
    for (var c = 0; c < lv.coins.length; c++){
      var k = lv.coins[c];
      if (k.taken) continue;
      if (k.x > run.d + 260) break;
      var dx = pcx - k.px, dy = pcy - k.py, dist = Math.sqrt(dx * dx + dy * dy);
      if (pull && dist < pull){ var f = Math.min(1, dt * 9); k.px += dx * f; k.py += dy * f; }
      if (k.px + 11 > b.x0 && k.px - 11 < b.x1 && k.py + 11 > b.y0 && k.py - 11 < b.y1){
        k.taken = true; run.taken++;
        if (run.poison > 0){ run.fx.push({ t: "txt", x: k.px, y: k.py - 10, s: "\u2192 " + (run.poisonTo || "0x?"), c: "#3EE8B5", life: 0.7 }); beep(160, .06, "square", .03); continue; }
        var n = 1 + (save.upg.lucky && Math.random() < save.upg.lucky * 0.08 ? 1 : 0);
        run.got[k.k] += n; sfx.coin(k.k);
        run.fx.push({ t: "txt", x: k.px, y: k.py - 10, s: "+" + n + " " + COIN[k.k].name, c: COIN[k.k].color, life: 0.7 });
      }
    }
    // effects
    run.fx = run.fx.filter(function(f){ f.life -= dt; if (f.t !== "boom") f.y -= 40 * dt; return f.life > 0; });

    if (run.d >= lv.length) win();
  }

  /* ================= DRAWING ================= */
  function hexPath(x, y, r, sx){
    ctx.beginPath();
    for (var i = 0; i < 6; i++){ var a = Math.PI / 3 * i; ctx.lineTo(x + Math.cos(a) * r * sx, y + Math.sin(a) * r); }
    ctx.closePath();
  }
  function drawCoin(x, y, k, t, r, still){
    r = r || 11;
    var sx = still ? 1 : Math.max(0.25, Math.abs(Math.cos(t * 3 + x * 0.01)));
    ctx.save();
    ctx.shadowColor = COIN[k].color; ctx.shadowBlur = 10;
    hexPath(x, y, r, sx); ctx.fillStyle = COIN[k].color; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.stroke();
    if (sx > 0.45){
      var tk = COIN[k].sym.length > 1; ctx.fillStyle = "#0B1220"; ctx.font = "bold " + (tk ? (r * 0.78).toFixed(1) : Math.round(r * 1.25)) + "px 'Share Tech Mono', monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.save(); ctx.translate(x, y + 1); ctx.scale(sx, 1); ctx.fillText(COIN[k].sym, 0, 0); ctx.restore();
    }
    ctx.restore();
  }

  function drawBackground(world, d, t){
    var Wd = WORLDS[world];
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, Wd.bg[0]); g.addColorStop(1, Wd.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (world !== 5 && world !== 9){
      ctx.strokeStyle = "rgba(255,255,255,.035)"; ctx.lineWidth = 1;
      var off = -(d * 0.25) % 36; ctx.beginPath();
      for (var x = off; x < W; x += 36){ ctx.moveTo(x, 0); ctx.lineTo(x, GY); }
      for (var y = 0; y < GY; y += 36){ ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
    }
    (BG[world] || BG[0])(Wd, d, t);
  }
  function hash(n){ n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }
  function scrollEach(d, factor, gap, fn){ var f = d * factor, i0 = Math.floor(f / gap) - 1; for (var i = i0; i < i0 + W / gap + 3; i++) fn(i * gap - f, i); }
  var BG = [
    // 1 Genesis Block: the original city of block towers
    function(Wd, d, t){
      ctx.fillStyle = "rgba(255,255,255,.035)";
      scrollEach(d, 0.12, 70, function(x, i){ var hh = 40 + Math.floor(hash(i) * 90); ctx.fillRect(x, GY - hh, 52, hh); });
      scrollEach(d, 0.3, 120, function(x, i){ var mh = 60 + Math.floor(hash(i + 9) * 110);
        ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.fillRect(x, GY - mh, 64, mh);
        ctx.fillStyle = Wd.accent; ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 2 + i);
        for (var wy = GY - mh + 10; wy < GY - 10; wy += 16) ctx.fillRect(x + 10 + ((i + wy) % 3) * 16, wy, 8, 4);
        ctx.globalAlpha = 1; });
    },
    // 2 The Mempool: queues of pending transactions waiting to get in
    function(Wd, d, t){
      scrollEach(d, 0.1, 46, function(x, i){ var n = 3 + Math.floor(hash(i) * 9);
        for (var k = 0; k < n; k++){ ctx.fillStyle = "rgba(129,140,248," + (0.05 + 0.04 * ((k + i) % 3)) + ")"; ctx.fillRect(x, GY - 14 - k * 14, 36, 11); } });
      scrollEach(d, 0.28, 150, function(x, i){
        var lane = 70 + (i % 3) * 46; ctx.strokeStyle = "rgba(129,140,248,.18)"; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(x, lane); ctx.lineTo(x + 150, lane); ctx.stroke(); ctx.setLineDash([]);
        var bx = x + ((t * 30 + i * 40) % 150); ctx.fillStyle = "rgba(129,140,248,.35)"; ctx.fillRect(bx, lane - 7, 22, 14);
        ctx.fillStyle = "rgba(231,236,245,.35)"; ctx.font = "7px 'Share Tech Mono', monospace"; ctx.textAlign = "left"; ctx.fillText("tx", bx + 6, lane + 3);
        if (i % 2 === 0){ ctx.fillStyle = "rgba(129,140,248,.4)"; ctx.font = "9px 'Share Tech Mono', monospace"; ctx.fillText((20 + Math.floor(hash(i) * 80)) + " gwei", x + 20, lane - 14); } });
    },
    // 3 Bridge Crossing: a suspension bridge over water
    function(Wd, d, t){
      ctx.fillStyle = "rgba(45,212,191,.06)"; ctx.fillRect(0, GY - 70, W, 70);
      ctx.strokeStyle = "rgba(45,212,191,.18)"; ctx.lineWidth = 1;
      for (var r = 0; r < 6; r++){ var yy = GY - 60 + r * 10, o2 = (d * (0.2 + r * 0.05) + r * 20) % 40; ctx.beginPath(); for (var xx = -o2; xx < W; xx += 40){ ctx.moveTo(xx, yy); ctx.lineTo(xx + 18, yy); } ctx.stroke(); }
      scrollEach(d, 0.35, 300, function(x, i){
        ctx.fillStyle = "rgba(45,212,191,.16)"; ctx.fillRect(x - 6, 60, 12, GY - 60);
        ctx.strokeStyle = "rgba(45,212,191,.3)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, 62); ctx.quadraticCurveTo(x + 150, 210, x + 300, 62); ctx.stroke();
        ctx.lineWidth = 1; ctx.strokeStyle = "rgba(45,212,191,.15)"; ctx.beginPath(); for (var c = 1; c < 10; c++){ var cx = x + c * 30, ty = 62 + (148 * (1 - Math.pow((c * 30 - 150) / 150, 2))) * 0.5 * 1.0; ctx.moveTo(cx, ty); ctx.lineTo(cx, GY - 20); } ctx.stroke();
        ctx.fillStyle = "rgba(45,212,191,.22)"; ctx.fillRect(x - 10, 52, 20, 10); });
    },
    // 4 Mixer Maze: spinning mixers and swirling coins
    function(Wd, d, t){
      scrollEach(d, 0.15, 260, function(x, i){ var cy = 110 + hash(i) * 80, R0 = 50 + hash(i + 3) * 40;
        for (var k = 0; k < 3; k++){ ctx.strokeStyle = "rgba(192,132,252," + (0.1 + k * 0.05) + ")"; ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.lineDashOffset = (k % 2 ? 1 : -1) * t * 30; ctx.beginPath(); ctx.arc(x + 120, cy, R0 - k * 15, 0, 7); ctx.stroke(); }
        ctx.setLineDash([]);
        for (var p = 0; p < 10; p++){ var a = t * 1.5 + p * 0.63 + i, rr = (R0 - 8) * ((p % 5) / 5 + 0.2); ctx.fillStyle = "rgba(192,132,252,.35)"; ctx.beginPath(); ctx.arc(x + 120 + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2, 0, 7); ctx.fill(); } });
      ctx.strokeStyle = "rgba(192,132,252,.1)"; ctx.lineWidth = 6;
      scrollEach(d, 0.32, 90, function(x, i){ ctx.beginPath(); ctx.moveTo(x, GY); ctx.lineTo(x, GY - 40 - hash(i) * 120); ctx.lineTo(x + 45, GY - 40 - hash(i) * 120); ctx.stroke(); });
    },
    // 5 DeFi Canyon: canyon walls shaped like a candle chart
    function(Wd, d, t){
      scrollEach(d, 0.12, 30, function(x, i){ var h = 60 + (Math.sin(i * 0.3) + 1) * 50 + hash(i) * 30, up = hash(i + 1) > 0.45;
        ctx.fillStyle = up ? "rgba(52,211,153,.12)" : "rgba(255,90,106,.12)"; ctx.fillRect(x, GY - h, 20, h * 0.5);
        ctx.fillRect(x + 9, GY - h - 14, 2, h * 0.5 + 28); ctx.fillStyle = "rgba(251,191,36,.05)"; ctx.fillRect(x, GY - h * 0.5, 20, h * 0.5); });
      scrollEach(d, 0.3, 54, function(x, i){ var h = 40 + (Math.sin(i * 0.5 + 2) + 1) * 60 + hash(i + 7) * 25, up = hash(i + 5) > 0.45;
        ctx.fillStyle = up ? "rgba(52,211,153,.28)" : "rgba(255,90,106,.28)"; ctx.fillRect(x, GY - h, 30, h * 0.45);
        ctx.fillRect(x + 14, GY - h - 18, 2, h * 0.45 + 36); ctx.fillStyle = "rgba(61,44,16,.7)"; ctx.fillRect(x, GY - h * 0.55, 30, h * 0.55); });
    },
    // 6 Layer 2 Skyway: up in the clouds on rollup rails
    function(Wd, d, t){
      scrollEach(d, 0.08, 220, function(x, i){ var cy = 40 + hash(i) * 120; ctx.fillStyle = "rgba(255,255,255,.07)";
        ctx.beginPath(); ctx.ellipse(x + 60, cy, 60, 14, 0, 0, 7); ctx.ellipse(x + 90, cy - 8, 40, 12, 0, 0, 7); ctx.fill(); });
      for (var r = 0; r < 3; r++){ var ry = 90 + r * 60; ctx.strokeStyle = "rgba(56,189,248," + (0.18 + r * 0.06) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
        var sp2 = 60 + r * 40, o3 = (t * sp2 + d * 0.1 * (r + 1)) % 140; for (var bx = -o3; bx < W; bx += 140){ ctx.fillStyle = "rgba(56,189,248," + (0.25 + r * 0.1) + ")"; ctx.fillRect(bx, ry - 9, 26, 7); } }
      scrollEach(d, 0.35, 200, function(x, i){ ctx.fillStyle = "rgba(56,189,248,.12)"; ctx.fillRect(x, 210, 6, GY - 210); ctx.fillRect(x - 20, 206, 46, 5); });
    },
    // 7 Validator Valley: hills full of validator nodes talking to each other
    function(Wd, d, t){
      ctx.fillStyle = "rgba(74,222,128,.06)"; ctx.beginPath(); ctx.moveTo(0, GY);
      for (var x = 0; x <= W; x += 10) ctx.lineTo(x, GY - 90 - Math.sin((x + d * 0.1) * 0.012) * 40); ctx.lineTo(W, GY); ctx.fill();
      var pts = [];
      scrollEach(d, 0.22, 110, function(x, i){ var ty = 90 + hash(i) * 110; pts.push([x + 40, ty, i]); });
      ctx.strokeStyle = "rgba(74,222,128,.18)"; ctx.lineWidth = 1; ctx.beginPath();
      for (var k = 0; k < pts.length - 1; k++){ ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); if (k + 2 < pts.length && k % 2 === 0){ ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 2][0], pts[k + 2][1]); } } ctx.stroke();
      pts.forEach(function(p, k){ ctx.fillStyle = "rgba(74,222,128,.12)"; ctx.fillRect(p[0] - 3, p[1], 6, GY - p[1]);
        ctx.fillStyle = (Math.floor(t * 2 + p[2]) % 3 === 0) ? "#4ADE80" : "rgba(74,222,128,.45)"; ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fill();
        if (k < pts.length - 1){ var u = (t * 0.8 + hash(p[2])) % 1; ctx.fillStyle = "#bbf7d0"; ctx.beginPath(); ctx.arc(p[0] + (pts[k + 1][0] - p[0]) * u, p[1] + (pts[k + 1][1] - p[1]) * u, 1.8, 0, 7); ctx.fill(); } });
    },
    // 8 The Dark Pool: hidden orders in the dark (vision is limited here)
    function(Wd, d, t){
      scrollEach(d, 0.18, 90, function(x, i){ var h = 50 + hash(i) * 140; ctx.fillStyle = "rgba(148,163,184,.04)"; ctx.fillRect(x, GY - h, 60, h);
        if (hash(i + 2) > 0.6){ ctx.fillStyle = "rgba(148,163,184," + (0.15 + 0.1 * Math.sin(t * 3 + i)) + ")"; ctx.font = "8px 'Share Tech Mono', monospace"; ctx.textAlign = "left"; ctx.fillText("????", x + 12, GY - h + 14); } });
      for (var k = 0; k < 3; k++){ var fy = 140 + k * 50, fo = (t * (12 + k * 6) + d * 0.05) % (W + 300); ctx.fillStyle = "rgba(148,163,184,.05)"; ctx.beginPath(); ctx.ellipse(W - fo + 150, fy, 220, 22, 0, 0, 7); ctx.fill(); }
    },
    // 9 Exploit Zone: alarms, glitches and leaked code
    function(Wd, d, t){
      var al = 0.06 + 0.06 * Math.max(0, Math.sin(t * 4)); ctx.fillStyle = "rgba(251,113,133," + al + ")"; ctx.fillRect(0, 0, W, GY);
      ctx.font = "9px 'Share Tech Mono', monospace"; ctx.textAlign = "left";
      scrollEach(d, 0.15, 26, function(x, i){ var sp3 = 30 + hash(i) * 60, yy = ((t * sp3 + hash(i + 1) * 400) % (GY + 40)) - 20;
        ctx.fillStyle = "rgba(251,113,133,.22)"; ctx.fillText(HEX[Math.floor(hash(i + Math.floor(t * 4)) * 16)] + HEX[Math.floor(hash(i * 3 + Math.floor(t * 4)) * 16)], x, yy); });
      if (Math.floor(t * 7) % 9 === 0){ for (var gl = 0; gl < 3; gl++){ ctx.fillStyle = "rgba(251,113,133,.14)"; ctx.fillRect(0, hash(Math.floor(t * 7) + gl) * GY, W, 4 + gl * 3); } }
      ctx.fillStyle = "rgba(0,0,0,.12)"; for (var sl = 0; sl < GY; sl += 4) ctx.fillRect(0, sl, W, 1);
    },
    // 10 The Final Block: a golden block waiting at the end of the chain
    function(Wd, d, t){
      for (var s = 0; s < 60; s++){ var sx = (hash(s) * W * 1.5 - d * 0.02) % W; if (sx < 0) sx += W; ctx.fillStyle = "rgba(253,230,138," + (0.2 + 0.3 * Math.abs(Math.sin(t + s))) + ")"; ctx.fillRect(sx, hash(s + 50) * 200, 1.5, 1.5); }
      var cx = W * 0.72 - (d * 0.01) % 40, cy = 120;
      ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = "#FDE68A";
      for (var r = 0; r < 8; r++){ var a = r * Math.PI / 4 + t * 0.1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400); ctx.lineTo(cx + Math.cos(a + 0.12) * 400, cy + Math.sin(a + 0.12) * 400); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = "rgba(253,230,138,.22)"; ctx.fillRect(cx - 34, cy - 34, 68, 68);
      ctx.fillStyle = "rgba(253,230,138,.12)"; ctx.beginPath(); ctx.moveTo(cx - 34, cy - 34); ctx.lineTo(cx - 14, cy - 54); ctx.lineTo(cx + 54, cy - 54); ctx.lineTo(cx + 34, cy - 34); ctx.fill();
      ctx.strokeStyle = "rgba(253,230,138,.6)"; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 34, cy - 34, 68, 68);
      ctx.fillStyle = "rgba(253,230,138,.8)"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("#100", cx, cy + 4);
      scrollEach(d, 0.3, 140, function(x, i){ var h = 30 + hash(i) * 70; ctx.fillStyle = "rgba(253,230,138,.06)"; ctx.fillRect(x, GY - h, 80, h); });
    }
  ];

  function drawGround(world, d, obs){
    var Wd = WORLDS[world];
    // chain of blocks
    var start = d - PX - 40, sx0 = Math.floor(start / 40) * 40;
    for (var x = sx0; x < start + W + 80; x += 40){
      var mid = x + 20;
      var hole = false;
      for (var i = 0; i < obs.length; i++){ var o = obs[i]; if ((o.t === "pit" || (o.t === "drop" && o.gone && o.kind === "tx")) && mid > o.x && mid < o.x + o.w){ hole = true; break; } if (o.x > mid + 200) break; }
      if (hole) continue;
      var sx = x - d + PX;
      ctx.fillStyle = Wd.ground; ctx.fillRect(sx + 1, GY, 38, 22);
      ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(sx + 1, GY, 38, 3);
      ctx.fillStyle = Wd.accent; ctx.globalAlpha = 0.5; ctx.fillRect(sx + 1, GY, 38, 1.5); ctx.globalAlpha = 1;
      // link
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx + 34, GY + 11); ctx.lineTo(sx + 46, GY + 11); ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, GY + 22, W, H - GY - 22);
  }

  function drawObstacle(o, d, t, world){
    var sx = o.x - d + PX;
    if (sx > W + 60 || sx + o.w < -60) return;
    if (o.glitch && !glitchOn(o)){ ctx.globalAlpha = 0.18 + 0.1 * Math.random(); }
    if (o.t === "boost"){
      ctx.fillStyle = "#3d2c10"; ctx.fillRect(sx, GY - 6, o.w, 6); ctx.fillStyle = o.used ? "rgba(251,191,36,.3)" : "#FBBF24";
      for (var ch = 0; ch < 3; ch++){ var cy0 = GY - 10 - ch * 7 - ((t * 20) % 7); ctx.beginPath(); ctx.moveTo(sx + 6, cy0); ctx.lineTo(sx + o.w / 2, cy0 - 6); ctx.lineTo(sx + o.w - 6, cy0); ctx.lineTo(sx + o.w - 6, cy0 + 2); ctx.lineTo(sx + o.w / 2, cy0 - 4); ctx.lineTo(sx + 6, cy0 + 2); ctx.fill(); }
      ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("APY", sx + o.w / 2, GY - 34);
    } else if (o.t === "drop"){
      if (o.kind === "rug"){ // a carpet laid over a gap, yanked away
        var pull = o.gone ? Math.min(1, (o.tm - 0.25) * 3 + 0.01) : 0; if (o.gone) o.tm += 1 / 60;
        ctx.fillStyle = "rgba(248,113,113,.15)"; if (o.gone) ctx.fillRect(sx, GY, o.w, 22);
        var rx = sx + pull * (o.w + 60), rw = o.w * (1 - pull * 0.6);
        ctx.fillStyle = "#7a2335"; ctx.fillRect(rx, GY - 3, rw, 8);
        ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(rx + 2, GY - 1, rw - 4, 4); ctx.setLineDash([]);
        ctx.fillStyle = "#F5B93A"; for (var tz = 0; tz < 4; tz++) ctx.fillRect(rx + rw, GY - 2 + tz * 2, 4, 1);
        ctx.fillStyle = "#FF8FA3"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("RUG", sx + o.w / 2, GY - 8);
      } else { // bridge planks that say PENDING, then fail
        if (!o.gone){ var shake = o.tm > 0 ? (Math.random() - 0.5) * 3 : 0;
          for (var pk = 0; pk < o.w; pk += 18){ ctx.fillStyle = "#5b4a2e"; ctx.fillRect(sx + pk + shake, GY - 2, 16, 8); }
          ctx.fillStyle = o.tm > 0 ? "#FF5A6A" : "#FBBF24"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(o.tm > 0 ? "FAILING..." : "PENDING", sx + o.w / 2, GY - 8);
        } else { ctx.fillStyle = "rgba(248,113,113,.18)"; ctx.fillRect(sx, GY, o.w, 22); ctx.fillStyle = "#FF5A6A"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("TX FAILED", sx + o.w / 2, GY + 14); }
      }
    } else if (o.t === "block"){ drawJunk(o, sx, world, t);
    } else if (o.t === "pit" && o.plat){
      ctx.fillStyle = "rgba(45,212,191,.12)"; ctx.fillRect(sx, GY + 4, o.w, 18);
      ctx.strokeStyle = "rgba(45,212,191,.35)"; ctx.lineWidth = 1; for (var wv = 0; wv < 3; wv++){ ctx.beginPath(); for (var xx = 0; xx <= o.w; xx += 8) ctx.lineTo(sx + xx, GY + 8 + wv * 5 + Math.sin(t * 3 + xx * 0.1 + wv) * 1.5); ctx.stroke(); }
      var ptop = platTop(o, run ? run.t : t), ppx = sx + o.plat.off;
      ctx.strokeStyle = "rgba(45,212,191,.5)"; ctx.beginPath(); ctx.moveTo(ppx + 6, ptop); ctx.lineTo(ppx + 6, 0); ctx.moveTo(ppx + o.plat.w - 6, ptop); ctx.lineTo(ppx + o.plat.w - 6, 0); ctx.stroke();
      ctx.fillStyle = "#12404a"; ctx.fillRect(ppx, ptop, o.plat.w, 10); ctx.fillStyle = "#2DD4BF"; ctx.fillRect(ppx, ptop, o.plat.w, 2);
      ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("RELAYER", ppx + o.plat.w / 2, ptop + 8.5);
      ctx.fillStyle = "#2DD4BF"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.fillText("\u2190 CHAIN A", sx - 30, GY + 16); ctx.fillText("CHAIN B \u2192", sx + o.w + 30, GY + 16);
    } else if (o.t === "pit" && o.pool){
      var lg = ctx.createLinearGradient(0, GY, 0, GY + 22); lg.addColorStop(0, "rgba(251,191,36,.55)"); lg.addColorStop(1, "rgba(251,191,36,.1)");
      ctx.fillStyle = lg; ctx.fillRect(sx, GY + 2, o.w, 20);
      ctx.fillStyle = "rgba(255,240,200,.5)"; for (var bb2 = 0; bb2 < 4; bb2++){ var bx2 = sx + ((bb2 * 37 + t * 20) % o.w); ctx.beginPath(); ctx.arc(bx2, GY + 8 + (bb2 % 2) * 5, 2, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#FBBF24"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("LIQUIDITY POOL", sx + o.w / 2, GY + 16);
    } else if (o.t === "pit"){
      ctx.fillStyle = "rgba(248,113,113,.18)"; ctx.fillRect(sx, GY, o.w, 22);
      ctx.strokeStyle = "#F87171"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx, GY + 2); ctx.lineTo(sx + o.w, GY + 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#FF7A86"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(o.lab || "SCAM", sx + o.w / 2, GY + 13);
    } else if (o.t === "drone"){
      var cy = o.cy + Math.sin(t * 4 + o.ph) * 5, cx = sx + o.w / 2;
      ctx.save(); ctx.shadowColor = "#F87171"; ctx.shadowBlur = 12;
      hexPath(cx, cy, 15, 1); ctx.fillStyle = "#2a1520"; ctx.fill(); ctx.strokeStyle = "#F87171"; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#F87171"; ctx.beginPath(); ctx.arc(cx, cy, 4 + Math.sin(t * 10) * 1, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
      var r = (t * 30) % 6.28;
      ctx.beginPath(); ctx.moveTo(cx - 16 + Math.cos(r) * 8, cy - 18); ctx.lineTo(cx - 16 - Math.cos(r) * 8, cy - 18);
      ctx.moveTo(cx + 16 + Math.cos(r) * 8, cy - 18); ctx.lineTo(cx + 16 - Math.cos(r) * 8, cy - 18); ctx.stroke();
    } else if (o.t === "laser"){
      // MEV BOT: a front-running bot hovering overhead, scanning the road with a beam. Slide under it.
      var bot = GY - 40, hy = 70 + Math.sin(t * 2 + (o.ph || 0)) * 4, cx = sx + o.w / 2, a = 0.6 + 0.4 * Math.sin(t * 16);
      ctx.save(); ctx.shadowColor = "#FF8A3D"; ctx.shadowBlur = 16;
      var bg2 = ctx.createLinearGradient(0, hy, 0, bot); bg2.addColorStop(0, "rgba(255,138,61," + (0.5 * a) + ")"); bg2.addColorStop(1, "rgba(255,138,61," + (0.2 * a) + ")");
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.moveTo(cx - 5, hy + 10); ctx.lineTo(cx + 5, hy + 10); ctx.lineTo(cx + 14, bot); ctx.lineTo(cx - 14, bot); ctx.fill();
      ctx.fillStyle = "rgba(255,220,190," + (0.9 * a) + ")"; ctx.fillRect(cx - 1.5, hy + 10, 3, bot - hy - 10);
      var scan = hy + 12 + ((t * 160) % (bot - hy - 12)); ctx.fillStyle = "#FFD2B0"; ctx.fillRect(cx - 12, scan, 24, 2);
      ctx.restore();
      ctx.fillStyle = "#2a1608"; roundRect(cx - 18, hy - 12, 36, 22, 6); ctx.fill(); ctx.strokeStyle = "#FF8A3D"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = "#8fa0bd"; ctx.lineWidth = 2; var rr2 = Math.cos(t * 30) * 9; ctx.beginPath(); ctx.moveTo(cx - 14 - rr2, hy - 15); ctx.lineTo(cx - 14 + rr2, hy - 15); ctx.moveTo(cx + 14 - rr2, hy - 15); ctx.lineTo(cx + 14 + rr2, hy - 15); ctx.stroke();
      ctx.fillStyle = "#FF8A3D"; ctx.beginPath(); ctx.arc(cx, hy + 2, 4, 0, 7); ctx.fill();
      ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText("MEV BOT", cx, hy - 19);
      ctx.fillStyle = "rgba(255,138,61,.9)"; ctx.font = "9px 'Share Tech Mono', monospace"; ctx.fillText("SLIDE \u2193", cx, bot + 12);
    }
    ctx.globalAlpha = 1;
  }

  function drawFoe(f, t){
    var x = PX + f.rx, y = f.y, T = THREAT[f.k];
    if (f.gate){ drawGates(f, x, t); return; }
    if (f.k === "airdrop"){ drawDrop(f, x, y, t); return; }
    ctx.save();
    ctx.shadowColor = T.color; ctx.shadowBlur = 14;
    var flash = f.hurtT > 0; if (flash) f.hurtT -= 1 / 60;
    if (f.k === "spam"){
      ctx.fillStyle = "#2a2412"; ctx.fillRect(x - 14, y - 9, 28, 18);
      ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.strokeRect(x - 14, y - 9, 28, 18);
      ctx.beginPath(); ctx.moveTo(x - 14, y - 9); ctx.lineTo(x, y + 2); ctx.lineTo(x + 14, y - 9); ctx.stroke();
      var wv = Math.sin(t * 25) * 5; ctx.beginPath(); ctx.moveTo(x - 6, y - 9); ctx.lineTo(x - 16, y - 18 - wv); ctx.moveTo(x + 6, y - 9); ctx.lineTo(x + 16, y - 18 - wv); ctx.stroke();
    } else if (f.k === "scam"){
      ctx.translate(x, y); ctx.rotate(-f.t * 10);
      hexPath(0, 0, 12, 1); ctx.fillStyle = "#16302a"; ctx.fill(); ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.rotate(f.t * 10); ctx.shadowBlur = 0; ctx.fillStyle = T.color; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("FREE", 0, 1);
      ctx.translate(-x, -y);
    } else if (f.k === "ponzi"){
      ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x - 18, y + 14); ctx.closePath();
      ctx.fillStyle = flash ? "#fff" : "#2a1838"; ctx.fill(); ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 9, y - 3); ctx.lineTo(x + 9, y - 3); ctx.moveTo(x - 13, y + 5); ctx.lineTo(x + 13, y + 5); ctx.stroke();
      ctx.fillStyle = T.color; ctx.beginPath(); ctx.arc(x, y - 9, 2.5, 0, 7); ctx.fill();
    } else if (f.k === "drainer"){
      // a crawling wallet drainer: a box with a sucking mouth and little legs
      var leg = Math.sin(t * 22) * 3;
      ctx.strokeStyle = T.color; ctx.lineWidth = 2;
      ctx.beginPath(); for (var i = -1; i <= 1; i++){ ctx.moveTo(x + i * 8, y + 8); ctx.lineTo(x + i * 8 + (i % 2 ? leg : -leg), y + 16); } ctx.stroke();
      ctx.fillStyle = flash ? "#fff" : "#2b0f1c"; roundRect(x - 17, y - 12, 34, 22, 4); ctx.fill(); ctx.stroke();
      // mouth (faces the robot) with a swirl being pulled in
      ctx.fillStyle = "#0B1220"; ctx.beginPath(); ctx.moveTo(x - 17, y - 7); ctx.lineTo(x - 6, y - 1); ctx.lineTo(x - 17, y + 5); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,79,123,.6)"; ctx.lineWidth = 1.2;
      for (var r2 = 0; r2 < 3; r2++){ var ph = (t * 3 + r2 / 3) % 1; ctx.beginPath(); ctx.arc(x - 26 - (1 - ph) * 18, y - 1, 2 + (1 - ph) * 4, 0, 7); ctx.stroke(); }
      ctx.fillStyle = T.color; ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("approve()", x + 4, y + 1);
    }
    ctx.restore();
    ctx.fillStyle = T.color; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(T.name, x, y - (f.k === "ponzi" ? 26 : 20));
  }

  function drawDrop(f, x, y, t){
    // same parachute and crate for both; only the tag tells you which is real
    var landed = y >= GY - 16;
    if (!landed){
      ctx.strokeStyle = "rgba(231,236,245,.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 12, y - 10); ctx.lineTo(x - 22, y - 40); ctx.moveTo(x + 12, y - 10); ctx.lineTo(x + 22, y - 40); ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 46); ctx.stroke();
      ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(x, y - 40, 24, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(x, y - 40, 24, Math.PI, Math.PI * 1.33); ctx.lineTo(x, y - 40); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 40, 24, Math.PI * 1.66, 0); ctx.lineTo(x, y - 40); ctx.fill();
    }
    ctx.fillStyle = "#3b2f1a"; ctx.fillRect(x - 13, y - 11, 26, 22); ctx.strokeStyle = "#FDE68A"; ctx.lineWidth = 1.5; ctx.strokeRect(x - 12.5, y - 10.5, 25, 21);
    ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 11); ctx.stroke();
    // the tag
    ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var tw = ctx.measureText(f.txt).width + 10, ty = landed ? y - 24 : y + 22;
    ctx.fillStyle = "rgba(11,18,32,.9)"; ctx.fillRect(x - tw / 2, ty - 7, tw, 14); ctx.strokeStyle = "#FDE68A"; ctx.lineWidth = 1; ctx.strokeRect(x - tw / 2 + .5, ty - 6.5, tw - 1, 13);
    ctx.fillStyle = "#FDE68A"; ctx.fillText(f.txt, x, ty + 0.5);
    if (f.scan > 0) drawScan(f, x - tw / 2, x + tw / 2, ty - 7, ty + 7, "REAL OR FAKE?", 0.5);
  }
  function drawMixer(m, t){
    var cx = m.x - run.d + PX, cy = GY - 110;
    if (cx < -160 || cx > W + 160) return;
    ctx.save();
    ctx.strokeStyle = "rgba(192,132,252,.5)"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 50;
    ctx.beginPath(); ctx.arc(cx, cy, 78, 0, 7); ctx.stroke(); ctx.lineDashOffset = t * 30; ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (var k = 0; k < 14; k++){ var a2 = -t * 3 + k * 0.45, r2 = 10 + k * 3; ctx.fillStyle = "rgba(192,132,252," + (0.5 - k * 0.03) + ")"; ctx.beginPath(); ctx.arc(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#C084FC"; ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("MIXER", cx, cy);
    ctx.font = "8px 'Share Tech Mono', monospace"; ctx.fillText("find your coin", cx, cy + 12);
    ctx.restore();
    for (var i = 0; i < m.n; i++){
      if (m.taken[i]) continue;
      var a = run.t * m.spin + i * Math.PI * 2 / m.n, px = cx + Math.cos(a) * 78, py = cy + Math.sin(a) * 78;
      if (i === m.traced){
        ctx.save(); ctx.shadowColor = "#F5B93A"; ctx.shadowBlur = 16; ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, 15 + Math.sin(t * 8) * 2, 0, 7); ctx.stroke(); ctx.restore();
        drawCoin(px, py, "btc", t, 11, true);
        ctx.fillStyle = "#F5B93A"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("YOUR TX", px, py - 21);
      } else {
        ctx.save(); hexPath(px, py, 10, 1); ctx.fillStyle = "#4b4560"; ctx.fill(); ctx.strokeStyle = "rgba(231,236,245,.5)"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = "#E7ECF5"; ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", px, py + 1); ctx.restore();
      }
    }
  }

  function drawScan(f, x0, x1, y0, y1, label, total){
    if (!(f.scan > 0)) return;
    var p = 1 - f.scan / total, sx = x0 + (x1 - x0) * ((Math.sin(p * Math.PI * 3 - Math.PI / 2) + 1) / 2);
    ctx.save();
    ctx.strokeStyle = "rgba(79,209,255,.85)"; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.strokeRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(79,209,255,.18)"; ctx.fillRect(sx - 6, y0 - 6, 12, y1 - y0 + 12);
    // magnifying glass
    var gy = y0 + (y1 - y0) / 2; ctx.strokeStyle = "#E7FFF6"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, gy, 11, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 8, gy + 8); ctx.lineTo(sx + 16, gy + 16); ctx.stroke();
    // countdown ring + label
    var cx = x1 + 34, cy = y0 + 4; ctx.strokeStyle = "rgba(79,209,255,.25)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#4FD1FF"; ctx.beginPath(); ctx.arc(cx, cy, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (f.scan / total)); ctx.stroke();
    ctx.fillStyle = "#4FD1FF"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(Math.ceil(f.scan), cx, cy + 1);
    ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.fillText(label, cx, cy + 22);
    ctx.restore();
  }

  function drawGates(f, x, t){
    var col = THREAT.poison.color;
    function gate(y0, y1, a, lab){
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 4, y1); ctx.lineTo(x - 4, y0); ctx.lineTo(x + 26, y0); ctx.lineTo(x + 26, y1); ctx.stroke();
      ctx.fillStyle = "rgba(79,209,255," + (0.08 + 0.05 * Math.sin(t * 6)) + ")"; ctx.fillRect(x - 4, y0, 30, y1 - y0);
      ctx.restore();
      // address plate
      ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var s1 = "0x" + a.a, s2 = a.m, s3 = "\u2026" + a.z, w1 = ctx.measureText(s1).width, w2 = ctx.measureText(s2).width, w3 = ctx.measureText(s3).width, tw = w1 + w2 + w3 + 6;
      var px = x + 11 - tw / 2 - 6, py = y0 - 18;
      ctx.fillStyle = "#08202b"; ctx.fillRect(px, py - 8, tw + 12, 16); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py - 7.5, tw + 11, 15);
      ctx.textAlign = "left"; ctx.fillStyle = "#cfe9f5"; ctx.fillText(s1, px + 6, py);
      ctx.fillStyle = "#FFE27A"; ctx.fillText(s2, px + 6 + w1 + 3, py); // the middle is where fakes differ
      if (f.scan > 0){ ctx.strokeStyle = "rgba(255,226,122," + (0.55 + 0.45 * Math.sin(t * 40)) + ")"; ctx.lineWidth = 2; ctx.strokeRect(px + 6 + w1, py - 10, w2 + 6, 20); }
      ctx.fillStyle = "#cfe9f5"; ctx.fillText(s3, px + 6 + w1 + w2 + 6, py);
      ctx.fillStyle = col; ctx.font = "8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(lab, x + 11, y1 - 6);
    }
    gate(GY - 196, GY - 104, f.top, "JUMP");
    gate(GY - 62, GY, f.bot, "RUN");
    if (f.scan > 0){ // point at the middle chunk of both addresses
    }
  }

  function drawAuras(t){
    var cy = run.y - 28;
    if (run.mega > 0){ // MEGA MAGNET: big gold dashed ring that spins, with a countdown arc
      ctx.save(); ctx.strokeStyle = "rgba(245,185,58,.55)"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.arc(PX, cy, 190, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(PX, cy, 48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (run.mega / 15)); ctx.stroke();
      ctx.restore();
    } else if (save.upg.magnet){ // COIN MAGNET upgrade: small faint dotted mint ring
      ctx.save(); ctx.strokeStyle = "rgba(62,232,181,.18)"; ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.arc(PX, cy, 30 + save.upg.magnet * 22, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (run.shield){ // FIREWALL SHIELD: solid indigo hexagon bubble
      ctx.save(); ctx.shadowColor = "#818CF8"; ctx.shadowBlur = 14; ctx.strokeStyle = "rgba(154,163,255,.95)"; ctx.lineWidth = 2.5;
      hexPath(PX, cy, 38, 1); ctx.stroke(); ctx.fillStyle = "rgba(129,140,248,.12)"; ctx.fill(); ctx.restore();
    }
  }

  // each junk obstacle gets its own shape (the hit box is still the same rectangle)
  function drawJunk(o, sx, world, t){
    var y = GY - o.h, w = o.w, h = o.h, lab = o.lab || "SPAM", acc = WORLDS[world].accent;
    ctx.save();
    if (lab === "SPAM"){ // a pile of envelopes
      var rows = Math.max(2, Math.round(h / 14));
      for (var r = 0; r < rows; r++){ var ey = GY - (r + 1) * (h / rows), off = (r % 2) * 4 - 2;
        ctx.fillStyle = r % 2 ? "#3a3016" : "#2c2510"; ctx.fillRect(sx + off, ey, w, h / rows - 1);
        ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 1.2; ctx.strokeRect(sx + off + .5, ey + .5, w - 1, h / rows - 2);
        ctx.beginPath(); ctx.moveTo(sx + off, ey); ctx.lineTo(sx + off + w / 2, ey + (h / rows) * 0.55); ctx.lineTo(sx + off + w, ey); ctx.stroke(); }
    } else if (lab === "SCAM"){ // a "free gift" box with a ribbon
      ctx.fillStyle = "#123a30"; ctx.fillRect(sx, y + 6, w, h - 6); ctx.fillStyle = "#18493c"; ctx.fillRect(sx - 3, y, w + 6, 9);
      ctx.fillStyle = "#3EE8B5"; ctx.fillRect(sx + w / 2 - 3, y, 6, h);
      ctx.beginPath(); ctx.ellipse(sx + w / 2 - 7, y - 4, 7, 4, -0.5, 0, 7); ctx.ellipse(sx + w / 2 + 7, y - 4, 7, 4, 0.5, 0, 7); ctx.strokeStyle = "#3EE8B5"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#0B1220"; ctx.fillRect(sx + 3, y + h / 2 - 5, w - 6, 11); ctx.fillStyle = "#3EE8B5"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("FREE?", sx + w / 2, y + h / 2 + 1);
    } else if (lab === "PONZI"){ // a stepped pyramid
      var steps = 4; for (var k = 0; k < steps; k++){ var sw = w * (1 - k / steps), sh = h / steps;
        ctx.fillStyle = k % 2 ? "#3a2152" : "#2a1838"; ctx.fillRect(sx + (w - sw) / 2, GY - (k + 1) * sh, sw, sh);
        ctx.strokeStyle = "#C084FC"; ctx.lineWidth = 1.2; ctx.strokeRect(sx + (w - sw) / 2 + .5, GY - (k + 1) * sh + .5, sw - 1, sh - 1); }
      ctx.fillStyle = "#C084FC"; ctx.beginPath(); ctx.arc(sx + w / 2, y - 4, 3, 0, 7); ctx.fill();
    } else { // EXPLOIT: a hooded hacker
      ctx.fillStyle = "#1a0d14"; ctx.beginPath(); ctx.moveTo(sx, GY); ctx.lineTo(sx + 4, y + h * 0.45); ctx.quadraticCurveTo(sx + w / 2, y - 6, sx + w - 4, y + h * 0.45); ctx.lineTo(sx + w, GY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#FF5A6A"; ctx.lineWidth = 1.5; ctx.stroke();
      var fy = y + h * 0.42, fw = w * 0.5; ctx.fillStyle = "#05070c"; ctx.beginPath(); ctx.ellipse(sx + w / 2, fy, fw / 2, Math.min(12, h * 0.2), 0, 0, 7); ctx.fill();
      var blink = Math.floor(t * 3) % 7 === 0 ? 0.3 : 1; ctx.fillStyle = "rgba(255,90,106," + blink + ")";
      ctx.fillRect(sx + w / 2 - fw * 0.32, fy - 2, fw * 0.22, 3); ctx.fillRect(sx + w / 2 + fw * 0.1, fy - 2, fw * 0.22, 3);
      ctx.fillStyle = "#FF5A6A"; ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (h > 44) ctx.fillText("</>", sx + w / 2, GY - 10);
    }
    ctx.restore();
    ctx.fillStyle = { SPAM: "#F5B93A", SCAM: "#3EE8B5", PONZI: "#C084FC", EXPLOIT: "#FF5A6A" }[lab]; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(lab, sx + w / 2, y - (lab === "SCAM" ? 12 : lab === "PONZI" ? 10 : 5));
  }

  function drawFinish(d, t){
    var sx = lv.length - d + PX;
    if (sx > W + 40) return;
    ctx.save(); ctx.shadowColor = "#34D399"; ctx.shadowBlur = 20;
    ctx.fillStyle = "rgba(52,211,153,.18)"; ctx.fillRect(sx, 40, 12, GY - 40);
    ctx.fillStyle = "#34D399"; ctx.fillRect(sx + 4, 40, 4, GY - 40);
    ctx.restore();
    ctx.fillStyle = "#34D399"; ctx.font = "bold 13px 'Orbitron', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("BLOCK CONFIRMED", sx + 6, 32);
  }

  function drawRobot(x, y, t, slideP, blink, cosOverride){
    if (blink && Math.floor(t * 12) % 2) return;
    var C = cosOverride || costume();
    ctx.save(); ctx.translate(x, y);
    if (slideP){
      ctx.fillStyle = C.main; roundRect(-22, -24, 44, 22, 6); ctx.fill();
      if (C.body === "vest"){ ctx.fillStyle = C.trim; ctx.fillRect(-22, -15, 44, 3); }
      ctx.fillStyle = C.body === "vest" ? "#0B1220" : C.trim; ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("JOC", -8, -9);
      ctx.fillStyle = "#e3e9f4"; roundRect(2, -22, 18, 12, 4); ctx.fill();
      ctx.fillStyle = "#0B1220"; roundRect(5, -20, 13, 7, 3); ctx.fill();
      ctx.fillStyle = "#34D399"; ctx.fillRect(11, -18, 5, 3);
      drawHat(C, 11, -22, 0.7, t);
      ctx.restore(); return;
    }
    var run2 = Math.sin(t * 18), air = !(run && run.ground);
    // legs
    ctx.strokeStyle = C.body === "ninja" ? "#2a3140" : "#8fa0bd"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    if (air){ ctx.moveTo(-6, -12); ctx.lineTo(-10, -4); ctx.moveTo(6, -12); ctx.lineTo(10, -6); }
    else { ctx.moveTo(-5, -12); ctx.lineTo(-5 + run2 * 7, -2); ctx.moveTo(5, -12); ctx.lineTo(5 - run2 * 7, -2); }
    ctx.stroke();
    // outfit
    ctx.fillStyle = C.main; roundRect(-15, -44, 30, 34, 6); ctx.fill();
    var lab = "JOC", labC = C.trim, labY = -27;
    if (C.body === "coat"){
      ctx.fillStyle = C.dark; ctx.beginPath(); ctx.moveTo(-15, -14); ctx.lineTo(-17, -9); ctx.lineTo(17, -9); ctx.lineTo(15, -14); ctx.fill();
      ctx.fillStyle = "#cfd8e8"; ctx.beginPath(); ctx.moveTo(-5, -44); ctx.lineTo(0, -34); ctx.lineTo(5, -44); ctx.fill();
      ctx.strokeStyle = "#566683"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -44); ctx.lineTo(-2, -30); ctx.moveTo(9, -44); ctx.lineTo(2, -30); ctx.stroke();
      ctx.fillStyle = "#1f2a3d"; ctx.fillRect(-15, -22, 30, 4); ctx.fillStyle = "#F5B93A"; ctx.fillRect(-2, -22, 4, 4);
    } else if (C.body === "hoodie"){
      ctx.fillStyle = C.dark; roundRect(-9, -24, 18, 9, 3); ctx.fill(); // front pocket
      ctx.strokeStyle = "#cfd8e8"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3, -43); ctx.lineTo(-4, -36); ctx.moveTo(3, -43); ctx.lineTo(4, -36); ctx.stroke(); // strings
      labY = -31;
    } else if (C.body === "vest"){
      ctx.fillStyle = "#3b4a63"; ctx.fillRect(-15, -44, 5, 34); ctx.fillRect(10, -44, 5, 34); // shirt sleeves showing
      ctx.fillStyle = C.trim; ctx.fillRect(-10, -36, 20, 3); ctx.fillRect(-10, -20, 20, 3); // reflective stripes
      labC = "#0B1220"; labY = -28;
    } else if (C.body === "suit"){
      ctx.fillStyle = "#e5e7eb"; ctx.beginPath(); ctx.moveTo(-6, -44); ctx.lineTo(0, -30); ctx.lineTo(6, -44); ctx.fill();
      ctx.fillStyle = C.trim; ctx.beginPath(); ctx.moveTo(-2, -42); ctx.lineTo(2, -42); ctx.lineTo(3, -30); ctx.lineTo(0, -27); ctx.lineTo(-3, -30); ctx.fill(); // tie
      ctx.strokeStyle = "#374151"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -44); ctx.lineTo(-3, -28); ctx.moveTo(10, -44); ctx.lineTo(3, -28); ctx.stroke();
      ctx.fillStyle = "#9AA3FF"; ctx.fillRect(7, -38, 5, 3); // ID badge
      labC = "#9AA3FF"; labY = -18;
    } else if (C.body === "ninja"){
      ctx.fillStyle = "#FF5A6A"; ctx.fillRect(-15, -24, 30, 4); // belt
      ctx.strokeStyle = "#2a3140"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -44); ctx.lineTo(8, -26); ctx.stroke();
      labY = -32;
    } else if (C.body === "armor"){
      ctx.fillStyle = C.dark; ctx.fillRect(-15, -36, 30, 2); ctx.fillRect(-15, -26, 30, 2); ctx.fillRect(-15, -16, 30, 2);
      ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(-11, -42, 3, 0, 7); ctx.arc(11, -42, 3, 0, 7); ctx.fill();
      labC = "#3a2a08"; labY = -31;
    }
    ctx.fillStyle = labC; ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(lab, 0, labY);
    // head
    ctx.fillStyle = C.body === "ninja" ? "#1c2230" : "#e3e9f4"; roundRect(-12, -58, 24, 16, 5); ctx.fill();
    ctx.fillStyle = "#0B1220"; roundRect(-8, -54, 18, 8, 3); ctx.fill();
    ctx.fillStyle = C.body === "ninja" ? "#FF5A6A" : C.body === "armor" ? "#FDE68A" : "#34D399"; ctx.fillRect(1, -52, 6, 4);
    if (C.body === "suit"){ ctx.strokeStyle = "#9AA3FF"; ctx.lineWidth = 1; ctx.strokeRect(-7.5, -53.5, 16, 7); } // glasses
    drawHat(C, 0, -58, 1, t);
    // arm
    ctx.strokeStyle = C.body === "ninja" ? "#2a3140" : "#8fa0bd"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(-16 - (air ? 4 : run2 * 4), -26); ctx.stroke();
    ctx.restore();
  }
  function drawHat(C, hx, hy, k, t){
    ctx.save(); ctx.translate(hx, hy); ctx.scale(k, k);
    if (C.hat === "fedora"){
      ctx.fillStyle = C.dark; ctx.beginPath(); ctx.ellipse(0, 0, 17, 3.5, 0, 0, 7); ctx.fill(); roundRect(-10, -10, 20, 11, 4); ctx.fill();
      ctx.fillStyle = C.trim; ctx.fillRect(-10, -3, 20, 2.5);
    } else if (C.hat === "hood"){
      ctx.fillStyle = C.main; ctx.beginPath(); ctx.moveTo(-15, 16); ctx.lineTo(-15, 2); ctx.quadraticCurveTo(0, -14, 15, 2); ctx.lineTo(15, 16); ctx.lineTo(12, 16); ctx.lineTo(12, 3); ctx.quadraticCurveTo(0, -9, -12, 3); ctx.lineTo(-12, 16); ctx.fill();
    } else if (C.hat === "hardhat"){
      ctx.fillStyle = "#FACC15"; ctx.beginPath(); ctx.arc(0, 1, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(-15, 0, 30, 3);
      ctx.fillStyle = "#ca9a04"; ctx.fillRect(-1.5, -10, 3, 10);
    } else if (C.hat === "band"){
      ctx.fillStyle = C.trim; ctx.fillRect(-12, 3, 24, 3);
      var fl = Math.sin(t * 14) * 3; ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-22, 1 + fl); ctx.lineTo(-21, 6 + fl); ctx.closePath(); ctx.fill();
    } else if (C.hat === "miner"){
      ctx.fillStyle = C.main; ctx.beginPath(); ctx.arc(0, 1, 12.5, Math.PI, 0); ctx.fill(); ctx.fillRect(-14, 0, 28, 3);
      ctx.fillStyle = "#FFF7D6"; ctx.beginPath(); ctx.arc(6, -5, 3, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,247,214,.18)"; ctx.beginPath(); ctx.moveTo(8, -7); ctx.lineTo(40, -14); ctx.lineTo(40, 4); ctx.lineTo(8, -3); ctx.fill();
    }
    ctx.restore();
  }
  function roundRect(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawHUD(){
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // hearts
    ctx.font = "18px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    for (var i = 0; i < run.maxHearts; i++){ ctx.fillStyle = i < run.hearts ? "#FF5A6A" : "rgba(255,255,255,.15)"; ctx.fillText("\u2665", 12 + i * 20, 10); }
    if (run.shield){ ctx.fillStyle = "#9AA3FF"; ctx.font = "12px 'Share Tech Mono', monospace"; ctx.fillText("\u2B21 SHIELD ON", 14, 32); }
    if (run.mega > 0){ ctx.fillStyle = "#F5B93A"; ctx.font = "12px 'Share Tech Mono', monospace"; ctx.fillText("MAGNET " + Math.ceil(run.mega) + "s", 14, run.shield ? 46 : 32); }
    var st = [];
    if (run.poison > 0) st.push(["POISONED " + Math.ceil(run.poison) + "s \u00B7 your coins go to " + run.poisonTo, "#4FD1FF"]);
    var sg = run.scanGate;
    if (sg && sg.scan > 0){
      var cw = 360, ch = 112, cx0 = 14, cy0 = 76;
      ctx.fillStyle = "rgba(3,8,16,.35)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(8,32,43,.96)"; ctx.fillRect(cx0, cy0, cw, ch); ctx.strokeStyle = "#4FD1FF"; ctx.lineWidth = 2; ctx.strokeRect(cx0 + 1, cy0 + 1, cw - 2, ch - 2);
      ctx.fillStyle = "#4FD1FF"; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText("\u25C9 ADDRESS CHECK \u00B7 CHECK THE MIDDLE", cx0 + 14, cy0 + 16);
      ctx.strokeStyle = "rgba(79,209,255,.3)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx0 + cw - 20, cy0 + 16, 9, 0, 7); ctx.stroke();
      ctx.strokeStyle = "#4FD1FF"; ctx.beginPath(); ctx.arc(cx0 + cw - 20, cy0 + 16, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sg.scan); ctx.stroke();
      [["YOUR WALLET", lv.addr], ["TOP GATE (JUMP)", sg.top], ["BOTTOM GATE (RUN)", sg.bot]].forEach(function(row, i){
        var ry = cy0 + 42 + i * 24, a = row[1];
        ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.fillStyle = i ? "#9fb3c8" : "#E7ECF5"; ctx.fillText(row[0], cx0 + 14, ry);
        ctx.font = "bold 14px 'Share Tech Mono', monospace";
        var x1 = cx0 + 168, p1 = "0x" + a.a + " ", w1 = ctx.measureText(p1).width, w2 = ctx.measureText(a.m).width;
        ctx.fillStyle = "#cfe9f5"; ctx.fillText(p1, x1, ry);
        ctx.fillStyle = "rgba(255,226,122,.16)"; ctx.fillRect(x1 + w1 - 2, ry - 9, w2 + 4, 18);
        ctx.fillStyle = "#FFE27A"; ctx.fillText(a.m, x1 + w1, ry);
        ctx.fillStyle = "#cfe9f5"; ctx.fillText(" \u2026" + a.z, x1 + w1 + w2, ry);
      });
      ctx.textBaseline = "top";
    }
    if (run.foes.some(function(f){ return f.gate && !f.passed; })){
      ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      var parts = [["YOUR WALLET  0x" + lv.addr.a + " ", "#4FD1FF"], [lv.addr.m, "#FFE27A"], [" \u2026" + lv.addr.z + "  \u00B7  jump or run through the matching gate", "#4FD1FF"]];
      var tw = parts.reduce(function(a2, q){ return a2 + ctx.measureText(q[0]).width; }, 0), bx = W / 2 - tw / 2;
      ctx.fillStyle = "rgba(8,32,43,.92)"; ctx.fillRect(bx - 12, GY + 4, tw + 24, 26); ctx.strokeStyle = "#4FD1FF"; ctx.lineWidth = 1; ctx.strokeRect(bx - 11.5, GY + 4.5, tw + 23, 25);
      parts.forEach(function(q){ ctx.fillStyle = q[1]; ctx.fillText(q[0], bx, GY + 17.5); bx += ctx.measureText(q[0]).width; }); ctx.textBaseline = "top"; }
    if (run.banner && !run.verify){ var bT = THREAT[run.banner.k], ba = Math.min(1, run.banner.life * 2) * (0.65 + 0.35 * Math.sin(run.t * 18));
      ctx.globalAlpha = ba; ctx.fillStyle = "rgba(11,18,32,.75)"; ctx.fillRect(W / 2 - 150, 40, 300, 24); ctx.strokeStyle = bT.color; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - 150, 40, 300, 24);
      ctx.fillStyle = bT.color; ctx.font = "bold 13px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(run.banner.k === "airdrop" ? "AIRDROP INCOMING \u00B7 REAL OR FAKE?" : "\u26A0 " + bT.name + " INCOMING", W / 2, 52.5); ctx.globalAlpha = 1; ctx.textBaseline = "top"; }
    st.forEach(function(s2, i){ i += run.banner ? 3 : 0; ctx.fillStyle = s2[1]; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(s2[0], W / 2, 42 + i * 14); ctx.textAlign = "left"; });
    if (run.spam > 0){
      ctx.globalAlpha = Math.min(1, run.spam) * 0.9;
      run.popups.forEach(function(pp, i){
        var bx = 40 + pp.x * (W - 220), by = 70 + pp.y * (H - 170);
        ctx.fillStyle = "#1b1a10"; ctx.fillRect(bx, by, 170, 46); ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, 170, 46);
        ctx.fillStyle = "#F5B93A"; ctx.fillRect(bx, by, 170, 12);
        ctx.fillStyle = "#0B1220"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("\u2715  SPAM", bx + 6, by + 6);
        ctx.fillStyle = "#F5B93A"; ctx.font = "bold 13px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(pp.s, bx + 85, by + 30);
      });
      ctx.globalAlpha = 1; ctx.textBaseline = "top";
    }
    // progress
    var pw = Math.min(280, W * 0.4), px = (W - pw) / 2, p = Math.min(1, run.d / lv.length);
    ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(px, 14, pw, 6);
    ctx.fillStyle = WORLDS[lv.world].accent; ctx.fillRect(px, 14, pw * p, 6);
    ctx.fillStyle = "rgba(231,236,245,.85)"; ctx.font = "11px 'Share Tech Mono', monospace"; ctx.textAlign = "center";
    ctx.fillText("BLOCK " + lv.level + " \u00B7 " + Math.floor(p * 100) + "%", W / 2, 24);
    // coins this run (left, under the hearts)
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; var xl = 22, yc = (run.shield || run.mega > 0) ? 66 : 46;
    COIN_KEYS.forEach(function(k){
      var s = String(run.got[k]); ctx.font = "13px 'Share Tech Mono', monospace";
      drawCoin(xl, yc, k, 0, 8, true);
      ctx.fillStyle = "#E7ECF5"; ctx.fillText(s, xl + 12, yc + 1);
      xl += 24 + ctx.measureText(s).width + 10;
    });
  }

  function drawFrame(){
    var t = run.t;
    drawBackground(lv.world, run.d, t);
    drawGround(lv.world, run.d, lv.obs);
    drawFinish(run.d, t);
    for (var i = 0; i < lv.obs.length; i++){ var o = lv.obs[i]; if (o.x - run.d > W) break; drawObstacle(o, run.d, t, lv.world); }
    for (var c = 0; c < lv.coins.length; c++){ var k = lv.coins[c]; if (k.taken) continue; var sx = k.px - run.d + PX; if (sx > W + 20) break; if (sx < -20) continue; drawCoin(sx, k.py, k.k, t); }
    drawAuras(t);
    drawRobot(PX, run.y, t, run.slide > 0 && run.ground, run.inv > 0);
    // blaster
    var low = run.slide > 0 && run.ground, gy = run.y - (low ? 14 : 32);
    if (!(run.inv > 0 && Math.floor(t * 12) % 2)){ ctx.fillStyle = "#8fa0bd"; ctx.fillRect(PX + 8, gy - 3, 12, 6); ctx.fillStyle = "#34D399"; ctx.fillRect(PX + 18, gy - 2, 3, 4); }
    if (run.flash > 0){ ctx.fillStyle = "rgba(52,211,153,.9)"; ctx.beginPath(); ctx.arc(PX + 23, gy, 6, 0, 7); ctx.fill(); }
    lv.mixers.forEach(function(m){ drawMixer(m, t); });
    run.foes.forEach(function(f){ drawFoe(f, t); });
    ctx.save(); ctx.shadowColor = "#34D399"; ctx.shadowBlur = 10; ctx.fillStyle = "#7CF5C8";
    run.shots.forEach(function(s){ // each shot is a validator node with a link trail
      var sx = PX + s.rx;
      ctx.strokeStyle = "rgba(124,245,200,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 22, s.y); ctx.lineTo(sx - 5, s.y); ctx.stroke();
      ctx.fillStyle = "rgba(124,245,200,.5)"; ctx.beginPath(); ctx.arc(sx - 24, s.y, 2, 0, 7); ctx.fill();
      ctx.fillStyle = "#7CF5C8"; ctx.beginPath(); ctx.arc(sx, s.y, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#E7FFF6"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(sx, s.y, 8, 0, 7); ctx.stroke();
    });
    ctx.restore();
    run.fx.forEach(function(f){ if (f.t !== "boom") return; var r = (0.35 - f.life) * 120; ctx.strokeStyle = f.c; ctx.globalAlpha = f.life * 2.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x - run.d + PX, f.y, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
    if (run.verify || (run.ts && run.ts < 0.95)){
      var va = Math.min(1, (1 - (run.ts || 1)) * 1.6);
      ctx.fillStyle = "rgba(0,0,0," + (0.35 * va) + ")"; ctx.fillRect(0, 0, W, 26); ctx.fillRect(0, H - 26, W, 26);
      ctx.globalAlpha = va; ctx.fillStyle = "#4FD1FF"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("\u25C9 VERIFY MODE", W / 2, H - 13); ctx.globalAlpha = 1; ctx.textBaseline = "alphabetic";
    }
    if (lv.world === 7){ var fog = ctx.createRadialGradient(PX + 40, run.y - 40, 120, PX + 40, run.y - 40, 430); fog.addColorStop(0, "rgba(3,5,10,0)"); fog.addColorStop(1, "rgba(3,5,10,.82)"); ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H); }
    if (run.poison > 0){ ctx.fillStyle = "rgba(79,209,255," + (0.07 + 0.04 * Math.sin(t * 8)) + ")"; ctx.fillRect(0, 0, W, H); }
    run.fx.forEach(function(f){ if (f.t === "boom") return; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.c || "#E7ECF5"; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(f.s, f.x - run.d + PX, f.y); ctx.globalAlpha = 1; });
    drawHUD();
  }

  function paintBackdrop(world){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var Wd = WORLDS[world];
    ctx.fillStyle = Wd.bg[0]; ctx.fillRect(0, 0, cv.width, offY + 1);
    ctx.fillStyle = "#05080f"; ctx.fillRect(0, offY + H * scale - 1, cv.width, cv.height);
  }
  function drawIdle(t){
    var w = Math.min(worldOf(save.maxLevel), 9);
    paintBackdrop(w);
    ctx.setTransform(scale, 0, 0, scale, 0, offY);
    var d = t * 120;
    drawBackground(w, d, t);
    var fakeObs = [];
    drawGround(w, d, fakeObs);
    var old = run; run = { ground: true };
    drawRobot(PX, GY, t, false, false);
    run = old;
    for (var i = 0; i < 6; i++){ var x = ((i * 180 - d * 1.0) % (W + 200) + W + 200) % (W + 200); drawCoin(x, GY - 60 - (i % 3) * 30, COIN_KEYS[i % 4], t); }
  }

  /* ================= LOOP ================= */
  function frame(ts){
    var dt = Math.min(1 / 30, (ts - lastT) / 1000 || 0); lastT = ts;
    if (state === "run"){ update(dt); if (state === "run" || state === "win" || state === "lose"){ paintBackdrop(lv.world); ctx.setTransform(scale, 0, 0, scale, 0, offY); drawFrame(); } }
    else if (state === "menu"){ idleT += dt; drawIdle(idleT); }
    requestAnimationFrame(frame);
  }

  /* ================= FLOW ================= */
  var currentLevel = 1, gearSel = { heart: false, shield: false, mega: false };

  function worldUnlocked(w){ return save.worlds > w; }
  function levelPlayable(n){ return n <= save.maxLevel && worldUnlocked(worldOf(n)); }

  function openLevel(n){
    n = Math.max(1, Math.min(TOTAL_LEVELS, n));
    if (!worldUnlocked(worldOf(n))){ openShop("worlds"); toast("Unlock " + WORLDS[worldOf(n)].name + " first"); return; }
    if (n > save.maxLevel){ toast("Finish level " + save.maxLevel + " first"); return; }
    currentLevel = n; state = "pre";
    var w = worldOf(n), boss = n % 10 === 0;
    $("preWorld").textContent = "// World " + (w + 1) + " \u00B7 " + WORLDS[w].name;
    $("preTitle").textContent = (boss ? "Boss block " : "Block ") + n;
    var L = buildLevel(n);
    $("preGoal").innerHTML = "Reach the end of the chain. " + L.totalCoins + " coins to grab." + (boss ? " Longer run, bigger \u20BF reward." : "") +
      threatBrief(L) + "<br><span class='small'>Hearts: " + (3 + save.upg.armor) + (save.upg.boots ? " \u00B7 double jump on" : "") + "</span>" +
      (window.innerHeight > window.innerWidth && window.innerWidth < 700 ? "<br><span class='small'>Tip: turn your phone sideways for a bigger view.</span>" : "");
    gearSel = { heart: false, shield: false, mega: false };
    renderPreGear();
    show("scrPre");
  }
  function threatBrief(L){
    var mixTxt = L.mixers.length ? " &nbsp;<b style='color:#C084FC;font-family:\"Share Tech Mono\",monospace'>MIXER \u00D7" + L.mixers.length + "</b>" : "";
    if (!L.threats.length) return mixTxt ? "<br><span class='small'>In this block:</span>" + mixTxt :  "<br><span class='small'>No threats in this block. Warm up!</span>";
    var cnt = {}; L.threats.forEach(function(t){ cnt[t.k] = (cnt[t.k] || 0) + 1; });
    return "<br><span class='small'>Threats in this block:</span> " + THREAT_ORDER.filter(function(k){ return cnt[k]; }).map(function(k){
      var T = THREAT[k]; if (k === "airdrop") return "<b style='color:" + T.color + ";font-family:\"Share Tech Mono\",monospace;letter-spacing:.06em'>AIRDROP \u00D7" + cnt[k] + " (real or fake?)</b>"; return "<b style='color:" + T.color + ";font-family:\"Share Tech Mono\",monospace;letter-spacing:.06em'>" + T.name + " \u00D7" + cnt[k] + "</b>"; }).join(" &nbsp;") + mixTxt;
  }
  function renderPreGear(){
    var html = ["heart", "shield", "mega"].map(function(id){
      var g = GEAR.filter(function(x){ return x.id === id; })[0], own = save.gear[id];
      return '<button class="tab' + (gearSel[id] ? " on" : "") + '" data-gear="' + id + '" type="button"' + (own ? "" : " disabled") + '>' +
        (gearSel[id] ? "\u2714 " : "") + g.name + " \u00D7" + own + "</button>";
    }).join("");
    $("preGear").innerHTML = '<span class="small" style="width:100%">Use gear on this run:</span>' + html;
  }
  $("preGear").addEventListener("click", function(e){ var b = e.target.closest("[data-gear]"); if (!b || b.disabled) return; gearSel[b.dataset.gear] = !gearSel[b.dataset.gear]; renderPreGear(); });

  function startRun(){
    ["heart", "shield", "mega"].forEach(function(id){ if (gearSel[id] && save.gear[id] > 0) save.gear[id]--; else gearSel[id] = false; });
    persist();
    newRun(currentLevel, gearSel);
    state = "run"; show(null); lastT = performance.now();
  }

  function rewardFor(level, stars){
    var mult = 1 + 0.25 * (stars - 1), boss = level % 10 === 0;
    return {
      trx: Math.round((5 + level * 0.3) * mult),
      sol: Math.round((3 + level * 0.2) * mult),
      eth: Math.round((1 + level * 0.1) * mult),
      btc: (level % 5 === 0 ? 1 : 0) + (boss ? 2 : 0)
    };
  }

  function win(){
    state = "win"; sfx.win();
    var share = lv.totalCoins ? run.taken / lv.totalCoins : 1;
    var stars = run.hits === 0 && share >= 0.7 ? 3 : (run.hits <= 1 ? 2 : 1);
    var bonus = rewardFor(lv.level, stars), total = {};
    COIN_KEYS.forEach(function(k){ total[k] = run.got[k] + bonus[k]; save.coins[k] += total[k]; });
    save.stars[lv.level] = Math.max(save.stars[lv.level] || 0, stars);
    var next = Math.min(TOTAL_LEVELS, lv.level + 1);
    if (lv.level < TOTAL_LEVELS) save.maxLevel = Math.max(save.maxLevel, next);
    persist();
    $("winLab").textContent = lv.level === TOTAL_LEVELS ? "// Final block confirmed" : "// Block " + lv.level + " confirmed";
    $("winTitle").textContent = lv.level === TOTAL_LEVELS ? "You mined all 100 blocks!" : (lv.boss ? "Boss block cleared" : "Level complete");
    $("winStars").innerHTML = [1, 2, 3].map(function(i){ return i <= stars ? "\u2605" : '<span class="off">\u2605</span>'; }).join("");
    $("winCoins").innerHTML = COIN_KEYS.filter(function(k){ return total[k]; }).map(function(k){ return chip(k, "+" + total[k]); }).join("");
    var nb = $("wNext");
    if (lv.level >= TOTAL_LEVELS){ nb.style.display = "none"; $("winNote").textContent = "That's the whole chain. Replay any level to collect more stars."; }
    else {
      nb.style.display = "";
      var nw = worldOf(next);
      if (!worldUnlocked(nw)){ nb.innerHTML = "Unlock " + WORLDS[nw].name + " &#9654;"; $("winNote").textContent = "Next world costs " + WORLD_COST_BTC[nw] + " \u20BF BTC."; }
      else { nb.innerHTML = "Next level &#9654;"; $("winNote").textContent = stars < 3 ? "Tip: finish with no hits and most coins for 3 stars." : ""; }
    }
    show("scrWin");
  }

  function lose(){
    state = "lose"; sfx.lose();
    // keep half of what was collected, so a failed run still feels worth it
    var kept = {};
    COIN_KEYS.forEach(function(k){ kept[k] = Math.floor(run.got[k] / 2); save.coins[k] += kept[k]; });
    persist();
    $("loseText").textContent = "You made it " + Math.floor(Math.min(1, run.d / lv.length) * 100) + "% through block " + lv.level + ". You keep half the coins you grabbed:";
    $("loseCoins").innerHTML = COIN_KEYS.filter(function(k){ return kept[k]; }).map(function(k){ return chip(k, "+" + kept[k]); }).join("") || '<span class="small">No coins this time.</span>';
    var rb = $("lRevive");
    rb.disabled = !(save.gear.revive > 0) || run.revived;
    rb.innerHTML = "Revive (\u25CE chip \u00D7" + save.gear.revive + ")";
    run.kept = kept;
    show("scrLose");
  }
  function revive(){
    if (!(save.gear.revive > 0) || run.revived) return;
    save.gear.revive--;
    COIN_KEYS.forEach(function(k){ save.coins[k] -= run.kept[k]; }); // coins are banked again at the end of the run
    persist();
    run.revived = true; run.hearts = 1; run.inv = 2; run.y = GY; run.vy = 0; run.ground = true;
    state = "run"; show(null); lastT = performance.now();
  }

  function pause(){ if (state !== "run") return; state = "pause"; $("pSound").textContent = "Sound: " + (save.sound ? "on" : "off"); $("pauseTitle").textContent = "Block " + lv.level + " \u00B7 paused"; show("scrPause"); }
  function resume(){ if (state !== "pause") return; state = "run"; show(null); lastT = performance.now(); }

  /* ================= MAP ================= */
  function openMap(){
    state = "menu";
    var html = "";
    for (var w = 0; w < 10; w++){
      var unlocked = worldUnlocked(w), starsW = 0;
      var doneW = 0; for (var n = w * 10 + 1; n <= w * 10 + 10; n++){ starsW += save.stars[n] || 0; if (save.stars[n]) doneW++; }
      html += '<div class="world"><div class="world-h"><b>World ' + (w + 1) + ' \u00B7 ' + WORLDS[w].name + '</b><span>' + doneW + '/10 cleared \u00B7 ' + starsW + ' of 30 \u2605</span></div>';
      if (!unlocked){
        var can = save.coins.btc >= WORLD_COST_BTC[w] && save.worlds === w;
        html += '<div class="gate"><span>Locked \u00B7 costs ' + WORLD_COST_BTC[w] + ' \u20BF BTC' + (save.worlds < w ? " (unlock earlier worlds first)" : "") + '</span>' +
          '<button class="btn' + (can ? " primary" : "") + '" data-unlock="' + w + '" type="button"' + (can ? "" : " disabled") + '>Unlock</button></div>';
      } else {
        html += '<div class="grid">';
        for (var m = w * 10 + 1; m <= w * 10 + 10; m++){
          var st = save.stars[m] || 0, cls = "lv" + (m % 10 === 0 ? " boss" : "");
          if (st) cls += " done"; else if (m === save.maxLevel) cls += " next";
          if (!levelPlayable(m)) cls += " locked";
          html += '<button class="' + cls + '" data-lv="' + m + '" type="button">' + m + '<small>' + "\u2605".repeat(st) + '</small></button>';
        }
        html += "</div>";
      }
      html += "</div>";
    }
    $("worlds").innerHTML = html;
    show("scrMap");
    var nx = $("worlds").querySelector(".lv.next"); if (nx) nx.scrollIntoView({ block: "center" });
  }
  $("worlds").addEventListener("click", function(e){
    var b = e.target.closest("[data-lv]"); if (b){ if (b.classList.contains("locked")) { toast("Finish level " + save.maxLevel + " first"); return; } openLevel(+b.dataset.lv); return; }
    var u = e.target.closest("[data-unlock]"); if (u && !u.disabled){ unlockWorld(+u.dataset.unlock); openMap(); }
  });
  function unlockWorld(w){
    if (save.worlds !== w || save.coins.btc < WORLD_COST_BTC[w]) return false;
    save.coins.btc -= WORLD_COST_BTC[w]; save.worlds = w + 1; persist(); sfx.win(); toast(WORLDS[w].name + " unlocked"); return true;
  }

  /* ================= SHOP ================= */
  var shopTab = "upg", shopReturn = "title";
  function openShop(tab, ret){ shopTab = tab || shopTab; shopReturn = ret || (state === "pre" ? "pre" : state === "win" || state === "lose" ? "map" : "title"); state = "menu"; renderShop(); show("scrShop"); }
  function renderShop(){
    document.querySelectorAll("#shopTabs .tab").forEach(function(t){ t.classList.toggle("on", t.dataset.t === shopTab); });
    var html = "";
    if (shopTab === "upg"){
      html = UPGRADES.map(function(u){
        var lvl = save.upg[u.id], max = u.costs.length, done = lvl >= max, cost = u.costs[lvl];
        var can = !done && save.coins[u.coin] >= cost;
        return '<div class="item"><b>' + u.name + '</b><span class="lvl">LEVEL ' + lvl + '/' + max + '</span><p>' + u.desc + '</p>' +
          (done ? '<span class="lvl" style="color:var(--mint)">MAXED</span>' : priceChip(u.coin, cost)) +
          '<button class="btn' + (can ? " primary" : "") + '" data-buy-upg="' + u.id + '" type="button"' + (can ? "" : " disabled") + '>' + (done ? "Maxed" : "Upgrade") + '</button></div>';
      }).join("");
    } else if (shopTab === "gear"){
      html = GEAR.map(function(g){
        var own = save.gear[g.id], can = own < GEAR_MAX && save.coins[g.coin] >= g.price;
        return '<div class="item"><b>' + g.name + '</b><span class="lvl">YOU HAVE ' + own + '</span><p>' + g.desc + '</p>' + priceChip(g.coin, g.price) +
          '<button class="btn' + (can ? " primary" : "") + '" data-buy-gear="' + g.id + '" type="button"' + (can ? "" : " disabled") + '>Buy</button></div>';
      }).join("");
    } else if (shopTab === "looks"){
      html = COSTUMES.map(function(c){
        var own = save.owned.indexOf(c.id) >= 0, on = save.costume === c.id, earned = c.need && save.maxLevel > c.need;
        var price = c.price ? priceChip(c.coin, c.price) : '<span class="lvl">' + c.how.toUpperCase() + '</span>';
        var can = own || (c.price && save.coins[c.coin] >= c.price) || earned;
        var btn = on ? "Wearing" : own ? "Wear" : c.price ? "Buy" : earned ? "Claim" : "Locked";
        return '<div class="item"><canvas class="cos" data-cos="' + c.id + '" width="120" height="110" style="width:60px;height:55px;display:block;margin:0 auto 6px"></canvas><b>' + c.name + '</b>' +
          (own ? '<span class="lvl" style="color:var(--mint)">' + (on ? "WEARING" : "OWNED") + '</span>' : price) +
          '<button class="btn' + (can && !on ? " primary" : "") + '" data-cos-btn="' + c.id + '" type="button"' + (can && !on ? "" : " disabled") + '>' + btn + '</button></div>';
      }).join("");
    } else {
      for (var w = 1; w < 10; w++){
        var unlocked = worldUnlocked(w), next = save.worlds === w, can = next && save.coins.btc >= WORLD_COST_BTC[w];
        html += '<div class="item"><b>World ' + (w + 1) + ' \u00B7 ' + WORLDS[w].name + '</b><span class="lvl">LEVELS ' + (w * 10 + 1) + '\u2013' + (w * 10 + 10) + '</span>' +
          (unlocked ? '<span class="lvl" style="color:var(--mint)">UNLOCKED</span>' : priceChip("btc", WORLD_COST_BTC[w])) +
          '<button class="btn' + (can ? " primary" : "") + '" data-buy-world="' + w + '" type="button"' + (can ? "" : " disabled") + '>' + (unlocked ? "Unlocked" : next ? "Unlock" : "Locked") + '</button></div>';
      }
    }
    $("shopList").innerHTML = html;
    if (shopTab === "looks") paintCostumes();
  }
  function paintCostumes(){
    document.querySelectorAll("canvas.cos").forEach(function(cv2){
      var C = COSTUMES.filter(function(c){ return c.id === cv2.dataset.cos; })[0], mainCtx = ctx, oldRun = run;
      ctx = cv2.getContext("2d"); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 120, 110); ctx.scale(1.4, 1.4);
      run = { ground: true }; drawRobot(43, 74, 0.3, false, false, C);
      ctx = mainCtx; run = oldRun;
    });
  }
  $("shopTabs").addEventListener("click", function(e){ var t = e.target.closest(".tab"); if (!t) return; shopTab = t.dataset.t; renderShop(); });
  $("shopList").addEventListener("click", function(e){
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.dataset.buyUpg){
      var u = UPGRADES.filter(function(x){ return x.id === b.dataset.buyUpg; })[0], lvl = save.upg[u.id], cost = u.costs[lvl];
      if (lvl < u.costs.length && save.coins[u.coin] >= cost){ save.coins[u.coin] -= cost; save.upg[u.id]++; persist(); beep(880, .1, "triangle", .05); toast(u.name + " upgraded"); }
    } else if (b.dataset.buyGear){
      var g = GEAR.filter(function(x){ return x.id === b.dataset.buyGear; })[0];
      if (save.gear[g.id] < GEAR_MAX && save.coins[g.coin] >= g.price){ save.coins[g.coin] -= g.price; save.gear[g.id]++; persist(); beep(880, .1, "triangle", .05); toast(g.name + " added"); }
    } else if (b.dataset.buyWorld){ unlockWorld(+b.dataset.buyWorld); }
    else if (b.dataset.cosBtn){
      var c = COSTUMES.filter(function(x){ return x.id === b.dataset.cosBtn; })[0], own = save.owned.indexOf(c.id) >= 0;
      if (!own && c.price && save.coins[c.coin] >= c.price){ save.coins[c.coin] -= c.price; save.owned.push(c.id); own = true; toast(c.name + " unlocked"); }
      else if (!own && c.need && save.maxLevel > c.need){ save.owned.push(c.id); own = true; toast(c.name + " unlocked"); }
      if (own){ save.costume = c.id; beep(880, .1, "triangle", .05); }
      persist();
    }
    renderShop();
  });
  $("shopBack").addEventListener("click", function(){ if (shopReturn === "pre") openLevel(currentLevel); else if (shopReturn === "map") openMap(); else { state = "menu"; show("scrTitle"); } });

  /* ================= WIRING ================= */
  $("roles").innerHTML = COIN_KEYS.map(function(k){ return '<div class="role">' + chip(k) + '<span>' + COIN[k].job + '</span></div>'; }).join("");
  $("bPlay").addEventListener("click", function(){ openLevel(Math.min(save.maxLevel, save.worlds * 10)); });
  $("bMap").addEventListener("click", openMap);
  $("bShop").addEventListener("click", function(){ openShop("upg", "title"); });
  $("bHelp").addEventListener("click", function(){ show("scrHelp"); });
  $("mShop").addEventListener("click", function(){ openShop("upg", "map"); });
  $("preGo").addEventListener("click", startRun);
  $("preShop").addEventListener("click", function(){ openShop("gear", "pre"); });
  $("pResume").addEventListener("click", resume);
  $("pRetry").addEventListener("click", function(){ openLevel(lv.level); });
  $("pQuit").addEventListener("click", openMap);
  $("pSound").addEventListener("click", function(){ save.sound = !save.sound; persist(); $("pSound").textContent = "Sound: " + (save.sound ? "on" : "off"); });
  $("pauseBtn").addEventListener("click", pause);
  $("wNext").addEventListener("click", function(){ var n = lv.level + 1, w = worldOf(n); if (!worldUnlocked(w)) openShop("worlds", "map"); else openLevel(n); });
  $("wShop").addEventListener("click", function(){ openShop("upg", "map"); });
  $("wRetry").addEventListener("click", function(){ openLevel(lv.level); });
  $("lRevive").addEventListener("click", revive);
  $("lRetry").addEventListener("click", function(){ openLevel(lv.level); });
  $("lShop").addEventListener("click", function(){ openShop("gear", "map"); });
  document.querySelectorAll("[data-go]").forEach(function(b){ b.addEventListener("click", function(){ var g = b.dataset.go; if (g === "map") openMap(); else { state = "menu"; show("scrTitle"); } }); });

  document.addEventListener("keydown", function(e){
    var k = e.key;
    if (state === "run"){
      if (k === " " || k === "ArrowUp" || k === "w" || k === "W"){ e.preventDefault(); jump(); }
      else if (k === "ArrowDown" || k === "s" || k === "S"){ e.preventDefault(); slide(); }
      else if (k === "f" || k === "F" || k === "x" || k === "X" || k === "ArrowRight" || k === "Enter" || k === "d" || k === "D"){ e.preventDefault(); shoot(); }
      else if (k === "p" || k === "P" || k === "Escape"){ pause(); }
    } else if (state === "pause" && (k === "p" || k === "P" || k === "Escape")) resume();
    else if (state === "pre" && (k === "Enter" || k === " ")){ e.preventDefault(); startRun(); }
  });
  cv.addEventListener("pointerdown", function(e){
    if (state !== "run") return;
    var r = cv.getBoundingClientRect();
    if (e.clientX - r.left > r.width * 0.6 && e.pointerType !== "mouse") slide(); else jump();
  });
  $("tJump").addEventListener("pointerdown", function(e){ e.preventDefault(); jump(); });
  $("tSlide").addEventListener("pointerdown", function(e){ e.preventDefault(); slide(); });
  $("tShoot").addEventListener("pointerdown", function(e){ e.preventDefault(); shoot(); });
  document.addEventListener("visibilitychange", function(){ if (document.hidden) pause(); });
  if (window.matchMedia && matchMedia("(pointer: coarse)").matches) document.body.classList.add("coarse");

  // small read-only hook used for automated play-testing
  window.__BR = { state: function(){ return state; }, run: function(){ return run; }, level: function(){ return lv; }, jump: jump, slide: slide, shoot: shoot, save: function(){ return save; }, open: openLevel, start: startRun };

  renderWallet(); resize(); requestAnimationFrame(frame);
})();
