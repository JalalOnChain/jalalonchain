const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8772/play/');await p.waitForTimeout(400);
const r=await p.evaluate(()=>{const out=[],bad=[];for(let n=1;n<=100;n++){const L=__BR.build(n);const sc={};L.obs.forEach(o=>sc[o.lab]=(sc[o.lab]||0)+1);const th={};L.threats.forEach(t=>th[t.k]=(th[t.k]||0)+1);
 __BR.scams.forEach(s=>{if(s.from===n&&(sc[s.id]||0)<2)bad.push(n+' scam '+s.id+' x'+(sc[s.id]||0));});
 Object.keys(__BR.threatDef).forEach(k=>{if(__BR.threatDef[k].from===n&&!th[k])bad.push(n+' threat '+k+' missing');});
 if(n<=12||n%10===1)out.push(n+': obs '+L.obs.length+' '+JSON.stringify(sc)+' | '+JSON.stringify(th));}
 return {out,bad};});
console.log(r.out.join('\n'));console.log('PROBLEMS:',r.bad.join(', ')||'none');console.log('errors:',errs.join('|')||'none');await b.close();})();
