// Latte art: pattern definitions (SVG path strings in a 300x300 cup), pouring canvas, scoring.

const C = 150; // cup centre
const R = 132; // liquid radius

function ellipse(cx, cy, rx, ry) {
  return `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}
// U-shaped crescent ("smile") centred at cx, cy (tips at cy, belly hangs down by h, thickness th)
function crescent(cx, cy, w, h, th) {
  return `M${cx - w} ${cy} Q${cx} ${cy + 2 * h} ${cx + w} ${cy} Q${cx} ${cy + 2 * (h - th)} ${cx - w} ${cy}Z`;
}

function buildPatterns() {
  const P = {};
  P.heart = {
    fill: ['M150 224 C 88 182, 70 122, 110 97 C 131 85, 147 99, 150 116 C 153 99, 169 85, 190 97 C 230 122, 212 182, 150 224 Z'],
    stroke: [],
  };
  P.tulip = {
    fill: [ellipse(150, 96, 34, 28), crescent(150, 124, 54, 32, 15), crescent(150, 164, 68, 36, 16)],
    stroke: [{ d: 'M150 70 L150 232', w: 6 }],
  };
  P.rosetta = { fill: [], stroke: [{ d: 'M150 76 L150 240', w: 5 }] };
  for (let i = 0; i < 7; i++) P.rosetta.fill.push(crescent(150, 84 + i * 20, 26 + i * 8, 15, 8));
  P.paw = {
    fill: [ellipse(150, 186, 50, 42), ellipse(96, 128, 20, 24), ellipse(128, 98, 20, 24), ellipse(172, 98, 20, 24), ellipse(204, 128, 20, 24)],
    stroke: [],
  };
  P.swan = { fill: [ellipse(181, 100, 15, 14), 'M168 98 L150 104 L168 108 Z'], stroke: [{ d: 'M148 230 C 218 206, 230 140, 186 108', w: 11 }] };
  for (let i = 0; i < 6; i++) P.swan.fill.push(crescent(128 - i * 6, 112 + i * 20, 24 + i * 6, 14, 7));
  return P;
}

export const PATTERNS = buildPatterns();

export function patternSVG(id, size = 44) {
  const p = PATTERNS[id];
  if (!p) return '';
  const fills = p.fill.map(d => `<path d="${d}" fill="#fff8ec"/>`).join('');
  const strokes = p.stroke.map(s => `<path d="${s.d}" stroke="#fff8ec" stroke-width="${s.w}" fill="none" stroke-linecap="round"/>`).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 300 300" class="art-svg"><circle cx="150" cy="150" r="146" fill="#efe6d8"/><circle cx="150" cy="150" r="${R}" fill="#9b5b2f"/>${fills}${strokes}</svg>`;
}

function paintPattern(ctx, id, ghost) {
  const p = PATTERNS[id];
  if (!p) return;
  ctx.save();
  ctx.fillStyle = ghost ? 'rgba(255,255,255,0.20)' : '#fff';
  ctx.strokeStyle = ghost ? 'rgba(255,255,255,0.35)' : '#fff';
  ctx.lineCap = 'round';
  for (const d of p.fill) {
    const path = new Path2D(d);
    ctx.fill(path);
    if (ghost) { ctx.save(); ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke(path); ctx.restore(); }
  }
  for (const s of p.stroke) { ctx.lineWidth = s.w; ctx.stroke(new Path2D(s.d)); }
  ctx.restore();
}

const MASK = 60;
const maskCache = {};
function maskFromCanvas(src) {
  const c = document.createElement('canvas');
  c.width = c.height = MASK;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0, MASK, MASK);
  const d = ctx.getImageData(0, 0, MASK, MASK).data;
  const m = new Uint8Array(MASK * MASK);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  return m;
}
function targetMask(id) {
  if (maskCache[id]) return maskCache[id];
  const c = document.createElement('canvas');
  c.width = c.height = 300;
  paintPattern(c.getContext('2d'), id, false);
  return (maskCache[id] = maskFromCanvas(c));
}

export function scoreArt(foamCanvas, id) {
  const t = targetMask(id), u = maskFromCanvas(foamCanvas);
  let inter = 0, uni = 0;
  for (let i = 0; i < t.length; i++) { if (t[i] && u[i]) inter++; if (t[i] || u[i]) uni++; }
  const iou = uni ? inter / uni : 0;
  return Math.max(0, Math.min(1, (iou - 0.12) / 0.5));
}

// ---------- Pour overlay ----------
// opts: { target: 'heart'|null, milkColor, foam, onDone(result) }
export function openPour(root, opts) {
  root.innerHTML = `
    <div class="pour-wrap">
      <div class="pour-head">
        <div><b>${opts.target ? 'Pour a ' + opts.targetName : 'Free pour'}</b><div class="small">${opts.target ? 'Fill the dotted shape. Hold still to grow a blob, drag to draw.' : 'No art requested — pour anything you like!'}</div></div>
        <div class="pour-milk"><div class="bar"><div id="pour-milk-fill"></div></div><span class="small">milk</span></div>
      </div>
      <canvas id="pour-canvas" width="600" height="600"></canvas>
      <div class="pour-actions">
        <button class="btn ghost" id="pour-reset">↺ Restart</button>
        <button class="btn" id="pour-done">Done ✓</button>
      </div>
    </div>`;
  const canvas = root.querySelector('#pour-canvas');
  const ctx = canvas.getContext('2d');
  const foam = document.createElement('canvas');
  foam.width = foam.height = 300;
  const fctx = foam.getContext('2d');
  let milk = 1, pouring = false, pos = null, last = null, dwell = 0, raf = 0, prevT = 0, finished = false;
  const foamy = opts.foam ?? 0.3;
  const milkFill = root.querySelector('#pour-milk-fill');

  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 300, y: (e.clientY - r.top) / r.height * 300 };
  }
  function blob(x, y, r) {
    const dx = x - C, dy = y - C;
    if (Math.hypot(dx, dy) > R) return;
    const g = fctx.createRadialGradient(x, y, r * 0.6, x, y, r);
    g.addColorStop(0, opts.milkColor || '#fffaf0');
    g.addColorStop(1, 'rgba(255,250,240,0)');
    fctx.fillStyle = g;
    fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.fill();
  }
  function line(a, b, w) {
    fctx.save();
    fctx.strokeStyle = opts.milkColor || '#fffaf0';
    fctx.lineCap = 'round';
    fctx.lineWidth = w;
    fctx.beginPath(); fctx.moveTo(a.x, a.y); fctx.lineTo(b.x, b.y); fctx.stroke();
    fctx.restore();
  }
  function draw() {
    ctx.save();
    ctx.scale(2, 2);
    ctx.clearRect(0, 0, 300, 300);
    // mug rim
    ctx.fillStyle = '#f3ece2'; ctx.beginPath(); ctx.arc(C, C, 148, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2d8ca'; ctx.beginPath(); ctx.arc(C, C, 140, 0, Math.PI * 2); ctx.fill();
    // crema
    const g = ctx.createRadialGradient(C, C - 20, 10, C, C, R);
    g.addColorStop(0, '#b8743d'); g.addColorStop(0.7, '#8e4f27'); g.addColorStop(1, '#6a3618');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fill();
    if (opts.target) paintPattern(ctx, opts.target, true);
    ctx.save(); ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(foam, 0, 0);
    ctx.restore();
    if (pouring && pos) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function frame(t) {
    const dt = Math.min(0.05, (t - (prevT || t)) / 1000);
    prevT = t;
    if (pouring && pos && milk > 0) {
      milk = Math.max(0, milk - dt / 6);
      const moved = last ? Math.hypot(pos.x - last.x, pos.y - last.y) : 0;
      if (moved < 1.5) {
        dwell += dt;
        blob(pos.x, pos.y, Math.min(10 + dwell * 42 * (0.7 + foamy), 58));
      } else {
        dwell = Math.max(0, dwell - moved / 60);
        const speed = moved / Math.max(dt, 0.001);
        line(last, pos, Math.max(3.5, 13 - speed / 70));
        if (dwell > 0.15) blob(pos.x, pos.y, 8 + dwell * 30);
      }
      last = { ...pos };
    }
    milkFill.style.width = (milk * 100) + '%';
    draw();
    if (!finished) raf = requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); pouring = true; pos = toLocal(e); last = { ...pos }; dwell = 0; });
  canvas.addEventListener('pointermove', e => { if (pouring) pos = toLocal(e); });
  const end = () => { pouring = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  root.querySelector('#pour-reset').onclick = () => { fctx.clearRect(0, 0, 300, 300); milk = 1; };
  root.querySelector('#pour-done').onclick = () => {
    finished = true;
    cancelAnimationFrame(raf);
    draw();
    const score = opts.target ? scoreArt(foam, opts.target) : null;
    const thumb = document.createElement('canvas');
    thumb.width = thumb.height = 160;
    thumb.getContext('2d').drawImage(canvas, 0, 0, 160, 160);
    opts.onDone({ score, img: thumb.toDataURL('image/png') });
  };
  raf = requestAnimationFrame(frame);
}

// Quick auto-pour image for staff / no-art drinks
export function plainCupImage(milkColor = '#fffaf0', foam = 0.25, target = null) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const ctx = c.getContext('2d');
  ctx.scale(160 / 300, 160 / 300);
  ctx.fillStyle = '#f3ece2'; ctx.beginPath(); ctx.arc(C, C, 148, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(C, C, 10, C, C, R);
  g.addColorStop(0, milkColor); g.addColorStop(0.75, '#d9b48d'); g.addColorStop(1, '#8e4f27');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fill();
  if (target) paintPattern(ctx, target, false);
  return c.toDataURL('image/png');
}
