/* ===================== NOVÉ STRATEGIE (v2): Initial Balance, overnight drift, TTM squeeze, Halloween ===================== */

DEF({ id:'ib_break', name:'Initial Balance breakout (Market Profile)', cat:'intraday', tf:'5m', mkts:'NQ', kind:'trade', risk:0.005, minTrades:6,
  params:{
    ibMax:{ v:0.45, min:0.2, max:0.8, step:0.05, label:'Max. šířka IB (× denní ATR)' },
    ext:{ v:1.0, min:0.5, max:2.0, step:0.25, label:'Cíl: prodloužení IB (× šířka IB)' },
    stopMode:{ v:'mid', opts:['mid','opp'], label:'Stop: střed IB / druhá strana' },
    expiry:{ v:840, opts:[720,780,840,900], label:'Příkazy platí do (NY)' },
    shorts:{ v:true, type:'bool', label:'Obchodovat i průraz dolů' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.placed = false; }
    if (st.placed || x.t !== 630) return; st.placed = true;
    let hi = -Infinity, lo = Infinity; for (let k = 0; k < 12; k++){ if (!x.ok(k)) return; hi = Math.max(hi, x.h(k)); lo = Math.min(lo, x.l(k)); }
    if (!x.dok('NQ', 15)) return; const atr = x.di('NQ', 'atr', 14, 1), w = hi - lo; if (!(atr > 0) || !(w > 0) || w > p.ibMax*atr) return;
    const mid = (hi + lo)/2, exp = x.j + (p.expiry - 630), oco = 'ib' + x.d;
    x.buy({ type:'stop', price: hi + NQ_TICK, stop: p.stopMode === 'mid' ? mid : lo - NQ_TICK, target: hi + p.ext*w, exp, oco, flat: 955, reason: 'Úzký Initial Balance (' + nf(w/atr, 2) + ' × ATR), průraz nahoru' });
    if (p.shorts) x.sell({ type:'stop', price: lo - NQ_TICK, stop: p.stopMode === 'mid' ? mid : hi + NQ_TICK, target: lo - p.ext*w, exp, oco, flat: 955, reason: 'Úzký Initial Balance (' + nf(w/atr, 2) + ' × ATR), průraz dolů' });
  },
  info:{ who:'J. Peter Steidlmayer (CBOT) a James Dalton', src:'Mind Over Markets (J. Dalton, 1990); Market Profile CBOT', year:1990,
    idea:'Initial Balance je rozpětí první hodiny obchodování (9:30–10:30 NY). Když je úzké, velcí hráči se ještě nerozhodli a den často „vyrazí“ jedním směrem. Průraz IB pak bývá začátek trendového dne a cena často urazí ještě jednu šířku IB.',
    rules:['V 10:30 NY se změří high a low první hodiny (IB).','Obchoduje se jen úzký IB: šířka nejvýš 0,45 × denní ATR(14). Široký IB znamená spíš range den.','Buy stop nad IB high, sell stop pod IB low (OCO).','Stop na středu IB, cíl jedno prodloužení IB (1 × šířka). Vše se zavírá v 15:55.'],
    basics:['Dalton dělí dny podle IB: úzký IB = šance na trendový den, široký IB = rotace v rozpětí.','Většina dní IB nakonec aspoň jednou prorazí, ale skutečný trend přijde jen někdy. Proto je důležitý cíl a stop.','Funguje nejlíp v kombinaci s kontextem: kde je cena vůči včerejší value area.'],
    fund:'Nepoužívá přímo. Dny se zprávou v 10:00 (ISM) mohou IB rozbít předčasně.', senti:'Kontext jde do EV filtru, lab se učí, ve kterém prostředí průraz IB vydrží.',
    works:'Trendové dny po klidném ránu, dny po kompresi.', fails:'Dny s falešným průrazem a návratem do IB (tzv. failed auction).',
    howto:['Na grafu NQ 5m si v 10:30 NY (Praha 16:30) označ high a low první hodiny.','Porovnej šířku s denním ATR(14). Když je IB užší než asi polovina ATR, je den kandidát.','Zadej buy stop 1 tick nad IB high a sell stop 1 tick pod IB low jako OCO.','Stop na středu IB, cíl o jednu šířku IB dál.','Nevyplněné příkazy zruš ve 14:00 NY, otevřenou pozici zavři před koncem dne.'] } });

DEF({ id:'overnight', name:'Overnight drift (noční výnos)', cat:'quant', tf:'5m', mkts:'NQ', kind:'trade', risk:0.01, minTrades:10,
  params:{
    stopAtr:{ v:1.0, min:0.5, max:2.0, step:0.1, label:'Stop (× denní ATR)' },
    trend:{ v:true, type:'bool', label:'Jen nad SMA denní' },
    trendLen:{ v:100, min:20, max:200, step:10, label:'Délka SMA' },
    noFri:{ v:true, type:'bool', label:'Nedržet přes víkend' } },
  init(){ return {}; },
  onBar(x, p){
    const L = x.pos();
    if (L){ if (x.d !== L.eD && x.t === 575) x.exit(L, 'TIME'); return; }
    if (x.t !== 955 || x.orders().length || !x.dok('NQ', p.trendLen + 2)) return;
    if (p.noFri && x.W.cal.get(x.d).wd === 5) return;
    if (p.trend && x.dc('NQ', 1) < x.di('NQ', 'sma', p.trendLen, 1)) return;
    const atr = x.di('NQ', 'atr', 14, 1); if (!(atr > 0)) return;
    x.buy({ stop: x.c() - p.stopAtr*atr, reason: 'Nákup v 15:55 NY, prodej po otevření 9:35: noční prémie' });
  },
  info:{ who:'Cliff, Cooper & Gulen; Kelly & Clark', src:'„Return differences between trading and non-trading hours“ (M. Cliff, M. Cooper, H. Gulen, 2008)', year:2008,
    idea:'Studie opakovaně ukazují, že velká část výnosu amerických akcií vzniká přes noc, mezi zavřením a otevřením, a ne během dne. Strategie proto drží NQ jen přes noc a přes den je v hotovosti.',
    rules:['Nákup v 15:55 NY (Praha 21:55).','Prodej druhý den v 9:35 NY po otevření.','Jen když je trh nad denní SMA100 (býčí režim). Přes víkend se nedrží.','Stop 1 × denní ATR(14) jako pojistka proti nočnímu šoku.'],
    basics:['Noční výnos je jedna z nejstabilnějších anomálií, ale ne každý rok.','Riziko je mezera při otevření: stop se v noci může vyplnit hůř.','Poplatky a skluz se platí každý den, proto rozhoduje levná exekuce.'],
    fund:'Nepoužívá přímo. Výsledky firem po zavření trhu dělají největší noční pohyby.', senti:'Kontext jde do EV filtru: lab zjišťuje, v jakém sentimentu noc vydělává.',
    works:'Býčí trhy, období klidu.', fails:'Noční šoky (geopolitika, výsledky firem), medvědí trhy.',
    howto:['Každý obchodní den v 15:55 NY zkontroluj, jestli je NQ nad SMA100 na denním grafu.','Pokud ano, kup NQ (nebo MNQ) těsně před zavřením.','Nastav stop 1 × denní ATR pod vstup.','Ráno v 9:35 NY pozici prodej, ať se stalo cokoli.','V pátek nekupuj, víkend je zbytečné riziko.'] } });

DEF({ id:'ttm_squeeze', name:'TTM Squeeze (John Carter)', cat:'swing', tf:'1d', mkts:'NQ', kind:'trade', risk:0.01, minTrades:8,
  params:{
    kc:{ v:1.5, min:1.0, max:2.5, step:0.25, label:'Keltner šířka (× ATR)' },
    minSq:{ v:5, min:2, max:15, step:1, label:'Min. dnů ve squeeze' },
    stopAtr:{ v:2.0, min:1.0, max:3.5, step:0.25, label:'Stop (× ATR)' },
    exitEma:{ v:10, min:5, max:30, step:1, label:'Výstup: close pod EMA' },
    maxHold:{ v:15, min:5, max:40, step:1, label:'Max. držení (dny)' },
    shorts:{ v:false, type:'bool', label:'Obchodovat i shorty' } },
  init(){ return {}; },
  onBar(x, p){
    const L = x.pos('NQ');
    if (L){ const e = x.di('NQ', 'ema', p.exitEma); if ((L.side > 0 ? x.dc('NQ') < e : x.dc('NQ') > e)) x.exit(L, 'SIG', 'close'); else if (x.d - L.eD >= p.maxHold) x.exit(L, 'TIME', 'close'); return; }
    if (!x.dok('NQ', 60)) return;
    const sq = k => 2*x.di('NQ', 'std', 20, k) < p.kc*x.di('NQ', 'atr', 20, k);
    if (sq(0) || !sq(1)) return; for (let k = 1; k <= p.minSq; k++) if (!sq(k)) return;
    const c = x.dc('NQ'), mom = c - x.di('NQ', 'sma', 20), a = x.di('NQ', 'atr', 20);
    if (mom > 0 && c > x.dc('NQ', 5)) x.buy('NQ', { type:'close', stopDist: p.stopAtr*a, riskRef: p.stopAtr*a, reason: 'Squeeze uvolněn po ' + p.minSq + '+ dnech, momentum nahoru' });
    else if (p.shorts && mom < 0 && c < x.dc('NQ', 5)) x.sell('NQ', { type:'close', stopDist: p.stopAtr*a, riskRef: p.stopAtr*a, reason: 'Squeeze uvolněn, momentum dolů' });
  },
  info:{ who:'John F. Carter (Simpler Trading)', src:'Mastering the Trade (J. Carter, 2005); Bollinger & Keltner pásma', year:2005,
    idea:'Volatilita se střídá: po klidu přichází pohyb. Když se Bollingerova pásma stáhnou dovnitř Keltnerova kanálu, trh je „stlačená pružina“. Jakmile se uvolní, vstupuje se ve směru momenta.',
    rules:['Squeeze: Bollinger(20, 2σ) uvnitř Keltner(20, 1,5 × ATR) aspoň 5 dní.','Signál: první den, kdy squeeze skončí.','Long, když je close nad SMA20 a výš než před 5 dny. Shorty volitelně zrcadlově.','Stop 2 × ATR, výstup při close pod EMA10 nebo po 15 dnech.'],
    basics:['Squeeze neříká směr, jen že přijde pohyb. Směr dává momentum.','Nejlepší signály přicházejí po dlouhé kompresi.','Stejný princip jako Crabelovo NR7: komprese předchází expanzi.'],
    fund:'Nepoužívá přímo.', senti:'Kontext jde do EV filtru.',
    works:'Po dlouhém klidu, před velkými zprávami a na začátku trendu.', fails:'Falešná uvolnění, která se hned vrátí do klidu.',
    howto:['Na denním grafu NQ přidej indikátor „TTM Squeeze“ nebo Bollinger(20,2) a Keltner(20,1.5).','Čekej, až squeeze trvá aspoň 5 dní (tečky jsou červené).','První den po uvolnění (zelená tečka) zkontroluj momentum: cena nad SMA20 a výš než před týdnem.','Kup na close, stop 2 × ATR.','Drž, dokud close nespadne pod EMA10, nejdéle 3 týdny.'] } });

DEF({ id:'halloween', name:'Halloween efekt (Sell in May)', cat:'quant', tf:'1d', mkts:'NQ', kind:'trade', minTrades:3,
  params:{ start:{ v:11, min:9, max:12, step:1, label:'Nákup: měsíc' }, end:{ v:5, min:4, max:7, step:1, label:'Prodej: měsíc' }, trend:{ v:false, type:'bool', label:'Jen nad SMA200' } },
  init(){ return {}; },
  onBar(x, p){
    const cal = x.W.cal, m = cal.get(x.d).m, inSeason = p.start > p.end ? (m >= p.start || m < p.end) : (m >= p.start && m < p.end), L = x.pos('NQ');
    if (L){ if (!inSeason) x.exit(L, 'TIME', 'close'); return; }
    if (!inSeason || !x.dok('NQ', 205)) return;
    if (p.trend && x.dc('NQ') < x.di('NQ', 'sma', 200)) return;
    x.buy('NQ', { type:'close', alloc: 1, riskRef: 3*x.di('NQ', 'atr', 10), reason: 'Sezóna ' + p.start + '. – ' + p.end + '. měsíc: historicky silnější půlrok' });
  },
  info:{ who:'Bouman & Jacobsen; Jacobsen & Zhang', src:'„The Halloween Indicator, Sell in May and Go Away“ (S. Bouman, B. Jacobsen, American Economic Review, 2002)', year:2002,
    idea:'Akcie historicky vydělávaly mnohem víc od listopadu do dubna než od května do října. Efekt byl nalezen ve většině zemí a přes 300 let dat. Strategie drží NQ jen v silném půlroce.',
    rules:['Nákup na close prvního obchodního dne listopadu.','Prodej na close prvního obchodního dne května.','Mezi tím hotovost. Volitelně jen nad SMA200.'],
    basics:['Efekt je statisticky silný na dlouhých datech, ale v jednotlivých letech často selže.','Je to spíš doplněk než samostatný systém: méně času v trhu = menší riziko.','Daně a poplatky jsou minimální, obchoduje se dvakrát ročně.'],
    fund:'Nepoužívá.', senti:'Nepoužívá, jde čistě o kalendář.',
    works:'Dlouhodobě, napříč trhy.', fails:'Silná léta (například 2020), kdy hotovost zaostane.',
    howto:['V kalendáři si označ první obchodní den listopadu a května.','V listopadu kup širokou ETF (QQQ, S&P 500).','V květnu prodej a drž hotovost nebo krátké dluhopisy.','Hodnoť po desetiletích, ne po jednotlivých letech.'] } });

/* benchmark Buy & Hold vždy na konci seznamu */
{ const k = STRATS.findIndex(d => d.id === 'bh'); if (k >= 0) STRATS.push(STRATS.splice(k, 1)[0]); }
