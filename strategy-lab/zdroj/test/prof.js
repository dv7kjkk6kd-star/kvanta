const fs=require('fs'), vm=require('vm'), path=require('path').join(__dirname,'..','src')+'/';
const files=['00_core.js','10_sim.js','20_engine.js','30_strat_intra.js','31_strat_daily.js','40_lab.js'];
let code=files.map(f=>fs.readFileSync(path+f,'utf8')).join('\n');
code += `
;(function(){
const mode=process.argv[2];
const lab=new Lab({seed:20261113});
if(mode==='noevo') lab.eng.schedule=function(){};
const t0=Date.now(); const tt={};
// time per strategy in history
const orig=lab.eng.dayBar.bind(lab.eng);
lab.eng.dayBar=function(R,d){ const t=process.hrtime.bigint(); orig(R,d); const dt=Number(process.hrtime.bigint()-t)/1e6; tt[R.def.id]=(tt[R.def.id]||0)+dt; };
let simT=0;
for(let d=0; d<HIST_DAYS; d++){ const a=process.hrtime.bigint(); const plan=lab.sim.beginDay(d); lab.eng.onDayStart(d); lab.sim.genUSDaily(plan); lab.sim.finalizeDay(d); simT+=Number(process.hrtime.bigint()-a)/1e6; lab.eng.onDay(d,false); lab.d=d+1; if(d%20===19){ const b=process.hrtime.bigint(); lab.eng.pumpAll(); tt.EVO=(tt.EVO||0)+Number(process.hrtime.bigint()-b)/1e6; } }
console.log('total', Date.now()-t0, 'ms; sim', simT.toFixed(0));
console.log(Object.entries(tt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v.toFixed(0)).join('\\n'));
})();`;
vm.runInNewContext(code, {console, process, Date, Math, JSON, Intl, Set, Map});
