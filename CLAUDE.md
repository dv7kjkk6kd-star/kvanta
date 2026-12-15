# Kvanta Terminál


> **Weby na sebe neodkazují (15. 12. 2026):** uživatele mátlo přeskakování mezi weby. Kvanta, Investiční štít, Rádce a fin-agent nemají žádné odkazy na sebe navzájem (žádné „Moje weby“, žádné karty jiných webů). fin-agent má svých 5 projektů zase jako vlastní stránky v docs/; build.py stejné stránky zapisuje i jako kopie do Kvanty, Štítu a Rádce (kabát webu, bez patičky „Další projekt“) a assertem hlídá, že v nich nezůstane odkaz na jiný web. Nové odkazy mezi weby nepřidávej.

> **Přestěhováno 14. 12. 2026:** Kvanta je teď web pro veškerý trading. Přibyly složky laborator/ (rozcestník laboratoří), strategy-lab/ (z v-e-Trading-), trader-lab/ (z trader-lab-dashboard), kronos/ (z kronos-web), watchlist/, earnings/, kopirovani/ (Politici a fondy) + kopirovani/krypto/ (Krypto tradeři; 15. 12. nahradily copy-trader/ a krypto-trader/, staví je fin-agent build.py v kabátu Kvanty) (tři poslední generuje build.py ve fin-agent). Workflowy .github/workflows/forecast.yml (Kronos denně) a lab-data.yml (Strategy Lab každých 15 min) commitují data sem. Zdrojový kód Strategy Labu (build.js, build_sl.py, src/, test/) je v strategy-lab/zdroj/ (dřív ~/Documents/strategy-lab, smazáno 15. 12. 2026); po buildu zkopíruj deploy/index.html do strategy-lab/index.html. README a poznámky Kronosu jsou v kronos/; upstream model Kronos se klonuje znovu (git clone https://github.com/shiyu-coder/Kronos.git kronos/Kronos).

> **Pruh webu (15. 12. 2026):** E-shop má nahoře tenký pruh s menu svého webu. Kronos, Trader lab a Strategy Lab (od 15. 12. 2026) místo své lišty mají hlavičku Kvanty (logo a menu Kvanty) a pod ní řádek záložek své sekce (Kronos: Přehled, Předpověď, Ty vs Kronos, Realita, Jak to funguje, Návod; Laboratoř: Přehled, Strategy Lab, Trader lab, Boti z videa; záložky má i laborator/). Hlavičku dělá funkce heads() ve weby.py (HEADS, SUBS, značky <!--kvhead--> a <!--kvsub-->). Kronos i Strategy Lab sdílí motiv s Kvantou (localStorage kv-theme). Ve Strategy Labu hlavička při scrollu odjede a přilepená zůstane jeho ovládací lišta; build_sl.py na konci pouští weby.py, takže hlavička přežije nové sestavení. Vkládá ho `fin-agent/weby.py` (slovník APPS, značky <!--sitebar-->), spouští ho fin-agent build.py i buildy Strategy Labu (zdroj/build_sl.py) a e-shopu (zdroj/site/build.py), které teď zapisují rovnou do stránky na webu. Ruční kopírování už není potřeba. Kronos a Trader lab se znovu nesestavují (automatika mění jen data).


Vlastní „Bloomberg terminál“ inspirovaný open-source projektem Fincept Terminal (reel @nishantaqc + PDF „3 GitHub Repos to Build Your Own Trading Algorithm for Free“). Bez buildu, čisté HTML/CSS/JS.

## Struktura webu (od 7. 12. 2026, podle skillu web-z-inspirace)

- `index.html` – úvodní landing (shader, X-ray hero, LED páska, bento rozcestník). `robot/`, `kopirovani/`, `riziko/`, `makro/` – každé téma vlastní stránka s hračkou (backtest SMA, feed + coin kostka, Monte Carlo VaR/CVaR, odpočet do Fedu). Sdílené `style.css`, `app.js` (moduly se spouštějí podle prvků na stránce), `data.js` (BTC 400 dní, CONG, FUNDS, CAL).
- `terminal/index.html` – původní terminál (jeden soubor, Google Fonts), logo vede zpět na úvod.
- `404.html`, `og.jpg` (1200×630), `icon.svg`, `favicon.png`, `apple-touch-icon.png`, `.nojekyll`.
- Písma Fontshare: Tanker, Satoshi, Azeret Mono. Paleta: navy #0b1446, lime #c8ff3d, blue #3a6bff, coral #ff5c6c, mint #25e0a4, cream #fff6e3.
- Náhled: `~/Documents/.claude/launch.json` konfigurace `kvanta` (port 8041, statický server).

Repozitář: `dv7kjkk6kd-star/kvanta` (veřejný kvůli GitHub Pages) – https://github.com/dv7kjkk6kd-star/kvanta
Web: https://dv7kjkk6kd-star.github.io/kvanta/ (Pages z `main` /, bez serveru → běží v režimu SIM)

Uživatel: Daniel, píše česky – odpovídej a piš UI texty česky (tykání). Obchoduje/učí se tradovat, Mac (Apple Silicon).

Publikovaná verze (claude.ai artifact): https://claude.ai/artifact/EmDv72RzoNit7gpk4Btqxn
(slug `6f737ceb-b02b-4e9c-b9dc-dd3785ef3e1b`, má deklarovanou capability `mcp` na konektor „Alpha Vantage MCP Server“).

## Spuštění

- Otevři `terminal/index.html` v prohlížeči. Bez konektoru běží v režimu SIM (simulovaná historie navázaná na skutečné závěrečné ceny z 27. 11. 2026).
- **Živá data lokálně:** do `.env` dej `AV_KEY=tvuj_klic`, spusť `python3 server.py` a otevři http://127.0.0.1:8765/terminal/. `server.py` (jen stdlib) servíruje statické soubory webu (jen .html/.css/.js/.svg/.png/.jpg, nikdy skryté soubory, `tests/` ani nic mimo složku) a přeposílá `/api/av?function=…` na REST Alpha Vantage, má whitelist funkcí, mapuje `COMPANY_OVERVIEW`→`OVERVIEW` a drží cache v paměti (TTL z parametru `ttl`, limity se do cache neukládají). V `terminal/index.html` je objekt `LOCAL` se stejným rozhraním jako MCP konektor, takže `av()` se nemění. REST vrací JSON, parsery ho umí. Self-check: `python3 tests/test_server.py`.
- Test: `pip install playwright && playwright install chromium && cd tests && python browser_test.py` – projde všechny záložky na desktopu i mobilu, jednou s napodobeným Alpha Vantage (`mock-alpha-vantage.js`), vypíše JS chyby a přetečení šířky, screenshoty do `tests/shots/`.

## Záložky (hash routing `#trhy #robot #kopie #makro #agenti #riziko #dcf`)

- **Trhy** – watchlist z uživatelovy aplikace Akcie (indexy, 8 akcií, 10 krypto), svíčkový graf (canvas), SMA 20/50/200, paper účet 100 000 $ (localStorage), objednávky, pozice, historie.
- **Robot** – 24 strategií v poli `ST` (trend, návrat k průměru, volatilita, sezónnost, makro, kup a drž), backtest s frakční expozicí (`backtest()`), porovnání všech strategií, mřížková optimalizace prvních dvou parametrů, živý robot na paper účtu (obchoduje jen vlastní pozici `RB.q`). Portfoliové strategie: rotace podle momenta, duální momentum, paritní riziko, rovné váhy.
- **Kopírovat** – 26 obchodů Kongresu (snímek k 27. 11. 2026, pole `CONG`) a 13F portfolia Berkshire, Pershing Square, Duquesne (pole `FUNDS`, Q3 2026). Kopírování do paper účtu bere cenu přes `GLOBAL_QUOTE`.
- **Makro** – kalendář prosinec 2026 (Fed 8.–9. 12., NFP 4. 12., CPI 10. 12., ČNB 17. 12.), kontext, 6 makro řad (CPI, Fed funds, nezaměstnanost, 10Y výnos, reálné HDP, inflace) – SIM nebo živě z Alpha Vantage.
- **AI agenti** – 12 pravidlových agentů (Graham, Buffett, Dalio styl, momentum, technik, kvant, risk, sentiment, makro, obchodník, PM). Fundamenty z `COMPANY_OVERVIEW`, zprávy z `NEWS_SENTIMENT`. Bez dat nic nevymýšlí.
- **Riziko** – váhy, VaR/CVaR, Sharpe, max. propad, efektivní hranice (2 500 náhodných portfolií), korelace.
- **DCF** – 5leté FCF + terminální hodnota, citlivostní tabulka WACC × g; předvyplní tržby/akcie/marži z fundamentů.
- Dole import vlastního CSV (Yahoo export).

## Alpha Vantage (důležité, ověřeno živými voláními)

- V artifactu se volá přes `const mcp = await window.claude.use('mcp')`, `mcp.callTool('Alpha Vantage MCP Server', TOOL, args, {cache:{staleTime, gcTime}})`. Mimo claude.ai `window.claude` neexistuje → SIM režim. Pro lokální/standalone verzi je potřeba vlastní backend s API klíčem (REST `https://www.alphavantage.co/query?function=...&apikey=...`).
- Free tier: **25 dotazů denně** – stránka počítá využití (`kv-use` v localStorage), cache 12 h.
- Výchozí formát je **CSV**, nejnovější řádek první (`timestamp,open,high,low,close,volume`). Velké odpovědi chodí jako **náhled**: `{preview:true, data_type:'csv', total_lines, sample_lines:730, sample_data:"csv…"}` – řeší `unprev()`.
- `TIME_SERIES_DAILY` free = jen `outputsize=compact` (100 svíček). Pro delší historii `TIME_SERIES_WEEKLY` (stránka ho při volbě „Týdenní“ stáhne sama).
- Krypto: `DIGITAL_CURRENCY_DAILY` / `_WEEKLY` s `market:'USD'`. Indexy přes ETF: SPX→SPY, NDX→QQQ, DJI→DIA.
- Fundamenty: nástroj se jmenuje `COMPANY_OVERVIEW` (ne OVERVIEW).
- `CONGRESS_TRADES` existuje, ale pro NVDA vrátil `{}` → proto je tabulka politiků statický snímek z webu. `INSTITUTIONAL_HOLDINGS`, `INSIDER_TRANSACTIONS`, `POLITICIAN_METADATA`, `EARNINGS_CALENDAR`, `TOP_GAINERS_LOSERS` jsou k dispozici – zatím nevyužité.
- Bitcoin je v `index.html` zapečený jako skutečná data (`SEED_BTC`, 400 dní do 28. 11. 2026).

## Zdroje dat ve snímcích

- Ceny 27. 11. 2026 z uživatelovy aplikace Akcie (Yahoo Finance). Kurz EUR/USD 1,0928 odvozený z BTC-EUR/BTC-USD.
- Kongres: davemanuel.com, benzinga.com/government-trades, congressstock.com (stav 27. 11. 2026).
- 13F: heygotrade.com (Berkshire), stockhub.kr (Pershing, Duquesne), tikr.com.
- Kalendář: federalreserve.gov, bls.gov, cnb.cz.

## Známá omezení / nápady na další krok

- Lokální backend hotový (`server.py`, 29. 11. 2026). Cache je jen v paměti, takže se po restartu serveru stahuje znovu.
- Simulované ceny se „hýbou“ každé 1,5 s (nová svíčka po 12 s) – jen pro SIM symboly.
- Portfoliové backtesty zarovnávají řady podle posledních N svíček (krypto má i víkendy).
- Kód je záměrně v jednom souboru; při růstu rozdělit na moduly (data, strategie, UI).
- Žádné skutečné obchodování – vše paper. Napojení na brokera neprovádět bez výslovného souhlasu uživatele.

## Skilly uživatele

V `.claude/skills/` jsou uživatelovy vlastní skilly (partak-na-rozhodovani, ucetni-a-pravnik, company-valuation, diversification, forward-risk) – Claude Code je v tomto projektu načte automaticky.
