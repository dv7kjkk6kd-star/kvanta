# Strategy Lab – předávka pro Claude Code

> **Pruh webu (15. 12. 2026):** E-shop má nahoře tenký pruh s menu svého webu. Kronos, Trader lab a Strategy Lab (od 15. 12. 2026) místo své lišty mají hlavičku Kvanty (logo a menu Kvanty) a pod ní řádek záložek své sekce (Kronos: Přehled, Předpověď, Ty vs Kronos, Realita, Jak to funguje, Návod; Laboratoř: Přehled, Strategy Lab, Trader lab, Boti z videa; záložky má i laborator/). Hlavičku dělá funkce heads() ve weby.py (HEADS, SUBS, značky <!--kvhead--> a <!--kvsub-->). Kronos i Strategy Lab sdílí motiv s Kvantou (localStorage kv-theme). Ve Strategy Labu hlavička při scrollu odjede a přilepená zůstane jeho ovládací lišta; build_sl.py na konci pouští weby.py, takže hlavička přežije nové sestavení. Vkládá ho `fin-agent/weby.py` (slovník APPS, značky <!--sitebar-->), spouští ho fin-agent build.py i buildy Strategy Labu (zdroj/build_sl.py) a e-shopu (zdroj/site/build.py), které teď zapisují rovnou do stránky na webu. Ruční kopírování už není potřeba. Kronos a Trader lab se znovu nesestavují (automatika mění jen data).

> **Přestěhováno 14. 12. 2026:** web teď bydlí v repozitáři kvanta ve složce strategy-lab/ (https://dv7kjkk6kd-star.github.io/kvanta/strategy-lab/). deploy/index.html nahrávej do kvanta/strategy-lab/index.html, fetch_lab.py a config.json tamtéž. Workflow dat je kvanta/.github/workflows/lab-data.yml. Repozitář v-e-Trading- je archivovaný a jen přesměrovává.


Komunikuj **česky**. Uživatel (Ondřej) není programátor: technické kroky popisuj postupně a srozumitelně, podrobnosti až na požádání. Na GitHub nahrává ručně přes prohlížeč (Add file → Upload files), pokud výslovně neřekne, že máš pushovat ty.

## Co to je
Webová aplikace „Strategy Lab“: 32 obchodních strategií (skalpy, ICT, intraday, swing, trend, kvant, fundamenty/sentiment, dlouhodobé investování) + benchmark Buy & Hold obchoduje na papíře skutečný trh (NQ futures po minutě, denní ETF/akcie/měny, výsledky firem, makro, sentiment). Každý obchod se sám vyhodnotí (známky A–D), strategie se učí (bayesovský EV filtr podle kontextu, stínové obchody, ¼ Kelly, walk-forward evoluce parametrů s IS/OOS). Vzdělávací nástroj, ne investiční doporučení.

- **Živý web:** https://dv7kjkk6kd-star.github.io/v-e-Trading-/
- **Repozitář:** `dv7kjkk6kd-star/v-e-Trading-` (veřejný, Pages z `main`, složka `/ (root)`). Soubory leží v kořeni bez složek, protože uživatel nahrává přes prohlížeč.
- **Data:** GitHub Actions workflow „Strategy Lab – data“ (`.github/workflows/lab-data.yml`) běží každých 15 min ne–pá, spouští `fetch_lab.py` (yfinance NQ=F 1m za 7 dní ukládá po dnech, denní historie 11 let, FRED makro, kalendář CPI/NFP/FOMC čte jen ke čtení z `https://dv7kjkk6kd-star.github.io/1/events.json`) a commituje `lab/data/` (manifest.json, hist.json, m1/<datum>.json). Oprávnění Actions: Read and write. Funguje.
- **Lokální složka:** `~/Documents/strategy-lab` (není to git checkout; repozitář je jen na GitHubu). Ověřeno 5. 12. 2026: `index1.html` už je přejmenovaný, na GitHubu leží jen `index.html`, a do v4 byl `deploy/index.html` bajt po bajtu shodný s GitHubem. v4 nahrál Claude 5. 12. 2026 přes `gh api` (PUT contents, commit 7fcea6d) na výslovné přání uživatele.
- **Náhled:** konfigurace `strategy-lab` v `~/Documents/.claude/launch.json` (port 8098, složka `out/`). Načítání se 30 dny falešných dat trvá ~40 s.
- **Mozek strategií** (naučené parametry) je v localStorage prohlížeče, export/import v Nastavení.

## Pozor, nesahat
- **Repozitář `1` (web Kompas klidu, briefing_vNNN.py) se NESMÍ měnit.** Uživatel to výslovně řekl. Strategy Lab je úplně samostatný web s vlastním vzhledem.
- Repozitář `radce` je jiný projekt (Rádce podnikatele). Uživatel tam omylem nahrál `index1.html`; měl ho smazat.
- V `v-e-Trading-` byl stav: `index.html` (stará verze) + `index1.html` (nová). Uživatel měl smazat starý a přejmenovat `index1.html` → `index.html`. **Nejdřív ověř, jestli se to stalo** (otevři web, na stránce Strategie musí být přepínač „📋 Tabulka s grafy | 🃏 Karty“).
- Mac při stahování přidává k názvu číslo (`index 2.html`). Vždy připomeň přejmenování na `index.html`.

## Struktura
```
src/            zdrojové moduly (spojují se v tomto pořadí, viz build.js)
  00_core.js        RNG, kalendář, Series, indikátory, formátování
  10_sim.js         simulátor trhu (režimy HMM, GARCH, makro, sentiment, 24 akcií, páry, 1m NQ generátor, 12 anomálií)
  20_engine.js      Prob (bayes), Engine (účty, příkazy, OCO, partials), Runner, reviewTrade, insights, evoluce
  30_strat_intra.js intraday strategie (vwap_scalp, brooks_h2, news_scalp, ict_2022, ict_sb, orb, vwap_trend, mp80, gap_fill)
  31_strat_daily.js denní a portfoliové strategie (williams_vb … bogle, bh)
  32_strat_new.js   ib_break, overnight, ttm_squeeze, halloween (+ přesun bh na konec)
  40_lab.js         Lab (HIST_DAYS 2750, warmup, brain), CSV svět
  45_live.js        LiveLab (stavba světa z reálných dat, sessionOf s rolloverem 18:00 NY)
  50_charts.js      canvas grafy
  55_content.js     texty (Douglas, legendy, investování)
  60_ui.js          VIEWS (prehled, strategie, strat, obchody, trh, evoluce, zaklady, investice, data, nastaveni), live/static režim
  62_extras.js      v2: META strategií, slovníček + tooltipy, oblíbené, kvíz, kalkulačky, toasty, hledání (/), prohlídka, zkratky, A+
  63_wow.js         v5: vychytávky podle skillu web-z-inspirace: hero „Přestaň hádat. Testuj.“ (WebGL mesh gradient + drátěný terén z cen NQ), píšící se jména strategií, pás výnosů (marquee), hračka „Hoď kostkou“ (100 000 Kč), radar (měřák + živý feed obchodů), finální CTA, kurzorová záře, efekt kliknutí, magnetická tlačítka, konfety, 3D náklon karet, progress bar, kruhové přepnutí režimu, nadpisy stránek s animací
  64_pages.js       v3: ZÁLOŽKY místo dlouhého scrollu (TABS), jednodušší menu, Reporty a analýzy, přepínač Tabulka/Karty, stránkování deníku
  index.template.html  základní CSS a šablona
  v2.css            vlastní vzhled (mátová/limetková, tmavé sklo) + v2/v3 styly
  v4.css            v5: paleta navy + neonová limetka + elektrická modrá + magenta (světlý režim krémový), písma Fontshare Clash Display + Satoshi, všechny styly vychytávek, prefers-reduced-motion
  static/           icon.svg, favicon.png, apple-touch-icon.png, og.png (+ zdroj og.svg), 404.html – build_sl.py je kopíruje do out/ a deploy/
build.js        spojí src → dist/index.html
build_sl.py     z dist udělá out/ (index.html + lab/app.js + lab/lab.css) a **deploy/index.html = jeden soubor se vším, tohle se nahrává na GitHub**
deploy/         přesně to, co leží na GitHubu: index.html, fetch_lab.py, config.json, lab-data.yml (patří do .github/workflows/)
test/           node testy enginu (run.js, intra.js, ict.js, prof.js, live.js); mkstatic.js vyrobí falešná data do out/lab/data pro lokální test
```

## Sestavení a test
```bash
node build.js && python3 build_sl.py          # → deploy/index.html a rovnou ../index.html (web) s pruhem Kvanty
node test/run.js                              # backtest všech strategií v simulaci
node test/mkstatic.js                         # falešná živá data do out/lab/data
cd out && python3 -m http.server 8098         # http://localhost:8098/ (živý režim s falešnými daty)
```
Bez `out/lab/data` stránka běží v ukázkové simulaci (žlutý rámeček „🎮 Ukázková simulace“, nespouští se sama). UI testuj v prohlížeči (Playwright): po načtení `#loading` zmizí; ověř stránky přes hash (`#prehled`, `#strategie`, `#s-ict-2022`, `#reporty`, `#obchody`…) a kliknutí na `.tabbar button`, a že nejsou pageerror.

## Konvence v kódu
- Moduly 62/64 rozšiřují 60_ui obalováním `VIEWS.x.render/update` (string replace na HTML) – při změně textu v 60_ui zkontroluj, že replace v 62/64 pořád sedí.
- `boot()` se volá jen na konci posledního modulu (64_pages.js).
- Akce přes `data-act` + delegovaný click handler.
- Předvolby v localStorage: `sl-prefs` (oblíbené, simple, libView, toasts, fs…), `sl-tabs` (vybrané záložky), `sl-theme`, `strategy-lab-brain-live`.
- Nová strategie: `DEF({...})` s `params`, `onBar`, a `info` (who, src, idea, rules, basics, fund, senti, works, fails, howto – česky) + záznam v `META` v 62_extras.js.

## Historie požadavků (co uživatel chtěl)
1. Web se všemi druhy tradingu, ~20+ strategií, každá vlastní stránka s návodem; samy obchodují, hodnotí se a zlepšují; fundamenty, sentiment, pravděpodobnosti.
2. Napojit na současný trh (NQ futures), bez konektorů → GitHub Actions + Yahoo.
3. Vlastní vzhled, ne kopie Kompasu.
4. Hezčí, interaktivní, přístupné; detaily až po rozkliknutí; vychytávky → v2 (úvodní karta, osa seancí, kvíz, kalkulačky, slovníček, toasty, oblíbené, hledání, A+).
5. Oddělené stránky místo dlouhého scrollu, jednodušší; reporty, analýzy, chyby („co čemu prospívá/neprospívá“) → v3 (záložky, Reporty se 6 záložkami, „Co funguje a co ne“ u každé strategie).
6. Vrátit tabulku s grafíky na stránku Strategie s přepínačem → hotovo (Tabulka s grafy / Karty, výchozí tabulka).
7. (v4) Vylepšit vzhled podle skillu web-z-inspirace (5 zdrojů) → v4 (5. 12. 2026): supahero = hero s čísly, Fontshare = písma, 21st.dev = spotlight karty, originkit = Wire Terrain z denních cen NQ, kawai = blur-in / shuffle / slide-up. Hero se překresluje každý tik, proto se animace pouští jen při prvním vykreslení.
8. Znovu podle aktualizovaného skillu (barevně, ≥ 20 vychytávek, hračka, 6. zdroj fin-agent Copy Trader) → v5 (7. 12. 2026). Aplikace zůstala jedna stránka s routami přes hash (není to marketingový web), proto se nerozdělovala do složek.

## Otevřené nápady (uživatel zatím nevybral)
Porovnání strategií vedle sebe; vlastní strategie z kostiček; týdenní souhrn; graf každého obchodu se vstupem/stopem/cílem; odznaky; portfolio strategií s vlastními vahami; další strategie (Connors RSI, NR7 samostatně, Power hour, předsvátková sezónnost). Nabídnuto také: u strategií s < 15 obchody místo Sharpe ukazovat „🔎 sbírá data (x z 15)“.

## Známá omezení
- Yahoo dává minutová data jen ~7 dní zpět → intraday statistiky rostou postupně, malé vzorky dávají extrémní Sharpe.
- GitHub cron se večer zpožďuje (data „před 60+ min“ je normální).
- Sim neumí přesně skluz a frontu.

## Související věci mimo tento repozitář
- Naplánovaná úloha „Nákupní signály – Investiční štít“ (všední dny 22:41, push notifikace) – jiný projekt, hranice v projektovém dokumentu `Investiční štít/nakupni-hranice.md`.
- Uživatel má dovednost „partak-na-rozhodovani“ (režimy STRATEG, KRITIK, ZPĚTNĚ, EXPERT, ROZHODNUTÍ, PŘÍLEŽITOSTI, SYSTÉM, UČENÍ, VYTĚŽ).

## Pasti (zjištěné ve v5)
- **Fontshare načte jen první písmo, když je jich v jednom odkazu `f[]=…&f[]=…` víc.** Každé písmo má vlastní `<link>`.
- `.card{background-image:…}` (spotlight) přebije pozadí barevných karet se stejnou specifitou → barevné karty píšu jako `.card.dice`.
- Náhled ve skrytém panelu prohlížeče brzdí requestAnimationFrame, takže načítání trvá ~2 min místo ~40 s. Nejde o chybu webu.
- Prvky na Přehledu bez vlastního matcheru v TABS patří k záložce dalšího prvku; finální CTA má třídu `foot`, aby byla vidět ve všech záložkách.
- Nahrávání přes `gh api` PUT contents (každý soubor = commit). v5 nahrál Claude 7. 12. 2026 na výslovné přání uživatele.
