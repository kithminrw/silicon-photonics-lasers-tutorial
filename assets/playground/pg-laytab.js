// Photonics Playground: the Layout tab. The Circuits tab's netlist drawn as a chip (pg-layout.js): cells on the SiEPIC
// EBeam layers, rings of the circuit's length, routes with Euler bends and meanders, then the design-rule check and the
// layout-versus-schematic comparison of Chapter 36. Drag a cell to move it (the routes follow), R turns it, the arrow keys
// nudge it by 50 nm; GDS writes the file a foundry would take.
import { buildLayout, compactScale, LAYERS, gdsPolys, eulerUnit, checkGds, armVariation } from './pg-layout.js';
import { writeGds, parseGds, flatten } from './pg-gds.js';
import { addPinch } from './pg-touch.js';
import { currentNet, setLayoutPos, setLayoutAll, circuitName } from './pg-circtab.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, LAY = null, lastKey = '', lastBare = '', scale = null, VW = null, sel = null, drag = null, pan = null, hover = null, mark = null, rafQ = false;
const hidden = new Set(['pinrec']);
// a GDS file of your own (Open GDS): shown and checked as drawn until Draw from the circuit
let GDSF = null;   // { name, cell, flat, cells }
// the cut X–X′ (two points on the chip, µm): until one is drawn, a vertical line through the middle of the layout
let cut = null, cutAuto = true, cutMode = false, cutDrag = false, xsHover = null, xsSel = null;   // xsSel: the silicon chosen in the cross-section [s0, s1]

function num(id, d) { const v = parseFloat($(id).value); return isFinite(v) ? v : d; }
function readOpts() {
  return { w: num('pg-ly-w', 0.5), routeW: num('pg-ly-rw', 0.5), R: Math.max(1, num('pg-ly-r', 10)), p: Math.min(1, Math.max(0, num('pg-ly-p', 0.5))), gap: Math.max(0.05, num('pg-ly-gap', 0.2)),
    rules: { width: num('pg-ly-rwid', 150) / 1000, space: num('pg-ly-rsp', 200) / 1000, bend: num('pg-ly-rb', 5) } };
}
const positions = net => { const pos = {}; net.comps.forEach(c => { if (c.lay) pos[c.id] = c.lay; }); return pos; };

// ---------------------------------------------------------------- building
function build(how) {
  if (GDSF) { buildGds(); return; }
  const net = currentNet(), o = readOpts();
  if (how === 'fresh') net.comps.forEach(c => { if (c.lay) setLayoutPos(c.id, null); });
  // the circuit without the places on the chip: when it changes, the placement is worked out again (once a cell has
  // been moved by hand, every cell's place is kept in the netlist, so the scale no longer matters)
  const bare = JSON.stringify({ c: net.comps.map(c => { const r = Object.assign({}, c); delete r.lay; return r; }), w: net.wires, o }), fresh = how === 'fresh' || bare !== lastBare;
  if (fresh || scale == null) scale = Object.keys(positions(net)).length ? (scale || 1) : compactScale(net, o);
  lastBare = bare;
  const t0 = performance.now(), frozen = how === 'frozen' && LAY ? LAY.routes : null;
  try { LAY = buildLayout(net, Object.assign({ scale, frozen }, o), positions(net)); LAY.ms = performance.now() - t0; }
  catch (e) { LAY = null; $('pg-ly-status').textContent = 'The layout could not be drawn: ' + e.message; draw(); return; }
  lastKey = JSON.stringify({ c: net.comps, w: net.wires, o });
  if (fresh || !VW) fitView();
  if (cutAuto || !cut) defaultCut();
  draw(); report();
}
function buildGds() {
  const t0 = performance.now();
  LAY = checkGds(GDSF.flat, readOpts().rules); LAY.ms = performance.now() - t0;
  if (!VW) fitView();
  if (cutAuto || !cut) defaultCut();
  draw(); report(); selPanel();
}
async function openGds(file) {
  try {
    const lib = parseGds(await file.arrayBuffer()), top = lib.tops.slice().sort((a, b) => (lib.cells.get(b).refs.length + lib.cells.get(b).polys.length) - (lib.cells.get(a).refs.length + lib.cells.get(a).polys.length))[0];
    GDSF = { name: file.name, cell: top, flat: flatten(lib, top), tops: lib.tops };
    sel = null; VW = null; cutAuto = true; buildGds(); fitView(); draw();
  } catch (e) { $('pg-ly-status').textContent = 'Could not read ' + file.name + ': ' + e.message; }
}
function stale() { if (GDSF) return false; const net = currentNet(); return JSON.stringify({ c: net.comps, w: net.wires, o: readOpts() }) !== lastKey; }
export function redrawLay() { if (!$('pg-p-lay') || $('pg-p-lay').hidden) return; if (!LAY || stale()) build(); else draw(); }

// ---------------------------------------------------------------- drawing
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, w: r.width, h: r.height };
}
function fitView(b) {
  const cv = $('pg-ly-cv'), r = cv.getBoundingClientRect(), bb = b || (LAY ? LAY.bbox : [0, 0, 100, 100]), pad = 24;
  const s = Math.min((r.width - 2 * pad) / Math.max(1e-3, bb[2] - bb[0]), (r.height - 2 * pad) / Math.max(1e-3, bb[3] - bb[1]));
  VW = { s, ox: r.width / 2 - s * (bb[0] + bb[2]) / 2, oy: r.height / 2 + s * (bb[1] + bb[3]) / 2 };
}
const ORDER = ['floor', 'si', 'pdop', 'ndop', 'ge', 'iii', 'heater', 'metal', 'devrec', 'pinrec'];
function draw() {
  const cv = $('pg-ly-cv'); if (!cv || $('pg-p-lay').hidden) return;
  const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
  const dim = 'rgba(170, 200, 235, 0.75)', ink = 'rgba(225, 234, 246, 0.95)';
  g.font = '11px "IBM Plex Mono", monospace';
  if (!LAY || !VW) { g.fillStyle = dim; g.textAlign = 'center'; g.fillText('Open a circuit in the Circuits tab: it is drawn here.', w / 2, h / 2); return; }
  const X = x => VW.ox + VW.s * x, Y = y => VW.oy - VW.s * y;
  const poly = (pts, hole) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); if (hole) { hole.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); } };
  ORDER.forEach(layer => {
    if (hidden.has(layer)) return;
    const col = LAYERS[layer].col;
    LAY.shapes.forEach(s => {
      if (s.layer !== layer) return;
      poly(s.pts, s.hole);
      if (layer === 'floor') { g.setLineDash([6, 4]); g.strokeStyle = 'rgba(140, 150, 163, 0.7)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]); return; }
      if (layer === 'devrec') { g.setLineDash([3, 3]); g.strokeStyle = col; g.globalAlpha = 0.5; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; g.setLineDash([]); return; }
      g.fillStyle = col; g.globalAlpha = layer === 'si' ? 0.85 : layer === 'pinrec' ? 0.9 : 0.42; g.fill('evenodd'); g.globalAlpha = 1;
      if (layer === 'si' && VW.s > 6) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.6; g.stroke(); }
    });
  });
  // selection, labels, pins
  LAY.items.forEach(it => {
    const b = it.bbox; if (!b) return;
    if (sel === it.id) { g.strokeStyle = '#f0b84a'; g.lineWidth = 1.5; g.setLineDash([5, 3]); g.strokeRect(X(b[0]) - 3, Y(b[3]) - 3, (b[2] - b[0]) * VW.s + 6, (b[3] - b[1]) * VW.s + 6); g.setLineDash([]); }
    if ((b[2] - b[0]) * VW.s > 50) { g.fillStyle = dim; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(it.kind === 'ring' ? it.label : it.label, (X(b[0]) + X(b[2])) / 2, Y(b[3]) - 4); }
  });
  g.textBaseline = 'middle';
  LAY.pins.forEach(p => { const x = X(p.label[0]), y = Y(p.label[1]); g.fillStyle = '#ff8f8f'; g.beginPath(); g.arc(x, y, 3.5, 0, 2 * Math.PI); g.fill(); g.fillStyle = ink; g.textAlign = 'left'; g.fillText(p.name + (p.fibre ? ' (fibre)' : ''), x + 6, y); });
  // DRC and LVS markers
  const marks = LAY.drc.concat(LAY.lvs.openPins, LAY.lvs.widthBad, LAY.lvs.overlaps);
  marks.forEach(m => { const x = X(m.x), y = Y(m.y); g.strokeStyle = '#ff5f5f'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, m === mark ? 12 : 8, 0, 2 * Math.PI); g.stroke(); g.lineWidth = 1; });
  // the cut X–X′, and where the cross-section's pointer is along it
  if (cut) {
    const a = [X(cut.a[0]), Y(cut.a[1])], b = [X(cut.b[0]), Y(cut.b[1])], amb = '#f0b84a';
    g.strokeStyle = amb; g.lineWidth = 1.5; g.setLineDash([7, 4]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
    const ux = b[0] - a[0], uy = b[1] - a[1], ul = Math.hypot(ux, uy) || 1, ox = -uy / ul * 10, oy = ux / ul * 10;
    g.fillStyle = amb; g.font = 'bold 12px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('X', a[0] - ux / ul * 10 + ox * 0.4, a[1] - uy / ul * 10 + oy * 0.4); g.fillText('X′', b[0] + ux / ul * 12 + ox * 0.4, b[1] + uy / ul * 12 + oy * 0.4);
    g.font = '11px "IBM Plex Mono", monospace';
    if (xsHover != null) { const t = xsHover / cutLen(); g.beginPath(); g.arc(a[0] + ux * t, a[1] + uy * t, 4.5, 0, 2 * Math.PI); g.fill(); }
  }
  // a scale bar
  const target = 100 / VW.s, mag = Math.pow(10, Math.floor(Math.log10(target))), bar = [1, 2, 5, 10].map(k => k * mag).find(v => v >= target * 0.6) || mag;
  g.fillStyle = ink; g.fillRect(14, h - 18, bar * VW.s, 2); g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText((bar >= 1 ? +bar.toPrecision(3) + ' µm' : (bar * 1000).toFixed(0) + ' nm'), 14, h - 22);
  // hover read-out
  const tip = $('pg-ly-tip');
  if (hover) {
    const x = (hover[0] - VW.ox) / VW.s, y = (VW.oy - hover[1]) / VW.s, it = itemAt(x, y), rt = it ? null : routeAt(x, y);
    tip.textContent = '(' + x.toFixed(3) + ', ' + y.toFixed(3) + ') µm' + (it ? ' · ' + it.label : rt ? ' · ' + rt.id + ': ' + rt.len.toFixed(2) + ' µm, ' + rt.kind : '');
    tip.hidden = false; tip.style.left = Math.max(0, Math.min(w - 300, hover[0] + 12)) + 'px'; tip.style.top = Math.max(0, hover[1] - 28) + 'px';
  } else tip.hidden = true;
  cv.setAttribute('aria-label', 'Layout of the circuit: ' + LAY.items.length + ' cells, ' + LAY.routes.length + ' routes; ' + LAY.drc.length + ' design-rule markers. The tables below list the checks.');
  drawXs();
}

// ---------------------------------------------------------------- the cross-section along X–X′
// The stack it draws: the book's 220 nm silicon on 2 µm of buried oxide (Chapter 37) with oxide over it, the heater
// metal 1.68 µm above the silicon as in Chapter 18's heaters, the routing metal on the oxide (over the heater where they
// overlap), implants in the silicon, germanium on it and bonded III–V above it at typical heights. Illustrative only:
// a foundry's stack has its own numbers.
const STACK = { box: 2, si: 0.22, clad: 1.9, heater: 0.2, metal: 0.5, ge: [0.22, 0.72], iii: [0.32, 1.82] };
const cutLen = () => cut ? Math.hypot(cut.b[0] - cut.a[0], cut.b[1] - cut.a[1]) : 0;
function defaultCut() {
  if (!LAY) { cut = null; return; }
  const b = LAY.bbox, x = Math.round((b[0] + b[2]) / 2 * 20) / 20, m = 0.1 * (b[3] - b[1]) + 2;
  cut = { a: [x, b[1] - m], b: [x, b[3] + m] }; cutAuto = true;
}
// where segment A→B crosses a polygon's edges, as fractions along it; and whether a point is inside (even–odd)
function crossings(pts, A, B, out) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((p[0] - A[0]) * ey - (p[1] - A[1]) * ex) / den, u = ((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / den;
    if (t > 0 && t < 1 && u >= 0 && u < 1) out.push(t);
  }
  return out;
}
function inside(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function merge(iv) { iv.sort((p, q) => p[0] - q[0]); const out = []; iv.forEach(v => { const l = out[out.length - 1]; if (l && v[0] <= l[1] + 1e-6) l[1] = Math.max(l[1], v[1]); else out.push(v.slice()); }); return out; }
// the stretches of the cut (µm from X) that lie on a layer
function spans(layer) {
  const A = cut.a, B = cut.b, Lc = cutLen(), iv = [];
  LAY.shapes.forEach(s => {
    if (s.layer !== layer) return;
    const ts = crossings(s.pts, A, B, s.hole ? crossings(s.hole, A, B, []) : []).sort((p, q) => p - q);
    let start = inside(s.pts, A[0], A[1]) !== (s.hole ? inside(s.hole, A[0], A[1]) : false) ? 0 : null;
    ts.forEach(t => { if (start == null) start = t; else { iv.push([start * Lc, t * Lc]); start = null; } });
    if (start != null) iv.push([start * Lc, Lc]);
  });
  return merge(iv);
}
function clip(iv, by) { const out = []; iv.forEach(([a, b]) => by.forEach(([c, d]) => { const lo = Math.max(a, c), hi = Math.min(b, d); if (hi > lo) out.push([lo, hi]); })); return out; }
function minus(iv, by) { let cur = iv.map(v => v.slice()); by.forEach(([c, d]) => { const nx = []; cur.forEach(([a, b]) => { if (d <= a || c >= b) nx.push([a, b]); else { if (c > a) nx.push([a, c]); if (d < b) nx.push([d, b]); } }); cur = nx; }); return cur; }
let XS = null;   // what the last cross-section drew, for its read-out
function drawXs() {
  const cv = $('pg-ly-xs'); if (!cv || $('pg-p-lay').hidden) return;
  const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
  const dim = 'rgba(170, 200, 235, 0.75)', ink = 'rgba(225, 234, 246, 0.95)', note = $('pg-ly-xsnote');
  g.font = '11px "IBM Plex Mono", monospace';
  if (!LAY || !cut || cutLen() < 0.05) { g.fillStyle = dim; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Draw X–X′ across the layout', w / 2, h / 2); note.textContent = ''; XS = null; return; }
  const Lc = cutLen(), m = { l: 36, r: 12, t: 18, b: 30 }, z0 = -STACK.box - 0.45, z1 = STACK.clad + STACK.heater + STACK.metal + 0.35;
  const X = s => m.l + s / Lc * (w - m.l - m.r), Z = z => m.t + (z1 - z) / (z1 - z0) * (h - m.t - m.b);
  const band = (s0, s1, za, zb, col, al) => { g.globalAlpha = al; g.fillStyle = col; g.fillRect(X(s0), Z(zb), Math.max(1, X(s1) - X(s0)), Z(za) - Z(zb)); g.globalAlpha = 1; };
  const S = {}; ['si', 'pdop', 'ndop', 'ge', 'iii', 'heater', 'metal'].forEach(k => { S[k] = hidden.has(k) ? [] : spans(k); });
  const si = spans('si');   // implants and germanium sit in and on the silicon whether or not it is shown
  // substrate, buried oxide, oxide over the silicon
  band(0, Lc, z0, -STACK.box, '#6b7380', 0.6);
  band(0, Lc, -STACK.box, STACK.clad, '#9fc3ea', 0.14);
  g.fillStyle = 'rgba(170, 200, 235, 0.55)'; g.font = '10px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('oxide', m.l + 4, Z(STACK.clad * 0.62)); g.fillText('buried oxide', m.l + 4, Z(-STACK.box * 0.55)); g.fillText('silicon handle', m.l + 4, Z(-STACK.box - 0.22));
  S.si.forEach(([a, b]) => band(a, b, 0, STACK.si, LAYERS.si.col, 0.95));
  ['pdop', 'ndop'].forEach(k => clip(S[k], si).forEach(([a, b]) => band(a, b, 0, STACK.si, LAYERS[k].col, 0.7)));
  clip(S.ge, si).forEach(([a, b]) => band(a, b, STACK.ge[0], STACK.ge[1], LAYERS.ge.col, 0.9));
  S.iii.forEach(([a, b]) => band(a, b, STACK.iii[0], STACK.iii[1], LAYERS.iii.col, 0.75));
  S.heater.forEach(([a, b]) => band(a, b, STACK.clad, STACK.clad + STACK.heater, LAYERS.heater.col, 0.95));
  const onHeat = clip(S.metal, spans('heater'));
  minus(S.metal, onHeat).forEach(([a, b]) => band(a, b, STACK.clad, STACK.clad + STACK.metal, LAYERS.metal.col, 0.9));
  onHeat.forEach(([a, b]) => band(a, b, STACK.clad + STACK.heater, STACK.clad + STACK.heater + STACK.metal, LAYERS.metal.col, 0.9));
  // the silicon's widths, where there is room to write them
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.font = '10px "IBM Plex Mono", monospace';
  let lastX = -1e9; S.si.forEach(([a, b]) => { const xm = (X(a) + X(b)) / 2, t = (b - a).toFixed(b - a < 10 ? 2 : 1); if (xm - lastX > 34) { g.fillText(t, xm, Z(STACK.si) - 3); lastX = xm; } });
  // axes: height on the left, distance along the cut below
  g.font = '10px "IBM Plex Mono", monospace'; g.fillStyle = dim; g.strokeStyle = 'rgba(170, 200, 235, 0.35)'; g.textBaseline = 'middle'; g.textAlign = 'right';
  [-2, 0, 2].forEach(z => { g.beginPath(); g.moveTo(m.l - 4, Z(z)); g.lineTo(m.l, Z(z)); g.stroke(); g.fillText(String(z), m.l - 6, Z(z)); });
  g.save(); g.translate(10, (m.t + h - m.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('height (µm)', 0, 0); g.restore();
  const tg = Lc / 4, mag = Math.pow(10, Math.floor(Math.log10(tg))), step = [1, 2, 5, 10].map(k => k * mag).find(v => v >= tg * 0.8) || mag;
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let s = 0; s <= Lc + 1e-9; s += step) { g.beginPath(); g.moveTo(X(s), h - m.b); g.lineTo(X(s), h - m.b + 4); g.stroke(); g.fillText(+s.toPrecision(4) + '', X(s), h - m.b + 5); }
  g.fillText('along X–X′ (µm)', (m.l + w - m.r) / 2, h - 13);
  g.fillStyle = '#f0b84a'; g.font = 'bold 12px "IBM Plex Mono", monospace'; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText('X', m.l, 2); g.textAlign = 'right'; g.fillText('X′', w - m.r, 2);
  if (xsHover != null) { g.strokeStyle = '#f0b84a'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(xsHover), m.t); g.lineTo(X(xsHover), h - m.b); g.stroke(); g.setLineDash([]); }
  // the chosen piece of silicon (still there after the drawing changed?)
  if (xsSel && !si.some(([a, b]) => Math.abs(a - xsSel[0]) < 1e-3 && Math.abs(b - xsSel[1]) < 1e-3)) xsSel = null;
  if (xsSel) { g.strokeStyle = '#f0b84a'; g.lineWidth = 2; g.strokeRect(X(xsSel[0]) - 3, Z(STACK.si) - 4, X(xsSel[1]) - X(xsSel[0]) + 6, Z(0) - Z(STACK.si) + 8); g.lineWidth = 1; }
  solveButton();
  XS = { S, si, Lc, X, m, w };
  const f = v => v.toFixed(2);
  note.textContent = 'From (' + f(cut.a[0]) + ', ' + f(cut.a[1]) + ') to (' + f(cut.b[0]) + ', ' + f(cut.b[1]) + ') µm, ' + Lc.toFixed(2) + ' µm long, across ' + si.length + ' silicon feature' + (si.length === 1 ? '' : 's') + '. The stack is illustrative: 220 nm silicon on 2 µm of buried oxide (Chapter 37), the heater 1.68 µm above it (Chapter 18), the routing metal on the oxide; heights are stretched against lengths.';
  cv.setAttribute('aria-label', 'Cross-section along X–X′, ' + Lc.toFixed(1) + ' µm: ' + si.length + ' silicon feature' + (si.length === 1 ? '' : 's') + (S.heater.length ? ', heater metal' : '') + (S.metal.length ? ', routing metal' : '') + '.');
}
function xsPointer(ev) {
  const tip = $('pg-ly-xtip');
  if (ev.type === 'pointerleave' || !XS) { xsHover = null; tip.hidden = true; draw(); return; }
  const r = $('pg-ly-xs').getBoundingClientRect(), px = ev.clientX - r.left, s = (px - XS.m.l) / (XS.w - XS.m.l - XS.m.r) * XS.Lc;
  if (s < 0 || s > XS.Lc) { xsHover = null; tip.hidden = true; draw(); return; }
  xsHover = s;
  const at = iv => iv.find(([a, b]) => s >= a && s <= b), sv = at(XS.si), parts = ['s = ' + s.toFixed(2) + ' µm'];
  if (ev.type === 'pointerdown') {   // a click chooses the nearest piece of silicon within 8 pixels (thin guides are a few pixels wide)
    let best = null, bd = 8;
    XS.si.forEach(v => { const a = XS.X(v[0]), b = XS.X(v[1]), d = px >= a && px <= b ? 0 : Math.min(Math.abs(px - a), Math.abs(px - b)); if (d <= bd) { bd = d; best = v; } });
    xsSel = best ? best.slice() : null;
  }
  if (sv) parts.push('silicon ' + (sv[1] - sv[0]).toFixed(3) + ' µm across');
  else { const L = XS.si.filter(v => v[1] < s).pop(), R = XS.si.find(v => v[0] > s); if (L && R) parts.push('gap ' + (R[0] - L[1]).toFixed(3) + ' µm'); }
  [['pdop', 'P implant'], ['ndop', 'N implant'], ['ge', 'Ge'], ['iii', 'III–V'], ['heater', 'heater'], ['metal', 'routing metal']].forEach(([k, n]) => { if (at(XS.S[k])) parts.push(n); });
  tip.textContent = parts.join(' · '); tip.hidden = false;
  tip.style.left = Math.max(0, Math.min(XS.w - 230, px + 10)) + 'px'; tip.style.top = '4px';
  draw();
}
function solveButton() {
  const b = $('pg-ly-xsolve'); if (!b) return;
  b.disabled = !xsSel;
  b.textContent = xsSel ? 'Solve this ' + (xsSel[1] - xsSel[0]).toFixed(3) + ' µm silicon in the Mode solver' : 'Solve the chosen silicon in the Mode solver';
  b.title = xsSel ? 'Its width along X–X′ (draw the cut straight across the guide for its true width) on 220 nm SOI in oxide, as this layout’s stack' : 'Choose a piece of silicon in the cross-section first';
}
function setCutMode(on) { cutMode = on; $('pg-ly-cut').setAttribute('aria-pressed', on ? 'true' : 'false'); $('pg-ly-wrap').classList.toggle('pg-cutting', on); }
function itemAt(x, y) { for (let k = LAY.items.length - 1; k >= 0; k--) { const b = LAY.items[k].bbox; if (b && x >= b[0] - 0.5 && x <= b[2] + 0.5 && y >= b[1] - 0.5 && y <= b[3] + 0.5) return LAY.items[k]; } return null; }
function routeAt(x, y) { let best = null, bd = 4 / VW.s; LAY.routes.forEach(r => r.line.forEach(q => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = r; } })); return best; }

// ---------------------------------------------------------------- the reports
function report() {
  const L = LAY; if (!L) return;
  if (L.gds) { reportGds(L); return; }
  const wgLen = L.routes.reduce((s, r) => s + r.len, 0), rings = L.items.filter(it => it.kind === 'ring').length;
  $('pg-ly-status').textContent = L.items.length + ' cells' + (rings ? ' (' + rings + ' ring' + (rings > 1 ? 's' : '') + ')' : '') + ', ' + L.routes.length + ' routes with ' + wgLen.toFixed(1) + ' µm of waveguide, ' + (L.chip[2] - L.chip[0]).toFixed(0) + ' × ' + (L.chip[3] - L.chip[1]).toFixed(0) + ' µm' + (L.items.some(it => it.c && it.c.type === 'rsoa') ? ' (the chip; the gain chip beside it)' : '') + '; placed at ' + scale.toFixed(3) + ' µm per schematic unit; drawn and checked in ' + L.ms.toFixed(0) + ' ms.' + (L.notes.length ? ' ' + L.notes.join(' ') : '');
  // DRC
  const dt = $('pg-ly-drc').tBodies[0]; dt.textContent = '';
  const row = (tb, cells, m) => { const tr = document.createElement('tr'); cells.forEach((t, i) => { const c = document.createElement(i ? 'td' : 'th'); if (!i) c.scope = 'row'; c.textContent = t; tr.appendChild(c); }); if (m) { tr.tabIndex = 0; tr.className = 'pg-ly-go'; tr.title = 'Show it'; const go = () => { mark = m; const r = 12; fitView([m.x - r, m.y - r, m.x + r, m.y + r]); draw(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); }); } tb.appendChild(tr); };
  const R = L.o.rules;
  if (!L.drc.length) row(dt, ['All clear', 'Si width ≥ ' + (R.width * 1000).toFixed(0) + ' nm, space ≥ ' + (R.space * 1000).toFixed(0) + ' nm, bend radius ≥ ' + R.bend + ' µm']);
  L.drc.forEach(d => row(dt, [d.rule, d.msg], d));
  const eu = eulerUnit(L.o.p);
  $('pg-ly-drcnote').textContent = 'Chapter 36’s example deck (SI.W.1, SI.S.1) and a bend rule (WG.R.1). Routes bend with ' + L.o.R + ' µm Euler bends (p = ' + L.o.p + '): ' + (eu.length * L.o.R).toFixed(3) + ' µm long, tightest radius ' + (eu.rmin * L.o.R).toFixed(3) + ' µm. Choose a row to see the place.';
  // LVS
  const lt = $('pg-ly-lvs').tBodies[0]; lt.textContent = ''; const V = L.lvs, ok = b => b ? 'matches' : 'differs';
  row(lt, ['Connections', (V.wanted - V.missing.length) + ' of ' + V.wanted + ' joins of the circuit found in the drawing; ' + V.nets + ' nets, ' + V.comps + ' components']);
  V.missing.forEach(m => row(lt, ['Missing', m]));
  V.openPins.forEach(m => row(lt, ['Open port', m.msg], m));
  V.widthBad.forEach(m => row(lt, ['Pin widths', m.msg], m));
  V.overlaps.forEach(m => row(lt, ['Overlap', m.msg], m));
  const Rb = L.o.R;
  V.lengths.forEach(x => row(lt, ['Waveguide ' + x.id, 'circuit ' + x.circuit.toFixed(2) + ' µm, drawn ' + x.drawn.toFixed(2) + ' µm' + (Math.abs(x.drawn - x.circuit) < 0.02 ? ' (' + ok(true) + ')' : x.balanced ? ' (lengthened to keep the arm difference)' : ' (' + ok(false) + ': ' + (x.drawn - x.circuit > 0 ? 'no route between these ports with ' + Rb + ' µm bends is that short; move the parts closer, Compact, or use smaller bends' : 'the difference is less than a meander can add with ' + Rb + ' µm bends') + ')') + (x.meander ? '; meander ' + x.meander.toFixed(1) + ' µm high' : '')]));
  V.rings.forEach(x => row(lt, ['Ring at ' + x.id, 'circuit loop ' + x.target.toFixed(2) + ' µm, drawn ' + x.drawn.toFixed(2) + ' µm (' + ok(Math.abs(x.drawn - x.target) < 0.05) + '); radius ' + x.r.toFixed(2) + ' µm with ' + x.Lc.toFixed(2) + ' µm coupling straights']));
  V.arms.forEach(a => { const dc = a.circuit[0] - a.circuit[1], dd = a.drawn[0] - a.drawn[1]; row(lt, ['Arms ' + a.from + '→' + a.to, 'ΔL drawn ' + dd.toFixed(3) + ' µm, circuit ' + dc.toFixed(3) + ' µm (' + ok(Math.abs(dd - dc) < 0.02) + '); arms ' + a.drawn.map(v => v.toFixed(2)).join(' and ') + ' µm']); });
  variation();
}
// Chapter 38 on the drawn arms: the phase error each pair of arms gets from the width errors along its paths
function variation() {
  const tb = $('pg-ly-var').tBodies[0]; tb.textContent = '';
  const row = (h, t) => { const tr = document.createElement('tr'), a = document.createElement('th'), b = document.createElement('td'); a.scope = 'row'; a.textContent = h; b.textContent = t; tr.append(a, b); tb.appendChild(tr); };
  if (!LAY || LAY.gds) { row('—', 'Draw a circuit with two arms (a Mach–Zehnder) from the Circuits tab.'); return; }
  if (!LAY.lvs.arms.length) { row('No arms', 'This circuit has no pair of arms between the same two parts: open a Mach–Zehnder (or a switch, a modulator, a lattice filter) in the Circuits tab.'); return; }
  const v = id => { const x = parseFloat($(id).value); return isFinite(x) && x >= 0 ? x : 0; };
  const p = { sd: v('pg-ly-vsd'), sl: v('pg-ly-vsl'), l: Math.max(1, v('pg-ly-vl')), ss: v('pg-ly-vss'), ls: Math.max(0.001, v('pg-ly-vls') / 1000) };
  LAY.lvs.arms.forEach(a => {
    const r = armVariation(a, p), f = x => x.toFixed(3);
    row('Arms ' + a.from + '→' + a.to, 'σ(Δφ) = ' + f(r.sigma) + ' rad: the die ' + f(r.die) + ', within the die ' + f(r.field) + ', roughness ' + f(r.rough) + ' rad (each alone). The arms are ' + r.L.map(x => x.toFixed(1)).join(' and ') + ' µm long and ' + r.dMean.toFixed(1) + ' µm apart on average' + (r.shift != null ? '; the fringes move by σ ' + r.shift.toFixed(2) + ' nm (3σ ±' + (3 * r.shift).toFixed(2) + ' nm).' : '; balanced arms, so the bias point moves by that phase.'));
  });
}

function reportGds(L) {
  const n = L.shapes.length, nsi = L.shapes.filter(s => s.layer === 'si').length;
  $('pg-ly-status').textContent = GDSF.name + ', cell ' + GDSF.cell + (GDSF.tops.length > 1 ? ' (the largest of ' + GDSF.tops.length + ' top cells)' : '') + ': ' + n + ' polygons on the layers here, ' + nsi + ' of them silicon in ' + L.regions + ' connected region' + (L.regions === 1 ? '' : 's') + (L.other.length ? '; on other layers, not shown: ' + L.other.join(', ') : '') + (GDSF.flat.truncated ? '; only the first 60 000 polygons were read' : '') + '. Checked in ' + L.ms.toFixed(0) + ' ms. Draw from the circuit returns to the circuit’s own layout.';
  const row = (tb, cells, m) => { const tr = document.createElement('tr'); cells.forEach((t, i) => { const c = document.createElement(i ? 'td' : 'th'); if (!i) c.scope = 'row'; c.textContent = t; tr.appendChild(c); }); if (m) { tr.tabIndex = 0; tr.className = 'pg-ly-go'; tr.title = 'Show it'; const go = () => { mark = m; const r = 6; fitView([m.x - r, m.y - r, m.x + r, m.y + r]); draw(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); }); } tb.appendChild(tr); };
  const dt = $('pg-ly-drc').tBodies[0]; dt.textContent = ''; const R = L.o.rules;
  if (!L.drc.length) row(dt, ['All clear', 'Si width ≥ ' + (R.width * 1000).toFixed(0) + ' nm on every silicon polygon, space ≥ ' + (R.space * 1000).toFixed(0) + ' nm between silicon regions']);
  L.drc.slice(0, 200).forEach(d => row(dt, [d.rule, d.msg], d));
  if (L.drc.length > 200) row(dt, ['…', (L.drc.length - 200) + ' more']);
  $('pg-ly-drcnote').textContent = 'Your file’s silicon (1/0), checked as drawn: the narrowest width of every polygon, and the gap between regions that do not touch (polygons that touch or overlap merge into one, as a DRC engine merges a layer). A bend radius cannot be read back from polygons, so WG.R.1 does not run on a file. Choose a row to see the place.';
  const lt = $('pg-ly-lvs').tBodies[0]; lt.textContent = '';
  variation();
  row(lt, ['Not run', 'Layout versus schematic compares a drawing with its circuit: a file on its own has none. Draw a circuit from the Circuits tab to compare the two.']);
}

// ---------------------------------------------------------------- editing: move, turn, nudge
// before the first move by hand, keep every cell where it is now
function pinAll() { const net = currentNet(), pos = positions(net); if (LAY.items.every(it => pos[it.id])) return; const m = {}; LAY.items.forEach(it => { m[it.id] = Object.assign({}, it.pl); }); setLayoutAll(m); }
function moveTo(id, x, y, how, now) {
  const it = LAY.items.find(q => q.id === id); if (!it) return; pinAll();
  const net = currentNet(), c = net.comps.find(q => q.id === id); if (!c) return;
  const pl = Object.assign({}, it.pl, { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 });
  setLayoutPos(id, pl); if (now) { build(how); selPanel(); } else queue(how);
}
function turn(id, d, mirror) {
  const it = LAY.items.find(q => q.id === id); if (!it) return; pinAll();
  const pl = Object.assign({}, it.pl); if (mirror) pl.flip = !pl.flip; else pl.rot = (((pl.rot || 0) + d) % 360 + 360) % 360;
  setLayoutPos(id, pl); build($('pg-ly-follow').checked ? null : 'frozen');
}
let pendingHow = null;   // a drag rebuilds once a frame, with the latest way of rebuilding
function queue(how) { pendingHow = how; if (rafQ) return; rafQ = true; requestAnimationFrame(() => { rafQ = false; build(pendingHow); selPanel(); }); }
function selPanel() {
  const box = $('pg-ly-sel'); box.textContent = '';
  if (GDSF) { box.textContent = 'An opened file is shown and checked as drawn: scroll or pinch to zoom, drag to pan, draw X–X′ for a cross-section.'; return; }
  const it = LAY && sel && LAY.items.find(q => q.id === sel); if (!it) { box.textContent = 'Choose a cell to drag it, turn it (R), mirror it (M) or nudge it by 50 nm with the arrow keys; scroll or pinch to zoom, drag the empty space to pan.'; return; }
  const lab = (t, el) => { const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(t + ' ')); l.appendChild(el); box.appendChild(l); };
  const sp = document.createElement('span'); sp.className = 'pg-ed-note'; sp.textContent = it.label; box.appendChild(sp);
  ['x', 'y'].forEach(k => { const inp = document.createElement('input'); inp.type = 'number'; inp.step = '0.05'; inp.value = (+it.pl[k]).toFixed(3); inp.addEventListener('change', () => { const v = +inp.value; if (isFinite(v)) moveTo(it.id, k === 'x' ? v : it.pl.x, k === 'y' ? v : it.pl.y, $('pg-ly-follow').checked ? null : 'frozen', true); }); lab(k + ' (µm)', inp); });
  const btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pg-btn pg-small-btn'; b.textContent = t; b.addEventListener('click', f); box.appendChild(b); };
  btn('turn ↺ 90°', () => turn(it.id, 90)); btn('turn ↻', () => turn(it.id, -90)); btn('mirror', () => turn(it.id, 0, true));
  btn('back to the schematic’s place', () => { setLayoutPos(it.id, null); build(); selPanel(); });
}
let pinch = null;   // two fingers on the picture zoom it (pg-touch.js); meanwhile a drag or a pan waits
function pointer(ev) {
  const cv = $('pg-ly-cv'), r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
  if (!LAY || !VW) return;
  if (pinch && pinch.active()) { drag = null; pan = null; return; }
  const wx = (px - VW.ox) / VW.s, wy = (VW.oy - py) / VW.s, grid = v => Math.round(v * 20) / 20;
  // drawing the cut: press, drag, let go (Shift keeps it horizontal or vertical)
  if (cutMode && ev.type === 'pointerdown') { cv.focus({ preventScroll: true }); cutDrag = true; cutAuto = false; cut = { a: [grid(wx), grid(wy)], b: [grid(wx), grid(wy)] }; cv.setPointerCapture(ev.pointerId); draw(); return; }
  if (cutDrag) {
    if (ev.type === 'pointermove') { let x = grid(wx), y = grid(wy); if (ev.shiftKey) { if (Math.abs(x - cut.a[0]) > Math.abs(y - cut.a[1])) y = cut.a[1]; else x = cut.a[0]; } cut.b = [x, y]; hover = [px, py]; draw(); }
    else if (ev.type !== 'pointerleave') { cutDrag = false; if (cutLen() < 0.05) defaultCut(); setCutMode(false); draw(); }
    return;
  }
  if (ev.type === 'pointerdown') {
    cv.focus({ preventScroll: true }); mark = null;
    const it = itemAt(wx, wy);
    if (it) { sel = it.id; drag = { id: it.id, x: wx, y: wy, ox: it.pl.x, oy: it.pl.y }; } else { sel = null; pan = { x: px, y: py, ox: VW.ox, oy: VW.oy }; }
    cv.setPointerCapture(ev.pointerId); selPanel(); draw();
  } else if (ev.type === 'pointermove') {
    hover = [px, py];
    if (drag) { const snap = v => Math.round(v * 20) / 20; moveTo(drag.id, snap(drag.ox + wx - drag.x), snap(drag.oy + wy - drag.y), $('pg-ly-follow').checked ? null : 'frozen'); }
    else if (pan) { VW.ox = pan.ox + px - pan.x; VW.oy = pan.oy + py - pan.y; draw(); }
    else draw();
  } else { drag = null; pan = null; }
}
function key(ev) {
  if ((ev.key === 'x' || ev.key === 'X') && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); setCutMode(!cutMode); return; }
  if (ev.key === 'Escape' && cutMode) { setCutMode(false); return; }
  const it = LAY && sel && LAY.items.find(q => q.id === sel); if (!it) return;
  const step = ev.shiftKey ? 1 : 0.05, how = $('pg-ly-follow').checked ? null : 'frozen';
  const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[ev.key];
  if (mv) { ev.preventDefault(); moveTo(it.id, it.pl.x + mv[0], it.pl.y + mv[1], how, true); }
  else if (ev.key === 'r' || ev.key === 'R') { ev.preventDefault(); turn(it.id, ev.shiftKey ? -90 : 90); }
  else if (ev.key === 'm' || ev.key === 'M') { ev.preventDefault(); turn(it.id, 0, true); }
  else if (ev.key === 'Escape') { sel = null; selPanel(); draw(); }
}
// the layers, each with what it is for; pressing one shows or hides it in the drawing and the cross-section
const ABOUT = { si: 'silicon that stays; the rest is etched to the oxide', heater: 'heater metal', metal: 'routing metal and pads', pdop: 'p-type implant', ndop: 'n-type implant',
  ge: 'germanium, for photodiodes', iii: 'bonded III–V, for gain', devrec: 'each cell’s outline, for the checks', pinrec: 'each pin, for the checks', floor: 'the chip’s outline' };
function legend() {
  const ul = $('pg-ly-legend'); ul.textContent = '';
  ['si', 'heater', 'metal', 'pdop', 'ndop', 'ge', 'iii', 'devrec', 'pinrec', 'floor'].forEach(k => {
    const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'pg-ly-layer'; b.setAttribute('aria-pressed', hidden.has(k) ? 'false' : 'true');
    const tick = document.createElement('span'); tick.className = 'pg-ly-tick'; tick.setAttribute('aria-hidden', 'true');
    const sw = document.createElement('span'); sw.className = 'pg-sw'; sw.style.background = LAYERS[k].col;
    const tx = document.createElement('span'); tx.textContent = LAYERS[k].name; const sm = document.createElement('small'); sm.textContent = ABOUT[k]; tx.appendChild(sm);
    b.append(tick, sw, tx);
    b.addEventListener('click', () => { if (hidden.has(k)) hidden.delete(k); else hidden.add(k); b.setAttribute('aria-pressed', hidden.has(k) ? 'false' : 'true'); draw(); });
    li.appendChild(b); ul.appendChild(li);
  });
}
function gds() {
  if (!LAY) return;
  const name = (circuitName() || 'circuit').replace(/[^A-Za-z0-9_]+/g, '_').toUpperCase().slice(0, 30) || 'TOP';
  const bytes = writeGds(gdsPolys(LAY), { lib: 'PLAYGROUND', cell: name });
  ctx.saveFile(name.toLowerCase() + '.gds', bytes, 'application/octet-stream');
  $('pg-ly-status').textContent += ' Wrote ' + name.toLowerCase() + '.gds (' + (bytes.length / 1024).toFixed(1) + ' kB, 1 nm database unit; open it in KLayout).';
}

export function initLay(context) {
  ctx = context;
  legend(); selPanel();
  $('pg-ly-build').addEventListener('click', () => { sel = null; if (GDSF) { GDSF = null; VW = null; cutAuto = true; } build('fresh'); selPanel(); });
  $('pg-ly-open').addEventListener('click', () => $('pg-ly-file').click());
  $('pg-ly-file').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (f) openGds(f); ev.target.value = ''; });
  $('pg-ly-compact').addEventListener('click', () => { if (GDSF) return; const net = currentNet(); net.comps.forEach(c => { if (c.lay) setLayoutPos(c.id, null); }); scale = compactScale(net, readOpts()); build(); fitView(); draw(); });
  $('pg-ly-gds').addEventListener('click', gds);
  $('pg-ly-png').addEventListener('click', () => { if (LAY) ctx.savePng($('pg-ly-cv'), 'layout-' + (circuitName() || 'circuit')); });
  $('pg-ly-fit').addEventListener('click', () => { mark = null; fitView(); draw(); });
  ['pg-ly-w', 'pg-ly-rw', 'pg-ly-r', 'pg-ly-p', 'pg-ly-gap', 'pg-ly-rwid', 'pg-ly-rsp', 'pg-ly-rb'].forEach(id => $(id).addEventListener('change', () => build()));
  ['pg-ly-vsd', 'pg-ly-vsl', 'pg-ly-vl', 'pg-ly-vss', 'pg-ly-vls'].forEach(id => $(id).addEventListener('change', variation));
  const cv = $('pg-ly-cv');
  // scale by f, the point under (ax, ay) moving to (bx, by) (client pixels): the wheel, or a pinch (its listeners go
  // first, so that a second finger stops a drag before the drag sees it)
  const zoomAt = (f, ax, ay, bx = ax, by = ay) => {
    if (!VW) return;
    const r = cv.getBoundingClientRect(), px = ax - r.left, py = ay - r.top;
    VW.ox = bx - r.left - (px - VW.ox) * f; VW.oy = by - r.top - (py - VW.oy) * f; VW.s *= f; draw();
  };
  pinch = addPinch(cv, zoomAt);
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, pointer));
  cv.addEventListener('pointerleave', () => { hover = null; draw(); });
  cv.addEventListener('keydown', key);
  cv.addEventListener('dblclick', () => { mark = null; fitView(); draw(); });
  cv.addEventListener('wheel', ev => { if (!VW) return; ev.preventDefault(); zoomAt(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)), ev.clientX, ev.clientY); }, { passive: false });
  new ResizeObserver(() => { if (!$('pg-p-lay').hidden) draw(); }).observe($('pg-ly-wrap'));
  // the side column: all layers back on, the cut tool, the cross-section's read-out and picture
  $('pg-ly-all').addEventListener('click', () => { hidden.clear(); legend(); draw(); });
  $('pg-ly-cut').addEventListener('click', () => { setCutMode(!cutMode); $('pg-ly-cv').focus({ preventScroll: true }); });
  $('pg-ly-xpng').addEventListener('click', () => { if (LAY && cut) ctx.savePng($('pg-ly-xs'), 'cross-section-' + (circuitName() || 'circuit')); });
  $('pg-ly-xsolve').addEventListener('click', () => { if (xsSel && ctx.solveWaveguide) ctx.solveWaveguide({ platform: 'soi', w: xsSel[1] - xsSel[0], t: STACK.si, slab: 0 }); });
  const xs = $('pg-ly-xs');
  ['pointermove', 'pointerdown', 'pointerleave'].forEach(t => xs.addEventListener(t, xsPointer));
  new ResizeObserver(() => { if (!$('pg-p-lay').hidden) drawXs(); }).observe($('pg-ly-xswrap'));
}
