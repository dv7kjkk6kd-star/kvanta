/* ===================== v2: průvodce, slovníček, hledání, oblíbené, kvíz, kalkulačky, upozornění ===================== */
/* META: [úroveň 1–3, držení, čas 1–3, styl, riziko 1–3, jednou větou] */
const META = {
  vwap_scalp:  [2,'min',3,'stat',2,'Když cena v klidném dni uteče daleko od průměrné ceny dne (VWAP), sázka na návrat zpátky.'],
  brooks_h2:   [3,'min',3,'chart',2,'V trendu počká na druhý pokus o pokračování po malém poklesu a naskočí s ním.'],
  news_scalp:  [3,'min',3,'fund',3,'Po zveřejnění CPI, NFP nebo Fedu jde se směrem, kterým trh na překvapení zareaguje.'],
  ict_2022:    [3,'min',3,'chart',2,'Počká, až trh „vybere“ stopky ostatních, otočí se, a vstoupí v mezeře, kterou po sobě nechal.'],
  ict_sb:      [2,'min',3,'chart',2,'Jedna hodina denně (16–17 h u nás): vstup do cenové mezery ve směru dne.'],
  orb:         [1,'hod',2,'chart',2,'Označí rozpětí prvních 15 minut po otevření a jde se směrem, kterým cena první vyrazí.'],
  vwap_trend:  [2,'hod',3,'chart',2,'V trendovém dni nakoupí, když se cena vrátí k průměrné ceně dne (VWAP).'],
  mp80:        [3,'hod',3,'chart',2,'Když se cena vrátí do včerejší „férové zóny“, často ji projede celou na druhou stranu.'],
  gap_fill:    [1,'hod',2,'stat',2,'Když trh otevře s malou mezerou proti včerejšku, sázka na její zavření.'],
  williams_vb: [1,'dny',1,'stat',2,'Koupí, když cena vyskočí nad ranní otevření o kus včerejšího rozpětí.'],
  rsi2:        [1,'dny',1,'stat',2,'V rostoucím trhu koupí krátký výprodej a prodá po odrazu. Obchod trvá pár dní.'],
  ibs:         [1,'dny',1,'stat',2,'Koupí, když den zavře u svého minima, a prodá, jakmile se trh odrazí.'],
  wyckoff:     [3,'tyd',2,'chart',2,'Hledá falešný průraz dolů (spring) po dlouhém klidu: velcí hráči nakupují.'],
  minervini:   [2,'tyd',2,'chart',3,'Silné akcie v trendu, které se před dalším růstem uklidní (VCP).'],
  canslim:     [2,'tyd',2,'fund',3,'Akcie s rostoucími zisky, které jsou lídry trhu a prorážejí na nová maxima.'],
  turtle:      [2,'tyd',1,'stat',3,'Legendární Želvy: kup průraz 20denního maxima, přidávej a drž, dokud trend nezlomí.'],
  cta:         [1,'mes',1,'stat',2,'Drž, co roste, a shortuj, co padá, napříč akciemi, dluhopisy, zlatem a měnami.'],
  faber:       [1,'mes',1,'passive',1,'Jednou měsíčně: drž jen trhy nad svým 10měsíčním průměrem, zbytek v hotovosti.'],
  dual_mom:    [1,'mes',1,'passive',2,'Jednou měsíčně vybere silnější z akcií USA a světa, nebo utíká do dluhopisů.'],
  tom:         [1,'dny',1,'stat',2,'Drží trh jen pár dní kolem přelomu měsíce, kdy přitékají nové peníze.'],
  stat_arb:    [3,'dny',1,'stat',2,'Koupí akcie, které nepochopitelně spadly víc než trh, a prodá ty, co vyskočily.'],
  pairs:       [2,'dny',1,'stat',1,'Dvojice firem, které chodí spolu (Coca-Cola a Pepsi): když se rozejdou, sázka na návrat.'],
  pead:        [2,'tyd',1,'fund',2,'Po překvapivě dobrých výsledcích firmy akcie často roste ještě několik týdnů.'],
  senti_ls:    [3,'dny',1,'fund',2,'Kupuje akcie s nejlepšími zprávami a prodává ty s nejhoršími.'],
  graham:      [1,'roky',1,'fund',1,'Benjamin Graham: kupuj levné a zdravé firmy s rezervou bezpečí.'],
  magic:       [1,'roky',1,'fund',2,'Greenblattův magický vzorec: kvalitní firmy za nízkou cenu, jednou ročně.'],
  all_weather: [1,'roky',1,'passive',1,'Ray Dalio: portfolio, které má přežít růst, krizi, inflaci i deflaci.'],
  bogle:       [1,'roky',1,'passive',1,'John Bogle: levný indexový fond, nic neřešit a čekat desítky let.'],
  ib_break:    [2,'hod',2,'chart',2,'Když je první hodina obchodování úzká, průraz jejího rozpětí často odstartuje trendový den.'],
  overnight:   [1,'noc',1,'stat',2,'Kupuje před zavřením a prodává ráno: velká část výnosu akcií historicky vzniká přes noc.'],
  ttm_squeeze: [2,'tyd',1,'chart',2,'Po dlouhém klidu přichází pohyb: vstup, když se „stlačená pružina“ uvolní.'],
  halloween:   [1,'mes',1,'passive',2,'Sell in May: drží akcie jen od listopadu do dubna, kdy historicky rostou víc.'],
  bh:          [1,'roky',1,'passive',3,'Měřítko: prostě koupit NQ a držet. Strategie by ho měly porazit.'] };
const HOLD = { min:'minuty', hod:'hodiny', noc:'přes noc', dny:'dny', tyd:'týdny', mes:'měsíce', roky:'roky' };
const LEVEL = ['', 'Začátečník', 'Pokročilý', 'Expert'];
const TIMEN = ['', 'Pár minut týdně', 'Chvíle denně', 'U grafu'];
const RISKN = ['', 'Klidná', 'Střední', 'Divoká'];
const CAT_ICON = { scalp:'⚡', ict:'🎯', intraday:'📈', swing:'🌊', trend:'🚂', quant:'🧮', event:'📰', invest:'🌳' };
const meta = id => META[id] || [2,'dny',2,'stat',2,''];

/* ---------- Slovníček ---------- */
const GLOSS = [
  { k:'sharpe', t:'Sharpe ratio', a:['sharpe'], g:'Výsledky', s:'Výnos vydělený kolísáním. Říká, kolik výnosu dostaneš za každou jednotku nervů.', l:'Nad 1 je dobré, nad 2 výborné, pod 0 strategie prodělává. Počítá se z denních změn kapitálu a přepočítává na rok. Je férovější než samotný výnos, protože trestá divoké výkyvy.' },
  { k:'cagr', t:'CAGR', a:['cagr'], g:'Výsledky', s:'Průměrný roční výnos, jako kdyby rostl rovnoměrně každý rok.', l:'Compound Annual Growth Rate. +10 % CAGR za 10 let znamená zhruba 2,6× víc peněz. Ukazuje se jen u strategií s aspoň rokem dat.' },
  { k:'ret', t:'Výnos', a:['výnos'], g:'Výsledky', s:'O kolik procent se změnil kapitál od začátku.', l:'Celkový výnos za celé období strategie. Pozor: denní strategie mají 11 let, intraday jen pár týdnů, proto je férovější srovnávat Sharpe.' },
  { k:'mdd', t:'Max drawdown', a:['max dd','max drawdown','drawdown'], g:'Riziko', s:'Největší propad od vrcholu ke dnu. Kolik bys v nejhorší chvíli ztratil.', l:'Drawdown 30 % znamená, že ze 100 000 Kč bylo v jednu chvíli jen 70 000 Kč. Většina lidí vydrží psychicky mnohem menší propad, než si myslí.' },
  { k:'n', t:'Obchody', a:['obchody','obch.'], g:'Výsledky', s:'Kolik obchodů strategie udělala. Šedé +číslo jsou stínové obchody.', l:'Pod 15 obchodů je výsledek spíš náhoda. Statistika začíná dávat smysl od 30 a víc.' },
  { k:'win', t:'Úspěšnost', a:['úspěšnost','win rate'], g:'Výsledky', s:'Kolik procent obchodů skončilo ziskem.', l:'Sama o sobě nic neříká. Trendová strategie může vyhrát jen 30 % obchodů a vydělávat, protože výhry jsou velké. Skalp vyhraje 70 % a může prodělávat.' },
  { k:'pf', t:'Profit factor', a:['pf','profit factor'], g:'Výsledky', s:'Součet zisků děleno součtem ztrát. Nad 1 = vydělává.', l:'1,5 znamená, že na každou prodělanou korunu připadá 1,50 Kč zisku. Nad 2 je velmi dobré.' },
  { k:'expR', t:'Očekávání (R)', a:['očekávání','expectancy'], g:'Riziko', s:'Kolik průměrně vyděláš na obchod, měřeno v násobcích rizika (R).', l:'+0,3R znamená: když riskuješ 1 000 Kč na obchod, v průměru vyděláš 300 Kč na obchod. Tohle je nejdůležitější číslo obchodní strategie.' },
  { k:'r', t:'R-násobek', a:['r','r-násobek','r-násobky'], g:'Riziko', s:'Výsledek obchodu vyjádřený v počtu riskovaných jednotek.', l:'Když riskuješ 50 bodů (vzdálenost ke stopu) a vyděláš 100 bodů, obchod skončil +2R. Ztráta na stopu je −1R. Van Tharp: myslet v R tě zbaví emocí z peněz.' },
  { k:'sqn', t:'SQN', a:['sqn'], g:'Výsledky', s:'System Quality Number od Van Tharpa: jak spolehlivá je výhoda strategie.', l:'Počítá se jako průměrné R / směrodatná odchylka R × odmocnina počtu obchodů. Nad 2 dobré, nad 3 výborné. Pod 5 obchody se nepočítá.' },
  { k:'gen', t:'Generace', a:['gen.','generace'], g:'Učení', s:'Kolikrát si strategie úspěšně vylepšila parametry.', l:'Evoluce zkouší nové nastavení na starších datech (ve vzorku) a ověřuje ho na novějších (mimo vzorek). Přijme ho, jen když je lepší v obou. Tím se brání přeučení.' },
  { k:'ev', t:'EV filtr', a:['ev','ev filtr'], g:'Učení', s:'Před každým obchodem lab spočítá, jestli se v aktuální situaci vyplatí.', l:'Bayesovský model si pamatuje, jak dopadly obchody v podobném kontextu (trend, sentiment, makro). Když je očekávaná hodnota záporná, obchod se jen sleduje jako stínový.' },
  { k:'shadow', t:'Stínový obchod', a:['stín','stínový obchod'], g:'Učení', s:'Obchod, který filtr zablokoval. Lab ho sleduje bez peněz, aby se dál učil.', l:'Díky stínovým obchodům lab zjistí, jestli filtr blokoval správně. Kdyby blokoval dobré obchody, model se opraví.' },
  { k:'kelly', t:'Kelly kritérium', a:['kelly','¼ kelly'], g:'Riziko', s:'Vzorec pro ideální velikost sázky podle výhody. Lab používá jen čtvrtinu.', l:'Plný Kelly maximalizuje růst, ale s obrovskými výkyvy. Čtvrtina Kellyho dá asi 3/4 růstu s mnohem menšími propady.' },
  { k:'wf', t:'Walk-forward', a:['walk-forward','is','oos'], g:'Učení', s:'Optimalizace na minulosti a ověření na datech, která strategie neviděla.', l:'IS (in-sample) = data na hledání parametrů. OOS (out-of-sample) = data na kontrolu. Co funguje jen v IS, je přeučené (overfitting).' },
  { k:'overfit', t:'Přeučení (overfitting)', a:['overfitting','přeučení'], g:'Učení', s:'Strategie se naučila náhodu minulosti místo skutečné výhody.', l:'Nejčastější chyba backtestů. Čím víc parametrů a čím méně obchodů, tím větší riziko. Proto lab přijímá změny jen po ověření mimo vzorek.' },
  { k:'vwap', t:'VWAP', a:['vwap'], g:'Trh', s:'Průměrná cena dne vážená objemem. Měřítko, za kolik nakupovaly instituce.', l:'Volume Weighted Average Price se počítá od 9:30 NY. Nad VWAP mají převahu kupci, pod ním prodejci.' },
  { k:'atr', t:'ATR', a:['atr'], g:'Trh', s:'Průměrné rozpětí svíčky. Kolik se trh obvykle hýbe.', l:'Average True Range od Wellese Wildera. Stopy a cíle se v labu zadávají v násobcích ATR, aby fungovaly v klidu i ve volatilitě.' },
  { k:'pdh', t:'PDH / PDL', a:['pdh / pdl','pdh','pdl'], g:'Trh', s:'Včerejší maximum a minimum. Místa, kde čekají stopky.', l:'Previous Day High/Low. ICT tradeři sledují, jestli trh tyto úrovně „vybere“ (sweep) a otočí se.' },
  { k:'va', t:'Value area', a:['value area včera','value area'], g:'Trh', s:'Pásmo, kde se včera zobchodovalo 70 % objemu. „Férová cena“.', l:'Z Market Profile (Steidlmayer, Dalton). Pravidlo 80 %: když se cena vrátí do včerejší value area, často ji projede celou.' },
  { k:'fvg', t:'FVG (Fair Value Gap)', a:['fvg'], g:'ICT', s:'Mezera mezi svíčkami po prudkém pohybu. Trh se do ní často vrací.', l:'Tři svíčky, kde se knot první a třetí nepřekrývají. ICT ji používá jako místo vstupu po změně struktury.' },
  { k:'mss', t:'MSS', a:['mss'], g:'ICT', s:'Market Structure Shift: cena prorazí poslední swing a mění směr.', l:'Po vybrání likvidity (sweep) přijde prudký pohyb opačně, který zlomí strukturu. Teprve pak ICT hledá vstup.' },
  { k:'sweep', t:'Sweep likvidity', a:['sweep'], g:'ICT', s:'Rychlé projetí za důležité maximum či minimum, kde čekají stopky.', l:'Velcí hráči potřebují protistranu. Stopky ostatních jim ji dají. Po sweepu se trh často otočí.' },
  { k:'kz', t:'Killzóna', a:['killzóna','killzone'], g:'ICT', s:'Časové okno s největší aktivitou institucí.', l:'Londýn 8–11 h a New York 14:30–17 h našeho času. Mimo killzóny ICT neobchoduje.' },
  { k:'fg', t:'Fear & Greed', a:['fear & greed','fear &amp; greed','sentiment trhu'], g:'Trh', s:'Index strachu a chamtivosti 0–100. Nízko = panika, vysoko = euforie.', l:'Buffett: buď chamtivý, když ostatní mají strach. Extrémy indexu bývají blízko obratů.' },
  { k:'nr7', t:'NR7', a:['nr7'], g:'Trh', s:'Den s nejmenším rozpětím za posledních 7 dní. Po něm často přijde pohyb.', l:'Toby Crabel: komprese předchází expanzi.' },
  { k:'ib', t:'Initial Balance', a:['initial balance','ib'], g:'Trh', s:'Rozpětí první hodiny obchodování (15:30–16:30 našeho času).', l:'Úzký IB často předchází trendovému dni, široký spíš rotaci.' },
  { k:'bh', t:'Buy & Hold', a:['buy & hold','buy &amp; hold'], g:'Výsledky', s:'Prostě koupit a držet. Měřítko, které by strategie měly porazit.', l:'Překvapivě těžké porazit. Většina aktivních fondů ho dlouhodobě neporáží.' },
  { k:'oco', t:'OCO', a:['oco'], g:'Trh', s:'One Cancels Other: dva příkazy, a když se vyplní jeden, druhý se zruší.', l:'Typické pro průrazy: buy stop nad rozpětím a sell stop pod ním.' },
  { k:'nq', t:'NQ / MNQ', a:['nq','mnq'], g:'Trh', s:'Futures na index Nasdaq 100. NQ = 20 $ za bod, mikro MNQ = 2 $ za bod.', l:'Obchoduje se na CME téměř 24 hodin denně, od neděle večera do pátku večer.' } ];
const GMAP = {}; GLOSS.forEach(g => g.a.forEach(a => GMAP[a] = g));
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/* ---------- Předvolby ---------- */
const PREF = (() => { let p = {}; try { p = JSON.parse(localStorage.getItem('sl-prefs') || '{}'); } catch (e){} return Object.assign({ fav: [], fs: 100, toasts: true, onboard: false, simple: true, lv: 0, hold: 'all' }, p); })();
const savePref = () => { try { localStorage.setItem('sl-prefs', JSON.stringify(PREF)); } catch (e){} };
function isFav(id){ return PREF.fav.includes(id); }
function favStar(id, big){ return '<button class="star' + (isFav(id) ? ' on' : '') + (big ? ' big' : '') + '" data-act="fav" data-k="' + id + '" aria-label="' + (isFav(id) ? 'Odebrat z oblíbených' : 'Přidat do oblíbených') + '" aria-pressed="' + isFav(id) + '">' + (isFav(id) ? '★' : '☆') + '</button>'; }
function levelDots(l){ return '<span class="dots" title="Náročnost: ' + LEVEL[l] + '">' + [1,2,3].map(k => '<i class="' + (k <= l ? 'on' : '') + '"></i>').join('') + '</span>'; }
function metaRow(d){ const m = meta(d.id); return '<div class="mrow">' + levelDots(m[0]) + '<span>' + LEVEL[m[0]] + '</span><span>⏱ ' + HOLD[m[1]] + '</span><span>🕐 ' + TIMEN[m[2]] + '</span></div><p class="plain">' + esc(m[5]) + '</p>'; }
function libOk(d){ const m = meta(d.id); if (PREF.lv && m[0] !== PREF.lv) return false; if (PREF.hold === 'intra' && !['min','hod','noc'].includes(m[1])) return false; if (PREF.hold === 'swing' && !['dny','tyd'].includes(m[1])) return false; if (PREF.hold === 'long' && !['mes','roky'].includes(m[1])) return false; if (PREF.hold === 'fav' && !isFav(d.id)) return false; return true; }

/* ---------- Upozornění (toasty) ---------- */
function toast(html, kind){
  let box = document.getElementById('toasts'); if (!box){ box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.innerHTML = html; box.appendChild(t);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 6500);
}
const TST = { tid: null, evo: null };
function afterTick(){
  const lab = UI.lab; if (!lab) return; const f = lab.eng.feed, last = f.length ? f[f.length - 1].id : 0, ev = lab.eng.evoLog.length;
  const calm = lab.live || (UI.running && UI.speed > 0 && UI.speed <= 360);
  if (TST.tid === null){ TST.tid = last; TST.evo = ev; }
  if (PREF.toasts && calm){
    const fresh = f.filter(t => t.id > TST.tid && DEFS[t.sid] && !t.shadow).slice(-2);
    for (const t of fresh){ const R = t.R !== undefined ? t.R : null; toast('<span class="grade ' + t.review.grade + '">' + t.review.grade + '</span><div><b>' + esc(DEFS[t.sid].name) + '</b><br>' + (t.side > 0 ? 'Long ' : 'Short ') + t.sym + ' uzavřen ' + (R !== null ? '<b class="' + (R >= 0 ? 'good' : 'bad') + '">' + fR(R) + '</b>' : '') + '</div>', R !== null && R >= 0 ? 'win' : 'loss'); }
    for (const l of lab.eng.evoLog.slice(TST.evo)) if (l.accepted) toast('<span class="ti">🧬</span><div><b>' + esc(DEFS[l.sid].name) + '</b><br>Evoluce přijala nové parametry (gen. ' + (l.gen + 1) + ')</div>', 'evo');
  }
  TST.tid = last; TST.evo = ev;
  if (UI.view === 'prehled') setH('hero', heroHtml());
}

/* ---------- Přehled: úvodní karta a časová osa seancí ---------- */
function sessionBar(){
  const n = UI.lab.now(), now = ((n.clock + 360) % 1440) / 1440*100;
  const seg = (a, b, cls, lbl) => '<i class="' + cls + '" style="left:' + (a/24*100) + '%;width:' + ((b - a)/24*100) + '%" title="' + lbl + '"><span>' + lbl + '</span></i>';
  return '<div class="sbar" aria-label="Obchodní seance v pražském čase"><div class="track">' + seg(0, 2, 'as', '') + seg(2, 8, 'as', 'Asie') + seg(8, 14, 'ln', 'Londýn') + seg(8, 11, 'kz', '') + seg(14.5, 17, 'kz', '') + seg(15.5, 22, 'ny', 'New York') + seg(0, 0, '', '')
    + '<b class="now" style="left:' + now + '%"><em>teď ' + prg(n.clock) + '</em></b></div><div class="ticks">' + [0,3,6,9,12,15,18,21,24].map(h => '<span style="left:' + (h/24*100) + '%">' + h + '</span>').join('') + '</div>'
    + '<div class="slegend"><span><i class="as"></i>Asie</span><span><i class="ln"></i>Londýn</span><span><i class="ny"></i>New York (burza 15:30–22:00)</span><span><i class="kz"></i>Killzóny ICT</span></div></div>';
}
function heroHtml(){
  const lab = UI.lab, S = lab.eng.S, n = lab.now(), hr = Math.floor(((n.clock + 360) % 1440)/60);
  const hi = hr < 10 ? 'Dobré ráno' : hr < 18 ? 'Dobré odpoledne' : 'Dobrý večer';
  const trade = Object.keys(S).filter(id => !S[id].def.bench && UI.stats[id] && (S[id].def.kind === 'port' || UI.stats[id].n >= 30));
  const best = trade.slice().sort((a, b) => UI.stats[b].sharpe - UI.stats[a].sharpe)[0];
  const open = Object.keys(S).filter(id => S[id].acc.lots.some(l => !l.shadow) && !S[id].def.bench).length;
  const ev = (lab.W.events[n.d] || []).filter(e => e.type !== 'EARN'), nextEv = ev.find(e => e.clock > n.clock);
  const M = lab.W.macro[lab.d - 1], fg = M ? M.fg : 50, mood = fg < 25 ? '😱 panika' : fg < 45 ? '😟 strach' : fg <= 55 ? '😐 klid' : fg <= 75 ? '😀 optimismus' : '🤑 euforie';
  const D = lab.W.daily.NQ, i = Math.min(D.n - 1, lab.d - 1), trend = i > 60 ? (D.c(i) > ind(D, 'sma', 50, i) ? 'roste 📈' : 'klesá 📉') : '…';
  const favs = PREF.fav.filter(id => S[id]);
  const fx = favs.length ? '<div class="favstrip"><span class="muted">⭐ Tvoje oblíbené:</span>' + favs.map(id => { const s = UI.stats[id]; return '<a class="fchip" href="#s-' + hid(id) + '">' + esc(DEFS[id].name.split(' (')[0]) + ' ' + signed(s.ret, x => spct(x, 1)) + statusOf(S[id]) + '</a>'; }).join('') + '</div>' : '';
  return '<div class="hero-in"><div class="hero-t"><h1>' + hi + ' 👋</h1><p>NQ dlouhodobě <b>' + trend + '</b>, nálada trhu: <b>' + mood + '</b>. ' + (lab.live ? 'Teď je ' + sessLabel(n.clock).toLowerCase() + '.' : 'Běží ukázková simulace.') + '</p>'
    + '<div class="hero-b"><a class="btn primary" href="#kviz">🧭 Najdi svou strategii</a><button class="btn" data-act="tour">👀 Prohlídka za 30 s</button><a class="btn" href="#nastroje">🧮 Kalkulačky</a></div></div>'
    + '<div class="hero-s">'
    + '<a class="hs" href="' + (best ? '#s-' + hid(best) : '#strategie') + '"><span class="e">🏆</span><span><small>Nejlepší poměr výnos/riziko</small><b>' + (best ? esc(DEFS[best].name.split(' (')[0]) : '–') + '</b><em>' + (best ? 'Sharpe ' + nf(UI.stats[best].sharpe, 2) : '') + '</em></span></a>'
    + '<a class="hs" href="#obchody"><span class="e">💼</span><span><small>Právě v obchodě</small><b>' + open + ' z ' + NSTRAT + ' strategií</b><em>otevřené pozice</em></span></a>'
    + '<a class="hs" href="#trh"><span class="e">📰</span><span><small>Zprávy dnes</small><b>' + (nextEv ? esc(nextEv.name) : ev.length ? 'Dnešní zprávy už vyšly' : 'Klidný den') + '</b><em>' + (nextEv ? 'v ' + prg(nextEv.clock) + ' našeho času' : 'žádné velké makro') + '</em></span></a>'
    + '<a class="hs" href="#evoluce"><span class="e">🧬</span><span><small>Strategie se učí</small><b>' + lab.eng.evoLog.filter(l => l.accepted).length + ' vylepšení</b><em>z ' + lab.eng.evoLog.length + ' pokusů</em></span></a>'
    + '</div></div>' + sessionBar() + fx;
}
{ const R0 = VIEWS.prehled.render, U0 = VIEWS.prehled.update;
  VIEWS.prehled.render = function(a){
    let h = R0.call(this, a);
    h = h.replace('<div class="page-h"><div><h1>Přehled labu</h1>', '<section class="hero" id="hero"></section><div class="page-h"><div><h2 class="h1s">Přehled labu</h2>');
    const chips = '<span class="chip ' + (UI.lbCat === 'fav' ? 'on' : '') + '" data-act="lbcat" data-k="fav">★ Oblíbené</span>';
    h = h.replace('<div class="filters" style="margin-bottom:10px">', '<div class="filters" style="margin-bottom:10px"><span class="chip tog' + (PREF.simple ? '' : ' on') + '" data-act="simple" title="Zobrazit nebo skrýt pokročilé sloupce">' + (PREF.simple ? '➕ Všechny sloupce' : '➖ Jen hlavní sloupce') + '</span>' + chips);
    h = h.replace('<table id="lb">', '<table id="lb" class="' + (PREF.simple ? 'simple' : '') + '">');
    return h;
  };
  VIEWS.prehled.update = function(a, full){ U0.call(this, a, full); if (full) setH('hero', heroHtml()); };
}

/* ---------- Knihovna: filtry podle náročnosti a držení ---------- */
{ const R0 = VIEWS.strategie.render;
  VIEWS.strategie.render = function(cat){
    const h = R0.call(this, cat), ch = (k, v, l) => '<span class="chip ' + (PREF[k] === v ? 'on' : '') + '" data-act="lib" data-k="' + k + ':' + v + '">' + l + '</span>';
    const f = '<div class="libf card"><div><b>Náročnost</b>' + ch('lv', 0, 'Vše') + ch('lv', 1, '🌱 Začátečník') + ch('lv', 2, '🌿 Pokročilý') + ch('lv', 3, '🌳 Expert') + '</div><div><b>Jak dlouho držet</b>' + ch('hold', 'all', 'Vše') + ch('hold', 'intra', 'Minuty až hodiny') + ch('hold', 'swing', 'Dny až týdny') + ch('hold', 'long', 'Měsíce až roky') + ch('hold', 'fav', '★ Oblíbené') + '</div><a class="btn primary" href="#kviz">🧭 Nevíš? Udělej kvíz</a></div>';
    return h.replace(/<\/p><\/div><\/div>/, '</p></div></div>' + f);
  };
}

/* ---------- Stránka strategie: v kostce, oblíbené, sbalitelné detaily ---------- */
function kostka(id){
  const d = DEFS[id], m = meta(id), s = UI.stats[id] || {};
  const verdict = d.kind === 'trade' && s.n < 15 ? '🔎 Zatím málo obchodů na hodnocení (' + (s.n || 0) + '). Počkej na víc dat.' : s.sharpe >= 1 ? '💪 V labu si vede výborně (Sharpe ' + nf(s.sharpe, 2) + ').' : s.sharpe >= 0.5 ? '👍 V labu si vede solidně (Sharpe ' + nf(s.sharpe, 2) + ').' : s.sharpe >= 0 ? '😐 V labu je zatím průměrná (Sharpe ' + nf(s.sharpe, 2) + ').' : '👎 V labu teď prodělává (Sharpe ' + nf(s.sharpe, 2) + '). I dobré strategie mají špatná období.';
  return '<div class="kostka card"><div class="k1"><span class="kic">' + (CAT_ICON[d.cat] || '📊') + '</span><div><small>V kostce</small><p>' + esc(m[5]) + '</p><p class="verd">' + verdict + '</p></div></div>'
    + '<div class="k2"><div><small>Náročnost</small><b>' + levelDots(m[0]) + ' ' + LEVEL[m[0]] + '</b></div><div><small>Obchod trvá</small><b>⏱ ' + HOLD[m[1]] + '</b></div><div><small>Čas, který potřebuješ</small><b>🕐 ' + TIMEN[m[2]] + '</b></div><div><small>Výkyvy</small><b>' + ['', '🟢', '🟡', '🔴'][m[4]] + ' ' + RISKN[m[4]] + '</b></div></div></div>';
}
{ const R0 = VIEWS.strat.render;
  VIEWS.strat.render = function(id){
    const d = DEFS[id]; let h = R0.call(this, id);
    h = h.replace('<h1>' + esc(d.name) + '</h1>', '<h1>' + esc(d.name) + ' ' + favStar(id, true) + '</h1>');
    h = h.replace('<div class="toc">', kostka(id) + '<div class="toc">');
    h = h.replace('<div class="grid g2 sec" id="t-learn">', '<div class="advwrap" id="adv"><div class="grid g2 sec" id="t-learn">');
    h = h.replace('<div class="card sec"><h3>Deník obchodů', '</div><div class="card sec"><h3>Deník obchodů') + '<div class="card sec" id="st-ana"></div>';
    return h;
  };
}

/* ---------- Navigace ---------- */
function renderNav(){
  const v = UI.view, a = UI.arg, cnt = {}; STRATS.forEach(d => { if (!d.bench) cnt[d.cat] = (cnt[d.cat] || 0) + 1; });
  const L = (h, ic, t, on, c) => '<a href="#' + h + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '><span><i class="ic" aria-hidden="true">' + ic + '</i>' + t + '</span>' + (c !== undefined ? '<span class="cnt">' + c + '</span>' : '') + '</a>';
  let h = L('prehled', '🏠', 'Přehled', v === 'prehled') + L('strategie', '📚', 'Všechny strategie', v === 'strategie' && !a, NSTRAT) + L('kviz', '🧭', 'Najdi svou strategii', v === 'kviz');
  h += '<div class="grp cat">Kategorie</div>'; for (const k in CATS) h += L('kat-' + k, CAT_ICON[k], CATS[k].name, v === 'strategie' && a === k, cnt[k]).replace('<a ', '<a data-cat="1" ');
  h += '<div class="grp">Lab</div>' + L('obchody', '📒', 'Deník obchodů', v === 'obchody') + L('trh', '🕯️', 'Trh a data', v === 'trh') + L('evoluce', '🧬', 'Evoluce strategií', v === 'evoluce');
  h += '<div class="grp">Naučit se</div>' + L('zaklady', '🧠', 'Základy a psychologie', v === 'zaklady') + L('investice', '🌳', 'Dlouhodobé investování', v === 'investice') + L('slovnik', '📖', 'Slovníček pojmů', v === 'slovnik');
  h += '<div class="grp">Nástroje</div>' + L('nastroje', '🧮', 'Kalkulačky', v === 'nastroje') + L('data', '📂', 'Test na vlastních datech', v === 'data') + L('nastaveni', '⚙️', 'Nastavení a mozek', v === 'nastaveni');
  h += '<div class="navx"><button class="btn small" data-act="tour">👀 Prohlídka</button><button class="btn small" data-act="keys">⌨️ Zkratky</button></div>';
  h += '<div class="note">Vzdělávací nástroj: papírové obchodování bez skutečných příkazů. Výsledky nejsou předpovědí budoucích výnosů ani investičním doporučením.</div>';
  $('#nav').innerHTML = h;
}

/* ---------- Kvíz: najdi svou strategii ---------- */
const QUIZ = [
  { k:'time', q:'Kolik času můžeš tradingu věnovat?', o:[[1,'☕','Pár minut týdně','Mám práci a rodinu, chci to mít jednoduché.'],[2,'⏰','Chvíli každý den','Večer se na trh podívám, ale ne celý den.'],[3,'🖥️','Sedím u grafu','Mám čas sledovat trh v reálném čase.']] },
  { k:'hold', q:'Jak dlouho chceš mít obchod otevřený?', o:[['intra','⚡','Minuty až hodiny','Večer chci mít čistý stůl.'],['swing','🌊','Dny až týdny','Nechám obchod pracovat.'],['long','🌳','Měsíce až roky','Buduju majetek, ne adrenalin.']] },
  { k:'risk', q:'Jak se cítíš, když účet klesne o 20 %?', o:[[1,'😰','Nespím','Chci co nejmenší výkyvy.'],[2,'😬','Nelíbí se mi to','Ale vím, že to k tomu patří.'],[3,'😎','V pohodě','Jde mi o výnos, výkyvy vydržím.']] },
  { k:'style', q:'Co tě na trzích baví nejvíc?', o:[['stat','📊','Čísla a statistika','Pravidla, pravděpodobnosti, žádné pocity.'],['chart','🕯️','Grafy a vzory','Svíčky, úrovně, struktura trhu.'],['fund','📰','Zprávy a firmy','Výsledky, ekonomika, sentiment.'],['passive','😴','Nechci se starat','Ať to běží samo.']] } ];
UI.quiz = { step: 0, ans: {} };
function quizScore(id){
  const m = meta(id), A = UI.quiz.ans, s = UI.stats[id] || {}; let sc = 0;
  const hold = ['min','hod','noc'].includes(m[1]) ? 'intra' : ['dny','tyd'].includes(m[1]) ? 'swing' : 'long';
  sc += hold === A.hold ? 4 : (A.hold === 'swing' || hold === 'swing') ? 1 : -2;
  sc += m[2] <= A.time ? 2 : -3*(m[2] - A.time);
  sc += 2 - 1.5*Math.abs(m[4] - A.risk);
  sc += m[3] === A.style ? 3 : A.style === 'passive' && m[2] === 1 ? 1 : 0;
  if (A.time === 1 && m[0] === 3) sc -= 2; if (A.risk === 1 && m[0] === 3) sc -= 1;
  sc += Math.max(-0.5, Math.min(1, s.sharpe || 0));
  return sc;
}
VIEWS.kviz = {
  render(){
    const Q = UI.quiz;
    if (Q.step >= QUIZ.length){
      const ids = Object.keys(DEFS).filter(id => !DEFS[id].bench), sc = ids.map(id => [id, quizScore(id)]).sort((a, b) => b[1] - a[1]).slice(0, 3), mx = 13;
      return '<div class="quiz card"><div class="qh"><span>🎉</span><h1>Tvoje strategie</h1><p>Podle odpovědí ti sedí tyhle tři. Klikni a podívej se, jak fungují a jak se jim v labu daří.</p></div><div class="qres">'
        + sc.map(([id, v], k) => { const d = DEFS[id], s = UI.stats[id]; return '<a class="qr" href="#s-' + hid(id) + '" style="--cc:var(--c-' + d.cat + ')"><span class="medal">' + ['🥇','🥈','🥉'][k] + '</span><div><b>' + esc(d.name) + '</b><div class="match"><i style="width:' + Math.round(Math.max(30, Math.min(99, v/mx*100))) + '%"></i></div><small>shoda ' + Math.round(Math.max(30, Math.min(99, v/mx*100))) + ' %</small>' + metaRow(d) + '<div class="row"><span>Sharpe v labu ' + nf(s.sharpe, 2) + '</span><span class="' + (s.ret >= 0 ? 'good' : 'bad') + '">' + spct(s.ret, 0) + '</span></div></div></a>'; }).join('')
        + '</div><div class="qnav"><button class="btn" data-act="quiz" data-k="restart">↺ Zkusit znovu</button>' + sc.map(([id]) => isFav(id) ? '' : '<button class="btn" data-act="fav" data-k="' + id + '">☆ Uložit ' + esc(DEFS[id].name.split(' (')[0]) + '</button>').join('') + '</div></div>';
    }
    const q = QUIZ[Q.step];
    return '<div class="quiz card"><div class="qprog">' + QUIZ.map((x, k) => '<i class="' + (k < Q.step ? 'done' : k === Q.step ? 'on' : '') + '"></i>').join('') + '</div><small class="muted">Otázka ' + (Q.step + 1) + ' ze ' + QUIZ.length + '</small><h1>' + q.q + '</h1><div class="qopts">'
      + q.o.map(o => '<button class="qo' + (Q.ans[q.k] === o[0] ? ' on' : '') + '" data-act="quiz" data-k="' + q.k + ':' + o[0] + '"><span class="e">' + o[1] + '</span><b>' + o[2] + '</b><small>' + o[3] + '</small></button>').join('') + '</div>'
      + (Q.step ? '<div class="qnav"><button class="btn" data-act="quiz" data-k="back">← Zpět</button></div>' : '') + '</div>';
  }
};

/* ---------- Slovníček ---------- */
UI.gq = '';
VIEWS.slovnik = {
  render(){
    return '<div class="page-h"><div><h1>Slovníček pojmů</h1><p>Všechny zkratky a pojmy z labu lidsky. Tip: v celé aplikaci můžeš najet myší (nebo ťuknout) na <span class="gl">tečkovaně podtržené</span> slovo a vysvětlení se ukáže samo.</p></div></div>'
      + '<div class="card"><input type="search" id="g-q" class="bigsearch" placeholder="🔍 Hledej pojem, třeba drawdown, Sharpe, FVG…" value="' + esc(UI.gq) + '" aria-label="Hledat v slovníčku"><div id="g-list" class="glist"></div></div>'
      + '<div class="grid g2 sec"><div class="card"><h3>✅ Co lab umí</h3><ul class="rules"><li>Obchodovat ' + NSTRAT + ' strategií najednou na skutečných datech NQ, akcií, ETF a makra, bez rizika.</li><li>Každý obchod vyhodnotit, oznámkovat a vysvětlit, proč vznikl.</li><li>Učit se: pravděpodobnostní filtr podle kontextu a evoluce parametrů s ověřením mimo vzorek.</li><li>Ukázat, jak strategie fungují, krok za krokem tak, abys je mohl obchodovat sám.</li><li>Otestovat strategie na tvých vlastních datech (CSV).</li></ul></div>'
      + '<div class="card"><h3>⚠️ Co lab neumí</h3><ul class="rules"><li>Předpovědět budoucnost. Minulé výsledky nejsou zárukou.</li><li>Zadávat skutečné příkazy u brokera. Všechno je na papíře.</li><li>Přesně napodobit skluz a frontu příkazů. Skutečné výsledky budou o něco horší.</li><li>Mít víc než ~35 dní minutových dat zdarma (omezení Yahoo). Intraday statistiky proto rostou postupně.</li><li>Nahradit tvůj úsudek, řízení rizika a psychiku. To je na tobě.</li></ul></div></div>';
  },
  update(a, full){
    if (!full) return; const q = norm(UI.gq), groups = {};
    GLOSS.filter(g => !q || norm(g.t + ' ' + g.s + ' ' + g.a.join(' ')).includes(q)).forEach(g => (groups[g.g] = groups[g.g] || []).push(g));
    setH('g-list', Object.keys(groups).length ? Object.entries(groups).map(([k, L]) => '<h3>' + k + '</h3>' + L.map(g => '<details class="gitem"><summary><b>' + g.t + '</b><span>' + esc(g.s) + '</span></summary><p>' + esc(g.l) + '</p></details>').join('')).join('') : '<p class="muted">Nic takového ve slovníčku není.</p>');
  }
};

/* ---------- Kalkulačky ---------- */
UI.calc = { acct: 50000, rp: 1, stop: 20, ins: 'MNQ', rr: 2, wr: 45, mcN: 100, mcR: 1, seed: 1 };
const INS = { NQ: 20, MNQ: 2, ES: 50, MES: 5 };
VIEWS.nastroje = {
  render(){
    const C = UI.calc, inp = (id, v, l, st, mn, mx) => '<label class="fld"><span>' + l + '</span><input type="number" id="' + id + '" value="' + v + '" step="' + st + '" min="' + mn + '" max="' + mx + '"></label>';
    return '<div class="page-h"><div><h1>Kalkulačky</h1><p>Nástroje, které používají profesionálové před každým obchodem. Všechno se počítá hned, jak píšeš.</p></div></div>'
      + '<div class="grid g2"><div class="card"><h3>📏 Velikost pozice <small>kolik kontraktů koupit</small></h3><div class="fgrid">' + inp('c-acct', C.acct, 'Velikost účtu ($)', 1000, 100, 1e8) + inp('c-rp', C.rp, 'Riziko na obchod (%)', 0.25, 0.1, 10) + inp('c-stop', C.stop, 'Stop (bodů)', 1, 0.25, 2000)
      + '<label class="fld"><span>Kontrakt</span><select id="c-ins">' + Object.keys(INS).map(k => '<option' + (k === C.ins ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label></div><div id="c-pos" class="calc-out"></div></div>'
      + '<div class="card"><h3>⚖️ Risk : Reward <small>kolik musíš vyhrávat</small></h3><div class="fgrid">' + inp('c-rr', C.rr, 'Cíl (násobek rizika R)', 0.25, 0.25, 20) + inp('c-wr', C.wr, 'Tvoje úspěšnost (%)', 1, 1, 99) + '</div><div id="c-rrout" class="calc-out"></div></div></div>'
      + '<div class="card sec"><h3>🎲 Simulátor 100 obchodů <small>Monte Carlo: jak může vypadat budoucnost se stejnou výhodou</small></h3><div class="fgrid">' + inp('c-mcN', C.mcN, 'Počet obchodů', 10, 10, 500) + inp('c-mcR', C.mcR, 'Riziko na obchod (%)', 0.25, 0.1, 10) + '<div class="fld"><span>&nbsp;</span><button class="btn primary" data-act="mc">🎲 Přehrát znovu</button></div></div>'
      + '<p class="muted" style="margin:6px 0 10px;font-size:13px">Úspěšnost a cíl se berou z kalkulačky Risk : Reward. 40 náhodných budoucností se stejnými pravidly. Všimni si, jak různě může dopadnout i stejná strategie.</p><canvas id="cv-mc" class="cv"></canvas><div id="c-mcout" class="ltiles" style="margin-top:12px"></div></div>'
      + '<div class="card sec"><h3>🕐 Důležité časy v Praze <small>NY je obvykle o 6 hodin pozadu</small></h3><div class="times">' + [['00:00','Otevření týdne (neděle) a Asie'],['08:00–11:00','Londýnská killzóna'],['14:30','Makro zprávy USA (CPI, NFP)'],['15:30','Otevření burzy v New Yorku'],['15:30–17:00','Newyorská killzóna'],['16:00–17:00','ICT Silver Bullet'],['16:30','Konec Initial Balance'],['18:00–19:30','Oběd v NY, nižší aktivita'],['20:00','Rozhodnutí Fedu (FOMC)'],['22:00','Zavření burzy']].map(([t, l]) => '<div><b>' + t + '</b><span>' + l + '</span></div>').join('') + '</div><p class="muted" style="font-size:12.5px;margin:8px 0 0">Pozor na pár týdnů v březnu a na přelomu října a listopadu: USA a Evropa mění čas v jiné dny a rozdíl je jen 5 hodin.</p></div>';
  },
  update(a, full){ if (full) calcAll(true); }
};
function calcAll(redrawMc){
  const C = UI.calc, g = id => { const el = document.getElementById(id); return el ? el.value : null; };
  for (const k of ['acct','rp','stop','rr','wr','mcN','mcR']){ const v = g('c-' + k); if (v !== null && v !== '' && isFinite(+v)) C[k] = +v; } const ins = g('c-ins'); if (ins) C.ins = ins;
  const risk$ = C.acct*C.rp/100, per = C.stop*INS[C.ins], q = Math.floor(risk$/per), real = q*per;
  setH('c-pos', q >= 1 ? '<div class="bigres">' + q + ' <span>' + C.ins + '</span></div><p>Riskuješ <b>' + money(real) + '</b> (' + pct(real/C.acct, 2) + ' účtu). Každý bod pohybu = <b>' + money(q*INS[C.ins]) + '</b>.</p>' : '<div class="bigres bad">0 <span>' + C.ins + '</span></div><p>Na tak velký stop je i 1 kontrakt moc (riziko ' + money(per) + ' = ' + pct(per/C.acct, 2) + ' účtu). Zkus mikro kontrakt nebo menší stop.</p>');
  const be = 1/(1 + C.rr), w = C.wr/100, exp = w*C.rr - (1 - w);
  setH('c-rrout', '<div class="rrbar"><i style="width:' + (be*100) + '%"></i><b style="left:' + (w*100) + '%"></b></div><p>Při cíli <b>' + nf(C.rr, 2) + 'R</b> ti stačí vyhrát <b>' + pct(be, 0) + '</b> obchodů, abys byl na nule.</p><p>S úspěšností ' + pct(w, 0) + ' vyděláš průměrně <b class="' + (exp >= 0 ? 'good' : 'bad') + '">' + fR(exp) + '</b> na obchod' + (exp >= 0 ? ' 👍' : '. Takhle by sis účet postupně vynuloval 👎') + '</p>');
  if (redrawMc) monteCarlo();
}
function monteCarlo(){
  const C = UI.calc, cv = document.getElementById('cv-mc'); if (!cv) return; const rng = makeRng(C.seed*97 + 13), N = Math.round(clamp(C.mcN, 10, 500)), r = clamp(C.mcR, 0.1, 10)/100, w = clamp(C.wr, 1, 99)/100, rr = clamp(C.rr, 0.1, 20);
  const runs = [], ends = [], dds = [], streaks = [];
  for (let k = 0; k < 40; k++){ let e = 100, pk = 100, dd = 0, st = 0, mst = 0; const v = [100]; for (let i = 0; i < N; i++){ const win = rng() < w; e *= 1 + (win ? rr*r : -r); if (win) st = 0; else { st++; mst = Math.max(mst, st); } pk = Math.max(pk, e); dd = Math.max(dd, 1 - e/pk); v.push(e); } runs.push(v); ends.push(e); dds.push(dd); streaks.push(mst); }
  const srt = ends.slice().sort((a, b) => a - b), med = srt[20], best = runs[ends.indexOf(srt[39])], worst = runs[ends.indexOf(srt[0])];
  const series = runs.map(v => ({ v, color: COL['--muted'], w: 0.6 })).concat([{ v: best, color: COL['--good'], w: 2, label: 'nejlepší' }, { v: worst, color: COL['--bad'], w: 2, label: 'nejhorší' }]);
  lineChart(cv, { h: 260, series, x: runs[0].map((_, i) => 'obchod ' + i), refY: 100, yfmt: v => nf(v, 0), tfmt: v => nf(v, 1) });
  const T = (l, v) => '<div class="ltile"><div class="l">' + l + '</div><div class="v">' + v + '</div></div>';
  setH('c-mcout', T('Střední výsledek', signed(med/100 - 1, x => spct(x, 0))) + T('Nejhorší z 40', signed(srt[0]/100 - 1, x => spct(x, 0))) + T('Nejlepší z 40', signed(srt[39]/100 - 1, x => spct(x, 0))) + T('Šance na propad nad 20 %', pct(dds.filter(d => d > 0.2).length/40, 0)) + T('Typická série proher', Math.round(mean(streaks)) + '× za sebou'));
}

/* ---------- Vysvětlivky (tooltip) ---------- */
function decorate(root){
  (root || document).querySelectorAll('#view th, #view .ltile .l, #view dt, #view h3, #view .legend span').forEach(el => {
    if (el.dataset.g || el.closest('.gl-skip')) return; const raw = norm(el.childNodes[0] && el.childNodes[0].nodeType === 3 ? el.childNodes[0].textContent : el.textContent).replace(/[↓↑]/g, '').trim();
    const g = GMAP[raw]; if (!g) return; el.dataset.g = g.k; el.classList.add('gl'); if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  });
}
const GK = {}; GLOSS.forEach(g => GK[g.k] = g);
function showTip(el){
  const g = GK[el.dataset.g]; if (!g) return; let tp = document.getElementById('gtip'); if (!tp){ tp = document.createElement('div'); tp.id = 'gtip'; tp.setAttribute('role', 'tooltip'); document.body.appendChild(tp); }
  tp.innerHTML = '<b>' + g.t + '</b><p>' + esc(g.s) + '</p><small>' + esc(g.l) + '</small>'; tp.style.display = 'block';
  const r = el.getBoundingClientRect(), tw = Math.min(320, window.innerWidth - 20); tp.style.width = tw + 'px';
  let x = r.left + r.width/2 - tw/2; x = Math.max(10, Math.min(window.innerWidth - tw - 10, x)); tp.style.left = x + 'px';
  const th = tp.offsetHeight; tp.style.top = (r.bottom + th + 12 < window.innerHeight ? r.bottom + 8 : Math.max(8, r.top - th - 8)) + 'px';
}
function hideTip(){ const tp = document.getElementById('gtip'); if (tp) tp.style.display = 'none'; }
function afterRender(){ decorate(); hideTip(); }
{ const U = {}; for (const k in VIEWS) U[k] = VIEWS[k].update; for (const k in VIEWS){ const u = VIEWS[k].update; if (!u) continue; VIEWS[k].update = function(a, full){ u.call(this, a, full); if (full || UI.tick % 3 === 0) decorate(); }; } }

/* ---------- Modální okna: prohlídka, hledání, zkratky ---------- */
function modal(html, cls){
  closeModal(); const m = document.createElement('div'); m.id = 'modal'; m.className = 'modal ' + (cls || ''); m.innerHTML = '<div class="mbox" role="dialog" aria-modal="true">' + html + '</div>';
  m.addEventListener('click', e => { if (e.target === m) closeModal(); }); document.body.appendChild(m);
  const f = m.querySelector('input,button,a'); if (f) f.focus(); return m;
}
function closeModal(){ const m = document.getElementById('modal'); if (m) m.remove(); }
const TOUR = [
  ['🧬','Vítej ve Strategy Labu','Tady obchoduje ' + NSTRAT + ' slavných obchodních strategií najednou. Od ICT a skalpů po Warrena Buffetta. Všechno jen naoko, na papíře, ale na skutečných datech z trhu.'],
  ['🏆','Žebříček','Na přehledu vidíš, které strategii se daří. Nejdůležitější je <b>Sharpe</b>: výnos za každou jednotku nervů. Nad 1 je super. Na každý pojem můžeš najet myší a ukáže se vysvětlení.'],
  ['📚','Každá strategie má svou stránku','Najdeš tam, jak funguje jednou větou, pravidla od autora, návod krok za krokem a všechny její obchody s hodnocením A–D.'],
  ['🧠','Strategie se samy učí','Po každém obchodu si zapamatují, v jaké situaci fungují. Občas zkusí lepší nastavení, ale přijmou ho, jen když obstojí i na datech, která neviděly.'],
  ['🧭','Kde začít?','Udělej krátký kvíz a lab ti najde strategie, které ti sedí. Hvězdičkou ☆ si je ulož do oblíbených. Hledání otevřeš klávesou <kbd>/</kbd>.'] ];
function tour(k){
  k = k || 0; const t = TOUR[k];
  modal('<div class="tour"><span class="te">' + t[0] + '</span><h2>' + t[1] + '</h2><p>' + t[2] + '</p><div class="tdots">' + TOUR.map((_, i) => '<i class="' + (i === k ? 'on' : '') + '"></i>').join('') + '</div><div class="tnav">' + (k ? '<button class="btn" data-act="tour" data-k="' + (k - 1) + '">← Zpět</button>' : '<button class="btn" data-act="close">Přeskočit</button>') + (k < TOUR.length - 1 ? '<button class="btn primary" data-act="tour" data-k="' + (k + 1) + '">Dál →</button>' : '<a class="btn primary" href="#kviz" data-act="close">🧭 Udělat kvíz</a><button class="btn" data-act="close">Hotovo</button>') + '</div></div>');
  PREF.onboard = true; savePref();
}
function palette(){
  const m = modal('<input type="search" id="pal-q" class="bigsearch" placeholder="Hledej strategii, stránku nebo pojem…" aria-label="Hledat" autocomplete="off"><div id="pal-l" class="pal"></div><div class="muted" style="font-size:12px;margin-top:8px">↑ ↓ vybrat · Enter otevřít · Esc zavřít</div>', 'top');
  const items = [['🏠','Přehled','#prehled'],['📊','Reporty a analýzy','#reporty'],['📚','Všechny strategie','#strategie'],['🧭','Najdi svou strategii (kvíz)','#kviz'],['📒','Deník obchodů','#obchody'],['🕯️','Trh a data','#trh'],['🧬','Evoluce strategií','#evoluce'],['🧠','Základy a psychologie','#zaklady'],['🌳','Dlouhodobé investování','#investice'],['📖','Slovníček pojmů','#slovnik'],['🧮','Kalkulačky','#nastroje'],['📂','Test na vlastních datech','#data'],['⚙️','Nastavení a mozek','#nastaveni']]
    .map(([i, t, h]) => ({ i, t, h, s: 'stránka' })).concat(STRATS.filter(d => !d.bench).map(d => ({ i: CAT_ICON[d.cat], t: d.name, h: '#s-' + hid(d.id), s: CATS[d.cat].name + (isFav(d.id) ? ' · ★' : '') + ' · ' + d.info.who }))).concat(GLOSS.map(g => ({ i: '📖', t: g.t, h: '#slovnik', s: g.s, g: g.t })));
  let sel = 0, cur = items;
  const draw = () => { const q = norm(document.getElementById('pal-q').value); cur = items.filter(x => !q || norm(x.t + ' ' + x.s).includes(q)).slice(0, 9); sel = Math.min(sel, Math.max(0, cur.length - 1));
    document.getElementById('pal-l').innerHTML = cur.length ? cur.map((x, k) => '<a href="' + x.h + '" class="' + (k === sel ? 'on' : '') + '" data-act="palgo" data-g="' + esc(x.g || '') + '"><span class="pi">' + x.i + '</span><span><b>' + esc(x.t) + '</b><small>' + esc(x.s).slice(0, 90) + '</small></span></a>').join('') : '<p class="muted">Nic nenalezeno.</p>'; };
  const q = document.getElementById('pal-q'); q.addEventListener('input', () => { sel = 0; draw(); });
  q.addEventListener('keydown', e => { if (e.key === 'ArrowDown'){ sel = Math.min(cur.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp'){ sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter' && cur[sel]){ if (cur[sel].g) UI.gq = cur[sel].g; location.hash = cur[sel].h; closeModal(); if (cur[sel].h === '#slovnik' && UI.view === 'slovnik') renderView(); } });
  draw();
}
function keysHelp(){
  modal('<h2>⌨️ Klávesové zkratky</h2><div class="keys">' + [['/','Hledat cokoli'],['Ctrl/⌘ + K','Hledat cokoli'],['?','Tahle nápověda'],['T','Světlý / tmavý režim'],['+ / −','Větší / menší písmo'],['G pak P','Přehled'],['G pak S','Všechny strategie'],['G pak K','Kvíz'],['Esc','Zavřít okno']].map(([k, l]) => '<div><kbd>' + k + '</kbd><span>' + l + '</span></div>').join('') + '</div><div class="tnav"><button class="btn primary" data-act="close">Rozumím</button></div>');
}

/* ---------- Ovládání ---------- */
function setFs(v){ PREF.fs = clamp(v, 85, 140); savePref(); const a = document.querySelector('.lapp'); if (a) a.style.zoom = PREF.fs/100; const b = document.getElementById('fsbtn'); if (b) b.title = 'Velikost písma ' + PREF.fs + ' %'; if (UI.lab) setTimeout(() => VIEWS[UI.view].update(UI.arg, true), 50); }
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return; const a = el.dataset.act, k = el.dataset.k;
  switch (a){
    case 'fav': { e.preventDefault(); e.stopPropagation(); const i = PREF.fav.indexOf(k); if (i >= 0) PREF.fav.splice(i, 1); else PREF.fav.push(k); savePref(); toast('<span class="ti">' + (i >= 0 ? '☆' : '⭐') + '</span><div>' + esc(DEFS[k].name) + (i >= 0 ? ' odebrána z oblíbených' : ' přidána do oblíbených') + '</div>', 'evo'); renderView(); break; }
    case 'simple': PREF.simple = !PREF.simple; savePref(); renderView(); break;
    case 'lib': { const [kk, v] = k.split(':'); PREF[kk] = kk === 'lv' ? +v : v; savePref(); renderView(); break; }
    case 'quiz': { const Q = UI.quiz; if (k === 'restart'){ Q.step = 0; Q.ans = {}; } else if (k === 'back') Q.step = Math.max(0, Q.step - 1); else { const [kk, v] = k.split(':'); Q.ans[kk] = isNaN(+v) ? v : +v; Q.step++; } renderView(); window.scrollTo({ top: 0, behavior: 'smooth' }); break; }
    case 'tour': tour(k ? +k : 0); break;
    case 'keys': keysHelp(); break;
    case 'close': closeModal(); break;
    case 'palgo': if (el.dataset.g){ UI.gq = el.dataset.g; } closeModal(); if (el.getAttribute('href') === '#slovnik' && UI.view === 'slovnik') setTimeout(renderView, 0); break;
    case 'mc': UI.calc.seed++; calcAll(true); break;
    case 'jump': { const t = document.getElementById(k), d = t && t.closest('details'); if (d && !d.open){ d.open = true; } break; }
    case 'search': palette(); break;
    case 'fs': setFs(PREF.fs >= 125 ? 100 : PREF.fs + 12.5); break;
    case 'toasts': PREF.toasts = !PREF.toasts; savePref(); el.textContent = PREF.toasts ? '🔔' : '🔕'; el.title = PREF.toasts ? 'Upozornění na obchody zapnutá' : 'Upozornění vypnutá'; toast('<span class="ti">' + (PREF.toasts ? '🔔' : '🔕') + '</span><div>Upozornění na nové obchody ' + (PREF.toasts ? 'zapnuta' : 'vypnuta') + '</div>'); break;
  }
}, true);
document.addEventListener('input', e => { if (e.target.id === 'g-q'){ UI.gq = e.target.value; VIEWS.slovnik.update(null, true); } else if (e.target.id && e.target.id.startsWith('c-')) calcAll(['c-mcN','c-mcR','c-rr','c-wr'].includes(e.target.id)); });
document.addEventListener('change', e => { if (e.target.id === 'c-ins') calcAll(false); });
document.addEventListener('toggle', e => { if (e.target.id === 'adv'){ PREF.adv = e.target.open; savePref(); if (e.target.open && UI.lab) VIEWS[UI.view].update(UI.arg, true); } }, true);
document.addEventListener('mouseover', e => { const el = e.target.closest('[data-g]'); if (el) showTip(el); });
document.addEventListener('mouseout', e => { if (e.target.closest('[data-g]')) hideTip(); });
document.addEventListener('focusin', e => { const el = e.target.closest('[data-g]'); if (el) showTip(el); else hideTip(); });
document.addEventListener('scroll', hideTip, true);
let gPend = 0;
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if (e.key === 'Escape'){ closeModal(); hideTip(); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); palette(); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey || document.getElementById('modal')) return;
  const k = e.key.toLowerCase();
  if (k === '/'){ e.preventDefault(); palette(); }
  else if (k === '?'){ keysHelp(); }
  else if (k === 't'){ const b = document.getElementById('themebtn'); if (b) b.click(); }
  else if (k === '+' || k === '='){ setFs(PREF.fs + 7.5); }
  else if (k === '-'){ setFs(PREF.fs - 7.5); }
  else if (k === 'g'){ gPend = Date.now(); }
  else if (Date.now() - gPend < 1200){ const map = { p: 'prehled', s: 'strategie', k: 'kviz', o: 'obchody', t: 'trh', e: 'evoluce', n: 'nastroje' }; if (map[k]) location.hash = map[k]; gPend = 0; }
});

/* ---------- Horní lišta: hledání, písmo, upozornění ---------- */
(function topbar(){
  const ctrl = document.querySelector('.ltop .ctrl'); if (!ctrl) return;
  const s = document.createElement('button'); s.className = 'sbtn'; s.dataset.act = 'search'; s.innerHTML = '🔍 <span>Hledat</span> <kbd>/</kbd>'; s.setAttribute('aria-label', 'Hledat strategie a pojmy'); ctrl.insertBefore(s, ctrl.firstChild);
  const th = document.getElementById('themebtn');
  const t = document.createElement('button'); t.className = 'themebtn'; t.dataset.act = 'toasts'; t.textContent = PREF.toasts ? '🔔' : '🔕'; t.title = 'Upozornění na nové obchody'; t.setAttribute('aria-label', 'Zapnout nebo vypnout upozornění');
  const f = document.createElement('button'); f.className = 'themebtn'; f.id = 'fsbtn'; f.dataset.act = 'fs'; f.textContent = 'A+'; f.style.fontWeight = '700'; f.style.fontSize = '13px'; f.setAttribute('aria-label', 'Zvětšit písmo');
  if (th){ ctrl.insertBefore(t, th); ctrl.insertBefore(f, th); } else { ctrl.appendChild(t); ctrl.appendChild(f); }
  const sk = document.createElement('a'); sk.href = '#view'; sk.className = 'skip'; sk.textContent = 'Přeskočit na obsah'; sk.addEventListener('click', e => { e.preventDefault(); const v = document.getElementById('view'); v.tabIndex = -1; v.focus(); }); document.body.insertBefore(sk, document.body.firstChild);
  if (PREF.fs !== 100) setFs(PREF.fs);
})();
{ const P0 = VIEWS.prehled.render; let first = true; VIEWS.prehled.render = function(a){ const h = P0.call(this, a); if (first){ first = false; if (!PREF.onboard) setTimeout(() => tour(0), 600); } return h; }; }

