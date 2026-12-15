const fs=require('fs'), vm=require('vm'), P=require('path').join(__dirname,'..','src')+'/';
const ctx={console, process, Date, Math, JSON, Intl, Set, Map, module:{exports:{}}};
vm.createContext(ctx);
vm.runInContext(['00_core.js','10_sim.js','server_mock.js'].map(f=>fs.readFileSync(P+f,'utf8')).join('\n'), ctx);
const mock = ctx.module.exports.makeMock(42);
let t0=Date.now(); const bundle = JSON.parse(JSON.stringify(mock.bundle())); console.log('bundle', Date.now()-t0,'ms', (JSON.stringify(bundle).length/1e6).toFixed(1),'MB', 'hist',bundle.nqHist.length,'m1',bundle.nq1m.length);
const ctx2={console, process, Date, Math, JSON, Intl, Set, Map, bundle, mock};
vm.createContext(ctx2);
vm.runInContext(['00_core.js','10_sim.js','20_engine.js','30_strat_intra.js','31_strat_daily.js','40_lab.js','45_live.js'].map(f=>fs.readFileSync(P+f,'utf8')).join('\n')+`
;(function(){
 let t0=Date.now(); const lab=new LiveLab(bundle,{}); const it=lab.warmup(); while(!it.next().done){}
 console.log('warmup', Date.now()-t0,'ms day', lab.d, 'open', lab.open, 'intraFrom', lab.W.intraFrom, 'cal', lab.W.cal.list.length);
 mock.step(3000); const nb = mock.since(lab.lastTs); const fed = lab.feed(JSON.parse(JSON.stringify(nb))); console.log('fed', fed, 'day', lab.d);
 lab.mergeDaily(JSON.parse(JSON.stringify(mock.dailySince(lab.W.cal.get(lab.d-3).iso))));
 mock.step(1400); lab.feed(JSON.parse(JSON.stringify(mock.since(lab.lastTs))));
 for(const id of lab.eng.order){ const s=acctStats(lab.eng.S[id]); console.log(id.padEnd(12), 'n', String(s.n).padStart(4), 'ret', (s.ret*100).toFixed(1).padStart(7), 'sh', (s.sharpe||0).toFixed(2)); }
 const W=lab.W, d=lab.d-1; console.log('macro', JSON.stringify(W.macro[d])); const st=W.stocks[0]; console.log('F', JSON.stringify(st.F[st.fAt[d]]), 'sent', st.sent[d]);
 console.log('NQ daily last', W.daily.NQ.n, W.daily.NQ.c(W.daily.NQ.n-1), 'WORLD n', W.daily.WORLD.n, 'events today', JSON.stringify(W.events[d]));
 console.log('evo jobs', lab.eng.jobs.length); lab.eng.pumpAll(); console.log('evo logs', lab.eng.evoLog.length);
})();`, ctx2);
