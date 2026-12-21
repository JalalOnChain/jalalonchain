const {chromium}=require('playwright');
const levels=(process.argv[2]||'1').split(',').map(Number);const armor=+(process.argv[3]||0);
(async()=>{const b=await chromium.launch();
await Promise.all(levels.map(async L=>{
 const p=await b.newPage({viewport:{width:600,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8772/play/');await p.waitForTimeout(500);
 await p.evaluate(([L,armor])=>{const s=__BR.save();s.maxLevel=L;s.upg.armor=armor;s.upg.boots=armor?1:0;__BR.open(L);__BR.start();
  setInterval(()=>{ if(__BR.state()!=='run')return; const r=__BR.run(),lv=__BR.level();
   // shoot
   if(r.foes.some(f=>f.alive&&!f.gate&&!f.botDead&&!(f.k==='airdrop'&&f.real)&&Math.hypot(f.x-r.x,f.y-r.y)<320)) __BR.shoot();
   // pick target platform: next floors up, solid, prefer gate correct side
   let cands=lv.plats.filter(p=>!p.gone&&p.y<r.y-20&&p.y>r.y-170);
   const g=r.foes.find(f=>f.gate&&!f.passed);
   if(g) cands=cands.filter(p=>!p.gate||(p.gate==='L')===g.leftOK);
   cands.sort((a,c)=>c.y-a.y);
   const t=cands[0]; if(!t){ __BR.move(0); return;}
   const cx=(t.x0+t.x1)/2+(t.dx||0), half=(t.x1-t.x0)/2, dx=cx-r.x;
   __BR.move(Math.abs(dx)>half*0.4?Math.sign(dx):0);
   if(r.ground && Math.abs(dx)<half+40+Math.abs(r.vx)*0.25) __BR.jump();
  },30);},[L,armor]);
 let t0=Date.now(),res;
 while(Date.now()-t0<150000){ await p.waitForTimeout(1000); const st=await p.evaluate(()=>__BR.state()); if(st==='win'||st==='lose'){res=st;break;} }
 const info=await p.evaluate(()=>{const r=__BR.run(),lv=__BR.level();return {floor:r.bestFloor+'/'+lv.floors,kills:r.kills+'/'+r.total,hits:r.hits,hearts:r.hearts,score:r.score,log:(r.hitLog||[]).join(','),stars:__BR.save().stars[lv.level]};});
 console.log('L'+L,res,JSON.stringify(info),errs.slice(0,3).join('|'),Math.round((Date.now()-t0)/1000)+'s');
}));
await b.close();})();
