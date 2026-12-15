/* ===================== ŽIVÝ REŽIM: reálná data → svět labu ===================== */
const LIVE_ASSETS = { WORLD: 'Akcie svět (EFA)', BOND20: 'Dluhopisy 20+ let (TLT)', BOND7: 'Dluhopisy 7–10 let (IEF)', GOLD: 'Zlato (GLD)', COMM: 'Komodity (DBC)', EURUSD: 'EUR/USD' };
const _nyFmt = (typeof Intl !== 'undefined') ? new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', weekday:'short', hour12: false }) : null;
const isoOf = (y, m, d) => y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0');
function sessionOf(ms){
  // NQ seance začíná v 18:00 NY a patří k následujícímu obchodnímu dni
  const P = nyParts(ms, _nyFmt); const clock = P.hh*60 + P.mm; let y = P.y, m = P.m, d = P.d;
  if (clock >= 1080){ const nd = new Date(Date.UTC(y, m-1, d) + 86400000*(P.wd === 5 ? 3 : P.wd === 6 ? 2 : 1)); y = nd.getUTCFullYear(); m = nd.getUTCMonth()+1; d = nd.getUTCDate(); }
  return { date: isoOf(y, m, d), clock };
}
class LiveCalendar extends ListCalendar {
  constructor(dates){ super(dates.map(s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d, wd: new Date(Date.UTC(y, m-1, d)).getUTCDay(), iso: s }; })); this.idx = new Map(dates.map((s, k) => [s, k])); }
  add(s){ if (this.idx.has(s)) return this.idx.get(s); const [y, m, d] = s.split('-').map(Number); this.list.push({ y, m, d, wd: new Date(Date.UTC(y, m-1, d)).getUTCDay(), iso: s }); this.idx.set(s, this.list.length - 1); return this.list.length - 1; }
  get(d){ if (d < this.list.length) return this.list[d]; const last = this.list[this.list.length - 1]; let t = Date.UTC(last.y, last.m - 1, last.d), k = this.list.length - 1;
    while (k < d){ t += 86400000; const wd = new Date(t).getUTCDay(); if (wd !== 0 && wd !== 6) k++; } const dt = new Date(t); return { y: dt.getUTCFullYear(), m: dt.getUTCMonth()+1, d: dt.getUTCDate(), wd: dt.getUTCDay() }; }
  isMonthEnd(d){ return this.get(d).m !== this.get(d+1).m; }
  dtme(d){ let k = 0; while (this.get(d + k + 1).m === this.get(d).m) k++; return k; }
}
const asOf = (rows, date) => { let lo = 0, hi = rows.length - 1, ans = -1; while (lo <= hi){ const m = (lo + hi) >> 1; if (rows[m][0] <= date){ ans = m; lo = m + 1; } else hi = m - 1; } return ans; };
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m-1, d) + n*86400000); return isoOf(t.getUTCFullYear(), t.getUTCMonth()+1, t.getUTCDate()); };
function firstFriday(y, m){ for (let d = 1; d <= 7; d++) if (new Date(Date.UTC(y, m-1, d)).getUTCDay() === 5) return isoOf(y, m, d); }

class LiveLab {
  constructor(bundle, cfg){
    this.cfg = Object.assign({ probFilter: true, kelly: true, seed: 1 }, cfg || {}); this.live = true; this.B = bundle; this.ready = false;
    this.sim = { A: {}, regime: null, live: true };
    const days = new Set(bundle.nqHist.map(r => r[0])); this.m1 = bundle.nq1m.map(r => { const s = sessionOf(r[0]); days.add(s.date); return { t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], v: r[5], date: s.date, clock: s.clock }; }).filter(b => !(b.clock >= 1020 && b.clock < 1080));
    const dates = [...days].sort(); const cal = new LiveCalendar(dates);
    const W = this.W = newWorld('live', cal); W.pairs = bundle.pairs || [];
    W.daily.NQ = new Series('NQ', '1d'); W.symInfo.NQ = { name: 'NQ – E-mini Nasdaq-100 futures (CME)', cls: 'fut' };
    for (const k in LIVE_ASSETS){ W.daily[k] = new Series(k, '1d'); W.symInfo[k] = { name: LIVE_ASSETS[k], cls: k === 'EURUSD' ? 'fx' : 'etf' }; }
    for (const s of bundle.stocks){ W.daily[s.sym] = new Series(s.sym, '1d'); W.symInfo[s.sym] = { name: s.name, cls: 'stock', sec: s.sec };
      const st = { sym: s.sym, sec: s.sec, name: s.name, idx: W.stocks.length, beta: 1, off: 0, F: [], fAt: [], sent: [], q: 0, lastE: -1, nextE: null }; W.stocks.push(st); W.stockMap[s.sym] = st; }
    this.firstM1Date = this.m1.length ? this.m1[0].date : null;
    W.intraFrom = this.firstM1Date ? cal.idx.get(this.firstM1Date) : dates.length;
    this.nqHist = new Map(bundle.nqHist.map(r => [r[0], r]));
    this.dailyRows = {}; for (const k in bundle.daily) this.dailyRows[k] = new Map(bundle.daily[k].map(r => [r[0], r]));
    this.macro = bundle.macro || {}; this.sentRows = bundle.sentiment || {}; this.earn = bundle.earnings || {}; this.over = bundle.overview || {};
    this.eventsByDate = new Map(); for (const e of (bundle.events || [])){ (this.eventsByDate.get(e.date) || this.eventsByDate.set(e.date, []).get(e.date)).push(e); }
    this.eng = new Engine(W, STRATS, { probFilter: this.cfg.probFilter, kelly: this.cfg.kelly, seed: 7 });
    this.d = 0; this.open = -1; this.k1 = 0; this.lastTs = this.m1.length ? this.m1[this.m1.length-1].t : 0; this.lag = bundle.lagMin;
    this.fg = 50; this.lastDaily = bundle.lastDaily || null;
    if (this.cfg.brain) Lab.prototype.applyBrain.call(this, this.cfg.brain);
  }
  // denní data jednoho dne pro všechny symboly (forward fill, když chybí)
  pushDaily(d){
    const W = this.W, date = W.cal.get(d).iso;
    if (d < W.intraFrom){ const D = W.daily.NQ, r = this.nqHist.get(date); while (D.n < d){ const p = D.n ? D.c(D.n-1) : r[4]; D.push(p, p, p, p, 0); }
      if (D.n === d){ if (r) D.push(r[1], r[2], r[3], r[4], r[5]); else { const p = D.c(d-1); D.push(p, p, p, p, 0); } } }
    for (const sym in W.daily){ if (sym === 'NQ') continue; const S = W.daily[sym], rows = this.dailyRows[sym]; if (S.n !== d) continue;
      const r = rows && rows.get(date);
      if (r) S.push(r[1], r[2], r[3], r[4], r[5]);
      else if (S.n > 0){ const p = S.c(S.n - 1); S.push(p, p, p, p, 0); }
      else { const first = rows && [...rows.values()].sort((a, b) => a[0] < b[0] ? -1 : 1).find(x => x[0] >= date); const p = first ? first[1] : 1; S.push(p, p, p, p, 0); } }
  }
  macroAt(d){
    const date = this.W.cal.get(d).iso, M = this.macro, val = (rows, dt) => { if (!rows || !rows.length) return null; const k = asOf(rows, dt); return k >= 0 ? rows[k][1] : null; };
    const rate = val(M.ff, date), y30 = val(M.y30, date);
    // CPI za měsíc M je známé zhruba od 13. dne měsíce M+1, NFP od prvního pátku měsíce M+1
    let pi = null; if (M.cpi && M.cpi.length){ const rel = M.cpi.filter(r => addDays(r[0], 43) <= date); if (rel.length > 12){ const a = rel[rel.length-1][1], b = rel[rel.length-13][1]; pi = (a/b - 1)*100; } }
    let g = null; if (M.nfp && M.nfp.length){ const rel = M.nfp.filter(r => { const [y, m] = r[0].split('-').map(Number); const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1; return firstFriday(ny, nm) <= date; });
      if (rel.length > 4){ const ch = [1,2,3].map(k => rel[rel.length-k][1] - rel[rel.length-k-1][1]); g = clamp(50 + (mean(ch) - 120)/25, 40, 60); } }
    return { rate: rate === null ? 2 : rate, y20: y30 === null ? 4 : y30, pi: pi === null ? 2.5 : pi, g: g === null ? 50 : g };
  }
  finalize(d){
    // fundamenty, sentiment a makro ke konci dne d (jen informace známé k tomuto dni)
    const W = this.W, date = W.cal.get(d).iso;
    let above = 0, cnt = 0;
    for (const st of W.stocks){
      const E = this.earn[st.sym] || [], ov = this.over[st.sym] || {};
      const rep = E.filter(e => e.rep <= date);
      if (rep.length && rep[rep.length-1].rep !== st.lastRep){
        st.lastRep = rep[rep.length-1].rep; const q = rep.map(e => e.eps), n = q.length;
        const ttm = n >= 4 ? q[n-1] + q[n-2] + q[n-3] + q[n-4] : q[n-1]*4, ttmP = n >= 8 ? q[n-5] + q[n-6] + q[n-7] + q[n-8] : null;
        const yoyQ = n >= 5 && q[n-5] > 0 ? q[n-1]/q[n-5] - 1 : 0, yoyA = ttmP && ttmP > 0 ? ttm/ttmP - 1 : yoyQ;
        const sps = rep.slice(-9, -1).map(e => e.sp).filter(x => isFinite(x)), last = rep[rep.length-1], sd = sps.length >= 3 ? Math.max(2, stdev(sps)) : 8;
        const sue = isFinite(last.sp) ? clamp(last.sp/sd, -4, 4) : 0;
        let f = 0; f += ttm > 0 ? 1 : 0; f += yoyA > 0 ? 1 : 0; f += yoyQ > 0 ? 1 : 0; f += n >= 2 && q[n-1] > q[n-2] ? 1 : 0; f += sue > 0 ? 1 : 0; f += (ov.roe || 0) > 0.1 ? 1 : 0; f += (ov.de === undefined || ov.de === null ? 0.5 : ov.de) < 1 ? 1 : 0; f += (ov.margin || 0) > 0.1 ? 1 : 0; f += n >= 3 && q[n-2] > q[n-3] ? 1 : 0;
        st.F.push({ d, ttm, epsQ: q[n-1], yoyQ, yoyA, g: clamp(isFinite(ov.growth) ? ov.growth : yoyA, -0.05, 0.4), roic: isFinite(ov.roe) ? ov.roe : 0.1, de: isFinite(ov.de) ? ov.de : 0.5, fscore: f, sue, q: 0 });
        if (last.rep === date) st.lastE = d;
      }
      if (!st.F.length) st.F.push({ d, ttm: 0, epsQ: 0, yoyQ: 0, yoyA: 0, g: 0, roic: 0, de: 0.5, fscore: 0, sue: 0, q: 0 });
      st.fAt[d] = st.F.length - 1;
      const sr = this.sentRows[st.sym], sv = sr && sr[date];
      st.sent[d] = sv !== undefined ? clamp(sv, -1, 1) : (st.sent[d-1] || 0)*0.8;
      const S = W.daily[st.sym]; if (S.has(d)){ const s50 = ind(S, 'sma', 50, d); if (!isNaN(s50)){ cnt++; if (S.c(d) > s50) above++; } }
      const nx = E.find(e => e.rep > date); st.nextE = nx ? nx.rep : null;
    }
    const D = W.daily.NQ, c = D.c(d), sma125 = ind(D, 'sma', 125, d), v20 = ind(D, 'vol', 20, d), v252 = ind(D, 'vol', 252, d), breadth = cnt ? above/cnt : 0.5;
    let raw = 50; if (!isNaN(sma125)) raw += 30*Math.tanh((c/sma125 - 1)/0.06); if (!isNaN(v252)) raw -= 18*Math.tanh((v20 - v252)/0.004); raw += 25*(breadth - 0.5);
    this.fg = clamp(0.7*this.fg + 0.3*clamp(raw, 1, 99), 1, 99);
    const m = this.macroAt(d), r126 = d >= 126 && W.macro[d-126] ? W.macro[d-126].rate : m.rate;
    const fund = clamp(0.55*Math.tanh((m.g - 50)/3) - 0.3*Math.tanh((m.pi - 3)/1) - 0.25*Math.tanh((m.rate - r126)/0.75), -1, 1);
    W.macro[d] = { g: m.g, pi: m.pi, rate: m.rate, y20: m.y20, fg: this.fg, fund, breadth, regime: null };
    W.days = d + 1;
  }
  eventsFor(d){
    const W = this.W, date = W.cal.get(d).iso, ev = (this.eventsByDate.get(date) || []).map(e => ({ type: e.type, name: e.name, clock: e.clock, impact: 3, exp: e.exp === undefined ? null : e.exp, act: e.act === undefined ? null : e.act, z: e.z === undefined ? null : e.z, react: e.react || (e.type === 'NFP' ? 0.6 : -1), unit: e.unit || '' }));
    for (const st of W.stocks) for (const e of (this.earn[st.sym] || [])) if (e.rep === date) ev.push({ type: 'EARN', sym: st.sym, name: 'Výsledky ' + st.sym, clock: 0, impact: 1 });
    W.events[d] = ev;
  }
  beginDay(d){ this.eventsFor(d); this.eng.onDayStart(d); this.open = d; }
  closeDay(d, live){
    const W = this.W; W.tracker.endDay(); this.pushDaily(d); this.finalize(d); this.eng.onDay(d, live); this.open = -1; this.d = d + 1;
    if (W.m1.C.length > (KEEP_DAYS + 3)*1380){ W.m1.trim(KEEP_DAYS*1380); W.s5.trim(KEEP_DAYS*276); W.s15.trim(KEEP_DAYS*92); W.s60.trim(KEEP_DAYS*23); }
  }
  addBar(b, live){
    const W = this.W, d = W.cal.add(b.date);
    if (this.open >= 0 && d !== this.open) this.closeDay(this.open, live);
    if (this.open < 0){ for (let x = this.d; x < d; x++){ this.eventsFor(x); this.eng.onDayStart(x); const D = W.daily.NQ; if (D.n === x){ const p = D.c(D.n - 1); D.push(p, p, p, p, 0); } this.pushDaily(x); this.finalize(x); this.eng.onDay(x, live); this.d = x + 1; } this.beginDay(d); }
    const i = W.tracker.add(b.o, b.h, b.l, b.c, b.v, b.clock, d); this.eng.onM1(i); this.lastTs = b.t;
  }
  *warmup(){
    const W = this.W, N = W.intraFrom;
    for (let d = 0; d < N; d++){ this.eventsFor(d); this.eng.onDayStart(d); this.pushDaily(d); this.finalize(d); this.eng.onDay(d, false); this.d = d + 1; if (d % 20 === 19){ this.eng.pumpAll(); yield { phase: 'hist', k: d + 1, of: N }; } }
    let lastDate = null, k = 0;
    for (const b of this.m1){ this.addBar(b, false); if (b.date !== lastDate){ lastDate = b.date; k++; if (k % 2 === 0) yield { phase: 'intra', k, of: Math.max(k, 30) }; } }
    this.ready = true;
  }
  feed(bars){ let n = 0; for (const r of bars){ if (r[0] <= this.lastTs) continue; const s = sessionOf(r[0]); if (s.clock >= 1020 && s.clock < 1080) continue; this.addBar({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], v: r[5], date: s.date, clock: s.clock }, true); n++; } return n; }
  mergeDaily(u){
    for (const k in (u.daily || {})){ const M = this.dailyRows[k] || (this.dailyRows[k] = new Map()); for (const r of u.daily[k]) M.set(r[0], r); }
    for (const k in (u.macro || {})){ const rows = this.macro[k] || (this.macro[k] = []); const have = new Set(rows.map(r => r[0])); for (const r of u.macro[k]) if (!have.has(r[0])) rows.push(r); rows.sort((a, b) => a[0] < b[0] ? -1 : 1); }
    for (const s in (u.sentiment || {})){ this.sentRows[s] = Object.assign(this.sentRows[s] || {}, u.sentiment[s]); }
    for (const s in (u.earnings || {})) this.earn[s] = u.earnings[s];
    for (const e of (u.events || [])){ const L = this.eventsByDate.get(e.date) || []; if (!L.some(x => x.type === e.type)) L.push(e); this.eventsByDate.set(e.date, L); }
    if (u.lastDaily) this.lastDaily = u.lastDaily;
  }
  maybeClose(nowMs){ if (this.open < 0) return false; const s = sessionOf(nowMs), cur = this.W.cal.get(this.open).iso; if (s.date > cur || (s.date === cur && s.clock >= 1020 && s.clock < 1080)){ this.closeDay(this.open, this.ready); return true; } return false; }
  now(){ return Lab.prototype.now.call(this); }
  brain(){ const b = Lab.prototype.brain.call(this); b.mode = 'live'; return b; }
  applyBrain(b){ return Lab.prototype.applyBrain.call(this, b); }
}
