/* ===================== GRAFY (canvas) ===================== */
const COL = {};
function readColors(){ const cs = getComputedStyle(document.getElementById('lab') || document.documentElement); for (const k of ['--ink','--muted','--line','--accent','--amber','--good','--bad','--panel','--panel2','--bg','--c-scalp','--c-ict','--c-intraday','--c-swing','--c-trend','--c-quant','--c-event','--c-invest']) COL[k] = cs.getPropertyValue(k).trim(); }
const PALETTE = () => [COL['--accent'], COL['--amber'], COL['--c-ict'], COL['--c-swing'], COL['--c-trend'], COL['--c-scalp'], COL['--c-quant'], COL['--c-invest'], COL['--c-event'], COL['--muted']];
function prep(canvas, h){
  const dpr = window.devicePixelRatio || 1, w = Math.max(120, canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 300);
  canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); canvas.style.height = h + 'px';
  const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); return { c, w, h };
}
function niceTicks(lo, hi, n){
  if (!(hi > lo)){ hi = lo + 1; } const span = hi - lo, raw = span/n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw/mag;
  const st = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10)*mag, out = []; for (let v = Math.ceil(lo/st)*st; v <= hi + st*1e-9; v += st) out.push(+v.toFixed(10)); return out;
}
const alpha = (hex, a) => { if (!hex) return 'rgba(0,0,0,' + a + ')'; if (hex.startsWith('rgb')) return hex.replace(/rgba?\(([^)]+)\)/, (m, g) => 'rgba(' + g.split(',').slice(0,3).join(',') + ',' + a + ')'); const h = hex.replace('#',''); const n = parseInt(h.length === 3 ? h.split('').map(x => x+x).join('') : h, 16); return 'rgba(' + (n>>16 & 255) + ',' + (n>>8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
function fmtAxis(v, f){ if (f) return f(v); const a = Math.abs(v); if (a >= 1e6) return nf(v/1e6, 1) + ' M'; if (a >= 1e4) return Math.round(v).toLocaleString('cs-CZ'); if (a >= 100) return nf(v, 0); if (a >= 1) return nf(v, 1); return nf(v, 3); }

function lineChart(canvas, o){
  const { c, w, h } = prep(canvas, o.h || 220), pl = o.padL || 54, pr = 12, pt = 10, pb = 22, W = w - pl - pr, H = h - pt - pb;
  const ser = o.series.filter(s => !s.hidden && s.v && s.v.length);
  let lo = Infinity, hi = -Infinity, n = 0;
  for (const s of ser){ n = Math.max(n, s.v.length); for (const v of s.v) if (v !== null && isFinite(v)){ lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  if (o.ymin !== undefined) lo = Math.min(lo, o.ymin); if (o.ymax !== undefined) hi = Math.max(hi, o.ymax);
  if (o.refY !== undefined){ lo = Math.min(lo, o.refY); hi = Math.max(hi, o.refY); }
  if (!isFinite(lo)){ c.fillStyle = COL['--muted']; c.font = '12px ' + getComputedStyle(document.body).fontFamily; c.fillText('Zatím žádná data', pl, pt + 20); canvas._chart = null; return; }
  const pad = (hi - lo)*0.06 || Math.abs(hi)*0.05 || 1; lo -= pad; hi += pad;
  const X = k => pl + (n <= 1 ? 0 : k/(n-1)*W), Y = v => pt + (1 - (v - lo)/(hi - lo))*H;
  c.font = '11px ' + (COL.mono || 'monospace'); c.textBaseline = 'middle';
  for (const t of niceTicks(lo, hi, 4)){ const y = Y(t); c.strokeStyle = COL['--line']; c.lineWidth = 1; c.beginPath(); c.moveTo(pl, y); c.lineTo(w - pr, y); c.stroke(); c.fillStyle = COL['--muted']; c.textAlign = 'right'; c.fillText(fmtAxis(t, o.yfmt), pl - 6, y); }
  if (o.refY !== undefined){ const y = Y(o.refY); c.strokeStyle = COL['--muted']; c.setLineDash([3,3]); c.beginPath(); c.moveTo(pl, y); c.lineTo(w - pr, y); c.stroke(); c.setLineDash([]); }
  if (o.bands) for (const b of o.bands){ c.fillStyle = b.color; c.fillRect(X(b.i0), pt, Math.max(1, X(b.i1) - X(b.i0)), H); }
  if (o.x && o.x.length){ c.fillStyle = COL['--muted']; c.textBaseline = 'top'; const m = Math.min(5, o.x.length); for (let q = 0; q < m; q++){ const k = Math.round(q/(m-1 || 1)*(o.x.length - 1)); c.textAlign = q === 0 ? 'left' : q === m-1 ? 'right' : 'center'; c.fillText(o.x[k] || '', X(k), h - pb + 6); } }
  for (const s of ser){
    c.strokeStyle = s.color; c.lineWidth = s.w || 1.6; if (s.dash) c.setLineDash(s.dash); c.beginPath(); let st = false;
    for (let k = 0; k < s.v.length; k++){ const v = s.v[k]; if (v === null || !isFinite(v)){ st = false; continue; } const x = X(k), y = Y(v); if (!st){ c.moveTo(x, y); st = true; } else c.lineTo(x, y); }
    c.stroke(); c.setLineDash([]);
    if (s.fill){ const g = c.createLinearGradient(0, pt, 0, pt + H); g.addColorStop(0, alpha(s.color, 0.22)); g.addColorStop(1, alpha(s.color, 0)); c.lineTo(X(s.v.length - 1), pt + H); c.lineTo(X(0), pt + H); c.closePath(); c.fillStyle = g; c.fill(); }
    const lk = s.v.length - 1; if (s.v[lk] !== null && isFinite(s.v[lk])){ c.fillStyle = s.color; c.beginPath(); c.arc(X(lk), Y(s.v[lk]), 3, 0, 7); c.fill(); }
  }
  canvas._chart = { o, pl, pt, W, H, n, X, Y, ser };
  attachTip(canvas);
}
function attachTip(canvas){
  if (canvas._tip) return; canvas._tip = true;
  const tip = document.createElement('div'); tip.style.cssText = 'position:fixed;pointer-events:none;z-index:50;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font-size:12px;font-family:var(--f-mono);display:none;box-shadow:0 4px 14px rgba(0,0,0,.12);max-width:280px';
  document.body.appendChild(tip); canvas._tipEl = tip;
  canvas.addEventListener('mouseleave', () => { tip.style.display = 'none'; if (canvas._chart && canvas._chart.o.onHover) canvas._chart.o.onHover(null); });
  canvas.addEventListener('mousemove', e => {
    const ch = canvas._chart; if (!ch || ch.n < 2){ tip.style.display = 'none'; return; }
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, k = clamp(Math.round((x - ch.pl)/ch.W*(ch.n - 1)), 0, ch.n - 1);
    let html = ch.o.x && ch.o.x[k] ? '<div style="color:var(--muted)">' + esc(ch.o.x[k]) + '</div>' : '';
    if (ch.o.tip) html += ch.o.tip(k); else for (const s of ch.ser) if (s.v[k] !== undefined && s.v[k] !== null) html += '<div><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + s.color + ';margin-right:6px"></span>' + esc(s.label || '') + ' ' + fmtAxis(s.v[k], ch.o.tfmt || ch.o.yfmt) + '</div>';
    tip.innerHTML = html; tip.style.display = 'block'; tip.style.left = Math.min(window.innerWidth - 290, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 12) + 'px';
  });
}
function candleChart(canvas, o){
  const { c, w, h } = prep(canvas, o.h || 380), pl = 8, pr = 64, pt = 10, pb = 22, W = w - pl - pr, H = h - pt - pb, B = o.bars, n = B.length;
  if (!n){ canvas._chart = null; return; }
  let lo = Infinity, hi = -Infinity; for (const b of B){ lo = Math.min(lo, b.l); hi = Math.max(hi, b.h); }
  for (const l of o.hlines || []) if (l.y !== null && isFinite(l.y) && l.y > lo - (hi-lo)*0.6 && l.y < hi + (hi-lo)*0.6){ lo = Math.min(lo, l.y); hi = Math.max(hi, l.y); }
  const pad = (hi - lo)*0.04; lo -= pad; hi += pad;
  const bw = W/n, X = k => pl + (k + 0.5)*bw, Y = v => pt + (1 - (v - lo)/(hi - lo))*H;
  c.font = '11px ' + (COL.mono || 'monospace'); c.textBaseline = 'middle';
  for (const t of niceTicks(lo, hi, 6)){ const y = Y(t); c.strokeStyle = COL['--line']; c.beginPath(); c.moveTo(pl, y); c.lineTo(w - pr, y); c.stroke(); c.fillStyle = COL['--muted']; c.textAlign = 'left'; c.fillText(nf(t, 0), w - pr + 6, y); }
  for (const bx of o.boxes || []){ c.fillStyle = bx.color; const x0 = pl + bx.i0*bw, x1 = pl + (bx.i1 + 1)*bw; c.fillRect(x0, Y(bx.y1), x1 - x0, Y(bx.y0) - Y(bx.y1)); if (bx.label){ c.fillStyle = COL['--muted']; c.textAlign = 'left'; c.fillText(bx.label, x0 + 3, Y(bx.y1) + 8); } }
  for (const v of o.vlines || []){ c.strokeStyle = COL['--line']; c.setLineDash([2,3]); c.beginPath(); c.moveTo(X(v.i), pt); c.lineTo(X(v.i), pt + H); c.stroke(); c.setLineDash([]); if (v.label){ c.fillStyle = COL['--muted']; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(v.label, X(v.i) + 3, pt + 2); c.textBaseline = 'middle'; } }
  const up = COL['--good'], dn = COL['--bad'];
  for (let k = 0; k < n; k++){ const b = B[k], x = X(k), col = b.c >= b.o ? up : dn; c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(x, Y(b.h)); c.lineTo(x, Y(b.l)); c.stroke();
    const y0 = Y(Math.max(b.o, b.c)), y1 = Y(Math.min(b.o, b.c)); c.fillStyle = col; c.fillRect(x - Math.max(0.5, bw*0.35), y0, Math.max(1, bw*0.7), Math.max(1, y1 - y0)); }
  for (const ov of o.overlays || []){ c.strokeStyle = ov.color; c.lineWidth = ov.w || 1.4; if (ov.dash) c.setLineDash(ov.dash); c.beginPath(); let st = false; for (let k = 0; k < ov.v.length; k++){ const v = ov.v[k]; if (!isFinite(v)){ st = false; continue; } if (!st){ c.moveTo(X(k), Y(v)); st = true; } else c.lineTo(X(k), Y(v)); } c.stroke(); c.setLineDash([]); }
  for (const l of o.hlines || []){ if (l.y === null || !isFinite(l.y) || l.y < lo || l.y > hi) continue; const y = Y(l.y), x0 = l.i0 !== undefined ? pl + l.i0*bw : pl; c.strokeStyle = l.color; c.lineWidth = 1; c.setLineDash(l.dash || [4,3]); c.beginPath(); c.moveTo(x0, y); c.lineTo(w - pr, y); c.stroke(); c.setLineDash([]);
    c.fillStyle = l.color; c.textAlign = 'right'; c.fillText(l.label, w - pr - 4, y - 7); }
  for (const m of o.marks || []){ if (m.i < 0 || m.i >= n) continue; const x = X(m.i), y = Y(m.y); c.fillStyle = m.kind === 'entry' ? (m.side > 0 ? up : dn) : (m.win ? up : COL['--muted']);
    c.beginPath(); if (m.kind === 'entry'){ const s = m.side > 0 ? 1 : -1; c.moveTo(x, y + 2*s); c.lineTo(x - 5, y + 10*s); c.lineTo(x + 5, y + 10*s); } else { c.rect(x - 3.5, y - 3.5, 7, 7); } c.fill(); }
  if (o.x){ c.fillStyle = COL['--muted']; c.textBaseline = 'top'; const m = 6; for (let q = 0; q < m; q++){ const k = Math.round(q/(m-1)*(n-1)); c.textAlign = q === 0 ? 'left' : q === m-1 ? 'right' : 'center'; c.fillText(o.x[k] || '', X(k), h - pb + 6); } }
  canvas._chart = { o: { x: o.x, tip: k => { const b = B[k]; return 'O ' + nf(b.o,2) + ' H ' + nf(b.h,2) + '<br>L ' + nf(b.l,2) + ' C ' + nf(b.c,2) + (o.tipExtra ? o.tipExtra(k) : ''); } }, pl, pt, W, H, n, ser: [] };
  attachTip(canvas);
}
function barChart(canvas, o){
  const { c, w, h } = prep(canvas, o.h || 160), pl = 40, pr = 8, pt = 8, pb = 22, W = w - pl - pr, H = h - pt - pb, V = o.vals, n = V.length;
  if (!n){ c.fillStyle = COL['--muted']; c.font = '12px sans-serif'; c.fillText('Zatím žádná data', pl, pt + 20); return; }
  let lo = Math.min(0, ...V), hi = Math.max(0, ...V); if (hi === lo) hi = lo + 1; const pad = (hi - lo)*0.08; lo -= lo < 0 ? pad : 0; hi += pad;
  const Y = v => pt + (1 - (v - lo)/(hi - lo))*H, bw = W/n;
  c.font = '11px ' + (COL.mono || 'monospace'); c.textBaseline = 'middle';
  for (const t of niceTicks(lo, hi, 3)){ const y = Y(t); c.strokeStyle = COL['--line']; c.beginPath(); c.moveTo(pl, y); c.lineTo(w - pr, y); c.stroke(); c.fillStyle = COL['--muted']; c.textAlign = 'right'; c.fillText(o.yfmt ? o.yfmt(t) : nf(t, 0), pl - 5, y); }
  for (let k = 0; k < n; k++){ const v = V[k], y0 = Y(Math.max(0, v)), y1 = Y(Math.min(0, v)); c.fillStyle = o.color ? o.color(v, k) : (v >= 0 ? COL['--good'] : COL['--bad']); c.fillRect(pl + k*bw + bw*0.12, y0, Math.max(1, bw*0.76), Math.max(1, y1 - y0)); }
  if (o.labels){ c.fillStyle = COL['--muted']; c.textBaseline = 'top'; c.textAlign = 'center'; const step = Math.ceil(n/12); for (let k = 0; k < n; k += step) c.fillText(o.labels[k], pl + (k + 0.5)*bw, h - pb + 6); }
}
function gauge(canvas, v){
  const { c, w, h } = prep(canvas, 92), cx = w/2, cy = 82, r = Math.min(70, w/2 - 8);
  const segs = [[0,25,COL['--bad']],[25,45,alpha(COL['--bad'],0.45)],[45,55,COL['--line']],[55,75,alpha(COL['--good'],0.45)],[75,100,COL['--good']]];
  c.lineWidth = 11; for (const [a,b,col] of segs){ c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, r, Math.PI + a/100*Math.PI, Math.PI + b/100*Math.PI); c.stroke(); }
  const ang = Math.PI + clamp(v, 0, 100)/100*Math.PI; c.strokeStyle = COL['--ink']; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang)*(r - 4), cy + Math.sin(ang)*(r - 4)); c.stroke();
  c.fillStyle = COL['--ink']; c.beginPath(); c.arc(cx, cy, 4, 0, 7); c.fill();
}
function spark(canvas, vals, color){
  const { c, w, h } = prep(canvas, 26); const v = vals.filter(x => isFinite(x)); if (v.length < 2) return;
  const lo = Math.min(...v), hi = Math.max(...v), X = k => 1 + k/(v.length-1)*(w-6), Y = x => 2 + (1 - (x - lo)/((hi - lo) || 1))*(h - 4);
  c.strokeStyle = color; c.lineWidth = 1.3; c.beginPath(); v.forEach((x, k) => k ? c.lineTo(X(k), Y(x)) : c.moveTo(X(k), Y(x))); c.stroke();
  c.lineTo(X(v.length-1), h); c.lineTo(X(0), h); c.closePath(); c.fillStyle = alpha(color, 0.12); c.fill();
  c.fillStyle = color; c.beginPath(); c.arc(X(v.length-1), Y(v[v.length-1]), 2.2, 0, 7); c.fill();
}
function scatter(canvas, o){
  const { c, w, h } = prep(canvas, o.h || 240), pl = 44, pr = 10, pt = 10, pb = 28, W = w - pl - pr, H = h - pt - pb, P = o.pts;
  if (!P.length){ c.fillStyle = COL['--muted']; c.font = '12px sans-serif'; c.fillText('Zatím žádné evoluce', pl, pt + 20); return; }
  let x0 = Math.min(0, ...P.map(p => p.x)), x1 = Math.max(0, ...P.map(p => p.x)), y0 = Math.min(0, ...P.map(p => p.y)), y1 = Math.max(0, ...P.map(p => p.y));
  const px = (x1 - x0)*0.1 || 1, py = (y1 - y0)*0.1 || 1; x0 -= px; x1 += px; y0 -= py; y1 += py;
  const X = v => pl + (v - x0)/(x1 - x0)*W, Y = v => pt + (1 - (v - y0)/(y1 - y0))*H;
  c.font = '11px ' + (COL.mono || 'monospace'); c.strokeStyle = COL['--line']; c.fillStyle = COL['--muted'];
  for (const t of niceTicks(y0, y1, 4)){ c.beginPath(); c.moveTo(pl, Y(t)); c.lineTo(w - pr, Y(t)); c.stroke(); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(nf(t,1), pl - 5, Y(t)); }
  for (const t of niceTicks(x0, x1, 5)){ c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(nf(t,1), X(t), h - pb + 4); }
  c.strokeStyle = COL['--muted']; c.setLineDash([3,3]); c.beginPath(); c.moveTo(X(0), pt); c.lineTo(X(0), pt + H); c.moveTo(pl, Y(0)); c.lineTo(w - pr, Y(0)); c.stroke(); c.setLineDash([]);
  c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillText(o.xl || '', pl + 4, h - 2); c.save(); c.translate(10, pt + H/2); c.rotate(-Math.PI/2); c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(o.yl || '', 0, -8); c.restore();
  for (const p of P){ c.fillStyle = p.color; c.globalAlpha = 0.8; c.beginPath(); c.arc(X(p.x), Y(p.y), 4, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}
