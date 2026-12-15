/* ===================== SIMULÁTOR TRHU ===================== */
const ANOMALIES = [
  { k:'trend',    name:'Trendová perzistence', desc:'Režimy trhu (býčí, range, medvědí, krize) trvají týdny až roky a ostatní aktiva mají pomalý vlastní drift. Na tom vydělává trend following (Turtle, CTA, Faber, Dual Momentum).' },
  { k:'meanrev',  name:'Krátkodobý návrat k průměru', desc:'Po dni zavřeném u minima (nízké IBS) nebo po propadu bývá další den mírně nahoru a reziduální výnosy akcií se druhý den částečně vrací. Na tom stojí RSI(2), IBS a stat-arb.' },
  { k:'volclust', name:'Shlukování volatility', desc:'Klidné dny následují klidné a bouřlivé bouřlivé (GARCH). Ovlivňuje velikost stopů a pozic.' },
  { k:'sweeps',   name:'Lov likvidity / Judas swing', desc:'Část dní začne falešným pohybem, který vybere stopky za asijským nebo londýnským high/low (nebo za rozpětím 9:30–10:00), pak se otočí s displacementem, vrátí se do FVG a pokračuje k likviditě. Směr dne navíc souvisí s denním biasem (kde včera zavřel). Na tom stojí ICT modely.' },
  { k:'orb',      name:'Momentum otevíracího rozpětí', desc:'Na trendových dnech určí směr dne už první minuty po 9:30. Bez této anomálie první hodina trendových dnů často klame.' },
  { k:'news',     name:'Pokračování po makro zprávách', desc:'Po CPI, NFP a FOMC trh v 65 % případů pokračuje ve směru první reakce. Bez anomálie je to 50/50.' },
  { k:'tom',      name:'Efekt přelomu měsíce', desc:'Poslední obchodní den v měsíci a první 3 dny nového měsíce mají mírně kladný drift (přítoky peněz z penzí a mezd).' },
  { k:'value',    name:'Návrat k fundamentální hodnotě', desc:'Cena akcie se pomalu stahuje k férové hodnotě (zisk × férové P/E) a kvalitní firmy mají malou prémii. Na tom stojí Graham, Buffett a Magic Formula.' },
  { k:'pead',     name:'Drift po výsledcích (PEAD)', desc:'Po pozitivním nebo negativním překvapení ve výsledcích cena driftuje stejným směrem ještě asi 60 dní (Ball & Brown 1968).' },
  { k:'senti',    name:'Sentiment', desc:'Zprávový sentiment akcie (−1 až 1) mírně předpovídá další dny (studie Bloombergu). Extrémní strach indexu je kontrariánsky kladný, extrémní chamtivost mírně záporná.' },
  { k:'macro',    name:'Makro řídí režimy', desc:'Slabý růst (PMI pod 48,5) zvyšuje šanci na medvědí trh, silný růst zase na býčí. Proto mají fundamenty v labu prediktivní hodnotu.' },
  { k:'pairs',    name:'Kointegrované páry', desc:'BANK/POJI a KOVO/OCEL sdílí faktor a jejich spread se vrací k průměru (poločas ~12 dní). Na tom stojí párové obchodování.' },
];
const DEFAULT_ANOM = Object.fromEntries(ANOMALIES.map(a => [a.k, true]));

const REG = [
  { name:'Býčí trend',    mu: 0.0011,  sig: 0.0105 },
  { name:'Range',         mu: 0.0000,  sig: 0.0120 },
  { name:'Medvědí trend', mu:-0.0010,  sig: 0.0180 },
  { name:'Krize',         mu:-0.0040,  sig: 0.0350 },
];
const TRANS = [
  [0.9955, 0.0030, 0.0010, 0.0005],
  [0.0060, 0.9900, 0.0035, 0.0005],
  [0.0040, 0.0060, 0.9880, 0.0020],
  [0.0200, 0.0100, 0.0200, 0.9500],
];
const DAILY_ASSETS = [
  { sym:'NQ',     name:'NQ – Nasdaq 100 futures', cls:'fut', p0: 4200 },
  { sym:'WORLD',  name:'Akcie svět mimo USA',     cls:'etf', p0: 50 },
  { sym:'BOND20', name:'Dluhopisy USA 20+ let',   cls:'etf', p0: 120 },
  { sym:'BOND7',  name:'Dluhopisy USA 7–10 let',  cls:'etf', p0: 105 },
  { sym:'GOLD',   name:'Zlato',                   cls:'fut', p0: 1200 },
  { sym:'COMM',   name:'Komodity (koš)',          cls:'etf', p0: 20 },
  { sym:'EURUSD', name:'EUR/USD',                 cls:'fx',  p0: 1.10 },
];
const STOCK_DEFS = [
  ['CHIP','tech','Polovodiče'],['SOFT','tech','Software'],['DRON','tech','Drony a robotika'],['GAME','tech','Herní studio'],
  ['BIOT','zdrav','Biotechnologie'],['MEDI','zdrav','Zdravotnické přístroje'],['FARM','zdrav','Farmacie'],
  ['BANK','fin','Banka'],['POJI','fin','Pojišťovna'],
  ['KOVO','prum','Strojírenství'],['OCEL','prum','Ocelárny'],['STAV','prum','Stavebnictví'],['LOGI','prum','Logistika'],['SKLO','prum','Sklárny'],
  ['AUTO','spot','Automobilka'],['PIVO','spot','Pivovar'],['RETL','spot','Maloobchod'],['HOTL','spot','Hotely'],
  ['ENRG','ener','Ropa a plyn'],['SOLR','ener','Solární energie'],['CHEM','mat','Chemie'],['LESY','mat','Dřevo a papír'],
  ['TELC','tel','Telekomunikace'],['VLTA','util','Energetická síť'],
];
const PAIRS = [['BANK','POJI'], ['KOVO','OCEL']];
const SECTOR_NAMES = { tech:'Technologie', zdrav:'Zdravotnictví', fin:'Finance', prum:'Průmysl', spot:'Spotřební', ener:'Energie', mat:'Materiály', tel:'Telekomunikace', util:'Utility' };

function volMult(c){
  if (c >= 1080 || c < 120) return 0.42;  // Asie 18:00–02:00
  if (c < 300) return 0.85;                // Londýn
  if (c < 510) return 0.55;
  if (c < 570) return 0.75;                // 8:30 zprávy
  if (c < 630) return 1.7;                 // otevření NY
  if (c < 690) return 1.2;
  if (c < 810) return 0.7;                 // oběd
  if (c < 900) return 0.95;
  if (c < 960) return 1.25;                // power hour
  return 0.5;
}
function newWorld(kind, cal){
  const W = { kind, cal,
    m1: new Series('NQ','1m', ['K','Dd','vwap','vstd','asH','asL','lnH','lnL','onH','onL','rtH','rtL','e5','e15','e60']),
    s5: new Series('NQ','5m', ['j','K','Dd']), s15: new Series('NQ','15m', ['j','K','Dd']), s60: new Series('NQ','60m', ['j','K','Dd']),
    sess: [], daily: {}, macro: [], events: [], stocks: [], stockMap: {}, symInfo: {}, days: 0, intraFrom: -1, hidden: [], buildDaily: true };
  W.tracker = new Tracker(W);
  return W;
}

/* ---------- Tracker: seance, VWAP, likvidita, profil, agregace TF ---------- */
class Tracker {
  constructor(W){ this.W = W; this.day = -1; this.agg = { 5: null, 15: null, 60: null }; }
  startDay(d, o){
    const W = this.W, D = W.daily.NQ, prev = W.sess[d-1];
    const S = { d, start: W.m1.n, dayOpen: o, nyMid: null, rthOpen: null, rthC: null, va: null };
    if (D && D.has(d-1)){ S.pdh = D.h(d-1); S.pdl = D.l(d-1); S.pdc = D.c(d-1); S.pdo = D.o(d-1); }
    else { S.pdh = o; S.pdl = o; S.pdc = o; S.pdo = o; }
    if (D && D.has(d-2)){ S.ppdh = D.h(d-2); S.ppdl = D.l(d-2); S.ppdc = D.c(d-2); } else { S.ppdh = S.pdh; S.ppdl = S.pdl; S.ppdc = S.pdc; }
    S.pdMid = (S.pdh + S.pdl) / 2;
    S.prthC = prev && prev.rthC !== null ? prev.rthC : S.pdc;
    S.pva = prev && prev.va ? prev.va : null;
    W.sess[d] = S; this.day = d; this.S = S;
    this.as = [NaN, NaN]; this.ln = [NaN, NaN]; this.on = [-Infinity, Infinity]; this.rt = [NaN, NaN];
    this.gpv = 0; this.gv = 0; this.gpv2 = 0; this.prof = new Map(); this.bin = Math.max(NQ_TICK, tick(o * 0.00015, NQ_TICK));
    this.dO = o; this.dH = -Infinity; this.dL = Infinity; this.dV = 0; this.dC = o; this.agg = { 5: null, 15: null, 60: null };
  }
  add(o, h, l, c, v, clock, d){
    const W = this.W, M = W.m1, X = M.x;
    if (d !== this.day){ if (this.day >= 0) this.endDay(); this.startDay(d, o); }
    const S = this.S;
    const i = M.push(o, h, l, c, v);
    X.K.push(clock); X.Dd.push(d);
    this.dH = Math.max(this.dH, h); this.dL = Math.min(this.dL, l); this.dV += v; this.dC = c;
    if (clock === 0 && S.nyMid === null) S.nyMid = o;
    if (clock >= 570 && clock < 1020 && S.rthOpen === null){ S.rthOpen = o; this.gpv = 0; this.gv = 0; this.gpv2 = 0; }
    // Asie 20:00–02:00
    if (clock >= 1200 || clock < 120){ this.as[0] = isNaN(this.as[0]) ? h : Math.max(this.as[0], h); this.as[1] = isNaN(this.as[1]) ? l : Math.min(this.as[1], l); }
    if (clock >= 120 && clock < 510){ this.ln[0] = isNaN(this.ln[0]) ? h : Math.max(this.ln[0], h); this.ln[1] = isNaN(this.ln[1]) ? l : Math.min(this.ln[1], l); }
    if (clock >= 1080 || clock < 570){ this.on[0] = Math.max(this.on[0], h); this.on[1] = Math.min(this.on[1], l); }
    if (clock >= 570 && clock < 960){ this.rt[0] = isNaN(this.rt[0]) ? h : Math.max(this.rt[0], h); this.rt[1] = isNaN(this.rt[1]) ? l : Math.min(this.rt[1], l);
      const nb = Math.max(1, Math.min(8, Math.round((h - l) / this.bin))); const vv = v / nb;
      for (let k = 0; k < nb; k++){ const px = nb === 1 ? (h+l+c)/3 : l + (h-l)*(k+0.5)/nb; const b = Math.floor(px / this.bin); this.prof.set(b, (this.prof.get(b)||0) + vv); } }
    const tp = (h + l + c) / 3; this.gpv += tp*v; this.gv += v; this.gpv2 += tp*tp*v;
    const vw = this.gv > 0 ? this.gpv / this.gv : c;
    X.vwap.push(vw); X.vstd.push(this.gv > 0 ? Math.sqrt(Math.max(0, this.gpv2/this.gv - vw*vw)) : 0);
    X.asH.push(this.as[0]); X.asL.push(this.as[1]); X.lnH.push(this.ln[0]); X.lnL.push(this.ln[1]);
    X.onH.push(this.on[0]); X.onL.push(this.on[1]); X.rtH.push(this.rt[0]); X.rtL.push(this.rt[1]);
    if (clock === 959){ S.rthC = c; this.computeVA(); }
    const m = clockToSessMin(clock);
    for (const n of [5, 15, 60]){
      const ser = n === 5 ? W.s5 : n === 15 ? W.s15 : W.s60, key = 'e' + n, bucket = Math.floor(m / n);
      let A = this.agg[n], done = -1;
      if (A && A.b !== bucket){ done = this.flushAgg(n, ser, i - 1); A = null; }
      if (!A){ A = this.agg[n] = { b: bucket, o, h, l, c, v }; } else { A.h = Math.max(A.h, h); A.l = Math.min(A.l, l); A.c = c; A.v += v; }
      if (m % n === n - 1) done = this.flushAgg(n, ser, i);
      X[key].push(done);
    }
    return i;
  }
  flushAgg(n, ser, j){
    const A = this.agg[n]; if (!A) return -1; this.agg[n] = null;
    const k = ser.push(A.o, A.h, A.l, A.c, A.v); const M = this.W.m1;
    ser.x.j.push(j); ser.x.K.push(M.X('K', Math.max(M.base, j))); ser.x.Dd.push(this.day); return k;
  }
  computeVA(){
    const S = this.S; if (!this.prof.size) return;
    const keys = [...this.prof.keys()].sort((a,b) => a-b); const vols = keys.map(k => this.prof.get(k));
    let tot = 0, pi = 0; for (let k = 0; k < vols.length; k++){ tot += vols[k]; if (vols[k] > vols[pi]) pi = k; }
    let lo = pi, hi = pi, cum = vols[pi];
    while (cum < 0.7 * tot && (lo > 0 || hi < vols.length - 1)){
      const up = hi < vols.length-1 ? vols[hi+1] : -1, dn = lo > 0 ? vols[lo-1] : -1;
      if (up >= dn){ hi++; cum += up; } else { lo--; cum += dn; }
    }
    S.va = { vah: (keys[hi]+1)*this.bin, val: keys[lo]*this.bin, poc: (keys[pi]+0.5)*this.bin };
  }
  endDay(){
    const W = this.W, M = W.m1, last = M.n - 1;
    for (const n of [5, 15, 60]){ const ser = n === 5 ? W.s5 : n === 15 ? W.s15 : W.s60; if (this.agg[n]){ const k = this.flushAgg(n, ser, last); M.x['e'+n][last - M.base] = k; } }
    if (!this.S.va) this.computeVA();
    if (this.S.rthC === null) this.S.rthC = this.dC;
    if (W.buildDaily){ const D = W.daily.NQ; while (D.n < this.day) D.push(this.dO, this.dO, this.dO, this.dO, 0); if (D.n === this.day) D.push(this.dO, this.dH, this.dL, this.dC, this.dV); }
    this.day = -1;
  }
}

/* ---------- Denní model: režimy, makro, sentiment, aktiva, akcie ---------- */
class Sim {
  constructor(W, seed, anom){
    this.W = W; this.rng = makeRng(seed); this.A = Object.assign({}, DEFAULT_ANOM, anom || {});
    const r = this.rng;
    this.regime = 0; this.h = REG[0].sig ** 2; this.lastR = 0; this.lastIBS = 0.5; this.lastEps = 0;
    this.g = 52; this.pi = 1.6; this.rate = 0.25; this.y20 = 2.6; this.y7 = 2.0; this.lastCPI = 1.6; this.lastNFP = 180; this.fg = 55;
    this.drift = { GOLD: 0, COMM: 0, EURUSD: 0, WORLD: 0 };
    for (const a of DAILY_ASSETS){ W.daily[a.sym] = new Series(a.sym, '1d'); W.symInfo[a.sym] = { name: a.name, cls: a.cls }; }
    STOCK_DEFS.forEach(([sym, sec, name], idx) => {
      const q = r()*2 - 1, tech = sec === 'tech';
      const st = { sym, sec, name, idx, q, g: clamp(0.03 + 0.2*r() + (tech ? 0.08 : 0), -0.05, 0.4), beta: clamp(0.65 + 0.75*r() + (tech ? 0.25 : 0) - (sec === 'util' ? 0.3 : 0), 0.3, 1.9),
        sig: 0.011 + 0.014*r() + (tech ? 0.004 : 0), de: clamp(0.15 + 1.4*r()*(1 - 0.4*q), 0.05, 2.5), off: (idx*11) % 63,
        epsQ: [], lastE: 0, pead: { left: 0, mag: 0 }, s: 0, sue: 0, fscore: 5, F: [], fAt: [], sent: [], pair: null };
      st.roic = clamp(0.05 + 0.12*(q+1)/2 + 0.03*r.norm(), 0.01, 0.4);
      let e = 0.4 + 1.6*r(); const q0 = []; for (let k = 0; k < 8; k++){ q0.push(e); e *= 1 + st.g/4 + 0.03*r.norm(); } st.epsQ = q0;
      st.fairPE = () => clamp(8 + 55*st.g + 3*st.q, 7, 40);
      const ttm = sum(st.epsQ.slice(-4)); const p0 = ttm * st.fairPE() * Math.exp(0.35*r.norm());
      W.daily[sym] = new Series(sym, '1d'); W.symInfo[sym] = { name, cls: 'stock', sec }; W.stocks.push(st); W.stockMap[sym] = st; st.p0 = p0;
    });
    W.pairs = PAIRS;
    for (const [a, b] of PAIRS){ const A = W.stockMap[a], B = W.stockMap[b]; A.pair = b; B.pair = a; B.beta = A.beta; B.sig = A.sig; B.p0 = A.p0 * (0.8 + 0.4*r()); }
    this.pairS = PAIRS.map(() => 0); this.secShock = {}; this.prevIdio = {};
    this.snapF(0, true);
  }
  // fundamentální snapshot akcií (při reportu)
  snapF(d, init){
    for (const st of this.W.stocks){
      if (!init && (d + st.off) % 63 !== 0) continue;
      const q = st.epsQ, n = q.length, ttm = q[n-1]+q[n-2]+q[n-3]+q[n-4], ttmPrev = q[n-5]+q[n-6]+q[n-7]+q[n-8];
      const yoyQ = q[n-1] / q[n-5] - 1, yoyA = ttm / ttmPrev - 1;
      let f = 0; f += ttm > 0 ? 1 : 0; f += yoyA > 0 ? 1 : 0; f += st.q > -0.6 ? 1 : 0; f += st.q > 0 ? 1 : 0; f += st.de < 0.8 ? 1 : 0;
      f += st.deTrend === undefined || st.deTrend <= 0 ? 1 : 0; f += 1; f += yoyQ > st.g ? 1 : 0; f += this.rng() < 0.5 + 0.3*st.q ? 1 : 0;
      st.fscore = f;
      st.F.push({ d, ttm, epsQ: q[n-1], yoyQ, yoyA, g: st.g, roic: st.roic, de: st.de, fscore: f, sue: st.sue, q: st.q });
    }
  }
  genEvents(d){
    const W = this.W, cal = W.cal, r = this.rng, t = cal.get(d), tdom = cal.tdom(d), ev = [];
    if (tdom === 8){ const act = +(this.pi + 0.08*r.norm()).toFixed(2), exp = +(this.lastCPI + 0.5*(this.pi - this.lastCPI)).toFixed(2), z = (act - exp)/0.1;
      ev.push({ type:'CPI', name:'CPI – inflace (r/r)', clock: 510, impact: 3, exp, act, z, react: -1, unit: ' %' }); this.lastCPI = act; }
    if (t.wd === 5 && t.d <= 7){ const exp = Math.round(150 + 30*(this.g - 50)), act = Math.round(exp + 60*r.norm()), z = (act - exp)/60;
      ev.push({ type:'NFP', name:'NFP – nová pracovní místa (tis.)', clock: 510, impact: 3, exp, act, z, react: this.pi > 3.5 ? -0.5 : 0.6, unit: '' }); this.lastNFP = act; }
    if ([1,3,5,6,7,9,11,12].includes(t.m) && tdom === 12){
      const target = clamp(0.5 + 1.5*(this.pi - 2) + 0.25*(this.g - 50), 0, 8), gap = target - this.rate;
      let move = 0; if (gap > 1.5) move = 0.5; else if (gap > 0.375) move = 0.25; else if (gap < -1.5) move = -0.5; else if (gap < -0.375) move = -0.25;
      const expMove = r() < 0.8 ? move : (move === 0 ? 0.25*Math.sign(gap || 1) : 0), z = (move - expMove)/0.1;
      ev.push({ type:'FOMC', name:'FOMC – rozhodnutí o sazbách', clock: 840, impact: 3, exp: +(this.rate + expMove).toFixed(2), act: +(this.rate + move).toFixed(2), z, react: -1, unit: ' %' });
      this.rate = Math.max(0, this.rate + move); this.rateMove = move;
    } else this.rateMove = 0;
    for (const st of W.stocks) if ((d + st.off) % 63 === 0) ev.push({ type:'EARN', sym: st.sym, name:'Výsledky ' + st.sym, clock: 0, impact: 1 });
    W.events[d] = ev; return ev;
  }
  planUS(d){
    const A = this.A, R = REG[this.regime], cal = this.W.cal;
    let mu = A.trend ? R.mu : 0.00045;
    if (A.meanrev) mu += -0.05*this.lastR + 0.003*(0.5 - this.lastIBS) * (this.regime >= 2 ? 1.5 : 1);
    if (A.tom && (cal.isMonthEnd(d) || cal.tdom(d) <= 3)) mu += 0.0008;
    if (A.senti){ if (this.fg < 20) mu += 0.0007; else if (this.fg > 85) mu -= 0.0004; }
    const target = R.sig*R.sig;
    if (A.volclust){ const al = 0.08, be = 0.90; this.h = (1 - al - be)*target + al*this.lastEps*this.lastEps + be*this.h; this.h = clamp(this.h, target*0.35, target*4); }
    else this.h = target;
    this.plan = { mu, sig: Math.sqrt(this.h), regime: this.regime };
    return this.plan;
  }
  beginDay(d){ this.dayType = null; const ev = this.genEvents(d); const plan = this.planUS(d); plan.events = ev; this.d = d; return plan; }
  newsJump(plan){ // denní verze reakce na zprávy
    let j = 0; for (const e of plan.events){ if (e.type === 'EARN') continue; const base = e.react*clamp(e.z, -3, 3)*0.12*plan.sig; j += base * (this.A.news ? (this.rng() < 0.65 ? 1.6 : 0.6) : (this.rng() < 0.5 ? 1.4 : 0.6)); } return j;
  }
  barFrom(prevC, ret, sig, gapFrac){
    const r = this.rng; const o = prevC * Math.exp(ret*gapFrac + 0.15*sig*r.norm()); const c = prevC * Math.exp(ret);
    const h = Math.max(o, c) * Math.exp(Math.abs(r.norm())*sig*0.55), l = Math.min(o, c) * Math.exp(-Math.abs(r.norm())*sig*0.55);
    return [o, h, l, c];
  }
  genUSDaily(plan){
    const D = this.W.daily.NQ, d = this.d, r = this.rng, prevC = d > 0 ? D.c(d-1) : DAILY_ASSETS[0].p0;
    const ret = plan.mu + plan.sig*r.fat() + this.newsJump(plan);
    let [o, h, l, c] = this.barFrom(prevC, ret, plan.sig, 0.25);
    [o, h, l, c] = [o, h, l, c].map(x => tick(x, NQ_TICK));
    D.push(o, Math.max(o, h, c), Math.min(o, l, c), c, Math.round(450000*(1 + 1.5*Math.abs(ret)/plan.sig)*Math.exp(0.25*r.norm())));
  }
  finalizeDay(d){
    const W = this.W, A = this.A, r = this.rng, D = W.daily.NQ, plan = this.plan, cal = W.cal;
    const c = D.c(d), pc = d > 0 ? D.c(d-1) : D.o(d), rm = Math.log(c/pc);
    this.lastEps = rm - plan.mu; this.lastR = rm; const rg = D.h(d) - D.l(d); this.lastIBS = rg > 0 ? (c - D.l(d))/rg : 0.5;
    W.hidden[d] = { regime: this.regime, dayType: this.dayType || null };
    // makro
    const regEff = [0.006, 0, -0.012, -0.05][this.regime];
    this.g = clamp(this.g + 0.004*(51 - this.g) + 0.10*r.norm() + regEff, 38, 62);
    this.pi = clamp(this.pi + 0.003*(2.5 - this.pi) + 0.012*r.norm() + 0.0015*(this.g - 50), -0.5, 9);
    // přechod režimu
    const row = TRANS[this.regime].slice();
    if (A.macro){
      if (this.regime === 0){ if (this.g < 48.5){ row[2] *= 3; row[3] *= 2; } if (this.g > 53) row[2] *= 0.5; }
      if (this.regime === 1){ if (this.g > 53) row[0] *= 1.6; if (this.g < 48.5) row[2] *= 2; }
      if (this.regime === 2){ if (this.g > 52) row[0] *= 2.5; if (this.g < 47) row[0] *= 0.5; }
      if (this.fg > 85 && this.regime < 2) row[3] *= 2;
    }
    let other = 0; for (let k = 0; k < 4; k++) if (k !== this.regime) other += row[k]; row[this.regime] = 1 - other;
    let u = r(), nr = 0; for (let k = 0; k < 4; k++){ u -= row[k]; if (u <= 0){ nr = k; break; } } this.regime = nr;
    // ostatní aktiva
    const ev = W.events[d] || [], cpiZ = (ev.find(e => e.type === 'CPI') || { z: 0 }).z;
    const push = (sym, ret, sig) => { const S = W.daily[sym], p = d > 0 ? S.c(d-1) : DAILY_ASSETS.find(a => a.sym === sym).p0; const [o,h,l,cc] = this.barFrom(p, ret, sig, 0.3);
      S.push(o, Math.max(o,h,cc), Math.min(o,l,cc), cc, Math.round(1e6*(1 + Math.abs(ret)/sig)*Math.exp(0.3*r.norm()))); };
    for (const k in this.drift){ this.drift[k] = A.trend ? this.drift[k]*0.996 + 0.000045*r.norm() : 0; }
    push('WORLD', 0.75*rm + 0.0001 + this.drift.WORLD + 0.006*r.norm(), 0.009);
    const yT = this.rate + 1.0 + 0.3*(this.pi - 2.5);
    const dy20 = 0.055*r.norm() + (this.pi < 3 ? 3.5 : -2)*rm + 0.3*this.rateMove + 0.03*cpiZ + 0.004*(yT - this.y20);
    this.y20 = clamp(this.y20 + dy20, 0.3, 12); const dy7 = 0.8*dy20 + 0.025*r.norm() + 0.003*(yT - 0.5 - this.y7); this.y7 = clamp(this.y7 + dy7, 0.1, 12);
    push('BOND20', -17*dy20/100 + this.y20/100/252, 0.009); push('BOND7', -6.5*dy7/100 + this.y7/100/252, 0.004);
    push('GOLD', 0.0002 + this.drift.GOLD + 0.009*r.norm() + (this.regime === 3 ? 0.0015 : 0) - 0.002*this.rateMove, 0.009);
    push('COMM', 0.0001 + this.drift.COMM + 0.012*r.norm() + 0.2*rm + 0.0006*(this.g - 50)/2, 0.012);
    push('EURUSD', this.drift.EURUSD + 0.005*r.norm() - 0.004*this.rateMove, 0.005);
    // akcie
    for (const s of ['tech','zdrav','fin','prum','spot','ener','mat','tel','util']) this.secShock[s] = 0.006*r.norm();
    PAIRS.forEach((p, k) => { const th = Math.LN2/12, prev = this.pairS[k]; this.pairS[k] = prev*(1 - th) + 0.009*r.norm(); this.pairS[k+'d'] = this.pairS[k] - prev; this.pairS[k+'c'] = 0.008*r.norm(); });
    let above = 0;
    for (const st of W.stocks){
      const S = W.daily[st.sym], p = d > 0 ? S.c(d-1) : st.p0, earn = (d + st.off) % 63 === 0;
      let e = st.sig * r.fat(); const pe = this.prevIdio[st.sym] || 0;
      let idio = A.meanrev ? e - 0.08*pe : e;
      const pk = PAIRS.findIndex(pp => pp.includes(st.sym)); const inPair = A.pairs && pk >= 0;
      if (inPair){ const sign = PAIRS[pk][0] === st.sym ? 0.5 : -0.5; idio = this.pairS[pk+'c'] + sign*this.pairS[pk+'d'] + 0.003*r.norm(); e = idio; }
      this.prevIdio[st.sym] = e;
      let ret = st.beta*rm + (inPair ? 0 : this.secShock[st.sec]) + idio;
      const ttm = sum(st.epsQ.slice(-4)), fv = Math.max(0.01, ttm) * st.fairPE();
      if (A.value && !inPair) ret += 0.10/252*Math.log(fv/p) + 0.00006*st.q;
      if (A.pead && st.pead.left > 0 && !inPair){ ret += st.pead.mag; st.pead.left--; }
      if (A.senti) ret += 0.12*st.sig*st.s;
      if (earn){
        const se = 0.05 - 0.02*st.q, last = st.epsQ[st.epsQ.length-1];
        const act = last*(1 + st.g/4 + se*r.norm() + 0.01*(this.g - 50)/3), est = last*(1 + st.g/4);
        st.sue = clamp((act - est)/Math.abs(est)/se, -4, 4); st.epsQ.push(act); if (st.epsQ.length > 12) st.epsQ.shift();
        ret += (inPair ? 0.4 : 1)*(clamp(st.sue, -3, 3)*0.022 + 0.01*r.norm());
        st.pead = { left: 60, mag: 0.00035*clamp(st.sue, -3, 3) };
        st.g = clamp(st.g + 0.012*r.norm() + 0.004*st.sue, -0.05, 0.42); st.q = clamp(st.q + 0.04*r.norm(), -1, 1);
        const de0 = st.de; st.de = clamp(st.de*(1 + 0.08*r.norm()), 0.05, 2.5); st.deTrend = st.de - de0; st.roic = clamp(st.roic + 0.01*r.norm() + 0.003*st.q, 0.01, 0.45);
        st.lastE = d;
      }
      st.s = Math.tanh(0.8*Math.atanh(clamp(st.s, -0.99, 0.99)) + 0.22*r.norm() + (earn ? 0.6*Math.tanh(st.sue/2) : 0) + 1.2*e/st.sig*0.08);
      st.sent[d] = st.s;
      const [o, h, l, cc] = this.barFrom(p, ret, st.sig*1.2, 0.35);
      S.push(o, Math.max(o,h,cc), Math.min(o,l,cc), cc, Math.round(2e5*(1 + 2.5*Math.abs(ret)/st.sig)*(earn ? 2.5 : 1)*Math.exp(0.3*r.norm())));
      const sma50 = ind(S, 'sma', 50, d); if (!isNaN(sma50) && cc > sma50) above++;
    }
    this.snapF(d, false);
    for (const st of W.stocks) st.fAt[d] = st.F.length - 1;
    // sentiment Fear & Greed a fundamentální skóre
    const sma125 = ind(D, 'sma', 125, d), v20 = ind(D, 'vol', 20, d), v252 = ind(D, 'vol', 252, d);
    const breadth = W.stocks.length ? above / W.stocks.length : 0.5;
    let raw = 50; if (!isNaN(sma125)) raw += 30*Math.tanh((c/sma125 - 1)/0.06); if (!isNaN(v252)) raw -= 18*Math.tanh((v20 - v252)/0.004); raw += 25*(breadth - 0.5) + 4*r.norm();
    this.fg = clamp(0.7*this.fg + 0.3*clamp(raw, 1, 99), 1, 99);
    const r126 = d >= 126 && W.macro[d-126] ? W.macro[d-126].rate : this.rate;
    const fund = clamp(0.55*Math.tanh((this.g - 50)/3) - 0.3*Math.tanh((this.pi - 3)/1) - 0.25*Math.tanh((this.rate - r126)/0.75), -1, 1);
    W.macro[d] = { g: this.g, pi: this.pi, rate: this.rate, y20: this.y20, fg: this.fg, fund, breadth, regime: this.regime };
    W.days = d + 1;
  }
}

/* ---------- Intradenní generátor (1m NQ) ---------- */
class IntraGen {
  constructor(W, sim){ this.W = W; this.sim = sim; this.r = sim.rng; let S = 0; for (let m = 0; m < 1380; m++) S += volMult(sessMinToClock(m))**2; this.sqS = Math.sqrt(S); this.m = 1380; }
  get done(){ return this.m >= 1380; }
  beginDay(d, plan){
    const W = this.W, r = this.r, A = this.sim.A, D = W.daily.NQ;
    this.d = d; this.m = 0; this.plan = plan;
    const prevC = W.m1.C.length ? W.m1.C[W.m1.C.length-1] : D.c(d-1);
    this.lnP = Math.log(prevC) + 0.12*plan.sig*r.norm(); this.prevC = prevC;
    this.pdh = D.h(d-1); this.pdl = D.l(d-1);
    const prev = W.sess[d-1]; this.prthC = prev && prev.rthC ? prev.rthC : prevC;
    const reg = plan.regime, pTrend = reg === 0 || reg === 2 ? 0.3 : reg === 3 ? 0.4 : 0.2, pJudas = A.sweeps ? 0.3 : 0;
    const u = r(); this.type = u < pJudas ? 'judas' : u < pJudas + pTrend ? 'trend' : 'range';
    const pdc = D.c(d-1), pmid = (D.h(d-1) + D.l(d-1))/2, ppdc = D.c(d-2), bias = pdc > pmid && pdc > ppdc ? 1 : pdc < pmid && pdc < ppdc ? -1 : 0;
    this.tdir = Math.sign(plan.mu/plan.sig + 0.35*r.norm() + (A.sweeps ? 0.75*bias : 0)) || 1; this.tstr = 0.6 + 0.8*r();
    this.fakeFirst = !A.orb && r() < 0.5;
    const u2 = r(); this.jd = this.type === 'judas' ? { win: u2 < 0.4 ? 'L' : u2 < 0.75 ? 'N' : 'SB', ph: 0, fail: r() < 0.3 } : null;
    this.asH = -Infinity; this.asL = Infinity; this.onH = -Infinity; this.onL = Infinity; this.lnH = -Infinity; this.lnL = Infinity; this.rtH = -Infinity; this.rtL = Infinity; this.rthOpen = null; this.dayStartLn = this.lnP;
    this.news = (plan.events || []).filter(e => e.type !== 'EARN').map(e => ({ e, jump: e.react*clamp(e.z, -3, 3)*0.12*plan.sig, cont: A.news ? (r() < 0.65 ? 0.6 : -0.4) : (r() < 0.5 ? 0.5 : -0.4) }));
    this.sim.dayType = this.type === 'judas' ? ('Judas swing (' + ({ L:'Londýn', N:'NY open', SB:'NY 10:00' })[this.jd.win] + (this.jd.fail ? ', selhal → průraz' : '') + ')') : this.type === 'trend' ? ('Trendový den ' + (this.tdir > 0 ? '↑' : '↓')) : 'Range den';
  }
  step(){
    const W = this.W, r = this.r, A = this.sim.A, m = this.m, clock = sessMinToClock(m), plan = this.plan;
    let sigm = plan.sig * volMult(clock) / this.sqS, drift = plan.mu / 1380, vm = 1;
    const P = Math.exp(this.lnP), rth = clock >= 570 && clock < 960;
    if (this.type === 'trend' && rth){
      let dir = this.tdir; if (this.fakeFirst && clock < 630) dir = -dir;
      drift += dir * this.tstr * plan.sig / 390; if (A.orb && clock < 600) drift += dir * 0.25*plan.sig/30;
    }
    if (this.type === 'range'){
      const anchor = rth && this.rthOpen ? Math.log(0.5*this.rthOpen + 0.5*this.prthC) : this.dayStartLn;
      drift += -(rth ? 0.012 : 0.004) * (this.lnP - anchor);
    }
    const jd = this.jd;
    if (jd){
      const startC = { L: 180, N: 570, SB: 600 }[jd.win], endC = jd.win === 'L' ? 660 : 960;
      if (jd.ph === 0 && clock === startC){
        const up = this.tdir > 0, level = jd.win === 'L' ? (up ? this.asL : this.asH) : jd.win === 'N' ? (up ? this.lnL : this.lnH) : (up ? this.rtL : this.rtH);
        const dist = Math.abs(Math.log(level / P));
        if (!isFinite(level) || dist > 0.9*plan.sig) jd.ph = 9;
        else { jd.target = level * Math.exp(-this.tdir*(0.04 + 0.12*r())*plan.sig); jd.left = r.int(12, 35); jd.ph = 1; }
      }
      if (jd.ph === 1){ drift += (Math.log(jd.target) - this.lnP) / Math.max(3, jd.left); jd.left--; vm = 0.85;
        if ((this.tdir > 0 && P <= jd.target) || (this.tdir < 0 && P >= jd.target) || jd.left < -20){ jd.ph = 2; jd.dmin = r.int(8, 18); jd.dleft = jd.dmin; jd.dir = jd.fail ? -this.tdir : this.tdir; jd.dtot = (0.28 + 0.2*r())*plan.sig; jd.d0 = this.lnP; } }
      else if (jd.ph === 2){ drift += jd.dir*jd.dtot/jd.dmin; vm = 0.7; if (--jd.dleft <= 0){ jd.ph = 3; jd.rleft = r.int(8, 20); jd.rt = this.lnP - (0.35 + 0.3*r())*(this.lnP - jd.d0); } }
      else if (jd.ph === 3){ drift += (jd.rt - this.lnP)/Math.max(2, jd.rleft); vm = 0.8; if (--jd.rleft <= 0 || (jd.dir > 0 ? this.lnP <= jd.rt : this.lnP >= jd.rt)) jd.ph = 4; }
      else if (jd.ph === 4){ const rem = Math.max(30, ((endC - clock) + 1440) % 1440); drift += jd.dir*0.55*plan.sig/rem;
        const goal = jd.dir > 0 ? this.pdh : this.pdl; if ((jd.dir > 0 && P >= goal) || (jd.dir < 0 && P <= goal) || clock === endC) jd.ph = 9; }
    }
    for (const n of this.news){ const dt = clock - n.e.clock; if (dt >= 0 && dt < 2) drift += n.jump/2; if (dt >= 2 && dt < 17) drift += n.cont*n.jump/15; if (dt >= 0 && dt < 10) vm = Math.max(vm, 3); else if (dt >= 10 && dt < 30) vm = Math.max(vm, 1.5); if (dt >= -10 && dt < 0) vm = Math.min(vm, 0.6); }
    const sd = sigm*vm/2; let lp = this.lnP, hi = lp, lo = lp;
    const o = m === 0 ? Math.exp(lp) : this.prevC;
    for (let k = 0; k < 4; k++){ lp += drift/4 + sd*r.fat(); if (lp > hi) hi = lp; if (lp < lo) lo = lp; }
    this.lnP = lp;
    let c = tick(Math.exp(lp), NQ_TICK), oo = tick(o, NQ_TICK), h = Math.max(tick(Math.exp(hi), NQ_TICK), oo, c), l = Math.min(tick(Math.exp(lo), NQ_TICK), oo, c);
    const v = Math.max(1, Math.round(380 * volMult(clock)**1.2 * vm * (1 + 0.3*Math.abs(lp - Math.log(o))/(sigm+1e-9)) * Math.exp(0.3*r.norm())));
    this.prevC = c;
    if (clock >= 1200 || clock < 120){ this.asH = Math.max(this.asH, h); this.asL = Math.min(this.asL, l); }
    if (clock >= 1080 || clock < 570){ this.onH = Math.max(this.onH, h); this.onL = Math.min(this.onL, l); }
    if (clock >= 120 && clock < 510){ this.lnH = Math.max(this.lnH, h); this.lnL = Math.min(this.lnL, l); }
    if (clock >= 570 && clock < 960){ this.rtH = Math.max(this.rtH, h); this.rtL = Math.min(this.rtL, l); }
    if (clock === 570) this.rthOpen = oo;
    const i = W.tracker.add(oo, h, l, c, v, clock, this.d);
    this.m++;
    if (this.m >= 1380) W.tracker.endDay();
    return i;
  }
}
