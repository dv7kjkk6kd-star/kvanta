const fs=require('fs'), vm=require('vm'), path=require('path').join(__dirname,'..','src')+'/';
const files=['00_core.js','10_sim.js','20_engine.js','30_strat_intra.js','31_strat_daily.js','40_lab.js'];
let code='var DBG={};\n'+files.map(f=>fs.readFileSync(path+f,'utf8')).join('\n');
code += `
;(function(){
const lab=new Lab({seed:20261113, probFilter:false});
const t0=Date.now(); const it=lab.warmup(); while(!it.next().done){}
console.log('warm', Date.now()-t0);
for(let k=0;k<60;k++) lab.dayIntra();
const R=lab.eng.S.ict_2022; console.log(JSON.stringify(Object.assign({},DBG,{risks:(DBG.risks||[]).slice(0,40)})));
console.log('trades', R.acc.trades.length, acctStats(R).expR);
const types={}; for(let d=lab.W.intraFrom; d<lab.d; d++){ const h=lab.W.hidden[d]; types[h.dayType]=(types[h.dayType]||0)+1; } console.log(types);
const S=lab.W.sess[lab.d-1]; console.log('sess', S.pdh, S.pdl, 'va', JSON.stringify(S.va));
// atr 5m typical
const s5=lab.W.s5; console.log('atr5', ind(s5,'atr',14,s5.n-1), 'price', s5.c(s5.n-1));
})();`;
vm.runInNewContext(code, {console, process, Date, Math, JSON, Intl, Set, Map});
