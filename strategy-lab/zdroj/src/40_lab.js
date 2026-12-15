/* ===================== LAB: řízení simulace, mozek, vlastní data ===================== */
const HIST_DAYS = 2750, INTRA_WARM = 22, KEEP_DAYS = 32;
class Lab {
  constructor(cfg){
    this.cfg = Object.assign({ seed: 20261113, anom: {}, probFilter: true, kelly: true }, cfg || {});
    const cal = calendarEndingAt(2026, 11, 13, HIST_DAYS + INTRA_WARM);
    this.W = newWorld('sim', cal); this.W.intraFrom = HIST_DAYS;
    this.sim = new Sim(this.W, this.cfg.seed, this.cfg.anom); this.gen = new IntraGen(this.W, this.sim);
    this.eng = new Engine(this.W, STRATS, { probFilter: this.cfg.probFilter, kelly: this.cfg.kelly, seed: this.cfg.seed });
    this.d = 0; this.ready = false; this.minutes = 0;
    if (this.cfg.brain) this.applyBrain(this.cfg.brain);
  }
  *warmup(){
    const e = this.eng;
    for (let d = 0; d < HIST_DAYS; d++){ this.dayHist(d); if (d % 20 === 19){ e.pumpAll(); yield { phase: 'hist', k: d + 1, of: HIST_DAYS }; } }
    e.pumpAll();
    for (let k = 0; k < INTRA_WARM; k++){ this.dayIntra(); yield { phase: 'intra', k: k + 1, of: INTRA_WARM }; }
    this.ready = true;
  }
  dayHist(d){ const plan = this.sim.beginDay(d); this.eng.onDayStart(d); this.sim.genUSDaily(plan); this.sim.finalizeDay(d); this.eng.onDay(d, false); this.d = d + 1; }
  beginIntraDay(){ const d = this.d, plan = this.sim.beginDay(d); this.eng.onDayStart(d); this.gen.beginDay(d, plan); }
  endIntraDay(){
    const W = this.W, d = this.d; this.sim.finalizeDay(d); this.eng.onDay(d, this.ready); this.d = d + 1;
    if (W.m1.C.length > (KEEP_DAYS + 3)*1380){ W.m1.trim(KEEP_DAYS*1380); W.s5.trim(KEEP_DAYS*276); W.s15.trim(KEEP_DAYS*92); W.s60.trim(KEEP_DAYS*23); }
  }
  stepMinute(){ if (this.gen.done) this.beginIntraDay(); const i = this.gen.step(); this.eng.onM1(i); this.minutes++; if (this.gen.done){ this.endIntraDay(); return true; } return false; }
  dayIntra(){ this.beginIntraDay(); while (!this.gen.done){ const i = this.gen.step(); this.eng.onM1(i); } this.endIntraDay(); }
  // aktuální čas simulace
  now(){ const W = this.W, M = W.m1; if (!M.C.length) return { d: this.d - 1, clock: 1019 }; const i = M.n - 1; return { d: M.X('Dd', i), clock: M.X('K', i), i }; }
  brain(){
    const out = { v: 2, seed: this.cfg.seed, anom: this.sim.A, savedAt: Date.now(), simDay: this.d, opts: this.eng.opts, strats: {} };
    for (const id in this.eng.S){ const R = this.eng.S[id]; out.strats[id] = { p: R.p, gen: R.gen, prob: R.prob.toJSON() }; }
    out.evo = this.eng.evoLog.slice(-120).map(l => ({ sid: l.sid, d: l.d, date: l.date, gen: l.gen, accepted: l.accepted, reason: l.reason, changes: l.changes || [], isCur: l.isCur ? l.isCur.score : null, isNew: l.best ? l.best.res.score : null, oCur: l.oCur ? l.oCur.score : null, oNew: l.oNew ? l.oNew.score : null, win: l.win, restored: true }));
    return out;
  }
  applyBrain(b){
    if (!b || !b.strats) return;
    for (const id in b.strats){ const R = this.eng.S[id]; if (!R) continue; const s = b.strats[id], p = Object.assign({}, R.p);
      for (const k in s.p || {}){ const sp = R.def.params[k]; if (!sp) continue; const v = s.p[k];
        if (sp.type === 'bool' ? typeof v === 'boolean' : sp.opts ? sp.opts.includes(v) : (typeof v === 'number' && v >= sp.min && v <= sp.max)) p[k] = v; }
      R.p = p; R.gen = s.gen || 0; R.restored = true; }
    this.restoredEvo = (b.evo || []).map(l => Object.assign({}, l, { restored: true }));
  }
}

/* ---------- Vlastní data (CSV z TradingView apod.) ---------- */
class ListCalendar {
  constructor(list){ this.list = list; }
  get(d){ if (d < this.list.length) return this.list[d]; const last = this.list[this.list.length-1]; return { y: last.y + 1, m: 13, d: 1, wd: 1 }; }
  isMonthEnd(d){ return d + 1 < this.list.length ? this.list[d].m !== this.list[d+1].m : false; }
  tdom(d){ let k = 1; while (d - k >= 0 && this.list[d-k].m === this.list[d].m && this.list[d-k].y === this.list[d].y) k++; return k; }
  dtme(d){ let k = 0; while (d + k + 1 < this.list.length && this.list[d+k+1].m === this.list[d].m) k++; return d + k + 1 >= this.list.length ? 99 : k; }
  fmt(d){ const t = this.get(d); return t.d + '. ' + t.m + '. ' + t.y; }
  iso(d){ const t = this.get(d); return t.y + '-' + String(t.m).padStart(2,'0') + '-' + String(t.d).padStart(2,'0'); }
}
function parseCsv(text){
  const lines = text.split(/\r?\n/).filter(l => l.trim()); if (lines.length < 3) throw new Error('Soubor má méně než 3 řádky.');
  const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
  const head = lines[0].split(sep).map(h => h.trim().toLowerCase().replace(/"/g, ''));
  const find = (...names) => head.findIndex(h => names.some(n => h === n || h.startsWith(n)));
  const it = find('time','date','datetime','timestamp','<date>'), io = find('open','<open>'), ih = find('high','<high>'), il = find('low','<low>'), ic = find('close','<close>'), iv = find('volume','vol','<vol>');
  if (it < 0 || io < 0 || ih < 0 || il < 0 || ic < 0) throw new Error('Chybí sloupce time/open/high/low/close. Nalezeno: ' + head.join(', '));
  const num = s => parseFloat(String(s).replace(/"/g,'').replace(/\s/g,'').replace(sep === ';' ? ',' : '§', '.'));
  const out = [];
  for (let k = 1; k < lines.length; k++){
    const f = lines[k].split(sep); const raw = String(f[it]).replace(/"/g,'').trim(); let t;
    if (/^\d{9,13}$/.test(raw)) t = raw.length > 11 ? +raw : +raw*1000; else { t = Date.parse(raw.includes('T') || raw.includes(' ') ? raw.replace(' ', 'T') : raw + 'T00:00:00'); }
    const o = num(f[io]), h = num(f[ih]), l = num(f[il]), c = num(f[ic]), v = iv >= 0 ? num(f[iv]) : 1;
    if (!isFinite(t) || !isFinite(o) || !isFinite(c)) continue;
    out.push({ t, o, h: Math.max(h, o, c), l: Math.min(l, o, c), c, v: isFinite(v) ? v : 1 });
  }
  out.sort((a,b) => a.t - b.t);
  if (out.length < 50) throw new Error('Méně než 50 platných svíček.');
  return out;
}
function nyParts(ms, fmt){
  const P = {}; for (const x of fmt.formatToParts(new Date(ms))) P[x.type] = x.value;
  return { y: +P.year, m: +P.month, d: +P.day, hh: +P.hour % 24, mm: +P.minute, wd: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(P.weekday) };
}
function buildCsvWorld(bars){
  const diffs = []; for (let k = 1; k < Math.min(bars.length, 2000); k++) diffs.push((bars[k].t - bars[k-1].t)/60000);
  diffs.sort((a,b) => a-b); const step = diffs[Math.floor(diffs.length/2)];
  const daily = step >= 1000, fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', weekday:'short', hour12: false });
  const list = [], key = []; let lastKey = '';
  const W = newWorld('csv', null); W.daily.NQ = new Series('NQ','1d'); W.symInfo.NQ = { name: 'Vlastní data', cls: 'fut' }; W.stepMin = step; W.intraFrom = 0;
  const rows = bars.map(b => {
    const P = nyParts(b.t, fmt); let clock = P.hh*60 + P.mm; let y = P.y, m = P.m, d = P.d, wd = P.wd;
    if (daily) clock = 960;
    if (!daily && clock >= 1080){ const nd = new Date(Date.UTC(y, m-1, d) + 86400000*(wd === 5 ? 3 : 1)); y = nd.getUTCFullYear(); m = nd.getUTCMonth()+1; d = nd.getUTCDate(); wd = nd.getUTCDay(); }
    const k = y*10000 + m*100 + d; if (k !== lastKey){ list.push({ y, m, d, wd }); lastKey = k; }
    return { b, clock, di: list.length - 1 };
  });
  W.cal = new ListCalendar(list);
  if (daily){ W.buildDaily = false; for (const r of rows){ const D = W.daily.NQ; while (D.n < r.di) D.push(r.b.o, r.b.o, r.b.o, r.b.o, 0); if (D.n === r.di) D.push(r.b.o, r.b.h, r.b.l, r.b.c, r.b.v); } W.days = list.length; }
  else { for (const r of rows){ if (r.clock >= 1020 && r.clock < 1080) continue; W.tracker.add(r.b.o, r.b.h, r.b.l, r.b.c, r.b.v, r.clock, r.di); } W.tracker.endDay(); W.days = list.length; }
  W.daily.NQ.base = 0;
  return { W, daily, step, days: list.length, bars: bars.length };
}
function csvCompatible(def, info){
  if (info.daily) return !def.intra && ['williams_vb','rsi2','ibs','tom','bh','turtle','cta','wyckoff'].includes(def.id);
  if (def.intra){ const need = def.tf === '1m' ? 1 : def.tf === '5m' ? 5 : 15; return info.step <= need + 0.01; }
  return ['williams_vb','rsi2','ibs','tom','bh','turtle','cta','wyckoff'].includes(def.id) && info.days > 260;
}
function* runCsv(info, params){
  const W = info.W, eng = new Engine(W, [], { probFilter: false, kelly: false }), out = [];
  for (const def of STRATS){
    if (!csvCompatible(def, info)) continue;
    const a = def.intra ? W.m1.base : 0, b = def.intra ? W.m1.n : W.daily.NQ.n;
    const run = new Runner(eng, def, params[def.id] || null, a, b);
    while (!run.step(def.intra ? 4000 : 200)) yield { id: def.id };
    const R = run.R, st = acctStats(R), res = run.result();
    out.push({ def, R, st, res });
    yield { id: def.id, done: true };
  }
  return out;
}
