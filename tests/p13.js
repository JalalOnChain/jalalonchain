const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];const out=[];
const p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>errs.push(e.message));
const K='jocBlockchainRunner.v1';
// 1 brand-new player
await p.goto('http://localhost:8772/play/');await p.waitForTimeout(500);
out.push('new: v='+await p.evaluate(()=>__BR.save().v)+' toast='+await p.evaluate(()=>!!document.querySelector('.toast,#toast')&&document.body.innerText.includes('everyone starts fresh')));
// 2 old save without v field
await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({coins:{btc:5,eth:5,sol:5,trx:5},maxLevel:30,name:'Old'})),K);
await p.reload();await p.waitForTimeout(500);
out.push('old-no-v: '+JSON.stringify(await p.evaluate(()=>{const s=__BR.save();return [s.v,s.coins.btc,s.maxLevel,s.name]})));
// 3 reload again: must NOT reset a v2 save
await p.evaluate(()=>{const s=__BR.save();s.coins.btc=4;s.maxLevel=7;});await p.evaluate(()=>document.getElementById('bShop').click());await p.click('#shopBack');
await p.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.coins.btc=4;s.maxLevel=7;localStorage.setItem(k,JSON.stringify(s));},K);
await p.reload();await p.waitForTimeout(500);
out.push('v2 kept: '+JSON.stringify(await p.evaluate(()=>{const s=__BR.save();return [s.coins.btc,s.maxLevel]})));
// 4 purchases
await p.evaluate(()=>{const s=__BR.save();s.coins={btc:20,eth:400,sol:200,trx:900};});
await p.evaluate(()=>document.getElementById('bShop').click());await p.waitForTimeout(200);
const clickAll=async sel=>{for(let i=0;i<8;i++){const n=await p.$$(sel+':not([disabled])');if(!n.length)break;await n[0].click();await p.waitForTimeout(40);}};
await clickAll('[data-buy-upg="armor"]');await clickAll('[data-buy-upg="magnet"]');await clickAll('[data-buy-upg="turbo"]');
await p.click('[data-t="gear"]');await p.waitForTimeout(100);
await (await p.$('[data-buy-gear="heart"]')).click();await (await p.$('[data-buy-pack="survival"]')).click();await (await p.$('[data-buy-pack="magnets"]')).click();
out.push('after buys: '+JSON.stringify(await p.evaluate(()=>{const s=__BR.save();return {c:s.coins,u:s.upg,g:s.gear}})));
// expected: btc 20-3-6-1=10 ; trx 900-800=100 ; eth 400-155=245 ; sol 200-80=120 ; gear heart1 jet2 shield2 mega3
// 5 lose screen
await p.click('[data-t="upg"]').catch(()=>{});
console.log(out.join('\n'));console.log('errors:',errs.join('|')||'none');await b.close();})();
