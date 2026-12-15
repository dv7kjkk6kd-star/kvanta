"""Strategy Lab jako samostatný web s vlastním vzhledem (sklo a tmavé pozadí jako Kompas, ale vlastní identita).
Výstup do out/ a deploy/index.html: index.html, lab/app.js, lab/lab.css"""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent
L = ROOT; S = ROOT / 'out'
html = (L / 'dist/index.html').read_text(encoding='utf-8')
js = html.split('<script>\n', 1)[1].rsplit('</script>', 1)[0]
js = js.replace("\"'IBM Plex Mono', monospace\"", "\"'JetBrains Mono', monospace\"")
tpl = (L / 'src/index.template.html').read_text(encoding='utf-8')
base = tpl.split('<style>', 1)[1].split('</style>', 1)[0]

theme = r'''
/* ===== Vlastní vzhled: laboratoř – mátově tyrkysová, limetková, milimetrový papír ===== */
:root,:root[data-theme="dark"]{
  --bg:#04090A; --panel:rgba(12,22,24,.66); --panel2:rgba(255,255,255,.045); --ink:#E6F3EF; --muted:#8CA39D; --line:rgba(120,240,210,.12);
  --accent:#4FE3C1; --accent-soft:rgba(79,227,193,.14); --amber:#FFB547; --amber-soft:rgba(255,181,71,.14);
  --good:#45D483; --bad:#FF5D73; --warn:#FFB547; --good-soft:rgba(69,212,131,.14); --bad-soft:rgba(255,93,115,.14);
  --c-scalp:#B794F6; --c-ict:#F472B6; --c-intraday:#60A5FA; --c-swing:#4FE3C1; --c-trend:#FB923C; --c-quant:#67E8F9; --c-event:#FACC15; --c-invest:#A3E635;
  --grid:rgba(79,227,193,.045); --glow1:rgba(79,227,193,.13); --glow2:rgba(163,230,53,.08);
  --grad:linear-gradient(135deg,#4FE3C1,#A3E635); --on-grad:#04110D;
  --f-display:'Space Grotesk', system-ui, sans-serif; --f-body:'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif; --f-mono:'JetBrains Mono', ui-monospace, Menlo, monospace;
  --r:14px; color-scheme:dark;
}
:root[data-theme="light"]{
  --bg:#F2F6F2; --panel:rgba(255,255,255,.78); --panel2:rgba(10,60,48,.04); --ink:#0D1B17; --muted:#56685F; --line:rgba(10,70,55,.13);
  --accent:#0E8C70; --accent-soft:rgba(14,140,112,.11); --amber:#B86E00; --amber-soft:rgba(184,110,0,.11);
  --good:#0B8A4B; --bad:#C8324A; --warn:#A46A10; --good-soft:rgba(11,138,75,.11); --bad-soft:rgba(200,50,74,.10);
  --c-scalp:#7C4DDB; --c-ict:#C43C83; --c-intraday:#1D6FD6; --c-swing:#0C8F80; --c-trend:#C2620F; --c-quant:#1F7FA8; --c-event:#8A6200; --c-invest:#4B7A12;
  --grid:rgba(14,140,112,.07); --glow1:rgba(14,140,112,.10); --glow2:rgba(132,204,22,.10);
  --grad:linear-gradient(135deg,#0E8C70,#65A30D); --on-grad:#fff; color-scheme:light;
}
body{font-size:14.5px;background:
  radial-gradient(1100px 620px at 88% -12%,var(--glow1),transparent 62%),
  radial-gradient(900px 520px at -8% 108%,var(--glow2),transparent 60%),
  linear-gradient(var(--grid) 1px,transparent 1px) 0 0/28px 28px,
  linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/28px 28px,
  var(--bg);background-attachment:fixed}
h1,h2,h3,.lbrand b,.lflow .st b{font-stretch:100%;letter-spacing:-.02em}
h1{font-size:clamp(26px,3vw,34px);font-weight:700}h2{font-weight:600}h3{font-weight:600}
.card,.ltile,.scard,.ltop,.lnav,.lflow .st{backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.card{border-radius:var(--r);padding:16px 18px;box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 10px 30px -18px rgba(0,0,0,.6)}
:root[data-theme="light"] .card{box-shadow:0 10px 30px -22px rgba(10,60,48,.35)}
.lapp{grid-template-columns:250px 1fr;gap:14px;padding:12px;min-height:100vh}
.ltop{position:sticky;top:12px;border:1px solid var(--line);border-radius:18px;padding:10px 16px;background:var(--panel)}
.lbrand{align-items:center}
.lbrand b{font-size:22px;font-weight:700;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.lbrand span.logo{display:inline;font-size:20px;color:initial}
td.n{white-space:nowrap}
.lnav{position:sticky;top:86px;height:calc(100vh - 98px);border:1px solid var(--line);border-radius:18px;padding:12px 10px}
.lnav a{border-radius:10px;padding:8px 12px;font-weight:500;border:1px solid transparent}
.lnav a.on{background:var(--accent-soft);color:var(--ink);border-color:var(--line);box-shadow:inset 3px 0 0 var(--accent)}
.lnav .grp{color:var(--accent);font-weight:600;letter-spacing:.12em}
main{padding:6px 6px 60px}
.btn{border-radius:99px;padding:7px 15px;background:var(--panel2)}
.btn.primary{background:var(--grad);border-color:transparent;color:var(--on-grad);font-weight:600}
.btn.primary:hover{filter:brightness(1.08)}
.btn.small{border-radius:99px}
.seg{border-radius:99px}.seg button.on{background:var(--grad);color:var(--on-grad)}
select,input[type=number],input[type=text],textarea{border-radius:10px;background:var(--panel2);color:var(--ink)}
select option{background:var(--bg);color:var(--ink)}
th{background:transparent;position:static;color:var(--muted)}
th.on{color:var(--accent)}
.chip{border-radius:99px}
.scard{border-left-width:3px}
.scard:hover{transform:translateY(-1px);transition:transform .15s}
.ltile{border-radius:12px}
.big,.ltile .v{font-weight:600}
.lflow .st{border-radius:12px}
.note-box,.warn-box{border-radius:0 12px 12px 0}
.themebtn{border:1px solid var(--line);background:var(--panel2);color:var(--ink);border-radius:99px;width:36px;height:34px;cursor:pointer;font-size:16px;display:grid;place-items:center}
.themebtn:hover{border-color:var(--accent)}
#loading{background:var(--bg)}
#loading .pbar i{background:var(--grad)}
::selection{background:var(--accent-soft)}
@media (max-width:900px){.lapp{grid-template-columns:1fr;padding:8px;gap:10px}.ltop{top:8px}.lnav{position:static;height:auto;display:flex;overflow-x:auto;gap:4px;padding:6px}.lnav .grp,.lnav .note,.lnav .cnt{display:none}.lnav a{white-space:nowrap}}
'''

theme += open(ROOT / 'src' / 'v2.css', encoding='utf-8').read()
theme += open(ROOT / 'src' / 'v4.css', encoding='utf-8').read()
page = '''<!doctype html><html lang="cs" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Strategy Lab</title><meta name="description" content="32 obchodních strategií obchoduje reálný trh na papíře, samy se hodnotí a učí.">
<meta name="theme-color" content="#0A1733">
<meta property="og:type" content="website"><meta property="og:title" content="Strategy Lab – přestaň hádat, testuj"><meta property="og:description" content="32 obchodních strategií obchoduje skutečný trh na papíře, samy se hodnotí a učí."><meta property="og:image" content="https://dv7kjkk6kd-star.github.io/kvanta/strategy-lab/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="favicon.png"><link rel="icon" type="image/svg+xml" href="icon.svg"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://api.fontshare.com"><link href="https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&display=swap" rel="stylesheet"><link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<script>try{var t=localStorage.getItem("kv-theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>
<link rel="stylesheet" href="lab/lab.css?v=5"></head>
<body>
<div id="loading"><div class="box"><b style="font-family:var(--f-display);font-size:28px;font-weight:700">🧬 Strategy Lab</b><span id="ld-t" class="muted">Připravuji…</span><div class="pbar"><i id="ld-b" style="width:2%"></i></div><span class="muted" style="font-size:12.5px">Načítají se data trhu (NQ po minutě, denní ETF a akcie, výsledky firem, makro) a všech 32 strategií přehraje historii. Trvá to pár sekund.</span></div></div>
<div class="lapp">
  <header class="ltop">
    <div class="lbrand"><span class="logo">🧬</span><b>Strategy Lab</b><span>32 strategií, které obchodují, hodnotí se a učí</span></div>
    <div class="clock" id="clock"></div>
    <div class="ctrl">
      <button class="btn primary" id="play" aria-label="Spustit nebo pozastavit simulaci">▶ Spustit</button>
      <label class="muted" for="speed" style="font-size:12.5px">Rychlost</label>
      <select id="speed"><option value="60">1 hod/s</option><option value="360">6 hod/s</option><option value="1380" selected>1 den/s</option><option value="5520">4 dny/s</option><option value="0">Maximum</option></select>
      <span id="evo-live"></span>
      <span class="chip amber" id="evo-chip" title="Fronta walk-forward optimalizací">Evoluce: –</span>
      <button type="button" class="themebtn" id="themebtn" aria-label="Přepnout světlý a tmavý režim"></button>
    </div>
  </header>
  <nav class="lnav" id="nav"></nav>
  <main id="view"></main>
</div>
<script>(function(){var b=document.getElementById("themebtn"),r=document.documentElement;function l(){b.textContent=r.getAttribute("data-theme")==="light"?"🌙":"☀️"}l();b.onclick=function(){var n=r.getAttribute("data-theme")==="light"?"dark":"light";r.setAttribute("data-theme",n);try{localStorage.setItem("kv-theme",n)}catch(e){}l()}})();</script>
<script src="lab/app.js?v=5"></script>
</body></html>
'''
(S / 'lab').mkdir(parents=True, exist_ok=True)
(S / 'index.html').write_text(page, encoding='utf-8')
(S / 'lab/app.js').write_text(js, encoding='utf-8')
(S / 'lab/lab.css').write_text(base + theme, encoding='utf-8')
st = S / 'style.css'
if st.exists(): st.unlink()
print('ok', len(js)//1024, 'KB js')
# jeden samostatný soubor pro GitHub (bez složek)
one = page.replace('<link rel="stylesheet" href="lab/lab.css?v=5">', '<style>\n' + base + theme + '\n</style>').replace('<script src="lab/app.js?v=5"></script>', '<script>\n' + js + '\n</script>')
assert 'lab/app.js' not in one and 'lab/lab.css' not in one
(ROOT / 'deploy').mkdir(exist_ok=True); (ROOT / 'deploy' / 'index.html').write_text(one, encoding='utf-8'); print('flat', len(one)//1024, 'KB')

# ikona, OG obrázek a 404 vedle index.html (out/ pro náhled, deploy/ pro GitHub)
import shutil
for f in (ROOT / 'src' / 'static').iterdir():
    if f.name == 'og.svg': continue  # jen zdroj pro og.png
    shutil.copy(f, S / f.name); shutil.copy(f, ROOT / 'deploy' / f.name)

# rovnou stránka na webu (kvanta/strategy-lab/) + pruh s menu Kvanty nahoře (společný vzhled webů je ve fin-agent/weby.py)
import subprocess, sys
WEB = ROOT.parent
for f in ['index.html', 'icon.svg', 'favicon.png', 'apple-touch-icon.png', 'og.png']:
    shutil.copy(ROOT / 'deploy' / f, WEB / f)
weby = pathlib.Path.home() / 'Documents' / 'fin-agent' / 'weby.py'
if weby.exists():
    subprocess.run([sys.executable, str(weby), '/kvanta/strategy-lab/'], check=True)
else:
    print('POZOR: chybí', weby, '– stránka je bez pruhu s menu Kvanty')
