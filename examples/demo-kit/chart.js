// A small live line chart (SVG, no library): points are [unix ms, value]. Hover or touch shows the value at a point.
import { h, put } from './ui.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };

/** mount(box, { label, format }) -> { set(points, note), push(point) }. The box keeps its size; nothing shifts. */
export function lineChart(box, { label = 'Price', format = (v) => String(v) } = {}) {
  box.classList.add('chartbox'); box.setAttribute('role', 'img'); box.setAttribute('aria-label', label);
  let pts = []; let note = null;
  const W = 1000, H = 400, PAD = 12;
  const draw = () => {
    put(box, );
    if (pts.length < 2) { box.append(h('div', { class: 'cn muted' }, note ?? 'The line starts with the next quote.')); return; }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    // a nearly flat line sits in the middle of the box with a small band, not on the floor
    const minBand = Math.abs(hi) * 0.002 || 1;
    if (hi - lo < minBand) { const mid = (hi + lo) / 2; lo = mid - minBand / 2; hi = mid + minBand / 2; }
    const sp = hi - lo;
    const X = (t) => ((t - x0) / (x1 - x0 || 1)) * W, Y = (v) => H - PAD - ((v - lo) / sp) * (H - 2 * PAD);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ');
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none' });
    for (const f of [0.25, 0.5, 0.75]) svg.append(el('line', { class: 'cg', x1: 0, x2: W, y1: H * f, y2: H * f }));
    svg.append(el('path', { class: 'ca', d: `${d} L${W} ${H} L0 ${H}Z` }), el('path', { class: 'cl', d }));
    const cross = el('line', { class: 'cx', y1: 0, y2: H, x1: -10, x2: -10 }); svg.append(cross);
    const tip = h('div', { class: 'ct', hidden: true });
    const yl = [hi, lo].map((v, i) => h('span', { class: 'cy', style: `top:${i ? 100 - (PAD / H) * 100 : (PAD / H) * 100}%` }, format(v)));
    box.append(svg, ...yl, tip);
    const move = (clientX) => {
      const r = box.getBoundingClientRect(); const t = x0 + ((clientX - r.left) / r.width) * (x1 - x0);
      let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - t) < Math.abs(best[0] - t)) best = p;
      const px = X(best[0]); cross.setAttribute('x1', px); cross.setAttribute('x2', px);
      tip.hidden = false; tip.textContent = `${format(best[1])} · ${new Date(best[0]).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
      const left = Math.min(Math.max((px / W) * r.width - tip.offsetWidth / 2, 0), r.width - tip.offsetWidth); tip.style.transform = `translate(${left}px, 4px)`;
    };
    box.onpointermove = (e) => move(e.clientX); box.onpointerleave = () => { tip.hidden = true; cross.setAttribute('x1', -10); cross.setAttribute('x2', -10); };
  };
  draw();
  return {
    set(points, n = null) { pts = (points ?? []).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).sort((a, b) => a[0] - b[0]); note = n; draw(); },
    push(point) { if (Number.isFinite(point[1])) { pts.push(point); if (pts.length > 600) pts.shift(); draw(); } },
    count: () => pts.length,
  };
}
