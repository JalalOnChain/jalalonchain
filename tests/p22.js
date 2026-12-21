const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8772/play/');await p.waitForTimeout(500);
for (const kind of ['kiddie','phisher','support','rugger']){
 await p.evaluate(()=>{const s=__BR.save();s.maxLevel=100;s.coins={btc:2,eth:20,sol:20,trx:20};s.outbox=[];__BR.open(27);__BR.start();});
 await p.waitForTimeout(300);
 const res=await p.evaluate(async(kind)=>{const r=__BR.run(),lv=__BR.level();r.foes=[];r.ti=lv.threats.length;r.wi=lv.threats.length;lv.obs=[];lv.beams=[];r.elapsed=-999;r.scroll=0;r.hearts=9;r.inv=0;
  const pl={x0:0,x1:360,y:r.y-170,dx:0,pdx:0,floor:99};lv.plats.push(pl);
  const f={k:'hacker',kind,alive:true,t:0,x:300,y:pl.y-30,vy:0,cd:99,hp:3,maxHp:3,line:'',plat:pl,fire:0.3};r.foes.push(f);
  const w0=JSON.stringify(__BR.save().coins);const log=[];
  for(let i=0;i<120 && log.length<3;i++){ await new Promise(z=>setTimeout(z,100)); r.x=100; r.vx=0; r.inv=0; f.cd=99; f.x=300;
    const t=f.txHits||0; if(t!==(log.length?log[log.length-1].n:0)) log.push({n:t,btc:__BR.save().coins.btc,got:JSON.stringify(r.got)}); if(t===0 && log.length) {log.push({n:'reset',btc:__BR.save().coins.btc}); break;} }
  return {w0, w1:JSON.stringify(__BR.save().coins), got:JSON.stringify(r.got), hearts:r.hearts, log};},kind);
 console.log(kind, JSON.stringify(res));
}
console.log('errors',errs.join('|')||'none');await b.close();})();
