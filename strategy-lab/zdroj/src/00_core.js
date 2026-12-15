'use strict';
/* ===================== JÁDRO: RNG, statistika, kalendář, řady ===================== */
function makeRng(seed){
  let a = (seed >>> 0) || 1, spare = null;
  const r = function(){ a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.norm = function(){ if (spare !== null){ const s = spare; spare = null; return s; } let u, v, s; do { u = r()*2-1; v = r()*2-1; s = u*u+v*v; } while (s >= 1 || s === 0); const m = Math.sqrt(-2*Math.log(s)/s); spare = v*m; return u*m; };
  r.fat = function(){ const z = r.norm(); return r() < 0.04 ? z*2.3 : z; };
  r.int = (lo, hi) => lo + Math.floor(r()*(hi-lo+1));
  r.pick = arr => arr[Math.floor(r()*arr.length)];
  return r;
}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const mean = a => { if(!a.length) return 0; let s=0; for(const x of a) s+=x; return s/a.length; };
const stdev = a => { if(a.length<2) return 0; const m=mean(a); let s=0; for(const x of a) s+=(x-m)*(x-m); return Math.sqrt(s/(a.length-1)); };
const sum = a => { let s=0; for(const x of a) s+=x; return s; };
const tick = (p, t) => Math.round(p / t) * t;
const NQ_TICK = 0.25;

/* ---------- Kalendář obchodních dnů (Po–Pá) ---------- */
class Calendar {
  constructor(y, m, d){ this.list = []; this.cur = Date.UTC(y, m-1, d); this._tdom = []; this._dtme = []; }
  ensure(n){ while (this.list.length <= n){ const dt = new Date(this.cur); const wd = dt.getUTCDay(); if (wd !== 0 && wd !== 6) this.list.push({ y: dt.getUTCFullYear(), m: dt.getUTCMonth()+1, d: dt.getUTCDate(), wd }); this.cur += 86400000; } }
  get(d){ this.ensure(d + 25); return this.list[d]; }
  isMonthEnd(d){ return this.get(d).m !== this.get(d+1).m; }
  tdom(d){ if (this._tdom[d] !== undefined) return this._tdom[d]; let k = 1, x = d; while (x > 0 && this.get(x-1).m === this.get(d).m){ k++; x--; } this._tdom[d] = k; return k; }
  dtme(d){ let k = 0, x = d; while (this.get(x+1).m === this.get(d).m){ k++; x++; } return k; } // počet obch. dnů do konce měsíce (0 = poslední den)
  fmt(d){ const t = this.get(d); return t.d + '. ' + t.m + '. ' + t.y; }
  iso(d){ const t = this.get(d); return t.y + '-' + String(t.m).padStart(2,'0') + '-' + String(t.d).padStart(2,'0'); }
}
function calendarEndingAt(y, m, d, nBack){
  // vrátí kalendář, jehož den index nBack připadá na zadané datum (nebo nejbližší obchodní den před ním)
  let t = Date.UTC(y, m-1, d), k = 0;
  while (k < nBack){ t -= 86400000; const wd = new Date(t).getUTCDay(); if (wd !== 0 && wd !== 6) k++; }
  const dt = new Date(t); return new Calendar(dt.getUTCFullYear(), dt.getUTCMonth()+1, dt.getUTCDate());
}
const fmtClock = c => { c = ((c % 1440) + 1440) % 1440; return String(Math.floor(c/60)).padStart(2,'0') + ':' + String(c%60).padStart(2,'0'); };
const sessMinToClock = m => (1080 + m) % 1440;          // minuta seance (od 18:00 NY) -> NY čas
const clockToSessMin = c => (c - 1080 + 1440) % 1440;

/* ---------- Časové řady s absolutním indexováním a ořezem ---------- */
class Series {
  constructor(id, tf, extra){ this.id = id; this.tf = tf; this.base = 0; this.O=[]; this.H=[]; this.L=[]; this.C=[]; this.V=[]; this.x = {}; for (const k of (extra||[])) this.x[k] = []; this.ind = {}; }
  get n(){ return this.base + this.C.length; }
  push(o, h, l, c, v){ this.O.push(o); this.H.push(h); this.L.push(l); this.C.push(c); this.V.push(v); return this.n - 1; }
  o(i){ return this.O[i - this.base]; } h(i){ return this.H[i - this.base]; } l(i){ return this.L[i - this.base]; }
  c(i){ return this.C[i - this.base]; } v(i){ return this.V[i - this.base]; }
  X(k, i){ return this.x[k][i - this.base]; }
  has(i){ return i >= this.base && i < this.n; }
  trim(keep){ const cut = this.C.length - keep; if (cut <= 0) return; const sp = a => a.splice(0, cut);
    sp(this.O); sp(this.H); sp(this.L); sp(this.C); sp(this.V); for (const k in this.x) sp(this.x[k]);
    for (const k in this.ind){ const I = this.ind[k]; for (const f in I) if (Array.isArray(I[f])) sp(I[f]); }
    this.base += cut; }
}

/* ---------- Indikátory (líně počítané, cache na řadě) ---------- */
function indArr(s, name, len){
  const key = name + len; let I = s.ind[key];
  if (!I){ I = s.ind[key] = { a: [] }; if (name === 'rsi'){ I.g = []; I.l = []; } }
  const a = I.a, N = s.C.length, C = s.C, H = s.H, L = s.L, V = s.V;
  for (let r = a.length; r < N; r++){
    let val;
    switch (name){
      case 'sma': { if (r < len-1){ val = NaN; break; } let q = 0; for (let k = r-len+1; k <= r; k++) q += C[k]; val = q/len; break; }
      case 'vsma': { if (r < len-1){ val = NaN; break; } let q = 0; for (let k = r-len+1; k <= r; k++) q += V[k]; val = q/len; break; }
      case 'ema': { const pr = r > 0 ? a[r-1] : NaN; val = isNaN(pr) ? C[r] : pr + 2/(len+1)*(C[r]-pr); break; }
      case 'atr': { const tr = r === 0 ? H[r]-L[r] : Math.max(H[r]-L[r], Math.abs(H[r]-C[r-1]), Math.abs(L[r]-C[r-1]));
        if (r === 0) val = tr; else if (r < len) val = (a[r-1]*r + tr)/(r+1); else val = (a[r-1]*(len-1) + tr)/len; break; }
      case 'rsi': { const ch = r === 0 ? 0 : C[r]-C[r-1], gn = ch > 0 ? ch : 0, ls = ch < 0 ? -ch : 0; let g, l;
        if (r === 0){ g = 0; l = 0; } else if (r <= len){ g = (I.g[r-1]*(r-1) + gn)/r; l = (I.l[r-1]*(r-1) + ls)/r; } else { g = (I.g[r-1]*(len-1)+gn)/len; l = (I.l[r-1]*(len-1)+ls)/len; }
        I.g.push(g); I.l.push(l); val = r < 2 ? 50 : (l === 0 ? 100 : 100 - 100/(1 + g/l)); break; }
      case 'hh': { let m = -Infinity; for (let k = Math.max(0, r-len+1); k <= r; k++) if (H[k] > m) m = H[k]; val = m; break; }
      case 'll': { let m = Infinity; for (let k = Math.max(0, r-len+1); k <= r; k++) if (L[k] < m) m = L[k]; val = m; break; }
      case 'hc': { let m = -Infinity; for (let k = Math.max(0, r-len+1); k <= r; k++) if (C[k] > m) m = C[k]; val = m; break; }
      case 'std': { if (r < len-1){ val = NaN; break; } let q = 0, q2 = 0; for (let k = r-len+1; k <= r; k++){ q += C[k]; q2 += C[k]*C[k]; } const mu = q/len; val = Math.sqrt(Math.max(0, q2/len - mu*mu)); break; }
      case 'vol': { if (r < len){ val = NaN; break; } let q = 0, q2 = 0; for (let k = r-len+1; k <= r; k++){ const x = Math.log(C[k]/C[k-1]); q += x; q2 += x*x; } const mu = q/len; val = Math.sqrt(Math.max(0, q2/len - mu*mu)); break; }
      case 'roc': { val = r < len ? NaN : C[r]/C[r-len] - 1; break; }
      default: val = NaN;
    }
    a.push(val);
  }
  return a;
}
function ind(s, name, len, i){ const a = indArr(s, name, len); return a[i - s.base]; }

/* ---------- Formátování (česky) ---------- */
const nf = (x, dec = 2) => (x === null || x === undefined || isNaN(x)) ? '–' : x.toLocaleString('cs-CZ', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const pct = (x, dec = 1) => (x === null || x === undefined || isNaN(x)) ? '–' : (x*100).toLocaleString('cs-CZ', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + ' %';
const spct = (x, dec = 1) => (x === null || x === undefined || isNaN(x)) ? '–' : (x > 0 ? '+' : '') + pct(x, dec);
const money = x => (x === null || x === undefined || isNaN(x)) ? '–' : Math.round(x).toLocaleString('cs-CZ') + ' $';
const smoney = x => (x === null || x === undefined || isNaN(x)) ? '–' : (x > 0 ? '+' : '') + money(x);
const fR = x => (x === null || x === undefined || isNaN(x)) ? '–' : (x > 0 ? '+' : '') + nf(x, 2) + 'R';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
