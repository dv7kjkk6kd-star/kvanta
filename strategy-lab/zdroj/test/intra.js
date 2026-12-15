const fs=require('fs'), vm=require('vm'), path=require('path').join(__dirname,'..','src')+'/';
const files=['00_core.js','10_sim.js','20_engine.js','30_strat_intra.js','31_strat_daily.js','40_lab.js'];
let code=files.map(f=>fs.readFileSync(path+f,'utf8')).join('\n');
code += `
;(function(){
const N=+process.argv[3]||200;
const lab=new Lab({seed:+process.argv[2]||20261113, probFilter:false, kelly:false});
const it=lab.warmup(); while(!it.next().done){}
const t0=Date.now(); for(let k=0;k<N;k++) lab.dayIntra(); console.log(N,'days', Date.now()-t0,'ms');
for(const id of lab.eng.order){ const R=lab.eng.S[id]; if(!R.def.intra) continue; const T=R.acc.trades; const s=acctStats(R);
  const byType={}; for(const t of T){ const ty=(lab.W.hidden[t.eD]||{}).dayType||'?'; const k=ty.split(' (')[0].replace(/ [↑↓]/,''); (byType[k]=byType[k]||[]).push(t.R); }
  console.log(id.padEnd(11),'n',String(s.n).padStart(4),'expR',s.expR===null?'-':s.expR.toFixed(2),'win',(s.win*100||0).toFixed(0),'sqn',(s.sqn||0).toFixed(2), Object.entries(byType).map(([k,v])=>k.slice(0,6)+':'+v.length+'/'+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(2)).join(' '));
  const xr={}; for(const t of T) xr[t.xr]=(xr[t.xr]||0)+1; console.log('   exits', JSON.stringify(xr));
}
})();`;
vm.runInNewContext(code, {console, process, Date, Math, JSON, Intl, Set, Map});
