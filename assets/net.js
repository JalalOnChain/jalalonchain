/* JalalOnChain — "open ledger" node network.
   A slowly rotating 3D cloud of nodes that link up when they get close,
   with small packets hopping between them like transactions.
   The cursor tilts the cloud, draws links to nearby nodes and (optionally)
   pulls them in; clicking sends a pulse through the network. */
(function(){
  "use strict";
  var MINT = { dark: "#34D399", light: "#047857" }, IND = { dark: "#818CF8", light: "#4F46E5" };
  function rgb(h){ var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function isDark(){
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function mount(host, opts){
    var o = Object.assign({ count: 80, magnet: false, fixed: false, strength: 1, packets: true, pulse: true }, opts || {});
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cv = document.createElement("canvas");
    cv.className = "joc-net" + (o.fixed ? " joc-net-fixed" : "");
    cv.setAttribute("aria-hidden", "true");
    (o.fixed ? document.body : host).prepend(cv);
    var ctx = cv.getContext("2d"), W = 0, H = 0, DPR = 1, R = 300;
    var dark = isDark(), C1, C2;
    function colors(){ dark = isDark(); C1 = rgb(dark ? MINT.dark : MINT.light); C2 = rgb(dark ? IND.dark : IND.light); }
    colors();

    var nodes = [], N = 0;
    function build(){
      var target = Math.round(Math.min(o.count, (W * H) / (o.fixed ? 14000 : 7000)));
      target = Math.max(28, target);
      while (nodes.length < target) nodes.push({
        x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1,
        vx: (Math.random() - .5) * .0016, vy: (Math.random() - .5) * .0016, vz: (Math.random() - .5) * .0016,
        c: Math.random() < .55 ? 0 : 1, r: Math.random() * 1.6 + 1.4, flash: 0, sx: 0, sy: 0, d: 1
      });
      nodes.length = target; N = target;
    }
    function size(){
      var r = o.fixed ? { width: innerWidth, height: innerHeight } : host.getBoundingClientRect();
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      R = Math.max(W, H) * .62;
      build();
    }

    // pointer
    var mouse = { x: -9999, y: -9999, on: false, tx: 0, ty: 0 }, pulses = [];
    function local(e){
      if (o.fixed) return { x: e.clientX, y: e.clientY };
      var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top };
    }
    var target = o.fixed ? window : host;
    target.addEventListener("pointermove", function(e){
      var p = local(e); mouse.x = p.x; mouse.y = p.y; mouse.on = p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H;
      mouse.tx = (p.x / W - .5); mouse.ty = (p.y / H - .5);
    }, { passive: true });
    target.addEventListener("pointerleave", function(){ mouse.on = false; mouse.tx = 0; mouse.ty = 0; });
    if (o.pulse) target.addEventListener("pointerdown", function(e){
      var p = local(e); if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
      if (e.target.closest && e.target.closest("a,button,input,textarea,select,label")) return;
      pulses.push({ x: p.x, y: p.y, r: 0 });
    });

    // packets travelling along links
    var packets = [], links = [], lastSpawn = 0;
    function spawn(now){
      if (!links.length) return;
      var l = links[(Math.random() * links.length) | 0];
      packets.push({ a: l[0], b: l[1], t: 0, hops: 2 + ((Math.random() * 3) | 0), c: Math.random() < .5 ? 0 : 1 });
      lastSpawn = now;
    }

    var ay = 0, ax = 0, tiltX = 0, tiltY = 0, last = performance.now(), running = true, visible = true;
    function frame(now){
      var dt = Math.min(50, now - last); last = now;
      ctx.clearRect(0, 0, W, H);
      ay += dt * .00006 * o.strength;
      tiltY += ((mouse.tx * .9) - tiltY) * .04; tiltX += ((mouse.ty * .6) - tiltX) * .04;
      var cy = Math.cos(ay + tiltY), sy = Math.sin(ay + tiltY), cx = Math.cos(ax + tiltX), sx = Math.sin(ax + tiltX);
      var fov = 2.6, i, j, n;
      for (i = 0; i < N; i++){
        n = nodes[i];
        n.x += n.vx * dt * .06; n.y += n.vy * dt * .06; n.z += n.vz * dt * .06;
        if (n.x > 1 || n.x < -1) n.vx *= -1; if (n.y > 1 || n.y < -1) n.vy *= -1; if (n.z > 1 || n.z < -1) n.vz *= -1;
        var x1 = n.x * cy - n.z * sy, z1 = n.x * sy + n.z * cy;
        var y2 = n.y * cx - z1 * sx, z2 = n.y * sx + z1 * cx;
        var f = fov / (fov + z2);
        n.d = (z2 + 1) / 2;                     // 0 near .. 1 far
        n.sx = W / 2 + x1 * W * .52 * f; n.sy = H / 2 + y2 * H * .62 * f; n.f = f;
        if (o.magnet && mouse.on){
          var mdx = mouse.x - n.sx, mdy = mouse.y - n.sy, md = Math.sqrt(mdx * mdx + mdy * mdy);
          if (md < 220){ var k = (1 - md / 220) * .35; n.sx += mdx * k; n.sy += mdy * k; }
        }
        if (n.flash > 0) n.flash = Math.max(0, n.flash - dt / 700);
      }
      // pulses
      for (i = pulses.length - 1; i >= 0; i--){
        var pu = pulses[i]; pu.r += dt * .55;
        for (j = 0; j < N; j++){ var dd = Math.hypot(nodes[j].sx - pu.x, nodes[j].sy - pu.y); if (Math.abs(dd - pu.r) < 14) nodes[j].flash = 1; }
        var pa = Math.max(0, 1 - pu.r / 520);
        ctx.beginPath(); ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(" + C1.join(",") + "," + (pa * .5) + ")"; ctx.lineWidth = 1.5; ctx.stroke();
        if (pa <= 0) pulses.splice(i, 1);
      }
      // links
      links = [];
      var L = .46, base = dark ? .5 : .42;
      ctx.lineWidth = 1;
      for (i = 0; i < N; i++){
        var a = nodes[i];
        for (j = i + 1; j < N; j++){
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > L * L) continue;
          var dist = Math.sqrt(d2), alpha = (1 - dist / L) * base * (1.15 - (a.d + b.d) / 2) * o.strength;
          if (a.flash || b.flash) alpha += Math.max(a.flash, b.flash) * .5;
          var col = a.c === b.c ? (a.c ? C2 : C1) : [(C1[0] + C2[0]) >> 1, (C1[1] + C2[1]) >> 1, (C1[2] + C2[2]) >> 1];
          ctx.strokeStyle = "rgba(" + col.join(",") + "," + alpha.toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
          links.push([i, j]);
        }
      }
      // cursor links
      if (mouse.on){
        var reach = o.magnet ? 200 : 170;
        for (i = 0; i < N; i++){
          n = nodes[i]; var cd = Math.hypot(n.sx - mouse.x, n.sy - mouse.y);
          if (cd < reach){
            var ca = (1 - cd / reach) * (dark ? .55 : .45) * o.strength, cc = n.c ? C2 : C1;
            ctx.strokeStyle = "rgba(" + cc.join(",") + "," + ca.toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(n.sx, n.sy); ctx.stroke();
            n.flash = Math.max(n.flash, (1 - cd / reach) * .8);
          }
        }
        var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 90);
        g.addColorStop(0, "rgba(" + C1.join(",") + "," + (dark ? .16 : .10) + ")"); g.addColorStop(1, "rgba(" + C1.join(",") + ",0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 90, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + C1.join(",") + "," + (dark ? .9 : .8) + ")"; ctx.fill();
      }
      // nodes
      for (i = 0; i < N; i++){
        n = nodes[i]; var c = n.c ? C2 : C1, depthA = (1.25 - n.d) * (dark ? .85 : .75) * o.strength, rad = n.r * n.f * (1 + n.flash * .9);
        if (n.flash > .05){
          ctx.beginPath(); ctx.arc(n.sx, n.sy, rad * 4, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(" + c.join(",") + "," + (n.flash * .18).toFixed(3) + ")"; ctx.fill();
        }
        ctx.beginPath(); ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + c.join(",") + "," + Math.min(1, depthA + n.flash * .5).toFixed(3) + ")"; ctx.fill();
      }
      // packets
      if (o.packets){
        if (now - lastSpawn > 520 && packets.length < 14) spawn(now);
        for (i = packets.length - 1; i >= 0; i--){
          var p = packets[i], A = nodes[p.a], B = nodes[p.b];
          if (!A || !B){ packets.splice(i, 1); continue; }
          p.t += dt / 900;
          if (p.t >= 1){
            B.flash = Math.max(B.flash, .9);
            var next = null;
            for (j = 0; j < links.length && !next; j++){ var lk = links[(j * 7 + p.b) % links.length]; if (lk[0] === p.b && lk[1] !== p.a) next = lk[1]; else if (lk[1] === p.b && lk[0] !== p.a) next = lk[0]; }
            if (p.hops-- > 0 && next != null){ p.a = p.b; p.b = next; p.t = 0; } else { packets.splice(i, 1); continue; }
            A = nodes[p.a]; B = nodes[p.b];
          }
          var px = A.sx + (B.sx - A.sx) * p.t, py = A.sy + (B.sy - A.sy) * p.t, pc = p.c ? C2 : C1;
          ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fillStyle = "rgba(" + pc.join(",") + ",.16)"; ctx.fill();
          ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fillStyle = "rgba(" + pc.join(",") + ",.95)"; ctx.fill();
        }
      }
      if (running && visible && !reduce) requestAnimationFrame(frame);
    }
    function start(){ if (!running) return; last = performance.now(); requestAnimationFrame(frame); }

    size();
    window.addEventListener("resize", function(){ size(); if (reduce) frame(performance.now()); });
    if ("IntersectionObserver" in window && !o.fixed){
      new IntersectionObserver(function(es){ var v = es[0].isIntersecting; if (v && !visible){ visible = true; start(); } else visible = v; }).observe(host);
    }
    document.addEventListener("visibilitychange", function(){ if (document.hidden) visible = false; else { visible = true; start(); } });
    new MutationObserver(function(){ colors(); if (reduce) frame(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", colors);
    if (reduce) frame(performance.now()); else start();
    return { destroy: function(){ running = false; cv.remove(); } };
  }
  window.JOCNet = { mount: mount };
})();
