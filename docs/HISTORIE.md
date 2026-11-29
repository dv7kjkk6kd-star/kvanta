# Historie konverzace (27.–28. 11. 2026)

1. **Start:** Daniel poslal reel @nishantaqc a PDF o třech GitHub repozitářích (Fincept Terminal, Awesome Quant, Machine Learning for Trading) se slovy „robot bloomberg“.
   - Ověřeno: Fincept Terminal je AGPL. Od června 2026 vychází jen jednou měsíčně, tým se soustředí na placenou edici (15–45 $/měsíc).
   - `pip install fincept-terminal` z PDF instaluje starou verzi 2.0.x, aktuální v4 je C++/Qt.
   - Data a AI v bezplatné verzi vyžadují vlastní API klíče.
2. **Verze 1:** vlastní terminál „Kvanta“, jedna HTML stránka na simulovaných datech. Šest záložek, tři strategie, AI agenti, riziko, DCF.
3. **Verze 2:** Daniel chtěl:
   - skutečné ceny (Yahoo / Apple Akcie / TradingView),
   - „všechny možné“ strategie, i od kvantů a z Wall Street,
   - kopírování politiků,
   - makro z webů.

   Co se udělalo:
   - Vybrán konektor Alpha Vantage, Daniel ho připojil.
   - Watchlist přečten z aplikace Akcie na Macu (computer use).
   - TradingView nemá rozhraní pro stahování cen, nenapojeno.
   - 24 strategií + 4 portfoliové, záložka Kopírovat (Kongres + 13F), makro kalendář a živá makro data.
4. **Skilly:** 5 vlastních skillů zabaleno ke stažení.
5. **Předání do Claude Code:** tento balíček.

## Watchlist z aplikace Akcie (závěr 27. 11. 2026)

**Indexy**

| Symbol | Cena | Změna |
|---|---:|---:|
| NASDAQ | 24 129,50 | +2,31 % |
| Dow Jones | 50 774,94 | +1,18 % |
| S&P 500 | 7 297,49 | +1,60 % |

**Akcie**

| Symbol | Cena | Změna |
|---|---:|---:|
| AAPL | 358,54 | +0,83 % |
| BA | 167,24 | +1,65 % |
| BRK-B | 580,79 | +0,25 % |
| DIS | 127,24 | +1,31 % |
| GE | 323,94 | +2,20 % |
| HD | 362,15 | |
| NKE | 37,32 | +1,80 % |
| SBUX | 108,80 | +0,98 % |
| FPXAA.PR (index PX) | 2 582,23 | |
| MCDC34.SA | 78,02 | −3,79 % |

**Krypto v EUR**

| Symbol | Cena |
|---|---:|
| BTC | 54 428 |
| ETH | 1 508 |
| ADA | 0,134 |
| USDT | 0,914 |
| XTZ | 0,205 |
| SHIB | ~0 |
| SOL | 64,78 |
| DOGE | 0,052 |
| LINK | 8,38 |
| ICP | 1,759 |
| XRP | 0,860 |
| BNB | 502,89 |

BTC-USD: 59 481,55.
