/* ===================== ENGINE: účty, příkazy, vyhodnocení, pravděpodobnost, evoluce ===================== */
const COSTBP = { fut: 0.0001, etf: 0.0002, fx: 0.0001, stock: 0.0005 };
const NQ_UNIT_COST = 0.1125, NQ_SLIP = 0.25, START_EQ = 100000;
const TF_KEY = { '5m': 'e5', '15m': 'e15', '60m': 'e60' };

class Prob {
  constructor(){ this.all = Prob.z(); this.dims = { trend: {}, senti: {}, macro: {} }; }
  static z(){ return { n:0, w:0, sw:0, nl:0, sl:0 }; }
  static upd(o, R){ o.n++; if (R > 0){ o.w++; o.sw += R; } else { o.nl++; o.sl += -R; } }
  add(t){ if (t.R === null || t.R === undefined || !t.ctx) return; Prob.upd(this.all, t.R);
    for (const k in this.dims){ const b = t.ctx[k]; if (!b) continue; (this.dims[k][b] = this.dims[k][b] || Prob.z()); Prob.upd(this.dims[k][b], t.R); } }
  est(c){
    const a = this.all, pAll = (a.w + 1)/(a.n + 2), W = (a.sw + 3)/(a.w + 2), L = (a.sl + 2)/(a.nl + 2);
    let p = pAll; const parts = {};
    for (const k in this.dims){ const b = c && c[k], o = b && this.dims[k][b]; if (!o){ parts[k] = 0; continue; } const pb = (o.w + 8*pAll)/(o.n + 8); parts[k] = pb - pAll; p += pb - pAll; }
    p = clamp(p, 0.03, 0.97); const ev = p*W - (1-p)*L, f = p - (1-p)/(W/L);
    return { p, pAll, W, L, ev, f, n: a.n, parts };
  }
  toJSON(){ return { all: this.all, dims: this.dims }; }
  static from(o){ const p = new Prob(); if (o && o.all){ p.all = o.all; p.dims = Object.assign(p.dims, o.dims || {}); } return p; }
}

class Ctx {
  constructor(eng, R){ this.e = eng; this.R = R; this.W = eng.W; this.i = 0; this.j = 0; this.d = 0; this.K = 0; this.t = 0; this.s = null; this.S = null; }
  get p(){ return this.R.p; } get st(){ return this.R.st; }
  o(k=0){ return this.s.o(this.i-k); } h(k=0){ return this.s.h(this.i-k); } l(k=0){ return this.s.l(this.i-k); } c(k=0){ return this.s.c(this.i-k); } v(k=0){ return this.s.v(this.i-k); }
  ok(k){ return this.s.has(this.i - k); }
  ema(n,k=0){ return ind(this.s,'ema',n,this.i-k); } sma(n,k=0){ return ind(this.s,'sma',n,this.i-k); } atr(n,k=0){ return ind(this.s,'atr',n,this.i-k); }
  rsi(n,k=0){ return ind(this.s,'rsi',n,this.i-k); } hh(n,k=0){ return ind(this.s,'hh',n,this.i-k); } ll(n,k=0){ return ind(this.s,'ll',n,this.i-k); }
  vsma(n,k=0){ return ind(this.s,'vsma',n,this.i-k); }
  X(key){ return this.W.m1.X(key, this.j); }
  vwap(){ return this.W.m1.X('vwap', this.j); }
  ser(tf){ return tf === '1m' ? this.W.m1 : tf === '5m' ? this.W.s5 : tf === '15m' ? this.W.s15 : this.W.s60; }
  inWin(a, b){ const t = this.t; return a <= b ? (t > a && t <= b) : (t > a || t <= b); }
  D(sym='NQ'){ return this.W.daily[sym]; }
  dc(sym, k=0){ return this.W.daily[sym].c(this.d-k); } dO(sym, k=0){ return this.W.daily[sym].o(this.d-k); }
  dh(sym, k=0){ return this.W.daily[sym].h(this.d-k); } dl(sym, k=0){ return this.W.daily[sym].l(this.d-k); } dv(sym, k=0){ return this.W.daily[sym].v(this.d-k); }
  di(sym, name, n, k=0){ return ind(this.W.daily[sym], name, n, this.d-k); }
  dok(sym, k){ return this.W.daily[sym].has(this.d - k); }
  macro(k=0){ return this.W.macro[this.d-k] || null; }
  fund(sym){ const st = this.W.stockMap[sym]; const ix = st.fAt[this.d]; return st.F[ix === undefined ? st.F.length-1 : ix]; }
  sent(sym){ const v = this.W.stockMap[sym].sent[this.d]; return v === undefined ? 0 : v; }
  events(){ const ev = this.W.events[this.d] || []; return this.R.def.intra ? ev.filter(e => e.type !== 'EARN' && this.t > e.clock) : ev; }
  eventsToday(){ return (this.W.events[this.d] || []).filter(e => e.type !== 'EARN'); }
  lots(sym){ sym = sym || 'NQ'; return this.R.acc.lots.filter(x => x.sym === sym); }
  pos(sym){ sym = sym || 'NQ'; return this.R.acc.lots.find(x => x.sym === sym) || null; }
  allLots(){ return this.R.acc.lots; }
  orders(){ return this.R.acc.orders; }
  equity(){ return this.e.equity(this.R); }
  buy(a, b){ return this.order(1, a, b); } sell(a, b){ return this.order(-1, a, b); }
  order(side, a, b){
    const sym = typeof a === 'string' ? a : 'NQ', o = Object.assign({}, typeof a === 'string' ? b : a);
    o.side = side; o.sym = sym; o.type = o.type || 'market'; o.reason = o.reason || '';
    const R = this.R, def = R.def;
    if (def.intra){ if (o.exp === undefined && o.type !== 'market') o.exp = this.j + 60; o.placed = this.j; }
    else { if (o.exp === undefined && o.type !== 'market' && o.type !== 'close') o.exp = this.d + 1; o.placed = this.d; }
    this.e.signalCtx(R, o, this);
    if (o.type === 'close'){ this.e.openLot(R, o, this.dc(sym), this.d); return o; }
    R.acc.orders.push(o); return o;
  }
  cancel(tag){ const A = this.R.acc; A.orders = tag ? A.orders.filter(o => o.tag !== tag) : []; }
  exit(lot, reason, at){
    if (typeof lot === 'string'){ for (const x of this.lots(lot)) this.exit(x, reason, at); return; }
    if (!lot) return;
    if (at === 'close' && !this.R.def.intra) this.e.closeLot(this.R, lot, this.dc(lot.sym), this.d, reason || 'SIG');
    else lot.exitNext = reason || 'SIG';
  }
  exitAll(reason, at){ for (const x of this.R.acc.lots.slice()) this.exit(x, reason, at); }
  setStop(lot, px){ if (lot) lot.stop = px; }
  setTarget(lot, px){ if (lot) lot.target = px; }
  rebalance(w, reason){ this.R.rebal = { w, reason: reason || 'Rebalance' }; }
}

class Engine {
  constructor(W, defs, opts){
    this.W = W; this.defs = defs; this.opts = Object.assign({ probFilter: true, kelly: true }, opts || {});
    this.S = {}; this.order = []; this.jobs = []; this.evoLog = []; this.rng = makeRng(opts && opts.seed ? opts.seed*7+3 : 99);
    this.tradeSeq = 0; this.feed = []; this.onEvent = null;
    for (const def of defs){ this.S[def.id] = this.makeRuntime(def, null, false); this.order.push(def.id); }
  }
  defaults(def){ const p = {}; for (const k in def.params) p[k] = def.params[k].v; return p; }
  makeRuntime(def, params, sandbox){
    const R = { def, p: Object.assign(this.defaults(def), params || {}), acc: { cash: START_EQ, start: START_EQ, lots: [], orders: [], trades: [], eqD: [], eqV: [], lotId: 0 },
      st: def.init ? def.init() : {}, gen: 0, sandbox: !!sandbox, prob: new Prob(), pending: null, nextEvo: null, rebal: null, curPx: {}, curD: 0, lastEvo: null };
    R.ctx = new Ctx(this, R); return R;
  }
  // ---------- kontext pro scénář ----------
  ctxNow(R, x){
    const W = this.W, dRef = R.def.intra ? x.d - 1 : x.d, D = W.daily.NQ;
    if (this._cc && this._cc.d === dRef && this._cc.w === W) return Object.assign({}, this._cc.c);
    const c = { trend: 'smíšený', senti: 'neutrál', macro: 'n/a', fg: 50, fund: 0 };
    if (D.has(dRef)){ const cl = D.c(dRef), s50 = ind(D,'sma',50,dRef), s200 = ind(D,'sma',200,dRef);
      if (!isNaN(s200)){ if (cl > s50 && s50 > s200) c.trend = 'býčí'; else if (cl < s50 && s50 < s200) c.trend = 'medvědí'; } }
    const M = W.macro[dRef]; if (M){ c.fg = M.fg; c.fund = M.fund; c.senti = M.fg < 25 ? 'strach' : M.fg > 75 ? 'chamtivost' : 'neutrál'; c.macro = M.fund >= 0 ? 'expanze' : 'zpomalení'; }
    this._cc = { d: dRef, w: W, c: Object.assign({}, c) };
    return c;
  }
  signalCtx(R, o, x){
    const def = R.def; o.riskPct = o.riskPct || (o.alloc ? undefined : def.risk || 0.005);
    if (R.sandbox || def.kind !== 'trade') return;
    const c = this.ctxNow(R, x), e = R.prob.est(c);
    c.p = e.p; c.ev = e.ev; c.f = e.f; c.n = e.n; c.parts = e.parts; c.W = e.W; c.L = e.L;
    const base = o.riskPct;
    if (base !== undefined && this.opts.kelly && e.n >= 15 && e.f > 0) o.riskPct = clamp(0.25*e.f, 0.5*base, 2*base);
    if (base !== undefined && this.opts.kelly && e.n >= 15 && e.f <= 0) o.riskPct = 0.5*base;
    o.shadow = !!(this.opts.probFilter && e.n >= 15 && e.ev < 0);
    c.riskPct = o.shadow ? 0 : o.riskPct; c.learn = e.n < 15;
    o.ctx = c;
  }
  // ---------- ceny a equity ----------
  px(R, sym){ if (sym === 'NQ' && R.def.intra && R.curPx.NQ) return R.curPx.NQ; const S = this.W.daily[sym]; const d = Math.min(R.curD, S.n - 1); return S.c(d); }
  equity(R){ let e = R.acc.cash; for (const L of R.acc.lots) if (!L.shadow) e += L.side*L.qty*this.px(R, L.sym); return e; }
  cls(sym){ return (this.W.symInfo[sym] || { cls: 'stock' }).cls; }
  cost(sym, q, px, intra){ return intra && sym === 'NQ' ? q*NQ_UNIT_COST : q*px*COSTBP[this.cls(sym)]; }
  // ---------- otevření / uzavření ----------
  openLot(R, o, px, idx){
    const A = R.acc, intra = R.def.intra, E = this.equity(R);
    let stop = o.stop;
    if (stop === undefined && o.stopPct) stop = px*(1 - o.side*o.stopPct);
    if (stop === undefined && o.stopDist) stop = px - o.side*o.stopDist;
    let q, risk0 = null;
    if (stop !== undefined){ risk0 = o.side*(px - stop); if (!(risk0 > 0)) return null; }
    if (o.qty) q = o.qty;
    else if (o.alloc) q = E*o.alloc/px;
    else { const rpu = risk0 !== null ? risk0 : (o.riskRef || px*0.02); q = E*(o.riskPct || 0.005)/(rpu + (intra ? NQ_UNIT_COST : px*COSTBP[this.cls(o.sym)])); }
    const lev = o.maxAlloc !== undefined ? o.maxAlloc : (intra ? 8 : this.cls(o.sym) === 'stock' || this.cls(o.sym) === 'etf' ? 1 : 3);
    if (q*px > E*lev) q = E*lev/px;
    if (!(q > 0)) return null;
    const ecost = this.cost(o.sym, q, px, intra);
    if (!o.shadow) A.cash -= o.side*q*px + ecost;
    const L = { id: ++A.lotId, sym: o.sym, side: o.side, qty: q, qty0: q, entry: px, basis: q*px, eI: idx, eD: intra ? this.W.m1.X('Dd', idx) : idx, eK: intra ? this.W.m1.X('K', idx) : null,
      stop, target: o.target, risk0, riskRef: o.riskRef || null, reason: o.reason, tag: o.tag, mae: 0, mfe: 0, partial: o.partial ? Object.assign({}, o.partial) : null, partDone: false,
      realized: 0, ecost, tStop: o.timeStop ? idx + o.timeStop : null, flat: o.flat, shadow: !!o.shadow, ctx: o.ctx || null, kind: o.alloc && risk0 === null ? 'alloc' : 'trade',
      exitOpenProfit: !!o.exitOpenProfit, maxHold: o.maxHold || null, exitNext: null, meta: o.meta || null };
    L.kind = o.rebal ? 'alloc' : 'trade';
    if (o.targetR && risk0 !== null) L.target = px + o.side*o.targetR*risk0;
    if (L.partial && L.partial.R && risk0 !== null) L.partial.at = px + o.side*L.partial.R*risk0;
    A.lots.push(L);
    return L;
  }
  closeLot(R, L, px, idx, reason, frac){
    const A = R.acc, intra = R.def.intra; frac = frac === undefined ? 1 : frac;
    const q = frac >= 1 ? L.qty : L.qty*frac, cost = this.cost(L.sym, q, px, intra), pnl = L.side*(px - L.entry)*q - cost;
    if (!L.shadow) A.cash += L.side*q*px - cost;
    L.realized += pnl; L.qty -= q;
    if (L.qty > 1e-9 && frac < 1) return null;
    const ai = A.lots.indexOf(L); if (ai >= 0) A.lots.splice(ai, 1);
    const tot = L.realized - L.ecost;
    const rr = L.risk0 ? L.risk0 : L.riskRef;
    const t = { id: ++this.tradeSeq, sid: R.def.id, sym: L.sym, side: L.side, qty: L.qty0, entry: L.entry, exit: px, eI: L.eI, xI: idx, eD: L.eD, xD: intra ? this.W.m1.X('Dd', idx) : idx, eK: L.eK, xK: intra ? this.W.m1.X('K', idx) : null,
      pnl: tot, R: rr ? tot/(rr*L.qty0) : null, maeR: rr ? L.mae/rr : null, mfeR: rr ? L.mfe/rr : null, ret: tot/L.basis, reason: L.reason, xr: reason, shadow: L.shadow, ctx: L.ctx, kind: L.kind, part: L.partDone };
    if (R.sandbox){ A.trades.push(t); return t; }
    t.review = reviewTrade(t, R.def, this.W);
    A.trades.push(t); if (A.trades.length > 3000) A.trades.splice(0, A.trades.length - 3000);
    R.prob.add(t);
    this.feed.push(t); if (this.feed.length > 400) this.feed.splice(0, this.feed.length - 400);
    return t;
  }
  // ---------- správa pozice na jedné svíčce ----------
  manage(R, L, idx, o, h, l, c, clock){
    const intra = R.def.intra, slip = intra ? NQ_SLIP : 0, sd = L.side;
    if (L.exitNext){ this.closeLot(R, L, o - sd*slip, idx, L.exitNext); return; }
    const fresh = L.eI === idx && L.eD === (intra ? this.W.m1.X('Dd', idx) : idx);
    if (!fresh){
      if (L.stop !== undefined && (sd > 0 ? o <= L.stop : o >= L.stop)){ this.closeLot(R, L, o - sd*slip, idx, 'SL'); return; }
      if (L.target !== undefined && (sd > 0 ? o >= L.target : o <= L.target)){ this.closeLot(R, L, o, idx, 'TP'); return; }
      if (L.exitOpenProfit && sd*(o - L.entry) > 0){ this.closeLot(R, L, o, idx, 'OPEN'); return; }
      if (!intra && L.maxHold && idx - L.eD >= L.maxHold){ this.closeLot(R, L, o, idx, 'TIME'); return; }
    }
    L.mfe = Math.max(L.mfe, sd > 0 ? h - L.entry : L.entry - l); L.mae = Math.max(L.mae, sd > 0 ? L.entry - l : h - L.entry);
    if (L.stop !== undefined && (sd > 0 ? l <= L.stop : h >= L.stop)){ this.closeLot(R, L, L.stop - sd*slip, idx, L.partDone && Math.abs(L.stop - L.entry) < 1e-9 ? 'BE' : 'SL'); return; }
    if (L.partial && !L.partDone && (sd > 0 ? h >= L.partial.at : l <= L.partial.at) && !fresh){
      L.partDone = true; this.closeLot(R, L, L.partial.at, idx, 'TP1', L.partial.frac || 0.5); if (L.partial.be !== false) L.stop = L.entry; }
    if (L.target !== undefined && (sd > 0 ? h >= L.target : l <= L.target) && (!fresh || (sd > 0 ? c >= L.target : c <= L.target))){ this.closeLot(R, L, L.target, idx, 'TP'); return; }
    if (L.tStop !== null && idx >= L.tStop){ this.closeLot(R, L, c, idx, 'TIME'); return; }
    if (intra){ const t = (clock + 1) % 1440;
      if ((L.flat !== undefined && t >= L.flat && L.eK <= L.flat && clock < 1020) || clock === 1019){ this.closeLot(R, L, c, idx, 'EOD'); return; } }
  }
  fill(R, o, op, h, l){
    const intra = R.def.intra, slip = intra ? NQ_SLIP : 0, s = o.side;
    if (o.type === 'market') return op + s*slip;
    if (o.type === 'limit'){ if (s > 0 && l <= o.price) return Math.min(op, o.price); if (s < 0 && h >= o.price) return Math.max(op, o.price); return null; }
    if (o.type === 'stop' || o.type === 'stopOpen'){ const pr = o.type === 'stopOpen' ? op + s*o.off : o.price;
      if (s > 0 && h >= pr) return Math.max(op, pr) + slip; if (s < 0 && l <= pr) return Math.min(op, pr) - slip; return null; }
    return null;
  }
  // ---------- intradenní krok (1 svíčka 1m) ----------
  intraBar(R, i){
    const W = this.W, M = W.m1, o = M.o(i), h = M.h(i), l = M.l(i), c = M.c(i), K = M.X('K', i), A = R.acc;
    R.curPx.NQ = c; R.curD = M.X('Dd', i);
    if (A.orders.length){
      for (const od of A.orders){
        if (od.dead) continue;
        if (od.exp !== undefined && i > od.exp){ od.dead = true; continue; }
        if (od.placed >= i){ continue; }
        const px = this.fill(R, od, o, h, l); if (px === null) continue;
        od.dead = true; this.openLot(R, od, px, i);
        if (od.oco) for (const x of A.orders) if (x !== od && x.oco === od.oco) x.dead = true;
      }
      A.orders = A.orders.filter(x => !x.dead);
    }
    for (const L of A.lots.slice()) this.manage(R, L, i, o, h, l, c, K);
    if (K === 1019) A.orders = [];
    // volání strategie
    const def = R.def; let ti = -1, s = M;
    if (def.tf === '1m') ti = i; else { ti = M.X(TF_KEY[def.tf], i); s = this.W[def.tf === '5m' ? 's5' : def.tf === '15m' ? 's15' : 's60']; }
    if (ti >= 0){ const x = R.ctx; x.i = ti; x.j = i; x.s = s; x.K = K; x.t = (K + 1) % 1440; x.d = M.X('Dd', i); x.S = W.sess[x.d];
      if (x.S && K !== 1019) def.onBar(x, R.p, R.st); }
  }
  // ---------- denní krok ----------
  dayBar(R, d){
    const W = this.W, A = R.acc, def = R.def; R.curD = d;
    if (!def.intra){
      if (R.rebal){ this.doRebal(R, d); R.rebal = null; }
      if (A.orders.length){
        for (const od of A.orders){
          if (od.dead) continue; if (od.exp !== undefined && d > od.exp){ od.dead = true; continue; } if (od.placed >= d) continue;
          const S = W.daily[od.sym]; if (!S.has(d)){ od.dead = true; continue; }
          const px = this.fill(R, od, S.o(d), S.h(d), S.l(d)); if (px === null) continue;
          od.dead = true; this.openLot(R, od, px, d);
          if (od.oco) for (const x of A.orders) if (x !== od && x.oco === od.oco) x.dead = true;
        }
        A.orders = A.orders.filter(x => !x.dead);
      }
      for (const L of A.lots.slice()){ const S = W.daily[L.sym]; if (S.has(d)) this.manage(R, L, d, S.o(d), S.h(d), S.l(d), S.c(d), 0); }
      const M = W.macro[d-1]; if (M && A.cash > 0) A.cash += A.cash*M.rate/100/252;
    }
    const E = this.equity(R); A.eqD.push(d); A.eqV.push(E);
    if (A.eqD.length > 6000){ A.eqD.splice(0, 1000); A.eqV.splice(0, 1000); }
    if (!def.intra){ const x = R.ctx; x.d = d; x.i = d; x.s = W.daily.NQ; def.onBar(x, R.p, R.st); }
  }
  doRebal(R, d){
    const W = this.W, A = R.acc, w = R.rebal.w, E = A.eqV.length ? A.eqV[A.eqV.length-1] : this.equity(R), minT = R.def.minTrade || 0.005;
    const syms = new Set(Object.keys(w)); for (const L of A.lots) if (L.kind === 'alloc') syms.add(L.sym);
    // nejdřív prodeje, pak nákupy
    const plan = [];
    for (const sym of syms){ const S = W.daily[sym]; if (!S || !S.has(d)) continue; const px = S.o(d), wt = w[sym] || 0, side = Math.sign(wt), tq = Math.abs(wt)*E/px;
      let L = A.lots.find(x => x.sym === sym && x.kind === 'alloc');
      plan.push({ sym, px, wt, side, tq, L }); }
    for (const P of plan){ const { L } = P; if (!L) continue;
      if (P.wt === 0 || L.side !== P.side){ this.closeLot(R, L, P.px, d, 'REBAL'); P.L = null; continue; }
      const dq = P.tq - L.qty; if (dq < 0 && -dq*P.px >= minT*E) this.closeLot(R, L, P.px, d, 'REBAL', -dq/L.qty); }
    for (const P of plan){ if (P.wt === 0) continue; const L = P.L && A.lots.includes(P.L) ? P.L : null;
      if (!L){ if (P.tq*P.px >= minT*E) this.openLot(R, { side: P.side, sym: P.sym, qty: P.tq, rebal: true, reason: R.rebal.reason, maxAlloc: 10 }, P.px, d); continue; }
      const dq = P.tq - L.qty; if (dq > 0 && dq*P.px >= minT*E){ const cost = this.cost(P.sym, dq, P.px, false); A.cash -= L.side*dq*P.px + cost; L.ecost += cost; L.entry = (L.entry*L.qty + P.px*dq)/(L.qty + dq); L.qty += dq; L.qty0 += dq; L.basis += dq*P.px; } }
  }
  // ---------- živý průchod ----------
  onM1(i){ for (const id of this.order){ const R = this.S[id]; if (R.def.intra) this.intraBar(R, i); } }
  onDayStart(d){ for (const id of this.order){ const R = this.S[id]; if (R.pending){ R.p = R.pending; R.pending = null; R.gen++; } } }
  onDay(d, live){
    for (const id of this.order){ const R = this.S[id]; if (R.def.intra && d < this.W.intraFrom) continue; this.dayBar(R, d); }
    for (const id of this.order) this.schedule(this.S[id], d, live);
  }
  // ---------- evoluce (walk-forward) ----------
  evoPlan(def){
    if (def.intra) return { every: 5, minDays: 20 };
    if (def.cat === 'invest') return { every: 252, isLen: 1512, oosLen: 504 };
    return { every: 126, isLen: 1008, oosLen: 252 };
  }
  windows(def, d){
    const W = this.W, P = this.evoPlan(def);
    if (def.intra){ const first = W.intraFrom, have = d - first + 1; if (have < P.minDays) return null;
      const a = Math.max(first, d - 19), b = d - 6; if (!W.sess[a] || !W.sess[b] || W.sess[a].start < W.m1.base) return null;
      return { isA: W.sess[a].start, isB: W.sess[b].start, oA: W.sess[b].start, oB: W.m1.n, label: (d - b + 1) + ' dní OOS / ' + (b - a) + ' dní IS' }; }
    const oA = d - P.oosLen + 1, isA = oA - P.isLen; if (isA < 260) return null;
    return { isA, isB: oA, oA, oB: d + 1, label: Math.round(P.isLen/252) + ' r IS / ' + Math.round(P.oosLen/252) + ' r OOS' };
  }
  schedule(R, d, live){
    const def = R.def, P = this.evoPlan(def);
    if (!Object.keys(def.params).length) return;
    if (R.nextEvo === null){ R.nextEvo = def.intra ? Math.max(this.W.intraFrom + P.minDays, d + 1) : d + P.every; }
    if (d < R.nextEvo || !live) return;
    R.nextEvo = d + P.every;
    if (this.jobs.some(j => j.R === R)) return;
    this.jobs.push({ R, it: this.evoJob(R, d), id: def.id });
  }
  mutate(def, cur, n){
    const r = this.rng, keys = Object.keys(def.params).filter(k => def.params[k].opt !== false), out = [], seen = new Set([JSON.stringify(cur)]);
    let guard = 0;
    while (out.length < n && guard++ < 60){
      const p = Object.assign({}, cur), m = 1 + (r() < 0.45 ? 1 : 0);
      for (let k = 0; k < m; k++){ const key = r.pick(keys), sp = def.params[key];
        if (sp.type === 'bool') p[key] = !p[key];
        else if (sp.opts){ const others = sp.opts.filter(x => x !== p[key]); if (others.length) p[key] = r.pick(others); }
        else { const stp = sp.step || 1; let v = p[key] + stp*(r() < 0.5 ? -1 : 1)*r.int(1, 3); v = clamp(v, sp.min, sp.max); p[key] = +(Math.round(v/stp)*stp).toFixed(6); } }
      const s = JSON.stringify(p); if (!seen.has(s)){ seen.add(s); out.push(p); }
    }
    return out;
  }
  *runGen(def, p, a, b){ const run = new Runner(this, def, p, a, b); while (!run.step(def.intra ? 2500 : 120)) yield; return run.result(); }
  *evoJob(R, d){
    const def = R.def, win = this.windows(def, d), date = this.W.cal.fmt(d), log = { sid: def.id, d, date, gen: R.gen, at: Date.now() };
    if (!win){ return; }
    const cur = Object.assign({}, R.p), cands = this.mutate(def, cur, def.intra ? 4 : 5);
    const isCur = yield* this.runGen(def, cur, win.isA, win.isB);
    let best = null, bestS = -Infinity;
    for (const p of cands){ const res = yield* this.runGen(def, p, win.isA, win.isB); if (res.score > bestS){ bestS = res.score; best = { p, res }; } }
    log.win = win.label; log.isCur = isCur; log.cands = cands.length;
    if (!best || bestS <= isCur.score + 0.05){ log.accepted = false; log.reason = isCur.n < isCur.minN ? 'Málo obchodů ve vzorku, nedá se spolehlivě rozhodnout.' : 'Žádný kandidát nebyl ve vzorku (IS) lepší, ponechávám současné parametry.'; log.best = best; return this.pushLog(R, log); }
    const oCur = yield* this.runGen(def, cur, win.oA, win.oB), oNew = yield* this.runGen(def, best.p, win.oA, win.oB);
    log.best = best; log.oCur = oCur; log.oNew = oNew;
    log.changes = Object.keys(best.p).filter(k => best.p[k] !== cur[k]).map(k => ({ k, from: cur[k], to: best.p[k] }));
    if (oNew.n < oNew.minN*0.5 && def.kind === 'trade'){ log.accepted = false; log.reason = 'Mimo vzorek (OOS) příliš málo obchodů, změnu nepřijímám.'; }
    else if (oNew.score > oCur.score + 0.02){ log.accepted = true; log.reason = 'Přijato: kandidát je lepší ve vzorku i mimo vzorek.'; if (R.sandbox) R.p = best.p; else R.pending = best.p; }
    else { log.accepted = false; log.reason = 'Zamítnuto: lepší jen ve vzorku, mimo vzorek horší. Varování před přeučením (overfitting).'; }
    this.pushLog(R, log);
  }
  pushLog(R, log){ R.lastEvo = log; this.evoLog.push(log); if (this.evoLog.length > 800) this.evoLog.splice(0, 200); if (this.onEvent) this.onEvent('evo', log); }
  pump(ms){ const t0 = Date.now(); while (this.jobs.length && Date.now() - t0 < ms){ const j = this.jobs[0]; const r = j.it.next(); if (r.done) this.jobs.shift(); } }
  pumpAll(){ while (this.jobs.length){ const j = this.jobs[0]; const r = j.it.next(); if (r.done) this.jobs.shift(); } }
}

/* ---------- Sandbox backtest ---------- */
class Runner {
  constructor(eng, def, p, a, b){ this.e = eng; this.def = def; this.R = eng.makeRuntime(def, p, true); this.k = a; this.b = b; this.a = a; this.lastDay = -1; }
  step(n){
    const e = this.e, R = this.R, W = e.W;
    if (this.def.intra){
      const M = W.m1;
      for (let c = 0; c < n && this.k < this.b; c++, this.k++){ if (!M.has(this.k)) continue; const d = M.X('Dd', this.k);
        if (this.lastDay >= 0 && d !== this.lastDay){ R.acc.eqD.push(this.lastDay); R.acc.eqV.push(e.equity(R)); } this.lastDay = d; e.intraBar(R, this.k); }
      if (this.k >= this.b){ for (const L of R.acc.lots.slice()) e.closeLot(R, L, R.curPx.NQ, this.b - 1, 'END'); R.acc.eqD.push(this.lastDay); R.acc.eqV.push(e.equity(R)); return true; }
      return false;
    }
    for (let c = 0; c < n && this.k < this.b; c++, this.k++) e.dayBar(R, this.k);
    if (this.k >= this.b){ for (const L of R.acc.lots.slice()) e.closeLot(R, L, W.daily[L.sym].c(this.b - 1), this.b - 1, 'END'); return true; }
    return false;
  }
  result(){ return scoreRun(this.R, this.def); }
}
function scoreRun(R, def){
  const T = R.acc.trades, minN = def.minTrades || (def.intra ? 6 : 8);
  const res = { n: T.length, minN };
  if (def.kind === 'trade'){
    const Rs = T.filter(t => t.R !== null).map(t => t.R); res.n = Rs.length;
    res.expR = mean(Rs); const sd = stdev(Rs); res.sqn = Rs.length > 1 && sd > 0 ? res.expR/sd*Math.sqrt(Math.min(Rs.length, 50)) : 0;
    res.score = Rs.length < minN ? -3 + Rs.length/minN : res.sqn; res.win = Rs.length ? Rs.filter(x => x > 0).length/Rs.length : 0;
  } else {
    const V = R.acc.eqV, rets = []; for (let k = 1; k < V.length; k++) rets.push(V[k]/V[k-1] - 1);
    const sd = stdev(rets), sh = sd > 0 ? mean(rets)/sd*Math.sqrt(252) : 0; let pk = -Infinity, mdd = 0; for (const v of V){ pk = Math.max(pk, v); mdd = Math.max(mdd, 1 - v/pk); }
    res.sharpe = sh; res.mdd = mdd; res.ret = V.length ? V[V.length-1]/V[0] - 1 : 0; res.score = sh - 2.5*Math.max(0, mdd - 0.2); res.n = Math.max(T.length, 99);
  }
  return res;
}

/* ---------- Statistiky účtu ---------- */
function acctStats(R){
  const A = R.acc, T = A.trades.filter(t => !t.shadow), Rs = T.filter(t => t.R !== null).map(t => t.R);
  const wins = T.filter(t => t.pnl > 0), gw = sum(wins.map(t => t.pnl)), gl = -sum(T.filter(t => t.pnl <= 0).map(t => t.pnl));
  const V = A.eqV, rets = []; for (let k = 1; k < V.length; k++) rets.push(V[k]/V[k-1] - 1);
  const sd = stdev(rets), sharpe = sd > 0 ? mean(rets)/sd*Math.sqrt(252) : 0; let pk = -Infinity, mdd = 0; for (const v of V){ pk = Math.max(pk, v); mdd = Math.max(mdd, 1 - v/pk); }
  const eq = V.length ? V[V.length-1] : A.start, days = V.length, yrs = days/252, ret = eq/A.start - 1;
  const sdR = stdev(Rs), expR = Rs.length ? mean(Rs) : null;
  return { n: T.length, shadow: A.trades.length - T.length, win: T.length ? wins.length/T.length : null, pf: gl > 0 ? gw/gl : (gw > 0 ? Infinity : null), expR, sqn: Rs.length >= 5 && sdR > 0.05 ? expR/sdR*Math.sqrt(Math.min(Rs.length, 100)) : null,
    eq, ret, cagr: yrs > 0.5 ? Math.pow(Math.max(eq, 1)/A.start, 1/yrs) - 1 : null, sharpe, mdd, days, open: A.lots.filter(l => !l.shadow).length, openShadow: A.lots.filter(l => l.shadow).length };
}

/* ---------- Automatické vyhodnocení obchodu ---------- */
const XR_NAMES = { TP:'cíl', SL:'stop-loss', BE:'stop na BE', TP1:'částečný cíl', TIME:'časový stop', EOD:'konec seance', SIG:'signál k výstupu', REBAL:'rebalance', OPEN:'ziskové otevření', END:'konec testu', FLIP:'otočení' };
function reviewTrade(t, def, W){
  const tags = [], notes = []; let grade;
  if (t.R !== null){
    if (t.R >= 2) grade = 'A'; else if (t.R > 0) grade = 'B'; else if (t.R >= -1.15) grade = 'C'; else grade = 'D';
    if (t.R <= 0 && t.mfeR >= 1){ tags.push('vrácený zisk'); notes.push('Obchod byl ' + nf(t.mfeR,1) + 'R v zisku a skončil ' + (t.R < 0 ? 'ztrátou' : 'na nule') + '. Pomohl by posun stopu na BE po +1R.'); }
    if (t.R > 0 && t.maeR >= 0.8){ tags.push('těsný stop'); notes.push('Obchod šel ' + nf(t.maeR,1) + 'R proti mně, než vydělal. Stop byl na hraně.'); }
    if (t.R > 0 && t.maeR !== null && t.maeR < 0.2){ tags.push('čistý vstup'); }
    if (grade === 'C') notes.push('Ztráta v plánovaném riziku. Podle Marka Douglase je to náklad podnikání, ne chyba.');
    if (grade === 'D') notes.push('Ztráta větší než plán (gap nebo skluz přes stop).');
  } else { grade = t.pnl > 0 ? 'B' : 'C'; }
  const c = t.ctx;
  if (c){
    if ((t.side > 0 && c.trend === 'býčí') || (t.side < 0 && c.trend === 'medvědí')) tags.push('s denním trendem');
    else if ((t.side > 0 && c.trend === 'medvědí') || (t.side < 0 && c.trend === 'býčí')) tags.push('proti dennímu trendu');
    if (c.senti === 'strach' && t.side > 0) tags.push('nákup ve strachu');
    if (c.senti === 'chamtivost' && t.side > 0) tags.push('nákup v euforii');
    if (c.macro === 'zpomalení' && t.side > 0) tags.push('proti makru');
    if (c.learn) tags.push('učení (málo dat)');
  }
  if (t.shadow) tags.push('stínový obchod');
  const xr = XR_NAMES[t.xr] || t.xr;
  const verdict = grade + ' · ' + (t.R !== null ? fR(t.R) : spct(t.ret)) + ' · ' + xr + (t.shadow ? ' · filtr EV ho zablokoval' : '');
  return { grade, tags, notes, verdict };
}

/* ---------- Postřehy strategie (co se naučila z obchodů) ---------- */
function insights(R){
  const T = R.acc.trades.filter(t => t.R !== null), out = [];
  if (T.length < 10) return [{ k: 'info', t: 'Zatím méně než 10 obchodů s R. Postřehy přibudou s dalšími daty, protože malý vzorek je náhoda.' }];
  const losers = T.filter(t => t.R <= 0), winners = T.filter(t => t.R > 0);
  const gaveBack = losers.filter(t => t.mfeR >= 1).length / Math.max(1, losers.length);
  if (gaveBack > 0.3) out.push({ k: 'warn', t: Math.round(gaveBack*100) + ' % ztrátových obchodů bylo nejdřív aspoň +1R v zisku. Pravidlo „po +1R stop na BE“ by tu pomohlo.' });
  const maeW = mean(winners.map(t => t.maeR || 0));
  if (winners.length >= 5) out.push({ k: maeW < 0.4 ? 'good' : 'info', t: 'Vítězné obchody šly v průměru jen ' + nf(maeW, 2) + 'R proti pozici' + (maeW < 0.4 ? ', vstupy jsou přesné.' : '.') });
  for (const dim of ['trend','senti','macro']){
    const g = {}; for (const t of T){ const b = t.ctx && t.ctx[dim]; if (!b) continue; (g[b] = g[b] || []).push(t.R); }
    const ks = Object.keys(g).filter(k => g[k].length >= 5); if (ks.length < 2) continue;
    ks.sort((a,b) => mean(g[b]) - mean(g[a])); const best = ks[0], worst = ks[ks.length-1];
    const nm = { trend:'denní trend', senti:'sentiment', macro:'makro' }[dim];
    out.push({ k: mean(g[worst]) < 0 ? 'warn' : 'info', t: 'Podle ' + nm + 'u: nejlépe „' + best + '“ (' + fR(mean(g[best])) + ', n=' + g[best].length + '), nejhůř „' + worst + '“ (' + fR(mean(g[worst])) + ', n=' + g[worst].length + ').' });
  }
  const L = T.filter(t => t.side > 0), S = T.filter(t => t.side < 0);
  if (L.length >= 5 && S.length >= 5) out.push({ k: 'info', t: 'Long ' + fR(mean(L.map(t => t.R))) + ' (n=' + L.length + ') vs. short ' + fR(mean(S.map(t => t.R))) + ' (n=' + S.length + ').' });
  if (R.def.intra){ const hr = {}; for (const t of T){ const h = Math.floor(t.eK/60); (hr[h] = hr[h] || []).push(t.R); } const hs = Object.keys(hr).filter(h => hr[h].length >= 4);
    if (hs.length >= 2){ hs.sort((a,b) => mean(hr[b]) - mean(hr[a])); out.push({ k: 'info', t: 'Nejlepší hodina vstupu ' + hs[0] + ':00 NY (' + fR(mean(hr[hs[0]])) + '), nejhorší ' + hs[hs.length-1] + ':00 NY (' + fR(mean(hr[hs[hs.length-1]])) + ').' }); } }
  let ms = 0, cs = 0; for (const t of T){ if (t.R <= 0){ cs++; ms = Math.max(ms, cs); } else cs = 0; }
  const p = winners.length / T.length, expStreak = p < 1 ? Math.log(T.length)/Math.log(1/(1-p)) : 0;
  out.push({ k: ms > expStreak*1.6 ? 'warn' : 'good', t: 'Nejdelší série ztrát: ' + ms + '. Při úspěšnosti ' + Math.round(p*100) + ' % a ' + T.length + ' obchodech je statisticky normální zhruba ' + nf(expStreak, 1) + '. Myslet v pravděpodobnostech znamená počítat s tím.' });
  return out;
}
