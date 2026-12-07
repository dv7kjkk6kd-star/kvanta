/* Kvanta — sdílený skript úvodu a kapitol. Data jsou v data.js (stejná jako v terminálu). */
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nf = (v, d = 0) => Number(v).toLocaleString('cs-CZ', {minimumFractionDigits: d, maximumFractionDigits: d});
const sgn = (v, d = 1, suf = ' %') => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) + suf;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const czDate = iso => { const [y, m, d] = iso.split('-'); return `${+d}. ${+m}. ${y}`; };
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); }

/* ---------- motiv světlý / tmavý (uloží se jen v tomto prohlížeči) ---------- */
(function theme() {
  let t = null; try { t = localStorage.getItem('kv-theme'); } catch (e) {}
  if (t) document.documentElement.dataset.theme = t;
  const b = $('.theme'); if (!b) return;
  const paint = () => { const d = document.documentElement.dataset.theme === 'dark'; b.textContent = d ? '☀️' : '🌙'; b.setAttribute('aria-label', d ? 'Přepnout na světlý motiv' : 'Přepnout na tmavý motiv'); };
  paint();
  b.addEventListener('click', () => {
    const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    const go = () => { document.documentElement.dataset.theme = d; paint(); };
    b.classList.add('spin'); setTimeout(() => b.classList.remove('spin'), 500);
    document.startViewTransition && !RM ? document.startViewTransition(go) : go();
    try { localStorage.setItem('kv-theme', d); } catch (e) {}
  });
})();

/* ---------- navigace: pilulka pod aktivní stránkou (21st morphing pill), menu ☰ ---------- */
(function nav() {
  const n = $('#nav'); if (!n) return;
  const pill = document.createElement('span'); pill.className = 'pill'; n.prepend(pill);
  const cur = $('[aria-current=page]', n);
  const put = a => { pill.style.opacity = a ? 1 : 0; if (a) { pill.style.left = a.offsetLeft + 'px'; pill.style.width = a.offsetWidth + 'px'; } };
  put(cur); addEventListener('resize', () => put(cur));
  $$('a', n).forEach(a => a.addEventListener('pointerenter', () => put(a)));
  n.addEventListener('pointerleave', () => put(cur));
  const b = $('.menu-btn');
  b && b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); b.textContent = o ? '✕' : '☰'; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && n.classList.contains('open')) b.click(); });
})();

/* ---------- kawai Blur In po písmenkách (aria-label drží celý text) ---------- */
$$('.split').forEach(el => {
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  let i = 0;
  const wrap = node => [...node.childNodes].forEach(ch => {
    if (ch.nodeType !== 3) return wrap(ch);
    const frag = document.createDocumentFragment();
    ch.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(' '); return; }
      const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
      [...part].forEach(c => { const s = document.createElement('span'); s.className = 'c'; s.style.setProperty('--i', i++); s.textContent = c; w.append(s); });
      frag.append(w);
    });
    ch.replaceWith(frag);
  });
  wrap(el);
});

/* ---------- kawai Binary Decode pro čísla ---------- */
function decode(el) {
  const fin = el.dataset.final ?? (el.dataset.final = el.textContent);
  if (RM) return;
  const t0 = performance.now(), dur = 1100;
  const tick = now => {
    const p = Math.min(1, (now - t0) / dur), keep = Math.floor(p * fin.length);
    el.textContent = [...fin].map((c, k) => k < keep || /[\s.,%+−–]/.test(c) ? c : '01'[Math.random() * 2 | 0]).join('');
    p < 1 ? requestAnimationFrame(tick) : el.textContent = fin;
  };
  requestAnimationFrame(tick);
}
/* kawai Slot Drop: číslice spadnou jako na automatu */
function slot(el, txt) { el.setAttribute('aria-label', txt); el.innerHTML = [...txt].map((c, i) => `<span class="slot" style="--i:${i}" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join(''); }
function countUp(el, to, {dec = 0, dur = 1200, pre = '', suf = ''} = {}) {
  if (RM) { el.textContent = pre + nf(to, dec) + suf; return; }
  const t0 = performance.now();
  const f = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3; el.textContent = pre + nf(to * e, dec) + suf; if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

/* ---------- objevení při scrollu ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const t = e.target; t.classList.add('in', 'go');
  if (t.matches('[data-decode]')) decode(t);
  $$('[data-decode]', t).forEach(decode);
  if (t.dataset.count) countUp(t, +t.dataset.count, {dec: +(t.dataset.dec || 0), suf: t.dataset.suf || ''});
  io.unobserve(t);
}), {threshold: .15});
$$('.reveal,.split,[data-decode],[data-count],.o2s,.eyebrow.track').forEach(el => io.observe(el));
$$('[data-auto]').forEach(el => el.classList.add('go'));

/* ---------- jeden scroll handler: progress, parallax blobů, další moduly ---------- */
const onScroll = [];
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = $('#progress'); if (p) p.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    if (!RM) $$('.blob').forEach(b => { const r = b.parentElement.getBoundingClientRect(); b.style.transform = `translateY(${r.top * +(b.dataset.speed || .1)}px)`; });
    onScroll.forEach(f => f());
    ticking = false;
  });
}, {passive: true});

/* ---------- záře za kurzorem, magnetická tlačítka, 3D tilt + spotlight ---------- */
if (FINE && !RM) {
  const glow = $('#glow');
  glow && addEventListener('pointermove', e => { glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, {passive: true});
  $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .3}px,${(e.clientY - r.top - r.height / 2) * .4}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
  $$('.tilt').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--x', x + 'px'); c.style.setProperty('--y', y + 'px');
      c.style.transform = `rotateX(${(y / r.height - .5) * -10}deg) rotateY(${(x / r.width - .5) * 12}deg) translateY(-6px)`;
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });
}

/* ---------- částice: konfety a jiskry (originkit Click Effects, Fireworks) ---------- */
const FX = []; let fxRun = false;
const COLS = ['#c8ff3d', '#3a6bff', '#25e0a4', '#ff5c6c', '#ffc83d', '#8b5cff'];
function fxLoop() {
  const c = $('#confetti'); if (!c) { fxRun = false; return; }
  const ctx = c.getContext('2d');
  if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
  ctx.clearRect(0, 0, c.width, c.height);
  for (let i = FX.length - 1; i >= 0; i--) {
    const p = FX[i];
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.life -= p.decay; p.r += p.vr;
    if (p.life <= 0 || p.y > c.height + 30) { FX.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, p.life); ctx.fillStyle = p.c;
    if (p.k === 'conf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
    else if (p.k === 'coin') { ctx.font = `${p.s}px serif`; ctx.fillText(p.t, p.x, p.y); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * p.life, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  FX.length ? requestAnimationFrame(fxLoop) : fxRun = false;
}
function emit(list) { if (RM) return; FX.push(...list); if (FX.length > 900) FX.splice(0, FX.length - 900); if (!fxRun) { fxRun = true; requestAnimationFrame(fxLoop); } }
const part = o => ({vx: 0, vy: 0, g: 0, drag: 1, life: 1, decay: .02, r: 0, vr: 0, s: 3, k: 'dot', c: COLS[Math.random() * COLS.length | 0], ...o});
function confetti(x = innerWidth / 2, y = innerHeight / 2) {
  emit(Array.from({length: 150}, () => part({x, y, k: 'conf', vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, g: .45, drag: .99, decay: .006, r: Math.random() * 6.3, vr: (Math.random() - .5) * .4, s: 6 + Math.random() * 6})));
  emit(Array.from({length: 14}, () => part({x, y, k: 'coin', t: ['💸', '📈', '🪙'][Math.random() * 3 | 0], vx: (Math.random() - .5) * 12, vy: -Math.random() * 14 - 6, g: .4, drag: .99, decay: .008, s: 26})));
}
function burst(x, y, n = 12, sp = 4.5) { emit(Array.from({length: n}, (_, i) => { const a = i / n * 6.283 + Math.random() * .3, v = sp * (.6 + Math.random() * .6); return part({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .92, decay: .035, s: 2.6}); })); }
addEventListener('pointerdown', e => burst(e.clientX, e.clientY), {passive: true});
$$('.boom').forEach(b => b.addEventListener('click', e => confetti(e.clientX, e.clientY)));
/* 21st Water Ripple na tlačítkách */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn'); if (!b || RM) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement('span');
  s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.append(s); setTimeout(() => s.remove(), 700);
});

/* ---------- sdílení ---------- */
$$('[data-share]').forEach(b => b.addEventListener('click', async e => {
  confetti(e.clientX, e.clientY);
  const url = location.href.split('#')[0], out = $('#shared');
  try {
    if (navigator.share) { await navigator.share({title: document.title, url}); out.textContent = '🎉 Díky za sdílení!'; }
    else { await navigator.clipboard.writeText(url); out.textContent = '✓ Odkaz zkopírován'; }
  } catch (err) { out.textContent = url; }
}));

/* ---------- šipky ← → mezi kapitolami (ne v polích formuláře) ---------- */
addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input,textarea,select,[contenteditable]')) return;
  const a = $(e.key === 'ArrowRight' ? '[data-key=next]' : e.key === 'ArrowLeft' ? '[data-key=prev]' : null);
  if (a) location.href = a.href;
});
/* přerušený přechod mezi stránkami (stránka na pozadí, rychlé klikání) není chyba */
const quiet = vt => vt && [vt.ready, vt.finished, vt.updateCallbackDone].forEach(p => p && p.catch(() => {}));
addEventListener('pageswap', e => quiet(e.viewTransition));
addEventListener('pagereveal', e => quiet(e.viewTransition));

/* ---------- marquee reaguje na rychlost scrollu (21st Scroll Velocity) ---------- */
(function velocity() {
  const tracks = $$('.marquee .track'); if (!tracks.length || RM) return;
  const st = tracks.map((t, i) => ({t, x: 0, dir: i % 2 ? 1 : -1}));
  let lastY = scrollY, v = 0, vis = false;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) requestAnimationFrame(f); }).observe(tracks[0].closest('.mqwrap') || tracks[0]);
  tracks.forEach(t => { t.style.animation = 'none'; });
  function f() {
    const dy = scrollY - lastY; lastY = scrollY;
    v += (clamp(dy, -60, 60) - v) * .1;
    for (const o of st) {
      const half = o.t.scrollWidth / 2;
      o.x += o.dir * (1.2 + Math.abs(v) * .5);
      if (o.x < -half) o.x += half; if (o.x > 0) o.x -= half;
      o.t.style.transform = `translateX(${o.x}px) skewX(${v * -.35}deg)`;
    }
    if (vis) requestAnimationFrame(f);
  }
})();

/* ---------- patička: wordmark se rozsvítí pod myší ---------- */
$$('.wordmark').forEach(w => w.parentElement.addEventListener('pointermove', e => {
  const r = w.getBoundingClientRect(); w.style.setProperty('--x', e.clientX - r.left + 'px'); w.style.setProperty('--y', e.clientY - r.top + 'px');
}));

/* pomocník: canvas s DPR, kreslí jen když je vidět (šetří baterii) */
function loop(canvas, draw) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, vis = false, raf = 0;
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); if (RM || !vis) draw(ctx, w, h, 0); };
  const frame = t => { draw(ctx, w, h, t); if (vis && !RM) raf = requestAnimationFrame(frame); };
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(raf); if (vis && !RM) raf = requestAnimationFrame(frame); }).observe(canvas);
  return {redraw: () => draw(ctx, w, h, performance.now())};
}

/* ---------- originkit Pixel LED Display: text se vykreslí z teček ---------- */
function led(canvas, text, {color = '#c8ff3d', speed = .05, rows = 11} = {}) {
  if (!canvas || !canvas.getContext) return;
  const off = document.createElement('canvas'), oc = off.getContext('2d', {willReadFrequently: true});
  oc.font = `700 ${rows}px "Azeret Mono", monospace`;
  const tw = Math.ceil(oc.measureText(text + '   ').width);
  off.width = tw; off.height = rows + 2;
  oc.font = `700 ${rows}px "Azeret Mono", monospace`; oc.textBaseline = 'top'; oc.fillStyle = '#fff'; oc.fillText(text + '   ', 0, 1);
  const px = oc.getImageData(0, 0, tw, rows + 2).data;
  const on = (x, y) => px[((y * tw) + ((x % tw + tw) % tw)) * 4 + 3] > 110;
  loop(canvas, (ctx, w, h, t) => {
    ctx.clearRect(0, 0, w, h);
    const R = rows + 2, cell = h / (R + 1), cols = Math.ceil(w / cell), shift = Math.floor((RM ? 0 : t * speed) / 10);
    for (let x = 0; x < cols; x++) for (let y = 0; y < R; y++) {
      const lit = on(x + shift, y), cx = x * cell + cell / 2, cy = (y + .5) * cell + cell / 2;
      ctx.fillStyle = lit ? color : 'rgba(255,255,255,.05)';
      if (lit) { ctx.shadowColor = color; ctx.shadowBlur = cell * .9; }
      ctx.beginPath(); ctx.arc(cx, cy, cell * .36, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
  });
}

/* ---------- intro (21st Preloader): LED tabule napíše KVANTA, jen při první návštěvě v relaci ---------- */
(function intro() {
  const el = $('#intro');
  if (!el || !document.documentElement.classList.contains('intro')) { el && el.remove(); return; }
  led($('canvas', el), 'KVANTA ◆ KVANTA ◆ ', {speed: .09});
  let done = false;
  const finish = () => { if (done) return; done = true; try { sessionStorage.setItem('kvIntro', '1'); } catch (e) {} el.classList.add('out'); setTimeout(() => { el.remove(); document.documentElement.classList.remove('intro'); }, 700); };
  setTimeout(finish, 1200);
  el.addEventListener('click', finish); addEventListener('keydown', finish, {once: true});
})();

/* ================= ÚVOD ================= */

/* 21st Shader / supahero Hartmann Capital: živé „tržní“ vlny ve WebGL, reagují na myš */
(function shader() {
  const c = $('#shader'); if (!c) return;
  const gl = c.getContext('webgl', {antialias: false, alpha: false}); if (!gl) return; // zůstane CSS gradient
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;
  float line(vec2 uv,float k,float o){float y=.18*sin(uv.x*2.2*k+t*.35+o)+.08*sin(uv.x*5.*k-t*.5+o*2.)+m.y*.25*sin(uv.x*3.+o);return .0024/abs(uv.y-y-o*.12+.32);}
  void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;uv.x+=m.x*.15;
  vec3 c=mix(vec3(.04,.08,.27),vec3(.09,.14,.48),uv.y+.5);
  c+=vec3(.23,.42,1.)*.35*smoothstep(.9,0.,length(uv-vec2(.45,.2)));
  c+=vec3(.55,.36,1.)*.28*smoothstep(.8,0.,length(uv-vec2(-.6,-.35)));
  for(int i=0;i<6;i++){float f=float(i);vec3 col=mix(vec3(.78,1.,.24),vec3(.15,.88,.64),f/5.);if(i>3)col=vec3(.23,.42,1.);c+=col*line(uv,1.+f*.12,f*.55-1.2)*(.55+.1*f);}
  c*=1.-.35*length(uv*vec2(.6,1.));
  gl_FragColor=vec4(c,1.);}`;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uM = gl.getUniformLocation(pr, 'm');
  const mo = {x: 0, y: 0, tx: 0, ty: 0};
  addEventListener('pointermove', e => { mo.tx = e.clientX / innerWidth - .5; mo.ty = .5 - e.clientY / innerHeight; }, {passive: true});
  let vis = true;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !RM) requestAnimationFrame(f); }).observe(c);
  const fit = () => { c.width = c.clientWidth * .7; c.height = c.clientHeight * .7; gl.viewport(0, 0, c.width, c.height); };
  new ResizeObserver(() => { fit(); f(performance.now()); }).observe(c);
  function f(now) {
    mo.x += (mo.tx - mo.x) * .05; mo.y += (mo.ty - mo.y) * .05;
    gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, RM ? 6 : now / 1000); gl.uniform2f(uM, mo.x, mo.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (vis && !RM) requestAnimationFrame(f);
  }
  fit(); requestAnimationFrame(f);
})();

/* 21st X-Ray Lens Hero: čočka u kurzoru odhalí pravdivější větu */
(function xray() {
  const x = $('.xray'); if (!x) return;
  const set = (px, py, r) => { x.style.setProperty('--lx', px + 'px'); x.style.setProperty('--ly', py + 'px'); x.style.setProperty('--lr', r + 'px'); };
  x.addEventListener('pointermove', e => { const r = x.getBoundingClientRect(); set(e.clientX - r.left, e.clientY - r.top, 90); });
  x.addEventListener('pointerleave', () => x.style.setProperty('--lr', '0px'));
  // bez myši (klávesnice, dotyk): klik / Enter odhalí celou větu
  x.addEventListener('click', () => { const r = x.getBoundingClientRect(); set(r.width / 2, r.height / 2, r.width); });
  x.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); x.click(); } });
})();

/* 21st Pressure Type: písmena nadpisu se nafouknou, když se k nim přiblíží kurzor */
(function pressure() {
  const h = $('.pressure'); if (!h || !FINE || RM) return;
  const cs = $$('.c', h);
  h.closest('section').addEventListener('pointermove', e => {
    for (const c of cs) {
      const r = c.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      const k = clamp(1 - d / 260, 0, 1);
      c.style.transform = `scaleY(${1 + k * .22}) translateY(${-k * 6}px)`;
    }
  });
})();

/* úvodní LED tabule se snímkem cen z 27. 11. 2026 */
(function tape() {
  const c = $('#tape'); if (!c) return;
  const Q = [['S&P 500', '7 297,49', '+1,60 %'], ['NASDAQ', '24 129,50', '+2,31 %'], ['DOW', '50 774,94', '+1,18 %'], ['AAPL', '358,54', '+0,83 %'], ['GE', '323,94', '+2,20 %'], ['BRK-B', '580,79', '+0,25 %'], ['NKE', '37,32', '+1,80 %'], ['BTC', '59 481,55', '']];
  led(c, Q.map(q => q.filter(Boolean).join(' ')).join('  ◆  ') + '  ◆  ', {speed: .06});
})();

/* plovoucí emoji se nakloní za myší (parallax vrstev) */
(function floaties() {
  const f = $$('.floaty'); if (!f.length || !FINE || RM) return;
  addEventListener('pointermove', e => f.forEach((el, i) => { const k = (i % 3 + 1) * 10; el.style.translate = `${(e.clientX / innerWidth - .5) * k}px ${(e.clientY / innerHeight - .5) * k}px`; }), {passive: true});
})();

/* ================= ROBOT: backtest na skutečných 400 dnech BTC ================= */
const CLOSE = typeof BTC !== 'undefined' ? BTC.map(r => r[1]) : [];
const DATES = typeof BTC !== 'undefined' ? BTC.map(r => r[0]) : [];
const sma = (a, n) => a.map((_, i) => i < n - 1 ? null : a.slice(i - n + 1, i + 1).reduce((s, v) => s + v, 0) / n);
/* strategie: 'cross' = rychlý průměr nad pomalým, 'trend' = cena nad pomalým průměrem. Obchod na další svíčce, poplatek v % z obchodu. */
function backtest(close, fast, slow, mode, fee = .1) {
  const f = sma(close, fast), s = sma(close, slow);
  let eq = 1, pos = 0, trades = 0, peak = 1, dd = 0;
  const curve = [1], sig = [];
  for (let i = 1; i < close.length; i++) {
    if (pos) eq *= close[i] / close[i - 1];
    const want = s[i] == null ? 0 : (mode === 'cross' ? f[i] > s[i] : close[i] > s[i]) ? 1 : 0;
    if (want !== pos) { eq *= 1 - fee / 100; pos = want; trades++; sig.push([i, want]); }
    peak = Math.max(peak, eq); dd = Math.min(dd, eq / peak - 1);
    curve.push(eq);
  }
  return {curve, ret: (eq - 1) * 100, trades, dd: dd * 100, sig, f, s};
}
// self-check: rostoucí řada → strategie „trend“ vydělá, bez obchodu je výsledek 0 %
console.assert(backtest([1, 2, 3, 4, 5, 6, 7, 8], 2, 3, 'trend', 0).ret > 0 && backtest([5, 5, 5, 5], 2, 3, 'trend', 0).ret === 0, 'backtest nesedí');

/* SVG graf dvou čar s plochou, tečkou na konci a tooltipem (fin-agent) */
function lines(box, series, labels) {
  const tip = $('.tip', box) || box.appendChild(Object.assign(document.createElement('div'), {className: 'tip'}));
  const draw = () => {
    const W = box.clientWidth, H = box.clientHeight; if (!W) return;
    const all = series.flatMap(s => s.d), lo = Math.min(...all), hi = Math.max(...all), n = series[0].d.length;
    const X = i => i / (n - 1) * (W - 8) + 4, Y = v => H - 22 - (v - lo) / (hi - lo || 1) * (H - 40);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.n).join(' proti '))}">`;
    svg += `<line x1="0" x2="${W}" y1="${Y(1)}" y2="${Y(1)}" stroke="rgba(255,255,255,.18)" stroke-dasharray="4 6"/>`;
    series.forEach((s, k) => {
      const pts = s.d.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
      if (!k) svg += `<defs><linearGradient id="g${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.c}" stop-opacity=".35"/><stop offset="1" stop-color="${s.c}" stop-opacity="0"/></linearGradient></defs><polygon points="${X(0)},${H - 22} ${pts} ${X(n - 1)},${H - 22}" fill="url(#g${k})"/>`;
      svg += `<polyline points="${pts}" fill="none" stroke="${s.c}" stroke-width="${k ? 2 : 3}" stroke-linejoin="round"/><circle cx="${X(n - 1)}" cy="${Y(s.d[n - 1])}" r="5" fill="${s.c}"/>`;
    });
    svg += `<line class="hv" x1="0" x2="0" y1="0" y2="${H - 22}" stroke="rgba(255,255,255,.4)" opacity="0"/>`;
    svg += `<text x="4" y="${H - 4}" fill="#8e97c9" font-size="11" font-family="Azeret Mono">${labels[0]}</text><text x="${W - 4}" y="${H - 4}" fill="#8e97c9" font-size="11" font-family="Azeret Mono" text-anchor="end">${labels[n - 1]}</text></svg>`;
    box.querySelector('svg')?.remove(); box.insertAdjacentHTML('afterbegin', svg);
    const sv = $('svg', box), hv = $('.hv', sv);
    sv.onpointermove = e => {
      const r = sv.getBoundingClientRect(), i = clamp(Math.round((e.clientX - r.left - 4) / (W - 8) * (n - 1)), 0, n - 1);
      hv.setAttribute('x1', X(i)); hv.setAttribute('x2', X(i)); hv.setAttribute('opacity', 1);
      tip.innerHTML = `${labels[i]}<br>` + series.map(s => `<span style="color:${s.c === '#c8ff3d' ? '#5a8a00' : s.c}">●</span> ${s.n}: ${sgn((s.d[i] - 1) * 100)}`).join('<br>');
      tip.style.opacity = 1; tip.style.left = Math.min(X(i) + 12, W - 190) + 'px'; tip.style.top = '8px';
    };
    sv.onpointerleave = () => { tip.style.opacity = 0; hv.setAttribute('opacity', 0); };
  };
  new ResizeObserver(draw).observe(box); draw();
}

(function robotSim() {
  const box = $('#eq'); if (!box || !CLOSE.length) return;
  const S = {mode: 'cross', fast: 20, slow: 50, fee: .1};
  const bh = CLOSE.map(v => v / CLOSE[0]);
  let slotT = 0;
  function run() {
    if (S.fast >= S.slow) S.fast = Math.max(5, S.slow - 5);
    $('#fast').value = S.fast; $('#fastV').textContent = S.fast; $('#slowV').textContent = S.slow; $('#feeV').textContent = nf(S.fee, 2) + ' %';
    $('#fastRow').style.display = S.mode === 'cross' ? '' : 'none';
    const r = backtest(CLOSE, S.fast, S.slow, S.mode, S.fee), bhr = (bh[bh.length - 1] - 1) * 100;
    lines(box, [{n: 'Robot', d: r.curve, c: '#c8ff3d'}, {n: 'Kup a drž', d: bh, c: '#3a6bff'}], DATES.map(czDate));
    $('#tRet').textContent = sgn(r.ret); $('#tRet').className = r.ret >= 0 ? 'up' : 'dn';
    $('#tBH').textContent = sgn(bhr); $('#tBH').className = bhr >= 0 ? 'up' : 'dn';
    $('#tTr').textContent = nf(r.trades); $('#tDD').textContent = sgn(r.dd);
    const diff = r.ret - bhr;
    clearTimeout(slotT); slotT = setTimeout(() => slot($('#diff'), sgn(diff, 1, ' p. b.')), RM ? 0 : 120);
    $('#diff').className = 'big ' + (diff >= 0 ? 'up' : 'dn');
    $('#verdict').textContent = diff >= 0 ? `Robot porazil „kup a drž“ o ${nf(diff, 1)} procentního bodu. Na jiném období to může být naopak.` : `„Kup a drž“ vyhrálo o ${nf(-diff, 1)} procentního bodu. I tohle je výsledek: ne každé pravidlo funguje.`;
  }
  $('#mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.mode = b.dataset.v; $$('#mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); run(); });
  $('#fast').addEventListener('input', e => { S.fast = +e.target.value; run(); });
  $('#slow').addEventListener('input', e => { S.slow = +e.target.value; run(); });
  $('#fee').addEventListener('input', e => { S.fee = +e.target.value; run(); });
  $('#best').addEventListener('click', e => {
    // mřížka: najde nejlepší dvojici na TĚCHTO datech (přeučení, ukazuje proč je potřeba test mimo vzorek)
    let best = null;
    for (let s = 20; s <= 120; s += 5) for (let f = 5; f < s; f += 5) { const r = backtest(CLOSE, f, s, S.mode, S.fee); if (!best || r.ret > best.r) best = {f, s, r: r.ret}; }
    S.fast = best.f; S.slow = best.s; $('#slow').value = S.slow; run(); confetti(e.clientX, e.clientY);
    $('#bestNote').textContent = `Nejlepší nastavení na těchto 400 dnech: ${S.mode === 'cross' ? best.f + ' / ' : ''}${best.s} dní. Pozor: vybrané zpětně, na budoucích datech to tak dobře fungovat nemusí (přeučení).`;
  });
  run();
})();

/* scrollytelling: 4 kroky, graf vlevo se mění podle kroku */
(function story() {
  const c = $('#storyC'); if (!c || !CLOSE.length) return;
  const lis = $$('#steps li'); let step = 0, shown = 0;
  const r = backtest(CLOSE, 20, 50, 'cross', .1);
  const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { step = lis.indexOf(e.target); lis.forEach((l, k) => l.classList.toggle('active', k === step)); $('#stepLbl').textContent = `krok ${step + 1} ze 4`; } }), {rootMargin: '-45% 0px -45% 0px'});
  lis.forEach(l => sio.observe(l));
  const n = CLOSE.length, lo = Math.min(...CLOSE), hi = Math.max(...CLOSE);
  loop(c, (ctx, w, h, t) => {
    shown += (step - shown) * (RM ? 1 : .08);
    ctx.clearRect(0, 0, w, h);
    const X = i => 10 + i / (n - 1) * (w - 20), Y = v => h - 20 - (v - lo) / (hi - lo) * (h - 40);
    const pathOf = (a, col, lw, alpha = 1) => { ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); let st = false; a.forEach((v, i) => { if (v == null) return; st ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)); st = true; }); ctx.stroke(); ctx.globalAlpha = 1; };
    pathOf(CLOSE, '#ffffff', 2, step >= 3 ? .25 : .9);
    if (shown > .5) { pathOf(r.f, '#c8ff3d', 2.5, Math.min(1, shown - .5) * (step >= 3 ? .3 : 1)); pathOf(r.s, '#25e0a4', 2.5, Math.min(1, shown - .5) * (step >= 3 ? .3 : 1)); }
    if (shown > 1.5) for (const [i, on] of r.sig) { ctx.fillStyle = on ? '#25e0a4' : '#ff5c6c'; ctx.beginPath(); const y = Y(CLOSE[i]) + (on ? 14 : -14); ctx.moveTo(X(i), y + (on ? -8 : 8)); ctx.lineTo(X(i) - 6, y); ctx.lineTo(X(i) + 6, y); ctx.fill(); }
    if (shown > 2.5) { const eq = r.curve.map(v => v * CLOSE[0]); pathOf(eq, '#c8ff3d', 4); ctx.fillStyle = '#c8ff3d'; ctx.font = '600 13px Azeret Mono'; ctx.fillText('robot ' + sgn(r.ret), X(n - 1) - 130, Y(eq[n - 1]) - 12); }
    // jemné pulzování konce čáry
    const p = RM ? .5 : (t / 1200) % 1; ctx.strokeStyle = `rgba(200,255,61,${1 - p})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(n - 1), Y(CLOSE[n - 1]), 4 + p * 18, 0, 7); ctx.stroke();
  });
})();

/* ---------- fin-agent: okno s terminálem a pixelovým robotem ---------- */
const ROBOT_MAP = ['.......BB.......', '.......BB.......', '.......SS.......', '...HHHHHHHHHH...', '..HHHHHHHHHHHh..', '.KHVVVVVVVVVVhK.', '.KHVVVVVVVVVVhK.', '.KHVVVVVVVVVVhK.', '..HVVVVVVVVVVh..', '..HHHHHHHHHHHh..', '..HHHMmMmMmHHh..', '...HHHHHHHHhh...', '......NNNN......', '...TTTTTTTTTt...', '..TTTTTTTTTTTt..', '..TTCCCCTTGTTt..', '..TTCCCCTTrTTt..', '..TTTTTTTTTTTt..', '...TTTTTTTTTt...', '....LL....LL....', '...FFF....FFF...'];
const ROBOT_COL = {B: '#ff5c6c', S: '#9aa3ad', H: '#c8ff3d', h: '#8fbf1f', K: '#9aa3ad', V: '#17191d', M: '#2b3a08', m: '#6f9a12', N: '#9aa3ad', T: '#3a6bff', t: '#2549b8', C: '#57f0ff', G: '#25e0a4', r: '#ff5c6c', L: '#9aa3ad', F: '#5d636b', A: '#2549b8'};
function robotSVG() {
  const px = (x, y, c) => `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`;
  let body = '', bulb = '';
  ROBOT_MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; if (ch === 'B') bulb += px(x, y, ROBOT_COL.B); else body += px(x, y, ROBOT_COL[ch]); }));
  const arm = pts => pts.map(([x, y], i) => px(x, y, i === pts.length - 1 ? '#5d636b' : ROBOT_COL.A)).join('');
  const eyesO = [[4, 6], [5, 6], [4, 7], [5, 7], [10, 6], [11, 6], [10, 7], [11, 7]].map(([x, y]) => px(x, y, '#57f0ff')).join('') + px(4, 6, '#c9fbff') + px(10, 6, '#c9fbff');
  const eyesC = [[4, 7], [5, 7], [10, 7], [11, 7]].map(([x, y]) => px(x, y, '#57f0ff')).join('');
  return `<svg class="robot" viewBox="-0.5 -0.5 17 22" shape-rendering="crispEdges" role="img" aria-label="Pixelový robot, klikni a zamává"><g class="bob"><g class="bulb">${bulb}</g>${body}<g class="arm-l">${arm([[1, 14], [0, 15], [0, 16], [0, 17]])}</g><g class="arm-r">${arm([[14, 14], [15, 15], [15, 16], [15, 17]])}</g><g class="arm-w" style="display:none">${arm([[14, 14], [15, 13], [15, 12], [15, 11]])}</g><g class="eyes"><g class="eo">${eyesO}</g><g class="ec" style="display:none">${eyesC}</g></g></g></svg>`;
}
function wakeRobots() {
  const bots = $$('svg.robot');
  bots.forEach(svg => {
    const eo = $('.eo', svg), ec = $('.ec', svg), aw = $('.arm-w', svg), ar = $('.arm-r', svg);
    const blink = () => { eo.style.display = 'none'; ec.style.display = ''; setTimeout(() => { eo.style.display = ''; ec.style.display = 'none'; }, 140); setTimeout(blink, 2600 + Math.random() * 3200); };
    if (!RM) setTimeout(blink, 1200);
    svg.addEventListener('click', () => { if (svg.waving) return; svg.waving = 1; let n = 0; const f = () => { const up = n % 2 === 0; aw.style.display = up ? '' : 'none'; ar.style.display = up ? 'none' : ''; if (++n < 6) setTimeout(f, 220); else svg.waving = 0; }; f(); });
  });
  addEventListener('pointermove', e => { for (const svg of bots) { const r = svg.getBoundingClientRect(); if (!r.width) continue; const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .33), d = Math.hypot(dx, dy) || 1; $('.eyes', svg).setAttribute('transform', `translate(${clamp(Math.round(dx / d * 1.4), -1, 1)} ${clamp(Math.round(dy / d * 1.2), -1, 1)})`); } }, {passive: true});
}
function agentRun(el, cfg) {
  const act = cfg.activity.map(([a, b]) => `<div class="row"><span>${a}</span><span>${b}</span></div>`).join('');
  el.innerHTML = `<div class="welcome"><span class="lbl">kvanta-agent v1.0</span><div class="l"><b>Vítej zpět!</b>${robotSVG()}<small>paper účet · bez skutečných peněz<br>~/kvanta</small></div><div class="r"><h4>Nedávná aktivita</h4><div>${act}</div><h4>Sleduju</h4><div>${cfg.watch.map(s => `<div>${s}</div>`).join('')}</div></div></div><div class="tline"><span class="p">&gt;</span> <span class="typed"></span><span class="cursor"></span></div><div class="steps2"></div>`;
  wakeRobots();
  const typed = $('.typed', el), steps = $('.steps2', el), cur = $('.cursor', el);
  let run = 0;
  const play = () => {
    const id = ++run; typed.textContent = ''; steps.innerHTML = ''; cur.style.display = '';
    let i = 0;
    const type = () => { if (id !== run) return; i = Math.min(cfg.prompt.length, i + (RM ? 999 : 2)); typed.textContent = cfg.prompt.slice(0, i); if (i < cfg.prompt.length) setTimeout(type, 22); else { cur.style.display = 'none'; setTimeout(() => next(0), 400); } };
    const next = k => {
      if (id !== run || k >= cfg.steps.length) return;
      const s = cfg.steps[k], d = document.createElement('div'); d.className = 'step';
      d.innerHTML = `<div>${s.t}${s.bar ? `<div class="pbar"><span class="tr"><i></i></span><em>${s.bar}</em></div>` : ''}${s.sub ? `<span class="sub">└ ${s.sub}</span>` : ''}</div>`;
      steps.appendChild(d); requestAnimationFrame(() => { d.classList.add('on'); const b = $('.tr i', d); if (b) setTimeout(() => b.style.width = '100%', 60); });
      setTimeout(() => { d.classList.add('done'); next(k + 1); }, RM ? 0 : s.bar ? 1200 : 700);
    };
    type();
  };
  const io2 = new IntersectionObserver(([e]) => { if (e.isIntersecting) { play(); io2.disconnect(); } }, {threshold: .35}); io2.observe(el);
  return play;
}
(function robotTerm() {
  const el = $('#term'); if (!el || !CLOSE.length) return;
  const r = backtest(CLOSE, 20, 50, 'cross', .1), bhr = (CLOSE[CLOSE.length - 1] / CLOSE[0] - 1) * 100;
  const play = agentRun(el, {
    activity: [['backtest SMA 20/50', 'před chvílí'], ['porovnání 24 strategií', 'včera'], ['paper účet', '100 000 $']],
    watch: ['BTC · 400 denních svíček', 'Fed 9. 12. · CPI 10. 12.'],
    prompt: 'kvanta backtest BTC --strategie sma 20/50 --poplatek 0,1%',
    steps: [
      {t: `Načítám ${nf(CLOSE.length)} denních závěrů BTC`, sub: `${czDate(DATES[0])} → ${czDate(DATES[DATES.length - 1])}`},
      {t: 'Počítám klouzavé průměry 20 a 50 dní', bar: 'hotovo'},
      {t: `Hledám překřížení: ${r.trades} obchodů`, sub: 'nákup = rychlý nad pomalým, prodej = pod'},
      {t: `Robot ${sgn(r.ret)} · kup a drž ${sgn(bhr)}`, sub: `největší propad robota ${sgn(r.dd)}`},
      {t: 'Hotovo. Žádné skutečné peníze, jen papír ✓'}
    ]
  });
  $('#replay').addEventListener('click', play);
})();

/* ================= KOPÍROVAT ================= */
let coinColors = 10;
(function copyPage() {
  const feed = $('#feed'); if (!feed || typeof CONG === 'undefined') return;
  const fD = iso => { const [y, m, d] = iso.split('-'); return `${+d}. ${+m}.`; };
  const buys = CONG.filter(r => r.side === 'B').length, sells = CONG.length - buys;
  const lags = CONG.map(r => r.lag), avg = lags.reduce((a, b) => a + b, 0) / lags.length;
  // měřák nákupy / prodeje
  $('#meter').innerHTML = `<i style="width:0"></i><i style="width:0"></i><i style="width:0"></i>`;
  const io3 = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; const m = $$('#meter i'); m[0].style.width = buys / CONG.length * 100 + '%'; m[2].style.width = sells / CONG.length * 100 + '%'; io3.disconnect(); }); io3.observe($('#meter'));
  $('#mLbl').textContent = `${buys} nákupy · ${sells} prodejů → politici teď spíš prodávají`;
  $('#lagAvg').dataset.count = avg.toFixed(1); $('#lagAvg').dataset.dec = 1;
  $('#lagMax').textContent = Math.max(...lags) + ' dní'; $('#lagMin').textContent = Math.min(...lags) + ' dní';
  io.observe($('#lagAvg'));
  // živý feed (fin-agent radar): nové řádky naskakují nahoru, běží jen když je vidět
  let fi = 0, fv = false;
  const push = () => {
    const r = CONG[fi++ % CONG.length], d = document.createElement('div'); d.className = 'fl';
    d.innerHTML = `<span style="color:#8e97c9">${fD(r.dd)}</span><span class="pill ${r.side === 'B' ? 'b' : 's'}">${r.side === 'B' ? 'NÁKUP' : 'PRODEJ'}</span><b>${esc(r.t)}</b><span>${esc(r.who)} <small style="color:#8e97c9">${esc(r.pty)}</small></span><span style="color:#b9c1ef">${esc(r.amt)}</span>`;
    feed.prepend(d); while (feed.children.length > 9) feed.lastChild.remove();
  };
  for (let k = 0; k < 8; k++) push();
  new IntersectionObserver(([e]) => { fv = e.isIntersecting; }).observe(feed);
  if (!RM) setInterval(() => { if (fv && !document.hidden) push(); }, 2400);
  // tabulka s filtrem
  const sel = $('#who');
  sel.innerHTML = '<option value="">Všichni politici</option>' + [...new Set(CONG.map(r => r.who))].map(w => `<option>${esc(w)}</option>`).join('');
  const side = {v: ''};
  const tab = () => {
    const L = CONG.filter(r => (!sel.value || r.who === sel.value) && (!side.v || r.side === side.v));
    $('#tb').innerHTML = L.map(r => `<tr><td>${esc(r.who)}</td><td><b>${esc(r.t)}</b> <small style="color:var(--mut)">${esc(r.co)}</small></td><td><span class="pill ${r.side === 'B' ? 'b' : 's'}">${r.side === 'B' ? 'NÁKUP' : 'PRODEJ'}</span></td><td class="n">${fD(r.td)}</td><td class="n">${fD(r.dd)}</td><td class="n"><b>${r.lag}</b> d</td></tr>`).join('');
    $('#cnt').textContent = `${L.length} z ${CONG.length} obchodů`;
  };
  sel.addEventListener('change', tab);
  $('#side').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; side.v = b.dataset.v; $$('#side button').forEach(x => x.setAttribute('aria-pressed', x === b)); tab(); });
  tab();
  // 13F fondy: výběr fondu → sloupce vah
  const fb = $('#fund');
  fb.innerHTML = FUNDS.map((f, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${esc(f.n)}</button>`).join('');
  const showF = i => {
    const f = FUNDS[i], mx = Math.max(...f.h.map(h => h[1]));
    $('#fMeta').textContent = `${f.m} · ${f.tot}`;
    $('#bars').innerHTML = f.h.map(([t, w], k) => `<div class="fbar" style="--w:${w / mx * 100}%;--d:${k * 60}ms"><b>${esc(t)}</b><span><i></i></span><em class="num">${nf(w, 1)} %</em></div>`).join('');
    $('#fCh').innerHTML = (f.ch || []).map(c => `<li>${esc(c)}</li>`).join('');
    coinColors = f.h.length;
  };
  fb.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#fund button').forEach(x => x.setAttribute('aria-pressed', x === b)); showF(+b.dataset.i); });
  showF(0);
})();

/* originkit Coinburst Lattice: kostka z mincí, otáčí se, tahem myši ji roztočíš */
(function coins() {
  const c = $('#coins'); if (!c || !c.getContext) return;
  const N = 5, P = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) if (x % (N - 1) === 0 || y % (N - 1) === 0 || z % (N - 1) === 0) P.push({x: x - 2, y: y - 2, z: z - 2, ph: Math.random() * 6.28});
  let ry = .6, rx = -.45, vy = .006, drag = null, burstT = -1e9;
  c.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, ry, rx}; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (drag) { ry = drag.ry + (e.clientX - drag.x) * .01; rx = drag.rx + (e.clientY - drag.y) * .01; } });
  c.addEventListener('pointerup', () => drag = null);
  c.addEventListener('dblclick', () => burstT = performance.now());
  c.addEventListener('keydown', e => { if (e.key === 'Enter') burstT = performance.now(); if (e.key === 'ArrowLeft') ry -= .2; if (e.key === 'ArrowRight') ry += .2; });
  loop(c, (ctx, w, h, t) => {
    if (!drag && !RM) ry += vy;
    ctx.clearRect(0, 0, w, h);
    const S = Math.min(w, h) * .14, cx = w / 2, cy = h / 2, b = clamp((t - burstT) / 900, 0, 1), boom = Math.sin(b * Math.PI) * 1.4;
    const pts = P.map(p => {
      const k = 1 + boom;
      let x = p.x * k, y = p.y * k, z = p.z * k;
      let X = x * Math.cos(ry) - z * Math.sin(ry), Z = x * Math.sin(ry) + z * Math.cos(ry);
      const Y = y * Math.cos(rx) - Z * Math.sin(rx); Z = y * Math.sin(rx) + Z * Math.cos(rx);
      const f = 6 / (6 + Z);
      return {sx: cx + X * S * f, sy: cy + Y * S * f, z: Z, f, p};
    }).sort((a, b2) => b2.z - a.z);
    for (const q of pts) {
      const spin = Math.cos(t * .002 + q.p.ph), rw = S * .42 * q.f * Math.max(.12, Math.abs(spin)), rh = S * .42 * q.f;
      const g = ctx.createLinearGradient(q.sx - rw, q.sy - rh, q.sx + rw, q.sy + rh);
      const hue = (q.p.x + q.p.y + 4) % coinColors < coinColors / 2;
      g.addColorStop(0, hue ? '#f1ffb8' : '#bfe9ff'); g.addColorStop(.5, hue ? '#c8ff3d' : '#3a6bff'); g.addColorStop(1, hue ? '#6f9a12' : '#1b2f8a');
      ctx.fillStyle = g; ctx.globalAlpha = .55 + .45 * q.f / 1.6;
      ctx.beginPath(); ctx.ellipse(q.sx, q.sy, rw, rh, 0, 0, 7); ctx.fill();
      if (Math.abs(spin) > .5) { ctx.fillStyle = 'rgba(11,20,70,.55)'; ctx.font = `700 ${rh}px Tanker, Impact`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', q.sx, q.sy + 1); }
    }
    ctx.globalAlpha = 1;
  });
})();

/* ================= RIZIKO: Monte Carlo ================= */
/* denní log-výnosy BTC z dat → roční volatilita; simulace s nulovým driftem (konzervativní předpoklad, žádná předpověď směru) */
const BTC_VOL = CLOSE.length ? (() => { const r = CLOSE.slice(1).map((v, i) => Math.log(v / CLOSE[i])), m = r.reduce((a, b) => a + b, 0) / r.length; return Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)) * Math.sqrt(365) * 100; })() : 0;
function monteCarlo(amount, volPct, days, n = 2000, seed = 7) {
  const R = rng(seed), sd = volPct / 100 / Math.sqrt(365), paths = [], ends = [];
  const gauss = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };
  for (let k = 0; k < n; k++) {
    let x = amount; const p = k < 140 ? [x] : null;
    for (let d = 0; d < days; d++) { x *= Math.exp(-sd * sd / 2 + sd * gauss()); if (p) p.push(x); }
    ends.push(x); if (p) paths.push(p);
  }
  const loss = ends.map(e => amount - e).sort((a, b) => b - a);
  const i95 = Math.floor(n * .05), var95 = loss[i95], cvar = loss.slice(0, i95 + 1).reduce((a, b) => a + b, 0) / (i95 + 1);
  return {paths, var95, cvar, pLoss: ends.filter(e => e < amount).length / n * 100, worst: loss[0], best: -loss[loss.length - 1]};
}
// self-check: bez volatility žádné riziko; s volatilitou je VaR kladný a CVaR ≥ VaR
console.assert(monteCarlo(1000, 0, 10, 200).var95 === 0 && (r => r.var95 > 0 && r.cvar >= r.var95)(monteCarlo(1000, 60, 30, 500)), 'Monte Carlo nesedí');

(function riskSim() {
  const c = $('#burst'); if (!c) return;
  const S = {amt: 100000, vol: Math.round(BTC_VOL), days: 30};
  let res = null, born = 0;
  $('#btcVol').textContent = nf(BTC_VOL, 1) + ' %';
  $$('#vols button').forEach(b => { if (b.dataset.v === 'btc') b.dataset.n = Math.round(BTC_VOL); });
  let slotT = 0;
  function run() {
    $('#amtV').textContent = nf(S.amt) + ' Kč'; $('#volV').textContent = nf(S.vol) + ' %'; $('#daysV').textContent = S.days + ' dní';
    res = monteCarlo(S.amt, S.vol, S.days); born = performance.now();
    clearTimeout(slotT); slotT = setTimeout(() => slot($('#var'), '−' + nf(res.var95) + ' Kč'), RM ? 0 : 120);
    $('#cvar').textContent = '−' + nf(res.cvar) + ' Kč'; $('#pl').textContent = nf(res.pLoss, 0) + ' %';
    $('#best2').textContent = '+' + nf(res.best) + ' Kč'; $('#worst').textContent = '−' + nf(res.worst) + ' Kč';
    $('#varTxt').textContent = `V 95 z 100 simulací ztratíš za ${S.days} dní méně než ${nf(res.var95)} Kč. Ve zbylých 5 nejhorších je průměrná ztráta ${nf(res.cvar)} Kč.`;
    rd.redraw();
  }
  // originkit Star burst Graph: 140 cest se rozletí z jednoho bodu, zelené nad vkladem, červené pod
  const rd = loop(c, (ctx, w, h, t) => {
    ctx.clearRect(0, 0, w, h); if (!res) return;
    const all = res.paths.flat(), lo = Math.min(...all), hi = Math.max(...all), n = res.paths[0].length;
    const grow = RM ? 1 : clamp((t - born) / 1400, 0, 1), e = 1 - (1 - grow) ** 3, upto = Math.max(1, Math.floor(e * (n - 1)));
    const X = i => 30 + i / (n - 1) * (w - 60), Y = v => h - 24 - (v - lo) / (hi - lo || 1) * (h - 48);
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(30, Y(S.amt)); ctx.lineTo(w - 30, Y(S.amt)); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of res.paths) {
      const up = p[n - 1] >= S.amt; ctx.strokeStyle = up ? 'rgba(37,224,164,.28)' : 'rgba(255,92,108,.3)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(0), Y(p[0])); for (let i = 1; i <= upto; i++) ctx.lineTo(X(i), Y(p[i])); ctx.stroke();
      ctx.fillStyle = up ? '#25e0a4' : '#ff5c6c'; ctx.beginPath(); ctx.arc(X(upto), Y(p[upto]), 1.8, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // hranice 5 % nejhorších
    const yv = Y(S.amt - res.var95); ctx.strokeStyle = '#ffc83d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, yv); ctx.lineTo(w - 30, yv); ctx.stroke();
    ctx.fillStyle = '#ffc83d'; ctx.font = '600 12px Azeret Mono'; ctx.fillText('VaR 95 %', w - 100, yv - 8);
    const pul = RM ? 0 : (t / 900) % 1; ctx.strokeStyle = `rgba(200,255,61,${1 - pul})`; ctx.beginPath(); ctx.arc(X(0), Y(S.amt), 5 + pul * 26, 0, 7); ctx.stroke();
    ctx.fillStyle = '#c8ff3d'; ctx.beginPath(); ctx.arc(X(0), Y(S.amt), 5, 0, 7); ctx.fill();
  });
  $('#amt').addEventListener('input', e => { S.amt = +e.target.value; run(); });
  $('#days').addEventListener('input', e => { S.days = +e.target.value; run(); });
  $('#vol').addEventListener('input', e => { S.vol = +e.target.value; $$('#vols button').forEach(x => x.setAttribute('aria-pressed', false)); run(); });
  $('#vols').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.vol = +(b.dataset.n || b.dataset.v); $('#vol').value = S.vol; $$('#vols button').forEach(x => x.setAttribute('aria-pressed', x === b)); run(); });
  $('#again').addEventListener('click', () => { born = performance.now(); rd.redraw(); });
  $('#vol').value = S.vol;
  run();
})();

/* ================= MAKRO ================= */
/* časy v SEČ (UTC+1) podle kalendáře v terminálu */
const CAL_T = ['2026-12-01T16:00:00+01:00', '2026-12-04T14:30:00+01:00', '2026-12-09T20:00:00+01:00', '2026-12-10T14:30:00+01:00', '2026-12-17T14:30:00+01:00', '2026-12-30T20:00:00+01:00'];
(function macro() {
  const box = $('#cal'); if (!box || typeof CAL === 'undefined') return;
  const now = Date.now(), ni = CAL_T.findIndex(t => Date.parse(t) > now);
  const icons = ['🧾', '👷', '🏦', '🛒', '🇨🇿', '📝'];
  box.innerHTML = CAL.map(([d, h, s], i) => `<div class="ev reveal ${i < ni || ni < 0 ? 'past' : i === ni ? 'next' : ''}"><div class="d">${esc(d)}</div><div><h3>${icons[i]} ${esc(h)}</h3><small>${esc(s)}</small></div><span class="pill ${i === ni ? 'b' : ''}" style="${i === ni ? 'background:var(--navy);color:var(--lime)' : ''}">${i < ni || ni < 0 ? '✓ proběhlo' : i === ni ? '● další' : 'čeká'}</span></div>`).join('');
  $$('.ev', box).forEach(el => io.observe(el));
  // osa se kreslí se scrollem (21st SVG Follow Scroll)
  const f = () => { const r = box.getBoundingClientRect(); box.style.setProperty('--draw', clamp((innerHeight * .75 - r.top) / r.height, 0, 1).toFixed(3)); };
  if (!RM) { onScroll.push(f); f(); }
  // odpočet do další události
  if (ni < 0) { $('#cdName').textContent = 'Všechny prosincové události proběhly.'; return; }
  $('#cdName').textContent = CAL[ni][1] + ' · ' + CAL[ni][0];
  const tgt = Date.parse(CAL_T[ni]);
  const tick = () => {
    let s = Math.max(0, (tgt - Date.now()) / 1000);
    const parts = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), Math.floor(s % 60)];
    $$('#cd b').forEach((b, i) => { const v = String(parts[i]).padStart(2, '0'); if (b.textContent !== v) { b.textContent = v; if (!RM) b.animate([{transform: 'translateY(-30%)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 350, easing: 'cubic-bezier(.34,1.56,.64,1)'}); } });
  };
  tick(); setInterval(tick, 1000);
})();

/* originkit Predictive Arc: pole teček, které tvoří oblouk a vlní se jako očekávání trhu */
(function arc() {
  const c = $('#arc'); if (!c || !c.getContext) return;
  let mx = .5;
  c.closest('section').addEventListener('pointermove', e => { mx = e.clientX / innerWidth; });
  loop(c, (ctx, w, h, t) => {
    ctx.clearRect(0, 0, w, h);
    const gap = 16, cols = Math.ceil(w / gap), rows = Math.ceil(h / gap);
    for (let i = 0; i < cols; i++) {
      const x = i * gap, u = i / cols, arcY = h * (.95 - .55 * Math.sin(u * Math.PI)) + Math.sin(u * 9 + t * .0012) * 18 - (1 - Math.abs(u - mx) * 2) * 40;
      for (let j = 0; j < rows; j++) {
        const y = j * gap; if (y < arcY) continue;
        const d = (y - arcY) / (h * .45), a = clamp(1 - d, 0, 1);
        ctx.fillStyle = `rgba(${u < .5 ? '200,255,61' : '58,107,255'},${a * .85})`;
        const s = 1 + a * 2.6; ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
  });
})();
