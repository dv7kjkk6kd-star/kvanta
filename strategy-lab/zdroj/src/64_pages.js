/* ===================== v3: záložky místo dlouhého posouvání, jednodušší menu, reporty a analýzy ===================== */
const hd = el => { const h = el.querySelector('h1,h2,h3,summary'); return (el.matches('h1,h2,h3') ? el.textContent : h ? h.textContent : '') || ''; };
/* matcher: '#id' nebo '.class' = element nebo jeho potomek; RegExp = nadpis; funkce = vlastní test */
const M = (...xs) => el => xs.some(x => typeof x === 'function' ? x(el) : x instanceof RegExp ? x.test(hd(el)) : (el.matches(x) || !!el.querySelector(x)));
const TABS = {
  prehled: { hide: ['.page-h'], tabs: [
    ['dnes', '☀️', 'Dnes', M('#hero', '#c-mkt')],
    ['zebricek', '🏆', 'Žebříček', M('#lb')],
    ['grafy', '📈', 'Grafy kapitálu', M(/Kapitál/)] ] },
  strategie: { when: () => !UI.arg && PREF.libView === 'cards', tabs: Object.keys(CATS).map(k => [k, CAT_ICON[k], CATS[k].name, M('#sc-' + k)]).concat([['vse', '📚', 'Vše', () => false, true]]) },
  strat: { hide: ['.toc'], tabs: [
    ['prehled', '📊', 'Přehled', M('#st-tiles', /Křivka kapitálu/)],
    ['jak', '🧭', 'Jak na to', M('#t-zaklady', '#t-howto')],
    ['obchody', '📒', 'Obchody', M(/Deník obchodů/)],
    ['analyza', '🔍', 'Co funguje a co ne', M('#st-ana')],
    ['pokrocile', '🔬', 'Pro pokročilé', M('#adv')] ] },
  trh: { tabs: [
    ['nq', '🕯️', 'NQ dnes', M('#cv-c', '#m-lv')],
    ['denni', '📅', 'Denní trhy a makro', M('#cv-d', '#cv-m1')],
    ['akcie', '🏢', 'Akcie a fundamenty', M('#m-st')] ] },
  zaklady: { tabs: [
    ['lab', '⚙️', 'Jak lab rozhoduje', M(/Jak lab rozhoduje/)],
    ['psych', '🧠', 'Psychologie', M(/pravděpodobnostech/)],
    ['riziko', '⚖️', 'Riziko a čísla', M(/R-násobky/, /Walk-forward/)],
    ['legendy', '👑', 'Legendy', M(/Legendy/, /Vlk/)],
    ['sim', '🧪', 'Simulátor a zdroje', M(/Simulovaný trh/, /Zdroje/)] ] },
  evoluce: { tabs: [
    ['gen', '🧬', 'Strategie a generace', M(/Jak se měří/, '#ev-tbl')],
    ['log', '📜', 'Log rozhodnutí', M('#ev-log')] ] },
  investice: { tabs: [
    ['jak', '🌱', 'Jak začít', el => el.matches('.grid.g2') && !el.classList.contains('sec')],
    ['srov', '📊', 'Srovnání přístupů', M('#inv-tbl', /Růst 100/)] ] },
  nastroje: { tabs: [
    ['poz', '📏', 'Pozice a R:R', M('#c-pos')],
    ['mc', '🎲', 'Simulátor 100 obchodů', M('#cv-mc')],
    ['cas', '🕐', 'Důležité časy', M(/Důležité časy/)] ] },
  reporty: { tabs: [
    ['shrnuti', '🧾', 'Shrnutí', M('#r-sum')],
    ['kontext', '🌦️', 'Co čemu prospívá', M('#r-ctx')],
    ['chyby', '🩺', 'Chyby a slabiny', M('#r-err')],
    ['kdy', '⏰', 'Kdy se daří', M('#r-time')],
    ['mix', '🧩', 'Kombinace strategií', M('#r-mix')],
    ['uceni', '🧬', 'Učení', M('#r-learn')] ] } };
UI.tabSel = (() => { try { return JSON.parse(localStorage.getItem('sl-tabs') || '{}'); } catch (e){ return {}; } })();
function curTab(cfg){ const v = UI.view, k = UI.tabSel[v]; return cfg.tabs.find(t => t[0] === k) ? k : cfg.tabs[0][0]; }
function applyTabs(){
  const cfg = TABS[UI.view], view = document.getElementById('view'); if (!cfg || !view || (cfg.when && !cfg.when())) return;
  const kids = [...view.children].filter(el => !el.classList.contains('tabbar'));
  (cfg.hide || []).forEach(sel => kids.forEach(el => { if (el.matches(sel)) el.classList.add('tabgone'); }));
  const own = kids.map(el => { if (el.classList.contains('simnote') || el.classList.contains('page-h') || el.classList.contains('kostka') || el.classList.contains('libf') || el.classList.contains('foot') || el.classList.contains('legend-r')) return null; const t = cfg.tabs.find(t => t[3](el)); return t ? t[0] : undefined; });
  for (let i = own.length - 1; i >= 0; i--) if (own[i] === undefined){ let j = i + 1; while (j < own.length && (own[j] === undefined || own[j] === null)) j++; own[i] = j < own.length ? own[j] : (i ? own[i - 1] || cfg.tabs[0][0] : cfg.tabs[0][0]); }
  const sel = curTab(cfg), all = cfg.tabs.find(t => t[0] === sel)[4];
  kids.forEach((el, i) => el.classList.toggle('tabhide', own[i] !== null && !all && own[i] !== sel));
  const first = kids.find((el, i) => own[i] !== null && !el.classList.contains('tabgone'));
  let bar = view.querySelector('.tabbar'); if (!bar){ bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('role', 'tablist'); view.insertBefore(bar, first || null); }
  bar.innerHTML = cfg.tabs.map((t, i) => '<button role="tab" aria-selected="' + (t[0] === sel) + '" class="' + (t[0] === sel ? 'on' : '') + '" data-act="tab" data-k="' + t[0] + '" title="Klávesa ' + (i + 1) + '"><span aria-hidden="true">' + t[1] + '</span>' + t[2] + '</button>').join('');
}
function setTab(k){
  UI.tabSel[UI.view] = k; try { localStorage.setItem('sl-tabs', JSON.stringify(UI.tabSel)); } catch (e){}
  applyTabs(); const V = VIEWS[UI.view]; if (V.update) V.update(UI.arg, true); decorate(); hideTip();
  const bar = document.querySelector('#view .tabbar'); if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
{ const AR = afterRender; afterRender = function(){ applyTabs(); AR(); }; }
function pager(p, pages, n){
  const b = (k, l, dis) => '<button class="btn small" data-act="jpage" data-k="' + k + '"' + (dis ? ' disabled' : '') + '>' + l + '</button>';
  return '<div class="pager">' + b(0, '⏮', p === 0) + b(p - 1, '← Novější', p === 0) + '<span>Strana <b>' + (p + 1) + '</b> z ' + pages + ' · ' + n + ' obchodů</span>' + b(p + 1, 'Starší →', p >= pages - 1) + b(pages - 1, '⏭', p >= pages - 1) + '</div>';
}

/* ---------- Jednodušší menu ---------- */
renderNav = function(){
  const v = UI.view, L = (h, ic, t, on, c) => '<a href="#' + h + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '><span><i class="ic" aria-hidden="true">' + ic + '</i>' + t + '</span>' + (c !== undefined ? '<span class="cnt">' + c + '</span>' : '') + '</a>';
  let h = L('prehled', '🏠', 'Přehled', v === 'prehled') + L('strategie', '📚', 'Strategie', v === 'strategie' || v === 'strat', NSTRAT) + L('reporty', '📊', 'Reporty a analýzy', v === 'reporty', 'nové') + L('obchody', '📒', 'Deník obchodů', v === 'obchody') + L('trh', '🕯️', 'Trh a data', v === 'trh') + L('evoluce', '🧬', 'Evoluce', v === 'evoluce');
  h += '<div class="grp">Naučit se</div>' + L('zaklady', '🧠', 'Základy a psychologie', v === 'zaklady') + L('investice', '🌳', 'Dlouhodobé investování', v === 'investice') + L('slovnik', '📖', 'Slovníček pojmů', v === 'slovnik');
  h += '<div class="grp">Nástroje</div>' + L('kviz', '🧭', 'Najdi svou strategii', v === 'kviz') + L('nastroje', '🧮', 'Kalkulačky', v === 'nastroje') + L('data', '📂', 'Vlastní data (CSV)', v === 'data') + L('nastaveni', '⚙️', 'Nastavení', v === 'nastaveni');
  h += '<div class="navx"><button class="btn small" data-act="tour">👀 Prohlídka</button><button class="btn small" data-act="keys">⌨️ Zkratky</button></div>';
  h += '<div class="note">Vzdělávací papírové obchodování. Nejde o investiční doporučení.</div>';
  $('#nav').innerHTML = h;
};

/* ---------- Analytické pomůcky ---------- */
const CTX_ORDER = { trend: ['býčí', 'smíšený', 'medvědí'], senti: ['strach', 'neutrál', 'chamtivost'], macro: ['expanze', 'zpomalení'] };
const CTX_NAME = { trend: 'Denní trend NQ', senti: 'Nálada trhu (Fear & Greed)', macro: 'Ekonomika (makro)' };
const WDN = ['', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek'];
function realTrades(ids){ const S = UI.lab.eng.S, out = []; for (const id of ids || Object.keys(S)){ if (!S[id] || S[id].def.bench) continue; for (const t of S[id].acc.trades) if (!t.shadow && t.R !== null && isFinite(t.R)) out.push(t); } return out; }
function grp(T, f){ const g = {}; for (const t of T){ const k = f(t); if (k === undefined || k === null) continue; (g[k] = g[k] || []).push(t.R); } return g; }
function bucketRows(g, order, min){
  min = min || 5; const ks = (order || Object.keys(g)).filter(k => g[k] && g[k].length);
  if (!ks.length) return '<p class="muted">Zatím málo obchodů.</p>';
  const mx = Math.max(0.5, ...ks.map(k => Math.abs(mean(g[k]))));
  return '<div class="bk">' + ks.map(k => { const a = g[k], m = mean(a), n = a.length, w = a.filter(x => x > 0).length/n, few = n < min, wd = Math.min(50, Math.abs(m)/mx*50);
    return '<div class="bkr' + (few ? ' few' : '') + '"><span class="bl">' + esc(k) + '</span><span class="bbar"><i class="' + (m >= 0 ? 'p' : 'n') + '" style="width:' + wd + '%;' + (m >= 0 ? 'left:50%' : 'right:50%') + '"></i></span><span class="bv ' + (few ? '' : m >= 0 ? 'good' : 'bad') + '">' + fR(m) + '</span><span class="bn" title="' + n + ' obchodů, ' + pct(w, 0) + ' výher">' + n + '× · ' + pct(w, 0) + (few ? ' · málo dat' : '') + '</span></div>'; }).join('') + '</div>';
}
function verdictOf(g, min){ const ks = Object.keys(g).filter(k => g[k].length >= (min || 8)); if (ks.length < 2) return ''; ks.sort((a, b) => mean(g[b]) - mean(g[a])); const b = ks[0], w = ks[ks.length - 1]; if (mean(g[b]) - mean(g[w]) < 0.15) return '<p class="verd">➖ Rozdíl je malý, na tomhle tolik nezáleží.</p>'; return '<p class="verd">👉 Nejlépe: <b>' + esc(b) + '</b> (' + fR(mean(g[b])) + '), nejhůř: <b>' + esc(w) + '</b> (' + fR(mean(g[w])) + ').</p>'; }
function ctxBlocks(T, cols){
  const b = [];
  for (const dim of ['trend', 'senti', 'macro']){ const g = grp(T, t => t.ctx && t.ctx[dim] !== 'n/a' ? t.ctx[dim] : null); b.push('<div class="card"><h3>' + CTX_NAME[dim] + '</h3>' + bucketRows(g, CTX_ORDER[dim]) + verdictOf(g) + '</div>'); }
  const gs = grp(T, t => t.side > 0 ? 'Long (nákup)' : 'Short (prodej)'); b.push('<div class="card"><h3>Směr obchodu</h3>' + bucketRows(gs) + verdictOf(gs) + '</div>');
  const gt = grp(T, t => t.ctx ? ((t.side > 0 && t.ctx.trend === 'býčí') || (t.side < 0 && t.ctx.trend === 'medvědí') ? 'S trendem' : (t.side > 0 && t.ctx.trend === 'medvědí') || (t.side < 0 && t.ctx.trend === 'býčí') ? 'Proti trendu' : 'Trend nejasný') : null);
  b.push('<div class="card"><h3>S trendem, nebo proti němu?</h3>' + bucketRows(gt, ['S trendem', 'Trend nejasný', 'Proti trendu']) + verdictOf(gt) + '</div>');
  const gx = grp(T, t => XR_NAMES[t.xr] || t.xr); b.push('<div class="card"><h3>Jak obchody končí</h3>' + bucketRows(gx) + '<p class="muted small">Ukazuje, který způsob výstupu vydělává. Když „časový stop“ nebo „konec seance“ prodělává, pomohl by pevnější cíl.</p></div>');
  return '<div class="grid g' + (cols || 3) + '">' + b.join('') + '</div>';
}
function errStats(T){
  const L = T.filter(t => t.R <= 0), W = T.filter(t => t.R > 0), n = T.length || 1;
  const gave = L.filter(t => t.mfeR >= 1).length, big = T.filter(t => t.R < -1.15).length, against = L.filter(t => t.review && t.review.tags.includes('proti dennímu trendu')).length, tight = W.filter(t => t.maeR >= 0.8).length;
  let ms = 0, cs = 0; for (const t of T.slice().sort((a, b) => a.id - b.id)){ if (t.R <= 0){ cs++; ms = Math.max(ms, cs); } else cs = 0; }
  return { n: T.length, gave, gaveP: L.length ? gave/L.length : 0, big, bigP: big/n, against, againstP: L.length ? against/L.length : 0, tight, tightP: W.length ? tight/W.length : 0, ms, avgL: L.length ? mean(L.map(t => t.R)) : 0, avgW: W.length ? mean(W.map(t => t.R)) : 0, win: W.length/n };
}
function errAdvice(e){
  const a = [];
  if (e.gaveP > 0.3) a.push(['🔁', 'Vrací zisky', Math.round(e.gaveP*100) + ' % ztrát bylo nejdřív aspoň +1R v plusu.', 'Po +1R posunout stop na nákupní cenu (break-even) nebo vybrat část zisku.']);
  if (e.bigP > 0.08) a.push(['🕳️', 'Ztráty větší než plán', Math.round(e.bigP*100) + ' % obchodů skončilo hůř než −1R (mezera přes stop).', 'Nedržet přes zprávy a víkendy, nebo zmenšit pozici před událostmi.']);
  if (e.againstP > 0.45 && e.n >= 20) a.push(['↩️', 'Ztráty proti trendu', Math.round(e.againstP*100) + ' % ztrát šlo proti dennímu trendu.', 'Přidat filtr: obchodovat jen ve směru SMA50/200.']);
  if (e.tightP > 0.35) a.push(['📏', 'Těsný stop', Math.round(e.tightP*100) + ' % vítězů šlo skoro až ke stopu.', 'Stop o kus dál (např. +0,25 ATR) s menší pozicí.']);
  if (e.avgW > 0 && e.win > 0 && e.win*e.avgW + (1 - e.win)*e.avgL < 0) a.push(['⚖️', 'Výhry nepokryjí ztráty', 'Průměrná výhra ' + fR(e.avgW) + ', ztráta ' + fR(e.avgL) + ' při ' + pct(e.win, 0) + ' výher.', 'Buď vyšší cíl, nebo přísnější výběr vstupů.']);
  return a;
}

/* ---------- Reporty a analýzy ---------- */
VIEWS.reporty = {
  render(){
    return '<div class="page-h"><div><h1>Reporty a analýzy</h1><p>Lab sám prochází všechny obchody a hledá, co funguje, co ne a proč. Vyber si záložku. Čísla se počítají jen ze skutečných obchodů (bez stínových); šedé řádky mají zatím málo dat.</p></div><div><button class="btn" data-act="rep-refresh">↻ Přepočítat</button></div></div>'
      + '<div class="legend-r"><b>Jak číst výsledky:</b> číslo v R = průměrný zisk na obchod v násobcích rizika. <span class="good">+0,30R</span> znamená, že při riziku 1 000 Kč na obchod vydělá strategie v průměru 300 Kč. Pruh vpravo zelený = vydělává, vlevo červený = prodělává. Za × je počet obchodů a procento výher.</div><div id="r-sum"></div><div id="r-ctx"></div><div id="r-err"></div><div id="r-time"></div><div id="r-mix"></div><div id="r-learn"></div>';
  },
  update(a, full){
    if (!full && UI.tick % 40) return; const k = curTab(TABS.reporty);
    ({ shrnuti: repSum, kontext: repCtx, chyby: repErr, kdy: repTime, mix: repMix, uceni: repLearn })[k]();
  }
};
function tile(l, v, s){ return '<div class="ltile"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>'; }
function finding(kind, ic, title, txt, href){ return '<' + (href ? 'a href="' + href + '"' : 'div') + ' class="fd ' + kind + '"><span class="fi">' + ic + '</span><div><b>' + title + '</b><p>' + txt + '</p></div></' + (href ? 'a' : 'div') + '>'; }
function repSum(){
  const S = UI.lab.eng.S, ids = Object.keys(S).filter(id => !S[id].def.bench), st = UI.stats, T = realTrades();
  const ok = ids.filter(id => S[id].def.kind === 'port' || st[id].n >= 30), few = ids.filter(id => !ok.includes(id));
  const bh = st.bh || {}, beat = ok.filter(id => st[id].sharpe > (bh.sharpe || 0));
  const good = ok.filter(id => st[id].sharpe >= 0.8).sort((a, b) => st[b].sharpe - st[a].sharpe), bad = ok.filter(id => st[id].sharpe < 0.1).sort((a, b) => st[a].sharpe - st[b].sharpe);
  const plus = [], minus = [], warn = [];
  good.slice(0, 4).forEach(id => plus.push(finding('good', '🏆', esc(DEFS[id].name), 'Sharpe ' + nf(st[id].sharpe, 2) + ', výnos ' + spct(st[id].ret, 0) + ', největší propad ' + pct(st[id].mdd, 0) + '. Výhoda drží na ' + (S[id].def.kind === 'port' ? 'celém období' : st[id].n + ' obchodech') + '.', '#s-' + hid(id))));
  bad.slice(0, 4).forEach(id => minus.push(finding('bad', '📉', esc(DEFS[id].name), 'Sharpe ' + nf(st[id].sharpe, 2) + ', výnos ' + spct(st[id].ret, 0) + '. V tomhle trhu nemá výhodu. Podívej se do záložky „Co funguje a co ne“ na její stránce.', '#s-' + hid(id))));
  for (const dim of ['trend', 'senti']){ const g = grp(T, t => t.ctx && t.ctx.trend ? t.ctx[dim] : null), ks = Object.keys(g).filter(k => g[k].length >= 30); if (ks.length < 2) continue; ks.sort((a, b) => mean(g[b]) - mean(g[a]));
    const b = ks[0], w = ks[ks.length - 1]; if (mean(g[b]) > 0.05) plus.push(finding('good', dim === 'trend' ? '📈' : '🌡️', 'Strategiím se daří, když je ' + (dim === 'trend' ? 'trend ' : 'nálada ') + b, 'Průměr ' + fR(mean(g[b])) + ' na obchod (n=' + g[b].length + ').'));
    if (mean(g[w]) < 0) minus.push(finding('bad', dim === 'trend' ? '📉' : '🌡️', 'Prodělávají, když je ' + (dim === 'trend' ? 'trend ' : 'nálada ') + w, 'Průměr ' + fR(mean(g[w])) + ' na obchod (n=' + g[w].length + '). Tady by pomohl filtr nebo menší pozice.')); }
  const e = errStats(T); errAdvice(e).slice(0, 2).forEach(x => minus.push(finding('bad', x[0], x[1] + ' (celý lab)', x[2] + ' 💡 ' + x[3])));
  const sh = []; for (const id of ids) for (const t of S[id].acc.trades) if (t.shadow && t.R !== null) sh.push(t.R);
  if (sh.length >= 20){ const rr = mean(T.map(t => t.R)), sr = mean(sh); (sr < rr ? plus : minus).push(finding(sr < rr ? 'good' : 'bad', '🛡️', 'Pravděpodobnostní filtr ' + (sr < rr ? 'pomáhá' : 'zatím nepomáhá'), 'Zablokované (stínové) obchody měly průměr ' + fR(sr) + ', provedené ' + fR(rr) + ' (n=' + sh.length + ').')); }
  if (few.length) warn.push(finding('warn', '🔎', few.length + ' strategií má méně než 30 obchodů', 'U nich jsou čísla zatím spíš náhoda: ' + few.slice(0, 8).map(id => esc(DEFS[id].name.split(' (')[0])).join(', ') + (few.length > 8 ? '…' : '') + '.'));
  ok.filter(id => st[id].mdd > 0.35).slice(0, 3).forEach(id => warn.push(finding('warn', '🎢', esc(DEFS[id].name) + ': propad ' + pct(st[id].mdd, 0), 'I když vydělává, takový propad většina lidí v reálu nevydrží a strategii opustí v nejhorší chvíli.', '#s-' + hid(id))));
  if (bh.sharpe !== undefined) warn.push(finding('info', '📏', beat.length + ' z ' + ok.length + ' strategií poráží Buy & Hold', 'Měřeno poměrem výnos/riziko (Sharpe ' + nf(bh.sharpe, 2) + ' u prostého držení NQ). Porazit ho je těžké, většina fondů to nedokáže.'));
  const catR = {}; ok.forEach(id => (catR[S[id].def.cat] = catR[S[id].def.cat] || []).push(st[id].sharpe)); const cats = Object.keys(catR).sort((a, b) => mean(catR[b]) - mean(catR[a]));
  setH('r-sum', '<div class="ltiles">' + tile('Obchodů celkem', T.length) + tile('Ø výsledek obchodu', signed(T.length ? mean(T.map(t => t.R)) : 0, fR)) + tile('Úspěšnost', pct(e.win, 0)) + tile('Ziskových strategií', ok.filter(id => st[id].ret > 0).length + ' z ' + ok.length) + tile('Nejlepší kategorie', cats[0] ? CAT_ICON[cats[0]] + ' ' + CATS[cats[0]].name : '–') + '</div>'
    + '<div class="grid g3 sec"><div class="card"><h3>✅ Co funguje</h3>' + (plus.join('') || '<p class="muted">Zatím nic průkazného.</p>') + '</div><div class="card"><h3>❌ Co nefunguje</h3>' + (minus.join('') || '<p class="muted">Nic zásadního.</p>') + '</div><div class="card"><h3>⚠️ Na co si dát pozor</h3>' + (warn.join('') || '<p class="muted">Nic.</p>') + '</div></div>'
    + '<div class="card sec"><h3>Kategorie podle poměru výnos/riziko <small>průměrný Sharpe strategií s dostatkem dat</small></h3>' + bucketRows(Object.fromEntries(cats.map(c => [CAT_ICON[c] + ' ' + CATS[c].name, catR[c]])), null, 1).replace(/R<\/span>/g, '</span>').replace(/(\d+)× · [^<]*/g, '$1 strategií') + '</div>');
}
function repCtx(){
  const S = UI.lab.eng.S, T = realTrades(), ids = Object.keys(S).filter(id => S[id].def.kind === 'trade' && !S[id].def.bench);
  const cols = [['trend', 'býčí', '📈 Býčí'], ['trend', 'medvědí', '📉 Medvědí'], ['trend', 'smíšený', '〰️ Smíšený'], ['senti', 'strach', '😱 Strach'], ['senti', 'chamtivost', '🤑 Euforie'], ['macro', 'expanze', '🏭 Expanze'], ['macro', 'zpomalení', '🐢 Zpomalení']];
  const rows = ids.map(id => { const tr = realTrades([id]); return { id, n: tr.length, c: cols.map(([d, v]) => tr.filter(t => t.ctx && t.ctx[d] === v).map(t => t.R)) }; }).filter(r => r.n >= 10).sort((a, b) => UI.stats[b.id].sharpe - UI.stats[a.id].sharpe);
  const cell = a => { if (a.length < 5) return '<td class="hm none">' + (a.length ? '·' : '') + '</td>'; const m = mean(a), al = Math.min(0.85, Math.abs(m)/1.2 + 0.12); return '<td class="hm" style="background:color-mix(in srgb,var(--' + (m >= 0 ? 'good' : 'bad') + ') ' + Math.round(al*100) + '%,transparent)" title="' + a.length + ' obchodů">' + fR(m) + '</td>'; };
  setH('r-ctx', '<div class="card"><h3>Mapa: která strategie se hodí do jakého trhu <small>průměrný výsledek na obchod v R</small></h3><p class="muted small">Zelená = v takovém trhu strategie vydělává, červená = prodělává. Tečka = méně než 5 obchodů. Najetím myší uvidíš počet obchodů. Takhle poznáš, kterou strategii kdy zapnout a kdy vypnout.</p>'
    + (rows.length ? '<div class="tbl-wrap"><table class="heat"><thead><tr><th>Strategie</th>' + cols.map(c => '<th class="n">' + c[2] + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr><td>' + sLink(DEFS[r.id]) + '</td>' + r.c.map(cell).join('') + '</tr>').join('') + '</tbody></table></div>' : '<p class="muted">Zatím žádná strategie nemá 10 obchodů.</p>') + '</div>'
    + '<h2 class="sech">Celý lab dohromady</h2>' + ctxBlocks(T));
}
function repErr(){
  const S = UI.lab.eng.S, T = realTrades(), e = errStats(T), ids = Object.keys(S).filter(id => S[id].def.kind === 'trade' && !S[id].def.bench);
  const rows = ids.map(id => ({ id, e: errStats(realTrades([id])) })).filter(r => r.e.n >= 10);
  const ad = errAdvice(e);
  const pc = (v, lim) => '<td class="n ' + (v > lim ? 'bad' : '') + '">' + pct(v, 0) + '</td>';
  setH('r-err', '<div class="grid g2"><div class="card"><h3>🩺 Diagnóza celého labu</h3>' + (ad.length ? ad.map(x => finding('bad', x[0], x[1], x[2] + '<br>💡 <b>Řešení:</b> ' + x[3])).join('') : finding('good', '✅', 'Žádná systematická chyba', 'Ztráty jsou v plánovaném riziku. To je podle Marka Douglase náklad podnikání, ne chyba.')) + '</div>'
    + '<div class="card"><h3>Známky obchodů</h3>' + bucketRows(grp(T, t => ({ A: 'A – velká výhra (≥ 2R)', B: 'B – výhra', C: 'C – ztráta v plánu', D: 'D – ztráta nad plán' })[t.review.grade]), ['A – velká výhra (≥ 2R)', 'B – výhra', 'C – ztráta v plánu', 'D – ztráta nad plán'], 1) + '<p class="muted small">C není chyba: je to správně provedený obchod, který nevyšel. Chyba je D, ztráta větší než plánované riziko.</p>'
    + '<div class="ltiles" style="margin-top:12px">' + tile('Nejdelší série ztrát', e.ms + '×') + tile('Ø výhra', fR(e.avgW)) + tile('Ø ztráta', fR(e.avgL)) + '</div></div></div>'
    + '<div class="card sec"><h3>Slabiny jednotlivých strategií <small>červeně = nad běžnou mez</small></h3><div class="tbl-wrap"><table><thead><tr><th>Strategie</th><th class="n">Obchody</th><th class="n gl" data-g="win">Úspěšnost</th><th class="n" title="Ztráty, které byly nejdřív aspoň +1R v zisku">Vrácený zisk</th><th class="n" title="Ztráty horší než −1R">Ztráta nad plán</th><th class="n" title="Ztráty proti dennímu trendu">Proti trendu</th><th class="n">Série ztrát</th><th>Hlavní rada</th></tr></thead><tbody>'
    + rows.sort((a, b) => errAdvice(b.e).length - errAdvice(a.e).length).map(r => { const x = errAdvice(r.e)[0]; return '<tr><td>' + sLink(DEFS[r.id]) + '</td><td class="n">' + r.e.n + '</td><td class="n">' + pct(r.e.win, 0) + '</td>' + pc(r.e.gaveP, 0.3) + pc(r.e.bigP, 0.08) + pc(r.e.againstP, 0.45) + '<td class="n">' + r.e.ms + '</td><td class="small">' + (x ? x[0] + ' ' + x[3] : '<span class="good">✓ bez výrazné slabiny</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>');
}
function repTime(){
  const W = UI.lab.W, T = realTrades(), I = T.filter(t => DEFS[t.sid].intra);
  const gw = grp(T, t => { const g = W.cal.get(t.eD); return g ? WDN[g.wd] : null; }), gh = grp(I, t => t.eK !== undefined && t.eK !== null ? String(Math.floor(t.eK/60) + 6).padStart(2, '0') + ':00' : null);
  const hk = Object.keys(gh).sort(), gm = grp(T, t => { const g = W.cal.get(t.eD); return g ? ['', 'Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'][g.m] : null; });
  const gd = grp(T, t => { const d = (t.xD - t.eD); return d <= 0 ? 'Během dne' : d <= 3 ? '1–3 dny' : d <= 10 ? '4–10 dní' : d <= 40 ? '2–8 týdnů' : 'Déle'; });
  setH('r-time', '<div class="grid g2"><div class="card"><h3>⏰ Hodina vstupu (intraday, čas v Praze)</h3>' + bucketRows(gh, hk) + verdictOf(gh, 6) + '</div><div class="card"><h3>📅 Den v týdnu</h3>' + bucketRows(gw, WDN.slice(1)) + verdictOf(gw) + '</div>'
    + '<div class="card"><h3>⌛ Jak dlouho byl obchod otevřený</h3>' + bucketRows(gd, ['Během dne', '1–3 dny', '4–10 dní', '2–8 týdnů', 'Déle']) + verdictOf(gd) + '</div><div class="card"><h3>🗓️ Měsíc v roce</h3>' + bucketRows(gm, ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec']) + '</div></div>'
    + '<p class="muted small">Časy jsou převedené z newyorského času (+6 h). Sezónnost na malém vzorku bývá náhoda, ber ji jako tip k ověření, ne jako pravidlo.</p>');
}
function dailyRets(id, last){
  const A = UI.lab.eng.S[id].acc, m = {}; const n = A.eqD.length, from = Math.max(1, n - (last || 260));
  for (let i = from; i < n; i++) if (A.eqD[i] !== A.eqD[i - 1] && A.eqV[i - 1] > 0) m[A.eqD[i]] = A.eqV[i]/A.eqV[i - 1] - 1; return m;
}
function corr(a, b){ const ks = Object.keys(a).filter(k => k in b); if (ks.length < 60) return null; const x = ks.map(k => a[k]), y = ks.map(k => b[k]), mx = mean(x), my = mean(y); let s = 0, sx = 0, sy = 0; for (let i = 0; i < ks.length; i++){ s += (x[i] - mx)*(y[i] - my); sx += (x[i] - mx)**2; sy += (y[i] - my)**2; } return sx && sy ? s/Math.sqrt(sx*sy) : null; }
function repMix(){
  const S = UI.lab.eng.S, st = UI.stats, ids = Object.keys(S).filter(id => !S[id].def.bench && S[id].acc.eqD.length > 200 && (S[id].def.kind === 'port' || st[id].n >= 20));
  const R = {}; ids.forEach(id => R[id] = dailyRets(id, 504));
  const pairs = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++){ const c = corr(R[ids[i]], R[ids[j]]); if (c !== null) pairs.push([ids[i], ids[j], c]); }
  const goodS = id => st[id].sharpe > 0.3, nm = id => esc(DEFS[id].name.split(' (')[0]);
  const helps = pairs.filter(p => goodS(p[0]) && goodS(p[1])).sort((a, b) => a[2] - b[2]).slice(0, 6), same = pairs.slice().sort((a, b) => b[2] - a[2]).slice(0, 6);
  const top = ids.filter(goodS).sort((a, b) => st[b].sharpe - st[a].sharpe).slice(0, 5);
  let mixHtml = '<p class="muted">Zatím málo strategií s dostatkem dat.</p>';
  if (top.length >= 2){ const days = Object.keys(R[top[0]]).filter(d => top.every(id => d in R[id])), rs = days.map(d => mean(top.map(id => R[id][d])));
    const sh = rs.length > 20 && stdev(rs) > 0 ? mean(rs)/stdev(rs)*Math.sqrt(252) : 0; let e = 1, pk = 1, dd = 0; for (const r of rs){ e *= 1 + r; pk = Math.max(pk, e); dd = Math.max(dd, 1 - e/pk); }
    const ind = top.map(id => { const r = days.map(d => R[id][d]); return r.length > 20 && stdev(r) > 0 ? mean(r)/stdev(r)*Math.sqrt(252) : 0; });
    mixHtml = '<p>Když rozdělíš kapitál rovným dílem mezi 5 nejlepších strategií:</p><div class="ltiles">' + tile('Sharpe mixu', nf(sh, 2), 'jednotlivě v průměru ' + nf(mean(ind), 2)) + tile('Max. propad mixu', pct(dd, 0)) + tile('Výnos za období', signed(e - 1, x => spct(x, 0)), days.length + ' dní') + '</div><p class="small" style="margin-top:10px">' + top.map(nm).join(' + ') + '</p>'
      + '<p class="verd">' + (sh > Math.max(...ind) ? '👉 Mix je lepší než každá strategie zvlášť. Tohle je síla diverzifikace: ztráty jedné strategie kryjí zisky jiné.' : sh > mean(ind) ? '👉 Mix je lepší než průměrná strategie a má klidnější průběh.' : '👉 Tyto strategie dělají podobné věci, mix moc nepomáhá.') + '</p>'; }
  const pr = (p, cls) => '<div class="pair"><span>' + nm(p[0]) + '</span><b class="' + cls + '">' + nf(p[2], 2) + '</b><span>' + nm(p[1]) + '</span></div>';
  setH('r-mix', '<div class="card"><h3>🧩 Portfolio strategií <small>posledních ~2 roky denních výsledků</small></h3>' + mixHtml + '</div>'
    + '<div class="grid g2 sec"><div class="card"><h3>🤝 Dvojice, které si pomáhají</h3><p class="muted small">Obě vydělávají a pohybují se nezávisle (korelace blízko 0 nebo záporná). Spolu vyhlazují křivku kapitálu.</p>' + (helps.map(p => pr(p, p[2] < 0.2 ? 'good' : '')).join('') || '<p class="muted">Zatím nic.</p>') + '</div>'
    + '<div class="card"><h3>👯 Dvojice, které dělají totéž</h3><p class="muted small">Vysoká korelace: když prodělá jedna, prodělá i druhá. Mít obě je jako mít jednu dvakrát větší.</p>' + (same.map(p => pr(p, p[2] > 0.6 ? 'bad' : '')).join('') || '<p class="muted">Zatím nic.</p>') + '</div></div>'
    + '<p class="muted small">Korelace: +1 = pohybují se úplně stejně, 0 = nezávisle, −1 = přesně opačně. Počítá se z denních změn kapitálu, kde se obě strategie překrývají aspoň 60 dní.</p>');
}
function repLearn(){
  const S = UI.lab.eng.S, ids = Object.keys(S).filter(id => S[id].def.kind === 'trade' && !S[id].def.bench), lg = UI.lab.eng.evoLog;
  const rows = ids.map(id => { const real = S[id].acc.trades.filter(t => !t.shadow && t.R !== null).map(t => t.R), sh = S[id].acc.trades.filter(t => t.shadow && t.R !== null).map(t => t.R); return { id, real, sh }; }).filter(r => r.sh.length >= 3).sort((a, b) => (mean(a.sh) - mean(a.real)) - (mean(b.sh) - mean(b.real)));
  const acc = lg.filter(l => l.accepted), byS = {}; lg.forEach(l => { const o = byS[l.sid] = byS[l.sid] || { a: 0, n: 0 }; o.n++; if (l.accepted) o.a++; });
  setH('r-learn', '<div class="ltiles">' + tile('Pokusů evoluce', lg.length) + tile('Přijatých vylepšení', acc.length) + tile('Úspěšnost evoluce', lg.length ? pct(acc.length/lg.length, 0) : '–', 'nízké číslo je dobře: lab nepřijme náhodu') + '</div>'
    + '<div class="grid g2 sec"><div class="card"><h3>🛡️ Pomáhá pravděpodobnostní filtr?</h3><p class="muted small">Filtr blokuje obchody v situacích, kde strategie dřív prodělávala. Zablokované obchody lab dál sleduje jako stínové. Když stínové dopadají hůř než skutečné, filtr pomáhá.</p>'
    + (rows.length ? '<div class="tbl-wrap"><table><thead><tr><th>Strategie</th><th class="n">Provedené</th><th class="n">Zablokované</th><th>Verdikt</th></tr></thead><tbody>' + rows.map(r => { const d = mean(r.real) - mean(r.sh); return '<tr><td>' + sLink(DEFS[r.id]) + '</td><td class="n">' + fR(mean(r.real)) + ' <span class="muted">(' + r.real.length + ')</span></td><td class="n">' + fR(mean(r.sh)) + ' <span class="muted">(' + r.sh.length + ')</span></td><td>' + (r.sh.length < 10 ? '<span class="muted">málo dat</span>' : d > 0.1 ? '<span class="good">✓ pomáhá</span>' : d < -0.1 ? '<span class="bad">✗ škodí, blokuje dobré obchody</span>' : '➖ bez rozdílu') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">Filtr zatím nic nezablokoval. Zapíná se až po 15 obchodech v daném kontextu.</p>') + '</div>'
    + '<div class="card"><h3>🧬 Kdo se nejvíc učí</h3>' + (Object.keys(byS).length ? '<div class="bk">' + Object.entries(byS).sort((a, b) => b[1].a - a[1].a).slice(0, 10).map(([id, o]) => '<div class="bkr"><span class="bl">' + esc(DEFS[id].name.split(' (')[0]) + '</span><span class="bbar"><i class="p" style="left:0;width:' + Math.round(o.a/Math.max(1, o.n)*100) + '%"></i></span><span class="bv">' + o.a + ' / ' + o.n + '</span><span class="bn">přijato / pokusů</span></div>').join('') + '</div>' : '<p class="muted">Evoluce zatím neběžela. Spouští se automaticky po určitém počtu dní.</p>') + '</div></div>');
}

/* ---------- Strategie: záložka „Co funguje a co ne“ ---------- */
{ const U0 = VIEWS.strat.update;
  VIEWS.strat.update = function(id, full){ U0.call(this, id, full); if (!full || !document.getElementById('st-ana')) return;
    const T = realTrades([id]), R = UI.lab.eng.S[id];
    if (R.def.kind !== 'trade'){ setH('st-ana', '<h3>Co funguje a co ne</h3><p>Tahle strategie je portfoliová: nemá jednotlivé obchody se stopem, jen jednou za čas přeskládá portfolio. Její sílu poznáš z křivky kapitálu a srovnání v záložce <a href="#reporty">Reporty → Kombinace strategií</a>.</p>'); return; }
    if (T.length < 10){ setH('st-ana', '<h3>Co funguje a co ne</h3><p class="muted">Zatím jen ' + T.length + ' obchodů. Analýza se ukáže od 10 obchodů, s méně daty by lhala.</p>'); return; }
    const e = errStats(T), ad = errAdvice(e), ins = insights(R);
    setH('st-ana', '<h3>Co funguje a co ne <small>' + T.length + ' obchodů</small></h3><div class="grid g2"><div>' + (ad.length ? ad.map(x => finding('bad', x[0], x[1], x[2] + '<br>💡 ' + x[3])).join('') : finding('good', '✅', 'Bez systematické chyby', 'Ztráty jsou v plánovaném riziku.')) + '</div><div>' + ins.map(i => finding(i.k === 'warn' ? 'bad' : i.k === 'good' ? 'good' : 'info', i.k === 'warn' ? '⚠️' : i.k === 'good' ? '✅' : '💡', '', i.t)).join('') + '</div></div><div class="sec">' + ctxBlocks(T, 3) + '</div>');
  };
}

/* ---------- Ovládání záložek ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return; const a = el.dataset.act;
  if (a === 'tab'){ e.preventDefault(); setTab(el.dataset.k); }
  else if (a === 'jpage'){ UI.jpage = +el.dataset.k; VIEWS.obchody.update(); const t = document.getElementById('j-tbl'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'spage'){ UI.spage = +el.dataset.k; VIEWS.strat.update(UI.arg, true); const t = document.getElementById('st-trades'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'rep-refresh'){ computeStats(); VIEWS.reporty.update(null, true); toast('<span class="ti">↻</span><div>Reporty přepočítány</div>'); }
}, true);
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey || document.getElementById('modal')) return;
  const cfg = TABS[UI.view]; if (!cfg || (cfg.when && !cfg.when())) return;
  const n = +e.key; if (n >= 1 && n <= cfg.tabs.length){ setTab(cfg.tabs[n - 1][0]); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ if (!e.target.closest || !e.target.closest('.tabbar')) return; const i = cfg.tabs.findIndex(t => t[0] === curTab(cfg)), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + cfg.tabs.length) % cfg.tabs.length; setTab(cfg.tabs[j][0]); const b = document.querySelector('.tabbar .on'); if (b) b.focus(); }
});
TOUR.splice(2, 0, ['📊', 'Reporty a analýzy', 'V menu najdeš <b>Reporty</b>: lab sám ukáže, co funguje a co ne, ve kterém trhu se které strategii daří, jaké chyby dělá a které strategie se spolu doplňují. Stránky jsou rozdělené do záložek, takže nemusíš dlouho posouvat.']);

/* ---------- Strategie: přepínač Tabulka s grafy / Karty ---------- */
if (!PREF.libView) PREF.libView = 'table';
function libSwitch(){ return '<div class="seg libsw" role="group" aria-label="Zobrazení strategií"><button class="' + (PREF.libView === 'table' ? 'on' : '') + '" data-act="libview" data-k="table">📋 Tabulka s grafy</button><button class="' + (PREF.libView === 'cards' ? 'on' : '') + '" data-act="libview" data-k="cards">🃏 Karty</button></div>'; }
{ const R0 = VIEWS.strategie.render, U0 = VIEWS.strategie.update;
  VIEWS.strategie.render = function(cat){
    if (cat || PREF.libView !== 'table') return R0.call(this, cat).replace('</p></div>', '</p></div>' + (cat ? '' : libSwitch()));
    const ch = (k, l) => '<span class="chip ' + (UI.lbCat === k ? 'on' : '') + '" data-act="lbcat" data-k="' + k + '">' + l + '</span>';
    return '<div class="page-h"><div><h1>Strategie</h1><p>Všech ' + NSTRAT + ' strategií v jedné tabulce s grafem kapitálu za poslední rok. Klikni na sloupec pro seřazení, na řádek pro detail strategie.</p></div>' + libSwitch() + '</div>'
      + '<div class="card"><div class="filters" style="margin-bottom:10px"><span class="chip tog' + (PREF.simple ? '' : ' on') + '" data-act="simple">' + (PREF.simple ? '➕ Všechny sloupce' : '➖ Jen hlavní sloupce') + '</span>' + ch('fav', '★ Oblíbené') + ch('all', 'Vše') + Object.keys(CATS).map(k => '<span class="chip ' + (UI.lbCat === k ? 'on' : '') + '" data-act="lbcat" data-k="' + k + '"><i style="background:var(--c-' + k + ')"></i>' + CAT_ICON[k] + ' ' + CATS[k].name + '</span>').join('') + '</div>'
      + '<div class="tbl-wrap"><table id="lb" class="' + (PREF.simple ? 'simple' : '') + '"></table></div><p class="muted small" style="margin:8px 0 0">Výnos a Sharpe jsou za celé období strategie (denní ~11 let, intraday od začátku minutových dat). „Málo dat“ = méně než 15 obchodů, čísla jsou zatím náhoda.</p></div>';
  };
  VIEWS.strategie.update = function(cat, full){
    if (cat || PREF.libView !== 'table') return U0.call(this, cat, full);
    setH('lb', lbTable()); const S = UI.lab.eng.S;
    for (const id in S){ const cv = document.getElementById('sp-' + id); if (cv) spark(cv, S[id].acc.eqV.slice(-252), UI.stats[id].ret >= 0 ? COL['--good'] : COL['--bad']); }
  };
}
document.addEventListener('click', e => { const el = e.target.closest('[data-act="libview"]'); if (!el) return; PREF.libView = el.dataset.k; savePref(); renderView(); }, true);

boot();
