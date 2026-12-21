/* JalalOnChain: homepage game card animation (Blockchain Climber).
   The investigator climbs, grabs coins, shoots down an EXPLOIT TX and exposes a Script Kiddie. */

(function(){
  "use strict";
  var MONO = "'Share Tech Mono', 'IBM Plex Mono', monospace";
  var COIN = { btc:{sym:"\u20BF",color:"#F5B93A"}, eth:{sym:"ETH",color:"#9AA3FF"}, sol:{sym:"SOL",color:"#3EE8B5"}, trx:{sym:"TRX",color:"#FF5A6A"} };
  var KEYS = ["btc","eth","sol","trx"];
  var DET = { main:"#3b4a63", dark:"#2c384d", trim:"#34D399" };

  function rr(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // The game's investigator robot (detective coat + fedora). Feet at (x, y).
  // o: { s scale, face 1|-1, air, run, shoot, eye (-1..1), hatLift, flash }
  function robot(c, x, y, t, o){
    o = o || {}; var s = o.s || 1, C = DET;
    c.save(); c.translate(x, y); c.scale((o.face || 1) * s, s);
    var r2 = o.run ? Math.sin(t * 18) : 0;
    c.strokeStyle = "#8fa0bd"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath();
    if (o.air){ c.moveTo(-6, -12); c.lineTo(-10, -4); c.moveTo(6, -12); c.lineTo(10, -6); }
    else { c.moveTo(-5, -12); c.lineTo(-5 + r2 * 7, -2); c.moveTo(5, -12); c.lineTo(5 - r2 * 7, -2); }
    c.stroke();
    c.fillStyle = C.main; rr(c, -15, -44, 30, 34, 6); c.fill();
    c.fillStyle = C.dark; c.beginPath(); c.moveTo(-15, -14); c.lineTo(-17, -9); c.lineTo(17, -9); c.lineTo(15, -14); c.fill();
    c.fillStyle = "#cfd8e8"; c.beginPath(); c.moveTo(-5, -44); c.lineTo(0, -34); c.lineTo(5, -44); c.fill();
    c.strokeStyle = "#566683"; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -44); c.lineTo(-2, -30); c.moveTo(9, -44); c.lineTo(2, -30); c.stroke();
    c.fillStyle = "#1f2a3d"; c.fillRect(-15, -22, 30, 4); c.fillStyle = "#F5B93A"; c.fillRect(-2, -22, 4, 4);
    c.fillStyle = C.trim; c.font = "bold 7px " + MONO; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("JOC", 0, -27);
    // head + visor
    c.fillStyle = "#e3e9f4"; rr(c, -12, -58, 24, 16, 5); c.fill();
    c.fillStyle = "#0B1220"; rr(c, -8, -54, 18, 8, 3); c.fill();
    var ex = 1 + (o.eye || 0) * 7; ex = Math.max(-7, Math.min(3, ex));
    if (!o.blink){ c.save(); c.shadowColor = "#34D399"; c.shadowBlur = 6; c.fillStyle = "#34D399"; c.fillRect(ex, -52, 6, 4); c.restore(); }
    else { c.fillStyle = "#34D399"; c.fillRect(ex, -50.5, 6, 1); }
    // fedora
    c.save(); c.translate(0, -58 - (o.hatLift || 0)); if (o.hatLift) c.rotate(-o.hatLift * 0.04);
    c.fillStyle = C.dark; c.beginPath(); c.ellipse(0, 0, 17, 3.5, 0, 0, 7); c.fill(); rr(c, -10, -10, 20, 11, 4); c.fill();
    c.fillStyle = C.trim; c.fillRect(-10, -3, 20, 2.5); c.restore();
    // arm
    c.strokeStyle = "#8fa0bd"; c.lineWidth = 4; c.beginPath();
    if (o.shoot != null){
      c.moveTo(8, -36); c.lineTo(20, -33); c.stroke();
      c.fillStyle = "#1f2a3d"; c.fillRect(18, -37, 10, 5); c.fillStyle = "#34D399"; c.fillRect(26, -36, 3, 3);
      if (o.shoot > 0){ c.save(); c.globalAlpha = o.shoot; c.shadowColor = "#34D399"; c.shadowBlur = 12; c.fillStyle = "#b8ffe2"; c.beginPath(); c.arc(31, -34.5, 4 * o.shoot + 1, 0, 7); c.fill(); c.restore(); }
    } else { c.moveTo(-10, -36); c.lineTo(-16 - (o.air ? 4 : r2 * 4), -26); c.stroke(); }
    if (o.flash){ c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(255,255,255," + o.flash + ")"; c.fillRect(-30, -80, 60, 82); }
    c.restore();
  }

  // Script Kiddie, facing left. Feet at (x, y).
  function hacker(c, x, y, t, o){
    o = o || {}; var s = o.s || 1, step = o.walk ? Math.sin(t * 14) : 0, body = o.flash ? "#ffffff" : "#20242e";
    c.save(); c.translate(x, y); c.scale(-s, s); if (o.alpha != null) c.globalAlpha = o.alpha;
    c.strokeStyle = "#3b3f4a"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(-5, -12); c.lineTo(-5 + step * 6, -2); c.moveTo(5, -12); c.lineTo(5 - step * 6, -2); c.stroke();
    c.fillStyle = "#6b5a3a"; c.beginPath(); c.ellipse(-16, -32, 9, 11, -0.3, 0, 7); c.fill();
    c.fillStyle = "#F5B93A"; c.font = "bold 9px " + MONO; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", -16, -31);
    c.fillStyle = body; rr(c, -14, -44, 28, 33, 6); c.fill();
    c.fillStyle = "#151820"; rr(c, -8, -24, 16, 8, 3); c.fill();
    c.strokeStyle = "#FF5A6A"; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, -43); c.lineTo(-3, -37); c.moveTo(3, -43); c.lineTo(3, -37); c.stroke();
    c.fillStyle = "#c9ced8"; rr(c, -11, -58, 22, 15, 5); c.fill();
    c.fillStyle = body; c.beginPath(); c.moveTo(-15, -40); c.lineTo(-15, -56); c.quadraticCurveTo(0, -72, 15, -56); c.lineTo(15, -40); c.lineTo(12, -40); c.lineTo(12, -54); c.quadraticCurveTo(0, -66, -12, -54); c.lineTo(-12, -40); c.fill();
    c.fillStyle = "#dc2626"; c.beginPath(); c.arc(0, -60, 9, Math.PI, 0); c.fill(); c.fillRect(-18, -61, 10, 3);
    c.fillStyle = "#0B0D12"; c.fillRect(-12, -55, 24, 6);
    c.fillStyle = "#FF5A6A"; c.fillRect(-7, -53, 4, 2.5); c.fillRect(3, -53, 4, 2.5);
    c.strokeStyle = "#20242e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, -46); c.quadraticCurveTo(1, -44, 5, -47.5); c.stroke();
    c.strokeStyle = "#3b3f4a"; c.lineWidth = 4; c.beginPath(); c.moveTo(10, -36); c.lineTo(17, -28); c.stroke();
    c.fillStyle = "#11151d"; c.fillRect(15, -34, 9, 12); c.fillStyle = "#34D399"; c.fillRect(16.5, -32, 6, 1.5); c.fillRect(16.5, -29, 4, 1.5); c.fillRect(16.5, -26, 5, 1.5);
    if (o.charge){ c.save(); c.globalAlpha = o.charge; c.shadowColor = "#FF8A3D"; c.shadowBlur = 14; c.fillStyle = "#FF8A3D"; c.fillRect(15, -34, 9, 12); c.restore(); }
    c.restore();
  }

  function coin(c, x, y, k, t, r, alpha){
    r = r || 9; var sx = Math.max(0.25, Math.abs(Math.cos(t * 3 + x * 0.02)));
    c.save(); if (alpha != null) c.globalAlpha = alpha;
    c.shadowColor = COIN[k].color; c.shadowBlur = 8;
    c.beginPath(); for (var i = 0; i < 6; i++){ var a = Math.PI / 3 * i; c.lineTo(x + Math.cos(a) * r * sx, y + Math.sin(a) * r); } c.closePath();
    c.fillStyle = COIN[k].color; c.fill(); c.shadowBlur = 0; c.lineWidth = 1.2; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke();
    if (sx > 0.45){ var tk = COIN[k].sym.length > 1; c.fillStyle = "#0B1220"; c.font = "bold " + (tk ? (r * 0.78).toFixed(1) : Math.round(r * 1.25)) + "px " + MONO; c.textAlign = "center"; c.textBaseline = "middle"; c.save(); c.translate(x, y + 1); c.scale(sx, 1); c.fillText(COIN[k].sym, 0, 0); c.restore(); }
    c.restore();
  }

  function exploitTx(c, x, y, t, dir){
    var col = "#FF8A3D";
    for (var k = 1; k <= 4; k++){ c.globalAlpha = 0.28 - k * 0.06; c.fillStyle = col; c.beginPath(); c.arc(x - dir * k * 9, y, 4 - k * 0.6, 0, 7); c.fill(); }
    c.globalAlpha = 1; var p = 0.55 + 0.45 * Math.sin(t * 10);
    c.save(); c.shadowColor = col; c.shadowBlur = 8 + p * 6; c.fillStyle = "#140a0e"; rr(c, x - 25, y - 7, 50, 14, 4); c.fill(); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(); c.restore();
    c.fillStyle = col; c.font = "bold 7px " + MONO; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("EXPLOIT TX", x, y + 0.5);
  }

  function bolt(c, x, y){ c.save(); c.shadowColor = "#34D399"; c.shadowBlur = 10; c.fillStyle = "#b8ffe2"; rr(c, x - 7, y - 1.5, 14, 3, 1.5); c.fill(); c.restore(); }

  function burst(c, x, y, p, col){
    c.save(); c.globalAlpha = 1 - p; c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 10;
    for (var i = 0; i < 8; i++){ var a = i * Math.PI / 4, r0 = 4 + p * 10, r1 = 8 + p * 20; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.stroke(); }
    c.restore();
  }

  function plat(c, x0, x1, y, a){
    c.save(); if (a != null) c.globalAlpha = a;
    c.fillStyle = "#c9d3e6"; rr(c, x0, y, x1 - x0, 6, 2); c.fill();
    c.fillStyle = "#7f8ba3"; c.fillRect(x0 + 1, y + 4.5, x1 - x0 - 2, 1.5);
    c.fillStyle = "#ffffff"; c.fillRect(x0 + 1, y, x1 - x0 - 2, 1.5);
    c.fillStyle = "#9aa7c0"; for (var lx = x0 + 20; lx < x1 - 6; lx += 24) c.fillRect(lx, y + 1.5, 1, 3);
    c.restore();
  }

  function towerBg(c, W, H, camY, alpha){
    c.save(); c.globalAlpha = alpha == null ? 1 : alpha;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0B1220"); g.addColorStop(1, "#0f1b33"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(52,211,153,.07)"; c.lineWidth = 1;
    var off = ((camY % 24) + 24) % 24;
    for (var y = -24 + off; y < H; y += 24){ c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (var x = 0; x < W; x += 24){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    c.restore();
  }

  function hash(i){ var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  /* --------- climb helper (used by 01 and 06) --------- */
  function climbState(t, span, step, period){
    var ph = t / period, i = Math.floor(ph), f = ph - i;
    function px(n){ return span[0] + hash(n) * (span[1] - span[0]); }
    var jf = Math.max(0, (f - 0.35) / 0.65), air = f > 0.35 && jf < 0.98;
    var e = jf < 0.5 ? 2 * jf * jf : 1 - Math.pow(-2 * jf + 2, 2) / 2;
    var x = px(i) + (px(i + 1) - px(i)) * e;
    var y = -i * step - step * e - Math.sin(Math.PI * jf) * step * 0.75;
    return { i:i, f:f, x:x, y:y, air:air, px:px, face: px(i + 1) >= px(i) ? 1 : -1, cam: -(i + Math.min(1, f * 1.1)) * step };
  }

  var scenes = {
    story: function(c, W, H, t){
      var L = 7.4, T = t % L, base = H - 10, rx0 = 44;
      // platforms in world space (y up is negative)
      var P = [ {x0:18, x1:70, y:0}, {x0:70, x1:122, y:-48}, {x0:26, x1:78, y:-96}, {x0:10, x1:W - 8, y:-144} ];
      var J = [ {a:0.30, b:0.75, from:{x:44, l:0}, to:{x:96, l:1}}, {a:1.00, b:1.45, from:{x:96, l:1}, to:{x:52, l:2}}, {a:1.70, b:2.15, from:{x:52, l:2}, to:{x:48, l:3}} ];
      var rx = 44, lvl = 0, e = 0, air = false, arc = 0, face = 1, jumping = -1;
      for (var k = 0; k < J.length; k++){
        var j = J[k];
        if (T >= j.b){ rx = j.to.x; lvl = j.to.l; }
        else if (T >= j.a){ var f = (T - j.a) / (j.b - j.a); e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; rx = j.from.x + (j.to.x - j.from.x) * e; lvl = j.from.l; air = true; arc = Math.sin(Math.PI * f) * 18; face = j.to.x >= j.from.x ? 1 : -1; jumping = k; break; }
      }
      var py = function(l){ return P[l].y; };
      var ry = jumping >= 0 ? py(lvl) + (py(lvl + 1) - py(lvl)) * e - arc : py(lvl);
      var camL = jumping >= 0 ? py(lvl) + (py(lvl + 1) - py(lvl)) * e : py(lvl);
      var cam = camL;
      function sy(wy){ return base + (wy - cam); }
      var fade = T > L - 0.45 ? (L - T) / 0.45 : (T < 0.25 ? T / 0.25 : 1);
      c.save(); c.globalAlpha = fade;
      // faint tower grid
      c.strokeStyle = "rgba(52,211,153,.06)"; c.lineWidth = 1; var off = ((-cam % 24) + 24) % 24;
      for (var gy = off - 24; gy < H; gy += 24){ c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }
      for (var q = 0; q < P.length; q++){ var yy = sy(P[q].y); if (yy > -8 && yy < H + 8) plat(c, P[q].x0, P[q].x1, yy, 1); }
      // coins: collected when the jump onto that level lands
      var CO = [ {x:96, l:1, k:"btc", at:0.75}, {x:52, l:2, k:"sol", at:1.45}, {x:48, l:3, k:"eth", at:2.15} ];
      CO.forEach(function(o){
        var cy = sy(P[o.l].y) - 34;
        if (T < o.at) coin(c, o.x, cy, o.k, t, 7);
        else if (T < o.at + 0.6){ var p = (T - o.at) / 0.6; burst(c, o.x, cy, Math.min(1, p * 1.6), COIN[o.k].color);
          c.save(); c.globalAlpha = fade * (1 - p); c.fillStyle = COIN[o.k].color; c.font = "bold 10px " + MONO; c.textAlign = "center"; c.fillText("+1 " + (o.k === "btc" ? "\u20BF" : o.k.toUpperCase()), o.x + 18, cy - 6 - p * 12); c.restore(); }
      });
      var fy = sy(P[3].y);
      // hacker on the top platform
      var hx = W - 40, hWalk = false, hAlpha = 1, hFlash = false, hits = 0;
      if (T < 2.2) hAlpha = 0; else if (T < 3.0){ hx = W + 30 - (T - 2.2) / 0.8 * 70; hWalk = true; }
      var hitT = [], shotT = [4.35, 4.85];
      shotT.forEach(function(s0){ var arrive = s0 + (hx - 12 - (rx + 30)) / 300; hitT.push(arrive);
        if (T >= s0 && T < arrive) bolt(c, rx + 30 + 300 * (T - s0), fy - 32);
        if (T >= arrive){ hits++; if (T < arrive + 0.14) hFlash = true; } });
      var gone = T > 5.3 ? Math.min(1, (T - 5.3) / 0.4) : 0;
      var charge = T >= 3.0 && T < 3.4 ? (0.6 + 0.4 * Math.sin(t * 30)) * ((T - 3.0) / 0.4) : 0;
      if (hAlpha > 0 && gone < 1){
        hacker(c, hx, fy, t, { s:0.9, walk:hWalk, flash:hFlash, charge:charge, alpha:(1 - gone) * fade });
        c.save(); c.globalAlpha = (1 - gone) * fade; for (var pp = 0; pp < 2; pp++){ c.fillStyle = pp < 2 - hits ? "#FF5A6A" : "rgba(255,255,255,.2)"; c.fillRect(hx - 8 + pp * 8, fy - 76, 6, 3); }
        c.fillStyle = "#FF5A6A"; c.font = "bold 8px " + MONO; c.textAlign = "center"; c.fillText("SCRIPT KIDDIE", hx, fy - 81); c.restore();
      }
      // EXPLOIT TX vs the investigator's shot
      var meet = (W + 1346) / 410, txX = function(tt){ return W - 55 - 130 * (tt - 3.4); };
      if (T >= 3.4 && T < meet) exploitTx(c, txX(T), fy - 32, t, -1);
      if (T >= 3.7 && T < meet) bolt(c, rx + 30 + 280 * (T - 3.7), fy - 32);
      if (T >= meet && T < meet + 0.5) burst(c, txX(meet), fy - 32, (T - meet) / 0.5, "#FF8A3D");
      if (T >= meet && T < meet + 1.0){ var pz = (T - meet) / 1.0; c.save(); c.globalAlpha = fade * (1 - pz * pz); c.fillStyle = "#34D399"; c.font = "bold 14px " + MONO; c.textAlign = "center"; c.fillText("+5", txX(meet), fy - 46 - pz * 20); c.restore(); }
      // the investigator
      var sh = 0; [3.7, 4.35, 4.85].forEach(function(s0){ if (T >= s0 && T < s0 + 0.1) sh = 1 - (T - s0) / 0.1; });
      var armed = T >= 3.55 && T < 5.4;
      var eye = T > 2.25 && T < 3.0 ? 1 : 0;
      robot(c, rx, sy(ry), t, { s:0.78, face: air ? face : 1, air: air, run: !air && T > 0.1 && T < 2.2 && ((T % 0.7) > 0.12), shoot: armed ? sh : null, eye: eye });
      if (T > 2.35 && T < 3.05){ var pa = Math.min(1, (T - 2.35) / 0.12); c.save(); c.globalAlpha = fade * pa; c.fillStyle = "#FBBF24"; c.font = "bold 14px " + MONO; c.textAlign = "center"; c.fillText("!", rx + 2, sy(ry) - 58 - pa * 2); c.restore(); }
      // stamp
      if (T > 5.4 && T < 6.85){ var a = Math.min(1, (T - 5.4) / 0.15), out = T > 6.55 ? 1 - (T - 6.55) / 0.3 : 1, sc = 1 + (1 - a) * 0.8;
        c.save(); c.globalAlpha = fade * a * out; c.translate(W - 64, fy - 44); c.rotate(-0.12); c.scale(sc, sc);
        c.strokeStyle = "#FF5A6A"; c.lineWidth = 2; c.strokeRect(-46, -12, 92, 24); c.fillStyle = "#FF5A6A"; c.font = "bold 14px " + MONO; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("EXPOSED!", 0, 1); c.restore(); }
      c.restore();
    }
  };

  var cv = document.getElementById("gameCardAnim");
  if (!cv || !cv.getContext) return;
  var W = 260, H = 118, d = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext("2d");
  cv.width = W * d; cv.height = H * d; cv.style.width = W + "px"; cv.style.height = H + "px";
  function frame(t){ c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); scenes.story(c, W, H, t); }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce){ frame(4.0); return; }
  var vis = true, t0 = performance.now();
  if ("IntersectionObserver" in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; }).observe(cv);
  (function loop(now){ if (vis && !document.hidden) frame((now - t0) / 1000); requestAnimationFrame(loop); })(t0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ frame((performance.now() - t0) / 1000); });
})();
