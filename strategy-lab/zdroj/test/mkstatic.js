const fs=require('fs'), vm=require('vm'), P=require('path').join(__dirname,'..','src')+'/';
const ctx={console, process, Date, Math, JSON, Intl, Set, Map, module:{exports:{}}}; vm.createContext(ctx);
vm.runInContext(['00_core.js','10_sim.js','server_mock.js'].map(f=>fs.readFileSync(P+f,'utf8')).join('\n'), ctx);
const m=ctx.module.exports.makeMock(7); const b=JSON.parse(JSON.stringify(m.bundle()));
const out=require('path').join(__dirname,'..','out','lab','data'); fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out+'/m1',{recursive:true});
const NYF=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hour12:false});
const by={}; for(const r of b.nq1m){ const P={}; for(const x of NYF.formatToParts(new Date(r[0]))) P[x.type]=x.value; const clock=(+P.hour%24)*60+(+P.minute); let t=Date.UTC(+P.year,+P.month-1,+P.day); const wd=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(P.weekday); if(clock>=1080) t+=86400000*(wd===5?3:wd===6?2:1); const d=new Date(t).toISOString().slice(0,10); (by[d]=by[d]||[]).push(r); }
const days=Object.keys(by).sort(); for(const d of days) fs.writeFileSync(out+'/m1/'+d+'.json', JSON.stringify(by[d]));
const nqDaily=b.nqHist.concat(b.daily.NQ||[]);
fs.writeFileSync(out+'/hist.json', JSON.stringify({nqDaily: b.nqHist, daily:b.daily, earnings:b.earnings, overview:b.overview, sentiment:b.sentiment, macro:b.macro, events:b.events, stocks:b.stocks, pairs:b.pairs, lastDaily:b.lastDaily, dailyAt:Date.now()}));
fs.writeFileSync(out+'/manifest.json', JSON.stringify({v:1, updated:Date.now(), m1Days:days, lastMinute:b.nq1m[b.nq1m.length-1][0], histAt:Date.now()}));
console.log('static data', days.length, 'days');
