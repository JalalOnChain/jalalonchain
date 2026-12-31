/* Case replay: the vault drains into the thief's hands, then the money splits. Driven by the case timeline. */
(function(){
  var h=JSON.parse(document.getElementById("caseData").textContent), T=h.timeline, cv=document.getElementById("rp"), g=cv.getContext("2d");
  var still=matchMedia("(prefers-reduced-motion: reduce)").matches, COL={back:"#34D399",frozen:"#7DD3FC",parked:"#FBBF24",gone:"#FB7185"}, KEYS=["back","frozen","parked","gone"], NAME={back:"Returned",frozen:"Frozen",parked:"Parked",gone:"Moved on"};
  var W,H,dpr,step=0,play=false,held=0,last=0,vis=false,seen=false,d=0,o=0,P=[],c=0;
  var D=function(id){ return document.getElementById(id); }, dots=[].slice.call(document.querySelectorAll(".rp-dots button")), keys=KEYS.filter(function(k){ return h.out[k]>0; });
  function size(){ W=cv.clientWidth; H=cv.clientHeight; dpr=Math.min(2,window.devicePixelRatio||1); cv.width=W*dpr; cv.height=H*dpr; draw(0); }
  function target(){ return [T[step].d||0, T[step].o||0]; }
  function go(i){ step=i; held=0; D("rpWhen").textContent=T[i].when; D("rpWhat").textContent=T[i].what; dots.forEach(function(b,n){ b.classList.toggle("on",n<=i); if(n===i) b.setAttribute("aria-current","step"); else b.removeAttribute("aria-current"); }); if(still){ var t=target(); d=t[0]; o=t[1]; draw(0); } }
  function set(p){ play=p; D("rpPlay").textContent=p?"Pause":(step===T.length-1?"Replay":"Play"); }
  function txt(s,x,y,col,f,al){ g.font=f; g.fillStyle=col; g.textAlign=al||"center"; g.fillText(s,x,y); }
  function draw(dt){
    g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,W,H); c+=dt;
    var m=W<560, vx=m?52:110, vy=H*.5, vw=m?56:96, vh=H*.56, hx=W*(m?.44:.45), hy=H*.5, R=m?22:34, bx=W-(m?104:190), i;
    var t=target(), dd=t[0]-d, oo=t[1]-o;
    if(dt){ var a=Math.sign(dd)*Math.min(Math.abs(dd),dt*.55), b=Math.sign(oo)*Math.min(Math.abs(oo),dt*.42); d+=a; if(d>=t[0]-.02||a<=0) o+=b;
      if(a>0) for(i=0;i<4;i++) P.push({s:0,u:0,x0:vx+vw/2,y0:vy+(Math.random()-.5)*vh*.8,j:Math.random()});
      if(b>0) for(i=0;i<3;i++){ var r=Math.random()*100,q=0,k="gone"; for(var n=0;n<4;n++){ q+=h.out[KEYS[n]]; if(r<q){ k=KEYS[n]; break; } } P.push({s:1,u:0,k:k,j:Math.random()}); } }
    /* vault */
    g.strokeStyle="#818CF8"; g.lineWidth=2; g.strokeRect(vx-vw/2,vy-vh/2,vw,vh);
    var lv=1-d, n2=14; for(i=0;i<n2;i++){ g.fillStyle=(i<lv*n2)?"#818CF8":"rgba(129,140,248,.1)"; g.fillRect(vx-vw/2+6,vy+vh/2-6-(i+1)*((vh-12)/n2)+2,vw-12,(vh-12)/n2-3); }
    txt(h.short,vx,vy-vh/2-12,"#fff",(m?"12px":"15px")+" 'Share Tech Mono',monospace"); txt(d>0&&d<.01?"<1% out":Math.round(d*100)+"% out",vx,vy+vh/2+20,"#A3B0C6","13px 'Share Tech Mono',monospace");
    /* thief: a small hole */
    var gr=g.createRadialGradient(hx,hy,R*.6,hx,hy,R*2.6); gr.addColorStop(0,"rgba(251,113,133,"+(.25+.5*d)+")"); gr.addColorStop(1,"transparent"); g.fillStyle=gr; g.beginPath(); g.arc(hx,hy,R*2.6,0,6.284); g.fill();
    g.fillStyle="#010207"; g.beginPath(); g.arc(hx,hy,R,0,6.284); g.fill(); g.strokeStyle="#FFDEBE"; g.lineWidth=2; g.stroke();
    for(i=0;i<3;i++){ g.strokeStyle="rgba(251,154,133,"+(.5-.13*i)+")"; g.beginPath(); g.arc(hx,hy,R+7+i*6,c*(1.6-i*.3)+i*2,c*(1.6-i*.3)+i*2+2.4); g.stroke(); }
    txt("Thief",hx,hy+R+36,"#fff",(m?"12px":"15px")+" 'Share Tech Mono',monospace");
    /* where it went */
    var bh=(H-40)/keys.length, by={}; keys.forEach(function(k,n){ var y=20+bh*n+bh/2; by[k]=y; var w=W-bx-(m?10:26); g.fillStyle="rgba(163,176,198,.13)"; g.fillRect(bx,y+2,w,10); g.fillStyle=COL[k]; g.fillRect(bx,y+2,w*Math.max(h.out[k]/100,.02)*o,10); txt(NAME[k],bx,y-8,"#fff",(m?"12px":"15px")+" 'Share Tech Mono',monospace","left"); var v=h.out[k]*o; txt((v>0&&v<1?v.toFixed(1):Math.round(v))+"%",W-(m?10:26),y-8,COL[k],(m?"12px":"15px")+" 'Share Tech Mono',monospace","right"); });
    for(i=P.length-1;i>=0;i--){ var p=P[i]; p.u+=dt*(p.s?.95:1.15)*(.8+p.j*.5); if(p.u>=1){ P.splice(i,1); continue; } var e=p.u,x,y; if(!p.s){ x=p.x0+(hx-p.x0)*e; y=p.y0+(hy-p.y0)*Math.pow(e,1.6)+Math.sin(e*3.14)*18*(p.j-.5); g.fillStyle="#C7CDFB"; } else { x=hx+(bx-hx)*e; y=hy+(by[p.k]+7-hy)*(1-Math.pow(1-e,2))+Math.sin(e*3.14)*22*(p.j-.5); g.fillStyle=COL[p.k]; } g.globalAlpha=Math.min(1,(1-e)*5); g.beginPath(); g.arc(x,y,m?1.7:2.2,0,6.284); g.fill(); } g.globalAlpha=1;
  }
  function loop(ts){ if(!vis){ return; } var dt=Math.min(.05,(ts-last)/1000||0); last=ts; draw(dt);
    var t=target(), done=Math.abs(t[0]-d)<.004&&Math.abs(t[1]-o)<.004; if(play&&done){ held+=dt; if(held>2.4){ if(step<T.length-1) go(step+1); else set(false); } }
    requestAnimationFrame(loop); }
  D("rpPlay").onclick=function(){ if(still){ go((step+1)%T.length); D("rpPlay").textContent="Next"; return; } if(play) return set(false); if(step===T.length-1){ d=0; o=0; P=[]; go(0); } set(true); };
  dots.forEach(function(b,i){ b.onclick=function(){ set(false); go(i); if(i===T.length-1) D("rpPlay").textContent=still?"Next":"Replay"; }; });
  new ResizeObserver(size).observe(cv); size();
  if(still){ go(T.length-1); D("rpPlay").textContent="Next"; } else { go(0);
    new IntersectionObserver(function(e){ var v=e[0].isIntersecting; if(v&&!vis){ vis=true; last=performance.now(); requestAnimationFrame(loop); if(!seen){ seen=true; set(true); } } else if(!v) vis=false; },{threshold:.35}).observe(cv); }
})();
