/* ===================== UI ===================== */
const DEFS = {}; STRATS.forEach(d => DEFS[d.id] = d); const NSTRAT = STRATS.filter(d => !d.bench).length;
const UI = { lab: null, running: false, speed: 1380, acc: 0, lastT: 0, lastUi: 0, tick: 0, view: 'prehled', arg: null,
  sort: 'sharpe', dir: -1, lbCat: 'all', eqRange: 756, eqHidden: {}, eqiHidden: {}, jf: { sid: 'all', cat: 'all', res: 'all', shadow: true, port: false },
  mkt: { days: 1, sid: 'ict_2022', sym: 'NQ', reg: true }, stats: {}, store: null, lastSave: 0, lastSig: '', saveMsg: '', csv: null, arm: null,
  cfg: { seed: 20261113, anom: Object.assign({}, DEFAULT_ANOM), probFilter: true, kelly: true } };
const $ = s => document.querySelector(s);
const hid = id => id.replace(/_/g, '-'), unhid = h => h.replace(/-/g, '_');
const setH = (id, html) => { const el = document.getElementById(id); if (el && el._h !== html){ el.innerHTML = html; el._h = html; } };
const catChip = cat => '<span class="chip"><i style="background:var(--c-' + cat + ')"></i>' + CATS[cat].short + '</span>';
const sLink = def => '<a href="#s-' + hid(def.id) + '">' + esc(def.name) + '</a>';
const fp = (sym, v) => sym === 'EURUSD' ? nf(v, 4) : nf(v, 2);
const tfName = tf => ({ '1m':'1 min', '5m':'5 min', '15m':'15 min', '1d':'denní' })[tf] || tf;
const sessLabel = c => c >= 1080 && c < 1200 ? 'Otevření Globexu' : (c >= 1200 || c < 120) ? 'Asie' : c < 180 ? 'Londýn' : c < 330 ? 'Londýn – killzóna' : c < 510 ? 'Londýn' : c < 570 ? 'Pre-market (zprávy 8:30)' : c < 720 ? 'New York – killzóna' : c < 810 ? 'Oběd' : c < 960 ? 'NY odpoledne' : 'Po zavření';
const prg = c => fmtClock(c + 360);
const WD = ['Ne','Po','Út','St','Čt','Pá','So'];
const signed = (x, f) => '<span class="' + (x > 0 ? 'good' : x < 0 ? 'bad' : '') + '">' + f(x) + '</span>';
const BENCH = () => UI.lab.eng.S.bh;

function computeStats(){ const S = UI.lab.eng.S; for (const id in S) UI.stats[id] = acctStats(S[id]); }
function statusOf(R){
  const L = R.acc.lots, real = L.filter(l => !l.shadow), sh = L.filter(l => l.shadow);
  if (R.def.kind === 'port'){ return real.length ? '<span class="chip acc">' + real.length + ' pozic</span>' : '<span class="chip">hotovost</span>'; }
  if (real.length){ const l = real[0]; return '<span class="chip ' + (l.side > 0 ? 'good' : 'bad') + '">' + (l.side > 0 ? 'Long ' : 'Short ') + l.sym + (real.length > 1 ? ' +' + (real.length-1) : '') + '</span>'; }
  if (sh.length) return '<span class="chip">stín ' + sh[0].sym + '</span>';
  if (R.acc.orders.length) return '<span class="chip amber">čeká příkaz</span>';
  return '<span class="chip">bez pozice</span>';
}
function tTime(t, which){ const W = UI.lab.W, d = which === 'x' ? t.xD : t.eD, k = which === 'x' ? t.xK : t.eK; return W.cal.fmt(d) + (k !== null && k !== undefined ? ' ' + fmtClock(k) : ''); }
function scenarioHtml(reason, c, shadow){
  if (!c) return '<b>Signál:</b> ' + esc(reason || '') + '<br><span class="muted">Portfoliová strategie: rozhoduje pravidlo alokace, pravděpodobnostní filtr se neuplatňuje.</span>';
  const nm = { trend: 'trend', senti: 'sentiment', macro: 'makro' };
  const parts = c.parts ? Object.entries(c.parts).filter(([, v]) => Math.abs(v) >= 0.005).map(([k, v]) => nm[k] + ' ' + (v > 0 ? '+' : '') + Math.round(v*100) + ' b.').join(', ') : '';
  return '<b>Signál:</b> ' + esc(reason || '') + '<br><b>Kontext:</b> denní trend ' + c.trend + ', sentiment ' + c.senti + ' (F&amp;G ' + Math.round(c.fg) + '), makro ' + c.macro + ' (skóre ' + nf(c.fund, 2) + ')'
    + '<br><b>Pravděpodobnost:</b> P(výhra) ' + pct(c.p, 0) + (parts ? ' (' + parts + ')' : '') + ', průměrná výhra ' + nf(c.W, 2) + 'R, ztráta ' + nf(c.L, 2) + 'R → EV ' + fR(c.ev) + ' (vzorek ' + c.n + ')'
    + '<br><b>Velikost:</b> ' + (c.learn ? 'učí se, základní riziko ' + pct(c.riskPct, 2) : shadow ? 'stínový obchod: EV < 0, jen se sleduje, bez peněz' : 'riziko ' + pct(c.riskPct, 2) + ' kapitálu (¼ Kelly)');
}
function eqAligned(R, d0, d1){
  const D = R.acc.eqD, V = R.acc.eqV, out = new Array(d1 - d0 + 1).fill(null); let k = 0;
  while (k < D.length && D[k] < d0) k++;
  for (; k < D.length && D[k] <= d1; k++) out[D[k] - d0] = V[k];
  let first = out.find(v => v !== null); if (!first) return out; return out.map(v => v === null ? null : v/first*100);
}
function dayLabels(d0, d1){ const W = UI.lab.W, out = []; for (let d = d0; d <= d1; d++) out.push(W.cal.fmt(d)); return out; }

/* ---------- Navigace ---------- */
function renderNav(){
  const v = UI.view, a = UI.arg, cnt = {}; STRATS.forEach(d => cnt[d.cat] = (cnt[d.cat] || 0) + 1);
  const L = (h, t, on, c) => '<a href="#' + h + '" class="' + (on ? 'on' : '') + '"><span>' + t + '</span>' + (c !== undefined ? '<span class="cnt">' + c + '</span>' : '') + '</a>';
  let h = L('prehled', 'Přehled', v === 'prehled') + L('strategie', 'Všechny strategie', v === 'strategie' && !a, STRATS.filter(d => !d.bench).length);
  h += '<div class="grp cat">Kategorie</div>'; for (const k in CATS) h += L('kat-' + k, CATS[k].name, v === 'strategie' && a === k, cnt[k]).replace('<a ', '<a data-cat="1" ');
  h += '<div class="grp">Lab</div>' + L('obchody', 'Deník obchodů', v === 'obchody') + L('trh', 'Trh a data', v === 'trh') + L('evoluce', 'Evoluce strategií', v === 'evoluce');
  h += '<div class="grp">Naučit se</div>' + L('zaklady', 'Základy a psychologie', v === 'zaklady') + L('investice', 'Dlouhodobé investování', v === 'investice');
  h += '<div class="grp">Nástroje</div>' + L('data', 'Test na vlastních datech', v === 'data') + L('nastaveni', 'Nastavení a mozek', v === 'nastaveni');
  h += '<div class="note">Vzdělávací nástroj: papírové obchodování bez skutečných příkazů. Výsledky nejsou předpovědí budoucích výnosů ani investičním doporučením.</div>';
  $('#nav').innerHTML = h;
}
function route(){
  const h = (location.hash || '').slice(1) || 'prehled'; let v = h, arg = null;
  if (h.startsWith('s-')){ v = 'strat'; arg = unhid(h.slice(2)); if (!DEFS[arg]){ v = 'strategie'; arg = null; } }
  else if (h.startsWith('kat-')){ v = 'strategie'; arg = h.slice(4); if (!CATS[arg]) arg = null; }
  if (!VIEWS[v]) v = 'prehled';
  const changed = v !== UI.view || arg !== UI.arg; UI.view = v; UI.arg = arg; if (changed) UI.spage = 0;
  renderNav(); renderView(); if (changed) window.scrollTo(0, 0);
}
function renderView(){
  if (!UI.lab) return; computeStats(); const V = VIEWS[UI.view];
  const sb = (!UI.lab.live && UI.view === 'prehled') ? '<div class="note-box simnote" style="margin-bottom:16px"><b>🎮 Ukázková simulace.</b> Datum, ceny i obchody jsou vymyšlené, aby sis mohl lab vyzkoušet a přetočit si roky během minut. ' + (UI.server ? 'Živá data jsou k dispozici, přepneš je v Nastavení.' : 'Živá data z GitHubu se zatím nenačetla. Až workflow <b>Strategy Lab – data</b> poprvé doběhne, stránka se po obnovení sama přepne na skutečný NQ a pohyb se zpomalí na reálný čas.') + ' Simulaci spustíš tlačítkem ▶ Spustit.</div>' : '';
  $('#view').innerHTML = sb + V.render(UI.arg); document.title = 'Strategy Lab';
  if (V.update) V.update(UI.arg, true);
  if (typeof afterRender === 'function') afterRender();
}
function uiTick(){
  if (!UI.lab) return; UI.tick++; computeStats(); updateTop();
  const V = VIEWS[UI.view]; if (V.update && (UI.running || UI.lab.eng.jobs.length || UI.tick % 4 === 0)) V.update(UI.arg, false);
  if (typeof afterTick === 'function') afterTick();
  if (Date.now() - UI.lastSave > 45000) saveBrain(false);
}
function updateTop(){
  const lab = UI.lab, W = lab.W, n = lab.now(), t = W.cal.get(n.d), M = W.m1, px = M.C.length ? M.C[M.C.length-1] : W.daily.NQ.c(W.daily.NQ.n - 1);
  const pc = W.sess[n.d] ? W.sess[n.d].pdc : px, ch = px/pc - 1;
  setH('clock', '<span>' + WD[t.wd] + ' ' + W.cal.fmt(n.d) + '</span><span>NY ' + fmtClock(n.clock) + '</span><span class="muted">Praha ' + prg(n.clock) + '</span><span class="chip">' + sessLabel(n.clock) + '</span><span class="px">NQ ' + nf(px, 2) + '</span>' + signed(ch, x => spct(x, 2)));
  if (lab.live){ const L = lab.lastTs ? Math.round((Date.now() - lab.lastTs)/60000) : null; setH('evo-live', '<span class="chip ' + (L !== null && L < 30 ? 'good' : 'amber') + '">ŽIVĚ · ' + esc(UI.src || '') + (L !== null ? ' · data ' + (L < 120 ? 'před ' + L + ' min' : 'z ' + new Date(lab.lastTs).toLocaleString('cs-CZ')) : '') + '</span>'); }
  $('#play').innerHTML = UI.running ? '❚❚ Pozastavit' : '▶ Spustit';
  const j = lab.eng.jobs.length; setH('evo-chip', j ? 'Evoluce: ' + j + ' ve frontě' : 'Evoluce: čeká'); $('#evo-chip').title = j ? 'Právě se testuje: ' + DEFS[lab.eng.jobs[0].id].name : 'Další walk-forward optimalizace proběhne podle plánu';
}

/* ---------- Přehled ---------- */
const LB_COLS = [ ['name','Strategie'], ['spark','Křivka 1 rok'], ['ret','Výnos'], ['cagr','CAGR'], ['sharpe','Sharpe'], ['mdd','Max DD'], ['n','Obchody'], ['win','Úspěšnost'], ['pf','PF'], ['expR','Očekávání'], ['sqn','SQN'], ['gen','Gen.'], ['st','Stav'] ];
function lbRows(){
  const S = UI.lab.eng.S; let ids = Object.keys(S).filter(id => UI.lbCat === 'all' || S[id].def.cat === UI.lbCat || (UI.lbCat === 'fav' && isFav(id)));
  const val = id => { const s = UI.stats[id], R = S[id]; switch (UI.sort){ case 'name': return R.def.name; case 'gen': return R.gen; default: { const v = s[UI.sort]; const low = R.def.kind === 'trade' && s.n < 15 ? 1e6*UI.dir : 0; return (v === null || v === undefined || !isFinite(v) ? -1e9*(UI.dir < 0 ? 1 : -1) : v) + low; } } };
  ids.sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * UI.dir; });
  return ids;
}
function lbTable(){
  const S = UI.lab.eng.S; let h = '<thead><tr><th class="n">#</th>' + LB_COLS.map(([k, l]) => '<th class="' + (k === 'spark' || k === 'st' ? '' : 'sort ') + (['name','spark','st'].includes(k) ? '' : 'n ') + (UI.sort === k ? 'on' : '') + '" data-act="sort" data-k="' + k + '">' + l + (UI.sort === k ? (UI.dir < 0 ? ' ↓' : ' ↑') : '') + '</th>').join('') + '</tr></thead><tbody>';
  lbRows().forEach((id, k) => { const R = S[id], s = UI.stats[id], d = R.def, yrs = s.days/252;
    h += '<tr class="click" data-act="go" data-k="s-' + hid(id) + '"><td class="n muted">' + (k+1) + '</td><td><div class="sname"><b>' + favStar(id) + esc(d.name) + '</b><span>' + catChip(d.cat) + ' <span class="muted" style="font-size:12px">' + tfName(d.tf) + ' · ' + (yrs >= 1 ? nf(yrs,1) + ' r' : s.days + ' d') + '</span>' + (d.kind === 'trade' && s.n < 15 ? ' <span class="chip amber">málo dat</span>' : '') + (d.bench ? ' <span class="chip">benchmark</span>' : '') + '</span></div></td>'
      + '<td style="width:120px"><canvas class="cv" id="sp-' + id + '" style="height:26px"></canvas></td>'
      + '<td class="n">' + signed(s.ret, x => spct(x, 1)) + '</td><td class="n">' + (s.cagr === null ? '<span class="muted">–</span>' : signed(s.cagr, x => spct(x, 1))) + '</td>'
      + '<td class="n">' + nf(s.sharpe, 2) + '</td><td class="n">' + pct(s.mdd, 1) + '</td><td class="n">' + s.n + (s.shadow ? ' <span class="muted">+' + s.shadow + '</span>' : '') + '</td>'
      + '<td class="n">' + pct(s.win, 0) + '</td><td class="n">' + (s.pf === null ? '–' : s.pf === Infinity ? '∞' : nf(s.pf, 2)) + '</td><td class="n">' + (s.expR === null ? '<span class="muted">–</span>' : signed(s.expR, fR)) + '</td>'
      + '<td class="n">' + (s.sqn === null ? '–' : nf(s.sqn, 2)) + '</td><td class="n">' + (R.gen ? '<span class="amber">' + R.gen + '</span>' : '0') + '</td><td>' + statusOf(R) + '</td></tr>'; });
  return h + '</tbody>';
}
function mktCard(){
  const lab = UI.lab, W = lab.W, n = lab.now(), S = W.sess[n.d], M = W.m1, i = M.n - 1, px = M.c(i);
  const row = (l, v) => '<dt>' + l + '</dt><dd>' + v + '</dd>';
  return '<h3>NQ teď <small>' + sessLabel(n.clock) + '</small></h3><div class="big">' + nf(px, 2) + '</div><div style="margin-bottom:8px">' + signed(px/S.pdc - 1, x => spct(x, 2)) + ' <span class="muted">vs. včerejší close</span></div><dl class="kv">'
    + row('VWAP', nf(M.X('vwap', i), 2)) + row('PDH / PDL', nf(S.pdh, 0) + ' / ' + nf(S.pdl, 0)) + row('Asie H / L', isFinite(M.X('asH', i)) ? nf(M.X('asH', i), 0) + ' / ' + nf(M.X('asL', i), 0) : '–')
    + row('Londýn H / L', isFinite(M.X('lnH', i)) ? nf(M.X('lnH', i), 0) + ' / ' + nf(M.X('lnL', i), 0) : '–') + row('Value area včera', S.pva ? nf(S.pva.val, 0) + ' – ' + nf(S.pva.vah, 0) : '–') + '</dl>';
}
function fgCard(){
  const M = UI.lab.W.macro[UI.lab.d - 1], fg = M ? M.fg : 50, lbl = fg < 25 ? 'Extrémní strach' : fg < 45 ? 'Strach' : fg <= 55 ? 'Neutrál' : fg <= 75 ? 'Chamtivost' : 'Extrémní chamtivost';
  const st = UI.lab.W.stocks, avg = mean(st.map(s => s.sent[UI.lab.d - 1] || 0));
  return '<div style="text-align:center;margin-top:-6px"><span class="big">' + Math.round(fg) + '</span> <b>' + lbl + '</b></div><dl class="kv" style="margin-top:6px"><dt>Šíře trhu (nad SMA50)</dt><dd>' + pct(M ? M.breadth : 0.5, 0) + '</dd><dt>Ø zprávový sentiment akcií</dt><dd>' + signed(avg, x => nf(x, 2)) + '</dd></dl>';
}
function macroCard(){
  const lab = UI.lab, M = lab.W.macro[lab.d - 1]; if (!M) return '<h3>Makro</h3>';
  const reg = lab.live ? null : REG[lab.sim.regime].name, f = M.fund;
  return '<h3>Makro a fundamenty</h3><dl class="kv"><dt>' + (lab.live ? 'Růstový index (z NFP)' : 'PMI (růst)') + '</dt><dd>' + nf(M.g, 1) + '</dd><dt>Inflace CPI r/r</dt><dd>' + nf(M.pi, 2) + ' %</dd><dt>Sazba Fedu</dt><dd>' + nf(M.rate, 2) + ' %</dd><dt>' + (lab.live ? 'Výnos 30letých dluhopisů' : 'Výnos 20letých dluhopisů') + '</dt><dd>' + nf(M.y20, 2) + ' %</dd></dl>'
    + '<div style="margin-top:8px;font-size:12.5px">Fundamentální skóre <b class="' + (f >= 0 ? 'good' : 'bad') + '">' + nf(f, 2) + '</b> (' + (f >= 0 ? 'expanze' : 'zpomalení') + ')</div><div class="pbar" style="margin-top:4px"><i style="width:' + Math.round((f + 1)*50) + '%;background:' + (f >= 0 ? 'var(--good)' : 'var(--bad)') + '"></i></div>'
    + (reg ? '<div style="margin-top:8px;font-size:12.5px" class="muted">Skrytý režim simulátoru: <b style="color:var(--ink)">' + reg + '</b> (strategie ho nevidí)</div>' : '<div style="margin-top:8px;font-size:12.5px" class="muted">Reálná data: CPI, sazba Fedu, výnosy a NFP z ' + (UI.staticMode ? 'FRED' : 'Alpha Vantage') + ', k datu zveřejnění.</div>');
}
function calCard(){
  const lab = UI.lab, n = lab.now(), ev = (lab.W.events[n.d] || []).filter(e => e.type !== 'EARN'), earn = (lab.W.events[n.d] || []).filter(e => e.type === 'EARN');
  let h = '<h3>Kalendář dne <small>' + lab.W.cal.fmt(n.d) + '</small></h3>';
  if (!ev.length) h += '<p class="muted" style="margin:0 0 8px">Dnes žádné high-impact makro zprávy.</p>';
  for (const e of ev){ const rel = n.clock >= e.clock && n.clock < 1080; h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid var(--line)"><span><b>' + fmtClock(e.clock + 360) + '</b> <span class="muted">(NY ' + fmtClock(e.clock) + ')</span><br>' + esc(e.name) + '</span><span class="mono" style="text-align:right">' + (e.exp !== null && e.exp !== undefined ? 'oček. ' + e.exp + e.unit + '<br>' + (rel ? '<b class="' + (Math.sign(e.react*e.z) > 0 ? 'good' : Math.sign(e.react*e.z) < 0 ? 'bad' : '') + '">skut. ' + e.act + e.unit + '</b>' : '<span class="muted">čeká se</span>') : (rel ? 'zveřejněno' : '<span class="muted">čeká se</span>')) + '</span></div>'; }
  if (earn.length) h += '<div style="margin-top:8px;font-size:12.5px"><b>Výsledky firem:</b> ' + earn.map(e => e.sym).join(', ') + '</div>';
  return h;
}
function feedHtml(){
  const f = UI.lab.eng.feed.filter(t => DEFS[t.sid].kind === 'trade').slice(-9).reverse();
  if (!f.length) return '<p class="muted">Zatím žádné uzavřené obchody.</p>';
  return f.map(t => '<div class="it"><span class="grade ' + t.review.grade + '">' + t.review.grade + '</span><div><b>' + esc(DEFS[t.sid].name) + '</b> · ' + (t.side > 0 ? 'Long ' : 'Short ') + t.sym + ' <span class="muted">' + tTime(t, 'x') + '</span><p>' + esc(t.reason) + '</p><p>' + t.review.tags.map(x => '<span class="chip">' + esc(x) + '</span>').join(' ') + '</p></div><b class="mono ' + (t.pnl > 0 ? 'good' : 'bad') + '">' + (t.R !== null ? fR(t.R) : spct(t.ret)) + '</b></div>').join('');
}
function evoFeedHtml(limit, sid){
  const L = UI.lab.eng.evoLog.filter(l => !sid || l.sid === sid).slice(-(limit || 6)).reverse();
  if (!L.length) return '<p class="muted">Zatím žádná evoluce. Walk-forward optimalizace běží automaticky: intraday strategie každých 5 obchodních dní, denní každých 126 dní, investiční jednou ročně.</p>';
  return L.map(l => '<div class="it"><span class="chip ' + (l.accepted ? 'good' : 'bad') + '">' + (l.accepted ? 'přijato' : 'zamítnuto') + '</span><div><b>' + esc(DEFS[l.sid].name) + '</b> <span class="muted">' + l.date + ' · gen. ' + l.gen + (l.accepted ? ' → ' + (l.gen + 1) : '') + '</span><p>' + esc(l.reason) + '</p>'
    + (l.changes && l.changes.length ? '<p>' + l.changes.map(c => esc((DEFS[l.sid].params[c.k] || { label: c.k }).label) + ': <b>' + c.from + ' → ' + c.to + '</b>').join(' · ') + '</p>' : '') + '</div>'
    + '<span class="mono" style="font-size:12px;text-align:right">IS ' + (l.isCur ? nf(sc0(l.isCur), 2) : '–') + ' → ' + (l.best ? nf(l.best.res.score, 2) : '–') + '<br>OOS ' + (l.oCur ? nf(l.oCur.score, 2) : '–') + ' → ' + (l.oNew ? nf(l.oNew.score, 2) : '–') + '</span></div>').join('');
}
const sc0 = x => typeof x === 'number' ? x : x.score;
function drawEq(canvasId, legendId, ids, d0, d1, hiddenMap){
  const cv = document.getElementById(canvasId); if (!cv) return; const S = UI.lab.eng.S, pal = PALETTE();
  const series = ids.map((id, k) => ({ id, v: eqAligned(S[id], d0, d1), color: id === 'bh' ? COL['--muted'] : pal[k % pal.length], label: DEFS[id].name, w: id === 'bh' ? 1.4 : 1.7, dash: id === 'bh' ? [4,3] : null, hidden: !!hiddenMap[id] }));
  lineChart(cv, { h: 250, series, x: dayLabels(d0, d1), refY: 100, yfmt: v => nf(v, 0), tfmt: v => nf(v, 1) });
  setH(legendId, series.map(s => '<span class="' + (s.hidden ? 'off' : '') + '" data-act="leg" data-k="' + s.id + '" data-m="' + legendId + '"><i style="background:' + s.color + '"></i>' + esc(s.label) + '</span>').join(''));
}
const VIEWS = {};
VIEWS.prehled = {
  render(){
    const catF = '<span class="chip ' + (UI.lbCat === 'all' ? 'on' : '') + '" data-act="lbcat" data-k="all">Vše</span>' + Object.keys(CATS).map(k => '<span class="chip ' + (UI.lbCat === k ? 'on' : '') + '" data-act="lbcat" data-k="' + k + '"><i style="background:var(--c-' + k + ')"></i>' + CATS[k].name + '</span>').join('');
    return '<div class="page-h"><div><h1>Přehled labu</h1><p>' + (UI.lab.live ? 'Všech ' + NSTRAT + ' strategií (a benchmark Buy & Hold) obchoduje <b>skutečný trh</b> na papíře: minutová data NQ futures, denní data ETF, akcií a měn, výsledky firem, makro a sentiment titulků. Historii si přehrály od začátku dostupných dat a teď pokračují s každou novou minutou. Každý obchod se sám vyhodnotí a parametry se upravují walk-forward evolucí.' : 'Všech ' + NSTRAT + ' strategií (a benchmark Buy & Hold) obchoduje stejný simulovaný trh se všemi daty, která potřebují: minutový NQ, 11 let denních dat šesti trhů, 24 akcií s výsledky hospodaření a sentimentem a makro zprávy. Každý obchod se sám vyhodnotí a strategie si parametry upravují walk-forward evolucí.') + '</p></div></div>'
      + '<div class="grid g4"><div class="card" id="c-mkt"></div><div class="card"><h3>Sentiment trhu <small>Fear &amp; Greed</small></h3><canvas id="cv-fg" class="cv"></canvas><div id="c-fg"></div></div><div class="card" id="c-macro"></div><div class="card" id="c-cal"></div></div>'
      + '<div class="card sec"><h3>Žebříček strategií <small>řazení kliknutím na sloupec · řádek otevře stránku strategie</small></h3><div class="filters" style="margin-bottom:10px">' + catF + '</div><div class="tbl-wrap"><table id="lb"></table></div>'
      + '<p class="muted" style="font-size:12px;margin:8px 0 0">Výnos a Sharpe jsou za celé období strategie (denní ~11 let, intraday od začátku minutových dat). Šedé číslo u obchodů je počet stínových obchodů, které pravděpodobnostní filtr zablokoval a lab je jen sleduje. Gen. = kolikrát evoluce přijala nové parametry.</p></div>'
      + '<div class="grid g21 sec"><div class="card"><h3>Kapitál denních strategií <span class="seg">' + [[252,'1 rok'],[756,'3 roky'],[1260,'5 let'],[99999,'Vše']].map(([v,l]) => '<button class="' + (UI.eqRange === v ? 'on' : '') + '" data-act="eqr" data-k="' + v + '">' + l + '</button>').join('') + '</span></h3><canvas id="cv-eq" class="cv"></canvas><div class="legend" id="lg-eq"></div><p class="muted" style="font-size:12px;margin:6px 0 0">6 nejlepších podle Sharpe + Buy &amp; Hold NQ (čárkovaně), 100 = začátek období.</p></div>'
      + '<div class="card"><h3>Poslední vyhodnocené obchody</h3><div class="feed" id="feed"></div></div></div>'
      + '<div class="grid g2 sec"><div class="card"><h3>Kapitál intraday a skalpů <small>od startu minutových dat</small></h3><canvas id="cv-eqi" class="cv"></canvas><div class="legend" id="lg-eqi"></div></div><div class="card"><h3>Evoluce – poslední rozhodnutí <small><a href="#evoluce">vše</a></small></h3><div class="feed" id="evofeed"></div></div></div>'
      + (UI.lab.live ? '<p class="foot">Papírové obchodování na reálných datech: bez skutečných příkazů a bez skluzu nad rámec modelu nákladů. Historie je přehrávka (backtest) a od chvíle, kdy běží server, jde o forward test. Nejde o investiční doporučení.</p>' : '<p class="foot">Simulovaný trh obsahuje zdokumentované tržní anomálie (seznam a vypínače v <a href="#nastaveni">Nastavení</a>). Ukazuje, jak se která strategie chová v jakém režimu a jak se učí. Neukazuje, kolik by vydělala na skutečném trhu.</p>');
  },
  update(a, full){
    setH('c-mkt', mktCard()); setH('c-fg', fgCard()); setH('c-macro', macroCard()); setH('c-cal', calCard()); setH('lb', lbTable()); setH('feed', feedHtml()); setH('evofeed', evoFeedHtml(6));
    const M = UI.lab.W.macro[UI.lab.d - 1]; const g = document.getElementById('cv-fg'); if (g) gauge(g, M ? M.fg : 50);
    const S = UI.lab.eng.S, d1 = UI.lab.d - 1;
    for (const id in S){ const cv = document.getElementById('sp-' + id); if (!cv) continue; const R = S[id], V = R.acc.eqV; spark(cv, V.slice(-252), UI.stats[id].ret >= 0 ? COL['--good'] : COL['--bad']); }
    if (full || UI.tick % 2 === 0){
      const daily = Object.keys(S).filter(id => !S[id].def.intra && id !== 'bh').sort((a, b) => UI.stats[b].sharpe - UI.stats[a].sharpe).slice(0, 6).concat(['bh']);
      drawEq('cv-eq', 'lg-eq', daily, Math.max(0, d1 - UI.eqRange + 1), d1, UI.eqHidden);
      const intra = Object.keys(S).filter(id => S[id].def.intra);
      drawEq('cv-eqi', 'lg-eqi', intra, UI.lab.W.intraFrom, d1, UI.eqiHidden);
    }
  }
};

/* ---------- Knihovna strategií ---------- */
VIEWS.strategie = {
  render(cat){
    const cats = cat ? [cat] : Object.keys(CATS);
    let h = '<div class="page-h"><div><h1>' + (cat ? CATS[cat].name : 'Knihovna strategií') + '</h1><p>' + (cat ? 'Strategie této kategorie. Každá má vlastní stránku: původ, pravidla, základy, návod jak ji obchodovat, živé obchody, vyhodnocení a evoluci parametrů.' : 'Všech ' + NSTRAT + ' strategií od skalpů po dlouhodobé investování. Každá má vlastní stránku s pravidly podle autora, základy, které musí sedět, návodem pro tebe a živými výsledky z labu.') + '</p></div></div>';
    for (const c of cats){ const L = STRATS.filter(d => d.cat === c); h += '<h2 style="margin:22px 0 10px">' + CATS[c].name + ' <span class="muted" style="font-size:14px;font-weight:500">' + L.length + '</span></h2><div class="scards" id="sc-' + c + '"></div>'; }
    return h;
  },
  update(cat){
    const cats = cat ? [cat] : Object.keys(CATS);
    for (const c of cats){ setH('sc-' + c, STRATS.filter(d => d.cat === c && libOk(d)).map(d => { const s = UI.stats[d.id], R = UI.lab.eng.S[d.id];
      return '<a class="scard" href="#s-' + hid(d.id) + '" style="--cc:var(--c-' + d.cat + ')"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><h3>' + esc(d.name) + '</h3>' + statusOf(R) + '</div><p>' + esc(d.info.who) + '</p>' + metaRow(d) + '<div class="row"><span>' + tfName(d.tf) + '</span><span>Sharpe ' + nf(s.sharpe, 2) + '</span><span class="' + (s.ret >= 0 ? 'good' : 'bad') + '">' + spct(s.ret, 0) + '</span><span>' + s.n + ' obch.</span><span class="amber">gen. ' + R.gen + '</span></div></a>'; }).join('')); }
  }
};

/* ---------- Stránka strategie ---------- */
VIEWS.strat = {
  render(id){
    const d = DEFS[id], I = d.info, R = UI.lab.eng.S[id];
    const sec = (k, t) => '<a class="chip" href="#s-' + hid(id) + '" data-act="jump" data-k="' + k + '">' + t + '</a>';
    return '<div class="page-h"><div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">' + catChip(d.cat) + '<span class="chip">' + tfName(d.tf) + '</span><span class="chip">' + esc(d.mkts) + '</span>' + (d.kind === 'trade' ? '<span class="chip acc">obchody se stopem → R, EV filtr, Kelly</span>' : '<span class="chip">portfoliová alokace</span>') + '</div><h1>' + esc(d.name) + '</h1><p><b>' + esc(I.who) + '</b><br>' + esc(I.src) + '</p></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (Object.keys(d.params).length ? '<button class="btn" data-act="evo-now" data-k="' + id + '">Spustit evoluci teď</button><button class="btn" data-act="reset-p" data-k="' + id + '">' + (UI.arm === 'reset-p' + id ? 'Opravdu obnovit?' : 'Obnovit výchozí parametry') + '</button>' : '') + '</div></div>'
      + '<div class="toc">' + sec('t-zaklady','Pravidla a základy') + sec('t-howto','Jak to obchodovat sám') + sec('t-learn','Co se naučila') + sec('t-param','Parametry a evoluce') + sec('t-trades','Obchody a vyhodnocení') + '</div>'
      + '<div class="ltiles" id="st-tiles"></div>'
      + '<div class="grid g21 sec"><div class="card"><h3>Křivka kapitálu <small>čárkovaně Buy &amp; Hold NQ za stejné období</small></h3><canvas id="cv-seq" class="cv"></canvas></div><div class="card"><h3>Co strategie dělá teď</h3><div id="st-now"></div></div></div>'
      + '<div class="grid g2 sec" id="t-zaklady"><div class="card"><h3>Myšlenka</h3><p style="margin:0 0 10px">' + esc(I.idea) + '</p><h3>Pravidla v labu</h3><ul class="rules">' + I.rules.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul></div>'
      + '<div class="card"><h3>Základy, které musí sedět</h3><ul class="rules">' + I.basics.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul><h3 style="margin-top:12px">Fundamenty</h3><p style="margin:0">' + esc(I.fund) + '</p><h3 style="margin-top:12px">Sentiment a kontext</h3><p style="margin:0">' + esc(I.senti) + '</p>'
      + '<div class="grid g2" style="margin-top:12px"><div class="note-box" style="border-color:var(--good);background:var(--good-soft)"><b>Funguje:</b> ' + esc(I.works) + '</div><div class="warn-box"><b>Selhává:</b> ' + esc(I.fails) + '</div></div></div></div>'
      + '<div class="card sec" id="t-howto"><h3>Jak to obchodovat sám <small>krok za krokem</small></h3><ol class="steps">' + I.howto.map(s => '<li><span>' + esc(s) + '</span></li>').join('') + '</ol></div>'
      + '<div class="grid g2 sec" id="t-learn"><div class="card"><h3>Co se strategie naučila z obchodů</h3><div class="ins" id="st-ins"></div></div><div class="card"><h3>Pravděpodobnostní model <small>Bayes, podle kontextu</small></h3><div class="tbl-wrap" id="st-prob"></div></div></div>'
      + '<div class="grid g2 sec" id="t-param"><div class="card"><h3>Parametry <small>generace <span id="st-gen"></span></small></h3><div class="tbl-wrap" id="st-par"></div></div><div class="card"><h3>Evoluce této strategie</h3><div class="feed" id="st-evo"></div></div></div>'
      + '<div class="grid g2 sec" id="t-trades"><div class="card"><h3>Rozdělení výsledků <small>' + (d.kind === 'trade' ? 'R-násobky' : 'výnos obchodu v %') + '</small></h3><canvas id="cv-hist" class="cv"></canvas></div><div class="card"><h3>Vzorky po 20 obchodech <small>cvičení Marka Douglase</small></h3><canvas id="cv-20" class="cv"></canvas><p class="muted" style="font-size:12px;margin:6px 0 0">Každý sloupec je součet R (nebo %) za 20 po sobě jdoucích obchodů. Douglas radí hodnotit výhodu po celých vzorcích, ne po jednotlivých obchodech.</p></div></div>'
      + '<div class="card sec"><h3>Deník obchodů <small>stínové obchody šedě</small></h3><div class="tbl-wrap" id="st-trades"></div></div>';
  },
  update(id, full){
    const d = DEFS[id], R = UI.lab.eng.S[id], s = UI.stats[id], W = UI.lab.W;
    const T = (l, v) => '<div class="ltile"><div class="l">' + l + '</div><div class="v">' + v + '</div></div>';
    setH('st-tiles', T('Kapitál', money(s.eq)) + T('Výnos', signed(s.ret, x => spct(x, 1))) + T('CAGR', s.cagr === null ? '–' : signed(s.cagr, x => spct(x, 1))) + T('Sharpe', nf(s.sharpe, 2)) + T('Max drawdown', pct(s.mdd, 1)) + T('Obchody', s.n + (s.shadow ? ' <span class="muted" style="font-size:13px">+' + s.shadow + ' stín</span>' : '')) + T('Úspěšnost', pct(s.win, 0)) + T('Profit factor', s.pf === null ? '–' : s.pf === Infinity ? '∞' : nf(s.pf, 2)) + T('Očekávání', s.expR === null ? '–' : signed(s.expR, fR)) + T('SQN', s.sqn === null ? '–' : nf(s.sqn, 2)) + T('Generace', '<span class="amber">' + R.gen + '</span>'));
    // teď
    const lots = R.acc.lots, ords = R.acc.orders; let now = '';
    if (!lots.length && !ords.length) now = '<p class="muted" style="margin:0 0 8px">Bez pozice a bez čekajících příkazů. Strategie čeká na své podmínky.</p>';
    for (const L of lots.slice(0, 8)){ const px = UI.lab.eng.px(R, L.sym), ur = L.risk0 ? L.side*(px - L.entry)/L.risk0 : null;
      now += '<div class="scn" style="margin-bottom:8px"><b>' + (L.shadow ? 'Stínová ' : '') + (L.side > 0 ? 'Long ' : 'Short ') + L.sym + '</b> od ' + fp(L.sym, L.entry) + ' · teď ' + fp(L.sym, px) + (ur !== null ? ' (' + fR(ur) + ')' : ' (' + spct(L.side*(px/L.entry - 1)) + ')') + (L.stop !== undefined ? ' · SL ' + fp(L.sym, L.stop) : '') + (L.target !== undefined ? ' · TP ' + fp(L.sym, L.target) : '') + '<br>' + (L.kind === 'alloc' ? '<span class="muted">' + esc(L.reason) + '</span>' : scenarioHtml(L.reason, L.ctx, L.shadow)) + '</div>'; }
    if (lots.length > 8) now += '<p class="muted">… a dalších ' + (lots.length - 8) + ' pozic</p>';
    for (const o of ords.slice(0, 4)) now += '<div class="scn" style="margin-bottom:8px;border-style:dashed"><b>Čekající ' + ({ limit:'limit', stop:'stop', stopOpen:'stop od open', market:'tržní' })[o.type] + ' ' + (o.side > 0 ? 'buy' : 'sell') + ' ' + o.sym + '</b>' + (o.price ? ' @ ' + fp(o.sym, o.price) : '') + '<br>' + scenarioHtml(o.reason, o.ctx, o.shadow) + '</div>';
    const last = R.acc.trades[R.acc.trades.length - 1]; if (last && !lots.length) now += '<div style="font-size:12.5px"><b>Poslední obchod:</b> ' + last.review.verdict + '<br>' + scenarioHtml(last.reason, last.ctx, last.shadow) + '</div>';
    setH('st-now', now);
    setH('st-ins', insights(R).map(i => '<div class="' + i.k + '"><span class="dot"></span><span>' + esc(i.t) + '</span></div>').join(''));
    // pravděpodobnost
    if (d.kind === 'trade'){ const P = R.prob, e = P.est(null); let ph = '<table><thead><tr><th>Kontext</th><th class="n">n</th><th class="n">Úspěšnost</th><th class="n">Ø výhra</th><th class="n">Ø ztráta</th></tr></thead><tbody><tr><td><b>Celkem</b></td><td class="n">' + P.all.n + '</td><td class="n">' + pct(e.pAll, 0) + '</td><td class="n">' + nf(e.W, 2) + 'R</td><td class="n">' + nf(e.L, 2) + 'R</td></tr>';
      const nm = { trend:'Denní trend', senti:'Sentiment', macro:'Makro' };
      for (const k in P.dims) for (const b in P.dims[k]){ const o = P.dims[k][b]; ph += '<tr><td>' + nm[k] + ': ' + esc(b) + '</td><td class="n">' + o.n + '</td><td class="n">' + pct((o.w + 1)/(o.n + 2), 0) + '</td><td class="n">' + (o.w ? nf(o.sw/o.w, 2) + 'R' : '–') + '</td><td class="n">' + (o.nl ? nf(o.sl/o.nl, 2) + 'R' : '–') + '</td></tr>'; }
      setH('st-prob', ph + '</tbody></table><p class="muted" style="font-size:12px;margin:6px 0 0">Úspěšnost je Laplaceův odhad (výhry+1)/(n+2). Odhad pro konkrétní kontext se zmenšuje k celkovému průměru (shrinkage 8 obchodů), aby malý vzorek nerozhodoval. Při EV &lt; 0 a vzorku ≥ 15 jde obchod do stínu.</p>');
    } else setH('st-prob', '<p class="muted">Portfoliové strategie se neřídí pravděpodobností jednotlivých obchodů, ale pravidlem alokace. Evoluce je hodnotí podle Sharpe ratio s penalizací za drawdown nad 20 %.</p>');
    // parametry
    setH('st-gen', String(R.gen));
    const P = d.params, def = UI.lab.eng.defaults(d);
    setH('st-par', Object.keys(P).length ? '<table><thead><tr><th>Parametr</th><th class="n">Teď</th><th class="n">Výchozí</th><th class="n">Rozsah</th></tr></thead><tbody>' + Object.keys(P).map(k => { const sp = P[k], v = R.p[k], ch = v !== def[k], fv = x => sp.type === 'bool' ? (x ? 'ano' : 'ne') : String(x);
      return '<tr><td>' + esc(sp.label) + (sp.opt === false ? ' <span class="muted">(pevný)</span>' : '') + '</td><td class="n">' + (ch ? '<b class="amber">' + fv(v) + '</b>' : fv(v)) + '</td><td class="n muted">' + fv(def[k]) + '</td><td class="n muted">' + (sp.type === 'bool' ? 'ano/ne' : sp.opts ? sp.opts.join(' / ') : sp.min + ' – ' + sp.max) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">Benchmark nemá parametry.</p>');
    setH('st-evo', evoFeedHtml(12, id) + (R.lastEvo === null && R.nextEvo ? '<p class="muted" style="font-size:12.5px">Další evoluce: ' + W.cal.fmt(Math.max(R.nextEvo, UI.lab.d)) + '</p>' : ''));
    // obchody
    const all = R.acc.trades.slice().reverse(), per = 15, pages = Math.max(1, Math.ceil(all.length/per)); UI.spage = clamp(UI.spage || 0, 0, pages - 1); const TT = all.slice(UI.spage*per, UI.spage*per + per);
    setH('st-trades', TT.length ? '<table><thead><tr><th></th><th>Vstup</th><th>Výstup</th><th>Trh</th><th class="n">Vstup</th><th class="n">Výstup</th><th class="n">Výsledek</th><th class="n">P/L</th><th>Důvod vstupu a vyhodnocení</th></tr></thead><tbody>' + TT.map(t => '<tr class="' + (t.shadow ? 'shadow' : '') + '"><td><span class="grade ' + t.review.grade + '">' + t.review.grade + '</span></td><td class="mono" style="white-space:nowrap">' + tTime(t, 'e') + '</td><td class="mono" style="white-space:nowrap">' + tTime(t, 'x') + '</td><td>' + (t.side > 0 ? 'L ' : 'S ') + t.sym + '</td><td class="n">' + fp(t.sym, t.entry) + '</td><td class="n">' + fp(t.sym, t.exit) + '</td><td class="n">' + (t.R !== null ? signed(t.R, fR) : signed(t.ret, x => spct(x, 1))) + '</td><td class="n">' + (t.shadow ? '<span class="muted">stín</span>' : signed(t.pnl, smoney)) + '</td><td style="min-width:280px;font-size:12.5px">' + esc(t.reason) + '<br><span class="muted">' + esc(XR_NAMES[t.xr] || t.xr) + '</span> ' + t.review.tags.map(x => '<span class="chip">' + esc(x) + '</span>').join(' ') + (t.review.notes.length ? '<br><span class="muted">' + esc(t.review.notes.join(' ')) + '</span>' : '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted">Zatím žádné uzavřené obchody.</p>' + (pages > 1 ? pager(UI.spage, pages, all.length).replace(/jpage/g, 'spage') : ''));
    if (full || UI.tick % 2 === 0){
      const d1 = UI.lab.d - 1, d0 = R.acc.eqD.length ? R.acc.eqD[0] : d1, pal = PALETTE(), cv = document.getElementById('cv-seq');
      if (cv) lineChart(cv, { h: 260, padL: 66, series: [{ v: eqAligned(R, d0, d1).map(v => v === null ? null : v*START_EQ/100), color: COL['--c-' + d.cat] || pal[0], label: d.name, fill: true, w: 1.8 }, { v: eqAligned(BENCH(), d0, d1).map(v => v === null ? null : v*START_EQ/100), color: COL['--muted'], label: 'Buy & Hold NQ', dash: [4,3], w: 1.3 }], x: dayLabels(d0, d1), refY: START_EQ, yfmt: v => Math.round(v/1000) + ' tis.', tfmt: v => money(v) });
      const rs = R.acc.trades.filter(t => !t.shadow).map(t => t.R !== null ? t.R : t.ret*100);
      const hc = document.getElementById('cv-hist'); if (hc){ const lo = d.kind === 'trade' ? -2 : -20, hi = d.kind === 'trade' ? 5 : 30, nb = 14, bins = new Array(nb).fill(0), lab = []; for (const x of rs){ const b = clamp(Math.floor((x - lo)/(hi - lo)*nb), 0, nb - 1); bins[b]++; } for (let k = 0; k < nb; k++) lab.push(nf(lo + (k + 0.5)*(hi - lo)/nb, d.kind === 'trade' ? 1 : 0)); barChart(hc, { h: 170, vals: bins, labels: lab, color: (v, k) => (lo + (k + 0.5)*(hi - lo)/nb) >= 0 ? COL['--good'] : COL['--bad'] }); }
      const bc = document.getElementById('cv-20'); if (bc){ const blocks = []; for (let k = 0; k + 20 <= rs.length; k += 20) blocks.push(sum(rs.slice(k, k + 20))); barChart(bc, { h: 170, vals: blocks.slice(-30), labels: blocks.slice(-30).map((_, k) => String(Math.max(0, blocks.length - 30) + k + 1)), yfmt: v => nf(v, 0) }); }
    }
  }
};

/* ---------- Deník obchodů ---------- */
function journalRows(){
  const f = UI.jf, S = UI.lab.eng.S; let all = [];
  for (const id in S){ const d = S[id].def; if (f.sid !== 'all' && f.sid !== id) continue; if (f.cat !== 'all' && d.cat !== f.cat) continue; if (!f.port && d.kind === 'port' && f.sid === 'all') continue; for (const t of S[id].acc.trades) all.push(t); }
  all = all.filter(t => (f.shadow || !t.shadow) && (f.res === 'all' || (f.res === 'win' ? t.pnl > 0 : t.pnl <= 0)));
  all.sort((a, b) => (b.xD - a.xD) || ((b.xK || 0) - (a.xK || 0)) || (b.id - a.id));
  return all;
}
VIEWS.obchody = {
  render(){
    const f = UI.jf, opt = (v, l, cur) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>';
    return '<div class="page-h"><div><h1>Deník obchodů</h1><p>Každý uzavřený obchod všech strategií s automatickým vyhodnocením: známka A–D, R-násobek, důvod vstupu, způsob výstupu a štítky kontextu. Známka C je ztráta v plánovaném riziku, tedy správně provedený obchod.</p></div><div style="display:flex;gap:8px"><button class="btn" data-act="export-j">Stáhnout CSV</button></div></div>'
      + '<div class="card"><div class="filters" style="gap:10px">'
      + '<label>Strategie <select id="jf-sid">' + opt('all', 'Všechny', f.sid) + STRATS.map(d => opt(d.id, d.name, f.sid)).join('') + '</select></label>'
      + '<label>Kategorie <select id="jf-cat">' + opt('all', 'Všechny', f.cat) + Object.keys(CATS).map(k => opt(k, CATS[k].name, f.cat)).join('') + '</select></label>'
      + '<label>Výsledek <select id="jf-res">' + opt('all', 'Vše', f.res) + opt('win', 'Zisky', f.res) + opt('loss', 'Ztráty', f.res) + '</select></label>'
      + '<label><input type="checkbox" id="jf-shadow"' + (f.shadow ? ' checked' : '') + '> stínové obchody</label>'
      + '<label><input type="checkbox" id="jf-port"' + (f.port ? ' checked' : '') + '> i rebalance portfoliových strategií</label></div>'
      + '<div id="j-sum" style="margin:12px 0"></div><div class="tbl-wrap" id="j-tbl"></div><div id="j-exp"></div></div>';
  },
  update(){
    const rows = journalRows(), real = rows.filter(t => !t.shadow), Rs = real.filter(t => t.R !== null).map(t => t.R);
    const gr = { A:0, B:0, C:0, D:0 }; for (const t of real) gr[t.review.grade]++;
    setH('j-sum', '<div class="ltiles"><div class="ltile"><div class="l">Obchodů (bez stínu)</div><div class="v">' + real.length + '</div></div><div class="ltile"><div class="l">Úspěšnost</div><div class="v">' + pct(real.length ? real.filter(t => t.pnl > 0).length/real.length : null, 0) + '</div></div><div class="ltile"><div class="l">Ø R (obchody se stopem)</div><div class="v">' + (Rs.length ? signed(mean(Rs), fR) : '–') + '</div></div><div class="ltile"><div class="l">Čistý zisk</div><div class="v">' + signed(sum(real.map(t => t.pnl)), smoney) + '</div></div><div class="ltile"><div class="l">Známky A / B / C / D</div><div class="v">' + gr.A + ' / ' + gr.B + ' / ' + gr.C + ' / ' + gr.D + '</div></div></div>');
    const per = 25, pages = Math.max(1, Math.ceil(rows.length/per)); UI.jpage = clamp(UI.jpage || 0, 0, pages - 1); const show = rows.slice(UI.jpage*per, UI.jpage*per + per);
    setH('j-tbl', show.length ? '<table><thead><tr><th></th><th>Strategie</th><th>Výstup</th><th>Trh</th><th class="n">Vstup</th><th class="n">Výstup</th><th class="n">Výsledek</th><th class="n">P/L</th><th>Důvod a vyhodnocení</th></tr></thead><tbody>' + show.map(t => '<tr class="' + (t.shadow ? 'shadow' : '') + '"><td><span class="grade ' + t.review.grade + '">' + t.review.grade + '</span></td><td>' + sLink(DEFS[t.sid]) + '</td><td class="mono" style="white-space:nowrap">' + tTime(t, 'x') + '</td><td>' + (t.side > 0 ? 'L ' : 'S ') + t.sym + '</td><td class="n">' + fp(t.sym, t.entry) + '</td><td class="n">' + fp(t.sym, t.exit) + '</td><td class="n">' + (t.R !== null ? signed(t.R, fR) : signed(t.ret, x => spct(x, 1))) + '</td><td class="n">' + (t.shadow ? '<span class="muted">stín</span>' : signed(t.pnl, smoney)) + '</td><td style="min-width:260px;font-size:12.5px">' + esc(t.reason) + '<br><span class="muted">' + esc(XR_NAMES[t.xr] || t.xr) + '</span> ' + t.review.tags.map(x => '<span class="chip">' + esc(x) + '</span>').join(' ') + '</td></tr>').join('') + '</tbody></table>' + (pages > 1 ? pager(UI.jpage, pages, rows.length) : '') : '<p class="muted">Žádné obchody pro tento filtr.</p>');
  }
};

/* ---------- Trh a data ---------- */
function m1ToS5(i){ const s5 = UI.lab.W.s5, J = s5.x.j; let lo = 0, hi = J.length - 1; if (!J.length || i < J[0]) return -1; while (lo < hi){ const m = (lo + hi) >> 1; if (J[m] < i) lo = m + 1; else hi = m; } return s5.base + lo; }
VIEWS.trh = {
  render(){
    const m = UI.mkt, intra = STRATS.filter(d => d.intra), syms = Object.keys(UI.lab.W.daily).filter(s => UI.lab.W.symInfo[s].cls !== 'stock');
    return '<div class="page-h"><div><h1>Trh a data</h1><p>Všechno, co strategie vidí: minutový NQ se seancemi a likviditou, denní trhy, makro a fundamenty 24 akcií. Pro poučení ukazuje lab i skrytou pravdu simulátoru (typ dne a režim trhu), kterou strategie nevidí.</p></div></div>'
      + '<div class="card"><h3>NQ 5 min <span style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="seg">' + [1,3,5].map(n => '<button class="' + (m.days === n ? 'on' : '') + '" data-act="mdays" data-k="' + n + '">' + n + (n === 1 ? ' den' : ' dny') + '</button>').join('') + '</span><select id="m-sid" aria-label="Obchody strategie">' + intra.map(d => '<option value="' + d.id + '"' + (d.id === m.sid ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</select></span></h3><canvas id="cv-c" class="cv"></canvas><div class="legend"><span><i style="background:var(--accent)"></i>VWAP</span><span><i style="background:var(--amber)"></i>PDH / PDL</span><span><i style="background:var(--c-ict)"></i>Asie H/L</span><span><i style="background:var(--c-quant)"></i>Londýn H/L</span><span><i style="background:var(--c-swing)"></i>Value area včera</span><span>▲▼ vstupy · ■ výstupy vybrané strategie</span></div></div>'
      + '<div class="grid g3 sec"><div class="card" id="m-lv"></div><div class="card"><h3>' + (UI.lab.live ? 'Stav dat' : 'Skrytá pravda: typy posledních dnů') + '</h3><div id="m-hid"></div></div><div class="card"><h3>Makro zprávy posledních 30 dní</h3><div id="m-ev" style="max-height:300px;overflow:auto"></div></div></div>'
      + '<div class="card sec"><h3>Denní trh <span style="display:flex;gap:8px;align-items:center"><select id="m-sym">' + syms.concat(UI.lab.W.stocks.map(s => s.sym)).map(s => '<option value="' + s + '"' + (s === m.sym ? ' selected' : '') + '>' + s + ' – ' + esc(UI.lab.W.symInfo[s].name) + '</option>').join('') + '</select>' + (UI.lab.live ? '' : '<label style="font-size:12.5px"><input type="checkbox" id="m-reg"' + (m.reg ? ' checked' : '') + '> zobrazit skryté režimy</label>') + '</span></h3><canvas id="cv-d" class="cv"></canvas><div class="legend"><span><i style="background:var(--ink)"></i>cena</span><span><i style="background:var(--amber)"></i>SMA 200</span><span><i style="background:var(--good-soft);height:10px"></i>býčí režim</span><span><i style="background:var(--bad-soft);height:10px"></i>medvědí / krize</span></div></div>'
      + '<div class="grid g4 sec"><div class="card"><h3>PMI (růst)</h3><canvas id="cv-m1" class="cv"></canvas></div><div class="card"><h3>Inflace CPI r/r</h3><canvas id="cv-m2" class="cv"></canvas></div><div class="card"><h3>Sazba Fedu</h3><canvas id="cv-m3" class="cv"></canvas></div><div class="card"><h3>Fear &amp; Greed</h3><canvas id="cv-m4" class="cv"></canvas></div></div>'
      + '<div class="card sec"><h3>Akcie a fundamenty <small>z posledních kvartálních výsledků</small></h3><div class="tbl-wrap" id="m-st"></div></div>';
  },
  update(a, full){
    const lab = UI.lab, W = lab.W, s5 = W.s5, M = W.m1, m = UI.mkt, n = lab.now(), S = W.sess[n.d];
    // levels
    const i = M.n - 1, row = (l, v) => '<dt>' + l + '</dt><dd>' + v + '</dd>';
    setH('m-lv', '<h3>Úrovně dnešní seance</h3><dl class="kv">' + row('Otevření Globex 18:00', nf(S.dayOpen, 2)) + row('NY midnight open', S.nyMid !== null ? nf(S.nyMid, 2) : '–') + row('RTH open 9:30', S.rthOpen !== null ? nf(S.rthOpen, 2) : '–') + row('Včerejší RTH close', nf(S.prthC, 2)) + row('PDH / PDL', nf(S.pdh, 2) + ' / ' + nf(S.pdl, 2)) + row('Denní bias (ICT)', S.pdc > S.pdMid && S.pdc > S.ppdc ? '<span class="good">býčí</span>' : S.pdc < S.pdMid && S.pdc < S.ppdc ? '<span class="bad">medvědí</span>' : 'neutrální') + row('Asie H / L', isFinite(M.X('asH', i)) ? nf(M.X('asH', i), 2) + ' / ' + nf(M.X('asL', i), 2) : '–') + row('Londýn H / L', isFinite(M.X('lnH', i)) ? nf(M.X('lnH', i), 2) + ' / ' + nf(M.X('lnL', i), 2) : '–') + row('VWAP ± σ', nf(M.X('vwap', i), 2) + ' ± ' + nf(M.X('vstd', i), 2)) + row('VAH / POC / VAL včera', S.pva ? nf(S.pva.vah, 0) + ' / ' + nf(S.pva.poc, 0) + ' / ' + nf(S.pva.val, 0) : '–') + '</dl>');
    if (lab.live) setH('m-hid', liveStatusHtml());
    else { let hh = '<table><tbody>'; for (let d = lab.d - 1; d >= Math.max(W.intraFrom, lab.d - 10); d--){ const H = W.hidden[d]; if (!H) continue; hh += '<tr><td class="mono">' + W.cal.fmt(d) + '</td><td>' + esc(H.dayType || '–') + '</td><td class="muted">' + REG[H.regime].name + '</td></tr>'; } setH('m-hid', hh + '</tbody></table>'); }
    let eh = '<table><tbody>'; for (let d = lab.d - 1; d >= Math.max(0, lab.d - 30); d--) for (const e of (W.events[d] || []).filter(e => e.type !== 'EARN')) eh += '<tr><td class="mono">' + W.cal.fmt(d) + '</td><td>' + e.type + '</td><td class="n">' + e.exp + e.unit + ' → <b class="' + (Math.sign(e.react*e.z) > 0 ? 'good' : Math.sign(e.react*e.z) < 0 ? 'bad' : '') + '">' + e.act + e.unit + '</b></td><td class="n muted">z ' + nf(e.z, 1) + '</td></tr>'; setH('m-ev', eh + '</tbody></table>');
    // akcie
    const d1 = lab.d - 1;
    setH('m-st', '<table><thead><tr><th>Akcie</th><th>Sektor</th><th class="n">Cena</th><th class="n">1D</th><th class="n">P/E</th><th class="n">ROIC</th><th class="n">Oček. růst</th><th class="n">Dluh/kap.</th><th class="n">F-skóre</th><th class="n">EPS r/r</th><th class="n">SUE</th><th class="n">Sentiment</th><th>Další výsledky</th></tr></thead><tbody>' + W.stocks.map(st => { const D = W.daily[st.sym], F = st.F[st.fAt[d1]] || st.F[st.F.length-1], c = D.c(Math.min(d1, D.n - 1)), nx = lab.live ? null : d1 + 1 + ((63 - ((d1 + 1 + st.off) % 63)) % 63);
      return '<tr><td><b>' + st.sym + '</b> <span class="muted">' + esc(st.name) + '</span></td><td>' + SECTOR_NAMES[st.sec] + '</td><td class="n">' + nf(c, 2) + '</td><td class="n">' + signed(c/D.c(Math.min(d1, D.n - 1) - 1) - 1, x => spct(x, 1)) + '</td><td class="n">' + (F.ttm > 0 ? nf(c/F.ttm, 1) : '–') + '</td><td class="n">' + pct(F.roic, 0) + '</td><td class="n">' + pct(F.g, 0) + '</td><td class="n">' + nf(F.de, 2) + '</td><td class="n">' + F.fscore + '/9</td><td class="n">' + signed(F.yoyQ, x => spct(x, 0)) + '</td><td class="n">' + signed(F.sue, x => nf(x, 1)) + '</td><td class="n">' + signed(st.sent[d1] || 0, x => nf(x, 2)) + '</td><td class="mono">' + (lab.live ? (st.nextE || '–') : W.cal.fmt(nx)) + '</td></tr>'; }).join('') + '</tbody></table>');
    if (!(full || UI.tick % 2 === 0)) return;
    // candles
    const nb = Math.min(s5.C.length, m.days*276), k0 = s5.n - nb, bars = [], vw = [], xl = [];
    for (let k = k0; k < s5.n; k++){ bars.push({ o: s5.o(k), h: s5.h(k), l: s5.l(k), c: s5.c(k) }); const j = s5.X('j', k); vw.push(M.has(j) ? M.X('vwap', j) : NaN); xl.push(W.cal.fmt(s5.X('Dd', k)).slice(0, -5) + ' ' + fmtClock((s5.X('K', k) + 1) % 1440)); }
    const startI = Math.max(0, m1ToS5(S.start) - k0);
    const hl = [{ y: S.pdh, color: COL['--amber'], label: 'PDH', i0: startI }, { y: S.pdl, color: COL['--amber'], label: 'PDL', i0: startI }];
    if (isFinite(M.X('asH', i))){ hl.push({ y: M.X('asH', i), color: COL['--c-ict'], label: 'Asie H', i0: startI }, { y: M.X('asL', i), color: COL['--c-ict'], label: 'Asie L', i0: startI }); }
    if (isFinite(M.X('lnH', i))){ hl.push({ y: M.X('lnH', i), color: COL['--c-quant'], label: 'Londýn H', i0: startI }, { y: M.X('lnL', i), color: COL['--c-quant'], label: 'Londýn L', i0: startI }); }
    if (S.pva) hl.push({ y: S.pva.vah, color: COL['--c-swing'], label: 'VAH', i0: startI, dash: [2,3] }, { y: S.pva.val, color: COL['--c-swing'], label: 'VAL', i0: startI, dash: [2,3] });
    const vl = []; for (let d = n.d; d >= 0 && W.sess[d] && W.sess[d].start >= M.base; d--){ const ix = m1ToS5(W.sess[d].start) - k0; if (ix >= 0) vl.push({ i: ix, label: W.cal.fmt(d).slice(0, -5) }); else break; }
    const marks = []; const R = lab.eng.S[m.sid];
    for (const t of R.acc.trades.slice(-80)){ if (t.eI < M.base) continue; const a1 = m1ToS5(t.eI) - k0, b1 = m1ToS5(t.xI) - k0; if (a1 >= 0) marks.push({ i: a1, y: t.entry, side: t.side, kind: 'entry' }); if (b1 >= 0) marks.push({ i: b1, y: t.exit, kind: 'exit', win: t.pnl > 0 }); }
    for (const L of R.acc.lots){ const a1 = m1ToS5(L.eI) - k0; if (a1 >= 0) marks.push({ i: a1, y: L.entry, side: L.side, kind: 'entry' }); }
    const cc = document.getElementById('cv-c'); if (cc) candleChart(cc, { h: 400, bars, overlays: [{ v: vw, color: COL['--accent'], w: 1.4 }], hlines: hl, vlines: vl, marks, x: xl });
    // denní
    const D = W.daily[m.sym], N = Math.min(D.n, 756), a0 = D.n - N, cl = [], sm = [], dx = [], bands = [];
    for (let d = a0; d < D.n; d++){ cl.push(D.c(d)); sm.push(ind(D, 'sma', 200, d)); dx.push(W.cal.fmt(d)); }
    if (m.reg && !lab.live){ let st = null; for (let d = a0; d < D.n; d++){ const H = W.hidden[d], r = H ? H.regime : 1, col = r === 0 ? alpha(COL['--good'], 0.10) : r === 2 ? alpha(COL['--bad'], 0.10) : r === 3 ? alpha(COL['--bad'], 0.22) : null;
      if (!st || st.color !== col){ if (st && st.color) bands.push(st); st = { i0: d - a0, i1: d - a0, color: col }; } else st.i1 = d - a0; } if (st && st.color) bands.push(st); }
    const dc = document.getElementById('cv-d'); if (dc) lineChart(dc, { h: 260, series: [{ v: cl, color: COL['--ink'], label: m.sym, w: 1.4 }, { v: sm, color: COL['--amber'], label: 'SMA 200', w: 1.2 }], x: dx, bands, yfmt: v => fmtAxis(v) });
    const mk = (id, f, col, yf) => { const c = document.getElementById(id); if (!c) return; const v = [], x = []; for (let d = Math.max(0, lab.d - 756); d < lab.d; d++){ const Mm = W.macro[d]; if (Mm){ v.push(f(Mm)); x.push(W.cal.fmt(d)); } } lineChart(c, { h: 130, padL: 38, series: [{ v, color: col, w: 1.4, fill: true }], x, yfmt: yf }); };
    mk('cv-m1', q => q.g, COL['--c-swing'], v => nf(v, 0)); mk('cv-m2', q => q.pi, COL['--bad'], v => nf(v, 1)); mk('cv-m3', q => q.rate, COL['--accent'], v => nf(v, 1)); mk('cv-m4', q => q.fg, COL['--amber'], v => nf(v, 0));
  }
};

/* ---------- Evoluce ---------- */
VIEWS.evoluce = {
  render(){
    return '<div class="page-h"><div><h1>Evoluce strategií</h1><p>Strategie se zlepšují walk-forward optimalizací. Z aktuálních parametrů vznikne 4–5 mutací (změna 1–2 parametrů). Všechny se otestují na historii ve vzorku (IS). Nejlepší kandidát musí porazit současné parametry i na novějších datech mimo vzorek (OOS), která při výběru neviděl. Teprve pak se změna přijme. Tím se lab brání přeučení: kandidát, který je lepší jen ve vzorku, se zamítne.</p></div></div>'
      + '<div class="grid g3"><div class="card"><h3>Jak se měří kvalita</h3><ul class="rules"><li><b>Obchody se stopem:</b> SQN (Van Tharp) = √n × Ø R / σ(R), n max. 50. Pod minimem obchodů skóre −3 až −2.</li><li><b>Portfolia:</b> Sharpe ratio − 2,5 × (drawdown nad 20 %).</li><li><b>Okna:</b> intraday 13 dní IS + 7 dní OOS (každých 5 dní), denní 4 roky IS + 1 rok OOS (každých 126 dní), investiční 6 let IS + 2 roky OOS (ročně).</li></ul></div>'
      + '<div class="card"><h3>Stav</h3><div id="ev-st"></div></div><div class="card"><h3>Přeučení na grafu</h3><canvas id="cv-sc" class="cv"></canvas><p class="muted" style="font-size:12px;margin:6px 0 0">Osa X: zlepšení ve vzorku, osa Y: zlepšení mimo vzorek. Zelené přijato, červené zamítnuto. Body vpravo dole jsou typické přeučení.</p></div></div>'
      + '<div class="card sec"><h3>Strategie a jejich generace</h3><div class="tbl-wrap" id="ev-tbl"></div></div>'
      + '<div class="card sec"><h3>Kompletní log rozhodnutí</h3><div class="feed" id="ev-log"></div></div>';
  },
  update(a, full){
    const eng = UI.lab.eng, L = eng.evoLog, acc = L.filter(l => l.accepted).length;
    setH('ev-st', '<dl class="kv"><dt>Rozhodnutí celkem</dt><dd>' + L.length + '</dd><dt>Přijato</dt><dd class="good">' + acc + '</dd><dt>Zamítnuto</dt><dd class="bad">' + (L.length - acc) + '</dd><dt>Ve frontě</dt><dd>' + eng.jobs.length + '</dd></dl>' + (eng.jobs.length ? '<p style="font-size:12.5px">Právě se testuje: <b>' + esc(DEFS[eng.jobs[0].id].name) + '</b></p>' : '') + '<p class="muted" style="font-size:12.5px">Evoluce běží na pozadí i při pozastavené simulaci. Pro okamžitý test otevři stránku strategie a klikni na „Spustit evoluci teď“.</p>');
    setH('ev-tbl', '<table><thead><tr><th>Strategie</th><th class="n">Gen.</th><th>Poslední evoluce</th><th>Výsledek</th><th>Další</th></tr></thead><tbody>' + STRATS.filter(d => Object.keys(d.params).length).map(d => { const R = eng.S[d.id], l = R.lastEvo; return '<tr class="click" data-act="go" data-k="s-' + hid(d.id) + '"><td>' + esc(d.name) + ' ' + catChip(d.cat) + '</td><td class="n amber">' + R.gen + '</td><td class="mono">' + (l ? l.date : '–') + '</td><td>' + (l ? '<span class="chip ' + (l.accepted ? 'good' : 'bad') + '">' + (l.accepted ? 'přijato' : 'zamítnuto') + '</span> <span class="muted" style="font-size:12px">' + esc(l.reason) + '</span>' : '<span class="muted">zatím ne</span>') + '</td><td class="mono muted">' + (R.nextEvo ? UI.lab.W.cal.fmt(Math.max(R.nextEvo, UI.lab.d)) : '–') + '</td></tr>'; }).join('') + '</tbody></table>');
    setH('ev-log', evoFeedHtml(100));
    if (full || UI.tick % 3 === 0){ const pts = L.filter(l => l.oCur && l.oNew && l.isCur && l.best).map(l => ({ x: l.best.res.score - l.isCur.score, y: l.oNew.score - l.oCur.score, color: l.accepted ? COL['--good'] : COL['--bad'] })); const c = document.getElementById('cv-sc'); if (c) scatter(c, { h: 220, pts, xl: 'Δ ve vzorku', yl: 'Δ mimo vzorek' }); }
  }
};

/* ---------- Základy ---------- */
function rorSim(p, b, r, n){
  let ruin = 0, ends = []; const rng = makeRng(7);
  for (let k = 0; k < 2000; k++){ let e = 1, pk = 1, dead = false; for (let q = 0; q < n; q++){ e *= rng() < p ? 1 + r*b : 1 - r; pk = Math.max(pk, e); if (e < pk*0.5){ dead = true; } } if (dead) ruin++; ends.push(e); }
  ends.sort((a, b) => a - b); return { ruin: ruin/2000, med: ends[1000], p5: ends[100] };
}
VIEWS.zaklady = {
  render(){
    const C = CONTENT;
    return '<div class="page-h"><div><h1>Základy a psychologie</h1><p>Co mají všechny strategie společné a jak lab „přemýšlí“. Bez těchto základů nefunguje žádná strategie, ať je z knihy, od Bloombergu, nebo z CME.</p></div></div>'
      + '<div class="card"><h3>Jak lab rozhoduje o každém obchodu</h3><div class="lflow">' + C.flow.map(f => '<div class="st"><em>' + f[0] + '</em><b>' + f[1] + '</b><span>' + f[2] + '</span></div>').join('') + '</div></div>'
      + '<div class="grid g2 sec"><div class="card prose"><h2 style="margin-top:0">Myslet v pravděpodobnostech</h2><p class="muted">Mark Douglas, Trading in the Zone (2000). Pět základních pravd o trhu (parafráze) a jak je lab dodržuje:</p><ol class="steps">' + C.truths.map(t => '<li><span><b>' + t[0] + '</b><br><span class="muted">' + t[1] + '</span></span></li>').join('') + '</ol></div>'
      + '<div class="card prose"><h2 style="margin-top:0">Sedm principů konzistence</h2><p class="muted">Douglasovy principy (parafráze) a jejich podoba v kódu:</p><ul class="rules">' + C.principles.map(t => '<li>' + t + '</li>').join('') + '</ul><div class="note-box" style="margin-top:12px"><b>Cvičení 20 obchodů:</b> Douglas radí obchodovat jasně definovanou výhodu 20 obchodů po sobě bez odchylky a výsledek hodnotit až po celém vzorku. Každá strategie v labu ukazuje své bloky po 20 obchodech.</div></div></div>'
      + '<div class="grid g2 sec"><div class="card prose"><h2 style="margin-top:0">R-násobky a očekávaná hodnota</h2><p>Van Tharp měří každý obchod v R, tedy v násobcích plánovaného rizika. Ztráta −1R je přesně podle plánu, zisk +3R je trojnásobek rizika. Díky tomu lze porovnat skalp NQ s obchodem na zlatě.</p><p class="mono">EV = P(výhra) × Ø výhra − (1 − P) × Ø ztráta</p><p class="mono">SQN = √n × Ø R / σ(R)</p><p>Strategie s 35 % úspěšností a průměrnou výhrou 3R má EV = 0,35 × 3 − 0,65 × 1 = +0,40R na obchod. Úspěšnost bez velikosti výher nic neříká.</p></div>'
      + '<div class="card prose"><h2 style="margin-top:0">Kellyho kritérium (Ed Thorp)</h2><p>Matematik Ed Thorp použil vzorec J. L. Kellyho (Bell Labs, 1956) nejdřív v blackjacku a pak na trzích. Říká, jakou část kapitálu sázet, aby dlouhodobě rostl nejrychleji: <span class="mono">f* = p − (1 − p) / b</span>, kde b je poměr výhry ku ztrátě. Plný Kelly je ale divoký, proto lab používá ¼ Kelly.</p>'
      + '<div class="grid g3" style="gap:8px"><label>P(výhra) <input type="number" id="k-p" value="0.45" min="0.05" max="0.95" step="0.01"></label><label>Výhra/ztráta b <input type="number" id="k-b" value="2" min="0.2" max="10" step="0.1"></label><label>Riziko na obchod <input type="number" id="k-r" value="0.01" min="0.001" max="0.2" step="0.001"></label></div><div id="k-out" class="scn" style="margin-top:10px"></div></div></div>'
      + '<div class="card sec prose" style="max-width:none"><h2 style="margin-top:0">Walk-forward a přeučení</h2><p>Na historii jde najít parametry, které by vydělaly cokoli. Takové parametry ale popisují minulost, ne výhodu. Lab proto data dělí: optimalizuje se ve vzorku (IS) a o přijetí rozhoduje test na novějších datech mimo vzorek (OOS). Na stránce <a href="#evoluce">Evoluce</a> je vidět, kolik „lepších“ kandidátů neprošlo, protože byli lepší jen na datech, na kterých vznikli.</p></div>'
      + '<div class="card sec"><h3>Legendy a jejich místo v labu</h3><div class="tbl-wrap"><table><thead><tr><th>Kdo</th><th>Dílo</th><th>Hlavní myšlenka</th><th>Kde v labu</th></tr></thead><tbody>' + C.legends.map(l => '<tr><td><b>' + esc(l[0]) + '</b></td><td>' + esc(l[1]) + '</td><td>' + esc(l[2]) + '</td><td><a href="#' + l[4] + '">' + esc(l[3]) + '</a></td></tr>').join('') + '</tbody></table></div></div>'
      + '<div class="grid g2 sec"><div class="card prose"><h2 style="margin-top:0">„Vlk z Wall Street“: proč tu není jeho strategie</h2><p>Jordan Belfort vedl v 90. letech firmu Stratton Oakmont. Byla to „boiler room“, která po telefonu tlačila klientům penny stocks a dělala pump &amp; dump: firma levně nakoupila, uměle nahnala cenu a prodala to klientům. Belfort se přiznal k podvodu s cennými papíry a praní peněz, strávil 22 měsíců ve vězení a soud mu uložil vrátit poškozeným asi 110 milionů dolarů. Nejde o obchodní strategii, ale o manipulaci trhu, a proto ji lab nesimuluje. Jeho prodejní metodu „Straight Line“ učí jako prodejní kurz, ne jako trading.</p><p><b>Varovné signály, podle kterých poznáš podobnou nabídku:</b></p><ul class="rules">' + C.belfort.map(x => '<li>' + x + '</li>').join('') + '</ul></div>'
      + '<div class="card prose"><h2 style="margin-top:0">„Einstein of Wall Street“</h2><p>Pán s bílými vlasy po stranách hlavy, kterého znáš z fotek z burzy, je <b>Peter Tuchman</b>. Na parketu New York Stock Exchange pracuje od roku 1985 (začínal jako teletypista) a média ho kvůli účesu přezdívají „Einstein of Wall Street“. Je to nejfotografovanější obchodník Wall Street: jeho výrazy se objevují u zpráv o každém velkém pohybu trhu.</p><p>Tuchman je makléř: vykonává příkazy klientů, žádnou vlastní strategii nevydal. Mladým radí jednoduše: <b>investuj do akcií, ne do věcí</b>. Neutrácej za věci, které ztrácejí hodnotu, a kupuj podíly ve firmách, které je vyrábějí. To je podstata dlouhodobého investování, viz <a href="#investice">Dlouhodobé investování</a> a <a href="#s-bogle">Bogle 60/40</a>.</p></div></div>'
      + (UI.lab.live ? '<div class="card sec"><h3>Živá data místo simulátoru</h3><p style="margin:0">Teď běží lab na reálném trhu. Tady nic nevypneš: výhoda strategie buď v datech je, nebo není. Simulátor s vypínatelnými anomáliemi spustíš v <a href="#nastaveni">Nastavení</a> tlačítkem „Přepnout na simulaci“.</p></div>' : '') + (UI.lab.live ? '' : '<div class="card sec"><h3>Simulovaný trh a jeho anomálie</h3><p class="muted" style="margin:0 0 8px">Strategie mají výhodu jen tam, kde ji trh skutečně nabízí. Simulátor obsahuje tyto zdokumentované anomálie. V <a href="#nastaveni">Nastavení</a> je můžeš vypnout a uvidíš, které strategie pak přestanou fungovat.</p>' + ANOMALIES.map(a => '<div class="switch"><span class="chip ' + (UI.lab.sim.A[a.k] ? 'good' : 'bad') + '">' + (UI.lab.sim.A[a.k] ? 'zapnuto' : 'vypnuto') + '</span><span><b>' + a.name + '</b><span>' + a.desc + '</span></span></div>').join('') + '</div>')
      + '<div class="card sec"><h3>Zdroje</h3><ul class="rules" style="columns:2;column-gap:28px">' + CONTENT.refs.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul></div>';
  },
  update(a, full){ if (full) kellyCalc(); }
};
function kellyCalc(){
  const p = +($('#k-p') || {}).value, b = +($('#k-b') || {}).value, r = +($('#k-r') || {}).value; if (!$('#k-out')) return;
  const f = p - (1 - p)/b, ev = p*b - (1 - p), sim = rorSim(clamp(p, 0.01, 0.99), clamp(b, 0.1, 20), clamp(r, 0.0005, 0.5), 300);
  $('#k-out').innerHTML = 'EV na obchod: <b class="' + (ev > 0 ? 'good' : 'bad') + '">' + fR(ev) + '</b> · plný Kelly: <b>' + pct(Math.max(0, f), 1) + '</b> · ¼ Kelly: <b>' + pct(Math.max(0, f/4), 2) + '</b><br>Monte Carlo (2 000 × 300 obchodů při riziku ' + pct(r, 1) + '): pravděpodobnost propadu o 50 % <b class="' + (sim.ruin > 0.1 ? 'bad' : 'good') + '">' + pct(sim.ruin, 1) + '</b>, medián kapitálu ' + nf(sim.med, 2) + '×, 5% nejhorší ' + nf(sim.p5, 2) + '×' + (r > Math.max(0, f) ? '<br><b class="bad">Riskuješ víc než plný Kelly: dlouhodobě to vede k poklesu kapitálu i s kladným EV.</b>' : '');
}

/* ---------- Dlouhodobé investování ---------- */
VIEWS.investice = {
  render(){
    const C = CONTENT;
    return '<div class="page-h"><div><h1>Jak postavit dlouhodobou investiční strategii</h1><p>Osm kroků od cíle k portfoliu, které vydržíš držet. Vpravo dole vidíš živé srovnání investičních strategií labu na 11 letech simulovaných dat, včetně krizí a medvědích trhů.</p></div></div>'
      + '<div class="grid g2"><div class="card"><ol class="steps">' + C.invest.slice(0, 4).map(s => '<li><span><b>' + s[0] + '</b><br><span class="muted">' + s[1] + '</span></span></li>').join('') + '</ol></div><div class="card"><ol class="steps" start="5" style="counter-reset:s 4">' + C.invest.slice(4).map(s => '<li><span><b>' + s[0] + '</b><br><span class="muted">' + s[1] + '</span></span></li>').join('') + '</ol></div></div>'
      + '<div class="card sec"><h3>Srovnání investičních přístupů v labu <small>celé období</small></h3><div class="tbl-wrap" id="inv-tbl"></div></div>'
      + '<div class="grid g21 sec"><div class="card"><h3>Růst 100 000 $ <small>celé období</small></h3><canvas id="cv-inv" class="cv"></canvas><div class="legend" id="lg-inv"></div></div><div class="card"><h3>Který přístup se hodí komu</h3><table><tbody>' + C.personas.map(p => '<tr><td>' + esc(p[0]) + '</td><td><a href="#' + p[2] + '">' + esc(p[1]) + '</a></td></tr>').join('') + '</tbody></table><div class="note-box" style="margin-top:12px">Peter Tuchman („Einstein of Wall Street“) to říká jednoduše: <b>investuj do akcií, ne do věcí</b>. John Bogle k tomu dodává: drž náklady nízko a nech čas pracovat.</div></div></div>';
  },
  update(a, full){
    const ids = ['bogle','all_weather','graham','magic','faber','dual_mom','bh'], S = UI.lab.eng.S;
    setH('inv-tbl', '<table><thead><tr><th>Strategie</th><th class="n">CAGR</th><th class="n">Výnos</th><th class="n">Sharpe</th><th class="n">Max drawdown</th><th class="n">Obchody</th><th>Práce</th><th>Pro koho</th></tr></thead><tbody>' + ids.map(id => { const s = UI.stats[id], d = DEFS[id];
      const work = { bogle:'1× ročně', all_weather:'1× čtvrtletně', graham:'analýza firem, 1× ročně', magic:'screener, 1× ročně', faber:'5 min měsíčně', dual_mom:'5 min měsíčně', bh:'žádná' }[id];
      const who = { bogle:'většina lidí', all_weather:'kdo se bojí propadů', graham:'analytik firem', magic:'trpělivý systematik', faber:'kdo chce pravidla a ochranu', dual_mom:'kdo chce jeden trh a pravidlo', bh:'měřítko' }[id];
      return '<tr class="click" data-act="go" data-k="s-' + hid(id) + '"><td><b>' + esc(d.name) + '</b></td><td class="n">' + (s.cagr === null ? '–' : signed(s.cagr, x => spct(x, 1))) + '</td><td class="n">' + signed(s.ret, x => spct(x, 0)) + '</td><td class="n">' + nf(s.sharpe, 2) + '</td><td class="n">' + pct(s.mdd, 1) + '</td><td class="n">' + s.n + '</td><td>' + work + '</td><td class="muted">' + who + '</td></tr>'; }).join('') + '</tbody></table>');
    if (full || UI.tick % 3 === 0) drawEq('cv-inv', 'lg-inv', ids, 0, UI.lab.d - 1, UI.eqHidden);
  }
};

/* ---------- Vlastní data ---------- */
VIEWS.data = {
  render(){
    return '<div class="page-h"><div><h1>Test na vlastních datech</h1><p>Nahraj CSV s OHLC daty (například export z TradingView: Export chart data). Lab na nich spustí všechny kompatibilní strategie s jejich aktuálními, evolucí vylepšenými parametry. Minutová data (1m) pustí všechny intraday a ICT strategie, 5min data strategie na 5 min, denní data jednotrhové swing a trendové strategie.</p></div></div>'
      + '<div class="card"><label class="drop" id="drop" for="csv-in" style="display:block;cursor:pointer"><b>Přetáhni sem CSV soubor</b> nebo klikni a vyber ho<br><span class="muted" style="font-size:12.5px">Sloupce: time (unix nebo datum), open, high, low, close, volume. Čas se převede na newyorský (NY 9:30 = Praha 15:30).</span></label><input type="file" id="csv-in" accept=".csv,.txt" style="display:none"><div id="csv-out" style="margin-top:14px"></div></div>'
      + '<div class="note-box sec">Vlastní data nemají simulované fundamenty ani sentiment, takže strategie jedou jen na svých technických základech a filtry kontextu jsou neutrální. Pravděpodobnostní filtr je vypnutý, aby byl vidět čistý výsledek strategie. Poplatky: NQ 0,25 bodu skluz + 4,5 $ za kontrakt, denní data 1 bp.</div>';
  },
  update(){
    const C = UI.csv; if (!C){ setH('csv-out', ''); return; }
    if (C.err){ setH('csv-out', '<div class="warn-box">' + esc(C.err) + '</div>'); return; }
    let h = '<p><b>' + esc(C.name) + '</b>: ' + C.info.bars + ' svíček, ' + C.info.days + ' obchodních dní, krok ' + (C.info.daily ? '1 den' : nf(C.info.step, 0) + ' min') + '.</p>';
    if (!C.res){ setH('csv-out', h + '<p class="muted">Testuji… ' + esc(C.prog || '') + '</p>'); return; }
    if (!C.res.length){ setH('csv-out', h + '<div class="warn-box">S tímto časovým rámcem není kompatibilní žádná strategie.</div>'); return; }
    h += '<div class="tbl-wrap"><table><thead><tr><th>Strategie</th><th class="n">Obchody</th><th class="n">Úspěšnost</th><th class="n">Očekávání</th><th class="n">PF</th><th class="n">Výnos</th><th class="n">Sharpe</th><th class="n">Max DD</th></tr></thead><tbody>' + C.res.map(r => '<tr><td>' + sLink(r.def) + '</td><td class="n">' + r.st.n + '</td><td class="n">' + pct(r.st.win, 0) + '</td><td class="n">' + (r.st.expR === null ? '–' : signed(r.st.expR, fR)) + '</td><td class="n">' + (r.st.pf === null ? '–' : r.st.pf === Infinity ? '∞' : nf(r.st.pf, 2)) + '</td><td class="n">' + signed(r.st.ret, x => spct(x, 1)) + '</td><td class="n">' + nf(r.st.sharpe, 2) + '</td><td class="n">' + pct(r.st.mdd, 1) + '</td></tr>').join('') + '</tbody></table></div><canvas id="cv-csv" class="cv" style="margin-top:12px"></canvas>';
    setH('csv-out', h);
    const cv = document.getElementById('cv-csv'); if (cv && !cv._drawn){ cv._drawn = true; const pal = PALETTE(); const N = Math.max(...C.res.map(r => r.R.acc.eqV.length));
      lineChart(cv, { h: 260, series: C.res.map((r, k) => { const V = r.R.acc.eqV, pad = new Array(N - V.length).fill(null); return { v: pad.concat(V.map(x => x/START_EQ*100)), color: pal[k % pal.length], label: r.def.name, w: 1.5 }; }), refY: 100, yfmt: v => nf(v, 0) }); }
  }
};
async function handleCsv(file){
  UI.csv = { name: file.name, info: null, res: null, prog: 'načítám' }; VIEWS.data.update();
  try {
    const text = await file.text(), bars = parseCsv(text), info = buildCsvWorld(bars); UI.csv.info = info; VIEWS.data.update();
    const params = {}; for (const id in UI.lab.eng.S) params[id] = UI.lab.eng.S[id].p;
    const it = runCsv(info, params); let res = null;
    const step = () => { const t0 = performance.now(); while (performance.now() - t0 < 30){ const r = it.next(); if (r.done){ res = r.value; break; } UI.csv.prog = DEFS[r.value.id].name; } if (res){ UI.csv.res = res; VIEWS.data.update(); } else { VIEWS.data.update(); requestAnimationFrame(step); } };
    step();
  } catch (e){ UI.csv = { err: 'Soubor se nepodařilo načíst: ' + e.message }; VIEWS.data.update(); }
}

/* ---------- Nastavení ---------- */
VIEWS.nastaveni = {
  render(){
    const A = UI.lab.sim.A, o = UI.lab.eng.opts;
    return '<div class="page-h"><div><h1>Nastavení a mozek strategií</h1><p>„Mozek“ jsou parametry vylepšené evolucí, pravděpodobnostní modely a log rozhodnutí. ' + (UI.lab.live ? (UI.staticMode ? 'Ukládá se do tohoto prohlížeče. Na další zařízení ho přeneseš tlačítky Stáhnout a Nahrát mozek.' : 'Na webu se ukládá na server labu, takže je společný pro všechna zařízení, kde stránku otevřeš.') : 'Lab ho ukládá do tvého soukromého úložiště artefaktu (když je dostupné), jinak do tohoto prohlížeče.') + ' Po dalším otevření strategie pokračují tam, kde skončily.</p></div></div>'
      + '<div class="grid g2"><div class="card"><h3>Pravděpodobnost a velikost pozic <small>platí okamžitě</small></h3>'
      + '<label class="switch"><input type="checkbox" id="o-prob"' + (o.probFilter ? ' checked' : '') + '><span><b>Pravděpodobnostní filtr (EV)</b><span>Při záporné očekávané hodnotě v daném kontextu (a vzorku ≥ 15 obchodů) jde signál jen do stínu: sleduje se, ale nejde do něj kapitál.</span></span></label>'
      + '<label class="switch"><input type="checkbox" id="o-kelly"' + (o.kelly ? ' checked' : '') + '><span><b>¼ Kelly sizing</b><span>Riziko na obchod podle odhadnuté výhody, v mezích 0,5–2× základu strategie.</span></span></label>'
      + '<h3 style="margin-top:16px">Mozek strategií</h3><div id="brain-st" style="font-size:13px;margin-bottom:10px"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="save">Uložit teď</button><button class="btn" data-act="export-b">Stáhnout mozek (JSON)</button><label class="btn" for="brain-in">Nahrát mozek</label><input type="file" id="brain-in" accept=".json" style="display:none"><button class="btn danger" data-act="reset-brain">' + (UI.arm === 'reset-brain' ? 'Opravdu smazat vše naučené?' : 'Zapomenout vše naučené') + '</button></div><div id="exp-box"></div></div>'
      + (UI.lab.live ? '<div class="card"><h3>Živá data</h3><div id="live-st">' + liveStatusHtml() + '</div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" data-act="mode-sim">Přepnout na simulaci</button></div><p class="muted" style="font-size:12.5px">Simulace běží jen v tomto prohlížeči a živý mozek strategií neovlivní, každý režim má vlastní.</p></div></div>' : '<div class="card"><h3>Simulovaný trh <small>změna = nová simulace se stejným mozkem</small></h3>' + (UI.server ? '<p><button class="btn primary" data-act="mode-live">Přepnout na živá data</button></p>' : '') + ANOMALIES.map(a => '<label class="switch"><input type="checkbox" data-anom="' + a.k + '"' + (A[a.k] ? ' checked' : '') + '><span><b>' + a.name + '</b><span>' + a.desc + '</span></span></label>').join('')
      + '<div style="display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap"><label>Seed trhu <input type="number" id="o-seed" value="' + UI.lab.cfg.seed + '" style="width:120px"></label><button class="btn primary" data-act="restart">Restartovat simulaci</button></div><p class="muted" style="font-size:12.5px">Stejný seed vygeneruje stejnou historii trhu. Jiný seed dá jinou historii, což je dobrý test robustnosti: dobrá strategie funguje na víc seedech.</p></div></div>');
  },
  update(){
    const b = UI.lab.eng, gens = Object.values(b.S).reduce((s, R) => s + R.gen, 0);
    if (UI.lab.live) setH('live-st', liveStatusHtml());
    setH('brain-st', 'Úložiště: <b>' + (UI.lab.live ? (UI.staticMode ? 'tento prohlížeč (pro jiné zařízení použij Stáhnout a Nahrát mozek)' : 'server labu (data/brain_live.json)') : UI.store ? 'soukromé úložiště artefaktu (synchronizace mezi zařízeními)' : 'tento prohlížeč') + '</b><br>Generací celkem: <b class="amber">' + gens + '</b> · rozhodnutí evoluce: ' + b.evoLog.length + (UI.lastSave ? '<br>Naposledy uloženo: ' + new Date(UI.lastSave).toLocaleTimeString('cs-CZ') : '') + (UI.saveMsg ? '<br><span class="muted">' + esc(UI.saveMsg) + '</span>' : ''));
  }
};

/* ---------- Ukládání ---------- */
const LS_KEY = 'strategy-lab-brain-v2';
async function initStore(){
  try {
    if (!(window.claude && window.claude.use)) return;
    const to = ms => new Promise(r => setTimeout(() => r(null), ms));
    const db = await Promise.race([window.claude.use('db'), to(3500)]); if (!db) return;
    const user = await Promise.race([window.claude.use('user'), to(3000)]); if (!user) return;
    const uid = await Promise.race([user.id(), to(3000)]); if (!uid) return;
    UI.store = { db, uid, ref: db.doc('data/users/' + uid + '/brain') };
  } catch (e){ UI.store = null; }
}
async function loadBrain(){
  if (UI.store){ try { const snap = await Promise.race([UI.store.ref.get(), new Promise(r => setTimeout(() => r(null), 4000))]); if (snap && snap.exists){ const d = snap.data(); if (d && d.json) return JSON.parse(d.json); } } catch (e){} }
  try { const s = localStorage.getItem(LS_KEY); if (s) return JSON.parse(s); } catch (e){}
  return null;
}
async function saveBrain(force){
  if (!UI.lab || !UI.lab.ready || UI.saving) return; UI.lastSave = Date.now();
  const eng = UI.lab.eng, sig = Object.values(eng.S).map(R => R.gen).join(',') + '|' + eng.evoLog.length + '|' + Object.values(eng.S).reduce((s, R) => s + R.prob.all.n, 0);
  if (!force && sig === UI.lastSig) return; UI.lastSig = sig;
  const json = JSON.stringify(UI.lab.brain());
  if (UI.lab.live && UI.staticMode){ try { localStorage.setItem(LS_LIVE, json); UI.saveMsg = ''; } catch (e){ UI.saveMsg = 'Prohlížeč mozek neuložil (plné úložiště?). Stáhni si ho jako soubor.'; } return; }
  if (UI.lab.live){ UI.saving = true; try { const r = await fetch('/api/brain', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: json }); UI.saveMsg = r.ok ? '' : 'Server mozek neuložil (' + r.status + ').'; } catch (e){ UI.saveMsg = 'Server nedostupný, mozek se uloží příště.'; UI.lastSig = ''; } UI.saving = false; return; }
  try { localStorage.setItem(LS_KEY, json); } catch (e){}
  if (UI.store){ UI.saving = true; try { await UI.store.ref.set({ json, savedAt: Date.now(), v: 2 }); UI.saveMsg = ''; } catch (e){ UI.saveMsg = 'Uložení do úložiště artefaktu selhalo (' + (e && e.code || 'chyba') + '), mozek zůstal v prohlížeči.'; if (e && e.code === 'invalid_argument') UI.store = null; } UI.saving = false; }
}
async function offerDownload(filename, data){
  try { if (window.claude && window.claude.use){ const dl = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 2500))]); if (dl){ await dl.save({ filename, data }); return; } } } catch (e){ if (e && e.code === 'declined') return; }
  const box = document.getElementById('exp-box') || document.getElementById('j-exp');
  if (box) box.innerHTML = '<p class="muted" style="font-size:12.5px;margin-top:10px">Stažení tu není dostupné. Obsah zkopíruj:</p><textarea readonly>' + esc(data.slice(0, 400000)) + '</textarea><button class="btn small" data-act="copy">Kopírovat</button>';
}
function journalCsv(){
  const rows = journalRows(), W = UI.lab.W; const head = 'strategie;trh;smer;vstup_cas;vystup_cas;vstup;vystup;R;pnl_usd;znamka;vystup_duvod;stin;duvod_vstupu;trend;sentiment;makro;p_vyhra;ev_R';
  return head + '\n' + rows.map(t => [DEFS[t.sid].name, t.sym, t.side > 0 ? 'long' : 'short', tTime(t, 'e'), tTime(t, 'x'), t.entry, t.exit, t.R === null ? '' : t.R.toFixed(3), t.pnl.toFixed(2), t.review.grade, t.xr, t.shadow ? 1 : 0, '"' + String(t.reason).replace(/"/g, "'") + '"', t.ctx ? t.ctx.trend : '', t.ctx ? t.ctx.senti : '', t.ctx ? t.ctx.macro : '', t.ctx ? t.ctx.p.toFixed(3) : '', t.ctx ? t.ctx.ev.toFixed(3) : ''].join(';')).join('\n');
}

/* ---------- Události ---------- */
function onClick(e){
  const el = e.target.closest('[data-act]'); if (!el) return; const a = el.dataset.act, k = el.dataset.k;
  if (a !== 'reset-p' && a !== 'reset-brain') UI.arm = null;
  switch (a){
    case 'go': location.hash = k; break;
    case 'sort': if (k === 'spark' || k === 'st') break; if (UI.sort === k) UI.dir *= -1; else { UI.sort = k; UI.dir = k === 'name' || k === 'mdd' ? 1 : -1; } setH('lb', lbTable()); VIEWS[UI.view].update(UI.arg, false); break;
    case 'lbcat': UI.lbCat = k; renderView(); break;
    case 'eqr': UI.eqRange = +k; renderView(); break;
    case 'leg': { const map = el.dataset.m === 'lg-eqi' ? UI.eqiHidden : UI.eqHidden; map[k] = !map[k]; VIEWS[UI.view].update(UI.arg, true); break; }
    case 'jump': e.preventDefault(); { const t = document.getElementById(k); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break;
    case 'evo-now': { const R = UI.lab.eng.S[k]; if (!UI.lab.eng.jobs.some(j => j.R === R)) UI.lab.eng.jobs.unshift({ R, it: UI.lab.eng.evoJob(R, UI.lab.d - 1), id: k }); el.textContent = 'Evoluce zařazena…'; break; }
    case 'reset-p': if (UI.arm !== 'reset-p' + k){ UI.arm = 'reset-p' + k; el.textContent = 'Opravdu obnovit?'; break; } { const R = UI.lab.eng.S[k]; R.p = UI.lab.eng.defaults(R.def); R.gen = 0; UI.arm = null; renderView(); saveBrain(true); } break;
    case 'mdays': UI.mkt.days = +k; renderView(); break;
    case 'export-j': offerDownload('strategy-lab-obchody.csv', journalCsv()); break;
    case 'export-b': offerDownload('strategy-lab-mozek.json', JSON.stringify(UI.lab.brain(), null, 1)); break;
    case 'save': saveBrain(true).then(() => VIEWS.nastaveni.update()); break;
    case 'copy': { const ta = el.parentElement.querySelector('textarea'); if (ta && navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => el.textContent = 'Zkopírováno', () => { ta.select(); }); break; }
    case 'reset-brain': if (UI.arm !== 'reset-brain'){ UI.arm = 'reset-brain'; el.textContent = 'Opravdu smazat vše naučené?'; break; } UI.arm = null; if (UI.lab.live && UI.staticMode){ try { localStorage.removeItem(LS_LIVE); } catch (er){} location.reload(); break; } if (UI.lab.live){ fetch('/api/brain', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: 'null' }).finally(() => location.reload()); break; } try { localStorage.removeItem(LS_KEY); } catch (er){} if (UI.store) UI.store.ref.delete().catch(() => {}); startLab(null); break;
    case 'mode-sim': try { localStorage.setItem('strategy-lab-mode', 'sim'); } catch (er){} location.reload(); break;
    case 'mode-live': try { localStorage.setItem('strategy-lab-mode', 'live'); } catch (er){} location.reload(); break;
    case 'restart': { const anom = {}; document.querySelectorAll('[data-anom]').forEach(x => anom[x.dataset.anom] = x.checked); UI.cfg.anom = anom; UI.cfg.seed = Math.max(1, Math.round(+$('#o-seed').value || 1)); UI.cfg.probFilter = UI.lab.eng.opts.probFilter; UI.cfg.kelly = UI.lab.eng.opts.kelly; startLab(UI.lab.brain()); break; }
  }
}
function onChange(e){
  const t = e.target, id = t.id;
  if (id.startsWith('jf-')) UI.jpage = 0;
  if (id === 'jf-sid'){ UI.jf.sid = t.value; VIEWS.obchody.update(); }
  else if (id === 'jf-cat'){ UI.jf.cat = t.value; VIEWS.obchody.update(); }
  else if (id === 'jf-res'){ UI.jf.res = t.value; VIEWS.obchody.update(); }
  else if (id === 'jf-shadow'){ UI.jf.shadow = t.checked; VIEWS.obchody.update(); }
  else if (id === 'jf-port'){ UI.jf.port = t.checked; VIEWS.obchody.update(); }
  else if (id === 'm-sid'){ UI.mkt.sid = t.value; VIEWS.trh.update(null, true); }
  else if (id === 'm-sym'){ UI.mkt.sym = t.value; VIEWS.trh.update(null, true); }
  else if (id === 'm-reg'){ UI.mkt.reg = t.checked; VIEWS.trh.update(null, true); }
  else if (id === 'o-prob'){ UI.lab.eng.opts.probFilter = t.checked; UI.cfg.probFilter = t.checked; }
  else if (id === 'o-kelly'){ UI.lab.eng.opts.kelly = t.checked; UI.cfg.kelly = t.checked; }
  else if (id === 'csv-in' && t.files && t.files[0]) handleCsv(t.files[0]);
  else if (id === 'brain-in' && t.files && t.files[0]){ t.files[0].text().then(s => { try { const b = JSON.parse(s); UI.lab.applyBrain(b); UI.saveMsg = 'Mozek nahrán: parametry a generace se použijí okamžitě.'; saveBrain(true); renderView(); } catch (er){ UI.saveMsg = 'Soubor není platný mozek labu.'; VIEWS.nastaveni.update(); } }); }
  else if (['k-p','k-b','k-r'].includes(id)) kellyCalc();
}

/* ---------- Smyčka ---------- */
function frame(t){
  const dt = Math.min(250, t - (UI.lastT || t)); UI.lastT = t;
  const lab = UI.lab;
  if (UI.running && lab && lab.ready && !lab.live){
    const t0 = performance.now();
    if (UI.speed === 0){ while (performance.now() - t0 < 14) for (let k = 0; k < 120; k++) lab.stepMinute(); }
    else { UI.acc += UI.speed*dt/1000; let n = Math.floor(UI.acc); UI.acc -= n; while (n-- > 0){ lab.stepMinute(); if (performance.now() - t0 > 14){ UI.acc = 0; break; } } }
  }
  if (lab && lab.ready) lab.eng.pump(UI.running ? 5 : 12);
  if (t - UI.lastUi > 450){ UI.lastUi = t; try { uiTick(); } catch (e){ console.error(e); } }
  requestAnimationFrame(frame);
}
function startLab(brain){
  UI.running = false; UI.lab = null; const ld = $('#loading'); ld.style.display = 'grid';
  if (brain && brain.anom && brain.seed){ UI.cfg.anom = Object.assign({}, DEFAULT_ANOM, brain.anom); UI.cfg.seed = brain.seed; if (brain.opts){ UI.cfg.probFilter = brain.opts.probFilter !== false; UI.cfg.kelly = brain.opts.kelly !== false; } }
  $('#ld-t').textContent = brain ? 'Načten mozek strategií (' + Object.values(brain.strats || {}).reduce((s, x) => s + (x.gen || 0), 0) + ' generací). Generuji trh…' : 'Generuji 11 let simulovaného trhu…';
  setTimeout(() => {
    const lab = new Lab(Object.assign({}, UI.cfg, { brain })); const it = lab.warmup();
    const chunk = () => { const t0 = performance.now(); let r = null;
      while (performance.now() - t0 < 45){ r = it.next(); if (r.done) break; const v = r.value, p = v.phase === 'hist' ? v.k/v.of*0.9 : 0.9 + v.k/v.of*0.1; $('#ld-b').style.width = Math.round(p*100) + '%'; $('#ld-t').textContent = v.phase === 'hist' ? 'Denní historie: ' + lab.W.cal.fmt(v.k - 1) + ' · strategie obchodují…' : 'Minutová data NQ: den ' + v.k + ' z ' + v.of + '…'; }
      if (r && r.done){ if (lab.restoredEvo) lab.eng.evoLog = lab.restoredEvo.map(l => Object.assign({ isCur: l.isCur !== null ? { score: l.isCur } : null, best: l.isNew !== null ? { res: { score: l.isNew } } : null, oCur: l.oCur !== null ? { score: l.oCur } : null, oNew: l.oNew !== null ? { score: l.oNew } : null }, { sid: l.sid, d: l.d, date: l.date, gen: l.gen, accepted: l.accepted, reason: (l.reason || '') + ' (z minulé relace)', changes: l.changes, win: l.win }));
        UI.lab = lab; ld.style.display = 'none'; UI.running = false; route(); updateTop(); }
      else requestAnimationFrame(chunk); };
    chunk();
  }, 30);
}
async function boot(){
  readColors(); COL.mono = document.body.classList.contains('kompas') ? "'IBM Plex Sans', system-ui, sans-serif" : "'IBM Plex Mono', monospace";
  try { const sp = localStorage.getItem('strategy-lab-speed'); if (sp !== null){ UI.speed = +sp; $('#speed').value = sp; } } catch (e){}
  window.addEventListener('hashchange', route);
  document.addEventListener('click', onClick); document.addEventListener('change', onChange); document.addEventListener('input', e => { if (['k-p','k-b','k-r'].includes(e.target.id)) kellyCalc(); });
  $('#play').addEventListener('click', () => { if (!UI.lab) return; UI.running = !UI.running; updateTop(); if (!UI.running) saveBrain(false); });
  $('#speed').addEventListener('change', e => { UI.speed = +e.target.value; try { localStorage.setItem('strategy-lab-speed', e.target.value); } catch (er){} });
  const mq = window.matchMedia('(prefers-color-scheme: dark)'); const recolor = () => { readColors(); if (UI.lab) VIEWS[UI.view].update(UI.arg, true); };
  if (mq.addEventListener) mq.addEventListener('change', recolor); new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', () => { clearTimeout(UI.rs); UI.rs = setTimeout(() => { if (UI.lab) VIEWS[UI.view].update(UI.arg, true); }, 200); });
  const drop = () => { const d = document.getElementById('drop'); return d; };
  document.addEventListener('dragover', e => { const d = drop(); if (d && d.contains(e.target)){ e.preventDefault(); d.classList.add('on'); } });
  document.addEventListener('dragleave', e => { const d = drop(); if (d) d.classList.remove('on'); });
  document.addEventListener('drop', e => { const d = drop(); if (d && d.contains(e.target)){ e.preventDefault(); d.classList.remove('on'); if (e.dataTransfer.files[0]) handleCsv(e.dataTransfer.files[0]); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveBrain(false); });
  requestAnimationFrame(frame);
  $('#ld-t').textContent = 'Zjišťuji zdroj dat…';
  let pref0 = null; try { pref0 = localStorage.getItem('strategy-lab-mode'); } catch (e){}
  try { const r = await fetch('lab/data/manifest.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok){ const man = await r.json(); if (man && man.m1Days){ UI.server = true; UI.staticMode = true; UI.manifest = man; if (pref0 !== 'sim') return startStatic(man); } } } catch (e){}
  if (UI.staticMode){ $('#ld-t').textContent = 'Hledám uložený mozek strategií…'; await initStore(); return startLab(await loadBrain()); }
  let st = null; try { const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 2500); const r = await fetch('/api/status', { cache: 'no-store', signal: ctl.signal }); clearTimeout(tm); if (r.ok) st = await r.json(); } catch (e){}
  UI.server = !!(st && st.mode && st.mode !== 'none'); UI.status = st; let pref = null; try { pref = localStorage.getItem('strategy-lab-mode'); } catch (e){}
  if (UI.server && pref !== 'sim') return startLive();
  $('#ld-t').textContent = 'Hledám uložený mozek strategií…';
  await initStore(); const brain = await loadBrain();
  startLab(brain);
}
function liveStatusHtml(){
  if (UI.staticMode){ const m = UI.manifest || {}, row = (l, v) => '<dt>' + l + '</dt><dd>' + v + '</dd>';
    return '<dl class="kv">' + row('Zdroj', 'Yahoo Finance (NQ=F), FRED, Forex Factory') + row('Aktualizace dat', m.updated ? new Date(m.updated).toLocaleString('cs-CZ') : '–') + row('Poslední minuta NQ', m.lastMinute ? new Date(m.lastMinute).toLocaleString('cs-CZ') : '–') + row('Dny minutových dat', (m.m1Days || []).length) + row('Denní data a výsledky', UI.histAt ? new Date(UI.histAt).toLocaleString('cs-CZ') : '–') + '</dl><p class="muted" style="font-size:12px;margin:8px 0 0">Data stahuje GitHub Actions každých 15 minut. Yahoo futures má zpoždění zhruba 10 minut a GitHub spouští úlohy často o pár minut později.</p>'; }
  const s = UI.status; if (!s || !s.databento) return '<p class="muted">Načítám stav serveru…</p>';
  const db = s.databento, av = s.alphavantage, row = (l, v) => '<dt>' + l + '</dt><dd>' + v + '</dd>';
  return '<dl class="kv">' + row('Režim', s.mode === 'mock' ? 'ukázkový (simulátor na serveru)' : 'živá data') + row('NQ (Databento)', db.key ? esc(db.symbol) + ', ' + db.m1 + ' minut' : (s.mode === 'mock' ? 'simulátor' : 'bez klíče')) + row('Poslední minuta', db.last ? new Date(db.last).toLocaleString('cs-CZ') : '–')
    + row('Alpha Vantage', av.key ? av.callsToday + ' / ' + av.budget + ' volání dnes' : (s.mode === 'mock' ? 'simulátor' : 'bez klíče')) + row('Úlohy čekající na stažení', av.key ? av.tasksDue + ' z ' + av.tasksTotal : '–') + row('Akcie s daty', av.key ? av.stocksReady : '–') + '</dl>'
    + (s.errors && s.errors.length ? '<p class="muted" style="font-size:12px;margin:8px 0 0">Poslední chyba: ' + esc(s.errors[0].where + ': ' + s.errors[0].msg) + '</p>' : '');
}
async function startLive(){
  const ld = $('#loading'); ld.style.display = 'grid'; $('#play').style.display = 'none'; $('#speed').style.display = 'none'; document.querySelector('label[for=speed]').style.display = 'none';
  $('#ld-t').textContent = 'Stahuji reálná data ze serveru…'; $('#ld-b').style.width = '4%';
  let b = null, brain = null;
  try {
    const r = await fetch('/api/bundle', { cache: 'no-store' });
    if (r.status === 503){ const j = await r.json(); UI.status = j.status;
      ld.querySelector('.box').insertAdjacentHTML('beforeend', '<div class="note-box">Server data ještě stahuje (NQ minut: ' + j.status.databento.m1 + ', hodin: ' + j.status.databento.h1 + '). Zkusím to znovu za 30 s.' + (j.status.errors.length ? '<br>Chyba: ' + esc(j.status.errors[0].msg) : '') + '</div><button class="btn" id="go-sim">Mezitím spustit simulaci</button>');
      $('#go-sim').onclick = () => { try { localStorage.setItem('strategy-lab-mode', 'sim'); } catch (e){} location.reload(); }; setTimeout(() => location.reload(), 30000); return; }
    b = await r.json();
  } catch (e){ $('#ld-t').textContent = 'Server neodpovídá: ' + e.message; return; }
  try { const r = await fetch('/api/brain', { cache: 'no-store' }); if (r.ok) brain = await r.json(); } catch (e){}
  UI.src = b.source && b.source.nq ? b.source.nq.split(' ')[0] : '';
  $('#ld-t').textContent = 'Strategie přehrávají historii (' + b.nqHist.length + ' dní NQ, ' + Math.round(b.nq1m.length/1380) + ' dní minutových dat)…';
  setTimeout(() => {
    const lab = new LiveLab(b, Object.assign({}, UI.cfg, { brain })); const it = lab.warmup();
    const chunk = () => { const t0 = performance.now(); let r = null;
      while (performance.now() - t0 < 45){ r = it.next(); if (r.done) break; const v = r.value, p = v.phase === 'hist' ? v.k/v.of*0.85 : 0.85 + Math.min(1, v.k/30)*0.15; $('#ld-b').style.width = Math.round(p*100) + '%'; $('#ld-t').textContent = v.phase === 'hist' ? 'Denní historie: ' + lab.W.cal.fmt(v.k - 1) + ' · strategie obchodují…' : 'Minutová data NQ: den ' + v.k + '…'; }
      if (r && r.done){ if (lab.restoredEvo) lab.eng.evoLog = lab.restoredEvo.map(l => Object.assign({ isCur: l.isCur !== null ? { score: l.isCur } : null, best: l.isNew !== null ? { res: { score: l.isNew } } : null, oCur: l.oCur !== null ? { score: l.oCur } : null, oNew: l.oNew !== null ? { score: l.oNew } : null }, { sid: l.sid, d: l.d, date: l.date, gen: l.gen, accepted: l.accepted, reason: (l.reason || '') + ' (z minulé relace)', changes: l.changes, win: l.win }));
        UI.lab = lab; UI.running = true; ld.style.display = 'none'; for (const id of lab.eng.order){ const R = lab.eng.S[id]; if (Object.keys(R.def.params).length) lab.eng.jobs.push({ R, it: lab.eng.evoJob(R, lab.d - 1), id }); } route(); livePoll(true); }
      else requestAnimationFrame(chunk); };
    chunk();
  }, 30);
}
const LS_LIVE = 'strategy-lab-brain-live';
async function getJ(u){ const r = await fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
async function startStatic(man){
  const ld = $('#loading'); ld.style.display = 'grid'; $('#play').style.display = 'none'; $('#speed').style.display = 'none'; const lb = document.querySelector('label[for=speed]'); if (lb) lb.style.display = 'none';
  $('#ld-t').textContent = 'Stahuji data trhu (' + man.m1Days.length + ' dní minutových dat NQ)…'; $('#ld-b').style.width = '5%';
  let b;
  try {
    const hist = await getJ('lab/data/hist.json'); UI.histAt = hist.dailyAt;
    const days = await Promise.all(man.m1Days.map(d => getJ('lab/data/m1/' + d + '.json').catch(() => [])));
    const nq1m = [].concat(...days).sort((a, b) => a[0] - b[0]);
    const first = man.m1Days[0] || '9999';
    b = { v: 1, source: { nq: 'Yahoo Finance (NQ=F)', av: null }, nqHist: (hist.nqDaily || []).filter(r => r[0] < first), nq1m, daily: hist.daily || {}, stocks: hist.stocks || [], pairs: hist.pairs || [],
      earnings: hist.earnings || {}, overview: hist.overview || {}, sentiment: hist.sentiment || {}, macro: hist.macro || {}, events: hist.events || [], lastDaily: hist.lastDaily, lagMin: man.lastMinute ? Math.round((Date.now() - man.lastMinute)/60000) : null };
  } catch (e){ $('#ld-t').textContent = 'Data se nepodařilo načíst (' + e.message + '). Spouštím simulaci…'; UI.staticMode = true; setTimeout(async () => { await initStore(); startLab(await loadBrain()); }, 1500); return; }
  let brain = null; try { const s = localStorage.getItem(LS_LIVE); if (s) brain = JSON.parse(s); } catch (e){}
  UI.src = 'Yahoo';
  $('#ld-t').textContent = 'Strategie přehrávají historii (' + b.nqHist.length + ' dní NQ, ' + man.m1Days.length + ' dní minut)…';
  setTimeout(() => {
    const lab = new LiveLab(b, Object.assign({}, UI.cfg, { brain })); const it = lab.warmup();
    const chunk = () => { const t0 = performance.now(); let r = null;
      while (performance.now() - t0 < 45){ r = it.next(); if (r.done) break; const v = r.value, p = v.phase === 'hist' ? v.k/v.of*0.85 : 0.85 + Math.min(1, v.k/30)*0.15; $('#ld-b').style.width = Math.round(p*100) + '%'; $('#ld-t').textContent = v.phase === 'hist' ? 'Denní historie: ' + lab.W.cal.fmt(v.k - 1) + ' · strategie obchodují…' : 'Minutová data NQ: den ' + v.k + '…'; }
      if (r && r.done){ if (lab.restoredEvo) lab.eng.evoLog = lab.restoredEvo.map(l => Object.assign({ isCur: l.isCur !== null ? { score: l.isCur } : null, best: l.isNew !== null ? { res: { score: l.isNew } } : null, oCur: l.oCur !== null ? { score: l.oCur } : null, oNew: l.oNew !== null ? { score: l.oNew } : null }, { sid: l.sid, d: l.d, date: l.date, gen: l.gen, accepted: l.accepted, reason: (l.reason || '') + ' (z minulé relace)', changes: l.changes, win: l.win }));
        lab.maybeClose(Date.now());
        UI.lab = lab; UI.running = true; ld.style.display = 'none'; for (const id of lab.eng.order){ const R = lab.eng.S[id]; if (Object.keys(R.def.params).length) lab.eng.jobs.push({ R, it: lab.eng.evoJob(R, lab.d - 1), id }); } route(); setTimeout(staticPoll, 60000); }
      else requestAnimationFrame(chunk); };
    chunk();
  }, 30);
}
async function staticPoll(){
  const lab = UI.lab; if (!lab || !lab.live) return;
  try {
    const man = await getJ('lab/data/manifest.json'); UI.manifest = man;
    if (man.histAt && man.histAt !== UI.histAt){ const h = await getJ('lab/data/hist.json'); UI.histAt = h.dailyAt; lab.mergeDaily({ daily: h.daily, macro: h.macro, sentiment: h.sentiment, earnings: h.earnings, events: h.events, lastDaily: h.lastDaily }); }
    if (man.lastMinute && man.lastMinute > lab.lastTs){ const curDay = sessionOf(lab.lastTs).date; for (const d of man.m1Days.filter(x => x >= curDay)){ const rows = await getJ('lab/data/m1/' + d + '.json'); lab.feed(rows); } }
    lab.maybeClose(Date.now());
  } catch (e){ UI.saveMsg = 'Nová data se nepodařilo načíst, zkusím to znovu.'; }
  setTimeout(staticPoll, 120000);
}
async function livePoll(first){
  const lab = UI.lab; if (!lab || !lab.live) return;
  try {
    const r = await fetch('/api/nq?since=' + lab.lastTs, { cache: 'no-store' }); if (r.ok){ const j = await r.json(); if (j.bars && j.bars.length) lab.feed(j.bars); }
    if (first || Date.now() - (UI.lastDailyPoll || 0) > (UI.status && UI.status.mode === 'mock' ? 20000 : 240000)){ UI.lastDailyPoll = Date.now(); const since = lab.W.cal.get(Math.max(0, lab.d - 5)).iso;
      const r2 = await fetch('/api/daily?since=' + since, { cache: 'no-store' }); if (r2.ok) lab.mergeDaily(await r2.json());
      const r3 = await fetch('/api/status', { cache: 'no-store' }); if (r3.ok) UI.status = await r3.json(); }
    lab.maybeClose(Date.now());
  } catch (e){ UI.saveMsg = 'Spojení se serverem přerušeno, zkouším znovu.'; }
  setTimeout(livePoll, UI.status && UI.status.mode === 'mock' ? 3000 : 20000);
}


