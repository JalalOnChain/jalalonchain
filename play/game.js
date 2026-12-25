/* Blockchain Climber — JalalOnChain
   A browser arcade climbing game. 100 levels in 10 worlds. All coins are pretend.
   ------------------------------------------------------------------ */
(function(){
  "use strict";

  /* ================= CONFIG ================= */
  var TOTAL_LEVELS = 100;
  // worldwide leaderboard (Supabase). Leave url empty and the game keeps a device-only board.
  var ONLINE = { url: "https://ffazrekgiejglrsqpauy.supabase.co", key: "sb_publishable_rmh_SeTunGvbSKW7gfpDeA_2Hi8uFej" };

  var COIN = {
    btc: { sym: "\u20BF", name: "BTC", color: "#F5B93A", job: "Hearts and extra lives (rare)" },
    eth: { sym: "ETH", name: "ETH", color: "#9AA3FF", job: "Permanent powers, outfits and pets" },
    sol: { sym: "SOL", name: "SOL", color: "#3EE8B5", job: "Jetpacks, shields and packs" },
    trx: { sym: "TRX", name: "TRX", color: "#FF5A6A", job: "Hats, accessories and the coin magnet" }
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

  // what each coin buys: BTC = hearts and lives, TRX = small things, SOL = gear and packs, ETH = permanent powers and premium looks
  var UPGRADES = [
    { id: "armor",  name: "Armour plating", coin: "btc", desc: "+1 heart every climb (2 levels max).", costs: [3, 6] },
    { id: "boots",  name: "Rocket boots",   coin: "eth", desc: "Double jump: tap jump again in the air.", costs: [30] },
    { id: "turbo",  name: "Turbo legs",     coin: "eth", desc: "Run faster and jump higher. Each level adds a boost.", costs: [25, 50, 80] },
    { id: "triple", name: "Triple node",    coin: "eth", desc: "Fire 3 nodes at once in a spread.", costs: [45] },
    { id: "lucky",  name: "Lucky miner",    coin: "eth", desc: "Chance to get double coins on every pickup.", costs: [15, 30, 50, 70, 90] },
    { id: "magnet", name: "Coin magnet",    coin: "trx", desc: "Pulls nearby coins in. Each level reaches further.", costs: [40, 80, 140, 220, 320] }
  ];
  var GEAR = [
    { id: "heart",  name: "Spare heart",     coin: "btc", price: 1,  desc: "+1 heart for one climb." },
    { id: "shield", name: "Firewall shield", coin: "sol", price: 15, desc: "Blocks the first hit in a climb." },
    { id: "mega",   name: "Mega magnet",     coin: "sol", price: 12, desc: "Huge coin pull for the first 15 seconds." },
    { id: "jet",    name: "Rescue jetpack",  coin: "sol", price: 15, desc: "Saves you once if you fall off the bottom." }
  ];
  var PACKS = [
    { id: "survival", name: "Survival pack", coin: "sol", price: 50, gives: { jet: 2, shield: 2 }, desc: "2 Rescue jetpacks + 2 Firewall shields." },
    { id: "magnets",  name: "Magnet pack",   coin: "sol", price: 30, gives: { mega: 3 }, desc: "3 Mega magnets." }
  ];
  var GEAR_MAX = 9;
  // outfits are looks only; they don't change how the game plays
  var COSTUMES = [
    { id: "detective", name: "Investigator",       body: "coat",   hat: "fedora",  main: "#3b4a63", dark: "#2c384d", trim: "#34D399", how: "Free" },
    { id: "hoodie",    name: "Hoodie Analyst",     body: "hoodie", hat: "hood",    main: "#4a5568", dark: "#2d3748", trim: "#9AA3FF", coin: "eth", price: 25 },
    { id: "operator",  name: "Node Operator",      body: "vest",   hat: "hardhat", main: "#F97316", dark: "#c2570c", trim: "#F5F5F5", coin: "eth", price: 35 },
    { id: "officer",   name: "Compliance Officer", body: "suit",   hat: "none",    main: "#1f2937", dark: "#111827", trim: "#FF5A6A", coin: "eth", price: 45 },
    { id: "ninja",     name: "Whitehat Ninja",     body: "ninja",  hat: "band",    main: "#151a24", dark: "#0b0f17", trim: "#F5F5F5", coin: "eth", price: 60 },
    { id: "gold",      name: "Final Block Gold",   body: "armor",  hat: "miner",   main: "#E0A82E", dark: "#a8791a", trim: "#FDE68A", need: 50, how: "Clear level 50" }
  ];
  var HATS = [
    { id: "auto", name: "Outfit's own", how: "Free" }, { id: "fedora", name: "Detective fedora", how: "Free" },
    { id: "cap", name: "Cap", coin: "trx", price: 60 }, { id: "beanie", name: "Beanie", coin: "trx", price: 75 },
    { id: "headphones", name: "Headphones", coin: "trx", price: 90 }, { id: "tophat", name: "Top hat", coin: "trx", price: 120 },
    { id: "crown", name: "Chain crown", need: 100, how: "Clear block 100" } ];
  var ACCS = [
    { id: "none", name: "Nothing", how: "Free" }, { id: "magnifier", name: "Detective glass", coin: "trx", price: 50 },
    { id: "sunglasses", name: "Sunglasses", coin: "trx", price: 80 }, { id: "scarf", name: "Scarf", coin: "trx", price: 60 },
    { id: "bowtie", name: "Bow tie", coin: "trx", price: 100 } ];
  var PETS = [
    { id: "none", name: "No pet", how: "Free" }, { id: "cat", name: "Byte the cat", coin: "eth", price: 30 },
    { id: "dog", name: "Hash the dog", coin: "eth", price: 30 }, { id: "owl", name: "Oracle the owl", coin: "eth", price: 25 },
    { id: "drone", name: "Node drone", coin: "eth", price: 50 }, { id: "phoenix", name: "Phoenix", need: 80, how: "Clear block 80" } ];
  var WARD = { hat: HATS, acc: ACCS, pet: PETS };
  function owns(kind, id){ var it = WARD[kind].filter(function(x){ return x.id === id; })[0]; return !it.price && !it.need || save.owned.indexOf(kind + ":" + id) >= 0; }
  function costume(){ var id = (typeof save !== "undefined" && save && save.costume) || "detective"; return COSTUMES.filter(function(c){ return c.id === id; })[0] || COSTUMES[0]; }
  // scam blocks that sit on platforms. All of them can be shot; touching one costs a heart.
  var SCAMS = [
    // World 1: the basics
    { id: "SPAM",               from: 1,  hp: 1, c: "#F5B93A", tip: "Junk messages and dust sent to your wallet. One node clears it." },
    { id: "FREE GIFT",          from: 2,  hp: 1, c: "#3EE8B5", tip: "A \u201Cfree gift\u201D that needs your wallet to claim. Nothing on-chain is free. One node clears it." },
    { id: "PONZI",              from: 4,  hp: 2, c: "#C084FC", tip: "Old investors are paid with new investors' money until it collapses. 2 hits." },
    { id: "EXPLOIT",            from: 7,  hp: 2, c: "#FF5A6A", tip: "Attack code hunting for a bug in a smart contract. 2 hits." },
    // World 2: token launches
    { id: "HONEYPOT",           from: 11, hp: 2, c: "#FBBF24", tip: "A token you can buy but never sell. 2 hits." },
    { id: "FAKE PRESALE",       from: 13, hp: 2, c: "#FDE047", tip: "\u201CGet in early, 100x guaranteed.\u201D The team disappears with the money. 2 hits." },
    // World 3: bridges and hype
    { id: "FAKE BRIDGE",        from: 21, hp: 2, c: "#67E8F9", tip: "A copycat bridge site. Your coins go in and never come out the other side. 2 hits." },
    { id: "PUMP & DUMP",        from: 23, hp: 2, c: "#22C55E", tip: "Insiders pump the price, then dump it on late buyers. 2 hits." },
    // World 4: your wallet and device
    { id: "FAKE WALLET",        from: 31, hp: 2, c: "#60A5FA", tip: "A copycat wallet app that steals your seed phrase. 2 hits." },
    { id: "CLIPBOARD HIJACK",   from: 33, hp: 2, c: "#F87171", tip: "Malware swaps the address you copied for the attacker's. Always check before you send. 2 hits." },
    // World 5: DeFi
    { id: "FAKE YIELD FARM",    from: 41, hp: 3, c: "#84CC16", tip: "Promises impossible APY, then the contract locks your deposit for good. 3 hits." },
    { id: "MALICIOUS APPROVAL", from: 43, hp: 3, c: "#EF4444", tip: "A signature request that gives a drainer unlimited access to your tokens. 3 hits." },
    // World 6: exchanges and giveaways
    { id: "FAKE EXCHANGE",      from: 51, hp: 3, c: "#FB923C", tip: "Shows huge profits, but withdrawals never arrive. 3 hits." },
    { id: "GIVEAWAY SCAM",      from: 53, hp: 3, c: "#F0ABFC", tip: "\u201CSend 1, get 2 back.\u201D You never get anything back. 3 hits." },
    // World 7: staking and accounts
    { id: "FAKE STAKING",       from: 61, hp: 3, c: "#2DD4BF", tip: "\u201C2% a day, guaranteed.\u201D Your stake is locked and then gone. 3 hits." },
    { id: "SIM SWAP",           from: 63, hp: 3, c: "#94A3B8", tip: "An attacker moves your phone number to their SIM and takes over your accounts. 3 hits." },
    // World 8: long cons
    { id: "PIG BUTCHERING",     from: 71, hp: 3, c: "#F472B6", tip: "An online \u201Cfriend\u201D slowly talks you into a fake investment. 3 hits." },
    { id: "RECOVERY SCAM",      from: 73, hp: 3, c: "#38BDF8", tip: "\u201CWe can get your lost crypto back\u201D \u2014 for a fee. It's a second scam. 3 hits." },
    // World 9: phishing signatures and mints
    { id: "FAKE NFT MINT",      from: 81, hp: 3, c: "#C4B5FD", tip: "A fake mint page. Connecting your wallet lets it drain everything. 3 hits." },
    { id: "PERMIT PHISHING",    from: 83, hp: 3, c: "#FDA4AF", tip: "A gas-free \u201Cpermit\u201D signature that hands your tokens to a phisher. 3 hits." },
    // World 10: people are the weak spot
    { id: "IMPERSONATION",      from: 91, hp: 3, c: "#A78BFA", tip: "Social engineering: someone poses as a founder, exchange staff or a friend to make you send crypto. 3 hits." },
    { id: "FAKE JOB",           from: 93, hp: 3, c: "#FACC15", tip: "\u201CEasy online tasks, paid daily.\u201D You pay a deposit to unlock earnings that never come. 3 hits." }
  ];
  function scamOf(id){ return SCAMS.filter(function(x){ return x.id === id; })[0] || SCAMS[0]; }
  // what the moving threats and hacker types are, for the NEW THREAT card and the roadmap
  var THREAT_TIP = {
    hacker: "Robots in thief outfits fire EXPLOIT TXs from a device in their hand. Dodge or shoot the TXs: 3 hits from one hacker drains 1 \u20BF from your wallet. Shoot the hacker to stop it.",
    spam: "Spam envelopes fly across the tower. One node each.",
    airdrop: "Real airdrops are calm with a \u2713: grab them. Fake ones shout, have typos or ask you to connect your wallet: shoot them.",
    scam: "Scam coins roll along the platforms. Shoot them, don't catch them.",
    poison: "A phishing trick: two look-alike addresses. The game pauses for 1 second: land on the platform whose MIDDLE matches YOUR WALLET.",
    ponzi: "Ponzi pyramids bounce around the tower and take several hits.",
    drainer: "Drainers crawl towards you to empty your wallet. Shoot them fast.",
    sandwich: "A bot hovers over YOUR SWAP platform. Shoot it before you land, or it buys before you and sells after you."
  };
  // moving threats. Every one that touches you costs a heart AND does its own damage.
  var THREAT = {
    hacker:  { name: "HACKER",  from: 1, color: "#FF5A6A", hit: "HACKED",    reward: { trx: 1, sol: 1 } },
    spam:    { name: "SPAM",    from: 3, color: "#F5B93A", hit: "SPAMMED",   reward: { trx: 1 } },
    scam:    { name: "SCAM",    from: 8, color: "#3EE8B5", hit: "FAKE AIRDROP", reward: { sol: 1 } },
    poison:  { name: "POISON",  from: 9, color: "#4FD1FF", hit: "POISONED",  reward: { sol: 3 } },
    ponzi:   { name: "PONZI",   from: 12, color: "#C084FC", hit: "COLLAPSED", reward: { eth: 1, trx: 1 } },
    airdrop: { name: "AIRDROP", from: 5, color: "#FDE68A", hit: "FAKE AIRDROP", reward: { sol: 1 } },
    sandwich:{ name: "SANDWICH BOT", from: 18, color: "#FB923C", hit: "SANDWICHED", reward: { eth: 1 } },
    drainer: { name: "DRAINER", from: 16, color: "#FF4F7B", hit: "DRAINED",   reward: { eth: 1, sol: 1 } }
  };
  var DROP_REAL = ["\u2713 SOL AIRDROP", "\u2713 ETH AIRDROP", "\u2713 TRX AIRDROP", "\u2713 VERIFIED DROP"];
  var DROP_FAKE = ["FREE 1000 ETH!!", "CLAIM NOW \u23F0", "S0L AIRDR0P", "ETHH GIVEAWAY", "100x BONUS!!!", "CONNECT WALLET"];
  // hackers are clever: they talk, and they jump when you jump
  var HACK_LINES = ["gm ser \uD83D\uDE0F", "sign here pls \u2192", "nice seed phrase", "I read your docs", "0-day loading\u2026", "trust me bro", "your keys, my coins", "approve() me \uD83D\uDE09", "wen rug?", "DYOR... I did"];
  var HACKERS = {
    kiddie:  { tag: "SCRIPT KIDDIE", from: 1,  hp: 2, tip: "Hoodie and red backwards cap. His EXPLOIT TXs steal TRX (1, 2, 3), then 1 \u20BF. 2 hits to stop him.", body: "#20242e", lines: ["gm ser \uD83D\uDE0F", "trust me bro", "I copy-pasted this", "wen rug?"] },
    phisher: { tag: "PHISHER",       from: 6,  hp: 2, tip: "Burglar mask, beanie and a fishing rod with a key. His EXPLOIT TXs steal SOL (1, 2, 3), then 1 \u20BF. 2 hits to stop him.", body: "#0B0D12", lines: ["verify your wallet \uD83C\uDFA3", "click this link", "your account is locked", "free mint here"] },
    support: { tag: "FAKE SUPPORT",  from: 15, hp: 3, tip: "Suit, headset and a fake SUPPORT badge. His EXPLOIT TXs steal ETH (1, 1, 2), then 1 \u20BF. 3 hits to stop him.", body: "#1e2a4a", lines: ["hi, I'm from support", "share your screen pls", "just need your seed", "ticket #4421 \u2705"] },
    rugger:  { tag: "RUG PULLER",    from: 25, hp: 3, tip: "Cowboy hat and a rug. His EXPLOIT TXs steal TRX, SOL and ETH (1, 2, 3 of each), then 1 \u20BF. 3 hits to stop him.", body: "#3a2016", lines: ["LP locked (not)", "devs doxxed (not)", "100x soon \uD83D\uDE80", "it's a long game"] }
  };
  var EXPLOIT_TX = {
    kiddie:  { coins: ["trx"],               amt: [1, 2, 3], color: "#FF8A3D" },
    phisher: { coins: ["sol"],               amt: [1, 2, 3], color: "#3EE8B5" },
    support: { coins: ["eth"],               amt: [1, 1, 2], color: "#9AA3FF" },
    rugger:  { coins: ["trx", "sol", "eth"], amt: [1, 2, 3], color: "#FF5A6A" }
  };
  var THREAT_ORDER = ["hacker", "spam", "airdrop", "scam", "poison", "ponzi", "drainer", "sandwich"];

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
    return { v: 2, coins: { btc: 0, eth: 0, sol: 0, trx: 0 }, maxLevel: 1, worlds: 1, stars: {},
             upg: { armor: 0, boots: 0, magnet: 0, lucky: 0, turbo: 0, triple: 0 }, gear: { heart: 0, shield: 0, mega: 0, jet: 0 },
             fails: {}, sound: true, costume: "detective", owned: ["detective"], hat: "auto", acc: "none", pet: "none", name: "", board: [], best: {} };
  }
  var rawSave = Store.load();
  var save = Object.assign(freshSave(), rawSave || {});
  // new gameplay = fresh start: any save from an older version resets everything except the player's name and leaderboard
  var freshStart = false;
  if (rawSave && rawSave.v !== 2){ var keep = { name: save.name || "", board: save.board || [], best: save.best || {}, sound: save.sound !== false }; save = Object.assign(freshSave(), keep); freshStart = true; Store.save(save); }
  if (!save.owned) save.owned = ["detective"]; if (!save.costume) save.costume = "detective";
  ["hat", "acc", "pet"].forEach(function(k){ if (!save[k]) save[k] = k === "hat" ? "auto" : "none"; }); if (!save.board) save.board = []; if (!save.best) save.best = {};
  ["coins", "upg", "gear"].forEach(function(k){ save[k] = Object.assign(freshSave()[k], save[k] || {}); });
  function persist(){ Store.save(save); renderWallet(); }

  /* ================= DOM HELPERS ================= */
  var $ = function(id){ return document.getElementById(id); };
  function chip(k, n){ return '<span class="chip ' + k + '"><i>' + COIN[k].sym + '</i>' + (n == null ? COIN[k].name : n) + '</span>'; }
  function priceChip(k, n){ return '<span class="chip ' + k + '"><i>' + COIN[k].sym + '</i>' + n + (COIN[k].sym.length > 1 ? '' : ' ' + COIN[k].name) + '</span>'; }
  function shortNum(n){ n = Math.floor(n); return n < 1000 ? String(n) : n < 10000 ? (Math.floor(n / 100) / 10) + "k" : n < 1e6 ? Math.floor(n / 1000) + "k" : (Math.floor(n / 1e5) / 10) + "M"; }
  function renderWallet(){ $("wallet").innerHTML = '<span class="wlab">WALLET</span>' + COIN_KEYS.map(function(k){ return chip(k, shortNum(save.coins[k])).replace('<span class="chip', '<span title="' + Math.floor(save.coins[k]).toLocaleString() + " " + COIN[k].name + '" class="chip'); }).join(""); }
  var toastT = 0;
  function toast(msg){ var t = $("toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(function(){ t.style.display = "none"; }, 1800); }
  var screens = ["scrTitle", "scrBoard", "scrHelp", "scrMap", "scrShop", "scrPre", "scrPause", "scrWin", "scrLose", "scrBug"];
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

  /* ================= LEVEL GENERATION (the tower) ================= */
  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function worldOf(level){ return Math.floor((level - 1) / 10); }
  var HEX = "0123456789abcdef";
  function hx(R, n){ var o = ""; for (var i = 0; i < n; i++) o += HEX[Math.floor(R() * 16)]; return o; }
  function makeAddr(R){ return { a: hx(R, 4), m: hx(R, 4), z: hx(R, 4) }; }
  function fakeAddr(a, R){ var m; do { m = hx(R, 4); } while (m === a.m); return { a: a.a, m: m, z: a.z }; } // same start and end, different middle
  function addrStr(o){ return "0x" + o.a + "\u00B7" + o.m + "\u2026" + o.z; }
  function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }

  var FG = 80;          // height of one floor
  var VW = 360;         // width of the tower shaft
  function floorsFor(level){ var f = 18 + Math.round(level * 0.8); return level % 10 === 0 ? Math.round(f * 1.25) : f; }

  function buildLevel(level){
    var R = rng(level * 9973 + 17), w = worldOf(level), boss = level % 10 === 0, F = floorsFor(level);
    var plats = [], coins = [], obs = [], beams = [], mixers = [], threats = [];
    var btcW = 0.03 + w * 0.002;
    function coinType(){ var r = R(); if (r < btcW) return "btc"; if (r < btcW + 0.15) return "eth"; if (r < btcW + 0.45) return "sol"; return "trx"; }

    // 1) the threat plan: which floor each threat lives on
    var R2 = rng(level * 7919 + 3), used = {};
    var tTypes = THREAT_ORDER.filter(function(k){ return level >= THREAT[k].from; });
    var N = Math.min(30, Math.round(2.6 + level * 0.27)) + (boss ? 3 : 0) + (level <= 10 ? 2 : 0);
    for (var ti = 0; ti < N; ti++){
      var newest = tTypes.reduce(function(a2, k){ return THREAT[k].from > THREAT[a2].from ? k : a2; }, tTypes[0]);
      var debut = level === THREAT[newest].from;
      if (level - THREAT[newest].from > 4) newest = tTypes[Math.floor(R2() * tTypes.length)]; // a new threat gets a few levels in the spotlight
      var rr = R2(), tk = (debut && ti < 2) ? newest : rr < 0.4 ? "hacker" : rr < 0.6 ? newest : tTypes[Math.floor(R2() * tTypes.length)];
      var fl = 3 + Math.floor((F - 6) * (ti + 0.2 + R2() * 0.6) / N);
      var guard = 0;
      while ((used[fl] || fl % 10 === 0 || fl % 10 === 9 && tk === "poison") && guard++ < 20) fl++;
      if (fl >= F - 1) continue;
      used[fl] = tk;
      threats.push({ k: tk, floor: fl, n: tk === "spam" ? Math.min(4, 2 + Math.floor(level / 25)) : 1 });
    }
    threats.sort(function(a, b){ return a.floor - b.floor; });
    var gateFloors = {}; threats.forEach(function(t){ if (t.k === "poison") gateFloors[t.floor] = true; });

    // 2) the platforms
    var minW = Math.max(56, 140 - level * 1.0 - (w === 1 ? 18 : 0)), maxW = Math.max(minW + 22, 160 - level * 0.85 - (w === 1 ? 18 : 0));
    var prevC = VW / 2, spareSpots = [];
    var scamsOpen = SCAMS.filter(function(x){ return level >= x.from; });
    var newScam = scamsOpen[scamsOpen.length - 1];
    function makeScam(c, pw, y, force){
      var it = force || (level - newScam.from <= 4 && R() < 0.5 ? newScam : scamsOpen[Math.floor(R() * scamsOpen.length)]);
      return { t: "block", x: c - 22 + (R() - 0.5) * Math.max(0, pw - 60), y: y, w: 44, h: 26 + Math.floor(R() * 10), lab: it.id, hp: it.hp, maxHp: it.hp };
    }
    plats.push({ x0: 0, x1: VW, y: 0, floor: 0, full: true });
    for (var f = 1; f <= F; f++){
      var y = -f * FG;
      if (f === F){ plats.push({ x0: 0, x1: VW, y: y, floor: f, full: true, top: true }); break; }
      if (f % 10 === 0){ plats.push({ x0: 0, x1: VW, y: y, floor: f, full: true }); prevC = VW / 2; continue; }
      if (gateFloors[f]){ plats.push({ x0: 12, x1: 152, y: y, floor: f, gate: "L" }); plats.push({ x0: VW - 152, x1: VW - 12, y: y, floor: f, gate: "R" }); prevC = VW / 2; continue; }
      var pw = minW + R() * (maxW - minW);
      var c = clamp(prevC + (R() * 2 - 1) * Math.min(190, 110 + level), pw / 2 + 8, VW - pw / 2 - 8);
      var p = { x0: c - pw / 2, x1: c + pw / 2, y: y, floor: f };
      var q = R();
      if (w === 2){ if (q < 0.35) p.move = { amp: 36 + R() * 46, ph: R() * 6.28, sp: 0.8 + R() * 0.6 }; else if (q < 0.6) p.kind = "tx"; }
      // sliding platforms everywhere from block 2: 1 in 5 at first, about 2 in 5 by the end
      if (!p.move && !p.kind && level >= 2 && w !== 2 && R() < Math.min(0.42, 0.2 + level * 0.0022)) p.move = { amp: 26 + R() * 40, ph: R() * 6.28, sp: 0.8 + R() * 0.5 + level * 0.006 };
      if (w === 4 && q < 0.2) p.apy = true;
      if (w === 6 && q < 0.65) p.ice = true;
      if (w === 7 && q < 0.35) p.kind = "rug";
      if (w === 8 && q < 0.4) p.glitch = R() * 6.28;
      if (w === 9){ if (q < 0.12) p.move = { amp: 30 + R() * 40, ph: R() * 6.28, sp: 1 }; else if (q < 0.22) p.kind = "tx"; else if (q < 0.3) p.ice = true; else if (q < 0.38) p.glitch = R() * 6.28; else if (q < 0.43) p.apy = true; else if (q < 0.48) p.kind = "rug"; }
      if (!p.kind && !p.apy && level >= 2 && R() < 0.06) p.bonus = true; // a gently glowing surprise tile
      plats.push(p); prevC = c;
      if (R() < 0.6){ var n = 2 + (R() < 0.4 ? 1 : 0); for (var i = 0; i < n; i++) coins.push({ x: p.x0 + (i + 1) * (pw / (n + 1)), y: y - 24, k: coinType() }); }
      if (R() < 0.14){ var cx0 = 40 + R() * (VW - 80); for (var j = 0; j < 3; j++) coins.push({ x: cx0, y: y - FG / 2 - 8 - j * 16, k: coinType() }); }
      if (pw >= 64 && !p.move && !p.kind && !p.apy && !used[f] && f > 1 && f < F - 1){
        if (R() < Math.min(0.26, 0.12 + level * 0.006 + w * 0.008)) obs.push(makeScam(c, pw, y));
        else spareSpots.push([c, pw, y]);
      }
      if (level >= 9 && f % 10 < 8 && R() < 0.05 + w * 0.006)
        beams.push({ y: y - FG / 2 + 4, side: R() < 0.5 ? 0 : 1, len: VW * (0.5 + R() * 0.3), ph: R() * 6.28, per: 2.6 - Math.min(0.8, level * 0.008) });
    }
    if (level === newScam.from){
      var have = obs.filter(function(o){ return o.lab === newScam.id; }).length;
      for (var si = 0; have < 2 && si < spareSpots.length; si += Math.max(1, Math.floor(spareSpots.length / 3))){ var sp = spareSpots[si]; obs.push(makeScam(sp[0], sp[1], sp[2], newScam)); have++; }
    }
    if (w === 3 || (boss && w > 3)){
      var nm = w === 3 ? 3 : 1;
      for (var mi = 0; mi < nm; mi++){
        var mf = Math.round(F * (mi + 1) / (nm + 1)); if (mf % 10 === 0) mf++;
        var R3 = rng(level * 31 + mi), mn = 8 + Math.floor(R3() * 3);
        mixers.push({ x: VW / 2, y: -mf * FG - FG / 2, n: mn, traced: Math.floor(R3() * mn), spin: 1.5 + level * 0.01, taken: [] });
      }
    }
    var addr = makeAddr(R2);
    return { level: level, world: w, boss: boss, floors: F, length: F * FG, plats: plats, coins: coins, totalCoins: coins.length, obs: obs, beams: beams, mixers: mixers, threats: threats, addr: addr };
  }

  /* ================= CANVAS ================= */
  var cv = $("cv"), ctx = cv.getContext("2d");
  var H = 360, GY = 300, W = 640, scale = 1, PX = 120, offY = 0, offX = 0, VH = 640, SW = 640, SH = 640;
  function resize(){
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    scale = Math.min(cv.height / 600, cv.width / VW);
    SW = cv.width / scale; SH = cv.height / scale; VH = SH; W = SW;
    offX = (cv.width - VW * scale) / 2;
    if (state === "menu") drawIdle(0);
  }
  window.addEventListener("resize", resize);

  /* ================= GAME STATE ================= */
  var state = "menu", lv = null, run = null, lastT = 0, idleT = 0;
  var GRAV = 1900, keyL = false, keyR = false, padL = false, padR = false;

  // Comeback help: after 2 failed climbs in a row on a block you get +1 heart and a slower tower, after 4 it's +2. Clearing the block resets it.
  function comeback(level){ var f = (save.fails && save.fails[level]) || 0; return f >= 4 ? 2 : f >= 2 ? 1 : 0; }
  function newRun(level, gearUse){
    lv = buildLevel(level);
    var help = comeback(level), own = 3 + save.upg.armor + (gearUse.heart ? 1 : 0), hearts = Math.min(6, own + help);
    run = { x: VW / 2, y: 0, vx: 0, vy: 0, ground: true, jumps: 0, face: 1, onPlat: lv.plats[0],
            hearts: hearts, maxHearts: hearts, hits: 0, inv: 0, shield: !!gearUse.shield, mega: gearUse.mega ? 15 : 0, jet: !!gearUse.jet,
            got: { btc: 0, eth: 0, sol: 0, trx: 0 }, taken: 0, t: 0, fx: [], over: false, revived: false,
            foes: [], shots: [], etx: [], txInv: 0, cool: 0, flash: 0, poison: 0, spam: 0, ti: 0, wi: 0, banner: null, popups: [],
            total: 0, kills: 0, score: 0, combo: 0, shake: 0, btcLives: 0, ts: 1,
            wall: 0, wallT: 0, lastKick: 0, jbuf: 0, coyote: 0, roll: 0, rollDir: 1, help: help, extra: hearts - own, helpT: help ? 3 : 0,
            camY: -VH + 70, scroll: 0, elapsed: 0, bestFloor: 0, hurry: 0, lastHurry: 0 };
    lv.coins.forEach(function(c){ c.taken = false; c.px = c.x; c.py = c.y; });
    lv.plats.forEach(function(p){ p.gone = false; p.goneT = 0; p.backT = 0; p.tm = 0; p.dx = 0; p.pdx = 0; p.bonusTaken = false; p.alertT = 0; });
    lv.mixers.forEach(function(m){ m.taken = []; });
  }

  function solid(p){ return !p.gone && (p.glitch == null || Math.sin(run.t * 2.6 + p.glitch) > -0.35); }
  function glitchOn(o){ return !o.glitch || Math.sin(run.t * 3.2 + o.ph) > -0.3; }
  function playerBox(){ return { x0: run.x - 10, x1: run.x + 10, y0: run.y - 52, y1: run.y - 1 }; }
  function jumpPower(){ return 600 * (1 + 0.05 * (save.upg.turbo || 0)); }
  // Which wall you can kick off right now: -1 left, 1 right, 0 none. The same wall works once per landing,
  // and the shaft is too wide to zig-zag up on kicks alone, so it rescues you without replacing the climb.
  function wallSide(){ return run.wallT > 0 && run.wall !== run.lastKick ? run.wall : 0; }
  function wallKick(){
    var side = run.wall;
    run.vy = -820 * (1 + 0.03 * (save.upg.turbo || 0)); run.vx = -side * 170; run.face = -side;
    run.lastKick = side; run.wallT = 0; run.jbuf = 0; run.roll = 0.5; run.rollDir = -side; run.ground = false;
    if (run.jumpFloor == null) run.jumpFloor = run.bestFloor;
    burst(side < 0 ? 4 : VW - 4, run.y - 20, "#34D399", 8); beep(520, .08, "triangle", .05); beep(780, .1, "triangle", .04);
    if (!save.wallTip || save.wallTip < 3){ save.wallTip = (save.wallTip || 0) + 1; persist(); }
  }
  function jump(){
    if (state !== "run" || run.fallAnim || run.winAnim) return;
    var maxJ = save.upg.boots ? 2 : 1;
    // a tile that just dropped away (or an edge you just ran off) still gives a full jump for a moment
    if (run.ground || (run.coyote > 0 && run.jumps === 0)){
      var jv = jumpPower() + Math.abs(run.vx) * 0.9, sunk = run.ground ? 0 : clamp(run.y - run.coyoteY, 0, 50);
      run.vy = -Math.sqrt(jv * jv + 2 * GRAV * sunk); run.ground = false; run.coyote = 0; run.jumps = 1; run.jumpFloor = run.bestFloor; sfx.jump();
    }
    else if (wallSide()) wallKick();
    else if (run.jumps < maxJ){ run.vy = -jumpPower() * 0.92; run.jumps++; sfx.jump(); }
    else run.jbuf = 0.14; // pressed a touch early: kick as soon as the wall is reached
  }
  function slide(){ // on a platform: drop down through it; in the air: drop faster
    if (state !== "run" || run.fallAnim || run.winAnim) return;
    if (run.ground && run.onPlat && run.onPlat.floor > 0){ run.dropPlat = run.onPlat; run.dropT = 0.3; run.ground = false; run.coyote = 0; run.vy = 140; run.y += 2; return; }
    if (!run.ground) run.vy = Math.max(run.vy, 720);
  }
  function move(d){ keyL = d < 0; keyR = d > 0; }

  function nearestFoe(maxD){
    var best = null, bd = maxD * maxD;
    run.foes.forEach(function(f){ if (!f.alive || f.gate || f.botDead) return; var dx = f.x - run.x, dy = f.y - (run.y - 30), d = dx * dx + dy * dy; if (d < bd){ bd = d; best = f; } });
    return best;
  }
  function shoot(){
    if (state !== "run" || run.cool > 0) return;
    run.cool = 0.26; run.flash = 0.08;
    var tgt = nearestFoe(340), ox = run.x + run.face * 14, oy = run.y - 32, a;
    if (tgt){ a = Math.atan2(tgt.y - oy, tgt.x - ox); run.face = tgt.x >= run.x ? 1 : -1; }
    else {
      var jb = null, jd = 260 * 260;
      lv.obs.forEach(function(o){ if (o.dead) return; var dx = o.x + o.w / 2 - run.x, dy = o.y - o.h / 2 - (run.y - 30), d = dx * dx + dy * dy; if (d < jd && Math.abs(dy) < 130){ jd = d; jb = o; } });
      if (jb){ a = Math.atan2(jb.y - jb.h / 2 - oy, jb.x + jb.w / 2 - ox); run.face = jb.x + jb.w / 2 >= run.x ? 1 : -1; }
      else a = run.face > 0 ? 0 : Math.PI;
    }
    var spread = save.upg.triple ? [-0.22, 0, 0.22] : [0];
    spread.forEach(function(s2){ run.shots.push({ x: ox, y: oy, vx: Math.cos(a + s2) * 560, vy: Math.sin(a + s2) * 560, life: 1.0, tgt: s2 === 0 ? tgt : null }); });
    beep(1500, .05, "square", .03);
  }
  function takeCoins(k, n){ // from this run first, then from the wallet
    var fromRun = Math.min(run.got[k], n); run.got[k] -= fromRun;
    var rest = n - fromRun; if (rest > 0){ save.coins[k] = Math.max(0, save.coins[k] - rest); persist(); }
  }
  function loseHeart(){ run.hearts--; run.hits++; run.inv = 1.0; sfx.hit(); run.combo = 0; run.shake = 0.3; if (run.hearts <= 0) lose(); }
  function shieldBlocks(msg){
    if (!run.shield) return false;
    run.shield = false; run.inv = 1.0; run.fx.push({ t: "txt", x: run.x, y: run.y - 70, s: msg || "SHIELD", c: "#9AA3FF", life: 1.2 }); beep(300, .15, "triangle", .05); return true;
  }
  function hurt(){
    if (run.inv > 0) return;
    if (shieldBlocks()) return;
    run.fx.push({ t: "txt", x: run.x, y: run.y - 70, s: "-1 \u2665", life: 1 }); (run.hitLog = run.hitLog || []).push("obst");
    loseHeart();
  }
  function foeHit(f){
    var T = THREAT[f.k], y = run.y - 80;
    if (run.inv > 0) return;
    if (shieldBlocks("SHIELD BLOCKED " + T.name)) return;
    (run.hitLog = run.hitLog || []).push(f.k);
    var msg = T.hit + "  -1 \u2665";
    if (f.k === "hacker"){ COIN_KEYS.forEach(function(k){ var n = Math.ceil(run.got[k] * 0.2); if (n){ run.got[k] -= n; msg += " -" + n + " " + COIN[k].name; } }); }
    else if (f.k === "spam"){ run.spam = 3; takeCoins("trx", 1); msg += " -1 TRX"; run.popups = []; for (var i = 0; i < 4; i++) run.popups.push({ x: Math.random(), y: Math.random(), s: ["FREE AIRDROP!!", "CLAIM 1000 ETH", "YOU WON!!!", "CONNECT WALLET"][i] }); }
    else if (f.k === "scam"){ takeCoins("sol", 2); msg += " -2 SOL"; }
    else if (f.k === "ponzi"){ COIN_KEYS.forEach(function(k){ var n = Math.ceil(run.got[k] * 0.3); if (n){ run.got[k] -= n; msg += " -" + n + " " + COIN[k].name; } }); }
    else if (f.k === "drainer"){ takeCoins("eth", 1); takeCoins("sol", 1); takeCoins("trx", 1); msg += " -1 ETH -1 SOL -1 TRX"; }
    run.fx.push({ t: "txt", x: clamp(run.x, 90, VW - 90), y: y, s: msg, c: T.color, life: 1.6 });
    loseHeart();
  }
  function exploitHit(e){
    var X = EXPLOIT_TX[e.kind], src = e.src, n = src.txHits = (src.txHits || 0) + 1, amt = X.amt[Math.min(2, n - 1)], parts = [];
    X.coins.forEach(function(k){ takeCoins(k, amt); parts.push("-" + amt + " " + COIN[k].name); });
    run.txInv = 0.5; run.shake = Math.max(run.shake, 0.15); sfx.hit(); (run.hitLog = run.hitLog || []).push("etx");
    run.fx.push({ t: "txt", x: clamp(run.x, 100, VW - 100), y: run.y - 80, s: "EXPLOIT TX " + parts.join(" ") + "  (" + Math.min(n, 3) + "/3)", c: X.color, life: 1.5 });
    if (n >= 3){
      src.txHits = 0;
      if (save.coins.btc >= 2){ // hackers never get your last one
        save.coins.btc -= 1; persist(); renderWallet();
        var wb = $("wallet"); wb.classList.remove("drain"); void wb.offsetWidth; wb.classList.add("drain");
        run.fx.push({ t: "big", x: clamp(run.x, 100, VW - 100), y: run.y - 120, s: "WALLET DRAINED -1 \u20BF", c: "#F5B93A", life: 1.3, big: true });
        run.flashW = 0.15; run.hitstop = 0.1;
      } else run.fx.push({ t: "txt", x: clamp(run.x, 110, VW - 110), y: run.y - 112, s: save.coins.btc >= 1 ? "Your last \u20BF is safe in cold storage" : "3 EXPLOIT TXs, but your \u20BF wallet is empty", c: "#F5B93A", life: 1.5 });
    }
    persist();
  }
  function burst(x, y, c, n){ for (var i = 0; i < n; i++){ var a = Math.random() * 6.28, v = 80 + Math.random() * 200; run.fx.push({ t: "p", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, c: c, life: 0.5 + Math.random() * 0.3 }); } }
  function catchDrop(f){
    if (f.real){
      run.got.sol += 3; run.got.eth += 1; sfx.coin("sol"); run.score += 100;
      run.fx.push({ t: "txt", x: clamp(run.x, 100, VW - 100), y: run.y - 90, s: "REAL AIRDROP \u2713 +3 SOL +1 ETH", c: "#34D399", life: 1.4 });
    } else {
      if (run.inv > 0) return;
      if (shieldBlocks("SHIELD BLOCKED FAKE AIRDROP")) return;
      takeCoins("sol", 2); takeCoins("trx", 2);
      run.fx.push({ t: "txt", x: clamp(run.x, 120, VW - 120), y: run.y - 90, s: "FAKE AIRDROP! -1 \u2665 -2 SOL -2 TRX", c: "#FF5A6A", life: 1.8 });
      (run.hitLog = run.hitLog || []).push("airdrop");
      loseHeart();
    }
  }
  function foeKilled(f){
    if (f.k === "airdrop" && f.real){
      run.fx.push({ t: "txt", x: f.x, y: f.y - 22, s: "OOPS, THAT ONE WAS REAL", c: "#FDE68A", life: 1.1 });
      run.fx.push({ t: "boom", x: f.x, y: f.y, c: "#FDE68A", life: 0.35 }); return;
    }
    run.kills++;
    run.combo = (run.t - (run.lastKill || -9) < 2.5) ? Math.min(5, run.combo + 1) : 1; run.lastKill = run.t;
    var pts = (f.k === "hacker" ? 150 : 100) * run.combo; run.score += pts;
    if (run.combo > 1) run.fx.push({ t: "txt", x: f.x, y: f.y - 40, s: "x" + run.combo + " COMBO +" + pts, c: "#F5B93A", life: 1 });
    var big = f.k === "ponzi" || f.k === "drainer" || f.k === "sandwich" || (f.k === "hacker" && f.maxHp >= 3);
    burst(f.x, f.y, THREAT[f.k].color, big ? 34 : 14);
    if (f.k === "hacker" || big){
      var lbl = f.k === "ponzi" ? "PONZI COLLAPSED!" : f.k === "drainer" ? "DRAINER REVOKED!" : f.k === "sandwich" ? "BOT TOASTED! \uD83E\uDD6A" : HACKERS[f.kind].tag + " BUSTED!";
      run.fx.push({ t: "big", x: clamp(f.x, 100, VW - 100), y: f.y - 46, s: lbl, c: THREAT[f.k].color, life: 1.3, big: big });
      run.fx.push({ t: "ring", x: f.x, y: f.y, c: THREAT[f.k].color, life: 0.5 });
      if (big){ run.fx.push({ t: "ring", x: f.x, y: f.y, c: "#ffffff", life: 0.7 }); run.hitstop = 0.12; run.shake = Math.max(run.shake, 0.22); run.flashW = 0.12; beep(140, .25, "sawtooth", .06); }
    }
    var T = THREAT[f.k], parts = [];
    Object.keys(T.reward).forEach(function(k){ run.got[k] += T.reward[k]; parts.push("+" + T.reward[k] + " " + COIN[k].name); });
    run.fx.push({ t: "txt", x: f.x, y: f.y - 22, s: "BLOCKED " + (f.k === "airdrop" ? "FAKE AIRDROP" : f.k === "hacker" ? HACKERS[f.kind].tag : T.name), c: T.color, life: 0.9 });
    run.fx.push({ t: "txt", x: f.x, y: f.y - 8, s: parts.join(" "), c: "#E7ECF5", life: 0.9 });
    run.fx.push({ t: "boom", x: f.x, y: f.y, c: T.color, life: 0.35 });
    beep(220, .12, "sawtooth", .05);
  }
  function scamCleared(o){
    o.dead = true; run.scamKills = (run.scamKills || 0) + 1;
    var S = scamOf(o.lab), cx = o.x + o.w / 2, cy = o.y - o.h / 2;
    var gift = o.maxHp >= 3 ? { sol: 1, trx: 1 } : o.maxHp === 2 ? { sol: 1 } : { trx: 1 }, parts = [];
    Object.keys(gift).forEach(function(k){ run.got[k] += gift[k]; parts.push("+" + gift[k] + " " + COIN[k].name); });
    run.score += 60 * o.maxHp;
    burst(cx, cy, S.c, o.maxHp >= 3 ? 26 : 14);
    for (var dbi = 0; dbi < 7 + o.maxHp * 2; dbi++){ var da = -Math.PI * (0.15 + Math.random() * 0.7), dv = 120 + Math.random() * 160;
      run.fx.push({ t: "p", x: o.x + Math.random() * o.w, y: o.y - Math.random() * o.h, vx: Math.cos(da) * dv * (Math.random() < 0.5 ? -1 : 1), vy: Math.sin(da) * dv, c: dbi % 3 ? S.c : "#0B1220", sz: 5 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, life: 0.7 + Math.random() * 0.3 }); }
    var headline = lv.level - S.from <= 2 || o.maxHp >= 3; // a new scam or a 3-hit one gets a headline
    if (headline){
      run.fx.push({ t: "big", x: clamp(cx, 100, VW - 100), y: cy - 46, s: o.lab + " EXPOSED!", c: S.c, life: 1.3, big: o.maxHp >= 3 });
      if (o.maxHp >= 3){ run.hitstop = 0.08; run.shake = Math.max(run.shake, 0.15); }
    }
    if (!headline) run.fx.push({ t: "txt", x: clamp(cx, 70, VW - 70), y: cy - 26, s: o.lab + " CLEARED", c: S.c, life: 1.0 });
    run.fx.push({ t: "txt", x: clamp(cx, 70, VW - 70), y: cy - 12, s: parts.join(" "), c: "#E7ECF5", life: 0.9 });
    run.fx.push({ t: "boom", x: cx, y: cy, c: S.c, life: 0.35 });
    if (o.maxHp >= 3) run.fx.push({ t: "ring", x: cx, y: cy, c: S.c, life: 0.5 });
    beep(260, .1, "sawtooth", .045);
  }
  function gateLand(f, side){ // address poisoning: land on the platform whose address matches YOUR wallet
    if (f.passed) return; f.passed = true; f.alive = false;
    var correct = (side === "L") === f.leftOK, shown = side === "L" ? f.left : f.right;
    if (correct){ run.got.sol += 3; sfx.coin("sol"); run.score += 200; run.fx.push({ t: "txt", x: clamp(run.x, 110, VW - 110), y: run.y - 90, s: "\u2713 RIGHT ADDRESS  +3 SOL", c: "#4FD1FF", life: 1.4 }); return; }
    if (run.inv > 0) return;
    if (shieldBlocks("SHIELD BLOCKED POISON")) return;
    run.poison = 6; run.poisonTo = addrStr(shown);
    run.fx.push({ t: "txt", x: clamp(run.x, 120, VW - 120), y: run.y - 90, s: "POISONED  -1 \u2665  wrong address!", c: "#4FD1FF", life: 1.6 });
    (run.hitLog = run.hitLog || []).push("poison");
    loseHeart();
  }
  function swapLand(f){
    if (f.passed) return; f.passed = true;
    if (f.botDead){ f.alive = false; run.got.eth += 1; run.got.sol += 1; sfx.coin("eth"); run.fx.push({ t: "txt", x: clamp(run.x, 110, VW - 110), y: run.y - 90, s: "TRADE SAFE \u2713 +1 ETH +1 SOL", c: "#34D399", life: 1.4 }); return; }
    f.alive = false; run.sand = { t: 0, life: 1.1 };
    if (run.inv > 0) return;
    if (shieldBlocks("SHIELD BLOCKED THE SANDWICH")) return;
    takeCoins("sol", 3);
    run.fx.push({ t: "txt", x: clamp(run.x, 130, VW - 130), y: run.y - 120, s: "SANDWICHED! -1 \u2665 -3 SOL", c: "#FB923C", life: 2 });
    (run.hitLog = run.hitLog || []).push("sandwich");
    loseHeart();
  }
  function platsOn(floor){ return lv.plats.filter(function(p){ return p.floor === floor; }); }
  function respawn(){
    var best = null;
    lv.plats.forEach(function(p){ if (!solid(p) || p.y < run.camY + VH * 0.3 || p.y > run.camY + VH - 60) return; if (!best || p.y > best.y) best = p; });
    if (best){ run.x = clamp((best.x0 + best.x1) / 2 + best.dx, 20, VW - 20); run.y = best.y; run.vy = 0; run.ground = true; run.onPlat = best; }
    else { run.y = run.camY + VH * 0.55; run.vy = -650; run.ground = false; }
    run.vx = 0; run.inv = Math.max(run.inv, 1.5);
  }
  function fall(){
    if (run.jet){ run.jet = false; run.vy = -1250; run.y = run.camY + VH - 10; run.inv = 1.2; run.fx.push({ t: "txt", x: clamp(run.x, 90, VW - 90), y: run.y - 60, s: "JETPACK RESCUE!", c: "#34D399", life: 1.4 }); burst(run.x, run.y, "#FB923C", 16); return; }
    run.fallAnim = { t: 0, x: run.x, shield: run.shield }; run.shake = 0.35; run.flashW = 0.25; sfx.lose && beep(220, .4, "sawtooth", .05);
  }
  function finishFall(fa){
    if (fa.shield){ run.shield = false; run.fx.push({ t: "txt", x: VW / 2, y: run.camY + VH * 0.45, s: "SHIELD CAUGHT YOU", c: "#9AA3FF", life: 1.2 }); respawn(); run.beamIn = 0.6; return; }
    run.hearts--; run.hits++; sfx.hit(); run.combo = 0; (run.hitLog = run.hitLog || []).push("fall");
    if (run.hearts <= 0){ lose(); return; }
    respawn(); run.beamIn = 0.6; beep(900, .2, "sine", .04);
  }
  function confetti(x, y, n){ var cols = ["#34D399", "#9AA3FF", "#F5B93A", "#FF5A6A", "#4FD1FF", "#FDE68A"]; for (var i = 0; i < n; i++) run.fx.push({ t: "cf", x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: -60 - Math.random() * 160, c: cols[Math.floor(Math.random() * cols.length)], life: 1.6 + Math.random(), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14 }); }

  function spawnThreat(th){
    var ps = platsOn(th.floor), p = ps[Math.floor(Math.random() * ps.length)] || lv.plats[0], mid = (p.x0 + p.x1) / 2, edge = VW;
    if (th.k === "poison"){
      var L = ps.filter(function(x){ return x.gate === "L"; })[0], Rr = ps.filter(function(x){ return x.gate === "R"; })[0];
      var leftOK = Math.random() < 0.5, fk = fakeAddr(lv.addr, Math.random);
      var g = { k: "poison", t: 0, alive: true, gate: true, x: VW / 2, y: L ? L.y : p.y, pL: L, pR: Rr, leftOK: leftOK, left: leftOK ? lv.addr : fk, right: leftOK ? fk : lv.addr };
      if (L) L.gateFoe = g; if (Rr) Rr.gateFoe = g;
      run.foes.push(g); return;
    }
    for (var q = 0; q < th.n; q++){
      var f = { k: th.k, t: 0, alive: true, hp: 1, plat: p };
      if (th.k === "hacker"){
        var kinds = Object.keys(HACKERS).filter(function(k){ return lv.level >= HACKERS[k].from; }), hk = kinds[Math.floor(Math.random() * kinds.length)];
        var newK = kinds[kinds.length - 1]; if (lv.level - HACKERS[newK].from <= 2 && Math.random() < 0.6) hk = newK;
        var Hh = HACKERS[hk];
        f.kind = hk; f.x = clamp(mid + (Math.random() - 0.5) * (p.x1 - p.x0 - 30), p.x0 + 14, p.x1 - 14); f.y = p.y - 30; f.vy = 0; f.cd = 0;
        f.hp = Hh.hp + (lv.world >= 5 ? 1 : 0); f.maxHp = f.hp; f.line = Hh.lines[Math.floor(Math.random() * Hh.lines.length)]; f.glasses = Math.random() < 0.5;
      } else if (th.k === "spam"){ f.dir = Math.random() < 0.5 ? 1 : -1; f.x = f.dir > 0 ? -20 - q * 44 : edge + 20 + q * 44; f.base = p.y - 44 - (q % 2) * 12; f.y = f.base; f.ph = q * 1.3; f.plat = null; }
      else if (th.k === "scam"){ f.x = mid; f.y = p.y - 12; f.vx = (Math.random() < 0.5 ? 1 : -1) * (90 + lv.level); }
      else if (th.k === "ponzi"){ f.x = mid; f.y = p.y - 18; f.vy = -380; f.hp = 2; }
      else if (th.k === "drainer"){ f.x = mid; f.y = p.y - 16; f.hp = 2; }
      else if (th.k === "airdrop"){ f.x = 40 + Math.random() * (VW - 80); f.y = run.camY - 40; f.real = Math.random() < 0.5; f.plat = null;
        f.txt = f.real ? DROP_REAL[Math.floor(Math.random() * DROP_REAL.length)] : DROP_FAKE[Math.floor(Math.random() * DROP_FAKE.length)]; }
      else if (th.k === "sandwich"){ f.x = mid; f.y = p.y - 78; f.hp = 2 + (lv.world >= 5 ? 1 : 0); f.maxHp = f.hp; f.pad = true; f.amt = 5 + Math.floor(Math.random() * 20); p.swapFoe = f; }
      if (!(th.k === "airdrop" && f.real)) run.total++;
      if (f.plat && th.k !== "airdrop" && th.k !== "spam") f.plat.alertT = 2.2;
      run.foes.push(f);
    }
  }

  function animTick(dt){ run.fx = run.fx.filter(function(f){ f.life -= dt; if (f.t === "p" || f.t === "cf"){ f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.t === "cf" ? 160 : 500) * dt; if (f.rot != null) f.rot += f.vr * dt; } else if (f.t !== "boom" && f.t !== "ring" && f.t !== "big") f.y -= 40 * dt; return f.life > 0; }); }
  function update(dt){
    if (run.fallAnim){ // tumbling off the chain
      run.fallAnim.t += dt; animTick(dt);
      if (run.fallAnim.t > 1.15){ var fa = run.fallAnim; run.fallAnim = null; finishFall(fa); }
      return;
    }
    if (run.winAnim){ // block confirmed celebration
      run.winAnim.t += dt; animTick(dt);
      if (Math.random() < 0.5) confetti(Math.random() * VW, run.camY - 10, 2);
      if (run.winAnim.t > 2.1){ run.winAnim = null; win(); }
      return;
    }
    if (run.hitstop > 0){ run.hitstop -= dt; dt *= 0.15; }
    // VERIFY MODE: short pauses so you can read an airdrop tag or compare addresses
    var need = 1, realDt = dt;
    if (run.sand){ run.sand.t += realDt; if (run.sand.t > run.sand.life) run.sand = null; else need = 0.3; }
    run.foes.forEach(function(f){
      var vis = f.y > run.camY + 50 && f.y < run.camY + VH - 40;
      if (f.gate && !f.passed){ if (!f.scanned && vis){ f.scanned = true; f.scan = 1.0; run.scanGate = f; beep(520, .12, "sine", .04); } }
      if (f.k === "airdrop" && !f.scanned && f.y > run.camY + 70){ f.scanned = true; f.scan = 0.5; beep(520, .12, "sine", .04); }
      if (f.scan > 0){ f.scan -= realDt; need = Math.min(need, 0.04); }
    });
    run.ts += (need - run.ts) * Math.min(1, dt * (need < run.ts ? 14 : 8));
    run.verify = need < 1;
    dt *= run.ts;
    run.t += dt;
    if (run.inv > 0) run.inv -= dt;
    if (run.mega > 0) run.mega -= dt;
    if (run.cool > 0) run.cool -= dt;
    if (run.flash > 0) run.flash -= dt;
    if (run.poison > 0) run.poison -= dt;
    if (run.spam > 0) run.spam -= dt;
    if (run.shake > 0) run.shake -= dt;
    if (run.dropT > 0) run.dropT -= dt;
    for (var ai = 0; ai < lv.plats.length; ai++){ if (lv.plats[ai].alertT > 0) lv.plats[ai].alertT -= dt; }
    if (run.beamIn > 0) run.beamIn -= dt;
    if (run.wallT > 0) run.wallT -= dt;
    if (run.helpT > 0) run.helpT -= dt;
    if (run.jbuf > 0) run.jbuf -= dt;
    if (run.coyote > 0) run.coyote -= dt;
    if (run.roll > 0) run.roll -= dt;
    if (run.flashW > 0) run.flashW -= dt;

    // moving platforms + falling planks
    lv.plats.forEach(function(p){
      if (p.move){ p.pdx = p.dx; p.dx = Math.sin(run.t * p.move.sp + p.move.ph) * p.move.amp; p.dx = clamp(p.dx, -p.x0 + 4, VW - 4 - p.x1); }
      if (p.kind && !p.gone && p.tm > 0){ p.tm += dt; if (p.tm > (p.kind === "rug" ? 0.35 : 0.45)){ p.gone = true; run.fx.push({ t: "txt", x: (p.x0 + p.x1) / 2, y: p.y - 14, s: p.kind === "rug" ? "RUG PULLED!" : "TX FAILED", c: "#FF5A6A", life: 1 }); if (run.onPlat === p && run.ground){ run.ground = false; run.coyote = 0.2; run.coyoteY = p.y; } } }
      if (p.gone){ p.goneT = (p.goneT || 0) + dt; if (p.goneT > (p.kind === "rug" ? 3.5 : 2.5)){ p.gone = false; p.goneT = 0; p.tm = 0; p.backT = 0.5; } } // failed tiles are retried, so nobody is stranded
      if (p.backT > 0) p.backT -= dt;
    });

    // horizontal movement: faster running = higher jumps
    var dir = (keyR || padR ? 1 : 0) - (keyL || padL ? 1 : 0), maxV = 270 * (1 + 0.08 * (save.upg.turbo || 0)), icy = run.ground && run.onPlat && run.onPlat.ice;
    if (dir){ run.vx += dir * (run.ground ? (icy ? 520 : 1500) : 950) * dt; run.face = dir; }
    else if (run.ground){ run.vx -= run.vx * Math.min(1, (icy ? 0.7 : 9) * dt); }
    run.vx = clamp(run.vx, -maxV, maxV);
    if (run.ground && run.onPlat && run.onPlat.move) run.x += run.onPlat.dx - run.onPlat.pdx;
    run.x += run.vx * dt;
    var hitW = run.x <= 12 ? -1 : run.x >= VW - 12 ? 1 : 0;
    if (run.x < 12){ run.x = 12; if (run.vx < 0) run.vx = -run.vx * 0.85; }
    if (run.x > VW - 12){ run.x = VW - 12; if (run.vx > 0) run.vx = -run.vx * 0.85; }
    if (hitW){ run.wall = hitW; run.wallT = 0.25;
      if (!run.ground && wallSide()){
        if (run.jbuf > 0) wallKick();
        else if ((save.wallTip || 0) < 3 && !(run.tipT > run.t)){ run.tipT = run.t + 4; run.fx.push({ t: "txt", x: clamp(run.x, 100, VW - 100), y: run.y - 70, s: "JUMP TO KICK OFF THE WALL", c: "#34D399", life: 1.2 }); }
      }
    }

    // vertical movement with one-way platforms
    var prevY = run.y, wasGround = run.ground;
    run.vy += GRAV * dt; run.y += run.vy * dt; run.ground = false;
    if (run.vy >= 0){
      for (var i = 0; i < lv.plats.length; i++){
        var p = lv.plats[i]; if (p.y < run.camY - 200 || p.y > run.camY + VH + 100) continue; if (!solid(p)) continue;
        if (run.dropT > 0 && p === run.dropPlat) continue;
        var x0 = p.x0 + p.dx, x1 = p.x1 + p.dx;
        if (run.x > x0 - 8 && run.x < x1 + 8 && prevY <= p.y + 3 && run.y >= p.y){
          run.y = p.y; run.vy = 0; run.ground = true; run.jumps = 0; run.lastKick = 0; run.roll = 0;
          if (!wasGround || run.onPlat !== p) landOn(p);
          run.onPlat = p; break;
        }
      }
    }
    // you can stand on top of junk; only running into its side hurts
    if (!run.ground && run.vy >= 0){
      for (var oi = 0; oi < lv.obs.length; oi++){ var ob = lv.obs[oi], otop = ob.y - ob.h;
        if (ob.y < run.camY - 50 || ob.y > run.camY + VH + 50) continue;
        if (run.x > ob.x - 6 && run.x < ob.x + ob.w + 6 && prevY <= otop + 3 && run.y >= otop){ run.y = otop; run.vy = 0; run.ground = true; run.jumps = 0; run.lastKick = 0; run.roll = 0; break; } }
    }
    if (state !== "run") return;

    if (wasGround && !run.ground && run.vy >= 0 && !(run.dropT > 0)){ run.coyote = 0.16; run.coyoteY = prevY; }

    // camera follows you up, and the tower keeps scrolling faster
    var target = run.y - VH * 0.52;
    if (target < run.camY) run.camY += (target - run.camY) * Math.min(1, dt * 6);
    run.elapsed += dt;
    if (run.elapsed > 1.5){
      var sp = (12 + lv.level * 0.3 + (run.elapsed - 1.5) * 0.39 * (1 + lv.level / 80)) * (lv.world === 5 ? 1.25 : 1);
      run.scroll = Math.min(120, sp) * (1 - 0.1 * run.help); run.camY -= run.scroll * dt;
      var band = Math.floor(run.scroll / 20);
      if (band > run.lastHurry){ run.lastHurry = band; if (band >= 2){ run.hurry = 1.6; beep(880, .08, "square", .04); setTimeout(function(){ beep(1100, .08, "square", .04); }, 90); } }
    }
    if (run.hurry > 0) run.hurry -= dt;
    if (run.y > run.camY + VH + 30){ fall(); if (state !== "run") return; }

    // threats: warn, then spawn as their floor comes into view
    while (run.wi < lv.threats.length && -lv.threats[run.wi].floor * FG > run.camY - 420){ run.banner = { k: lv.threats[run.wi].k, life: 1.6 }; run.wi++; }
    if (run.banner){ run.banner.life -= dt; if (run.banner.life <= 0) run.banner = null; }
    while (run.ti < lv.threats.length && -lv.threats[run.ti].floor * FG > run.camY - 160){ spawnThreat(lv.threats[run.ti++]); }
    var lvl = lv.level;
    run.foes.forEach(function(f){
      if (!f.alive) return;
      f.t += dt;
      var p = f.plat, px0 = p ? p.x0 + p.dx : 0, px1 = p ? p.x1 + p.dx : VW;
      if (p && p.gone && !f.falling && f.k !== "sandwich"){ f.falling = true; f.vy = f.vy || 0; }
      if (f.falling){ f.vy = (f.vy || 0) + GRAV * dt; f.y += f.vy * dt; }
      else if (f.k === "hacker"){
        if (p && p.move) f.x += p.dx - p.pdx;
        var near = Math.abs(run.y - p.y) < FG * 1.6, tx2 = near ? run.x : (px0 + px1) / 2 + Math.sin(f.t) * 30;
        f.x += clamp(tx2 - f.x, -1, 1) * (34 + lvl * 0.5) * dt; f.x = clamp(f.x, px0 + 12, px1 - 12);
        f.cd -= dt;
        var gy0 = p.y - 30;
        if (f.y >= gy0 - 0.5 && run.vy < -100 && Math.abs(run.x - f.x) < 140 && Math.abs(run.y - p.y) < 170 && f.cd <= 0){ f.vy = -560; f.cd = 1.6; f.say = "nope \uD83D\uDE0F"; } // you jump, they jump
        if (f.y < gy0 || f.vy < 0){ f.vy += GRAV * dt; f.y += f.vy * dt; if (f.y >= gy0){ f.y = gy0; f.vy = 0; } }
        // exploit TXs: only while the hacker is on screen and you're within reach
        if (f.fire == null) f.fire = 1.4 + Math.random() * 1.6;
        var onScr = f.y > run.camY + 40 && f.y < run.camY + VH - 60, inReach = Math.abs(run.y - f.y) < 380;
        if (onScr && inReach){
          f.fire -= dt; f.charge = f.fire < 0.6;
          if (f.fire <= 0){
            var ox2 = f.x - 19, oy2 = f.y + 2, aim = Math.atan2(run.y - 30 - oy2, run.x - ox2), spd = 85 + lv.world * 6;
            run.etx.push({ x: ox2, y: oy2, vx: Math.cos(aim) * spd, vy: Math.sin(aim) * spd, src: f, kind: f.kind || "kiddie", t: 0 });
            f.fire = Math.max(1.8, 3.4 - lv.world * 0.17); f.charge = false; beep(380, .08, "sawtooth", .03);
          }
        } else f.charge = false;
      }
      else if (f.k === "spam"){ f.x += f.dir * (70 + lvl * 0.9) * dt; f.y = f.base + Math.sin(f.t * 5 + f.ph) * 18; if (f.x < -80 || f.x > VW + 80) f.alive = false; }
      else if (f.k === "scam"){ if (p && p.move) f.x += p.dx - p.pdx; f.x += f.vx * dt; if (f.x < px0 + 10){ f.x = px0 + 10; f.vx = Math.abs(f.vx); } if (f.x > px1 - 10){ f.x = px1 - 10; f.vx = -Math.abs(f.vx); } }
      else if (f.k === "ponzi"){ f.x += clamp(run.x - f.x, -1, 1) * (30 + lvl * 0.4) * dt; f.x = clamp(f.x, px0 + 14, px1 - 14); f.vy += 1500 * dt; f.y += f.vy * dt; if (f.y >= p.y - 18){ f.y = p.y - 18; f.vy = -360 - (f.t % 2 < 1 ? 60 : 0); } }
      else if (f.k === "drainer"){ f.x += clamp(run.x - f.x, -1, 1) * (26 + lvl * 0.4) * dt; f.x = clamp(f.x, px0 + 16, px1 - 16); }
      else if (f.k === "airdrop"){
        if (!f.landed){ var ny = f.y + 58 * dt;
          for (var k = 0; k < lv.plats.length; k++){ var q2 = lv.plats[k]; if (!solid(q2)) continue; if (f.x > q2.x0 + q2.dx && f.x < q2.x1 + q2.dx && f.y + 11 <= q2.y && ny + 11 >= q2.y){ ny = q2.y - 11; f.landed = true; f.plat = q2; break; } }
          f.y = ny; }
      }
      else if (f.k === "sandwich"){ if (p && p.move) f.x += p.dx - p.pdx; f.y = p.y - 78 + Math.sin(f.t * 3) * 6; }
      if (f.y > run.camY + VH + 120) f.alive = false;
      if (f.gate && run.bestFloor > (f.pL ? f.pL.floor : 0)) { f.passed = true; f.alive = false; }
    });

    // nodes: fly at their target and curve towards it
    run.shots.forEach(function(s){
      s.life -= dt;
      var tg = s.tgt && s.tgt.alive && !s.tgt.botDead ? s.tgt : null;
      if (tg){ var a = Math.atan2(tg.y - s.y, tg.x - s.x), sp2 = 560; s.vx += (Math.cos(a) * sp2 - s.vx) * Math.min(1, dt * 8); s.vy += (Math.sin(a) * sp2 - s.vy) * Math.min(1, dt * 8); }
      s.x += s.vx * dt; s.y += s.vy * dt;
      run.foes.forEach(function(f){
        if (!f.alive || s.life <= 0 || f.gate || f.botDead) return;
        var rx = f.k === "hacker" ? 16 : f.k === "ponzi" || f.k === "drainer" || f.k === "sandwich" ? 22 : 17, ry = f.k === "hacker" ? 32 : rx;
        if (Math.abs(s.x - f.x) < rx && Math.abs(s.y - f.y) < ry){
          s.life = 0; f.hp--;
          if (f.hp <= 0){ if (f.pad) f.botDead = true; else f.alive = false; foeKilled(f); } else { f.hurtT = 0.15; beep(500, .05, "square", .03); }
        }
      });
    });
    run.shots.forEach(function(s){
      if (s.life <= 0) return;
      for (var ei = 0; ei < run.etx.length; ei++){ var e = run.etx[ei];
        if (!e.dead && Math.abs(s.x - e.x) < 26 && Math.abs(s.y - e.y) < 10){ s.life = 0; e.dead = true; run.score += 5;
          run.fx.push({ t: "txt", x: clamp(e.x, 60, VW - 60), y: e.y - 12, s: "TX BLOCKED", c: "#E7ECF5", life: 0.7 }); burst(e.x, e.y, EXPLOIT_TX[e.kind].color, 8); return; } }
      for (var oi2 = 0; oi2 < lv.obs.length; oi2++){ var o = lv.obs[oi2];
        if (o.dead || s.x < o.x - 2 || s.x > o.x + o.w + 2 || s.y > o.y || s.y < o.y - o.h - 14) continue;
        s.life = 0; o.hp--; o.hurtT = 0.15;
        if (o.hp <= 0) scamCleared(o); else beep(500, .05, "square", .03);
        break;
      }
    });
    lv.obs = lv.obs.filter(function(o){ return !o.dead; });
    run.shots = run.shots.filter(function(s){ return s.life > 0 && s.x > -40 && s.x < VW + 40; });

    // exploit TXs
    if (run.txInv > 0) run.txInv -= dt;
    var eb = playerBox();
    run.etx.forEach(function(e){
      if (e.dead) return;
      e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt;
      if (!e.src.alive){ e.dead = true; burst(e.x, e.y, "#94A3B8", 5); return; } // hacker stopped: its TXs fizzle out
      if (e.x < -40 || e.x > VW + 40 || e.y > run.camY + VH + 40 || e.y < run.camY - 80 || e.t > 9){ e.dead = true; return; }
      if (e.x + 22 > eb.x0 && e.x - 22 < eb.x1 && e.y + 6 > eb.y0 && e.y - 6 < eb.y1){
        e.dead = true;
        if (run.inv > 0 || run.txInv > 0){ burst(e.x, e.y, "#94A3B8", 5); return; }
        exploitHit(e);
      }
    });
    run.etx = run.etx.filter(function(e){ return !e.dead; });
    if (state !== "run") return;

    // touching threats
    var bb = playerBox();
    run.foes.forEach(function(f){
      if (!f.alive || f.gate || f.pad) return;
      var rx = f.k === "ponzi" || f.k === "drainer" ? 16 : 12, ry = f.k === "hacker" ? 28 : rx;
      if (f.x + rx > bb.x0 && f.x - rx < bb.x1 && f.y + ry > bb.y0 && f.y - ry < bb.y1){ f.alive = false; if (f.k === "airdrop") catchDrop(f); else foeHit(f); }
    });
    if (state !== "run") return;
    run.foes = run.foes.filter(function(f){ return f.alive || (f.pad && !f.passed); });

    // junk on platforms + MEV beams
    lv.obs.forEach(function(o){
      if (o.hurtT > 0) o.hurtT -= dt;
      if (o.y < run.camY - 50 || o.y > run.camY + VH + 50) return;
      if (bb.x1 > o.x + 2 && bb.x0 < o.x + o.w - 2 && bb.y1 > o.y - o.h + 6 && bb.y0 < o.y){ hurt(); }
    });
    lv.beams.forEach(function(b){
      if (!beamOn(b)) return;
      var bx0 = b.side ? VW - b.len : 0, bx1 = b.side ? VW : b.len;
      if (bb.x1 > bx0 && bb.x0 < bx1 && bb.y1 > b.y - 4 && bb.y0 < b.y + 4) hurt();
    });
    if (state !== "run") return;

    // mixers
    lv.mixers.forEach(function(m){
      if (Math.abs(m.y - run.y) > 200) return;
      for (var i = 0; i < m.n; i++){
        if (m.taken[i]) continue;
        var a = run.t * m.spin + i * Math.PI * 2 / m.n, cx = m.x + Math.cos(a) * 72, cy = m.y + Math.sin(a) * 30;
        if (cx + 11 > bb.x0 && cx - 11 < bb.x1 && cy + 11 > bb.y0 && cy - 11 < bb.y1){
          m.taken[i] = true;
          if (i === m.traced){ run.got.btc += 1; run.got.sol += 2; run.score += 300; sfx.win(); run.fx.push({ t: "txt", x: cx, y: cy - 16, s: "TRACED IT! +1 \u20BF +2 SOL", c: "#F5B93A", life: 1.4 }); }
          else { var kk = ["trx", "sol", "trx", "eth"][i % 4]; run.got[kk] += 1; sfx.coin(kk); run.score += 10; run.fx.push({ t: "txt", x: cx, y: cy - 10, s: "+1 " + COIN[kk].name, c: COIN[kk].color, life: 0.7 }); }
        }
      }
    });

    // coins
    var pull = Math.max(save.upg.magnet ? 30 + save.upg.magnet * 22 : 0, run.mega > 0 ? 190 : 0), pcx = run.x, pcy = run.y - 26;
    for (var c = 0; c < lv.coins.length; c++){
      var kc = lv.coins[c];
      if (kc.taken || Math.abs(kc.py - pcy) > 260) continue;
      var dx = pcx - kc.px, dy = pcy - kc.py, dist = Math.sqrt(dx * dx + dy * dy);
      if (pull && dist < pull){ var fr = Math.min(1, dt * 9); kc.px += dx * fr; kc.py += dy * fr; }
      if (kc.px + 11 > bb.x0 && kc.px - 11 < bb.x1 && kc.py + 11 > bb.y0 && kc.py - 11 < bb.y1){
        kc.taken = true; run.taken++;
        if (run.poison > 0){ run.fx.push({ t: "txt", x: kc.px, y: kc.py - 10, s: "\u2192 " + (run.poisonTo || "0x?"), c: "#4FD1FF", life: 0.7 }); beep(160, .06, "square", .03); continue; }
        var n = 1 + (save.upg.lucky && Math.random() < save.upg.lucky * 0.08 ? 1 : 0);
        run.got[kc.k] += n; sfx.coin(kc.k); run.score += 10 * n; if (Math.random() < 0.5) burst(kc.px, kc.py, COIN[kc.k].color, 3);
        run.fx.push({ t: "txt", x: kc.px, y: kc.py - 10, s: "+" + n + " " + COIN[kc.k].name, c: COIN[kc.k].color, life: 0.7 });
      }
    }
    animTick(dt);
  }

  function beamOn(b){ var ph = ((run.t / b.per + b.ph / 6.28) % 1 + 1) % 1; return ph > 0.55; }
  function beamWarn(b){ var ph = ((run.t / b.per + b.ph / 6.28) % 1 + 1) % 1; return ph > 0.38 && ph <= 0.55; }

  function landOn(p){
    if (p.floor > run.bestFloor){
      var gain = p.floor - run.bestFloor, from = run.jumpFloor != null ? run.jumpFloor : run.bestFloor;
      run.bestFloor = p.floor; run.score += 10 * gain;
      var jumped = p.floor - from;
      if (jumped >= 2){ var pts = jumped * jumped * 20; run.score += pts; run.fx.push({ t: "txt", x: clamp(run.x, 70, VW - 70), y: p.y - 60, s: jumped + " FLOORS! +" + pts, c: "#34D399", life: 1.1 }); beep(700 + jumped * 120, .1, "triangle", .05); }
    }
    run.jumpFloor = null;
    if (p.bonus && !p.bonusTaken){ p.bonusTaken = true; var bk = ["sol", "trx", "eth", "sol"][Math.floor(Math.random() * 4)], bn = bk === "eth" ? 1 : 2;
      run.got[bk] += bn; run.score += 50; sfx.coin(bk); burst(run.x, p.y - 6, "#FDE68A", 10);
      run.fx.push({ t: "txt", x: clamp(run.x, 70, VW - 70), y: p.y - 50, s: "\u2726 SURPRISE +" + bn + " " + COIN[bk].name, c: "#FDE68A", life: 1.2 }); }
    if (p.kind && !p.tm) p.tm = 0.001;
    if (p.apy){ run.vy = -1180; run.ground = false; run.jumps = 1; run.fx.push({ t: "txt", x: clamp(run.x, 70, VW - 70), y: p.y - 60, s: "APY BOOST!", c: "#FBBF24", life: 0.9 }); beep(660, .15, "triangle", .05); }
    if (p.gate && p.gateFoe) gateLand(p.gateFoe, p.gate);
    if (p.swapFoe) swapLand(p.swapFoe);
    if (p.top){ run.winAnim = { t: 0 }; sfx.win(); run.flashW = 0.3; for (var ci = 0; ci < 6; ci++) confetti(VW * (ci + 0.5) / 6, run.y - 40, 14); burst(run.x, run.y - 30, "#34D399", 30); }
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
  function drawFoe(f, t){
    var x = f.x, y = f.y, T = THREAT[f.k];
    if (f.gate) return;
    if (f.k === "airdrop"){ drawDrop(f, x, y, t); return; }
    if (f.k === "hacker"){ drawHacker(f, x, y, t); return; }
    if (f.k === "sandwich"){ drawSandwich(f, t); return; }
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
  function drawExploitTx(e, t){
    var c = EXPLOIT_TX[e.kind].color, a = Math.atan2(e.vy, e.vx);
    for (var k = 1; k <= 4; k++){ ctx.globalAlpha = 0.28 - k * 0.06; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(e.x - Math.cos(a) * k * 9, e.y - Math.sin(a) * k * 9, 4 - k * 0.6, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    var pulse = 0.55 + 0.45 * Math.sin(t * 10 + e.x);
    ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 10 + pulse * 6;
    ctx.fillStyle = "#140a0e"; roundRect(e.x - 25, e.y - 7, 50, 14, 4); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    ctx.fillStyle = c; ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("EXPLOIT TX", e.x, e.y + 0.5); ctx.textBaseline = "alphabetic";
  }
  function drawHacker(f, x, y, t){
    var flash = f.hurtT > 0, step = Math.sin(t * 14 + f.x * 0.05), gy = y + 30; if (flash) f.hurtT -= 1 / 60;
    ctx.save(); ctx.translate(x, gy); ctx.scale(-1, 1); // faces left, towards you
    ctx.strokeStyle = "#3b3f4a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(-5 + step * 6, -2); ctx.moveTo(5, -12); ctx.lineTo(5 - step * 6, -2); ctx.stroke();
    var Hk = HACKERS[f.kind || "kiddie"], kind = f.kind || "kiddie";
    // loot bag on the back (the phisher carries a big swag sack)
    if (kind === "phisher"){
      ctx.fillStyle = "#e8e2d0"; ctx.beginPath(); ctx.ellipse(-19, -36, 13, 15, -0.35, 0, 7); ctx.fill();
      ctx.strokeStyle = "#b9b09a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, -50); ctx.lineTo(-6, -44); ctx.stroke();
      ctx.fillStyle = "#1f2937"; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", -19, -35);
    } else {
      ctx.fillStyle = "#6b5a3a"; ctx.beginPath(); ctx.ellipse(-16, -32, 9, 11, -0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#F5B93A"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", -16, -31);
    }
    // body
    ctx.fillStyle = flash ? "#ffffff" : Hk.body; roundRect(-14, -44, 28, 33, 6); ctx.fill();
    if (kind === "phisher" && !flash){ ctx.fillStyle = "#f1f5f9"; for (var sy = -41; sy < -13; sy += 6) ctx.fillRect(-14, sy, 28, 3); ctx.fillStyle = "#0B0D12"; ctx.fillRect(-14, -16, 28, 3); }
    if (kind === "support"){ ctx.fillStyle = "#e5e7eb"; ctx.beginPath(); ctx.moveTo(-5, -44); ctx.lineTo(0, -32); ctx.lineTo(5, -44); ctx.fill(); ctx.fillStyle = "#FF5A6A"; ctx.fillRect(-1.5, -42, 3, 10); ctx.fillStyle = "#9AA3FF"; ctx.fillRect(4, -38, 9, 6); ctx.fillStyle = "#0B1220"; ctx.font = "bold 3.5px sans-serif"; ctx.textAlign = "center"; ctx.fillText("SUPPORT", 8.5, -34.5); }
    if (kind === "rugger"){ ctx.fillStyle = "#9b1c31"; ctx.save(); ctx.rotate(-0.5); roundRect(-26, -26, 30, 8, 4); ctx.fill(); ctx.fillStyle = "#F5B93A"; for (var rq = 0; rq < 4; rq++) ctx.fillRect(-24 + rq * 7, -24, 3, 4); ctx.restore(); }
    ctx.fillStyle = "#151820"; roundRect(-8, -24, 16, 8, 3); ctx.fill();
    ctx.strokeStyle = "#FF5A6A"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3, -43); ctx.lineTo(-3, -37); ctx.moveTo(3, -43); ctx.lineTo(3, -37); ctx.stroke();
    // head
    ctx.fillStyle = "#c9ced8"; roundRect(-11, -58, 22, 15, 5); ctx.fill();
    if (kind === "kiddie"){ // hood up + backwards red cap
      ctx.fillStyle = Hk.body; ctx.beginPath(); ctx.moveTo(-15, -40); ctx.lineTo(-15, -56); ctx.quadraticCurveTo(0, -72, 15, -56); ctx.lineTo(15, -40); ctx.lineTo(12, -40); ctx.lineTo(12, -54); ctx.quadraticCurveTo(0, -66, -12, -54); ctx.lineTo(-12, -40); ctx.fill();
      ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(0, -60, 9, Math.PI, 0); ctx.fill(); ctx.fillRect(-18, -61, 10, 3);
    } else if (kind === "phisher"){ // burglar: black beanie, striped shirt, swag sack, and a fishing rod hooking your key
      ctx.fillStyle = "#0B0D12"; ctx.beginPath(); ctx.arc(0, -57, 12.5, Math.PI, 0); ctx.fill(); ctx.fillRect(-13, -59, 26, 4);
      ctx.fillStyle = "#1f2937"; ctx.fillRect(-13, -59, 26, 1.5);
      ctx.strokeStyle = "#8b6d4a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, -34); ctx.lineTo(30, -70); ctx.stroke();
      ctx.strokeStyle = "rgba(231,236,245,.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(30, -70); ctx.lineTo(36, -30 + Math.sin(t * 4) * 4); ctx.stroke();
      ctx.fillStyle = "#F5B93A"; ctx.beginPath(); ctx.arc(36, -27 + Math.sin(t * 4) * 4, 3, 0, 7); ctx.fill(); ctx.fillRect(36, -28 + Math.sin(t * 4) * 4, 6, 2);
    } else if (kind === "support"){ // headset + neat hair
      ctx.fillStyle = "#111827"; roundRect(-11, -62, 22, 6, 3); ctx.fill();
      ctx.strokeStyle = "#111827"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -55, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -52); ctx.quadraticCurveTo(12, -44, 4, -45); ctx.stroke(); ctx.fillStyle = "#111827"; ctx.fillRect(10, -56, 4, 7);
    } else if (kind === "rugger"){ // cowboy hat
      ctx.fillStyle = "#7c4a1e"; ctx.beginPath(); ctx.ellipse(0, -58, 19, 4, 0, 0, 7); ctx.fill(); roundRect(-9, -70, 18, 12, 4); ctx.fill(); ctx.fillStyle = "#F5B93A"; ctx.fillRect(-9, -61, 18, 2);
    }
    // bandit mask with glowing eyes
    ctx.fillStyle = "#0B0D12"; ctx.fillRect(-12, -55, 24, 6);
    var blink = Math.floor(t * 2 + f.x) % 9 === 0 ? 0.2 : 1;
    ctx.fillStyle = "rgba(255,90,106," + blink + ")"; ctx.fillRect(-7, -53, 4, 2.5); ctx.fillRect(3, -53, 4, 2.5);
    if (f.glasses){ ctx.strokeStyle = "#9AA3FF"; ctx.lineWidth = 1; ctx.strokeRect(-8.5, -54.5, 6, 4.5); ctx.strokeRect(2.5, -54.5, 6, 4.5); ctx.beginPath(); ctx.moveTo(-2.5, -52); ctx.lineTo(2.5, -52); ctx.stroke(); }
    // smirk
    ctx.strokeStyle = "#20242e"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, -46); ctx.quadraticCurveTo(1, -44, 5, -47.5); ctx.stroke();
    // arm holding a phone/laptop
    ctx.strokeStyle = "#3b3f4a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, -36); ctx.lineTo(17, -28); ctx.stroke();
    ctx.fillStyle = "#11151d"; ctx.fillRect(15, -34, 9, 12); ctx.fillStyle = "#34D399"; ctx.fillRect(16.5, -32, 6, 1.5); ctx.fillRect(16.5, -29, 4, 1.5); ctx.fillRect(16.5, -26, 5, 1.5);
    if (f.charge){ var cg = 0.5 + 0.5 * Math.sin(t * 30), cc = EXPLOIT_TX[kind].color; ctx.save(); ctx.globalAlpha = 0.45 + cg * 0.5; ctx.shadowColor = cc; ctx.shadowBlur = 14; ctx.fillStyle = cc; ctx.fillRect(15, -34, 9, 12); ctx.restore(); }
    ctx.restore();
    // health pips + name tag
    for (var i = 0; i < f.maxHp; i++){ ctx.fillStyle = i < f.hp ? "#FF5A6A" : "rgba(255,255,255,.2)"; ctx.fillRect(x - f.maxHp * 4 + i * 8, gy - 82, 6, 3); }
    ctx.fillStyle = "#FF5A6A"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(HACKERS[f.kind || "kiddie"].tag + (f.txHits ? "  TX " + f.txHits + "/3" : ""), x, gy - 86);
    // speech bubble (smart talk)
    var line = f.say || f.line;
    if (line && f.y > run.camY + 70){
      ctx.font = "bold 9px 'Share Tech Mono', monospace"; var tw = ctx.measureText(line).width + 12, bx = x - tw / 2, by = gy - 112;
      ctx.fillStyle = "rgba(231,236,245,.94)"; roundRect(bx, by, tw, 16, 5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 4, by + 16); ctx.lineTo(x, by + 22); ctx.lineTo(x + 4, by + 16); ctx.fill();
      ctx.fillStyle = "#0B1220"; ctx.textBaseline = "middle"; ctx.fillText(line, x, by + 8.5); ctx.textBaseline = "alphabetic";
    }
  }
  function drawDrop(f, x, y, t){
    // same parachute and crate for both; only the tag tells you which is real
    var landed = !!f.landed;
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
  // scam blocks: every one has its own little idle animation
  function drawJunk(o, sx, world, t){
    var h = o.h, w = o.w, lab = o.lab || "SPAM", y = GY - h, ph = ((o.x * 0.37 + o.y * 0.11) % 6.28 + 6.28) % 6.28, tt = Math.abs(t) + ph;
    function font(px){ ctx.font = "bold " + px + "px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; }
    ctx.save();
    if (lab === "SPAM"){ // a pile of envelopes; the top one flutters
      var rows = Math.max(2, Math.round(h / 14));
      for (var r = 0; r < rows; r++){ var top = r === rows - 1, ey = GY - (r + 1) * (h / rows) - (top ? Math.abs(Math.sin(tt * 3)) * 3 : 0), off = (r % 2) * 4 - 2 + (top ? Math.sin(tt * 2) * 2 : 0);
        ctx.fillStyle = r % 2 ? "#3a3016" : "#2c2510"; ctx.fillRect(sx + off, ey, w, h / rows - 1);
        ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 1.2; ctx.strokeRect(sx + off + .5, ey + .5, w - 1, h / rows - 2);
        ctx.beginPath(); ctx.moveTo(sx + off, ey); ctx.lineTo(sx + off + w / 2, ey + (h / rows) * 0.55); ctx.lineTo(sx + off + w, ey); ctx.stroke(); }
    } else if (lab === "FREE GIFT"){ // a gift box whose lid hops
      var hop = Math.max(0, Math.sin(tt * 2.4)) * 5;
      ctx.fillStyle = "#123a30"; ctx.fillRect(sx, y + 6, w, h - 6);
      ctx.fillStyle = "#3EE8B5"; ctx.fillRect(sx + w / 2 - 3, y + 6, 6, h - 6);
      ctx.fillStyle = "#18493c"; ctx.fillRect(sx - 3, y - hop, w + 6, 9); ctx.fillStyle = "#3EE8B5"; ctx.fillRect(sx + w / 2 - 3, y - hop, 6, 9);
      ctx.beginPath(); ctx.ellipse(sx + w / 2 - 7, y - 4 - hop, 7, 4, -0.5, 0, 7); ctx.ellipse(sx + w / 2 + 7, y - 4 - hop, 7, 4, 0.5, 0, 7); ctx.strokeStyle = "#3EE8B5"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#0B1220"; ctx.fillRect(sx + 3, y + h / 2 - 3, w - 6, 11); ctx.fillStyle = "#3EE8B5"; font(8); ctx.fillText("FREE?", sx + w / 2, y + h / 2 + 3);
    } else if (lab === "PONZI"){ // a stepped pyramid with a coin bobbing on top
      var steps = 4, glow = 0.5 + 0.5 * Math.sin(tt * 3);
      for (var k = 0; k < steps; k++){ var sw = w * (1 - k / steps), sh = h / steps;
        ctx.fillStyle = k % 2 ? "#3a2152" : "#2a1838"; ctx.fillRect(sx + (w - sw) / 2, GY - (k + 1) * sh, sw, sh);
        ctx.strokeStyle = k === Math.floor(tt * 2) % steps ? "rgba(233,213,255," + (0.6 + glow * 0.4) + ")" : "#C084FC"; ctx.lineWidth = 1.2; ctx.strokeRect(sx + (w - sw) / 2 + .5, GY - (k + 1) * sh + .5, sw - 1, sh - 1); }
      ctx.fillStyle = "#F5B93A"; ctx.beginPath(); ctx.ellipse(sx + w / 2, y - 5 - Math.abs(Math.sin(tt * 3)) * 5, 4 * Math.abs(Math.cos(tt * 4)) + 1, 4, 0, 0, 7); ctx.fill();
    } else if (lab === "EXPLOIT"){ // a hooded hacker with blinking eyes and flickering code
      ctx.fillStyle = "#1a0d14"; ctx.beginPath(); ctx.moveTo(sx, GY); ctx.lineTo(sx + 4, y + h * 0.45); ctx.quadraticCurveTo(sx + w / 2, y - 6, sx + w - 4, y + h * 0.45); ctx.lineTo(sx + w, GY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#FF5A6A"; ctx.lineWidth = 1.5; ctx.stroke();
      var fy = y + h * 0.42, fw = w * 0.5; ctx.fillStyle = "#05070c"; ctx.beginPath(); ctx.ellipse(sx + w / 2, fy, fw / 2, Math.min(12, h * 0.2), 0, 0, 7); ctx.fill();
      var blink = Math.floor(tt * 3) % 7 === 0 ? 0.3 : 1; ctx.fillStyle = "rgba(255,90,106," + blink + ")";
      var look = Math.sin(tt * 1.3) * 2; ctx.fillRect(sx + w / 2 - fw * 0.32 + look, fy - 2, fw * 0.22, 3); ctx.fillRect(sx + w / 2 + fw * 0.1 + look, fy - 2, fw * 0.22, 3);
      ctx.fillStyle = Math.floor(tt * 5) % 4 ? "#FF5A6A" : "#ffb3bb"; font(7); ctx.fillText(["</>", "0x", "{ }", "</>"][Math.floor(tt * 2) % 4], sx + w / 2, GY - 7);
    } else if (lab === "HONEYPOT"){ // a honey jar with a slow drip and a bubble
      var jx = sx + 4, jw = w - 8;
      ctx.fillStyle = "#4a3410"; roundRect(jx, y + 8, jw, h - 8, 8); ctx.fill();
      ctx.fillStyle = "#F59E0B"; roundRect(jx + 3, y + 14, jw - 6, h - 17, 6); ctx.fill();
      var bub = (tt * 0.6) % 1; ctx.fillStyle = "rgba(255,236,170," + (1 - bub) + ")"; ctx.beginPath(); ctx.arc(jx + jw * 0.7, GY - 6 - bub * (h - 20), 1.8, 0, 7); ctx.fill();
      ctx.fillStyle = "#7c5a1c"; ctx.fillRect(jx + 4, y + 3, jw - 8, 7);
      var drip = (tt * 0.8) % 1; ctx.fillStyle = "#FBBF24"; ctx.beginPath(); ctx.moveTo(jx + jw * 0.26, y + 9); ctx.quadraticCurveTo(jx + jw * 0.3, y + 12 + drip * 10, jx + jw * 0.34, y + 9); ctx.fill();
      ctx.fillStyle = "#3a2608"; font(7); ctx.fillText("BUY", sx + w / 2, y + h * 0.55); ctx.fillText("ONLY", sx + w / 2, y + h * 0.55 + 8);
    } else if (lab === "FAKE PRESALE"){ // a launch board with a countdown that never ends
      ctx.fillStyle = "#2a2508"; roundRect(sx, y, w, h, 4); ctx.fill(); ctx.strokeStyle = "#FDE047"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#FDE047"; font(7); ctx.fillText("PRESALE", sx + w / 2, y + 7);
      ctx.fillStyle = "#0B1220"; ctx.fillRect(sx + 5, y + 12, w - 10, 10);
      var sec = 59 - Math.floor(tt * 2) % 60; ctx.fillStyle = "#FF5A6A"; ctx.fillText("00:" + ("0" + sec).slice(-2), sx + w / 2, y + 17.5);
      ctx.fillStyle = Math.floor(tt * 3) % 2 ? "#22C55E" : "#FDE047"; font(8); ctx.fillText("100x", sx + w / 2, GY - 6);
    } else if (lab === "FAKE BRIDGE"){ // a bridge with a missing plank and a coin falling through
      ctx.strokeStyle = "#67E8F9"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + w / 2, GY + 8, w / 2 - 2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.fillStyle = "#0f2a33"; ctx.fillRect(sx + 4, y + 10, 4, h - 10); ctx.fillRect(sx + w - 8, y + 10, 4, h - 10);
      for (var pk = 0; pk < 5; pk++){ if (pk === 2) continue; ctx.fillStyle = "#67E8F9"; ctx.fillRect(sx + 2 + pk * (w - 4) / 5, y + 8, (w - 4) / 5 - 2, 4); }
      var fall = (tt * 0.9) % 1; ctx.globalAlpha = 1 - fall; ctx.fillStyle = "#F5B93A"; ctx.beginPath(); ctx.arc(sx + w / 2, y + 4 + fall * (h - 6), 3.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = "#67E8F9"; font(6); ctx.fillText("A\u2192B?", sx + w / 2, GY - 4);
    } else if (lab === "PUMP & DUMP"){ // a chart that draws itself up, then crashes
      ctx.fillStyle = "#0d1f16"; roundRect(sx, y, w, h, 4); ctx.fill(); ctx.strokeStyle = "#22C55E"; ctx.lineWidth = 1.2; ctx.stroke();
      var pts = [[4, h - 5], [12, h - 9], [20, h - 14], [27, 5], [31, h - 6], [w - 4, h - 4]], prog = Math.min(1, ((tt * 0.5) % 1.3)) * (pts.length - 1);
      ctx.lineWidth = 2;
      for (var q = 0; q < pts.length - 1 && q < prog; q++){ var f2 = Math.min(1, prog - q), a0 = pts[q], a1 = pts[q + 1];
        ctx.strokeStyle = q < 3 ? "#22C55E" : "#FF5A6A"; ctx.beginPath(); ctx.moveTo(sx + a0[0], y + a0[1]); ctx.lineTo(sx + a0[0] + (a1[0] - a0[0]) * f2, y + a0[1] + (a1[1] - a0[1]) * f2); ctx.stroke(); }
    } else if (lab === "FAKE WALLET"){ // a copycat wallet app asking for your seed
      var px = sx + 9, pw2 = w - 18;
      ctx.fillStyle = "#0f1a2e"; roundRect(px, y, pw2, h, 5); ctx.fill(); ctx.strokeStyle = "#60A5FA"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#60A5FA"; roundRect(px + 5, y + 6, pw2 - 10, 10, 2); ctx.fill();
      ctx.fillStyle = "#0f1a2e"; ctx.fillRect(px + pw2 - 10, y + 9, 4, 4);
      if (Math.floor(tt * 2.5) % 3){ ctx.fillStyle = "#FF5A6A"; font(7); ctx.fillText("SEED?", sx + w / 2, y + h - 9); }
    } else if (lab === "CLIPBOARD HIJACK"){ // a clipboard whose address quietly swaps
      ctx.fillStyle = "#3b2a1a"; roundRect(sx + 6, y + 3, w - 12, h - 3, 3); ctx.fill();
      ctx.fillStyle = "#94A3B8"; ctx.fillRect(sx + w / 2 - 7, y, 14, 6);
      ctx.fillStyle = "#e5e7eb"; ctx.fillRect(sx + 9, y + 9, w - 18, h - 13);
      var swapped = Math.floor(tt * 1.2) % 2; font(6);
      ctx.fillStyle = "#334155"; ctx.fillText("0xA1\u2026", sx + w / 2, y + 15);
      ctx.fillStyle = swapped ? "#EF4444" : "#16a34a"; ctx.fillText(swapped ? "\u20267E" : "\u20269F", sx + w / 2, y + 23);
      if (swapped){ ctx.strokeStyle = "#EF4444"; ctx.lineWidth = 1; ctx.strokeRect(sx + 10, y + 19, w - 20, 8); }
    } else if (lab === "FAKE YIELD FARM"){ // a sprout under an impossible APY sign
      ctx.fillStyle = "#3b2a1a"; ctx.fillRect(sx + 4, GY - 7, w - 8, 7);
      var sway = Math.sin(tt * 2) * 3; ctx.strokeStyle = "#84CC16"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + w / 2, GY - 7); ctx.quadraticCurveTo(sx + w / 2 + sway, GY - 15, sx + w / 2 + sway, GY - 20); ctx.stroke();
      ctx.fillStyle = "#84CC16"; ctx.beginPath(); ctx.ellipse(sx + w / 2 + sway - 5, GY - 19, 5, 2.5, -0.5, 0, 7); ctx.ellipse(sx + w / 2 + sway + 5, GY - 21, 5, 2.5, 0.5, 0, 7); ctx.fill();
      ctx.fillStyle = "#1a2e05"; ctx.fillRect(sx + 2, y, w - 4, 10); ctx.strokeStyle = "#84CC16"; ctx.lineWidth = 1; ctx.strokeRect(sx + 2.5, y + .5, w - 5, 9);
      ctx.fillStyle = "#d9f99d"; font(6); ctx.fillText("APY " + ["9999", "12000", "50000"][Math.floor(tt) % 3] + "%", sx + w / 2, y + 5.5);
    } else if (lab === "MALICIOUS APPROVAL"){ // a signature request, the pen signing over and over
      ctx.fillStyle = "#e5e7eb"; ctx.beginPath(); ctx.moveTo(sx + 6, y); ctx.lineTo(sx + w - 14, y); ctx.lineTo(sx + w - 6, y + 8); ctx.lineTo(sx + w - 6, GY); ctx.lineTo(sx + 6, GY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#9ca3af"; ctx.fillRect(sx + 11, y + 6, w - 28, 2); ctx.fillRect(sx + 11, y + 11, w - 24, 2);
      var pulse = 1 + Math.sin(tt * 4) * 0.12; ctx.save(); ctx.translate(sx + w / 2, GY - h * 0.38); ctx.scale(pulse, pulse); ctx.fillStyle = "#EF4444"; font(14); ctx.fillText("\u221E", 0, 0); ctx.restore();
      var sg = (tt * 0.7) % 1; ctx.strokeStyle = "#EF4444"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + 11, GY - 5);
      for (var sq = 0; sq <= 10 * sg; sq++) ctx.lineTo(sx + 11 + sq * 1.6, GY - 5 - Math.sin(sq * 1.3) * 3); ctx.stroke();
    } else if (lab === "FAKE EXCHANGE"){ // a shop front whose profit ticker keeps changing
      ctx.fillStyle = "#1f1308"; ctx.fillRect(sx + 2, y + 8, w - 4, h - 8);
      for (var aw = 0; aw < 5; aw++){ ctx.fillStyle = aw % 2 ? "#E7ECF5" : "#FB923C"; ctx.beginPath(); ctx.moveTo(sx + aw * w / 5, y); ctx.lineTo(sx + (aw + 1) * w / 5, y); ctx.lineTo(sx + (aw + 1) * w / 5, y + 8); ctx.arc(sx + (aw + 0.5) * w / 5, y + 8, w / 10, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = "#0B1220"; ctx.fillRect(sx + 6, y + 15, w - 12, 9);
      ctx.fillStyle = "#22C55E"; font(7); ctx.fillText(["+999%", "+420%", "+777%"][Math.floor(tt * 1.5) % 3], sx + w / 2, y + 20);
      ctx.fillStyle = "#3b2a18"; ctx.fillRect(sx + w / 2 - 5, GY - 9, 10, 9);
      ctx.fillStyle = "#FF5A6A"; font(5); ctx.fillText("NO EXIT", sx + w / 2, GY - 4);
    } else if (lab === "GIVEAWAY SCAM"){ // a megaphone shouting SEND 1 GET 2
      var shout = Math.floor(tt * 3) % 2;
      ctx.fillStyle = "#4a1d4f"; ctx.beginPath(); ctx.moveTo(sx + 6, GY - 9); ctx.lineTo(sx + 15, GY - 9); ctx.lineTo(sx + 28, GY - 14); ctx.lineTo(sx + 28, GY - 1); ctx.lineTo(sx + 15, GY - 6); ctx.lineTo(sx + 6, GY - 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#F0ABFC"; ctx.lineWidth = 1.5; ctx.stroke();
      if (shout){ ctx.beginPath(); ctx.arc(sx + 28, GY - 7.5, 5, -0.7, 0.7); ctx.moveTo(sx + 37, GY - 7.5); ctx.arc(sx + 28, GY - 7.5, 9, -0.6, 0.6); ctx.stroke(); }
      ctx.fillStyle = "#F0ABFC"; font(7); ctx.fillText("SEND 1", sx + w / 2, y + 4); ctx.fillStyle = shout ? "#FDE047" : "#F0ABFC"; ctx.fillText("GET 2!", sx + w / 2, y + 11);
    } else if (lab === "FAKE STAKING"){ // a coin stack behind a shaking lock
      for (var cs = 0; cs < 4; cs++){ ctx.fillStyle = cs % 2 ? "#0f766e" : "#14b8a6"; ctx.beginPath(); ctx.ellipse(sx + w / 2 - 6, GY - 4 - cs * 5, 10, 3.5, 0, 0, 7); ctx.fill(); }
      var shake = Math.sin(tt * 18) * (Math.floor(tt * 1.5) % 2 ? 1.5 : 0);
      ctx.save(); ctx.translate(sx + w - 12 + shake, GY - 12);
      ctx.strokeStyle = "#2DD4BF"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -6, 5, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "#2DD4BF"; ctx.fillRect(-7, -6, 14, 11); ctx.fillStyle = "#0B1220"; ctx.fillRect(-1, -3, 2, 5); ctx.restore();
      ctx.fillStyle = "#99f6e4"; font(7); ctx.fillText("2%/DAY", sx + w / 2, y + 4);
    } else if (lab === "SIM SWAP"){ // a SIM card flipping to the attacker's side
      var flip = Math.cos(tt * 1.6), fwid = Math.abs(flip);
      ctx.save(); ctx.translate(sx + w / 2, GY - h / 2); ctx.scale(Math.max(0.08, fwid), 1);
      ctx.fillStyle = flip > 0 ? "#cbd5e1" : "#7f1d1d"; ctx.beginPath(); ctx.moveTo(-12, -h / 2 + 2); ctx.lineTo(6, -h / 2 + 2); ctx.lineTo(12, -h / 2 + 8); ctx.lineTo(12, h / 2); ctx.lineTo(-12, h / 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = flip > 0 ? "#F5B93A" : "#FF5A6A"; roundRect(-7, -4, 14, 11, 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-7, 1); ctx.lineTo(7, 1); ctx.moveTo(0, -4); ctx.lineTo(0, 7); ctx.stroke(); ctx.restore();
      for (var sb = 0; sb < 3; sb++){ ctx.fillStyle = Math.floor(tt * 3) % 4 > sb ? "#94A3B8" : "rgba(148,163,184,.25)"; ctx.fillRect(sx + w - 8 + sb * 3, y + 6 - sb * 3, 2, 3 + sb * 3); }
    } else if (lab === "PIG BUTCHERING"){ // a friendly-looking pig with a beating heart
      var pcx = sx + w / 2 + Math.sin(tt * 1.5) * 1.5, pcy = GY - h * 0.45;
      ctx.fillStyle = "#f9a8d4"; ctx.beginPath(); ctx.ellipse(pcx, pcy, w * 0.42, h * 0.42, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(pcx - 12, pcy - h * 0.32); ctx.lineTo(pcx - 6, pcy - h * 0.5); ctx.lineTo(pcx - 3, pcy - h * 0.3); ctx.moveTo(pcx + 12, pcy - h * 0.32); ctx.lineTo(pcx + 6, pcy - h * 0.5); ctx.lineTo(pcx + 3, pcy - h * 0.3); ctx.fill();
      ctx.fillStyle = "#ec4899"; ctx.beginPath(); ctx.ellipse(pcx, pcy + 3, 7, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#831843"; ctx.fillRect(pcx - 3, pcy + 2, 2, 3); ctx.fillRect(pcx + 1, pcy + 2, 2, 3);
      var wink = Math.floor(tt * 2) % 6 === 0; ctx.fillRect(pcx - 8, pcy - 6, 3, wink ? 1 : 3); ctx.fillRect(pcx + 5, pcy - 6, 3, 3);
      ctx.fillStyle = "#FF5A6A"; var hb = 1 + Math.sin(tt * 5) * 0.15; ctx.save(); ctx.translate(sx + w - 4, y + 2 - Math.abs(Math.sin(tt * 2.5)) * 3); ctx.scale(hb, hb);
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(-7, -2, -3, -7, 0, -3); ctx.bezierCurveTo(3, -7, 7, -2, 0, 4); ctx.fill(); ctx.restore();
    } else if (lab === "RECOVERY SCAM"){ // a spinning life ring
      var rcx = sx + w / 2, rcy = GY - h / 2, ro = Math.min(w, h) * 0.48, rot = tt * 1.2;
      for (var sgm = 0; sgm < 8; sgm++){ ctx.strokeStyle = sgm % 2 ? "#E7ECF5" : "#38BDF8"; ctx.lineWidth = ro * 0.42; ctx.beginPath(); ctx.arc(rcx, rcy, ro * 0.72, rot + sgm * Math.PI / 4, rot + (sgm + 1) * Math.PI / 4); ctx.stroke(); }
      ctx.fillStyle = "#38BDF8"; font(9); ctx.fillText("$", rcx, rcy + 1);
    } else if (lab === "FAKE NFT MINT"){ // a framed picture with a pulsing MINT button
      ctx.fillStyle = "#c4b5fd"; ctx.fillRect(sx + 6, y, w - 12, h - 10); ctx.fillStyle = "#1e1b4b"; ctx.fillRect(sx + 9, y + 3, w - 18, h - 16);
      var hue = Math.floor(tt * 2) % 3; ctx.fillStyle = ["#F472B6", "#60A5FA", "#FDE047"][hue]; ctx.beginPath(); ctx.arc(sx + w / 2, y + (h - 10) / 2, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#1e1b4b"; ctx.fillRect(sx + w / 2 - 3, y + (h - 10) / 2 - 2, 2, 2); ctx.fillRect(sx + w / 2 + 1, y + (h - 10) / 2 - 2, 2, 2);
      var mp = 1 + Math.sin(tt * 5) * 0.08; ctx.save(); ctx.translate(sx + w / 2, GY - 4); ctx.scale(mp, mp); ctx.fillStyle = "#7c3aed"; roundRect(-12, -4, 24, 8, 3); ctx.fill(); ctx.fillStyle = "#fff"; font(6); ctx.fillText("MINT", 0, 0.5); ctx.restore();
    } else if (lab === "PERMIT PHISHING"){ // a sealed permit on a fishing hook
      var bob = Math.sin(tt * 2.2) * 3;
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + w / 2, y - 8); ctx.lineTo(sx + w / 2, y + 3 + bob); ctx.stroke();
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx + w / 2 - 3, y + 5 + bob, 3, 0, Math.PI); ctx.stroke();
      ctx.fillStyle = "#fff1f2"; ctx.fillRect(sx + 6, y + 9 + bob, w - 12, h - 11 - bob); ctx.strokeStyle = "#FDA4AF"; ctx.strokeRect(sx + 6.5, y + 9.5 + bob, w - 13, h - 12 - bob);
      ctx.fillStyle = "#be123c"; font(6); ctx.fillText("PERMIT", sx + w / 2, y + 16 + bob);
      ctx.fillStyle = "#e11d48"; ctx.beginPath(); ctx.arc(sx + w - 12, GY - 7, 4, 0, 7); ctx.fill();
    } else if (lab === "IMPERSONATION"){ // a video call where the face keeps glitching
      ctx.fillStyle = "#140f24"; roundRect(sx, y, w, h - 5, 3); ctx.fill(); ctx.strokeStyle = "#A78BFA"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#2a1f45"; ctx.fillRect(sx + w / 2 - 3, GY - 5, 6, 5);
      var gl = Math.floor(tt * 8) % 9 === 0 ? 3 : 0, mask = Math.floor(tt * 0.8) % 2;
      ctx.fillStyle = mask ? "#e9d5ff" : "#d8b4fe"; ctx.beginPath(); ctx.arc(sx + w / 2 + gl, y + (h - 5) * 0.45, (h - 5) * 0.28, 0, 7); ctx.fill();
      ctx.fillStyle = "#140f24"; ctx.fillRect(sx + w / 2 - 5 + gl, y + (h - 5) * 0.4, 3, 2); ctx.fillRect(sx + w / 2 + 2 + gl, y + (h - 5) * 0.4, 3, 2);
      if (mask){ ctx.fillStyle = "#7c3aed"; ctx.fillRect(sx + w / 2 - 8 + gl, y + (h - 5) * 0.36, 16, 4); }
      ctx.fillStyle = "rgba(167,139,250,.35)"; for (var sl = 0; sl < 4; sl++) ctx.fillRect(sx + 2, y + 3 + sl * (h - 8) / 4, w - 4, 1);
      ctx.fillStyle = Math.floor(tt * 2) % 2 ? "#FF5A6A" : "#5b1520"; ctx.beginPath(); ctx.arc(sx + 6, y + 5, 2, 0, 7); ctx.fill();
    } else if (lab === "FAKE JOB"){ // a swinging briefcase with a too-good pay tag
      var sw2 = Math.sin(tt * 2) * 0.12;
      ctx.save(); ctx.translate(sx + w / 2, y + 6); ctx.rotate(sw2);
      ctx.strokeStyle = "#a16207"; ctx.lineWidth = 2; ctx.strokeRect(-5, -2, 10, 5);
      ctx.fillStyle = "#713f12"; roundRect(-15, 3, 30, h - 10, 3); ctx.fill(); ctx.fillStyle = "#FACC15"; ctx.fillRect(-15, 9, 30, 2); ctx.fillRect(-2, 7, 4, 6); ctx.restore();
      ctx.save(); ctx.translate(sx + w - 4, y + 2); ctx.rotate(-0.3 + Math.sin(tt * 3) * 0.15);
      ctx.fillStyle = "#FACC15"; ctx.fillRect(-12, -5, 22, 10); ctx.fillStyle = "#422006"; font(6); ctx.fillText("$500/D", -1, 0.5); ctx.restore();
    }
    ctx.restore();
    if (o.hurtT > 0){ ctx.fillStyle = "rgba(255,255,255," + Math.min(0.6, o.hurtT * 4) + ")"; ctx.fillRect(sx - 2, y - 2, w + 4, h + 2); }
    var S = scamOf(lab), ly = y - (lab === "FREE GIFT" ? 14 : lab === "PONZI" ? 13 : lab === "PIG BUTCHERING" ? 8 : lab === "PERMIT PHISHING" ? 11 : 5);
    ctx.fillStyle = S.c; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    var lw = ctx.measureText(lab).width / 2 + 3, lx = clamp(sx + w / 2, lw, VW - lw); ctx.fillText(lab, lx, ly);
    if (o.maxHp > 1){ for (var hp2 = 0; hp2 < o.maxHp; hp2++){ ctx.fillStyle = hp2 < o.hp ? S.c : "rgba(255,255,255,.18)"; ctx.fillRect(sx + w / 2 - o.maxHp * 4 + hp2 * 8 + 1, ly - 15, 6, 3); } }
    if (lv && lv.level - S.from <= 2 && Math.floor(t * 3) % 2){ // brand-new scam: a blinking NEW tag
      var nx = clamp(lx + lw + 12, 14, VW - 14); ctx.fillStyle = "#FDE047"; roundRect(nx - 12, ly - 10, 24, 11, 2); ctx.fill();
      ctx.fillStyle = "#0B1220"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("NEW", nx, ly - 4.5); }
  }
  function drawRobot(x, y, t, slideP, blink, cosOverride, hatO, accO){
    if (blink && Math.floor(t * 12) % 2) return;
    var C0 = cosOverride || costume(), hatId = hatO || save.hat || "auto", accId = accO || save.acc || "none";
    var C = Object.assign({}, C0, { hat: hatId === "auto" ? C0.hat : hatId });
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
    drawAcc(accId, t, C);
    // arm
    ctx.strokeStyle = C.body === "ninja" ? "#2a3140" : "#8fa0bd"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(-16 - (air ? 4 : run2 * 4), -26); ctx.stroke();
    ctx.restore();
  }
  function drawAcc(id, t, C){
    if (id === "sunglasses"){ ctx.fillStyle = "#05070c"; roundRect(-9, -55, 20, 8, 3); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(-6, -54, 4, 1.5); ctx.fillRect(4, -54, 4, 1.5); }
    else if (id === "scarf"){ ctx.fillStyle = "#E0405A"; roundRect(-13, -45, 26, 5, 2); ctx.fill(); var fl = Math.sin(t * 12) * 3; ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(-26, -40 + fl); ctx.lineTo(-25, -35 + fl); ctx.lineTo(-9, -38); ctx.fill(); }
    else if (id === "bowtie"){ ctx.fillStyle = "#F5B93A"; ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(-6, -45); ctx.lineTo(-6, -39); ctx.closePath(); ctx.moveTo(0, -42); ctx.lineTo(6, -45); ctx.lineTo(6, -39); ctx.closePath(); ctx.fill(); }
    else if (id === "magnifier"){ // held in the back hand
      ctx.strokeStyle = "#a0763a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-17, -25); ctx.lineTo(-21, -19); ctx.stroke();
      ctx.strokeStyle = "#cfd8e8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-15, -30, 6, 0, 7); ctx.stroke();
      ctx.fillStyle = "rgba(154,220,255,.35)"; ctx.fill(); }
  }
  function drawPet(id, x, y, t, k){
    if (!id || id === "none") return;
    k = k || 1; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    var hop = Math.abs(Math.sin(t * 9)) * 4;
    if (id === "cat" || id === "dog"){
      var body = id === "cat" ? "#F59E0B" : "#9a6a3a", dark = id === "cat" ? "#c2780a" : "#6e4a28";
      ctx.translate(0, -hop);
      ctx.strokeStyle = body; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); if (id === "cat"){ ctx.moveTo(-9, -10); ctx.quadraticCurveTo(-18, -14, -15, -24); } else { var wag = Math.sin(t * 20) * 4; ctx.moveTo(-9, -10); ctx.lineTo(-16, -16 + wag); } ctx.stroke();
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, -8, 10, 6, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -15, 6, 0, 7); ctx.fill();
      ctx.fillStyle = dark; if (id === "cat"){ ctx.beginPath(); ctx.moveTo(5, -19); ctx.lineTo(6, -25); ctx.lineTo(9, -20); ctx.moveTo(10, -20); ctx.lineTo(13, -25); ctx.lineTo(14, -18); ctx.fill(); } else { ctx.beginPath(); ctx.ellipse(6, -14, 2.5, 5, 0.3, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#0B1220"; ctx.fillRect(10, -17, 2, 2); ctx.fillRect(14, -14, 2, 1.5);
      ctx.strokeStyle = dark; ctx.lineWidth = 2.5; var lg = Math.sin(t * 18) * 3; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-6 + lg, 0); ctx.moveTo(6, -4); ctx.lineTo(6 - lg, 0); ctx.stroke();
    } else if (id === "owl" || id === "phoenix"){
      var fy = -48 + Math.sin(t * 4) * 5, flap = Math.sin(t * 16) * 6; ctx.translate(0, fy);
      if (id === "phoenix"){ for (var f2 = 0; f2 < 4; f2++){ ctx.fillStyle = ["#FDE68A", "#FB923C", "#F43F5E", "#FB923C"][f2]; ctx.beginPath(); ctx.moveTo(-6, 2); ctx.quadraticCurveTo(-18 - f2 * 4, 6 + Math.sin(t * 10 + f2) * 4, -24 - f2 * 3, 10 + f2 * 2); ctx.lineTo(-6, 6); ctx.fill(); } }
      ctx.fillStyle = id === "owl" ? "#8b6d4a" : "#F97316"; ctx.beginPath(); ctx.ellipse(0, 0, 9, 11, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-18, -2 - flap); ctx.lineTo(-7, 6); ctx.moveTo(8, -2); ctx.lineTo(18, -2 - flap); ctx.lineTo(7, 6); ctx.fill();
      if (id === "owl"){ ctx.fillStyle = "#f5f0e6"; ctx.beginPath(); ctx.arc(-3.5, -4, 3.5, 0, 7); ctx.arc(3.5, -4, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = "#0B1220"; ctx.beginPath(); ctx.arc(-3, -4, 1.6, 0, 7); ctx.arc(4, -4, 1.6, 0, 7); ctx.fill(); ctx.fillStyle = "#F5B93A"; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(-1.5, 2); ctx.lineTo(1.5, 2); ctx.fill(); }
      else { ctx.fillStyle = "#FDE68A"; ctx.beginPath(); ctx.arc(3, -5, 2, 0, 7); ctx.fill(); ctx.fillStyle = "#0B1220"; ctx.fillRect(3, -6, 1.5, 1.5); }
    } else if (id === "drone"){
      ctx.translate(0, -52 + Math.sin(t * 5) * 4);
      ctx.fillStyle = "#2a3550"; roundRect(-9, -4, 18, 8, 3); ctx.fill(); ctx.strokeStyle = "#8fa0bd"; ctx.lineWidth = 2;
      var pr = Math.cos(t * 40) * 6; ctx.beginPath(); ctx.moveTo(-11 - pr, -7); ctx.lineTo(-11 + pr, -7); ctx.moveTo(11 - pr, -7); ctx.lineTo(11 + pr, -7); ctx.stroke();
      ctx.fillStyle = Math.floor(t * 3) % 2 ? "#34D399" : "#9AA3FF"; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = "#34D399"; ctx.font = "bold 5px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("JOC", 0, 7.5);
    }
    ctx.restore();
  }
  function drawHat(C, hx, hy, k, t){
    ctx.save(); ctx.translate(hx, hy); ctx.scale(k, k);
    if (C.hat === "cap"){ ctx.fillStyle = "#2563EB"; ctx.beginPath(); ctx.arc(0, 1, 11.5, Math.PI, 0); ctx.fill(); ctx.fillRect(4, -1, 15, 3); ctx.fillStyle = "#fff"; ctx.font = "bold 6px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("JOC", -2, -3); }
    else if (C.hat === "beanie"){ ctx.fillStyle = "#16a34a"; ctx.beginPath(); ctx.arc(0, 2, 12, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#15803d"; ctx.fillRect(-12, -1, 24, 4); ctx.fillStyle = "#bbf7d0"; ctx.beginPath(); ctx.arc(0, -11, 3, 0, 7); ctx.fill(); }
    else if (C.hat === "headphones"){ ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 4, 13, Math.PI, 0); ctx.stroke(); ctx.fillStyle = "#9AA3FF"; roundRect(-16, 1, 6, 11, 2); ctx.fill(); roundRect(10, 1, 6, 11, 2); ctx.fill(); }
    else if (C.hat === "tophat"){ ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.ellipse(0, 0, 16, 3, 0, 0, 7); ctx.fill(); ctx.fillRect(-9, -18, 18, 18); ctx.fillStyle = "#C084FC"; ctx.fillRect(-9, -5, 18, 3); }
    else if (C.hat === "crown"){ ctx.fillStyle = "#F5B93A"; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-11, -10); ctx.lineTo(-5, -4); ctx.lineTo(0, -12); ctx.lineTo(5, -4); ctx.lineTo(11, -10); ctx.lineTo(11, 0); ctx.fill(); ctx.fillStyle = "#34D399"; ctx.beginPath(); ctx.arc(0, -4, 2, 0, 7); ctx.fill(); }
    else if (C.hat === "fedora"){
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
  function heart(x, y, r, full){
    ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    if (full){ ctx.fillStyle = "#FF5A6A"; ctx.fill(); } else { ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.2; ctx.stroke(); }
  }


  function drawTowerBG(world, t){
    var Wd = WORLDS[world], g = ctx.createLinearGradient(0, 0, 0, SH);
    g.addColorStop(0, Wd.bg[0]); g.addColorStop(1, Wd.bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
    var s = -run.camY * 0.3;
    ctx.strokeStyle = "rgba(255,255,255,.03)"; ctx.lineWidth = 1; ctx.beginPath();
    for (var gx = 0; gx < SW; gx += 36){ ctx.moveTo(gx, 0); ctx.lineTo(gx, SH); }
    for (var gy = (s % 36); gy < SH; gy += 36){ ctx.moveTo(0, gy); ctx.lineTo(SW, gy); } ctx.stroke();
    // the world's scenery, stacked like floors of a tower, sliding down slowly as you climb
    var t0 = Math.floor((s - 360) / 360), t1 = Math.floor((s + SH) / 360) + 1;
    for (var ti = t0; ti <= t1; ti++){
      var top = SH - 360 * (ti + 1) + s;
      if (top > SH || top < -360) continue;
      ctx.save(); ctx.translate(0, top); ctx.globalAlpha = 0.85; (BG[world] || BG[0])(Wd, ti * 913 + 400, t); ctx.globalAlpha = 1; ctx.restore();
    }
  }
  // platform colours: light tiles so they stand out on every world background
  var TILE_STYLES = {
    ice:   { body: "#9fd3f5", top: "#e8f6ff", under: "#6fa9d6", seam: "rgba(255,255,255,.55)", plank: "#a9c8e0" },
    white: { body: "#e3e9f2", top: "#ffffff", under: "#aab6c8", seam: "rgba(120,135,160,.45)", plank: "#cfd8e4" },
    mint:  { body: "#bff3e0", top: "#effffa", under: "#7fd3b6", seam: "rgba(255,255,255,.6)", plank: "#b5e6d4" },
    lavender: { body: "#d4ccff", top: "#f3f0ff", under: "#a99ce8", seam: "rgba(255,255,255,.6)", plank: "#cbc3f5" },
    sky:   { body: "#a5f0ff", top: "#ecfdff", under: "#5fcde6", seam: "rgba(255,255,255,.6)", plank: "#b0e8f5" },
    pearl: { body: "#eef3fb", top: "#ffffff", under: "#c3d3ea", seam: "rgba(150,175,210,.5)", plank: "#dfe7f2" },
    lemon: { body: "#fff1a8", top: "#fffbe0", under: "#e6cf5c", seam: "rgba(255,255,255,.6)", plank: "#f5e9a8" }
  };
  function hueTile(h){ return { body: "hsl(" + h + ",80%,80%)", top: "hsl(" + h + ",90%,94%)", under: "hsl(" + h + ",55%,62%)", seam: "rgba(255,255,255,.55)", plank: "hsl(" + h + ",60%,78%)" }; }
  // mixed palette: every tile gets one of these solid colours
  var TILE_MIX = ["#eef2f7", "#9fd8ff", "#2fae6a", "#9a6a3c", "#9b6bf2", "#c2185b", "#2dd4bf", "#f59e0b", "#5b8def"];
  function shade(hex, f){ var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    function c(v){ return Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)); } return "rgb(" + c(r) + "," + c(g) + "," + c(b) + ")"; }
  var mixCache = {};
  function mixTile(i){ if (!mixCache[i]){ var h = TILE_MIX[i]; mixCache[i] = { body: h, top: shade(h, 0.55), under: shade(h, -0.35), seam: "rgba(255,255,255,.35)", plank: shade(h, 0.2) }; } return mixCache[i]; }
  // one calm tile colour per world
  var WORLD_TILE = ["#eef2f7", "#9fd8ff", "#9a6a3c", "#9b6bf2", "#f59e0b", "#5b8def", "#2fae6a", "#c2185b", "#2dd4bf", "#f3e3b0"];
  var worldTileCache = {};
  function tileStyle(p){
    var k = window.__tile || "world1";
    if (k === "world1"){ var wi = lv ? lv.world : 0; if (!worldTileCache[wi]){ var h = WORLD_TILE[wi]; worldTileCache[wi] = { body: h, top: shade(h, 0.55), under: shade(h, -0.35), seam: "rgba(255,255,255,.3)", plank: shade(h, 0.15) }; } return worldTileCache[wi]; }
    if (k === "mix" || k === "mixflow"){ var idx = p ? (p.floor * 5 + Math.round(p.x0 / 40)) : 0; if (k === "mixflow" && run) idx += Math.floor(run.t / 2); return mixTile(((idx % TILE_MIX.length) + TILE_MIX.length) % TILE_MIX.length); }
    if (k === "rainbow") return hueTile(((p ? p.floor : 0) * 37) % 360);                    // every floor a different colour
    if (k === "world") return hueTile([200, 235, 175, 270, 45, 195, 140, 330, 0, 50][lv ? lv.world : 0]); // a light colour per world
    if (k === "cycle") return hueTile(((p ? p.floor : 0) * 20 + (run ? run.t : 0) * 40) % 360); // colours keep flowing
    return TILE_STYLES[k];
  }
  function drawPlat(p, t){
    var x0 = p.x0 + p.dx, x1 = p.x1 + p.dx, y = p.y, Wd = WORLDS[lv.world], on = solid(p);
    if (p.gone){
      if (p.kind === "rug"){ var pull = Math.min(1, p.tm * 2); ctx.fillStyle = "#7a2335"; ctx.globalAlpha = 1 - pull; ctx.fillRect(x0 + pull * 120, y - 2, (x1 - x0) * (1 - pull * 0.5), 7); ctx.globalAlpha = 1; p.tm += 1 / 60; }
      return;
    }
    if (p.bonus && !p.bonusTaken){ var ga = 0.25 + 0.2 * Math.sin(t * 2.5 + p.floor); ctx.save(); ctx.shadowColor = "#FDE68A"; ctx.shadowBlur = 16; ctx.fillStyle = "rgba(253,230,138," + ga + ")"; ctx.fillRect(x0 - 2, y - 2, x1 - x0 + 4, 10); ctx.restore();
      ctx.fillStyle = "rgba(253,230,138," + (0.55 + 0.3 * Math.sin(t * 2.5 + p.floor)) + ")"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.fillText("\u2726", (x0 + x1) / 2, y - 8 + Math.sin(t * 2) * 2); }
    if (p.alertT > 0){ var aa = Math.min(1, p.alertT / 0.6) * (0.22 + 0.12 * Math.sin(t * 6)); ctx.save(); ctx.shadowColor = "#FF5A6A"; ctx.shadowBlur = 14; ctx.fillStyle = "rgba(255,90,106," + aa + ")"; ctx.fillRect(x0 - 2, y - 2, x1 - x0 + 4, 10); ctx.restore(); }
    ctx.globalAlpha = p.backT > 0 ? 1 - p.backT * 1.6 : on ? 1 : 0.18 + 0.1 * Math.random();
    var shake = p.tm > 0 ? (Math.random() - 0.5) * 3 : 0;
    if (p.kind === "rug"){
      ctx.fillStyle = "#9b2c45"; ctx.fillRect(x0 + shake, y, x1 - x0, 6); ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(x0 + 3, y + 1.5, x1 - x0 - 6, 3); ctx.setLineDash([]);
      ctx.fillStyle = "#FF8FA3"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("RUG", (x0 + x1) / 2, y + 16);
    } else if (p.kind === "tx"){
      for (var pk = x0; pk < x1 - 2; pk += 18){ ctx.fillStyle = tileStyle(p).plank; ctx.fillRect(pk + shake, y, Math.min(16, x1 - pk), 6); }
      ctx.fillStyle = p.tm > 0 ? "#FF5A6A" : "#FBBF24"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(p.tm > 0 ? "FAILING..." : "PENDING", (x0 + x1) / 2, y + 16);
    } else {
      var TS = tileStyle(p);
      // slim tile: 6px body, light top edge, darker underside
      ctx.fillStyle = p.ice ? "#bfe3f5" : TS.body; roundRect(x0, y, x1 - x0, 6, 2); ctx.fill();
      ctx.fillStyle = TS.under; ctx.fillRect(x0 + 1, y + 4.5, x1 - x0 - 2, 1.5);
      ctx.fillStyle = p.ice ? "#ffffff" : TS.top; ctx.fillRect(x0 + 1, y, x1 - x0 - 2, 1.5);
      ctx.fillStyle = TS.seam; for (var lx = x0 + 20; lx < x1 - 6; lx += 24) ctx.fillRect(lx, y + 1.5, 1, 3);
      if (p.ice){ ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(x0 + 6, y + 2, 10, 1); ctx.fillRect(x1 - 26, y + 2, 14, 1); }
    }
    if (p.move){ if (lv.world === 2){ ctx.strokeStyle = "rgba(45,212,191,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 8, y); ctx.lineTo(x0 + 8, y - 30); ctx.moveTo(x1 - 8, y); ctx.lineTo(x1 - 8, y - 30); ctx.stroke(); } ctx.fillStyle = lv.world === 2 ? "#2DD4BF" : "rgba(231,236,245,.55)"; ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(lv.world === 2 ? "RELAYER" : "\u25C0 \u25B6", (x0 + x1) / 2, y + 15); }
    if (p.apy){ ctx.fillStyle = "#FBBF24"; var cx = (x0 + x1) / 2;
      for (var ch = 0; ch < 3; ch++){ var cy0 = y - 6 - ch * 7 - ((t * 20) % 7); ctx.beginPath(); ctx.moveTo(cx - 14, cy0); ctx.lineTo(cx, cy0 - 6); ctx.lineTo(cx + 14, cy0); ctx.lineTo(cx + 14, cy0 + 2); ctx.lineTo(cx, cy0 - 4); ctx.lineTo(cx - 14, cy0 + 2); ctx.fill(); }
      ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("APY", cx, y + 15); }
    if (p.full){
      ctx.fillStyle = p.top ? "#34D399" : "rgba(231,236,245,.55)"; ctx.font = "bold " + (p.top ? 12 : 9) + "px 'Share Tech Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(p.top ? "\u25B2 BLOCK " + lv.level + " \u00B7 CONFIRM HERE" : p.floor === 0 ? (lv.level === 1 ? "GENESIS" : "BLOCK " + lv.level + " \u00B7 START") : "FLOOR " + p.floor, VW / 2, y + 18);
      if (p.top){ ctx.save(); ctx.shadowColor = "#34D399"; ctx.shadowBlur = 20; ctx.fillStyle = "rgba(52,211,153,.35)"; ctx.fillRect(0, y - 3, VW, 3); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }
  function drawBeam(b, t){
    var on = beamOn(b), warn = beamWarn(b), bx0 = b.side ? VW - b.len : 0, bx1 = b.side ? VW : b.len, bot = b.side ? VW - 12 : 12;
    ctx.fillStyle = "#2a1608"; roundRect(bot - 12, b.y - 9, 24, 18, 5); ctx.fill(); ctx.strokeStyle = "#FF8A3D"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#FF8A3D"; ctx.beginPath(); ctx.arc(bot, b.y, 3.5, 0, 7); ctx.fill();
    ctx.font = "bold 7px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("MEV", bot, b.y - 12);
    if (on){ ctx.save(); ctx.shadowColor = "#FF8A3D"; ctx.shadowBlur = 14; ctx.fillStyle = "rgba(255,138,61,.45)"; ctx.fillRect(bx0, b.y - 4, bx1 - bx0, 8); ctx.fillStyle = "#FFD2B0"; ctx.fillRect(bx0, b.y - 1, bx1 - bx0, 2); ctx.restore(); }
    else if (warn){ ctx.strokeStyle = "rgba(255,138,61," + (0.4 + 0.4 * Math.sin(t * 30)) + ")"; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(bx0, b.y); ctx.lineTo(bx1, b.y); ctx.stroke(); ctx.setLineDash([]); }
  }
  function drawGatePlates(f, t){
    [[f.pL, f.left], [f.pR, f.right]].forEach(function(pr){
      var p = pr[0], a = pr[1]; if (!p) return;
      var cx = (p.x0 + p.x1) / 2, py = p.y - 26;
      ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      var s1 = "0x" + a.a + " ", s3 = " \u2026" + a.z, w1 = ctx.measureText(s1).width, w2 = ctx.measureText(a.m).width, w3 = ctx.measureText(s3).width, tw = w1 + w2 + w3;
      var px = cx - tw / 2;
      ctx.fillStyle = "#08202b"; ctx.fillRect(px - 6, py - 9, tw + 12, 18); ctx.strokeStyle = "#4FD1FF"; ctx.lineWidth = 1; ctx.strokeRect(px - 5.5, py - 8.5, tw + 11, 17);
      ctx.fillStyle = "#cfe9f5"; ctx.fillText(s1, px, py); ctx.fillStyle = "#FFE27A"; ctx.fillText(a.m, px + w1, py); ctx.fillStyle = "#cfe9f5"; ctx.fillText(s3, px + w1 + w2, py);
      if (f.scan > 0){ ctx.strokeStyle = "rgba(255,226,122," + (0.55 + 0.45 * Math.sin(t * 40)) + ")"; ctx.lineWidth = 2; ctx.strokeRect(px + w1 - 3, py - 10, w2 + 6, 20); }
      ctx.save(); ctx.shadowColor = "#4FD1FF"; ctx.shadowBlur = 10; ctx.strokeStyle = "rgba(79,209,255,.6)"; ctx.lineWidth = 2; ctx.strokeRect(p.x0 + 2, p.y - 46, p.x1 - p.x0 - 4, 46); ctx.restore();
      ctx.textBaseline = "alphabetic";
    });
  }
  function drawSandwich(f, t){
    var p = f.plat, x0 = p.x0 + p.dx, x1 = p.x1 + p.dx, cx = (x0 + x1) / 2;
    ctx.save(); ctx.shadowColor = f.botDead ? "#34D399" : "#FB923C"; ctx.shadowBlur = 10; ctx.fillStyle = f.botDead ? "rgba(52,211,153,.35)" : "rgba(251,146,60,.3)"; ctx.fillRect(x0, p.y - 4, x1 - x0, 4); ctx.restore();
    ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var lab = f.botDead ? "SWAP PROTECTED \u2713" : "YOUR SWAP: " + f.amt + " SOL \u2192 ETH", tw = ctx.measureText(lab).width + 12;
    ctx.fillStyle = "rgba(11,18,32,.92)"; ctx.fillRect(cx - tw / 2, p.y - 24, tw, 15); ctx.strokeStyle = f.botDead ? "#34D399" : "#FB923C"; ctx.lineWidth = 1; ctx.strokeRect(cx - tw / 2 + .5, p.y - 23.5, tw - 1, 14);
    ctx.fillStyle = f.botDead ? "#34D399" : "#FDBA74"; ctx.fillText(lab, cx, p.y - 16); ctx.textBaseline = "alphabetic";
    if (f.botDead) return;
    var bx = f.x, by = f.y; ctx.save(); ctx.translate(bx, by);
    ctx.strokeStyle = "rgba(251,146,60,.5)"; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, 52); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = f.hurtT > 0 ? "#fff" : "#2a1608"; roundRect(-13, -10, 26, 24, 6); ctx.fill(); ctx.strokeStyle = "#FB923C"; ctx.lineWidth = 1.5; ctx.stroke();
    if (f.hurtT > 0) f.hurtT -= 1 / 60;
    ctx.fillStyle = "#0B0D12"; ctx.fillRect(-10, -5, 20, 6); ctx.fillStyle = "#FB923C"; ctx.fillRect(-7, -3.5, 4, 2.5); ctx.fillRect(3, -3.5, 4, 2.5);
    ctx.fillStyle = "#f5f5f5"; ctx.beginPath(); ctx.arc(-6, -15, 6, 0, 7); ctx.arc(0, -18, 7, 0, 7); ctx.arc(6, -15, 6, 0, 7); ctx.fill(); ctx.fillRect(-9, -13, 18, 4);
    var bob = Math.sin(t * 6) * 3;
    [[-24, -2 + bob], [24, -2 - bob]].forEach(function(p2){ ctx.fillStyle = "#E8B76A"; roundRect(p2[0] - 9, p2[1] - 5, 18, 10, 4); ctx.fill(); ctx.fillStyle = "#c8913e"; ctx.fillRect(p2[0] - 7, p2[1] + 2, 14, 2); });
    var pr = Math.cos(t * 40) * 8; ctx.strokeStyle = "#8fa0bd"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-pr, -26); ctx.lineTo(pr, -26); ctx.stroke();
    ctx.restore();
    for (var i = 0; i < f.maxHp; i++){ ctx.fillStyle = i < f.hp ? "#FB923C" : "rgba(255,255,255,.2)"; ctx.fillRect(bx - f.maxHp * 4 + i * 8, by - 40, 6, 3); }
    ctx.fillStyle = "#FB923C"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("SANDWICH BOT", bx, by - 44);
    var ln = "front-running you \uD83E\uDD6A"; var tw2 = ctx.measureText(ln).width + 12;
    ctx.fillStyle = "rgba(231,236,245,.94)"; roundRect(bx - tw2 / 2, by - 70, tw2, 16, 5); ctx.fill(); ctx.fillStyle = "#0B1220"; ctx.textBaseline = "middle"; ctx.fillText(ln, bx, by - 61.5); ctx.textBaseline = "alphabetic";
  }
  function drawSandwichHit(){
    if (!run.sand) return;
    var p = Math.min(1, run.sand.t / 0.35), out = run.sand.t > 0.8 ? (run.sand.t - 0.8) / 0.3 : 0, a = 1 - out, px = clamp(run.x, 50, VW - 50);
    var cy = run.y - 28, topY = cy - 160 + (114) * p, botY = cy + 120 - 98 * p;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    function slice(y0, lab){ ctx.fillStyle = "#E8B76A"; roundRect(px - 44, y0, 88, 22, 10); ctx.fill(); ctx.fillStyle = "#c8913e"; ctx.fillRect(px - 38, y0 + 15, 76, 3);
      ctx.fillStyle = "#3a2410"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(lab, px, y0 + 8); }
    slice(topY, "BOT BUYS FIRST \u2191"); slice(botY, "BOT SELLS AFTER \u2193");
    if (p >= 1){ ctx.fillStyle = "#FB923C"; ctx.font = "bold 16px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("\uD83E\uDD6A SANDWICHED!", VW / 2, cy - 90); ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.fillStyle = "#FDBA74"; ctx.fillText("you got the worse price", VW / 2, cy - 74); }
    ctx.restore(); ctx.textBaseline = "alphabetic";
  }
  function drawMixer(m, t){
    ctx.save();
    ctx.strokeStyle = "rgba(192,132,252,.5)"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 50;
    ctx.beginPath(); ctx.ellipse(m.x, m.y, 72, 30, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#C084FC"; ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("MIXER", m.x, m.y - 4);
    ctx.font = "8px 'Share Tech Mono', monospace"; ctx.fillText("find YOUR TX", m.x, m.y + 8);
    ctx.restore();
    for (var i = 0; i < m.n; i++){
      if (m.taken[i]) continue;
      var a = run.t * m.spin + i * Math.PI * 2 / m.n, px = m.x + Math.cos(a) * 72, py = m.y + Math.sin(a) * 30;
      if (i === m.traced){
        ctx.save(); ctx.shadowColor = "#F5B93A"; ctx.shadowBlur = 16; ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, 14 + Math.sin(t * 8) * 2, 0, 7); ctx.stroke(); ctx.restore();
        drawCoin(px, py, "btc", t, 10, true);
        ctx.fillStyle = "#F5B93A"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("YOUR TX", px, py - 19);
      } else {
        ctx.save(); hexPath(px, py, 9, 1); ctx.fillStyle = "#4b4560"; ctx.fill(); ctx.strokeStyle = "rgba(231,236,245,.5)"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = "#E7ECF5"; ctx.font = "bold 9px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", px, py + 1); ctx.restore();
      }
    }
  }
  function drawAuras(t){
    var cy = run.y - 28, cx = run.x;
    if (run.mega > 0){
      ctx.save(); ctx.strokeStyle = "rgba(245,185,58,.55)"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.arc(cx, cy, 190, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (run.mega / 15)); ctx.stroke(); ctx.restore();
    } else if (save.upg.magnet){
      ctx.save(); ctx.strokeStyle = "rgba(62,232,181,.18)"; ctx.lineWidth = 1; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.arc(cx, cy, 30 + save.upg.magnet * 22, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (run.shield){ ctx.save(); ctx.shadowColor = "#818CF8"; ctx.shadowBlur = 14; ctx.strokeStyle = "rgba(154,163,255,.95)"; ctx.lineWidth = 2.5; hexPath(cx, cy, 38, 1); ctx.stroke(); ctx.fillStyle = "rgba(129,140,248,.12)"; ctx.fill(); ctx.restore(); }
    if (run.jet){ ctx.fillStyle = "#64748b"; roundRect(cx - (run.face > 0 ? 22 : -14), run.y - 46, 8, 18, 3); ctx.fill(); ctx.fillStyle = "#FB923C"; ctx.fillRect(cx - (run.face > 0 ? 21 : -15), run.y - 28, 6, 3); }
  }

  function drawFrame(){
    var t = run.t, sh = run.shake > 0 ? run.shake * 16 : 0;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawTowerBG(lv.world, t);
    // the shaft
    var ox = offX / scale + (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
    ctx.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
    ctx.fillStyle = "rgba(4,7,14,.45)"; ctx.fillRect(0, 0, VW, VH);
    var acc = WORLDS[lv.world].accent;
    ctx.fillStyle = acc; ctx.globalAlpha = 0.5; ctx.fillRect(-2, 0, 2, VH); ctx.fillRect(VW, 0, 2, VH); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(0, -run.camY);
    var top = run.camY - 60, bot = run.camY + VH + 60;
    lv.beams.forEach(function(b){ if (b.y > top && b.y < bot) drawBeam(b, t); });
    lv.plats.forEach(function(p){ if (p.y > top && p.y < bot + 30) drawPlat(p, t); });
    lv.obs.forEach(function(o){ if (o.y > top && o.y < bot + 40){ ctx.save(); ctx.translate(0, o.y - GY); drawJunk(o, o.x, lv.world, t); ctx.restore(); } });
    lv.mixers.forEach(function(m){ if (m.y > top - 60 && m.y < bot + 60) drawMixer(m, t); });
    for (var c = 0; c < lv.coins.length; c++){ var k = lv.coins[c]; if (k.taken || k.py < top || k.py > bot) continue; drawCoin(k.px, k.py, k.k, t); }
    run.foes.forEach(function(f){ if (f.gate) drawGatePlates(f, t); });
    drawAuras(t);
    drawPet(save.pet, run.x - run.face * 30, run.y, t);
    if (run.fallAnim){ // tumble down off the bottom of the screen
      var ft = run.fallAnim.t, fy = run.camY + VH - 60 - 300 * ft + 480 * ft * ft, fxx = run.fallAnim.x + Math.sin(ft * 9) * 6;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - ft / 1.15); ctx.translate(fxx, fy - 28); ctx.rotate(ft * 9); ctx.translate(-fxx, -(fy - 28));
      drawRobot(fxx, fy, t, false, false); ctx.restore();
      for (var st = 0; st < 3; st++){ var sa = t * 6 + st * 2.1; ctx.fillStyle = "#FDE68A"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("\u2605", fxx + Math.cos(sa) * 22, fy - 70 + Math.sin(sa) * 8); }
    } else {
    if (run.beamIn > 0){ var ba = run.beamIn / 0.6; ctx.save(); ctx.globalAlpha = ba; var bgr = ctx.createLinearGradient(0, run.camY, 0, run.y); bgr.addColorStop(0, "rgba(52,211,153,0)"); bgr.addColorStop(1, "rgba(52,211,153,.55)");
      ctx.fillStyle = bgr; ctx.fillRect(run.x - 16 * ba - 4, run.camY, 32 * ba + 8, run.y - run.camY); ctx.restore(); }
    if (run.roll > 0){ // rolling up off the wall
      ctx.save(); ctx.translate(run.x, run.y - 30); ctx.rotate(run.rollDir * (1 - run.roll / 0.5) * Math.PI * 2); drawRobot(0, 30, t, false, run.inv > 0 && !(run.beamIn > 0)); ctx.restore();
    } else drawRobot(run.x, run.y, t, false, run.inv > 0 && !(run.beamIn > 0));
    var fc = run.face;
    if (!(run.inv > 0 && Math.floor(t * 12) % 2)){ ctx.fillStyle = "#8fa0bd"; ctx.fillRect(run.x + (fc > 0 ? 8 : -20), run.y - 35, 12, 6); ctx.fillStyle = "#34D399"; ctx.fillRect(run.x + (fc > 0 ? 18 : -21), run.y - 34, 3, 4); }
    if (run.flash > 0){ ctx.fillStyle = "rgba(52,211,153,.9)"; ctx.beginPath(); ctx.arc(run.x + fc * 23, run.y - 32, 6, 0, 7); ctx.fill(); }
    }
    run.foes.forEach(function(f){ if (!f.gate && (f.alive || f.pad)) drawFoe(f, t); });
    run.etx.forEach(function(e){ drawExploitTx(e, t); });
    ctx.save(); ctx.shadowColor = "#34D399"; ctx.shadowBlur = 10;
    run.shots.forEach(function(s){
      var a = Math.atan2(s.vy, s.vx);
      ctx.strokeStyle = "rgba(124,245,200,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x - Math.cos(a) * 22, s.y - Math.sin(a) * 22); ctx.lineTo(s.x - Math.cos(a) * 5, s.y - Math.sin(a) * 5); ctx.stroke();
      ctx.fillStyle = "#7CF5C8"; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#E7FFF6"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(s.x, s.y, 8, 0, 7); ctx.stroke();
    });
    ctx.restore();
    run.fx.forEach(function(f){ if (f.t !== "boom") return; var r = (0.35 - f.life) * 120; ctx.strokeStyle = f.c; ctx.globalAlpha = f.life * 2.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
    drawSandwichHit();
    run.fx.forEach(function(f){ if (f.t !== "p") return; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.c;
      if (f.sz){ ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot || 0); ctx.fillRect(-f.sz / 2, -f.sz / 2, f.sz, f.sz * 0.7); ctx.restore(); } else ctx.fillRect(f.x - 2, f.y - 2, 4, 4);
      ctx.globalAlpha = 1; });
    run.fx.forEach(function(f){
      if (f.t === "ring"){ var rr = (0.7 - f.life) * 220; ctx.strokeStyle = f.c; ctx.globalAlpha = Math.max(0, f.life * 1.6); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      else if (f.t === "cf"){ ctx.save(); ctx.globalAlpha = Math.min(1, f.life); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.c; ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); }
      else if (f.t === "big"){ var age = 1.3 - f.life, sc = age < 0.18 ? 0.4 + age / 0.18 * 0.9 : 1.3 - Math.min(0.3, (age - 0.18) * 1.5);
        ctx.font = "bold " + (f.big ? 19 : 14) + "px 'Share Tech Mono', monospace";
        var tw0 = ctx.measureText(f.s).width + 8; sc = Math.min(sc, (VW - 16) / tw0); var hx = clamp(f.x, tw0 * sc / 2 + 8, VW - tw0 * sc / 2 - 8); // always fits on screen
        ctx.save(); ctx.globalAlpha = Math.min(1, f.life * 2.5); ctx.translate(hx, f.y - age * 20); ctx.scale(sc, sc); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.lineWidth = 4; ctx.strokeStyle = "rgba(5,8,15,.9)"; ctx.strokeText(f.s, 0, 0); ctx.fillStyle = f.c; ctx.fillText(f.s, 0, 0); ctx.restore(); ctx.textBaseline = "alphabetic"; }
    });
    run.fx.forEach(function(f){ if (f.t === "boom" || f.t === "p" || f.t === "ring" || f.t === "cf" || f.t === "big") return; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.c || "#E7ECF5"; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(f.s, clamp(f.x, 60, VW - 60), f.y); ctx.globalAlpha = 1; });
    ctx.restore();
    // overlays in screen space of the shaft
    if (run.flashW > 0){ ctx.fillStyle = "rgba(255,255,255," + (run.flashW * 1.2) + ")"; ctx.fillRect(0, 0, VW, VH); }
    if (run.fallAnim){ var fa2 = run.fallAnim.t, ra = Math.min(0.45, fa2 * 0.8); var vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.2, VW / 2, VH / 2, VH * 0.75); vg.addColorStop(0, "rgba(255,90,106,0)"); vg.addColorStop(1, "rgba(255,90,106," + ra + ")"); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
      ctx.save(); ctx.translate(VW / 2, VH * 0.42); var ps = Math.min(1, fa2 / 0.2); ctx.scale(0.6 + 0.4 * ps, 0.6 + 0.4 * ps); ctx.font = "bold 22px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(5,8,15,.9)";
      ctx.strokeText("FELL OFF THE CHAIN", 0, 0); ctx.fillStyle = "#FF5A6A"; ctx.fillText("FELL OFF THE CHAIN", 0, 0); ctx.font = "bold 14px 'Share Tech Mono', monospace"; ctx.strokeText(run.fallAnim.shield ? "shield will catch you" : "-1 \u2665  reconnecting\u2026", 0, 26); ctx.fillStyle = "#FFB4BC"; ctx.fillText(run.fallAnim.shield ? "shield will catch you" : "-1 \u2665  reconnecting\u2026", 0, 26); ctx.restore(); }
    if (run.winAnim){ var wt = run.winAnim.t, wp = Math.min(1, wt / 0.35), bounce = wp < 1 ? 0.3 + wp * 0.9 : 1.2 - Math.min(0.2, (wt - 0.35) * 0.6);
      ctx.fillStyle = "rgba(5,8,15," + Math.min(0.45, wt * 0.6) + ")"; ctx.fillRect(0, 0, VW, VH);
      ctx.save(); ctx.translate(VW / 2, VH * 0.36); ctx.rotate(wt * 0.8); ctx.shadowColor = "#34D399"; ctx.shadowBlur = 30; ctx.strokeStyle = "#34D399"; ctx.lineWidth = 5; hexPath(0, 0, 46 * bounce, 1); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(VW / 2, VH * 0.36); ctx.scale(bounce, bounce); ctx.fillStyle = "#34D399"; ctx.font = "bold 40px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("\u2713", 0, 2); ctx.restore();
      ctx.save(); ctx.translate(VW / 2, VH * 0.36 + 82); ctx.scale(bounce, bounce); ctx.font = "bold 22px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(5,8,15,.9)";
      var wl = "BLOCK " + lv.level + " CONFIRMED"; ctx.strokeText(wl, 0, 0); ctx.fillStyle = "#E7ECF5"; ctx.fillText(wl, 0, 0);
      ctx.font = "bold 13px 'Share Tech Mono', monospace"; var wl2 = "blocked " + run.kills + "/" + run.total + " threats \u00B7 score " + run.score.toLocaleString(); ctx.strokeText(wl2, 0, 26); ctx.fillStyle = "#9AA3FF"; ctx.fillText(wl2, 0, 26); ctx.restore(); ctx.textBaseline = "alphabetic"; }
    if (run.poison > 0){ ctx.fillStyle = "rgba(79,209,255," + (0.07 + 0.04 * Math.sin(t * 8)) + ")"; ctx.fillRect(0, 0, VW, VH); }
    if (lv.world === 7){ var fx0 = run.x, fy0 = run.y - run.camY - 40, fog = ctx.createRadialGradient(fx0, fy0, 110, fx0, fy0, 360); fog.addColorStop(0, "rgba(3,5,10,0)"); fog.addColorStop(1, "rgba(3,5,10,.85)"); ctx.fillStyle = fog; ctx.fillRect(0, 0, VW, VH); }
    var dz = clamp((run.y - run.camY) / VH, 0, 1); if (dz > 0.78){ var dg = ctx.createLinearGradient(0, VH - 90, 0, VH); dg.addColorStop(0, "rgba(255,90,106,0)"); dg.addColorStop(1, "rgba(255,90,106," + (0.35 * (dz - 0.78) / 0.22) + ")"); ctx.fillStyle = dg; ctx.fillRect(0, VH - 90, VW, 90); }
    if (!run.sand && (run.verify || run.ts < 0.95)){ ctx.globalAlpha = Math.min(1, (1 - run.ts) * 1.6); ctx.fillStyle = "#4FD1FF"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText("\u25C9 VERIFY MODE", VW / 2, VH - 70 - (document.body.classList.contains("coarse") ? 96 : 0)); ctx.globalAlpha = 1; }
    drawHUD();
    if (run.helpT > 0 && !run.fallAnim) drawHelpCard();
  }
  function drawHelpCard(){ // start of a climb with comeback help: say where the extra hearts came from
    var age = 3 - run.helpT, k = Math.min(1, age / 0.2), w = 300, h = 92, x = (VW - w) / 2, y = VH * 0.3;
    ctx.save(); ctx.globalAlpha = Math.min(1, run.helpT * 2) * k; ctx.translate(VW / 2, y + h / 2); ctx.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); ctx.translate(-VW / 2, -y - h / 2);
    ctx.fillStyle = "rgba(8,16,28,.94)"; ctx.fillRect(x, y, w, h); ctx.strokeStyle = "#34D399"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#34D399"; ctx.font = "bold 13px 'Share Tech Mono', monospace"; ctx.fillText("COMEBACK HELP", VW / 2, y + 23);
    for (var i = 0; i < run.extra; i++) heart(VW / 2 - 78 - (run.extra - 1 - i) * 22, y + 44, 9, true);
    ctx.textAlign = "center"; ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 20px 'Share Tech Mono', monospace"; ctx.fillText(run.extra ? "+" + run.extra + (run.extra > 1 ? " HEARTS" : " HEART") : "SLOWER TOWER", VW / 2 + (run.extra ? 12 : 0), y + 52);
    ctx.fillStyle = "#B8C4DA"; ctx.font = "12px 'Share Tech Mono', monospace"; ctx.fillText("Tower " + run.help * 10 + "% slower until you clear it", VW / 2, y + 76);
    ctx.restore();
  }

  function drawHUD(){
    var t = run.t, coarse = document.body.classList.contains("coarse"), bottomUI = coarse ? 96 : 0;
    var hg = ctx.createLinearGradient(0, 0, 0, 120); hg.addColorStop(0, "rgba(5,8,15,.85)"); hg.addColorStop(1, "rgba(5,8,15,0)"); ctx.fillStyle = hg; ctx.fillRect(0, 0, VW, 120);
    ctx.textBaseline = "top"; ctx.textAlign = "left";
    for (var i = 0; i < run.maxHearts; i++) heart(16 + i * 18, 17, 7, i < run.hearts);
    var yl = 32;
    if (run.shield){ ctx.fillStyle = "#9AA3FF"; ctx.font = "11px 'Share Tech Mono', monospace"; ctx.fillText("\u2B21 SHIELD", 10, yl); yl += 13; }
    if (run.mega > 0){ ctx.fillStyle = "#F5B93A"; ctx.font = "11px 'Share Tech Mono', monospace"; ctx.fillText("MAGNET " + Math.ceil(run.mega) + "s", 10, yl); yl += 13; }
    if (run.jet){ ctx.fillStyle = "#34D399"; ctx.font = "11px 'Share Tech Mono', monospace"; ctx.fillText("JETPACK READY", 10, yl); yl += 13; }
    ctx.textBaseline = "middle"; var xl = 16, yc = yl + 9;
    COIN_KEYS.forEach(function(k){ var s = String(run.got[k]); ctx.font = "12px 'Share Tech Mono', monospace"; drawCoin(xl, yc, k, 0, 7, true); ctx.fillStyle = "#E7ECF5"; ctx.fillText(s, xl + 10, yc + 1); xl += 20 + ctx.measureText(s).width + 6; });
    // right side: floor, score
    ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillStyle = "#E7ECF5"; ctx.font = "bold 13px 'Share Tech Mono', monospace"; ctx.fillText("FLOOR " + run.bestFloor + "/" + lv.floors, VW - 10, 84);
    ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.fillText("SCORE " + run.score.toLocaleString(), VW - 10, 100);
    if (run.combo > 1 && run.t - run.lastKill < 2.5){ ctx.fillStyle = "#F5B93A"; ctx.fillText("x" + run.combo + " COMBO", VW - 10, 114); }
    // progress bar on the right edge
    var pr = run.bestFloor / lv.floors; ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(VW - 5, 100, 3, VH - 200); ctx.fillStyle = WORLDS[lv.world].accent; ctx.fillRect(VW - 5, 100 + (VH - 200) * (1 - pr), 3, (VH - 200) * pr);
    // blocked counter
    var need = starsNeeded(lv.level) === 3 ? 0.85 : 0.6, pct = run.total ? run.kills / run.total : 0, ok = run.total && pct >= need;
    ctx.textAlign = "center"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.fillStyle = ok ? "#34D399" : "#FFB4BC";
    ctx.textAlign = "left"; ctx.fillText("\u2316 BLOCKED " + run.kills + "/" + run.total + " \u00B7 NEED " + Math.round(need * 100) + "%", 10, yc + 16); ctx.textAlign = "center";
    if (run.hurry > 0){ ctx.globalAlpha = Math.min(1, run.hurry) * (0.6 + 0.4 * Math.sin(t * 20)); ctx.fillStyle = "#FF5A6A"; ctx.font = "bold 16px 'Share Tech Mono', monospace"; ctx.fillText("\u25B2 HURRY UP! \u25B2", VW / 2, 168); ctx.globalAlpha = 1; }
    if (run.poison > 0){ ctx.fillStyle = "#4FD1FF"; ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.fillText("POISONED " + Math.ceil(run.poison) + "s \u00B7 coins go to " + run.poisonTo, VW / 2, 132); }
    if (run.banner && !run.verify){ var bT = THREAT[run.banner.k], ba = Math.min(1, run.banner.life * 2) * (0.65 + 0.35 * Math.sin(run.t * 18));
      ctx.globalAlpha = ba; ctx.fillStyle = "rgba(11,18,32,.8)"; ctx.fillRect(VW / 2 - 130, 140, 260, 22); ctx.strokeStyle = bT.color; ctx.lineWidth = 1.5; ctx.strokeRect(VW / 2 - 130, 140, 260, 22);
      ctx.fillStyle = bT.color; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textBaseline = "middle"; ctx.fillText(run.banner.k === "airdrop" ? "AIRDROP \u00B7 REAL OR FAKE?" : "\u26A0 " + (MOVER_NAME[run.banner.k] || bT.name) + " ABOVE", VW / 2, 151.5); ctx.globalAlpha = 1; ctx.textBaseline = "top"; }
    if (lv.level <= 3 && run.foes.some(function(f){ return f.k === "hacker" && f.alive && f.y > run.camY && f.y < run.camY + VH; })){
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 10); ctx.fillStyle = "#FF5A6A"; ctx.font = "bold 14px 'Share Tech Mono', monospace";
      ctx.fillText(coarse ? "HACKER! TAP FIRE" : "HACKER! PRESS F TO FIRE", VW / 2, 190); ctx.globalAlpha = 1; }
    if (lv.level === 1 && run.elapsed < 6){ ctx.fillStyle = "rgba(231,236,245,.85)"; ctx.font = "bold 12px 'Share Tech Mono', monospace";
      ctx.fillText(coarse ? "\u25C0 \u25B6 to run \u00B7 JUMP to climb" : "\u2190 \u2192 run \u00B7 SPACE jump \u00B7 F fire", VW / 2, 210);
      ctx.fillText("Run faster = jump higher!", VW / 2, 226); }
    // address check card
    var sg = run.scanGate;
    if (sg && sg.scan > 0){
      var cw = VW - 16, ch = 108, cx0 = 8, cy0 = 150;
      ctx.fillStyle = "rgba(3,8,16,.35)"; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = "rgba(8,32,43,.96)"; ctx.fillRect(cx0, cy0, cw, ch); ctx.strokeStyle = "#4FD1FF"; ctx.lineWidth = 2; ctx.strokeRect(cx0 + 1, cy0 + 1, cw - 2, ch - 2);
      ctx.fillStyle = "#4FD1FF"; ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText("\u25C9 ADDRESS CHECK \u00B7 CHECK THE MIDDLE", cx0 + 12, cy0 + 15);
      ctx.strokeStyle = "rgba(79,209,255,.3)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx0 + cw - 18, cy0 + 15, 8, 0, 7); ctx.stroke();
      ctx.strokeStyle = "#4FD1FF"; ctx.beginPath(); ctx.arc(cx0 + cw - 18, cy0 + 15, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sg.scan); ctx.stroke();
      [["YOUR WALLET", lv.addr], ["LEFT PLATFORM", sg.left], ["RIGHT PLATFORM", sg.right]].forEach(function(row, i){
        var ry = cy0 + 40 + i * 23, a = row[1];
        ctx.font = "bold 10px 'Share Tech Mono', monospace"; ctx.fillStyle = i ? "#9fb3c8" : "#E7ECF5"; ctx.fillText(row[0], cx0 + 12, ry);
        ctx.font = "bold 13px 'Share Tech Mono', monospace";
        var x1 = cx0 + 140, p1 = "0x" + a.a + " ", w1 = ctx.measureText(p1).width, w2 = ctx.measureText(a.m).width;
        ctx.fillStyle = "#cfe9f5"; ctx.fillText(p1, x1, ry); ctx.fillStyle = "rgba(255,226,122,.16)"; ctx.fillRect(x1 + w1 - 2, ry - 9, w2 + 4, 18);
        ctx.fillStyle = "#FFE27A"; ctx.fillText(a.m, x1 + w1, ry); ctx.fillStyle = "#cfe9f5"; ctx.fillText(" \u2026" + a.z, x1 + w1 + w2, ry);
      });
      ctx.textBaseline = "top";
    }
    if (run.foes.some(function(f){ return f.gate && !f.passed; })){
      ctx.font = "bold 11px 'Share Tech Mono', monospace"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      var parts = [["YOUR WALLET 0x" + lv.addr.a + " ", "#4FD1FF"], [lv.addr.m, "#FFE27A"], [" \u2026" + lv.addr.z + " \u00B7 land on the match", "#4FD1FF"]];
      var tw = parts.reduce(function(a2, q){ return a2 + ctx.measureText(q[0]).width; }, 0), bx = VW / 2 - tw / 2;
      ctx.fillStyle = "rgba(8,32,43,.92)"; ctx.fillRect(bx - 8, VH - 46 - bottomUI, tw + 16, 22); ctx.strokeStyle = "#4FD1FF"; ctx.lineWidth = 1; ctx.strokeRect(bx - 7.5, VH - 45.5 - bottomUI, tw + 15, 21);
      parts.forEach(function(q){ ctx.fillStyle = q[1]; ctx.fillText(q[0], bx, VH - 35 - bottomUI); bx += ctx.measureText(q[0]).width; }); ctx.textBaseline = "top";
    }
    if (run.spam > 0){
      ctx.globalAlpha = Math.min(1, run.spam) * 0.9;
      run.popups.forEach(function(pp){
        var bx = 10 + pp.x * (VW - 180), by = 160 + pp.y * (VH - 300);
        ctx.fillStyle = "#1b1a10"; ctx.fillRect(bx, by, 160, 44); ctx.strokeStyle = "#F5B93A"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, 160, 44);
        ctx.fillStyle = "#F5B93A"; ctx.fillRect(bx, by, 160, 12);
        ctx.fillStyle = "#0B1220"; ctx.font = "bold 8px 'Share Tech Mono', monospace"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText("\u2715  SPAM", bx + 6, by + 6);
        ctx.fillStyle = "#F5B93A"; ctx.font = "bold 12px 'Share Tech Mono', monospace"; ctx.textAlign = "center"; ctx.fillText(pp.s, bx + 80, by + 29);
      });
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "center";
  }

  function paintBackdrop(){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#05080f"; ctx.fillRect(0, 0, cv.width, cv.height); }
  function drawIdle(t){
    var w = Math.min(worldOf(save.maxLevel), 9);
    paintBackdrop();
    var old = run; run = { camY: -t * 30, ground: true, t: t };
    ctx.setTransform(scale, 0, 0, scale, 0, 0); drawTowerBG(w, t);
    ctx.setTransform(scale, 0, 0, scale, offX, 0);
    ctx.fillStyle = "rgba(4,7,14,.45)"; ctx.fillRect(0, 0, VW, VH);
    run = old;
  }

  /* ================= LOOP ================= */
  function frame(ts){
    var dt = Math.min(1 / 30, (ts - lastT) / 1000 || 0); lastT = ts;
    pollPad();
    if (state === "run"){ update(dt); if (state === "run" || state === "win" || state === "lose"){ paintBackdrop(); drawFrame(); } }
    else if (state === "menu"){ idleT += dt; drawIdle(idleT); }
    requestAnimationFrame(frame);
  }

  /* ================= FLOW ================= */
  var currentLevel = 1, gearSel = { heart: false, shield: false, mega: false };

  function worldUnlocked(w){ return save.maxLevel > w * 10; } // a world opens when you clear the last block of the one before
  function starsNeeded(level){ return level > 70 ? 3 : 2; }
  function recordScore(level, score, stars){
    save.best = save.best || {}; save.board = save.board || [];
    if (score > 0){ save.outbox = (save.outbox || []).concat([{ level: level, score: Math.round(score), stars: stars }]).slice(-30); setTimeout(flushOutbox, 300); }
    if (!save.best[level] || score > save.best[level]) save.best[level] = score;
    save.board.push({ n: save.name || "Investigator", s: score, l: level, st: stars, d: Date.now() });
    save.board.sort(function(a, b){ return b.s - a.s; }); save.board = save.board.slice(0, 20);
  }
  function levelPlayable(n){ return n <= save.maxLevel && worldUnlocked(worldOf(n)); }

  function openLevel(n){
    n = Math.max(1, Math.min(TOTAL_LEVELS, n));
    if (!worldUnlocked(worldOf(n))){ toast("Clear block " + (worldOf(n) * 10) + " to enter " + WORLDS[worldOf(n)].name); return; }
    if (n > save.maxLevel){ toast("Clear block " + save.maxLevel + " with " + "\u2605".repeat(starsNeeded(save.maxLevel)) + " first"); return; }
    currentLevel = n; state = "pre";
    var w = worldOf(n), boss = n % 10 === 0;
    $("preWorld").textContent = "// World " + (w + 1) + " \u00B7 " + WORLDS[w].name;
    $("preTitle").textContent = (boss ? "Boss block " : "Block ") + n;
    var L = buildLevel(n);
    $("preGoal").innerHTML = "Climb " + L.floors + " floors to confirm the block. " + L.totalCoins + " coins to grab." + (boss ? " Taller tower, bigger \u20BF reward." : "") +
      threatBrief(L) + scamBrief(L) + newCard(n) + "<br><span class='small'>Hearts: " + Math.min(6, 3 + save.upg.armor + comeback(n)) + (comeback(n) ? " \u00B7 <b style='color:#34D399'>comeback help: " + (function(x){ return x ? "+" + x + " heart" + (x > 1 ? "s" : "") + ", " : ""; })(Math.min(6, 3 + save.upg.armor + comeback(n)) - 3 - save.upg.armor) + "slower tower</b>" : "") + (save.upg.boots ? " \u00B7 double jump on" : "") + "</span>" +
      "<br><span class='small'>Need " + "\u2605".repeat(starsNeeded(n)) + " to unlock the next block.</span>";
    gearSel = { heart: false, shield: false, mega: false, jet: false };
    renderPreGear();
    show("scrPre");
  }
  // every threat, hacker type and scam block, in the order players meet them
  var MOVER_NAME = { spam: "FLYING SPAM", scam: "ROLLING SCAM COIN", ponzi: "BOUNCING PONZI", airdrop: "FAKE AIRDROP", poison: "ADDRESS POISONING" };
  function roadmap(){
    var list = [];
    THREAT_ORDER.forEach(function(k){ if (k !== "hacker") list.push({ at: THREAT[k].from, name: MOVER_NAME[k] || THREAT[k].name, c: THREAT[k].color, tip: THREAT_TIP[k], kind: k === "poison" ? "Phishing" : "Threat" }); });
    Object.keys(HACKERS).forEach(function(k){ list.push({ at: HACKERS[k].from, name: HACKERS[k].tag, c: "#FF5A6A", tip: HACKERS[k].tip, kind: "Hacker" }); });
    SCAMS.forEach(function(x){ list.push({ at: x.from, name: x.id, c: x.c, tip: x.tip, kind: "Scam block" }); });
    return list.sort(function(a, b){ return a.at - b.at; });
  }
  function newCard(n){
    var fresh = roadmap().filter(function(r){ return r.at === n; });
    if (!fresh.length) return "";
    return fresh.map(function(r){
      return "<span class='newthreat' style='border-color:" + r.c + "'><b style='color:" + r.c + "'>NEW " + r.kind.toUpperCase() + ": " + r.name + "</b><br>" + r.tip + "</span>";
    }).join("");
  }
  function threatBrief(L){
    var mixTxt = L.mixers.length ? " &nbsp;<b style='color:#C084FC;font-family:\"Share Tech Mono\",monospace'>MIXER \u00D7" + L.mixers.length + "</b>" : "";
    if (!L.threats.length) return mixTxt ? "<br><span class='small'>In this block:</span>" + mixTxt :  "<br><span class='small'>No threats in this block. Warm up!</span>";
    var cnt = {}; L.threats.forEach(function(t){ cnt[t.k] = (cnt[t.k] || 0) + 1; });
    return "<br><span class='small'>Threats in this block:</span> " + THREAT_ORDER.filter(function(k){ return cnt[k]; }).map(function(k){
      var T = THREAT[k]; if (k === "airdrop") return "<b style='color:" + T.color + ";font-family:\"Share Tech Mono\",monospace;letter-spacing:.06em'>AIRDROP \u00D7" + cnt[k] + " (real or fake?)</b>"; return "<b style='color:" + T.color + ";font-family:\"Share Tech Mono\",monospace;letter-spacing:.06em'>" + (k === "poison" ? "POISON GATE" : MOVER_NAME[k] || T.name) + " \u00D7" + cnt[k] + "</b>"; }).join(" &nbsp;") + mixTxt;
  }
  function scamBrief(L){
    if (!L.obs.length) return "";
    var cnt = {}; L.obs.forEach(function(o){ cnt[o.lab] = (cnt[o.lab] || 0) + 1; });
    return "<br><span class='small'>Scam blocks to shoot:</span> " + SCAMS.filter(function(x){ return cnt[x.id]; }).map(function(x){
      return "<b style='color:" + x.c + ";font-family:\"Share Tech Mono\",monospace;letter-spacing:.06em'>" + x.id + " \u00D7" + cnt[x.id] + "</b>"; }).join(" &nbsp;");
  }
  function renderPreGear(){
    var html = ["heart", "shield", "mega", "jet"].map(function(id){
      var g = GEAR.filter(function(x){ return x.id === id; })[0], own = save.gear[id];
      return '<button class="tab' + (gearSel[id] ? " on" : "") + '" data-gear="' + id + '" type="button"' + (own ? "" : " disabled") + '>' +
        (gearSel[id] ? "\u2714 " : "") + g.name + " \u00D7" + own + "</button>";
    }).join("");
    $("preGear").innerHTML = '<span class="small" style="width:100%">Use gear on this run:</span>' + html;
  }
  $("preGear").addEventListener("click", function(e){ var b = e.target.closest("[data-gear]"); if (!b || b.disabled) return; gearSel[b.dataset.gear] = !gearSel[b.dataset.gear]; renderPreGear(); });

  function startRun(){
    ["heart", "shield", "mega", "jet"].forEach(function(id){ if (gearSel[id] && save.gear[id] > 0) save.gear[id]--; else gearSel[id] = false; });
    persist();
    newRun(currentLevel, gearSel); keyL = keyR = padL = padR = false;
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    state = "run"; show(null); lastT = performance.now();
  }

  function rewardFor(level, stars){
    var mult = 1 + 0.25 * (stars - 1), boss = level % 10 === 0;
    return {
      trx: Math.round((3 + level * 0.2) * mult),
      sol: Math.round((2 + level * 0.14) * mult),
      eth: Math.round((1 + level * 0.07) * mult),
      btc: (level % 5 === 0 ? 1 : 0) + (boss ? 2 : 0)
    };
  }

  function win(){
    state = "win"; sfx.win();
    var share = lv.totalCoins ? run.taken / lv.totalCoins : 1, block = run.total ? run.kills / run.total : 1;
    var stars = block >= 0.85 && share >= 0.6 ? 3 : block >= 0.6 ? 2 : 1, need = starsNeeded(lv.level);
    run.score += stars * 500 + Math.max(0, run.hearts - run.extra) * 100; // comeback hearts don't score
    recordScore(lv.level, run.score, stars);
    var bonus = rewardFor(lv.level, stars), total = {};
    COIN_KEYS.forEach(function(k){ total[k] = run.got[k] + bonus[k]; save.coins[k] += total[k]; });
    save.stars[lv.level] = Math.max(save.stars[lv.level] || 0, stars);
    var next = Math.min(TOTAL_LEVELS, lv.level + 1);
    var passed = stars >= need;
    if (passed && save.fails) delete save.fails[lv.level];
    if (lv.level < TOTAL_LEVELS && passed) save.maxLevel = Math.max(save.maxLevel, next);
    persist();
    $("winLab").textContent = lv.level === TOTAL_LEVELS ? "// Final block confirmed" : "// Block " + lv.level + " confirmed";
    $("winTitle").textContent = !passed ? "Security check failed" : lv.level === TOTAL_LEVELS ? "You mined all 100 blocks!" : (lv.boss ? "Boss block cleared" : "Level complete");
    $("winStats").innerHTML = "Threats blocked: <b>" + run.kills + "/" + run.total + "</b> (" + Math.round(block * 100) + "%) \u00B7 Coins: <b>" + Math.round(share * 100) + "%</b> \u00B7 Score: <b>" + run.score.toLocaleString() + "</b>";
    $("winStars").innerHTML = [1, 2, 3].map(function(i){ return i <= stars ? "\u2605" : '<span class="off">\u2605</span>'; }).join("");
    $("winCoins").innerHTML = COIN_KEYS.filter(function(k){ return total[k]; }).map(function(k){ return chip(k, "+" + total[k]); }).join("");
    var nb = $("wNext");
    nb.dataset.retry = "";
    if (!passed){ nb.style.display = ""; nb.innerHTML = "Try again &#9654;"; nb.dataset.retry = "1";
      $("winNote").textContent = "You need " + "\u2605".repeat(need) + " to unlock the next block. " + (need === 3 ? "Block 85% of threats and grab 60% of the coins." : "Fire nodes and block at least 60% of the threats."); }
    else if (lv.level >= TOTAL_LEVELS){ nb.style.display = "none"; $("winNote").textContent = "That's the whole chain. Replay any level to collect more stars."; }
    else {
      nb.style.display = "";
      var nw = worldOf(next);
      nb.innerHTML = (nw !== lv.world ? "Enter " + WORLDS[nw].name : "Next level") + " &#9654;";
      $("winNote").textContent = stars < 3 ? "For \u2605\u2605\u2605: block 85% of threats and grab 60% of the coins." + (next > 70 ? " From block 71 you need \u2605\u2605\u2605 to move on." : "") : "";
    }
    show("scrWin");
  }

  function lose(){
    state = "lose"; sfx.lose();
    // keep half of what was collected, so a failed run still feels worth it
    var kept = {};
    COIN_KEYS.forEach(function(k){ kept[k] = Math.floor(run.got[k] / 2); save.coins[k] += kept[k]; });
    if (!run.revived && !run.btcLives && !run.faucet) recordScore(lv.level, run.score, 0);
    if (!run.failCounted){ run.failCounted = true; if (!save.fails) save.fails = {}; save.fails[lv.level] = (save.fails[lv.level] || 0) + 1; }
    persist();
    $("loseText").textContent = "You reached floor " + run.bestFloor + " of " + lv.floors + " in block " + lv.level + ". You keep half the coins you grabbed:";
    $("loseCoins").innerHTML = COIN_KEYS.filter(function(k){ return kept[k]; }).map(function(k){ return chip(k, "+" + kept[k]); }).join("") || '<span class="small">No coins this time.</span>';
    var bb2 = $("lBtc"), cost = run.btcLives + 1;
    bb2.dataset.cost = cost; bb2.disabled = run.btcLives >= 2 || save.coins.btc < cost;
    bb2.innerHTML = run.btcLives >= 2 ? "No more \u20BF lives" : "Extra life: " + cost + " \u20BF (1 heart)";
    // no BTC at all? the faucet gives one free life per climb
    var free = save.coins.btc < 1 && !run.faucet && run.btcLives < 2;
    if (free){ bb2.disabled = false; bb2.dataset.cost = 0; bb2.textContent = "Free life from the faucet (1 heart)"; }
    var cb = comeback(lv.level);
    $("loseHelp").textContent = cb ? "Comeback help is on: your next climb of this block starts with +" + cb + " heart" + (cb > 1 ? "s" : "") + " and a slower tower." : "Climbing is always free. Fail this block twice and the next climb gets an extra heart.";
    $("lRevive").style.display = "none";
    run.kept = kept;
    show("scrLose");
  }
  function revive(){
    if (!(save.gear.revive > 0) || run.revived) return; // kept for old saves; the revive chip is no longer sold
    save.gear.revive--;
    COIN_KEYS.forEach(function(k){ save.coins[k] -= run.kept[k]; }); // coins are banked again at the end of the run
    persist();
    run.revived = true; run.hearts = 1; respawn(); run.elapsed = Math.max(1.5, run.elapsed - 8);
    state = "run"; show(null); lastT = performance.now();
  }

  function btcLife(){
    if (state !== "lose") return;
    var cost = run.btcLives + 1;
    if (save.coins.btc < 1 && !run.faucet && run.btcLives < 2) run.faucet = true;
    else { if (run.btcLives >= 2 || save.coins.btc < cost) return; save.coins.btc -= cost; run.btcLives++; }
    COIN_KEYS.forEach(function(k){ save.coins[k] -= run.kept[k]; });
    persist(); renderWallet();
    run.hearts = 1; respawn(); run.elapsed = Math.max(1.5, run.elapsed - 8);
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
      var newHere = roadmap().filter(function(r){ return r.at > w * 10 && r.at <= w * 10 + 10; });
      if (newHere.length) html += '<div class="newhere">New here: ' + newHere.map(function(r){ return '<b style="color:' + r.c + '">' + r.name + '</b> <i>' + r.at + '</i>'; }).join(" \u00B7 ") + '</div>';
      if (!unlocked){
        html += '<div class="gate"><span>Locked \u00B7 clear block ' + (w * 10) + ' with ' + "\u2605".repeat(starsNeeded(w * 10)) + ' to enter</span></div>';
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
    var seenTo = save.maxLevel, nextShown = 0;
    $("roadmap").innerHTML = roadmap().map(function(r){
      var met = r.at <= seenTo, isNext = !met && nextShown++ < 3;
      return "<span class='rm" + (met ? " met" : isNext ? " soon" : "") + "' title='" + r.tip.replace(/'/g, "&#39;") + "'><i>" + r.at + "</i><b style='color:" + (met || isNext ? r.c : "") + "'>" + r.name + "</b></span>";
    }).join("");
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
      }).join("") + PACKS.map(function(pk){
        var can = save.coins[pk.coin] >= pk.price;
        return '<div class="item"><b>' + pk.name + '</b><span class="lvl" style="color:var(--mint)">PACK</span><p>' + pk.desc + '</p>' + priceChip(pk.coin, pk.price) +
          '<button class="btn' + (can ? " primary" : "") + '" data-buy-pack="' + pk.id + '" type="button"' + (can ? "" : " disabled") + '>Buy pack</button></div>';
      }).join("");
    } else if (shopTab === "looks"){
      var sec = function(kind, title, list){
        return '<div class="wsec" style="grid-column:1/-1;font-family:\'Share Tech Mono\',monospace;letter-spacing:.14em;color:var(--mint);font-size:12px;margin-top:6px">// ' + title + '</div>' + list.map(function(it){
          var on = save[kind] === it.id, own = owns(kind, it.id), earned = it.need && (save.stars[it.need] || 0) > 0;
          var can = own || (it.price && save.coins[it.coin] >= it.price) || earned;
          var btn = on ? "Using" : own ? "Use" : it.price ? "Buy" : earned ? "Claim" : "Locked";
          var price = own ? '<span class="lvl" style="color:var(--mint)">' + (on ? "IN USE" : "OWNED") + '</span>' : it.price ? priceChip(it.coin, it.price) : '<span class="lvl">' + it.how.toUpperCase() + '</span>';
          return '<div class="item"><canvas class="cos" data-prev="' + kind + ':' + it.id + '" width="120" height="110"></canvas><b>' + it.name + '</b>' + price +
            '<button class="btn' + (can && !on ? " primary" : "") + '" data-ward="' + kind + ':' + it.id + '" type="button"' + (can && !on ? "" : " disabled") + '>' + btn + '</button></div>';
        }).join("");
      };
      html = '<div class="wsec" style="grid-column:1/-1;font-family:\'Share Tech Mono\',monospace;letter-spacing:.14em;color:var(--mint);font-size:12px">// OUTFITS</div>' + COSTUMES.map(function(c){
        var own = save.owned.indexOf(c.id) >= 0, on = save.costume === c.id, earned = c.need && save.maxLevel > c.need;
        var price = c.price ? priceChip(c.coin, c.price) : '<span class="lvl">' + c.how.toUpperCase() + '</span>';
        var can = own || (c.price && save.coins[c.coin] >= c.price) || earned;
        var btn = on ? "Wearing" : own ? "Wear" : c.price ? "Buy" : earned ? "Claim" : "Locked";
        return '<div class="item"><canvas class="cos" data-cos="' + c.id + '" width="120" height="110" style="width:60px;height:55px;display:block;margin:0 auto 6px"></canvas><b>' + c.name + '</b>' +
          (own ? '<span class="lvl" style="color:var(--mint)">' + (on ? "WEARING" : "OWNED") + '</span>' : price) +
          '<button class="btn' + (can && !on ? " primary" : "") + '" data-cos-btn="' + c.id + '" type="button"' + (can && !on ? "" : " disabled") + '>' + btn + '</button></div>';
      }).join("") + sec("hat", "HATS", HATS) + sec("acc", "ACCESSORIES", ACCS) + sec("pet", "PETS", PETS);
    } else if (false){
      for (var w = 1; w < 10; w++){
        var unlocked = worldUnlocked(w), next = false, can = false;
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
      var mainCtx = ctx, oldRun = run, pv = (cv2.dataset.prev || "").split(":");
      ctx = cv2.getContext("2d"); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 120, 110); ctx.scale(1.4, 1.4);
      run = { ground: true };
      if (pv[0] === "pet"){ if (pv[1] === "none") { ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.font = "20px sans-serif"; ctx.textAlign = "center"; ctx.fillText("\u2205", 43, 45); } else drawPet(pv[1], 40, pv[1] === "owl" || pv[1] === "drone" || pv[1] === "phoenix" ? 105 : 62, 0.4, 1.8); }
      else if (pv[0] === "hat") drawRobot(43, 74, 0.3, false, false, null, pv[1], "none");
      else if (pv[0] === "acc") drawRobot(43, 74, 0.3, false, false, null, null, pv[1]);
      else { var C = COSTUMES.filter(function(c){ return c.id === cv2.dataset.cos; })[0]; drawRobot(43, 74, 0.3, false, false, C); }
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
    } else if (b.dataset.buyPack){
      var pk = PACKS.filter(function(x){ return x.id === b.dataset.buyPack; })[0];
      if (save.coins[pk.coin] >= pk.price){ save.coins[pk.coin] -= pk.price; Object.keys(pk.gives).forEach(function(k){ save.gear[k] = Math.min(GEAR_MAX, (save.gear[k] || 0) + pk.gives[k]); }); persist(); beep(880, .1, "triangle", .05); toast(pk.name + " added"); }
    } else if (b.dataset.buyWorld){ unlockWorld(+b.dataset.buyWorld); }
    else if (b.dataset.ward){
      var pr = b.dataset.ward.split(":"), it = WARD[pr[0]].filter(function(x){ return x.id === pr[1]; })[0], own = owns(pr[0], it.id);
      if (!own && it.price && save.coins[it.coin] >= it.price){ save.coins[it.coin] -= it.price; save.owned.push(pr[0] + ":" + it.id); own = true; toast(it.name + " unlocked"); }
      else if (!own && it.need && (save.stars[it.need] || 0) > 0){ save.owned.push(pr[0] + ":" + it.id); own = true; toast(it.name + " unlocked"); }
      if (own){ save[pr[0]] = it.id; beep(880, .1, "triangle", .05); }
      persist(); renderWallet();
    }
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
  $("bPlay").addEventListener("click", function(){ openLevel(save.maxLevel); });
  $("bMap").addEventListener("click", openMap);
  $("bShop").addEventListener("click", function(){ openShop("upg", "title"); });
  $("bHelp").addEventListener("click", function(){ show("scrHelp"); });
  $("bBoard").addEventListener("click", function(){ renderBoard(); show("scrBoard"); });
  $("pName").value = save.name || "";
  $("pName").addEventListener("input", function(){ save.name = $("pName").value.trim().slice(0, 16); persist(); });
  /* ---- worldwide board ---- */
  function playerId(){
    if (!save.pid){
      save.pid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
        "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c){ var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
      persist();
    }
    return save.pid;
  }
  function publicName(){ return (save.name || "").trim() || ("Investigator " + playerId().slice(0, 4).toUpperCase()); }
  function api(path, body){
    var ctl = window.AbortController ? new AbortController() : null, tm = ctl ? setTimeout(function(){ ctl.abort(); }, 8000) : null;
    var h = { "apikey": ONLINE.key, "Content-Type": "application/json", "Prefer": "return=minimal" };
    if (/^eyJ/.test(ONLINE.key)) h.Authorization = "Bearer " + ONLINE.key; // older-style anon keys
    return fetch(ONLINE.url.replace(/\/$/, "") + "/rest/v1/" + path, { method: "POST", headers: h, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
      .then(function(r){ if (tm) clearTimeout(tm); return r; }, function(e){ if (tm) clearTimeout(tm); throw e; });
  }
  var sending = false;
  function flushOutbox(){
    if (!ONLINE.url || sending || !save.outbox || !save.outbox.length) return;
    sending = true;
    var it = save.outbox[0];
    api("runs", { player: playerId(), name: publicName(), level: it.level, score: Math.min(it.score, 5000 + it.level * 500), stars: it.stars })
      .then(function(r){ return r.text().then(function(t){ return { ok: r.ok, status: r.status, text: t }; }); })
      .then(function(r){
        sending = false;
        if (/slow down/.test(r.text)){ setTimeout(flushOutbox, 6000); return; }               // too quick: try again shortly
        if (r.ok || r.status === 400 || r.status === 409 || r.status === 422){                // sent, or bad data the server will never take
          save.outbox.shift(); persist();
          if (save.outbox.length) setTimeout(flushOutbox, 6000);
        }                                                                                     // anything else (offline, server down): keep it for later
      }, function(){ sending = false; });
  }
  var boardTab = "all", boardBlock = 1;
  function boardRows(rows, kind){
    if (!rows.length) return '<p class="small">No scores yet. Be the first on the board!</p>';
    var head = kind === "block" ? '<tr><th>#</th><th>Name</th><th class="r">Score</th><th>Stars</th></tr>'
      : '<tr><th>#</th><th>Name</th><th class="r">Total score</th><th class="r">Best run</th><th class="r">Top block</th><th class="r">&#9733;</th></tr>';
    var body = rows.map(function(r, i){
      var gap = i > 0 && r.is_me && r.rank > (kind === "block" ? 10 : 10) && !rows[i - 1].is_me ? '<tr class="gap"><td colspan="6">&middot; &middot; &middot;</td></tr>' : "";
      var medal = r.rank === 1 ? "#F5B93A" : r.rank === 2 ? "#cbd5e1" : r.rank === 3 ? "#d4915a" : "";
      return gap + '<tr class="' + (r.is_me ? "me" : "") + '"><td' + (medal ? ' style="color:' + medal + ';font-weight:700"' : "") + '>' + r.rank + '</td><td>' + esc(r.name) + (r.is_me ? ' <span class="you">YOU</span>' : "") + '</td>' +
        (kind === "block" ? '<td class="r"><b>' + Number(r.score).toLocaleString() + '</b></td><td style="color:#F5B93A">' + "\u2605".repeat(r.stars) + '</td>'
          : '<td class="r"><b>' + Number(r.total).toLocaleString() + '</b></td><td class="r">' + Number(r.best_run).toLocaleString() + '</td><td class="r">' + (r.top_block || "\u2013") + '</td><td class="r" style="color:#F5B93A">' + r.stars + '</td>') + '</tr>';
    }).join("");
    return '<table class="lbt">' + head + body + '</table>';
  }
  function renderBoard(){
    var tabs = [["all", "All time"], ["week", "This week"], ["block", "By block"], ["device", "This device"]];
    if (!ONLINE.url) tabs = [["device", "This device"]], boardTab = "device";
    $("boardTabs").innerHTML = tabs.map(function(t){ return '<button class="tab' + (boardTab === t[0] ? " on" : "") + '" data-bt="' + t[0] + '" type="button">' + t[1] + '</button>'; }).join("");
    $("boardNote").innerHTML = boardTab === "device" ? "Your best runs on this device." :
      boardTab === "week" ? "Resets every Monday at 12:00 am IST. Total = your best score on each block this week, added up." :
      boardTab === "block" ? "Each investigator's best run on this block." :
      "Total = your best score on each block, added up. Best run = your highest single climb.";
    if (boardTab === "device") return renderDeviceBoard();
    var box = $("boardList"), pick = "";
    if (boardTab === "block"){
      var opts = ""; for (var n = 1; n <= TOTAL_LEVELS; n++) opts += '<option value="' + n + '"' + (n === boardBlock ? " selected" : "") + '>Block ' + n + '</option>';
      pick = '<div style="margin:2px 0 10px"><select id="boardSel" class="sel">' + opts + '</select></div>';
    }
    box.innerHTML = pick + '<p class="small">Loading the worldwide board&hellip;</p>';
    var mine = playerId(), want = boardTab + boardBlock;
    flushOutbox();
    var call = boardTab === "block" ? api("rpc/block_board", { lvl: boardBlock, me: mine }) : api("rpc/board", { kind: boardTab, me: mine });
    call.then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(rows){ if (boardTab + boardBlock !== want) return; box.innerHTML = pick + boardRows(rows || [], boardTab === "block" ? "block" : "all"); })
      .catch(function(){ if (boardTab + boardBlock !== want) return; box.innerHTML = pick + '<p class="small" style="color:#FCA5A5">Couldn\'t reach the worldwide board. Check your connection and try again, or look at This device.</p>'; });
  }
  $("boardTabs").addEventListener("click", function(e){ var b = e.target.closest("[data-bt]"); if (!b) return; boardTab = b.dataset.bt; renderBoard(); });
  $("boardList").addEventListener("change", function(e){ if (e.target.id === "boardSel"){ boardBlock = +e.target.value; renderBoard(); } });
  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function renderDeviceBoard(){
    var b = save.board || [], rows = b.slice(0, 10).map(function(r, i){
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.n) + '</td><td style="text-align:right"><b>' + r.s.toLocaleString() + '</b></td><td>Block ' + r.l + '</td><td style="color:#F5B93A">' + "\u2605".repeat(r.st) + '</td></tr>'; }).join("");
    var best = Object.keys(save.best || {}).map(Number).sort(function(a, c){ return a - c; }).map(function(l){ return '<span class="chip" style="margin:3px">B' + l + ' \u00B7 ' + save.best[l].toLocaleString() + '</span>'; }).join("");
    $("boardList").innerHTML = (rows ? '<table style="width:100%;border-collapse:collapse;font-family:\'Share Tech Mono\',monospace;font-size:13px"><tr style="color:var(--muted);text-align:left"><th>#</th><th>Name</th><th style="text-align:right">Score</th><th>Block</th><th>Stars</th></tr>' + rows + '</table>' : '<p class="small">No runs yet. Go confirm some blocks!</p>') +
      (best ? '<p class="small" style="margin-top:12px">Your best score on each block:</p><div>' + best + '</div>' : "");
  }
  $("mShop").addEventListener("click", function(){ openShop("upg", "map"); });
  $("preGo").addEventListener("click", startRun);
  $("preShop").addEventListener("click", function(){ openShop("gear", "pre"); });
  $("pResume").addEventListener("click", resume);
  $("pRetry").addEventListener("click", function(){ openLevel(lv.level); });
  $("pQuit").addEventListener("click", openMap);
  $("pSound").addEventListener("click", function(){ save.sound = !save.sound; persist(); $("pSound").textContent = "Sound: " + (save.sound ? "on" : "off"); });
  $("pauseBtn").addEventListener("click", pause);
  $("wNext").addEventListener("click", function(){ if ($("wNext").dataset.retry) openLevel(lv.level); else openLevel(lv.level + 1); });
  $("wShop").addEventListener("click", function(){ openShop("upg", "map"); });
  $("wRetry").addEventListener("click", function(){ openLevel(lv.level); });
  $("lRevive").addEventListener("click", revive);
  $("lBtc").addEventListener("click", btcLife);
  $("lRetry").addEventListener("click", function(){ openLevel(lv.level); });
  $("lShop").addEventListener("click", function(){ openShop("gear", "map"); });
  document.querySelectorAll("[data-go]").forEach(function(b){ b.addEventListener("click", function(){ var g = b.dataset.go; if (g === "map") openMap(); else { state = "menu"; show("scrTitle"); } }); });

  /* ---- bug reports: a small form, emailed to the site's inbox through Web3Forms (no mail app needed; the key is public by design) ---- */
  var BUG_URL = "https://api.web3forms.com/submit", BUG_KEY = "4c0bf14f-b48c-4756-8bdf-78cf8f7edcf7", bugFrom = null, bugBusy = false, bugLast = 0;
  function browserName(){
    var u = navigator.userAgent || "", m;
    if (/PlayStation/i.test(u)){ m = /PlayStation (\d)/i.exec(u); return "PlayStation" + (m ? " " + m[1] : "") + " browser"; }
    var os = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /CrOS/.test(u) ? "ChromeOS" : /Linux/.test(u) ? "Linux" : "";
    var list = [["Edge", /Edg(?:e|A|iOS)?\/(\d+)/], ["Opera", /OPR\/(\d+)/], ["Samsung Internet", /SamsungBrowser\/(\d+)/], ["Firefox", /(?:Firefox|FxiOS)\/(\d+)/], ["Chrome", /(?:Chrome|CriOS)\/(\d+)/], ["Safari", /Version\/(\d+).*Safari/]];
    for (var i = 0; i < list.length; i++){ m = list[i][1].exec(u); if (m) return list[i][0] + " " + m[1] + (os ? " on " + os : ""); }
    return os || "Unknown";
  }
  function bugStatus(t, kind){ $("bugStatus").textContent = t; $("bugStatus").className = "bug-status" + (kind ? " " + kind : ""); }
  function openBug(){
    var pre = state === "pre";
    bugFrom = { state: state, screen: pre ? "scrPre" : "scrTitle" };
    state = "bug";
    $("bugBlock").value = pre ? currentLevel : "";
    $("bugBrowser").value = browserName();
    bugStatus(""); show("scrBug");
  }
  function closeBug(){ var f = bugFrom || { state: "menu", screen: "scrTitle" }; bugFrom = null; state = f.state; show(f.screen); }
  document.querySelectorAll("[data-bug]").forEach(function(b){ b.addEventListener("click", openBug); });
  $("bugBack").addEventListener("click", closeBug);
  $("bugForm").addEventListener("submit", function(e){
    e.preventDefault();
    if (bugBusy) return;
    var msg = $("bugMsg").value.trim(), blk = $("bugBlock").value.trim(), br = $("bugBrowser").value.trim() || browserName();
    if (msg.length < 3){ bugStatus("Tell us what went wrong first.", "err"); $("bugMsg").focus(); return; }
    if (blk && !(+blk >= 1 && +blk <= TOTAL_LEVELS && +blk % 1 === 0)){ bugStatus("Block number should be between 1 and " + TOTAL_LEVELS + ".", "err"); $("bugBlock").focus(); return; }
    if (Date.now() - bugLast < 30000){ bugStatus("You just sent one. Wait a moment before sending another.", "err"); return; }
    bugBusy = true; $("bugSend").disabled = true; bugStatus("Sending\u2026");
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function(){ if (ctl) ctl.abort(); }, 15000);
    fetch(BUG_URL, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify({ access_key: BUG_KEY, from_name: "Blockchain Climber", subject: "Blockchain Climber bug" + (blk ? ": Block " + blk : ""), "What went wrong": msg, "Block number": blk || "Not given", "Browser": br }) })
      .then(function(r){ return r.json().then(function(j){ if (!r.ok || String(j.success) !== "true") throw new Error(j.message || r.status); }); })
      .then(function(){ bugLast = Date.now(); $("bugMsg").value = ""; bugStatus("Sent. Thanks for the report!", "ok"); })
      .catch(function(){ bugStatus("That didn't send. Try again, or write to the email below.", "err"); })
      .then(function(){ clearTimeout(tm); bugBusy = false; $("bugSend").disabled = false; });
  });

  document.addEventListener("keydown", function(e){
    var k = e.key;
    if (state === "bug"){ if (k === "Escape") closeBug(); return; }
    if (state === "run"){
      if (k === "ArrowLeft" || k === "a" || k === "A"){ e.preventDefault(); keyL = true; }
      else if (k === "ArrowRight" || k === "d" || k === "D"){ e.preventDefault(); keyR = true; }
      else if (k === " " || k === "ArrowUp" || k === "w" || k === "W"){ e.preventDefault(); if (!e.repeat) jump(); }
      else if (k === "ArrowDown" || k === "s" || k === "S"){ e.preventDefault(); slide(); }
      else if (k === "f" || k === "F" || k === "x" || k === "X" || k === "k" || k === "K" || k === "Enter"){ e.preventDefault(); pressShoot(); }
      else if (PAD_KEYS[k]){ e.preventDefault(); PAD_KEYS[k](e); }
      else if (k === "p" || k === "P" || k === "Escape"){ pause(); }
    } else if (state === "pause" && (k === "p" || k === "P" || k === "Escape")) resume();
    else if (state === "pre" && (k === "Enter" || k === " ")){ e.preventDefault(); startRun(); }
  });
  document.addEventListener("keyup", function(e){
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") keyL = false;
    if (k === "ArrowRight" || k === "d" || k === "D") keyR = false;
  });
  cv.addEventListener("pointerdown", function(e){ if (state === "run" && e.pointerType === "mouse") jump(); });

  /* ---- controllers ----
     PS5 browser: the console keeps the controller for itself, so a page only gets the D-pad (as arrow keys)
     and Cross (X) as a click. There, X fires, and nothing a click lands on during a climb can steal it.
     Everywhere else a connected controller is read every frame through the standard gamepad mapping. */
  var IS_PS5 = /PlayStation/i.test(navigator.userAgent || "");
  var lastShotPress = 0, sawDown = false;
  function pressShoot(){ var t = performance.now(); if (t - lastShotPress < 120) return; lastShotPress = t; shoot(); }
  var PAD_KEYS = { // console browsers that turn controller buttons into key names
    GamepadA: function(e){ if (!e.repeat) jump(); }, GamepadX: pressShoot, GamepadRightTrigger: pressShoot, GamepadRightShoulder: pressShoot,
    GamepadB: slide, GamepadMenu: pause, GamepadDPadUp: function(e){ if (!e.repeat) jump(); }, GamepadDPadDown: slide
  };
  if (IS_PS5){
    document.body.classList.add("ps5");
    ["pointerdown", "mousedown", "click"].forEach(function(type){
      document.addEventListener(type, function(e){
        if (state !== "run") return;
        if (e.target && e.target.closest && e.target.closest("#pauseBtn")) return;
        e.preventDefault(); e.stopPropagation();
        if (type === "click"){ if (!sawDown) pressShoot(); sawDown = false; } // click alone (no down event) still fires
        else { sawDown = true; pressShoot(); }
      }, true);
    });
  }
  var padPrev = [];
  function pollPad(){
    if (!navigator.getGamepads) return;
    var pads; try { pads = navigator.getGamepads(); } catch (err){ return; }
    var p = null;
    for (var i = 0; i < (pads ? pads.length : 0); i++){ if (pads[i] && pads[i].connected){ p = pads[i]; break; } }
    if (!p){ padL = padR = false; padPrev = []; return; }
    var b = function(n){ var x = p.buttons[n]; return !!(x && (x.pressed || x.value > 0.5)); };
    // 0 Cross, 1 Circle, 2 Square, 3 R1, 4 R2, 5 Options, 6 D-pad up, 7 D-pad down
    var now = [b(0), b(1), b(2), b(5), b(7), b(9), b(12), b(13)];
    var edge = function(n){ return now[n] && !padPrev[n]; };
    if (state === "run"){
      var ax = p.axes && p.axes.length ? p.axes[0] : 0;
      padL = b(14) || ax < -0.4; padR = b(15) || ax > 0.4;
      if (edge(0) || edge(6)) jump();
      if (edge(2) || edge(3) || edge(4)) pressShoot();
      if (edge(1) || edge(7)) slide();
      if (edge(5)) pause();
    } else {
      padL = padR = false;
      if (state === "pause" && edge(5)) resume();
      else if (state === "pre" && edge(0)) startRun();
    }
    padPrev = now;
  }
  function hold(id, on, off){ var b = $(id); b.addEventListener("pointerdown", function(e){ e.preventDefault(); on(); b.setPointerCapture && b.setPointerCapture(e.pointerId); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function(ev){ b.addEventListener(ev, function(){ if (off) off(); }); }); }
  hold("tLeft", function(){ keyL = true; }, function(){ keyL = false; });
  hold("tRight", function(){ keyR = true; }, function(){ keyR = false; });
  hold("tDown", slide);
  hold("tJump", jump);
  hold("tShoot", shoot);
  document.addEventListener("visibilitychange", function(){ if (document.hidden) pause(); });
  if (window.matchMedia && matchMedia("(pointer: coarse)").matches) document.body.classList.add("coarse");

  // small read-only hook used for automated play-testing
  window.__BR = { build: buildLevel, scams: SCAMS, threatDef: THREAT, state: function(){ return state; }, run: function(){ return run; }, level: function(){ return lv; }, jump: jump, slide: slide, shoot: shoot, move: move, save: function(){ return save; }, open: openLevel, start: startRun };

  renderWallet(); resize(); requestAnimationFrame(frame);
  setTimeout(flushOutbox, 2500);
  if (freshStart) setTimeout(function(){ toast("New climbing version: everyone starts fresh!"); }, 600);
})();
