/* The hole: 2026 is a clock around a black hole, each hack is a planet sized by its loss.
   Stolen money leaves the planet and falls in, freezes, stays parked in orbit, or gets out again. */
window.JOCHole=function(D){
  var H=D.items;
  var sky=document.getElementById("sky"), cv=document.getElementById("hole"), g=cv.getContext("2d");
  var core=document.getElementById("core"), still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COL={back:"#34D399",frozen:"#7DD3FC",parked:"#FBBF24",gone:"#FB7185"}, KEYS=["back","frozen","parked","gone"];
  var NAME={back:"Back with the owner",frozen:"Frozen",parked:"Still in the thief's wallets",gone:"Moved, mixed or lost"};
  var W=0,HH=0,cx,cy,rx,ry,R0,dpr=1,sel=0,auto=!still,vis=true,last=0,clock=0,parts=[],disk=[],stars=[];
  var orbs=[].slice.call(sky.querySelectorAll(".orb"));
  function ang(d){ var a=new Date(d+"T00:00:00Z"), s=Date.UTC(a.getUTCFullYear(),0,1); return -Math.PI/2+(a-s)/(365*864e5)*Math.PI*2; }
  function pt(a,k){ return [cx+Math.cos(a)*rx*k, cy+Math.sin(a)*ry*k]; }
  function size(){
    W=sky.clientWidth; HH=sky.clientHeight; dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=W*dpr; cv.height=HH*dpr;
    var m=W<640; cx=W/2; cy=HH/2; rx=Math.min(W*.5-(m?46:92),370); ry=HH/2-(m?(HH<430?52:70):(HH<560?66:86)); R0=m?(HH<430?42:52):(HH<560?62:78);
    core.style.left=cx+"px"; core.style.top=(cy-R0*.16)+"px";
    H.forEach(function(h,i){
      h.a=ang(h.date); h.k=(m&&h.ring<1)?h.ring-.08:h.ring; h.r=(m?7:9)+(m?5:HH<560?6:7.5)*Math.log(h.loss/30)/Math.LN10*1.25;
      var p=pt(h.a,h.k); h.x=p[0]; h.y=p[1];
      var b=orbs[i], s=Math.max(44,h.r*2+14); b.style.left=h.x+"px"; b.style.top=h.y+"px"; b.style.width=b.style.height=s+"px";
      b.classList.toggle("up",h.y<cy&&h.k===1);
    });
    stars=[]; for(var i=0;i<(m?70:150);i++) stars.push([Math.random()*W,Math.random()*HH,Math.random()*1.3+.2,Math.random()*.6+.15]);
    disk=[]; for(i=0;i<(m?700:1700);i++) disk.push(mk());
    if(still) draw(0);
  }
  function mk(){ var q=Math.random(); return {a:Math.random()*6.283,d:1.34+q*q*1.75,s:Math.random()*1.3+.5,o:Math.random()*.7+.3}; }
  function pick(h){ var r=Math.random()*100,s=0; for(var i=0;i<4;i++){ s+=h.out[KEYS[i]]; if(r<s) return KEYS[i]; } return "gone"; }
  function spawn(){
    var h=H[sel], k=pick(h), dx=h.x-cx, dy=h.y-cy, d=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
    parts.push({k:k,h:h,a:a+(Math.random()-.5)*.12,d:d-h.r,d0:d,t:0,j:Math.random(),o:Math.random()*6.283});
    if(parts.length>380) parts.shift();
  }
  function glow(x,y,r,c,al){ var q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,c); q.addColorStop(1,"transparent"); g.globalAlpha=al; g.fillStyle=q; g.beginPath(); g.arc(x,y,r,0,6.284); g.fill(); g.globalAlpha=1; }
  var TILT=-.30, FL=.27, ct=Math.cos(TILT), st=Math.sin(TILT), wave=9;
  function band(near){
    g.globalCompositeOperation="lighter";
    /* soft body of the disk, clipped to its near or far half */
    g.save(); g.translate(cx,cy); g.rotate(TILT); g.scale(1,FL); g.beginPath(); g.rect(-R0*4,near?0:-R0*4,R0*8,R0*4); g.clip();
    var q=g.createRadialGradient(0,0,R0*1.25,0,0,R0*3.05); q.addColorStop(0,"rgba(255,214,170,0)"); q.addColorStop(.05,"rgba(255,206,160,.85)"); q.addColorStop(.22,"rgba(251,130,105,.52)"); q.addColorStop(.5,"rgba(150,110,235,.26)"); q.addColorStop(1,"rgba(60,180,170,0)");
    g.fillStyle=q; g.beginPath(); g.arc(0,0,R0*3.05,0,6.284); g.arc(0,0,R0*1.25,0,6.284,true); g.fill(); g.restore();
    for(var i=0;i<disk.length;i++){ var p=disk[i], sn=Math.sin(p.a); if((sn>0)!==near) continue;
      var u=Math.cos(p.a)*R0*p.d, v=sn*R0*p.d*FL, hot=1-(p.d-1.3)/1.75;
      g.globalAlpha=Math.min(1,p.o*(.16+hot*.95)*(.62-.38*Math.cos(p.a))); g.fillStyle=hot>.78?"#FFF0DC":hot>.55?"#FFB38A":hot>.3?"#FB7185":hot>.12?"#A78BFA":"#5EEAD4";
      g.fillRect(cx+u*ct-v*st,cy+u*st+v*ct,p.s*(1.6+hot*1.8),p.s); }
    g.globalAlpha=1; g.globalCompositeOperation="source-over";
  }
  var MON=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  function draw(dt){
    g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,W,HH);
    var i,p,q; clock+=dt;
    for(i=0;i<stars.length;i++){ p=stars[i]; g.globalAlpha=p[3]*(.7+.3*Math.sin(clock*1.3+i)); g.fillStyle="#C9D6F2"; g.fillRect(p[0],p[1],p[2],p[2]); } g.globalAlpha=1;
    /* the year, as a dial */
    g.strokeStyle="rgba(129,140,248,.22)"; g.lineWidth=1; g.beginPath(); g.ellipse(cx,cy,rx,ry,0,0,6.284); g.stroke();
    g.setLineDash([2,7]); g.beginPath(); g.ellipse(cx,cy,rx*.74,ry*.74,0,0,6.284); g.stroke(); g.setLineDash([]);
    g.font="11px 'Share Tech Mono',monospace"; g.textAlign="center"; g.textBaseline="middle";
    for(i=0;i<12;i++){ var a=-Math.PI/2+i/12*Math.PI*2, t1=pt(a,.97), t2=pt(a,1.03); g.strokeStyle="rgba(129,140,248,.6)"; g.beginPath(); g.moveTo(t1[0],t1[1]); g.lineTo(t2[0],t2[1]); g.stroke(); var l=pt(a+.13,.9); g.fillStyle="rgba(163,176,198,.62)"; if(!H.some(function(h){ return Math.abs(h.x-l[0])<58&&l[1]>h.y-h.r-46&&l[1]<h.y+h.r+46; })) g.fillText(MON[i],l[0],l[1]); }
    /* accretion disk: far half, hole, bent light, near half */
    glow(cx,cy,R0*3.6,"rgba(129,140,248,.5)",.8); glow(cx,cy,R0*2.1,"rgba(251,146,110,.6)",.65);
    for(i=0;i<disk.length;i++){ p=disk[i]; p.a+=dt*2.3/Math.pow(p.d,1.5); p.d-=dt*.05; if(p.d<1.3){ disk[i]=mk(); disk[i].d=3.05; } }
    band(false);
    g.fillStyle="#010207"; g.beginPath(); g.arc(cx,cy,R0,0,6.284); g.fill();
    g.save(); g.shadowColor="#FB9A6E"; g.shadowBlur=26; g.lineWidth=3; g.strokeStyle="rgba(255,226,196,.95)"; g.beginPath(); g.arc(cx,cy,R0+1,0,6.284); g.stroke();
    g.shadowBlur=18; for(i=0;i<9;i++){ g.lineWidth=2; g.strokeStyle="rgba(255,"+(196-i*11)+","+(150-i*6)+","+(.42-i*.042)+")"; g.beginPath(); g.ellipse(cx+st*i*-1.2,cy-ct*i*1.2,R0+4+i*2.1,R0+4+i*2.1,TILT,Math.PI*(1.02+i*.028),Math.PI*(1.98-i*.028)); g.stroke(); } g.restore();
    band(true);
    /* shockwave when a planet is picked */
    if(wave<1.2){ wave+=dt; var wh=H[sel]; g.strokeStyle="rgba(52,211,153,"+Math.max(0,.75-wave*.62)+")"; g.lineWidth=2; g.beginPath(); g.arc(wh.x,wh.y,wh.r+8+wave*150,0,6.284); g.stroke(); g.lineWidth=1; g.beginPath(); g.arc(wh.x,wh.y,wh.r+4+wave*95,0,6.284); g.stroke(); }
    /* money in flight */
    for(i=parts.length-1;i>=0;i--){ p=parts[i]; p.t+=dt; var h=p.h,x,y,al=1,u=p.t;
      if(p.k==="gone"){ p.d-=dt*(46+3600/Math.max(24,p.d-R0*.6)); p.a+=dt*(26/Math.max(30,p.d))*2.6; x=cx+Math.cos(p.a)*p.d; y=cy+Math.sin(p.a)*p.d; if(p.d<R0*.92){ parts.splice(i,1); continue; } }
      else if(p.k==="parked"){ p.o+=dt*(1.1+p.j); var pr=h.r+9+p.j*15; x=h.x+Math.cos(p.o)*pr; y=h.y+Math.sin(p.o)*pr*.8; al=Math.min(1,u*2,(7-u)); if(u>7){ parts.splice(i,1); continue; } }
      else if(p.k==="frozen"){ var e=1-Math.pow(1-Math.min(1,u/1.1),3), fd=p.d0-(p.d0-R0*1.55)*(.3+.55*p.j)*e; x=cx+Math.cos(p.a+(p.j-.5)*.3*e)*fd; y=cy+Math.sin(p.a+(p.j-.5)*.3*e)*fd; al=Math.min(1,(6-u)); if(u>6){ parts.splice(i,1); continue; } }
      else { var dip=Math.sin(Math.min(1,u/2)*Math.PI)*42; x=cx+Math.cos(p.a+u*.10)*(p.d0-dip+Math.max(0,u-1.7)*70); y=cy+Math.sin(p.a+u*.10)*(p.d0-dip+Math.max(0,u-1.7)*70); al=Math.min(1,(3.4-u)); if(u>3.4){ parts.splice(i,1); continue; } }
      g.globalAlpha=Math.max(0,al); g.fillStyle=COL[p.k]; if(p.k==="frozen"){ g.save(); g.translate(x,y); g.rotate(.785); g.fillRect(-2.4,-2.4,4.8,4.8); g.restore(); } else { g.beginPath(); g.arc(x,y,p.k==="gone"?1.9:2.2,0,6.284); g.fill(); } }
    g.globalAlpha=1;
    /* planets, ringed by what happened to the money */
    H.forEach(function(h,n){ var on=n===sel; if(h.off) g.globalAlpha=.22;
      if(on){ glow(h.x,h.y,h.r*2.9,"rgba(52,211,153,.55)",.7+.2*Math.sin(clock*3)); }
      q=g.createRadialGradient(h.x-h.r*.35,h.y-h.r*.4,1,h.x,h.y,h.r); q.addColorStop(0,on?"#C7FBE6":"#AAB6F5"); q.addColorStop(.55,on?"#1F9D74":"#4C4FA8"); q.addColorStop(1,"#101631"); g.fillStyle=q; g.beginPath(); g.arc(h.x,h.y,h.r,0,6.284); g.fill();
      var s=-Math.PI/2; g.lineWidth=3; KEYS.forEach(function(k){ var v=h.out[k]/100*Math.PI*2; if(!v) return; g.strokeStyle=COL[k]; g.beginPath(); g.arc(h.x,h.y,h.r+4,s,s+Math.max(.05,v)); g.stroke(); s+=v; });
      g.globalAlpha=1; });
  }
  var need=0;
  function loop(ts){ if(!vis) return; var dt=Math.min(.05,(ts-last)/1000||0); last=ts; need+=dt*46; while(need>1){ spawn(); need--; } draw(dt); requestAnimationFrame(loop); }
  var E=function(id){ return document.getElementById(id); };
  function show(i,user){
    sel=(i+H.length)%H.length; wave=0; var h=H[sel]; if(user) auto=false;
    orbs.forEach(function(b,n){ b.classList.toggle("on",n===sel); b.setAttribute("aria-pressed",n===sel); });
    E("lWhen").textContent=h.nice+" \u00B7 "+h.type; E("lName").textContent=h.name; E("lAmt").textContent=h.lossLabel; E("lHook").textContent=h.hook;
    E("lBar").innerHTML=KEYS.filter(function(k){ return h.out[k]>0; }).map(function(k){ return '<i class="k-'+k+'" style="flex:'+h.out[k]+' 1 0"></i>'; }).join("");
    E("lLeg").innerHTML=KEYS.filter(function(k){ return h.out[k]>0; }).map(function(k){ return '<li class="k-'+k+'">'+NAME[k]+'<b>'+h.out[k]+'%</b></li>'; }).join("");
    E("lGo").href="/hacks/"+h.slug+"/"; E("lGo").textContent="Open the "+h.short+" case";
    if(still){ parts=[]; draw(0); }
  }
  orbs.forEach(function(b,i){ b.addEventListener("click",function(){ show(i,true); }); });
  E("prev").onclick=function(){ show(sel+1,true); }; E("next").onclick=function(){ show(sel-1,true); };
  setInterval(function(){ if(auto&&vis&&!document.hidden) show(sel-1); },6500);
  var old=0; new ResizeObserver(function(){ var w=sky.clientWidth; if(w!==old){ old=w; size(); } }).observe(sky);
  size(); show(H.findIndex(function(h){ return h.short==="Binance"; }));
  if(!still){ new IntersectionObserver(function(e){ var v=e[0].isIntersecting; if(v&&!vis){ vis=true; last=performance.now(); requestAnimationFrame(loop); } vis=v; }).observe(sky); requestAnimationFrame(loop); }

  /* finder: name, chain, method, or any wallet address */
  if(!E("find")) return;
  var q=E("find"), sort=E("sort"), list=E("cases"), cards=[].slice.call(list.children), v=E("verdict");
  function looksAddr(s){ return /^(0x[a-f0-9]{40}([a-f0-9]{24})?|bc1[a-z0-9]{20,70}|[1-9A-HJ-NP-Za-km-z]{25,90}|[a-f0-9]{64})$/i.test(s); }
  function run(){
    var raw=q.value.trim(), s=raw.toLowerCase(), n=0, hit=null, adr=looksAddr(raw);
    if(adr) H.forEach(function(h){ h.wallets.forEach(function(w){ var hex=/^(0x|bc1)/i.test(w.addr)||w.tx; if(hex?w.addr.toLowerCase()===s:w.addr===raw) hit={h:h,w:w}; }); });
    cards.forEach(function(c){ var h=H[+c.dataset.i]; var ok=(!s||(adr?(!hit||hit.h===h):(h.name+" "+h.method+" "+h.type+" "+h.chains.join(" ")+" "+h.nice+" "+h.who).toLowerCase().indexOf(s)>=0)); c.hidden=!ok; h.off=!ok; if(ok) n++; });
    v.hidden=!adr;
    if(adr){ v.className="verdict cut "+(hit?(hit.w.kind==="victim"||hit.w.tx?"k-frozen":"k-gone"):""); v.textContent="";
      if(hit){ var b=document.createElement("b"), a=document.createElement("a"); b.textContent=hit.w.tx?"That's a transaction from the "+hit.h.name+" case. ":hit.w.kind==="victim"?"That wallet belongs to the victim in the "+hit.h.name+" case. ":"Match. This wallet is part of the "+hit.h.name+" hack. "; v.appendChild(b); v.appendChild(document.createTextNode(hit.w.role+(hit.w.note?": "+hit.w.note:"")+" ")); a.href="/hacks/"+hit.h.slug+"/"; a.textContent="Open the case"; v.appendChild(a); show(H.indexOf(hit.h),true); }
      else v.textContent="No match in these case files. That only means it isn't listed here. It doesn't mean the wallet is safe."; }
    E("none").hidden=n>0; if(still) draw(0);
  }
  q.addEventListener("input",run);
  sort.addEventListener("change",function(){ cards.sort(function(a,b){ var x=H[+a.dataset.i],y=H[+b.dataset.i]; return sort.value==="loss"?y.loss-x.loss:sort.value==="back"?(y.out.back+y.out.frozen)-(x.out.back+x.out.frozen):(x.date<y.date?1:-1); }).forEach(function(c){ list.appendChild(c); }); });
};
/* /hacks/ carries its data in the page; the homepage loads /hacks/dash.json and calls JOCHole itself */
(function(){ var d=document.getElementById("hackData"); if(d) JOCHole(JSON.parse(d.textContent)); })();
