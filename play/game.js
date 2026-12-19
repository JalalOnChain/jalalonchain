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
    { name: "The Dark Pool",    bg: ["#04060b", "#0b0f1a"], accent: "#94A3B8", ground: "#161d2b" },
    { name: "Exploit Zone",     bg: ["#1c080c", "#310e16"], accent: "#FB7185", ground: "#4a1420" },
    { name: "The Final Block",  bg: ["#0f1220", "#1d2240"], accent: "#FDE68A", ground: "#2a3058" }
  ];
  var WORLD_COST_BTC = [0, 5, 8, 11, 14, 17, 20, 24, 28, 32]; // index = world (0-based)

  var UPGRADES = [
    { id: "armor",  name: "Armour plating", coin: "trx", desc: "+1 heart every run.", costs: [30, 70, 130, 210] },
    { id: "boots",  name: "Rocket boots",   coin: "eth", desc: "Double jump: tap jump again in the air.", costs: [50] },
    { id: "magnet", name: "Coin magnet",    coin: "eth", desc: "Pulls nearby coins in. Each level reaches further.", costs: [15, 35, 60, 90, 130] },
    { id: "lucky",  name: "Lucky miner",    coin: "sol", desc: "Chance to get double coins on every pickup.", costs: [25, 55, 95, 145, 210] }
  ];
  var GEAR = [
    { id: "heart",  name: "Spare heart",  coin: "trx", price: 8,  desc: "+1 heart for one run." },
    { id: "shield", name: "Firewall shield", coin: "eth", price: 12, desc: "Blocks the first hit in a run." },
    { id: "mega",   name: "Mega magnet",  coin: "eth", price: 18, desc: "Huge coin pull for the first 15 seconds." },
    { id: "revive", name: "Revive chip",  coin: "sol", price: 20, desc: "Keep running after you lose your last heart." }
  ];
  var GEAR_MAX = 9;
  var BAD = ["SPAM", "SCAM", "PONZI", "EXPLOIT"];
  // moving threats you can shoot. Each one does something different if it reaches you.
  var THREAT = {
    spam:    { name: "SPAM",    from: 2, color: "#F5B93A", hit: "SPAMMED",  reward: { trx: 1 } },
    scam:    { name: "SCAM",    from: 4, color: "#3EE8B5", hit: "POISONED", reward: { sol: 1 } },
    ponzi:   { name: "PONZI",   from: 6, color: "#C084FC", hit: "COLLAPSED", reward: { eth: 1, trx: 1 } },
    exploit: { name: "EXPLOIT", from: 8, color: "#FF5A6A", hit: "DRAINED",  reward: { eth: 2 } }
  };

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
             sound: true };
  }
  var save = Object.assign(freshSave(), Store.load() || {});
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
    function coinType(){ var r = R(); if (r < btcW) return "btc"; if (r < btcW + 0.25) return "eth"; if (r < btcW + 0.55) return "sol"; return "trx"; }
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
      } else if (t === "pit"){
        var pw = Math.min(70 + level * 1.3, speed * 0.42, 190);
        o = { t: "pit", x: x, w: Math.round(pw * (0.8 + R() * 0.2)), lab: BAD[Math.floor(R() * BAD.length)] };
        coinArc(x + o.w / 2, o.w + 60, 90);
      } else if (t === "drone"){
        var low = R() < 0.4;
        o = { t: "drone", x: x, w: 34, cy: low ? GY - 22 : GY - 60, ph: R() * 6.28, low: low };
        if (low) coinArc(x + 17, speed * 0.5, 110); else coinLine(x - 40, 4, GY - 14);
      } else {
        o = { t: "laser", x: x, w: 22 };
        coinLine(x - 50, 5, GY - 14);
      }
      obs.push(o);
      var gap = speed * (minGapT + R() * (maxGapT - minGapT));
      if (R() < 0.35) coinLine(x + o.w + gap * 0.35, 3, GY - 30 - Math.floor(R() * 3) * 26);
      x += o.w + gap;
    }
    var threats = [], R2 = rng(level * 7919 + 3);
    var tTypes = Object.keys(THREAT).filter(function(k){ return level >= THREAT[k].from || w >= 1; });
    if (level >= 2){
      var tx = speed * 4, every = Math.max(2.4, 5.2 - level * 0.03);
      while (tx < length - speed * 3){
        var tk = tTypes[Math.floor(R2() * tTypes.length)];
        threats.push({ k: tk, x: tx, n: tk === "spam" ? 3 : 1 });
        tx += speed * (every * (0.8 + R2() * 0.5));
      }
    }
    return { level: level, world: w, boss: boss, speed: speed, length: length, obs: obs, coins: coins, totalCoins: coins.length, threats: threats };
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
            foes: [], shots: [], cool: 0, flash: 0, poison: 0, spam: 0, ti: 0, popups: [] };
    lv.coins.forEach(function(c){ c.taken = false; c.px = c.x; c.py = c.y; });
  }

  function playerBox(){
    var sl = run.slide > 0;
    var h = sl ? 26 : 54, w = sl ? 38 : 28;
    return { x0: run.d - w / 2 + 3, x1: run.d + w / 2 - 3, y0: run.y - h + 3, y1: run.y - 1 };
  }
  function overGround(x){
    for (var i = 0; i < lv.obs.length; i++){ var o = lv.obs[i]; if (o.t === "pit" && x > o.x + 6 && x < o.x + o.w - 6) return false; if (o.x > x + 200) break; }
    return true;
  }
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
    if (run.shield){ run.shield = false; run.inv = 1.0; run.fx.push({ t: "txt", x: run.d, y: y, s: "SHIELD", life: 1 }); beep(300, .15, "triangle", .05); return; }
    run.hits++; run.inv = Math.max(run.inv, 0.6); sfx.hit(); (run.hitLog = run.hitLog || []).push(f.k);
    var msg = T.hit;
    if (f.k === "spam"){ run.spam = 3; takeCoins("trx", 1); msg += "  -1 TRX"; run.popups = []; for (var i = 0; i < 5; i++) run.popups.push({ x: Math.random(), y: Math.random(), s: ["FREE AIRDROP!!", "CLAIM 1000 ETH", "YOU WON!!!", "CONNECT WALLET", "100x GEM \uD83D\uDE80"][i] }); }
    else if (f.k === "scam"){ run.poison = 6; msg += " \u00B7 next coins go to 0xdEaD"; }
    else if (f.k === "ponzi"){ var lost = []; COIN_KEYS.forEach(function(k){ var n = Math.ceil(run.got[k] * 0.3); if (n){ run.got[k] -= n; lost.push("-" + n + " " + COIN[k].name); } }); msg += lost.length ? "  " + lost.join(" ") : ""; }
    else if (f.k === "exploit"){ takeCoins("eth", 1); takeCoins("sol", 1); takeCoins("trx", 1); msg += "  -1 ETH -1 SOL -1 TRX"; }
    run.fx.push({ t: "txt", x: run.d + 40, y: y, s: msg, c: T.color, life: 1.6 });
  }
  function foeKilled(f){
    var T = THREAT[f.k], parts = [];
    Object.keys(T.reward).forEach(function(k){ run.got[k] += T.reward[k]; parts.push("+" + T.reward[k] + " " + COIN[k].name); });
    run.fx.push({ t: "txt", x: run.d + f.rx, y: f.y - 22, s: "BLOCKED " + T.name, c: T.color, life: 0.9 });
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
    run.t += dt;
    var sp = lv.speed;
    run.d += sp * dt;
    if (run.inv > 0) run.inv -= dt;
    if (run.slide > 0) run.slide -= dt;
    if (run.mega > 0) run.mega -= dt;

    // vertical
    run.vy += GRAV * dt; run.y += run.vy * dt;
    var solid = overGround(run.d);
    if (solid && run.y >= GY && run.vy >= 0){ run.y = GY; run.vy = 0; run.ground = true; run.jumps = 0; }
    else if (!solid && run.y >= GY) { run.ground = false; }
    else if (run.y < GY) run.ground = false;
    if (run.y > GY + 90){ // fell through a broken link
      var p = null; for (var i = 0; i < lv.obs.length; i++){ var o = lv.obs[i]; if (o.t === "pit" && run.d > o.x - 10 && run.d < o.x + o.w + 10){ p = o; break; } }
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
    while (run.ti < lv.threats.length && run.d >= lv.threats[run.ti].x){
      var th = lv.threats[run.ti++];
      for (var q = 0; q < th.n; q++){
        var f = { k: th.k, t: 0, alive: true, hp: th.k === "ponzi" ? 2 : 1 };
        if (th.k === "spam"){ f.rx = edge + q * 46; f.base = GY - 52 - (q % 2) * 12; f.ph = q * 1.3; f.y = f.base; }
        else if (th.k === "scam"){ f.rx = edge; f.y = GY - 12; }
        else if (th.k === "ponzi"){ f.rx = edge; f.y = GY - 18; f.vy = -420; }
        else { f.rx = Math.min(edge - 40, 360); f.y = -30; f.warn = 0.8; }
        run.foes.push(f);
      }
    }
    var lvl = lv.level;
    run.foes.forEach(function(f){
      if (!f.alive) return;
      f.t += dt;
      if (f.k === "spam"){ f.rx -= (sp * 0.55 + 90 + lvl) * dt; f.y = f.base + Math.sin(f.t * 5 + f.ph) * 26; }
      else if (f.k === "scam"){ f.rx -= (sp + 120 + lvl) * dt; }
      else if (f.k === "ponzi"){ f.rx -= (sp + 40) * dt; f.vy += 1500 * dt; f.y += f.vy * dt; if (f.y >= GY - 18){ f.y = GY - 18; f.vy = -380 - (f.t % 2 < 1 ? 60 : 0); } }
      else if (f.k === "exploit"){
        if (f.warn > 0){ f.warn -= dt; if (f.warn <= 0){ var ty = run.y - 30, dx0 = -f.rx, dy0 = ty - f.y, L = Math.sqrt(dx0 * dx0 + dy0 * dy0), v = 380 + lvl * 2; f.vx = dx0 / L * v; f.vyy = dy0 / L * v; } }
        else { f.rx += f.vx * dt; f.y += f.vyy * dt; if (f.y > GY - 10){ f.y = GY - 10; f.vyy = 0; f.vx = -(sp + 200); } }
      }
      if (f.rx < -PX - 60) f.alive = false;
    });
    // shots
    run.shots.forEach(function(s){
      s.rx += 760 * dt; s.life -= dt;
      // nodes lock on to the nearest threat ahead, so diving and flying ones can be hit
      var tgt = null, best = 1e9;
      run.foes.forEach(function(f){ if (!f.alive || (f.k === "exploit" && f.warn > 0)) return; var dd = f.rx - s.rx; if (dd > -10 && dd < 340 && dd < best){ best = dd; tgt = f; } });
      if (tgt){ var vy = Math.max(-520, Math.min(520, (tgt.y - s.y) * 9)); s.y += vy * dt; }
      run.foes.forEach(function(f){
        if (!f.alive || s.life <= 0 || (f.k === "exploit" && f.warn > 0)) return;
        var r = f.k === "ponzi" ? 20 : 15;
        if (Math.abs(s.rx - f.rx) < r + 8 && Math.abs(s.y - f.y) < r + 9){ s.life = 0; f.hp--; if (f.hp <= 0){ f.alive = false; foeKilled(f); } else { f.hurtT = 0.15; beep(500, .05, "square", .03); } }
      });
    });
    run.shots = run.shots.filter(function(s){ return s.life > 0 && s.rx < W; });
    var bb = playerBox(), x0 = bb.x0 - run.d, x1 = bb.x1 - run.d;
    run.foes.forEach(function(f){
      if (!f.alive || (f.k === "exploit" && f.warn > 0)) return;
      var r = f.k === "ponzi" ? 16 : 12;
      if (f.rx + r > x0 && f.rx - r < x1 && f.y + r > bb.y0 && f.y - r < bb.y1){ f.alive = false; foeHit(f); }
    });
    run.foes = run.foes.filter(function(f){ return f.alive; });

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
        if (run.poison > 0){ run.fx.push({ t: "txt", x: k.px, y: k.py - 10, s: "\u2192 0xdEaD", c: "#3EE8B5", life: 0.7 }); beep(160, .06, "square", .03); continue; }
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
    // grid
    ctx.strokeStyle = "rgba(255,255,255,.04)"; ctx.lineWidth = 1;
    var off = -(d * 0.25) % 36;
    ctx.beginPath();
    for (var x = off; x < W; x += 36){ ctx.moveTo(x, 0); ctx.lineTo(x, GY); }
    for (var y = 0; y < GY; y += 36){ ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    // far "block towers"
    ctx.fillStyle = "rgba(255,255,255,.035)";
    var f = d * 0.12;
    for (var i = -1; i < W / 70 + 2; i++){
      var bx = i * 70 - (f % 70), seed = Math.floor((i * 70 + f) / 70);
      var hh = 40 + ((seed * 37) % 90);
      ctx.fillRect(bx, GY - hh, 52, hh);
    }
    // mid towers with accent windows
    var m = d * 0.3;
    for (var q = -1; q < W / 120 + 2; q++){
      var mx = q * 120 - (m % 120), s2 = Math.floor((q * 120 + m) / 120);
      var mh = 60 + ((s2 * 53) % 110);
      ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.fillRect(mx, GY - mh, 64, mh);
      ctx.fillStyle = Wd.accent; ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 2 + s2);
      for (var wy = GY - mh + 10; wy < GY - 10; wy += 16) ctx.fillRect(mx + 10 + ((s2 + wy) % 3) * 16, wy, 8, 4);
      ctx.globalAlpha = 1;
    }
  }

  function drawGround(world, d, obs){
    var Wd = WORLDS[world];
    // chain of blocks
    var start = d - PX - 40, sx0 = Math.floor(start / 40) * 40;
    for (var x = sx0; x < start + W + 80; x += 40){
      var mid = x + 20;
      var hole = false;
      for (var i = 0; i < obs.length; i++){ var o = obs[i]; if (o.t === "pit" && mid > o.x && mid < o.x + o.w){ hole = true; break; } if (o.x > mid + 200) break; }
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
    if (o.t === "block"){
      var y = GY - o.h;
      ctx.fillStyle = "#1d2b47"; ctx.fillRect(sx, y, o.w, o.h);
      ctx.fillStyle = "#2a3d63"; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + 8, y - 8); ctx.lineTo(sx + o.w + 8, y - 8); ctx.lineTo(sx + o.w, y); ctx.fill();
      ctx.fillStyle = "#15203a"; ctx.beginPath(); ctx.moveTo(sx + o.w, y); ctx.lineTo(sx + o.w + 8, y - 8); ctx.lineTo(sx + o.w + 8, GY - 8); ctx.lineTo(sx + o.w, GY); ctx.fill();
      ctx.strokeStyle = WORLDS[world].accent; ctx.lineWidth = 1.2; ctx.strokeRect(sx + .5, y + .5, o.w - 1, o.h - 1);
      var lab = o.lab || "SPAM", fs = Math.min(11, (o.w - 6) / (lab.length * 0.62));
      ctx.fillStyle = "#FF7A86"; ctx.font = "bold " + fs.toFixed(1) + "px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(lab, sx + o.w / 2, y + o.h / 2);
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
      var top = 0, bot = GY - 40, a = 0.6 + 0.4 * Math.sin(t * 20);
      ctx.fillStyle = "#3a1a22"; ctx.fillRect(sx - 4, bot - 6, o.w + 8, 8);
      ctx.save(); ctx.shadowColor = "#FF4D5E"; ctx.shadowBlur = 18;
      ctx.fillStyle = "rgba(255,77,94," + (0.35 * a) + ")"; ctx.fillRect(sx, top, o.w, bot - top);
      ctx.fillStyle = "rgba(255,180,190," + (0.9 * a) + ")"; ctx.fillRect(sx + o.w / 2 - 1.5, top, 3, bot - top);
      ctx.restore();
      ctx.fillStyle = "rgba(255,77,94,.9)"; ctx.font = "9px 'Share Tech Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("FIREWALL", sx + o.w / 2, bot + 12);
    }
  }

  function drawFoe(f, t){
    var x = PX + f.rx, y = f.y, T = THREAT[f.k];
    ctx.save();
    if (f.k === "exploit" && f.warn > 0){
      var a = 0.5 + 0.5 * Math.sin(t * 30);
      ctx.fillStyle = "rgba(255,90,106," + a + ")"; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("\u26A0 EXPLOIT INCOMING", x, 46);
      ctx.restore(); return;
    }
    ctx.shadowColor = T.color; ctx.shadowBlur = 14;
    var flash = f.hurtT > 0; if (flash) f.hurtT -= 1 / 60;
    if (f.k === "spam"){
      // envelope
      ctx.fillStyle = "#2a2412"; ctx.fillRect(x - 14, y - 9, 28, 18);
      ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.strokeRect(x - 14, y - 9, 28, 18);
      ctx.beginPath(); ctx.moveTo(x - 14, y - 9); ctx.lineTo(x, y + 2); ctx.lineTo(x + 14, y - 9); ctx.stroke();
      // little wings
      var wv = Math.sin(t * 25) * 5; ctx.beginPath(); ctx.moveTo(x - 6, y - 9); ctx.lineTo(x - 16, y - 18 - wv); ctx.moveTo(x + 6, y - 9); ctx.lineTo(x + 16, y - 18 - wv); ctx.stroke();
    } else if (f.k === "scam"){
      // a look-alike coin rolling at you
      ctx.translate(x, y); ctx.rotate(-f.t * 10);
      hexPath(0, 0, 12, 1); ctx.fillStyle = "#16302a"; ctx.fill(); ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.rotate(f.t * 10); ctx.shadowBlur = 0; ctx.fillStyle = T.color; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("0x", 0, 1);
      ctx.translate(-x, -y);
    } else if (f.k === "ponzi"){
      // bouncing pyramid
      ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x - 18, y + 14); ctx.closePath();
      ctx.fillStyle = flash ? "#fff" : "#2a1838"; ctx.fill(); ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 9, y - 3); ctx.lineTo(x + 9, y - 3); ctx.moveTo(x - 13, y + 5); ctx.lineTo(x + 13, y + 5); ctx.stroke();
      ctx.fillStyle = T.color; ctx.beginPath(); ctx.arc(x, y - 9, 2.5, 0, 7); ctx.fill();
    } else {
      // diving exploit: a red bug with a trail
      var ang = Math.atan2(f.vyy || 0, f.vx || -1);
      ctx.strokeStyle = "rgba(255,90,106,.35)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * 40, y - Math.sin(ang) * 40); ctx.stroke();
      ctx.fillStyle = "#3a1420"; ctx.beginPath(); ctx.ellipse(x, y, 12, 9, ang, 0, 7); ctx.fill(); ctx.strokeStyle = T.color; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); for (var i = -1; i <= 1; i++){ ctx.moveTo(x - 6 + i * 6, y - 8); ctx.lineTo(x - 9 + i * 7, y - 14); ctx.moveTo(x - 6 + i * 6, y + 8); ctx.lineTo(x - 9 + i * 7, y + 14); } ctx.stroke();
      ctx.fillStyle = T.color; ctx.beginPath(); ctx.arc(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8, 3, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = T.color; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(T.name, x, y - (f.k === "ponzi" ? 26 : 20));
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

  function drawRobot(x, y, t, slideP, blink){
    if (blink && Math.floor(t * 12) % 2) return;
    ctx.save(); ctx.translate(x, y);
    if (slideP){
      ctx.fillStyle = "#cfd8e8"; roundRect(-22, -24, 44, 22, 6); ctx.fill();
      ctx.fillStyle = "#0B1220"; roundRect(2, -20, 16, 9, 3); ctx.fill();
      ctx.fillStyle = "#34D399"; ctx.fillRect(9, -17, 6, 3);
      ctx.fillStyle = "#818CF8"; ctx.fillRect(-20, -4, 40, 4);
      ctx.restore(); return;
    }
    var run2 = Math.sin(t * 18), air = !run.ground;
    // legs
    ctx.strokeStyle = "#8fa0bd"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    if (air){ ctx.moveTo(-6, -12); ctx.lineTo(-10, -4); ctx.moveTo(6, -12); ctx.lineTo(10, -6); }
    else { ctx.moveTo(-5, -12); ctx.lineTo(-5 + run2 * 7, -2); ctx.moveTo(5, -12); ctx.lineTo(5 - run2 * 7, -2); }
    ctx.stroke();
    // body
    ctx.fillStyle = "#cfd8e8"; roundRect(-14, -44, 28, 32, 7); ctx.fill();
    ctx.fillStyle = "#818CF8"; ctx.fillRect(-14, -22, 28, 4);
    // head
    ctx.fillStyle = "#e3e9f4"; roundRect(-12, -58, 24, 16, 5); ctx.fill();
    ctx.fillStyle = "#0B1220"; roundRect(-8, -54, 18, 8, 3); ctx.fill();
    ctx.fillStyle = "#34D399"; ctx.fillRect(1, -52, 6, 4);
    // antenna
    ctx.strokeStyle = "#8fa0bd"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, -66); ctx.stroke();
    ctx.fillStyle = Math.floor(t * 4) % 2 ? "#34D399" : "#818CF8"; ctx.beginPath(); ctx.arc(0, -68, 3, 0, 7); ctx.fill();
    // arm
    ctx.strokeStyle = "#8fa0bd"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(-16 - (air ? 4 : run2 * 4), -26); ctx.stroke();
    ctx.restore();
  }
  function roundRect(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawHUD(){
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // hearts
    ctx.font = "18px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    for (var i = 0; i < run.maxHearts; i++){ ctx.fillStyle = i < run.hearts ? "#FF5A6A" : "rgba(255,255,255,.15)"; ctx.fillText("\u2665", 12 + i * 20, 10); }
    if (run.shield){ ctx.fillStyle = "#9AA3FF"; ctx.font = "12px 'Share Tech Mono', monospace"; ctx.fillText("SHIELD", 14, 32); }
    if (run.mega > 0){ ctx.fillStyle = "#9AA3FF"; ctx.font = "12px 'Share Tech Mono', monospace"; ctx.fillText("MAGNET " + Math.ceil(run.mega) + "s", 14, run.shield ? 46 : 32); }
    var st = [];
    if (run.poison > 0) st.push(["POISONED " + Math.ceil(run.poison) + "s \u00B7 coins go to 0xdEaD", "#3EE8B5"]);
    st.forEach(function(s2, i){ ctx.fillStyle = s2[1]; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(s2[0], W / 2, 42 + i * 14); ctx.textAlign = "left"; });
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
    if (run.mega > 0 || save.upg.magnet){ ctx.strokeStyle = "rgba(154,163,255," + (run.mega > 0 ? .25 : .08) + ")"; ctx.beginPath(); ctx.arc(PX, run.y - 26, run.mega > 0 ? 190 : 30 + save.upg.magnet * 22, 0, 7); ctx.stroke(); }
    if (run.shield){ ctx.strokeStyle = "rgba(154,163,255,.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(PX, run.y - 28, 36, 0, 7); ctx.stroke(); }
    drawRobot(PX, run.y, t, run.slide > 0 && run.ground, run.inv > 0);
    // blaster
    var low = run.slide > 0 && run.ground, gy = run.y - (low ? 14 : 32);
    if (!(run.inv > 0 && Math.floor(t * 12) % 2)){ ctx.fillStyle = "#8fa0bd"; ctx.fillRect(PX + 8, gy - 3, 12, 6); ctx.fillStyle = "#34D399"; ctx.fillRect(PX + 18, gy - 2, 3, 4); }
    if (run.flash > 0){ ctx.fillStyle = "rgba(52,211,153,.9)"; ctx.beginPath(); ctx.arc(PX + 23, gy, 6, 0, 7); ctx.fill(); }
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
    if (run.poison > 0){ ctx.fillStyle = "rgba(62,232,181," + (0.07 + 0.04 * Math.sin(t * 8)) + ")"; ctx.fillRect(0, 0, W, H); }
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
      "<br><span class='small'>Hearts: " + (3 + save.upg.armor) + (save.upg.boots ? " \u00B7 double jump on" : "") + "</span>" +
      (window.innerHeight > window.innerWidth && window.innerWidth < 700 ? "<br><span class='small'>Tip: turn your phone sideways for a bigger view.</span>" : "");
    gearSel = { heart: false, shield: false, mega: false };
    renderPreGear();
    show("scrPre");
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
      eth: Math.round((2 + level * 0.15) * mult),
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
      for (var n = w * 10 + 1; n <= w * 10 + 10; n++) starsW += save.stars[n] || 0;
      html += '<div class="world"><div class="world-h"><b>World ' + (w + 1) + ' \u00B7 ' + WORLDS[w].name + '</b><span>' + starsW + '/30 \u2605</span></div>';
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
    } else {
      for (var w = 1; w < 10; w++){
        var unlocked = worldUnlocked(w), next = save.worlds === w, can = next && save.coins.btc >= WORLD_COST_BTC[w];
        html += '<div class="item"><b>World ' + (w + 1) + ' \u00B7 ' + WORLDS[w].name + '</b><span class="lvl">LEVELS ' + (w * 10 + 1) + '\u2013' + (w * 10 + 10) + '</span>' +
          (unlocked ? '<span class="lvl" style="color:var(--mint)">UNLOCKED</span>' : priceChip("btc", WORLD_COST_BTC[w])) +
          '<button class="btn' + (can ? " primary" : "") + '" data-buy-world="' + w + '" type="button"' + (can ? "" : " disabled") + '>' + (unlocked ? "Unlocked" : next ? "Unlock" : "Locked") + '</button></div>';
      }
    }
    $("shopList").innerHTML = html;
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
