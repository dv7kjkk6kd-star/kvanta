const fs=require('fs'), vm=require('vm'), path=require('path').join(__dirname,'..','src')+'/';
const files=['00_core.js','10_sim.js','20_engine.js','30_strat_intra.js','31_strat_daily.js','32_strat_new.js','40_lab.js'];
let code=files.map(f=>fs.readFileSync(path+f,'utf8')).join('\n');
code += `
;(function(){
const t0=Date.now();
const lab=new Lab({seed: +process.argv[2]||20261113});
const it=lab.warmup(); let r, n=0; while(!(r=it.next()).done){ n++; if(r.value.phase==='intra' && r.value.k===1) console.log('hist done', (Date.now()-t0)/1000,'s'); }
console.log('warmup', (Date.now()-t0)/1000,'s', 'day', lab.d, 'm1', lab.W.m1.n);
const t1=Date.now(); for(let k=0;k<60*1380;k++){ lab.stepMinute(); if(k%2000===0) lab.eng.pump(50);} lab.eng.pumpAll();
console.log('60 live days', (Date.now()-t1)/1000,'s');
const W=lab.W, D=W.daily.NQ; console.log('NQ first', D.c(0), 'last', D.c(D.n-1), 'days', D.n);
for(const id of lab.eng.order){ const R=lab.eng.S[id]; const s=acctStats(R); console.log(id.padEnd(12), 'n',String(s.n).padStart(4),'sh',String(s.shadow).padStart(3),'ret',(s.ret*100).toFixed(1).padStart(7),'% sharpe',(s.sharpe||0).toFixed(2).padStart(6),'mdd',(s.mdd*100).toFixed(1).padStart(5),'expR',s.expR===null?'  -  ':s.expR.toFixed(2),'win',s.win===null?'-':(s.win*100).toFixed(0),'gen',R.gen); }
const acc=lab.eng.evoLog.filter(l=>l.accepted).length; console.log('evo logs', lab.eng.evoLog.length, 'accepted', acc);
console.log(lab.eng.evoLog.slice(-5).map(l=>l.sid+' '+l.accepted+' '+l.reason).join('\\n'));
console.log('macro', JSON.stringify(W.macro[lab.d-1]));
})();`;
vm.runInNewContext(code, {console, process, Date, Math, JSON, Intl, Set, Map});
