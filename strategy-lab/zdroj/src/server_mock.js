/* ===================== UKÁZKOVÝ ZDROJ DAT PRO SERVER (simulátor ve tvaru reálných API) ===================== */
const _mFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12: false });
function nyToUtc(isoDate, clock){
  const [y, m, d] = isoDate.split('-').map(Number), hh = Math.floor(clock/60), mm = clock % 60;
  let t = Date.UTC(y, m-1, d, hh, mm) + 5*3600000;
  for (let k = 0; k < 2; k++){ const P = {}; for (const x of _mFmt.formatToParts(new Date(t))) P[x.type] = x.value; const got = Date.UTC(+P.year, +P.month-1, +P.day, +P.hour % 24, +P.minute); t += Date.UTC(y, m-1, d, hh, mm) - got; }
  return t;
}
const _isoAdd = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m-1, d) + n*86400000); return t.toISOString().slice(0, 10); };
function makeMock(seed){
  const nHist = 2600, nIntra = 30, now = new Date(), P = {}; for (const x of _mFmt.formatToParts(now)) P[x.type] = x.value;
  const cal = calendarEndingAt(+P.year, +P.month, +P.day, nHist + nIntra);
  const W = newWorld('sim', cal); W.intraFrom = nHist; const sim = new Sim(W, seed, {}), gen = new IntraGen(W, sim);
  const m1 = [], m1d = [], dIso = d => cal.iso(d);
  for (let d = 0; d < nHist; d++){ const plan = sim.beginDay(d); sim.genUSDaily(plan); sim.finalizeDay(d); }
  let d = nHist;
  const pushBar = (i, day) => { const M = W.m1, k = M.X('K', i), date = k >= 1080 ? _isoAdd(dIso(day), -1) : dIso(day);
    m1.push([nyToUtc(date, k), M.o(i), M.h(i), M.l(i), M.c(i), M.v(i)]); m1d.push(day); };
  const runDay = () => { const plan = sim.beginDay(d); gen.beginDay(d, plan); while (!gen.done){ const i = gen.step(); pushBar(i, d); } sim.finalizeDay(d); d++; };
  for (let k = 0; k < nIntra; k++) runDay();
  const trim = () => { if (m1.length > 45*1380){ const cut = m1.length - 40*1380; m1.splice(0, cut); m1d.splice(0, cut); } if (W.m1.C.length > 50*1380){ W.m1.trim(40*1380); W.s5.trim(40*276); W.s15.trim(40*92); W.s60.trim(40*23); } };
  trim();
  const rowsOf = (sym, from, to) => { const S = W.daily[sym], out = []; for (let x = from; x < to; x++) if (S.has(x)) out.push([dIso(x), S.o(x), S.h(x), S.l(x), S.c(x), S.v(x)]); return out; };
  const map = { WORLD: 'WORLD', BOND20: 'BOND20', BOND7: 'BOND7', GOLD: 'GOLD', COMM: 'COMM', EURUSD: 'EURUSD' };
  function earnings(){ const out = {}; for (const st of W.stocks){ const L = [];
      for (let k = 1; k < st.F.length; k++){ const F = st.F[k]; if (F.d <= 0) continue; const est = F.epsQ/(1 + 0.05*F.sue); L.push({ rep: dIso(F.d), eps: +F.epsQ.toFixed(4), est: +est.toFixed(4), sp: +((F.epsQ - est)/Math.abs(est)*100).toFixed(3) }); }
      out[st.sym] = L; } return out; }
  function macro(upto){ const cpi = [], ff = [], y30 = [], nfp = []; let idx = 240, lvl = 140000, lastM = '';
    for (let x = 0; x < upto; x++){ const M = W.macro[x]; if (!M) continue; const iso = dIso(x); ff.push([iso, +M.rate.toFixed(3)]); y30.push([iso, +M.y20.toFixed(3)]);
      const mo = iso.slice(0, 7) + '-01'; if (mo !== lastM){ lastM = mo; idx *= 1 + M.pi/1200; lvl += 120 + 25*(M.g - 50); cpi.push([mo, +idx.toFixed(3)]); nfp.push([mo, Math.round(lvl)]); } }
    return { cpi, ff, y30, nfp }; }
  function sentiment(from, to){ const o = {}; for (const st of W.stocks){ const D = {}; for (let x = from; x < to; x++) if (st.sent[x] !== undefined) D[dIso(x)] = +st.sent[x].toFixed(4); o[st.sym] = D; } return o; }
  function eventsOut(from, to){ const out = []; for (let x = from; x < to + 1; x++) for (const e of (W.events[x] || [])) if (e.type !== 'EARN') out.push({ date: dIso(x), clock: e.clock, type: e.type, name: e.name, exp: e.exp, act: e.act, z: e.z, react: e.react, unit: e.unit }); return out; }
  return {
    bundle(){
      const daily = {}; for (const k in map) daily[k] = rowsOf(k, 0, d); for (const st of W.stocks) daily[st.sym] = rowsOf(st.sym, 0, d);
      return { v: 1, source: { nq: 'Simulátor (ukázkový režim)', av: 'Simulátor (ukázkový režim)' }, generatedAt: Date.now(), nqHist: rowsOf('NQ', 0, m1d.length ? m1d[0] : d), nq1m: m1.slice(), daily,
        stocks: W.stocks.map(s => ({ sym: s.sym, name: s.name, sec: s.sec })), pairs: PAIRS, earnings: earnings(), overview: Object.fromEntries(W.stocks.map(s => [s.sym, { roe: s.roic, margin: 0.15, growth: s.g, de: s.de }])),
        sentiment: sentiment(0, d), macro: macro(d), events: eventsOut(0, d + 1), lagMin: 0, lastDaily: dIso(d - 1) };
    },
    step(n){ for (let k = 0; k < n; k++){ if (gen.done){ const plan = sim.beginDay(d); gen.beginDay(d, plan); } const i = gen.step(); pushBar(i, d); if (gen.done){ sim.finalizeDay(d); d++; } } trim(); },
    since(ts){ let lo = 0, hi = m1.length; while (lo < hi){ const m = (lo + hi) >> 1; if (m1[m][0] <= ts) lo = m + 1; else hi = m; } return m1.slice(lo, lo + 20000); },
    dailySince(since){ const daily = {}; let from = 0; while (from < d && dIso(from) < since) from++; for (const k in map) daily[k] = rowsOf(k, from, d); for (const st of W.stocks) daily[st.sym] = rowsOf(st.sym, from, d);
      const mc = macro(d); for (const k in mc) mc[k] = mc[k].slice(-40);
      return { daily, macro: mc, sentiment: sentiment(from, d), earnings: earnings(), events: eventsOut(Math.max(0, from - 1), d + 1), lastDaily: dIso(d - 1) }; },
  };
}
module.exports = { makeMock };
