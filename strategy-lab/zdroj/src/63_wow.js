/* ===================== v5: barvy, emoce a vychytávky podle skillu web-z-inspirace (supahero, Fontshare, 21st.dev, originkit, kawai) ===================== */
const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = window.matchMedia('(pointer: fine)').matches;
const czk = x => Math.round(x).toLocaleString('cs-CZ') + ' Kč';

/* kawai: rozdělení textu na písmena (Blur In, Slot Drop) */
function splitText(t, cls){
  let i = 0;
  return '<span class="split ' + (cls || '') + '" aria-label="' + esc(t) + '">' + t.split(/(\s+)/).map(p => !p ? '' : /^\s+$/.test(p) ? ' ' :
    '<span class="w" aria-hidden="true">' + [...p].map(c => '<span class="c" style="--i:' + (i++) + '">' + c + '</span>').join('') + '</span>').join('') + '</span>';
}
/* kawai Slot Drop: název labu na načítací obrazovce */
{ const b = document.querySelector('#loading .box b'); if (b && !RM) b.innerHTML = splitText(b.textContent, 'slot go'); }

/* kawai: Shuffle Text pro čísla */
const GLYPHS = '0123456789#%+=<>';
function shuffle(el){
  const fin = el.textContent; if (RM || !/\d/.test(fin)) return;
  const t0 = performance.now();
  const tick = now => { if (!el.isConnected) return; const p = Math.min(1, (now - t0) / 900), keep = Math.floor(p * fin.length);
    el.textContent = [...fin].map((c, k) => k < keep || !/\d/.test(c) ? c : GLYPHS[Math.random() * GLYPHS.length | 0]).join('');
    if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
/* počítadlo, které naskočí (výsledek kostky) */
function countUp(el, to, fmt){
  if (RM){ el.textContent = fmt(to); return; }
  const t0 = performance.now(), d = 1300;
  const tick = now => { const p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

/* ---------- Přehled: hero s emocí + pás výnosů + kostka + finální výzva ---------- */
const tradeIds = () => Object.keys(UI.lab.eng.S).filter(id => !UI.lab.eng.S[id].def.bench && UI.stats[id] && UI.stats[id].days > 20);
function marqueeHtml(){
  if (!UI.lab) return '';
  const it = tradeIds().sort((a, b) => UI.stats[b].ret - UI.stats[a].ret).map(id => '<span>' + CAT_ICON[DEFS[id].cat] + ' ' + esc(DEFS[id].name.split(' (')[0]) + ' <b class="' + (UI.stats[id].ret >= 0 ? 'up' : 'dn') + '">' + spct(UI.stats[id].ret, 1) + '</b></span>').join('<i>✦</i>');
  return '<div class="mq" role="marquee" aria-label="Výnos každé strategie za celou historii labu"><div class="mq-t"><div>' + it + '<i>✦</i></div><div aria-hidden="true">' + it + '<i>✦</i></div></div></div>';
}
function diceHtml(){
  const f = ['⚀','⚁','⚂','⚃','⚄','⚅'];
  return '<section class="dice card" id="dice"><div class="dice-l"><div class="cube" id="cube" aria-hidden="true">' + f.map((x, i) => '<i class="f' + (i + 1) + '">' + x + '</i>').join('') + '</div></div>'
    + '<div class="dice-r"><span class="eyebrow">🎲 Hra na štěstí, nebo strategie?</span><h2>Co by udělalo <span class="hl">100 000 Kč</span>?</h2>'
    + '<p class="muted">Kostka vybere náhodnou strategii z labu a ukáže, kolik by z těch peněz bylo na konci její historie. Papírově, na datech labu. Minulost nezaručuje budoucnost.</p>'
    + '<div class="dres" aria-live="polite"><b class="dname">Hoď a uvidíš</b><div class="dbig">100 000 Kč</div><p class="dcmp muted"></p></div>'
    + '<div class="hero-b"><button class="btn primary mag" data-wow="dice">🎲 Hodit kostkou</button><a class="btn" id="dice-go" href="#strategie">Otevřít strategii →</a></div></div></section>';
}
function radarHtml(){
  if (!UI.lab) return '';
  const ids = tradeIds(), up = ids.filter(id => UI.stats[id].ret > .005).length, dn = ids.filter(id => UI.stats[id].ret < -.005).length, fl = ids.length - up - dn, tot = ids.length || 1;
  return '<section class="radar card"><div><span class="eyebrow">📡 Radar labu</span><h2>Kolik strategií je <span class="hl">v plusu</span>?</h2>'
    + '<div class="meter" role="img" aria-label="' + up + ' v plusu, ' + fl + ' kolem nuly, ' + dn + ' v mínusu"><i style="width:' + up / tot * 100 + '%"></i><i style="width:' + fl / tot * 100 + '%"></i><i style="width:' + dn / tot * 100 + '%"></i></div>'
    + '<p class="muted"><b class="up">' + up + ' v plusu</b> · ' + fl + ' kolem nuly · <b class="dn">' + dn + ' v mínusu</b> (výnos za celou historii labu). ' + (up > dn ? 'Většině se zatím daří.' : 'Víc strategií je zatím ve ztrátě.') + '</p></div>'
    + '<div><span class="eyebrow">⚡ Poslední uzavřené obchody</span><div class="feed" id="radar-feed" aria-live="off"></div><a class="btn small" href="#obchody">Celý deník obchodů →</a></div></section>';
}
function feedRun(box){
  const L = UI.lab.eng.feed.filter(t => !t.shadow && DEFS[t.sid]).slice(-40).reverse(); if (!L.length){ box.innerHTML = '<p class="muted">Zatím žádný uzavřený obchod.</p>'; return; }
  let k = 0;
  const push = () => { const t = L[k++ % L.length], d = document.createElement('div'); d.className = 'fl';
    d.innerHTML = '<span class="d">' + UI.lab.W.cal.fmt(t.xD) + '</span><span class="' + (t.side > 0 ? 'b' : 's') + '">' + (t.side > 0 ? 'LONG' : 'SHORT') + '</span><span class="tk">' + esc(t.sym) + '</span><span class="nm">' + esc(DEFS[t.sid].name.split(' (')[0]) + '</span><span class="a ' + (t.pnl >= 0 ? 'up' : 'dn') + '">' + (t.R !== null && t.R !== undefined ? fR(t.R) : spct(t.exit / t.entry - 1, 1)) + '</span>';
    box.prepend(d); while (box.children.length > 7) box.lastChild.remove(); };
  for (let i = 0; i < 7; i++) push(); k = 7;
  let vis = false; new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(box);
  if (!RM){ const iv = setInterval(() => { if (!box.isConnected) return clearInterval(iv); if (vis && !document.hidden) push(); }, 2200); }
}
const ctaHtml = () => '<section class="foot cta-end"><span class="eyebrow">Tvoje další krok</span><h2>Přestaň hádat.<br>Najdi strategii, která sedí <span class="hl">tobě</span>.</h2>'
  + '<p>Kvíz za minutu porovná tvůj čas, nervy a trpělivost s ' + NSTRAT + ' strategiemi labu.</p>'
  + '<div class="hero-b"><a class="btn big mag" data-wow="confetti" href="#kviz">🧭 Spustit kvíz</a><a class="btn ghost" href="#strategie">📚 Všechny strategie</a></div></section>';

{ const R0 = VIEWS.prehled.render;
  VIEWS.prehled.render = function(a){
    const top = '<div class="hero-top"><span class="eyebrow">🧬 ' + NSTRAT + ' strategií · skutečný trh · papírové peníze</span>'
      + '<h1>' + splitText('Přestaň hádat.', RM ? '' : 'go') + '<br>' + splitText('Testuj.', 'lime' + (RM ? '' : ' go')) + '</h1>'
      + '<p class="typer">Právě to zkouší: <b class="tw" aria-live="off"></b><span class="caret" aria-hidden="true">▍</span></p></div>';
    return R0.call(this, a).replace('<section class="hero" id="hero"></section>',
      '<div class="hero-wrap"><canvas class="mesh" aria-hidden="true"></canvas><canvas class="hero-fx" aria-label="Drátěný terén poskládaný z denních cen NQ" role="img"></canvas>' + top + '<section class="hero" id="hero"></section></div>' + marqueeHtml() + diceHtml() + radarHtml())
      + ctaHtml();
  };
}
/* pozdrav v hero už není hlavní nadpis (h1 je slib nahoře) */
{ const H0 = heroHtml; heroHtml = function(){ return H0().replace(/<h1>(.*?)<\/h1>/, '<p class="greet">$1</p>'); }; }

/* kawai Terminal Type: měnící se jména strategií */
function typer(el){
  const names = Object.values(DEFS).filter(d => !d.bench).map(d => d.name.split(' (')[0]);
  let k = Math.random() * names.length | 0, i = 0, del = false;
  if (RM){ el.textContent = names[k]; return; }
  const step = () => {
    if (!el.isConnected) return;
    const w = names[k % names.length];
    i += del ? -1 : 1; el.textContent = w.slice(0, i);
    let t = del ? 28 : 60;
    if (!del && i >= w.length){ del = true; t = 1600; } else if (del && i <= 0){ del = false; k++; t = 300; }
    setTimeout(step, t);
  };
  step();
}

/* originkit Wire Terrain: krajina z denních cen NQ */
function terrain(cv){
  const D = UI.lab && UI.lab.W.daily.NQ; if (!D) return;
  const end = Math.min(D.n - 1, UI.lab.d - 1), N = Math.min(end, 520); if (N < 300) return;
  const px = []; for (let i = end - N; i <= end; i++) px.push(Math.log(D.c(i)));
  const lo = Math.min(...px), hi = Math.max(...px), z = px.map(v => (v - lo) / (hi - lo || 1));
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const ROWS = 24, COLS = 64;
  loop(cv, (c, w, h, t) => {
    c.clearRect(0, 0, w, h); c.lineWidth = 1.2;
    const col = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const off = (t / 1400) % 1, hor = h * .42;
    for (let r = ROWS - 1; r >= 0; r--){
      const depth = (r + off) / ROWS, sc = 1 / (1 + depth * 3.2), y0 = hor + (h - hor) * sc, shift = Math.floor((r + t / 1400) * 9) % (N - COLS * 4);
      c.strokeStyle = col; c.globalAlpha = .1 + .75 * sc * sc; c.beginPath();
      for (let k = 0; k <= COLS; k++){
        const x = w / 2 + (k / COLS - .5) * w * 2.4 * sc, j = Math.max(0, N - 1 - shift - (COLS - k) * 4);
        const y = y0 - z[j] * h * .32 * sc;
        k ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}
/* pomocník: canvas s DPR, běží jen když je vidět, respektuje prefers-reduced-motion */
function loop(cv, draw){
  const ctx = cv.getContext('2d'); let w = 0, h = 0, vis = false, raf = 0;
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(ctx, w, h, 0); };
  const frame = t => { draw(ctx, w, h, t); if (vis && !RM && cv.isConnected) raf = requestAnimationFrame(frame); };
  new ResizeObserver(fit).observe(cv);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(raf); if (vis && !RM) raf = requestAnimationFrame(frame); }).observe(cv);
}

/* 21st.dev Grainy Mesh Gradient: WebGL pozadí hero, reaguje na myš (bez WebGL zůstane CSS gradient) */
function mesh(cv){
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false }); if (!gl) return;
  const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;
  vec3 A=vec3(.04,.09,.2),B=vec3(.18,.42,1.),C=vec3(.78,1.,.18),D=vec3(1.,.24,.55);
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv;p.x*=r.x/r.y;
    vec2 q=vec2(sin(t*.11+p.y*2.1),cos(t*.09+p.x*1.7))*.35+m*.25;
    float a=smoothstep(.0,1.,length(p-vec2(1.6,.9)-q)),b=smoothstep(.0,1.2,length(p-vec2(.4,.1)+q.yx)),c=smoothstep(.0,.9,length(p-vec2(2.4,.2)-q*.6));
    vec3 col=A;col=mix(B,col,b);col=mix(D,col,c*.85+.15);col=mix(C,col,a*.7+.3);
    col=mix(col,A,smoothstep(.15,.95,1.-uv.y)*.55);
    col+=(h(gl_FragCoord.xy+t)-.5)*.05;gl_FragColor=vec4(col,1.);}`;
  const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), m = [0, 0], tm = [0, 0];
  cv.parentElement.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); tm[0] = (e.clientX - b.left) / b.width - .5; tm[1] = .5 - (e.clientY - b.top) / b.height; });
  let vis = false, raf = 0;
  const draw = t => { const d = Math.min(devicePixelRatio || 1, 1.5), w = cv.clientWidth * d | 0, h = cv.clientHeight * d | 0;
    if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    m[0] += (tm[0] - m[0]) * .05; m[1] += (tm[1] - m[1]) * .05;
    gl.uniform2f(U('r'), w, h); gl.uniform1f(U('t'), t / 1000); gl.uniform2f(U('m'), m[0], m[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const frame = t => { draw(t); if (vis && !RM && cv.isConnected) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(raf); if (vis) raf = requestAnimationFrame(frame); }).observe(cv);
  cv.parentElement.classList.add('gl');
}

/* originkit Dice Roll + kawai Slot Drop + počítadlo: hračka „Co by udělalo 100 000 Kč“ */
let diceRx = 0, diceRy = 0;
function rollDice(btn){
  const box = btn.closest('#dice'); if (!box || !UI.lab) return;
  const ids = tradeIds(); if (!ids.length) return;
  const id = ids[Math.random() * ids.length | 0], s = UI.stats[id], face = Math.random() * 6 | 0;
  const rot = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]][face];
  diceRx += 720 + rot[0] - (diceRx % 360); diceRy += 720 + rot[1] - (diceRy % 360);
  const cube = box.querySelector('#cube'); cube.style.transform = 'rotateX(' + diceRx + 'deg) rotateY(' + diceRy + 'deg)';
  btn.disabled = true;
  setTimeout(() => {
    btn.disabled = false; btn.textContent = '🎲 Hodit znovu';
    const S = UI.lab.eng.S, bh = Object.keys(S).find(k => S[k].def.bench), b = bh && UI.stats[bh];
    const yrs = s.days / 252, val = 100000 * (1 + s.ret);
    box.querySelector('.dname').innerHTML = splitText(DEFS[id].name.split(' (')[0], RM ? '' : 'slot go');
    const big = box.querySelector('.dbig'); big.className = 'dbig ' + (s.ret >= 0 ? 'up' : 'dn'); countUp(big, val, czk);
    const per = yrs >= 1 ? nf(yrs, 1) + ' let' : Math.round(s.days) + ' obchodních dní';
    const same = b && Math.abs(b.days - s.days) / s.days < .05;
    box.querySelector('.dcmp').innerHTML = 'Za ' + per + ', ' + s.n + ' obchodů, výnos ' + spct(s.ret, 1) + '. ' + (same ? 'Buy &amp; Hold za stejnou dobu: <b>' + czk(100000 * (1 + b.ret)) + '</b>. ' + (s.ret > b.ret ? '🏆 Porazila trh!' : 'Trh tentokrát vyhrál.') : 'Buy &amp; Hold má jinak dlouhou historii, proto ho tu nesrovnávám.');
    box.querySelector('#dice-go').href = '#s-' + hid(id);
    if (same && s.ret > b.ret) confetti(btn);
  }, RM ? 0 : 1150);
}

/* 21st.dev Confetti */
function confetti(from){
  if (RM) return;
  const r = from.getBoundingClientRect(), cv = document.createElement('canvas'), c = cv.getContext('2d'), d = Math.min(devicePixelRatio || 1, 2);
  cv.className = 'confetti'; cv.width = innerWidth * d; cv.height = innerHeight * d; document.body.appendChild(cv); c.scale(d, d);
  const cols = ['#C8FF2E', '#2E6BFF', '#FF3D8B', '#2EE6FF', '#FFB547'];
  const P = Array.from({ length: 120 }, () => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4, s: 4 + Math.random() * 6, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: cols[Math.random() * 5 | 0] }));
  const t0 = performance.now();
  const f = now => { c.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of P){ p.vy += .38; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); }
    if (now - t0 < 2600) requestAnimationFrame(f); else cv.remove(); };
  requestAnimationFrame(f);
}

/* ---------- vychytávky pro celý web ---------- */
/* 21st.dev scroll progress + originkit Aura Cursor + originkit Lava Lamp bloby */
document.body.insertAdjacentHTML('beforeend', '<div class="sprog" aria-hidden="true"></div><div class="aura" aria-hidden="true"></div><div class="blobs" aria-hidden="true"><i></i><i></i><i></i></div>');
const sprog = document.querySelector('.sprog'), aura = document.querySelector('.aura');
addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - innerHeight; sprog.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')'; }, { passive: true });
let ax = -500, ay = -500, tx = -500, ty = -500, magEl = null;
if (FINE && !RM){ (function f(){ ax += (tx - ax) * .14; ay += (ty - ay) * .14; aura.style.transform = 'translate(' + ax + 'px,' + ay + 'px)'; requestAnimationFrame(f); })(); }

document.addEventListener('pointermove', e => {
  tx = e.clientX; ty = e.clientY;
  const t = e.target.closest ? e.target : null; if (!t) return;
  /* 21st spotlight + svítící okraj */
  const c = t.closest('.card,.scard,.hs,.ltile'); if (c){ const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
    /* 21st 3D Card: náklon podle myši */
    if (!RM && c.matches('.scard,.hs,.ltile,.dice')){ c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg'); c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg'); } }
  /* originkit Magnetic Hover Button */
  const m = !RM && t.closest('.btn.primary,.mag');
  if (magEl && magEl !== m){ magEl.style.transform = ''; magEl = null; }
  if (m){ const r = m.getBoundingClientRect(); m.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * .25 + 'px,' + (e.clientY - r.top - r.height / 2) * .3 + 'px)'; magEl = m; }
}, { passive: true });
document.addEventListener('pointerout', e => { const c = e.target.closest && e.target.closest('.scard,.hs,.ltile,.dice'); if (c && !c.contains(e.relatedTarget)){ c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); } });

/* originkit Click Effects: kruh po kliknutí + 21st ripple; konfety a kostka */
document.addEventListener('click', e => {
  if (!RM && e.clientX){ const s = document.createElement('i'); s.className = 'clickfx'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; document.body.appendChild(s); setTimeout(() => s.remove(), 600); }
  const w = e.target.closest && e.target.closest('[data-wow]'); if (!w) return;
  if (w.dataset.wow === 'dice') rollDice(w);
  if (w.dataset.wow === 'confetti') confetti(w);
});

/* 21st.dev Theme Switch: kruhové odhalení nového režimu */
{ const b = document.getElementById('themebtn');
  if (b && b.onclick){ const old = b.onclick;
    b.onclick = e => { if (RM || !document.startViewTransition) return old.call(b, e);
      const r = b.getBoundingClientRect(); document.documentElement.style.setProperty('--vx', r.left + r.width / 2 + 'px'); document.documentElement.style.setProperty('--vy', r.top + r.height / 2 + 'px');
      const vt = document.startViewTransition(() => old.call(b, e)); vt.ready.catch(() => {}); vt.finished.catch(() => {}); }; } }

/* ---------- po každé změně stránky: reveal, shuffle, nadpisy, hero ---------- */
let routeT = performance.now();
{ const R0 = route; route = function(){ routeT = performance.now(); return R0.apply(this, arguments); }; }
const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: .08 });
let rvPend = 0;
new MutationObserver(() => { if (!rvPend) rvPend = requestAnimationFrame(wowScan); }).observe(document.documentElement, { childList: true, subtree: true });
function wowScan(){ rvPend = 0;
  const v = document.getElementById('view'); if (!v) return;
  const cv = v.querySelector('canvas.hero-fx:not([data-on])'); if (cv){ cv.dataset.on = 1; terrain(cv); }
  const ms = v.querySelector('canvas.mesh:not([data-on])'); if (ms){ ms.dataset.on = 1; mesh(ms); }
  const tw = v.querySelector('.tw:not([data-on])'); if (tw){ tw.dataset.on = 1; typer(tw); }
  const fd = v.querySelector('#radar-feed:not([data-on])'); if (fd){ fd.dataset.on = 1; feedRun(fd); }
  if (performance.now() - routeT > 1500) return; // jen čerstvě otevřená stránka, ne každý tik aktualizace
  /* kawai Tracking Expand + 21st Draw Underline na nadpis stránky */
  const h1 = v.querySelector('h1:not(.tx):not(.hero-top h1)'); if (h1) h1.classList.add('tx');
  v.querySelectorAll('.ltile .v:not([data-sh]), .hs b:not([data-sh])').forEach(el => { el.dataset.sh = 1; shuffle(el); });
  if (RM) return;
  v.querySelectorAll(':scope > .card, :scope > .grid > .card, .scard, :scope > section, .mq').forEach((el, i) => { if (el.dataset.rv) return; el.dataset.rv = 1; el.classList.add('rv'); el.style.setProperty('--d', Math.min(i, 8) * 45 + 'ms'); rio.observe(el); });
}
