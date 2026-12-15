/* ===================== STRATEGIE: skalping, ICT, intraday (NQ 1m/5m) ===================== */
const CATS = {
  scalp:    { name:'Skalping',             short:'Skalp' },
  ict:      { name:'ICT / Smart Money',    short:'ICT' },
  intraday: { name:'Intraday',             short:'Intraday' },
  swing:    { name:'Swing',                short:'Swing' },
  trend:    { name:'Trend following',      short:'Trend' },
  quant:    { name:'Kvantové',             short:'Kvant' },
  event:    { name:'Fundamenty a sentiment', short:'Fund./sent.' },
  invest:   { name:'Dlouhodobé investování', short:'Investice' },
};
const STRATS = [];
const DEF = d => { d.intra = ['1m','5m','15m','60m'].includes(d.tf); STRATS.push(d); return d; };
const sc = x => x.c() / 20000;                       // převod „bodů NQ při 20 000“ na aktuální cenovou hladinu
const newsNear = (x, mins) => x.eventsToday().some(e => Math.abs(x.t - e.clock) <= mins || (x.t >= e.clock && x.t - e.clock <= mins));
function pivot5(s, e, len, dir, look){
  for (let b = e - len; b >= Math.max(s.base + len, e - look); b--){
    const v = dir > 0 ? s.h(b) : s.l(b); let ok = true;
    for (let k = b - len; k <= b + len; k++){ if (k === b) continue; if (dir > 0 ? s.h(k) >= v : s.l(k) <= v){ ok = false; break; } }
    if (ok) return v;
  }
  return null;
}

DEF({ id:'vwap_scalp', name:'VWAP σ skalp', cat:'scalp', tf:'1m', mkts:'NQ', kind:'trade', risk:0.003, minTrades:10,
  params:{
    band:{ v:2.0, min:1.5, max:3.0, step:0.25, label:'Odchylka od VWAP (σ)' },
    stopAtr:{ v:1.5, min:0.6, max:3.0, step:0.1, label:'Stop (× ATR 1m)' },
    rsiLen:{ v:7, min:3, max:14, step:1, label:'Délka RSI' },
    rsiX:{ v:25, min:10, max:40, step:5, label:'RSI práh (long pod, short nad 100−x)' },
    timeStop:{ v:20, min:6, max:45, step:3, label:'Časový stop (min)' },
    trendFilter:{ v:true, type:'bool', label:'Neobchodovat proti strmému VWAP' },
    slopeMax:{ v:0.8, min:0.2, max:2.0, step:0.1, label:'Max. sklon VWAP za 30 min (× ATR)' },
    maxTrades:{ v:6, min:2, max:10, step:1, label:'Max. obchodů za den' } },
  init(){ return { day:-1, n:0 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.n = 0; }
    if (!x.inWin(585, 930) || x.pos() || x.orders().length || st.n >= p.maxTrades || newsNear(x, 10)) return;
    const vw = x.vwap(), sd = x.X('vstd'), c = x.c(), a = x.atr(14); if (!(sd > 0) || !(a > 0)) return;
    if (p.trendFilter){ const j0 = x.j - 30; if (x.W.m1.has(j0) && Math.abs(vw - x.W.m1.X('vwap', j0)) > p.slopeMax*a) return; }
    const z = (c - vw)/sd, r = x.rsi(p.rsiLen);
    if (z < -p.band && r < p.rsiX){ x.buy({ stop: c - p.stopAtr*a, target: vw, timeStop: p.timeStop, flat: 955, reason: 'Cena ' + nf(-z,1) + 'σ pod VWAP, RSI(' + p.rsiLen + ') ' + nf(r,0) + ' → návrat k VWAP' }); st.n++; }
    else if (z > p.band && r > 100 - p.rsiX){ x.sell({ stop: c + p.stopAtr*a, target: vw, timeStop: p.timeStop, flat: 955, reason: 'Cena ' + nf(z,1) + 'σ nad VWAP, RSI(' + p.rsiLen + ') ' + nf(r,0) + ' → návrat k VWAP' }); st.n++; }
  },
  info:{ who:'Prop desky a market makeři; VWAP je institucionální benchmark exekuce', src:'Princip VWAP benchmarku (Berkowitz, Logue & Noser, 1988); praxe prop firem', year:1988,
    idea:'VWAP je průměrná cena vážená objemem, za kterou dnes obchodovaly instituce. Když cena v klidném dni uteče o 2 a více směrodatných odchylek od VWAP, fondy nechtějí kupovat draze ani prodávat levně a cena se často vrací. Skalp bere jen tenhle návrat.',
    rules:['Okno: 9:45–15:30 NY (Praha 15:45–21:30), mimo 10 minut kolem makro zpráv.','Long: cena ≥ 2σ pod VWAP a RSI(7) < 25. Short zrcadlově.','Cíl: VWAP v okamžiku vstupu. Stop: 1,5 × ATR(14) na 1m.','Časový stop 20 minut: skalp, který nefunguje hned, nefunguje vůbec.','Filtr trendu: když VWAP za 30 minut stoupl nebo klesl o víc než 0,8 ATR, je to trendový den a nefaduje se.'],
    basics:['Skalp žije z vysoké úspěšnosti a malého RR, proto rozhodují poplatky a skluz. Počítej je vždycky.','VWAP se resetuje každý den v 9:30. Ráno je nestabilní, proto se začíná až v 9:45.','Na trendových dnech tahle strategie systematicky prodělává. Rozpoznat režim dne je polovina hry.'],
    fund:'Fundamenty přímo nepoužívá. Před makro zprávou se neobchoduje, protože fade proti zprávě je hazard.',
    senti:'Kontext (Fear & Greed, denní trend) jde do pravděpodobnostního filtru. Lab se učí, ve kterém prostředí fade funguje.',
    works:'Range dny, oběd, nízká volatilita a dny bez zpráv.', fails:'Trendové dny, dny CPI/FOMC a otevření s velkým gapem.',
    howto:['Na grafu NQ 1m přidej VWAP s pásmy ±2σ (TradingView: VWAP → Bands Multiplier 2).','Přidej RSI(7) a ATR(14).','Mezi 9:45 a 15:30 NY čekej, až cena zavře za pásmem 2σ a RSI bude pod 25 (nebo nad 75).','Vstup trhem, stop 1,5 ATR za vstupem, cíl na VWAP.','Když do 20 minut obchod nedojde do cíle, zavři ho ručně.','Veď deník: zapisuj, jestli byl den range nebo trend. Za 50 obchodů uvidíš, kde je tvoje výhoda.'] } });

DEF({ id:'brooks_h2', name:'Al Brooks H2/L2 skalp', cat:'scalp', tf:'5m', mkts:'NQ', kind:'trade', risk:0.004, minTrades:8,
  params:{
    targetR:{ v:1.0, min:0.6, max:2.5, step:0.1, label:'Cíl (R)' },
    minTrend:{ v:7, min:5, max:10, step:1, label:'Min. svíček z 10 na straně EMA20' },
    touch:{ v:0.6, min:0.2, max:1.5, step:0.1, label:'Pullback k EMA20 do (× ATR)' },
    maxRisk:{ v:2.0, min:1.0, max:4.0, step:0.25, label:'Max. riziko (× ATR)' },
    shorts:{ v:true, type:'bool', label:'Obchodovat i L2 shorty' },
    maxTrades:{ v:4, min:1, max:8, step:1, label:'Max. obchodů za den' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.n = 0; st.cnt = 0; st.pb = false; st.dir = 0; }
    if (!x.inWin(575, 930) || !x.ok(13)) return;
    const e = x.ema(20), e3 = x.ema(20, 3), a = x.atr(14); let up = 0, dn = 0;
    for (let k = 0; k < 10; k++){ if (x.c(k) > x.ema(20, k)) up++; else dn++; }
    const dir = (e > e3 && up >= p.minTrend) ? 1 : (e < e3 && dn >= p.minTrend && p.shorts) ? -1 : 0;
    if (dir !== st.dir){ st.dir = dir; st.cnt = 0; st.pb = false; }
    if (!dir) return;
    const H = k => dir > 0 ? x.h(k) : -x.l(k), Lw = k => dir > 0 ? x.l(k) : -x.h(k);
    if (!st.pb){ if (H(0) < H(1)){ st.pb = true; st.cnt = 0; st.ext = H(1); st.low = Lw(0); } return; }
    st.low = Math.min(st.low, Lw(0));
    if (H(0) > st.ext){ st.pb = false; st.cnt = 0; return; }
    if (H(0) > H(1)){ st.cnt++;
      if (st.cnt >= 2){ st.pb = false; st.cnt = 0;
        const lowPx = dir > 0 ? st.low : -st.low;
        if (x.pos() || x.orders().length || st.n >= p.maxTrades || Math.abs(lowPx - e) > p.touch*a) return;
        const ent = dir > 0 ? x.h() + NQ_TICK : x.l() - NQ_TICK, stop = dir > 0 ? Math.min(x.l(), lowPx) - NQ_TICK : Math.max(x.h(), lowPx) + NQ_TICK;
        if (Math.abs(ent - stop) > p.maxRisk*a) return;
        const o = { type:'stop', price: ent, stop, targetR: p.targetR, exp: x.j + 5, flat: 955, reason: (dir > 0 ? 'H2' : 'L2') + ': druhý pokus obnovit trend po pullbacku k EMA20 (Brooks)' };
        dir > 0 ? x.buy(o) : x.sell(o); st.n++;
      } }
  },
  info:{ who:'Al Brooks', src:'Trading Price Action: Trends (Wiley, 2012)', year:2012,
    idea:'V trendu se trh vrací ve dvou nohách. První pokus o obnovení trendu (H1) často selže, druhý (H2) mívá vyšší pravděpodobnost, protože ho vidí víc obchodníků. Brooks skalpuje 5m e-mini s cílem zhruba 1× riziko.',
    rules:['Trend: EMA20 stoupá a aspoň 7 z posledních 10 svíček zavřelo nad ní.','Pullback: svíčka udělá nižší high. Počítají se pokusy (high nad předchozím high).','Na druhém pokusu (H2), když se pullback dotkl EMA20: buy stop 1 tick nad signální svíčku, platí jen další svíčku.','Stop: pod low pullbacku. Cíl: 1R (skalp).','Short (L2) zrcadlově v downtrendu.'],
    basics:['Počítání nohou (H1/H2) je jádro metody. Kdo ho neumí, vidí jen svíčky.','Stop entry znamená, že tě trh musí potvrdit. Když nevezme high signální svíčky, nejsi v obchodě.','Brooks zdůrazňuje „trader’s equation“: pravděpodobnost × zisk musí být větší než (1 − p) × riziko.'],
    fund:'Žádné fundamenty, čistý price action. Den s makro zprávou jen zvyšuje šum.', senti:'Lab sleduje, jestli H2 funguje líp s denním trendem. To je kontext, který Brooks nazývá „always in“.',
    works:'Hladké trendy s pravidelnými pullbacky.', fails:'Range dny (H2 vznikají i v rozpětí a selhávají) a chaotické svíčky.',
    howto:['Graf NQ 5m s EMA20.','Urči „always in“ směr: kde je většina svíček vůči EMA a kam míří.','V pullbacku počítej pokusy: každý high nad předchozím high je další noha. První je H1, druhý H2.','Na H2 u EMA20 dej buy stop nad signální svíčku a stop pod pullback.','Cíl 1R. Když se do 2–3 svíček nic neděje, příkaz zruš.','Projdi 100 historických H2 setupů a spočítej si úspěšnost sám. Bez toho nebudeš mít důvěru je vzít.'] } });

DEF({ id:'news_scalp', name:'Makro news momentum (CPI/NFP/FOMC)', cat:'scalp', tf:'1m', mkts:'NQ', kind:'trade', risk:0.004, minTrades:3,
  params:{
    minBody:{ v:1.5, min:0.6, max:3.0, step:0.1, label:'Min. tělo první svíčky (× ATR30)' },
    stopMode:{ v:'mid', opts:['mid','extreme'], label:'Stop: střed / extrém svíčky' },
    targetR:{ v:2.0, min:1.0, max:4.0, step:0.25, label:'Cíl (R)' },
    timeStop:{ v:15, min:5, max:40, step:5, label:'Časový stop (min)' },
    useSurprise:{ v:true, type:'bool', label:'Směr musí sedět s fundamentem překvapení' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.done = {}; }
    const evs = x.eventsToday(); if (!evs.length || x.pos()) return;
    for (const ev of evs){
      if (st.done[ev.type] || x.K !== ev.clock) continue; st.done[ev.type] = true;
      const o = x.o(), c = x.c(), h = x.h(), l = x.l(), a = ind(x.W.m1, 'atr', 30, x.j - 1), body = c - o;
      if (!(a > 0) || Math.abs(body) < p.minBody*a) continue;
      const dir = Math.sign(body);
      if (p.useSurprise && ev.z !== null && ev.z !== undefined && (Math.sign(ev.react*ev.z) !== dir || Math.abs(ev.z) < 0.5)) continue;
      const stop = p.stopMode === 'mid' ? (h + l)/2 - dir*NQ_TICK : (dir > 0 ? l - NQ_TICK : h + NQ_TICK);
      const od = { stop, targetR: p.targetR, timeStop: p.timeStop, flat: 955, reason: ev.name + (ev.z !== null && ev.z !== undefined ? ': ' + ev.act + ev.unit + ' vs. očekávání ' + ev.exp + ev.unit + ' (překvapení z=' + nf(ev.z,1) + ')' : ': první minuta s tělem ' + nf(Math.abs(body)/a, 1) + ' × ATR') };
      dir > 0 ? x.buy(od) : x.sell(od);
    }
  },
  info:{ who:'Makro tradeři na CME (index futures kolem ekonomických dat)', src:'Ekonomický kalendář (BLS: CPI, NFP; Fed: FOMC). Reakce futures CME na data', year:null,
    idea:'V 8:30 NY vyjde CPI nebo NFP, ve 14:00 rozhodnutí Fedu. Algoritmy přecení trh během sekund. Když první minuta udělá velké tělo a směr sedí s fundamentem (vyšší inflace je špatná pro akcie), trh v sim. 65 % případů pokračuje.',
    rules:['Obchoduje jen dny s high-impact zprávou: CPI, NFP a FOMC.','Po uzavření první minuty po zprávě: tělo svíčky ≥ 1,5 × ATR(30).','Fundamentální filtr: směr svíčky = znaménko (reakce × překvapení). Vyšší CPI, než trh čekal, dává short.','Stop na středu svíčky. Cíl 2R. Časový stop 15 minut.'],
    basics:['Rozhoduje překvapení (skutečnost minus konsenzus), ne samotné číslo.','Ve zprávách bývá skluz obrovský. Proto stop podle struktury svíčky, ne těsně.','Když trh reaguje proti fundamentu, něco se děje (pozicování). Takový obchod se nebere.'],
    fund:'Jádro strategie: porovnává skutečnou hodnotu s očekáváním a mapuje překvapení na směr akcií (inflace −, zaměstnanost + při nízké inflaci, jestřábí Fed −).', senti:'Kontext dne (trend, F&G) jde do EV filtru.',
    works:'Výrazná překvapení (|z| > 1) v trendových makro obdobích.', fails:'Zprávy v souladu s očekáváním a whipsaw, kdy první svíčka obě strany vystopuje.',
    howto:['Ráno se podívej do ekonomického kalendáře (Forex Factory nebo Investing): čas, konsenzus, předchozí hodnota.','Předem si napiš, co znamená vyšší a nižší číslo pro NQ.','Minutu před zprávou nic nedělej. Spready se roztáhnou.','Po uzavření první minuty ověř velikost těla a soulad s fundamentem.','Vstup trhem, stop na středu svíčky, cíl 2R, max. 15 minut.','Nikdy neobchoduj zprávu s plnou pozicí. Skluz umí udělat ze ztráty 1R ztrátu 2R.'] } });

DEF({ id:'ict_2022', name:'ICT 2022 model (bias → sweep → MSS → FVG)', cat:'ict', tf:'1m', mkts:'NQ', kind:'trade', risk:0.005, minTrades:5,
  params:{
    biasOn:{ v:true, type:'bool', label:'Denní bias z PDH/PDL' },
    useAMD:{ v:true, type:'bool', label:'AMD: long jen pod NY midnight open, short nad' },
    pivLen:{ v:2, min:1, max:4, step:1, label:'Swing pivot 5m (svíčky na stranu)' },
    dispMult:{ v:1.0, min:0.5, max:2.0, step:0.1, label:'Displacement: tělo ≥ ATR ×' },
    sweepMax:{ v:24, min:8, max:48, step:4, label:'MSS do N 5m svíček po sweepu' },
    entryMode:{ v:'FVG', opts:['FVG','Fib'], label:'Vstup: FVG / Fib OTE' },
    fvgCE:{ v:false, type:'bool', label:'FVG: vstup do středu (CE)' },
    fibLvl:{ v:0.705, min:0.62, max:0.79, step:0.005, label:'Fib úroveň OTE' },
    minRR:{ v:2.0, min:1.2, max:3.5, step:0.1, label:'Min. RR k PDH/PDL' },
    fixRR:{ v:2.5, min:1.5, max:4.0, step:0.25, label:'Pevné RR, když je cíl už vybraný' },
    usePartial:{ v:true, type:'bool', label:'TP1 na opačné straně Asie + SL na BE' },
    maxSl:{ v:120, min:40, max:200, step:10, label:'Max. SL (body NQ při 20 000)' },
    london:{ v:true, type:'bool', label:'Obchodovat Londýn (Praha 9:00–11:30)' },
    ny:{ v:true, type:'bool', label:'Obchodovat NY (Praha 15:30–18:00)' },
    maxTrades:{ v:2, min:1, max:3, step:1, label:'Max. obchodů za den' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    const S = x.S;
    if (st.day !== x.d){ st.day = x.d; st.n = 0; st.sw = null; st.kz = null;
      st.bias = !p.biasOn ? 0 : (S.pdc > S.pdMid && S.pdc > S.ppdc) ? 1 : (S.pdc < S.pdMid && S.pdc < S.ppdc) ? -1 : 0; }
    const inL = p.london && x.inWin(180, 330), inN = p.ny && x.inWin(570, 720);
    if (!inL && !inN){ st.sw = null; return; }
    if (st.n >= p.maxTrades || x.pos() || x.orders().length) return;
    const kz = inL ? 'L' : 'N'; if (st.kz !== kz){ st.kz = kz; st.sw = null; }
    if (p.biasOn && st.bias === 0) return;
    const lowLvl = inL ? x.X('asL') : x.X('lnL'), highLvl = inL ? x.X('asH') : x.X('lnH');
    const l = x.l(), h = x.h(), s5 = x.W.s5;
    if (st.bias >= 0 && l < lowLvl && (!st.sw || st.sw.dir !== 1)) st.sw = { dir: 1, ext: l, j: x.j, k5: s5.n, lvl: lowLvl };
    if (st.bias <= 0 && h > highLvl && (!st.sw || st.sw.dir !== -1)) st.sw = { dir: -1, ext: h, j: x.j, k5: s5.n, lvl: highLvl };
    const sw = st.sw; if (!sw) return;
    sw.ext = sw.dir > 0 ? Math.min(sw.ext, l) : Math.max(sw.ext, h);
    if (x.j - sw.j > p.sweepMax*5){ st.sw = null; return; }
    const e5 = x.X('e5'); if (e5 < 0 || e5 < sw.k5) return;
    const a5 = ind(s5, 'atr', 14, e5), piv = pivot5(s5, e5, p.pivLen, sw.dir, 36); if (piv === null) return;
    const c5 = s5.c(e5), o5 = s5.o(e5);
    if (!(sw.dir > 0 ? (c5 > piv && c5 > o5) : (c5 < piv && c5 < o5)) || Math.abs(c5 - o5) < p.dispMult*a5) return;
    let entry;
    if (p.entryMode === 'FVG'){
      let f = null; for (let k = 0; k < 4 && e5 - k - 2 >= s5.base; k++){ const b = e5 - k;
        if (sw.dir > 0 && s5.l(b) > s5.h(b-2)){ f = { top: s5.l(b), bot: s5.h(b-2) }; break; }
        if (sw.dir < 0 && s5.h(b) < s5.l(b-2)){ f = { top: s5.l(b-2), bot: s5.h(b) }; break; } }
      if (!f){ st.sw = null; return; }
      entry = p.fvgCE ? (f.top + f.bot)/2 : (sw.dir > 0 ? f.top : f.bot);
    } else {
      let ext = sw.dir > 0 ? -Infinity : Infinity; for (let b = Math.max(sw.k5, s5.base); b <= e5; b++) ext = sw.dir > 0 ? Math.max(ext, s5.h(b)) : Math.min(ext, s5.l(b));
      entry = sw.dir > 0 ? ext - p.fibLvl*(ext - sw.ext) : ext + p.fibLvl*(sw.ext - ext);
    }
    entry = tick(entry, NQ_TICK);
    const k = sc(x), stop = sw.ext - sw.dir*2*k, risk = Math.abs(entry - stop);
    if (risk < 10*k || risk > p.maxSl*k || sw.dir*(entry - stop) <= 0){ st.sw = null; return; }
    if (p.useAMD && S.nyMid !== null && (sw.dir > 0 ? entry > S.nyMid : entry < S.nyMid)){ st.sw = null; return; }
    const draw = sw.dir > 0 ? S.pdh : S.pdl, rr = sw.dir*(draw - entry)/risk;
    let target; if (rr >= p.minRR) target = draw; else if (rr <= 0) target = entry + sw.dir*p.fixRR*risk; else { st.sw = null; return; }
    let partial = null; if (p.usePartial){ const at = sw.dir > 0 ? x.X('asH') : x.X('asL'); if (isFinite(at) && sw.dir*(at - entry) >= risk && sw.dir*(target - at) > 0) partial = { at, frac: 0.5, be: true }; }
    const od = { type:'limit', price: entry, stop, target, partial, exp: x.j + Math.max(10, (inL ? 330 : 720) - x.t), flat: inL ? 505 : 955,
      reason: 'Sweep ' + (inL ? 'Asie ' : 'Londýna ') + (sw.dir > 0 ? 'low' : 'high') + ' → MSS 5m s displacementem → ' + (p.entryMode === 'FVG' ? (p.fvgCE ? 'FVG CE' : 'FVG') : 'Fib ' + p.fibLvl) + (st.bias ? ', bias ' + (st.bias > 0 ? 'býčí' : 'medvědí') : '') + ', cíl ' + (target === draw ? (sw.dir > 0 ? 'PDH' : 'PDL') : p.fixRR + 'R') };
    sw.dir > 0 ? x.buy(od) : x.sell(od); st.n++; st.sw = null;
  },
  info:{ who:'Michael J. Huddleston (Inner Circle Trader); u nás Veselovský, Kimmel, Můčka', src:'ICT 2022 Mentorship Model (YouTube, 2022)', year:2022,
    idea:'Velcí hráči potřebují likviditu, tedy stopky ostatních. Proto trh v killzóně nejdřív vybere stopky za asijským nebo londýnským low (sweep), pak prudce otočí (displacement) a zlomí strukturu (MSS). Za sebou nechá nevyplněnou mezeru (FVG), do které se vstupuje. Cíl je likvidita na druhé straně (PDH/PDL). Logika odpovídá tvému ICT botu a modelu Veselovský.',
    rules:['Daily bias: včera zavřel nad středem rozpětí a nad předvčerejším close → býčí (long setupy), opačně medvědí.','Killzóny: Londýn 3:00–5:30 NY (Praha 9:00–11:30), New York 9:30–12:00 NY (Praha 15:30–18:00).','Sweep: Londýn bere asijské low/high, NY bere londýnské low/high.','MSS: 5m svíčka zavře za posledním swing pivotem s tělem ≥ 1 × ATR (displacement).','Vstup: limit na hraně FVG (nebo CE / Fib 0,705), platí do konce killzóny. AMD: long jen pod NY midnight open.','SL za extrém sweepu + 2 body. Cíl PDH/PDL, když je RR ≥ 2. Když je už vybraný, pevné 2,5R. TP1 50 % na opačné straně Asie a SL na BE.'],
    basics:['Bez denního biasu je to jen hledání vzorců. Bias říká, kterou likviditu trh chce.','Sweep bez displacementu není setup. Displacement je stopa institucionálního objemu.','Killzóny nejsou dogma, je to čas, kdy je likvidita. Mimo ně se FVG plní náhodně.','Jedna seance = max. 2 obchody. ICT model není kulomet.'],
    fund:'Den s high-impact zprávou mění chování likvidity. Lab měří výsledky ve dnech se zprávami zvlášť (kontext).', senti:'Denní trend a sentiment jdou do EV filtru. Lab se učí, jestli sweepy fungují líp ve strachu, nebo v euforii.',
    works:'Dny s jasným biasem a čistým Judas swingem (falešný pohyb, pak otočka).', fails:'Průrazové dny, kdy sweep není manipulace, ale začátek trendu. V simulaci je to ~30 % pokusů.',
    howto:['Ráno (Praha 8:00) urči bias: kde zavřel včerejšek vůči svému středu a předvčerejšímu close? Kde je PDH a PDL?','Označ asijské high/low (Praha 2:00–8:00) a NY midnight open (Praha 6:00).','V killzóně čekej na vybrání asijského (Londýn) nebo londýnského (NY) extrému proti biasu.','Na 5m čekej na svíčku s velkým tělem, která zavře za posledním swingem. To je MSS.','Najdi FVG v té noze a dej limit na její hranu. SL za extrém sweepu.','TP1 na opačné straně Asie, zbytek na PDH/PDL. Po TP1 SL na BE.','Backtestuj ručně aspoň 3 měsíce (TradingView replay), než to vezmeš živě.'] } });

DEF({ id:'ict_sb', name:'ICT Silver Bullet (10–11 NY)', cat:'ict', tf:'1m', mkts:'NQ', kind:'trade', risk:0.005, minTrades:5,
  params:{
    disp:{ v:1.2, min:0.6, max:2.5, step:0.1, label:'Displacement svíčka ≥ ATR ×' },
    ce:{ v:false, type:'bool', label:'Vstup do CE (středu) FVG' },
    slBuf:{ v:1, min:0, max:4, step:0.5, label:'SL rezerva (body při 20 000)' },
    minRR:{ v:2.0, min:1.0, max:4.0, step:0.25, label:'Min. RR' },
    maxAfter:{ v:15, min:5, max:30, step:5, label:'FVG do N minut po sweepu' },
    timeStop:{ v:120, min:30, max:300, step:30, label:'Časový stop (min)' },
    biasOn:{ v:true, type:'bool', label:'Jen ve směru denního biasu' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ const S = x.S; st.day = x.d; st.done = false; st.sw = null; st.orH = null;
      st.bias = !p.biasOn ? 0 : (S.pdc > S.pdMid && S.pdc > S.ppdc) ? 1 : (S.pdc < S.pdMid && S.pdc < S.ppdc) ? -1 : 0; }
    if (st.done || x.pos() || x.orders().length || !x.inWin(600, 660)) return;
    if (st.orH === null){ st.orH = x.W.m1.X('rtH', x.j - 1); st.orL = x.W.m1.X('rtL', x.j - 1); }
    const a = x.atr(14); if (!(a > 0)) return;
    if (!st.sw){ if (x.l() < st.orL && st.bias >= 0) st.sw = { dir: 1, ext: x.l(), j: x.j }; else if (x.h() > st.orH && st.bias <= 0) st.sw = { dir: -1, ext: x.h(), j: x.j }; return; }
    const sw = st.sw; sw.ext = sw.dir > 0 ? Math.min(sw.ext, x.l()) : Math.max(sw.ext, x.h());
    if (x.j - sw.j > p.maxAfter){ st.sw = null; return; }
    const k = sc(x);
    if (sw.dir > 0 && x.l() > x.h(2) && x.c(1) - x.o(1) >= p.disp*a){
      const entry = tick(p.ce ? (x.l() + x.h(2))/2 : x.l(), NQ_TICK), stop = sw.ext - p.slBuf*k, risk = entry - stop; if (risk < 0.3*a || risk > 8*a) return;
      const target = Math.max(st.orH, entry + p.minRR*risk);
      x.buy({ type:'limit', price: entry, stop, target, timeStop: p.timeStop, exp: x.j + 20, flat: 955, reason: 'Silver Bullet: sweep low 9:30–10:00 range → býčí FVG s displacementem, cíl ' + (target === st.orH ? 'high rozpětí' : p.minRR + 'R') }); st.done = true;
    } else if (sw.dir < 0 && x.h() < x.l(2) && x.o(1) - x.c(1) >= p.disp*a){
      const entry = tick(p.ce ? (x.h() + x.l(2))/2 : x.h(), NQ_TICK), stop = sw.ext + p.slBuf*k, risk = stop - entry; if (risk < 0.3*a || risk > 8*a) return;
      const target = Math.min(st.orL, entry - p.minRR*risk);
      x.sell({ type:'limit', price: entry, stop, target, timeStop: p.timeStop, exp: x.j + 20, flat: 955, reason: 'Silver Bullet: sweep high 9:30–10:00 range → medvědí FVG s displacementem, cíl ' + (target === st.orL ? 'low rozpětí' : p.minRR + 'R') }); st.done = true;
    }
  },
  info:{ who:'Michael J. Huddleston (ICT)', src:'ICT Silver Bullet (2023): časové okno 10:00–11:00 NY', year:2023,
    idea:'Mezi 10:00 a 11:00 NY (Praha 16:00–17:00) algoritmy často dorovnávají nabídku a poptávku po otevření. Silver Bullet čeká, až cena vybere high nebo low prvních 30 minut, pak vznikne FVG s displacementem opačným směrem. Vstupuje se do FVG s cílem na druhou stranu rozpětí.',
    rules:['Okno: 10:00–11:00 NY (Praha 16:00–17:00), jeden obchod denně.','Likvidita: high/low RTH rozpětí 9:30–10:00. Bere se jen strana proti dennímu biasu (long po sweepu low v býčím dni).','Sweep jedné strany, do 15 minut 1m FVG opačným směrem, prostřední svíčka s tělem ≥ 1,2 ATR.','Limit na hraně FVG. SL za extrém sweepu. Cíl na opačné straně rozpětí, minimálně 2R.'],
    basics:['Čas je filtr: mimo okno se setup nebere, ať vypadá jakkoli.','FVG bez předchozího vybrání likvidity je jen mezera, ne setup.','Jeden obchod. Po ztrátě se den nedohání.'],
    fund:'Nepoužívá. Lab ale vidí, jestli den se zprávou v 8:30 mění úspěšnost (kontext).', senti:'Kontext trend/sentiment v EV filtru.',
    works:'Dny, kdy první půlhodina vytvoří jasné rozpětí a pak přijde manipulace.', fails:'Trendové dny bez návratu a dny s FOMC odpoledne.',
    howto:['Na NQ 1m si v 10:00 NY označ high a low od 9:30.','Čekej, až jedna strana bude vybraná.','Hledej tři svíčky, kde prostřední má velké tělo opačným směrem a mezi první a třetí zůstane mezera (FVG).','Limit na hranu FVG, SL za extrém, cíl druhá strana rozpětí (min. 2R).','Po 11:00 už nové obchody nebrat.'] } });

DEF({ id:'orb', name:'Opening Range Breakout (Crabel)', cat:'intraday', tf:'5m', mkts:'NQ', kind:'trade', risk:0.005, minTrades:6,
  params:{
    orMin:{ v:15, opts:[5,15,30], label:'Délka opening range (min)' },
    stopMode:{ v:'mid', opts:['mid','opp'], label:'Stop: střed / druhá strana' },
    targetR:{ v:2.0, min:0, max:4, step:0.5, label:'Cíl (R, 0 = do konce dne)' },
    nr7:{ v:false, type:'bool', label:'Jen po NR7 dni (Crabel)' },
    expiry:{ v:720, opts:[630,690,720,780,840], label:'Příkazy platí do (NY)' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.placed = false; }
    const orEnd = 570 + p.orMin; if (st.placed || x.t !== orEnd) return; st.placed = true;
    const n = p.orMin/5; let hi = -Infinity, lo = Infinity; for (let k = 0; k < n; k++){ hi = Math.max(hi, x.h(k)); lo = Math.min(lo, x.l(k)); }
    if (p.nr7){ const D = x.D(); if (!D.has(x.d - 7)) return; const r1 = D.h(x.d-1) - D.l(x.d-1); for (let k = 2; k <= 7; k++) if (D.h(x.d-k) - D.l(x.d-k) < r1) return; }
    const mid = (hi + lo)/2, exp = x.j + (p.expiry - orEnd), oco = 'orb' + x.d, tr = p.targetR || undefined;
    x.buy({ type:'stop', price: hi + NQ_TICK, stop: p.stopMode === 'mid' ? mid : lo - NQ_TICK, targetR: tr, exp, oco, flat: 955, reason: 'Průraz ' + p.orMin + 'min opening range nahoru' });
    x.sell({ type:'stop', price: lo - NQ_TICK, stop: p.stopMode === 'mid' ? mid : hi + NQ_TICK, targetR: tr, exp, oco, flat: 955, reason: 'Průraz ' + p.orMin + 'min opening range dolů' });
  },
  info:{ who:'Toby Crabel', src:'Day Trading with Short Term Price Patterns and Opening Range Breakout (1990)', year:1990,
    idea:'Prvních pár minut po otevření ukáže, kdo má převahu. Průraz opening range ve směru, kam trh poprvé vyrazí, často určí směr celého dne. Crabel navíc zjistil, že po nejužším dni z posledních 7 (NR7) přichází expanze.',
    rules:['Opening range: high a low prvních 15 minut od 9:30 NY.','Buy stop nad high, sell stop pod low (OCO: když se vyplní jeden, druhý se ruší).','Stop: střed rozpětí. Cíl 2R, nebo držet do 15:55.','Volitelně jen po NR7 dni. Nevyplněné příkazy platí do 12:00.'],
    basics:['ORB je strategie expanze. Funguje, když den má směr, a prodělává v range dnech.','Obě strany se zadávají předem, žádné rozhodování v emocích.','Crabelova klíčová myšlenka: komprese (NR7) předchází expanzi.'],
    fund:'Nepoužívá přímo. Dny se zprávou v 8:30 ale mívají silnější otevření.', senti:'Kontext v EV filtru (lab se učí, kdy průrazy fungují).',
    works:'Trendové dny, po kompresi, po makro zprávě.', fails:'Range dny s falešnými průrazy oběma směry.',
    howto:['V 9:45 NY (Praha 15:45) si označ high a low prvních 15 minut.','Zadej buy stop 1 tick nad high a sell stop 1 tick pod low jako OCO.','Stop na středu rozpětí, cíl 2R nebo konec dne.','Volitelně: obchoduj jen, když byl včerejší den nejužší za 7 dní.','Do 12:00 nevyplněné příkazy zruš.'] } });

DEF({ id:'vwap_trend', name:'VWAP trend pullback (Shannon)', cat:'intraday', tf:'5m', mkts:'NQ', kind:'trade', risk:0.004, minTrades:6,
  params:{
    abovePct:{ v:0.8, min:0.6, max:0.95, step:0.05, label:'Podíl svíček na straně VWAP od 9:30' },
    touch:{ v:0.3, min:0, max:1.0, step:0.1, label:'Dotyk VWAP do (× ATR)' },
    stopAtr:{ v:1.0, min:0.5, max:2.5, step:0.1, label:'Stop za VWAP (× ATR)' },
    trail:{ v:true, type:'bool', label:'Posouvat stop s VWAP' },
    targetR:{ v:0, min:0, max:4, step:0.5, label:'Cíl (R, 0 = trailing/EOD)' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.n = 0; st.ab = 0; st.be = 0; st.bars = 0; }
    if (x.t <= 570 || x.t > 960) return;
    const vw = x.vwap(), a = x.atr(14); st.bars++; if (x.c() > vw) st.ab++; else st.be++;
    const L = x.pos();
    if (L && p.trail){ const ts = L.side > 0 ? vw - p.stopAtr*a : vw + p.stopAtr*a; if (L.side > 0 ? ts > L.stop : ts < L.stop) x.setStop(L, ts); }
    if (x.t < 630 || x.t > 900 || L || x.orders().length || st.n >= 2) return;
    const fa = st.ab/st.bars, fb = st.be/st.bars, tr = p.targetR || undefined;
    if (fa >= p.abovePct && x.l() <= vw + p.touch*a && x.c() > vw && x.c() > x.o()){ x.buy({ stop: vw - p.stopAtr*a, targetR: tr, flat: 955, reason: 'Trendový den (' + Math.round(fa*100) + ' % svíček nad VWAP), odraz od VWAP' }); st.n++; }
    else if (fb >= p.abovePct && x.h() >= vw - p.touch*a && x.c() < vw && x.c() < x.o()){ x.sell({ stop: vw + p.stopAtr*a, targetR: tr, flat: 955, reason: 'Trendový den (' + Math.round(fb*100) + ' % svíček pod VWAP), odraz od VWAP' }); st.n++; }
  },
  info:{ who:'Brian Shannon', src:'Maximum Trading Gains With Anchored VWAP (2023); Technical Analysis Using Multiple Timeframes', year:2023,
    idea:'VWAP ukazuje průměrnou cenu, za kterou dnes nakoupili všichni účastníci. V trendovém dni jsou kupující nad VWAP v zisku a při návratu k němu přikupují. VWAP se tak stává dynamickým supportem.',
    rules:['Po 10:30 NY: aspoň 80 % 5m svíček od 9:30 zavřelo nad VWAP, tedy trendový den.','Long: svíčka se dotkne VWAP (do 0,3 ATR) a zavře nad ním býčím tělem.','Stop 1 ATR pod VWAP, posouvá se s VWAP. Výstup trailing stopem nebo v 15:55.','Short zrcadlově, max. 2 obchody denně.'],
    basics:['Nejdřív urči typ dne, pak strategii. VWAP pullback v range dni je fade za nůž.','Shannon: „kdo má kontrolu?“ Nad VWAP kupující, pod ním prodávající.','Anchored VWAP od důležitého bodu (gap, zprávy) funguje stejně, jen s jiným startem.'],
    fund:'Nepoužívá.', senti:'Lab měří výsledky podle denního trendu a sentimentu.',
    works:'Trendové dny po zprávách nebo gapu.', fails:'Dny bez směru, kdy cena kmitá kolem VWAP.',
    howto:['NQ 5m s VWAP (session).','V 10:30 NY spočítej, kolik svíček zavřelo nad VWAP. Nad 80 % je to trendový den nahoru.','Čekej na první dotek VWAP a býčí reakci.','Vstup, stop pod VWAP − 1 ATR a posouvej ho s VWAP.','Drž do zlomení VWAP nebo do konce dne.'] } });

DEF({ id:'mp80', name:'Market Profile – pravidlo 80 % (CBOT/CME)', cat:'intraday', tf:'5m', mkts:'NQ', kind:'trade', risk:0.005, minTrades:4,
  params:{
    periods:{ v:2, min:1, max:3, step:1, label:'30min period uvnitř value area' },
    stopBuf:{ v:0.5, min:0.1, max:1.5, step:0.1, label:'Stop za hranou VA (× ATR)' },
    tgtFrac:{ v:1.0, min:0.5, max:1.0, step:0.1, label:'Cíl: podíl šířky VA' },
    lastEntry:{ v:840, opts:[720,780,840,900], label:'Poslední vstup (NY)' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.done = false; st.side = 0; st.cnt = 0; }
    const va = x.S.pva; if (!va || st.done) return;
    if (x.t === 575 && x.S.rthOpen !== null){ const op = x.S.rthOpen; st.side = op > va.vah ? 1 : op < va.val ? -1 : 0; }
    if (!st.side || x.t <= 575 || x.t > p.lastEntry || x.t % 30 !== 0 || x.pos() || x.orders().length) return;
    const c = x.c(), inside = c < va.vah && c > va.val; st.cnt = inside ? st.cnt + 1 : 0;
    if (st.cnt < p.periods) return;
    const a = x.atr(14), w = va.vah - va.val;
    if (st.side > 0) x.sell({ stop: Math.max(x.h(), va.vah) + p.stopBuf*a, target: va.vah - p.tgtFrac*w, flat: 955, reason: 'Otevření nad VAH, návrat do value area na ' + p.periods + '× 30 min → přechod k VAL' });
    else x.buy({ stop: Math.min(x.l(), va.val) - p.stopBuf*a, target: va.val + p.tgtFrac*w, flat: 955, reason: 'Otevření pod VAL, návrat do value area na ' + p.periods + '× 30 min → přechod k VAH' });
    st.done = true;
  },
  info:{ who:'J. Peter Steidlmayer (CBOT, 1985); pravidlo 80 % popsal James Dalton', src:'CBOT Market Profile (1985); J. Dalton: Mind Over Markets', year:1985,
    idea:'Market Profile vznikl na Chicago Board of Trade (dnes CME Group). Value area je pásmo, kde proběhlo ~70 % objemu předchozího dne, tedy „férová cena“. Když trh otevře mimo ni a pak se vrátí a vydrží uvnitř, trh nový value nepřijal a často projde celou value area na druhou stranu.',
    rules:['Spočítej value area (70 % objemu) předchozí RTH seance: VAH, VAL, POC.','Otevření v 9:30 nad VAH nebo pod VAL.','Návrat dovnitř a 2 po sobě jdoucí 30min periody (TPO) zavřené uvnitř.','Obchod na druhou stranu VA. Stop za hranou VA + 0,5 ATR. Poslední vstup ve 14:00.'],
    basics:['Cena a hodnota nejsou totéž. Trh hledá cenu, kde je obchodu nejvíc.','Akceptace (čas a objem) vs. odmítnutí (rychlý návrat) je jádro aukční teorie.','Pravidlo platí pro přijetí uvnitř VA, ne pro pouhý dotyk.'],
    fund:'Nepoužívá.', senti:'Kontext v EV filtru.',
    works:'Dny rovnováhy (balance), kdy trh testuje okraj a vrací se.', fails:'Trendové dny, kdy trh nový value přijme a VA se posune.',
    howto:['Na TradingView zapni Volume Profile (Session) nebo TPO pro předchozí RTH seanci, označ VAH, VAL a POC.','V 9:30 zjisti, jestli trh otevřel mimo value area.','Čekej, až se vrátí dovnitř a vydrží 2 půlhodiny (dvě TPO písmena).','Vstup směrem k druhé hraně, stop za hranou, kterou se vrátil.','Cíl: druhá strana value area.'] } });

DEF({ id:'gap_fill', name:'Gap fill (fade otevíracího gapu)', cat:'intraday', tf:'5m', mkts:'NQ', kind:'trade', risk:0.004, minTrades:6,
  params:{
    minGap:{ v:0.15, min:0.05, max:0.4, step:0.05, label:'Min. gap (%)' },
    maxGap:{ v:0.6, min:0.3, max:1.2, step:0.1, label:'Max. gap (%)' },
    stopMult:{ v:1.0, min:0.5, max:2.0, step:0.25, label:'Stop za open (× velikost gapu)' },
    fillFrac:{ v:1.0, min:0.5, max:1.0, step:0.1, label:'Cíl: podíl zaplnění gapu' },
    exitClock:{ v:690, opts:[630,690,750,840], label:'Časový výstup (NY)' },
    skipNews:{ v:true, type:'bool', label:'Vynechat dny se zprávami' } },
  init(){ return { day:-1 }; },
  onBar(x, p, st){
    if (st.day !== x.d){ st.day = x.d; st.done = false; }
    if (st.done || x.t !== 575) return; st.done = true;
    const S = x.S; if (S.rthOpen === null) return;
    const gap = (S.rthOpen - S.prthC)/S.prthC, ag = Math.abs(gap);
    if (ag < p.minGap/100 || ag > p.maxGap/100 || (p.skipNews && x.eventsToday().length)) return;
    const c = x.c(), gp = Math.abs(S.rthOpen - S.prthC), fill = S.rthOpen - p.fillFrac*(S.rthOpen - S.prthC);
    if (gap > 0 && c > fill) x.sell({ stop: Math.max(x.h(), S.rthOpen) + p.stopMult*gp, target: fill, flat: p.exitClock, reason: 'Gap nahoru ' + pct(gap,2) + ' → fade k včerejšímu close (' + nf(S.prthC,2) + ')' });
    else if (gap < 0 && c < fill) x.buy({ stop: Math.min(x.l(), S.rthOpen) - p.stopMult*gp, target: fill, flat: p.exitClock, reason: 'Gap dolů ' + pct(gap,2) + ' → fade k včerejšímu close (' + nf(S.prthC,2) + ')' });
  },
  info:{ who:'Obchodníci otevírací aukce NYSE/Nasdaq; Scott Andrews (Master the Gap)', src:'Statistika gapů na indexech: malé gapy se často zavírají ještě dopoledne', year:null,
    idea:'Gap vznikne, když otevírací aukce v 9:30 začne jinde, než trh včera v 16:00 zavřel. Malé gapy často vytvoří noční obchodníci s nízkou likviditou. Když se do trhu vrátí denní objem, cena se často vrací k včerejšímu close.',
    rules:['Gap = RTH open 9:30 − včerejší RTH close 16:00, v rozmezí 0,15–0,6 %.','V 9:35, pokud gap ještě není zaplněný: fade směrem k včerejšímu close.','Stop: za open + 1× velikost gapu. Cíl: zaplnění gapu.','Časový výstup v 11:30. Dny se zprávami se vynechávají.'],
    basics:['Malé gapy se zavírají častěji než velké. Velký gap je informace, ne šum.','Gap způsobený zprávou (výsledky, CPI) se fadovat nemá.','Velikost gapu je zároveň měřítko rizika.'],
    fund:'Vynechává dny s makro zprávami, protože gap po fundamentu má důvod.', senti:'Kontext v EV filtru.',
    works:'Klidné dny bez zpráv, range režim.', fails:'Gapy po zprávách a trendové dny, kdy gap běží dál (gap and go).',
    howto:['V 9:30 NY zjisti rozdíl open vs. včerejší 16:00 close (RTH, ne Globex).','Když je gap 0,15–0,6 % a není den zpráv, fade po první 5min svíčce.','Cíl včerejší close, stop za open + velikost gapu.','Když do 11:30 nezaplní, zavři.','Statistiku gapů si veď sám: velikost, směr, jestli se zaplnil.'] } });
