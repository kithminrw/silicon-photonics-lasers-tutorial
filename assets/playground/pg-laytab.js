// Photonics Playground: the Layout tab. The Circuits tab's netlist drawn as a chip (pg-layout.js): cells on the SiEPIC
// EBeam layers, rings of the circuit's length, routes with Euler bends and meanders, then the design-rule check and the
// layout-versus-schematic comparison of Chapter 37. Drag a cell to move it (the routes follow), R turns it, the arrow keys
// nudge it; GDS writes the file a foundry would take. A layout editor on top: boxes, polygons, paths (waveguides, with
// Euler bends if asked), labels and a ruler, on any layer, with selection, corners to drag, copy and paste, arrays and
// undo (pg-layedit.js). Shapes drawn on the circuit's layout are kept in its netlist; a GDS file opened here, or the
// circuit's layout turned into plain polygons (Edit every polygon), is a drawing of its own that every tool edits.
import { buildLayout, compactScale, LAYERS, gdsPolys, eulerUnit, checkGds, armVariation } from './pg-layout.js';
import { writeGds, parseGds, flatten } from './pg-gds.js';
import { addPinch } from './pg-touch.js';
import { currentNet, setLayoutPos, setLayoutAll, setLayoutShapes, layoutUndo, layoutHistory, circuitName } from './pg-circtab.js';
import { layerInfo, layerOfGds, describe, round, withPts, moved, idMaker, handles, setHandle, insertAfter, removeAt, polyOf, bboxOf, bboxAll,
  rectOf, hitShape, edgeAt, areaOf, pathLength, bendFits, sanitize, fromFlat, toGds, record } from './pg-layedit.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, LAY = null, lastKey = '', lastBare = '', scale = null, VW = null, sel = null, hover = null, mark = null, rafQ = false;
const hidden = new Set(['pinrec']);
// a drawing of its own: a GDS file opened here (Open GDS), or the circuit's layout as plain polygons (Edit every
// polygon); shown, checked and edited as drawn until Draw from the circuit
let DOC = null;   // { name, file, cell, tops, shapes, hist, fut, edited, truncated }
// the cut X–X′ (two points on the chip, µm): until one is drawn, a vertical line through the middle of the layout
let cut = null, cutAuto = true, cutMode = false, cutDrag = false, xsHover = null, xsSel = null;   // xsSel: the silicon chosen in the cross-section [s0, s1]
// the drawing tools. tool: select, box, poly, path, text, ruler; fsel: the chosen shapes (ids); act: what a press of the
// pointer is doing; draft: a polygon or path being clicked out; PREV: shapes being dragged, drawn where they will go
let tool = 'select', fsel = new Set(), act = null, draft = null, ruler = null, snapAt = null, spaceDown = false, clip = [];
const PREV = new Map();

function num(id, d) { const v = parseFloat($(id).value); return isFinite(v) ? v : d; }
function readOpts() {
  return { w: num('pg-ly-w', 0.5), routeW: num('pg-ly-rw', 0.5), R: Math.max(1, num('pg-ly-r', 10)), p: Math.min(1, Math.max(0, num('pg-ly-p', 0.5))), gap: Math.max(0.05, num('pg-ly-gap', 0.2)),
    rules: { width: num('pg-ly-rwid', 150) / 1000, space: num('pg-ly-rsp', 200) / 1000, bend: num('pg-ly-rb', 5) } };
}
const pOf = () => readOpts().p;
const positions = net => { const pos = {}; net.comps.forEach(c => { if (c.lay) pos[c.id] = c.lay; }); return pos; };
const r3 = v => Math.round(v * 1000) / 1000;
const gridStep = () => Math.max(0.001, num('pg-ly-grid', 0.05));
const snapGrid = q => { const g = gridStep(); return [r3(Math.round(q[0] / g) * g), r3(Math.round(q[1] / g) * g)]; };
const pathW = () => Math.max(0.01, num('pg-ly-pw', 0.5)), pathBend = () => Math.max(0, num('pg-ly-pb', 0));
const curLayer = () => $('pg-ly-layer').value || 'si';
const status = t => { $('pg-ly-status').textContent = t; };

// ---------------------------------------------------------------- the shapes drawn by hand
// on the circuit's layout they live in the netlist (read once each time it changes); in a drawing, in the drawing
let rawShapes = null, netShapes = [], idxFor = null, idxMap = null;
function free() {
  if (DOC) return DOC.shapes;
  const raw = currentNet().shapes || null;
  if (raw !== rawShapes) { rawShapes = raw; netShapes = raw ? sanitize(raw) : []; }
  return netShapes;
}
const shape = id => { const F = free(); if (idxFor !== F) { idxFor = F; idxMap = new Map(F.map(f => [f.id, f])); } return idxMap.get(id); };
const chosen = () => [...fsel].map(shape).filter(Boolean);
// every change of the shapes goes through here: one step of the history, then the drawing and its checks again
function setFree(list, pick) {
  if (DOC) { DOC.hist.push(DOC.shapes); if (DOC.hist.length > 100) DOC.hist.shift(); DOC.fut = []; DOC.shapes = list; DOC.edited = true; }
  else { setLayoutShapes(list); rawShapes = currentNet().shapes || null; netShapes = list; }
  PREV.clear();
  if (pick) fsel = new Set(pick);
  build('frozen', true); selPanel(); undoButtons();
}
// put changed shapes (same ids) in place of the old
function replace(changed) { const m = new Map(changed.map(f => [f.id, f])); setFree(free().map(f => m.get(f.id) || f)); }
function addShapes(list) { const next = idMaker(free()), add = list.map(f => Object.assign(withPts(f, f.pts), { id: next() })); setFree(free().concat(add), add.map(f => f.id)); return add; }
function removeChosen() { if (!fsel.size) return; const n = fsel.size; setFree(free().filter(f => !fsel.has(f.id)), []); status(n + ' shape' + (n > 1 ? 's' : '') + ' deleted (Ctrl+Z brings ' + (n > 1 ? 'them' : 'it') + ' back).'); }

// ---------------------------------------------------------------- building
function build(how, edit) {
  if (DOC) { buildDoc(edit); return; }
  const net = currentNet(), o = readOpts(), F = free();
  if (how === 'fresh') net.comps.forEach(c => { if (c.lay) setLayoutPos(c.id, null); });
  // the circuit without the places on the chip: when it changes, the placement is worked out again (once a cell has
  // been moved by hand, every cell's place is kept in the netlist, so the scale no longer matters)
  const bare = JSON.stringify({ c: net.comps.map(c => { const r = Object.assign({}, c); delete r.lay; return r; }), w: net.wires, o }), fresh = how === 'fresh' || bare !== lastBare;
  if (fresh || scale == null) scale = Object.keys(positions(net)).length ? (scale || 1) : compactScale(net, o);
  lastBare = bare;
  const t0 = performance.now(), frozen = how === 'frozen' && LAY && !LAY.gds ? LAY.routes : null;
  try { LAY = buildLayout(net, Object.assign({ scale, frozen, extra: F.map(f => record(f, o.p)) }, o), positions(net)); LAY.ms = performance.now() - t0; }
  catch (e) { LAY = null; status('The layout could not be drawn: ' + e.message); draw(); return; }
  LAY.drc.push(...pathMarkers(F, o));
  lastKey = keyNow(net, o);
  if (fresh || !VW) fitView();
  if (cutAuto || !cut) defaultCut();
  prune(); draw(); report(); undoButtons();
}
const keyNow = (net, o) => JSON.stringify({ c: net.comps, w: net.wires, s: net.shapes || null, o });
// a drawing: its silicon checked as drawn (on a large drawing, a moment after an edit rather than at once)
let docMs = 0, docTimer = 0;
function buildDoc(edit) {
  const o = readOpts(), F = DOC.shapes, t0 = performance.now(), lazy = !!(edit && docMs > 250 && LAY && LAY.gds);
  let L;
  clearTimeout(docTimer);
  if (lazy) { L = Object.assign({}, LAY); docTimer = setTimeout(() => { if (DOC) buildDoc(false); }, 600); }
  else {
    const si = F.filter(f => f.layer === 'si' && f.kind !== 'text');
    L = checkGds({ layers: new Map([['1/0', si.map(f => ({ pts: polyOf(f, o.p), owner: describe(f) }))]]) }, o.rules);
    L.drc.push(...pathMarkers(F, o));
    docMs = performance.now() - t0;
  }
  L.shapes = F.filter(f => f.kind !== 'text').map(f => ({ layer: f.layer, pts: polyOf(f, o.p), owner: describe(f), free: f.id }));
  L.texts = F.filter(f => f.kind === 'text').map(f => ({ layer: f.layer, at: f.pts[0], text: f.text, free: f.id }));
  const b = bboxAll(F, o.p); L.bbox = isFinite(b[0]) ? [b[0] - 5, b[1] - 5, b[2] + 5, b[3] + 5] : [0, 0, 100, 100];
  L.ms = performance.now() - t0; L.lazy = lazy; LAY = L;
  if (!VW) fitView();
  if (cutAuto || !cut) defaultCut();
  prune(); draw(); report(); selPanel(); undoButtons();
}
// a path's bends against the bend rule (Euler bends of footprint R are tightest at rmin R), and paths whose bends do not fit
function pathMarkers(F, o) {
  const out = [], u = eulerUnit(o.p);
  F.forEach(f => {
    if (f.kind !== 'path' || f.layer !== 'si' || !(f.bend > 0)) return;
    const q = f.pts[Math.floor(f.pts.length / 2)];
    if (!bendFits(f)) out.push({ rule: 'WG.R.1', x: q[0], y: q[1], msg: describe(f) + ': its ' + f.bend + ' µm bends need 90° corners, ' + f.bend + ' µm of straight at each end and ' + 2 * f.bend + ' µm between two corners, so it is drawn with sharp corners' });
    else if (u.rmin * f.bend < o.rules.bend - 1e-9) out.push({ rule: 'WG.R.1', x: q[0], y: q[1], msg: describe(f) + ': tightest radius ' + (u.rmin * f.bend).toFixed(2) + ' µm, under ' + o.rules.bend + ' µm' });
  });
  return out;
}
function prune() { if (fsel.size) fsel = new Set([...fsel].filter(id => shape(id))); }
async function openGds(file) {
  try {
    const lib = parseGds(await file.arrayBuffer()), top = lib.tops.slice().sort((a, b) => (lib.cells.get(b).refs.length + lib.cells.get(b).polys.length) - (lib.cells.get(a).refs.length + lib.cells.get(a).polys.length))[0];
    const flat = flatten(lib, top);
    DOC = { name: file.name, file: file.name, cell: top, tops: lib.tops, shapes: fromFlat(flat), hist: [], fut: [], edited: false, truncated: flat.truncated };
    sel = null; fsel = new Set(); draft = null; VW = null; cutAuto = true; layerLists(); buildDoc(); fitView(); draw();
  } catch (e) { status('Could not read ' + file.name + ': ' + e.message); }
}
// the circuit's layout as plain polygons, every one of them editable (its pins become labels on the text layer)
function toDoc() {
  if (DOC || !LAY) return;
  const next = idMaker([]), shapes = [];
  gdsPolys({ shapes: LAY.shapes.filter(s => !s.free) }).forEach(q => {
    const layer = layerOfGds(q.layer + '/' + q.datatype), r = rectOf(q.points);
    shapes.push(r ? { id: next(), kind: 'box', layer, pts: r } : { id: next(), kind: 'poly', layer, pts: q.points.map(round) });
  });
  LAY.pins.forEach(pn => shapes.push({ id: next(), kind: 'text', layer: 'text', pts: [round([pn.P.x, pn.P.y])], text: pn.name }));
  free().forEach(f => shapes.push(Object.assign({}, f, { id: next() })));
  const name = (circuitName() || 'circuit').replace(/[^A-Za-z0-9_]+/g, '_').toUpperCase().slice(0, 30) || 'TOP';
  DOC = { name: circuitName() || 'circuit', file: null, cell: name, tops: [name], shapes, hist: [], fut: [], edited: false };
  sel = null; fsel = new Set(); draft = null; layerLists(); buildDoc();
  status($('pg-ly-status').textContent + ' Every polygon can now be changed; the circuit’s own layout is kept, and Draw from the circuit brings it back.');
}
// leaving a drawing with changes takes a second press, unless it was saved
let leaveAt = 0;
function leaveDoc(what) {
  if (!DOC || !DOC.edited) return true;
  if (Date.now() - leaveAt > 8000) { leaveAt = Date.now(); status('The drawing has changes that are not saved: press ' + what + ' again to leave it, or GDS to save it first.'); return false; }
  leaveAt = 0; return true;
}
function stale() { if (DOC) return false; return keyNow(currentNet(), readOpts()) !== lastKey; }
export function redrawLay() { if (!$('pg-p-lay') || $('pg-p-lay').hidden) return; if (!LAY || stale()) build(); else draw(); selPanel(); undoButtons(); }

// ---------------------------------------------------------------- undo and redo
function undoLay(back) {
  act = null; draft = null; PREV.clear();
  if (DOC) {
    const from = back ? DOC.hist : DOC.fut, to = back ? DOC.fut : DOC.hist; if (!from.length) return;
    to.push(DOC.shapes); DOC.shapes = from.pop(); DOC.edited = true; buildDoc();
  } else { layoutUndo(back); build(); }
  prune(); selPanel(); undoButtons();
}
function undoButtons() {
  const u = $('pg-ly-undo'), r = $('pg-ly-redo'); if (!u) return;
  const h = DOC ? { u: DOC.hist.length > 0, r: DOC.fut.length > 0 } : layoutHistory();
  u.disabled = !h.u; r.disabled = !h.r;
  $('pg-ly-flat').disabled = !!DOC; $('pg-ly-compact').disabled = !!DOC;
}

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
const world = (px, py) => [(px - VW.ox) / VW.s, (VW.oy - py) / VW.s];
const ORDER = ['floor', 'si', 'pdop', 'ndop', 'ge', 'iii', 'heater', 'metal', 'devrec', 'pinrec'];
const AMB = '#f0b84a';
function draw() {
  const cv = $('pg-ly-cv'); if (!cv || $('pg-p-lay').hidden) return;
  const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
  const dim = 'rgba(170, 200, 235, 0.75)', ink = 'rgba(225, 234, 246, 0.95)';
  g.font = '11px "IBM Plex Mono", monospace';
  if (!LAY || !VW) { g.fillStyle = dim; g.textAlign = 'center'; g.fillText('Open a circuit in the Circuits tab: it is drawn here.', w / 2, h / 2); return; }
  const X = x => VW.ox + VW.s * x, Y = y => VW.oy - VW.s * y, p = pOf();
  const poly = (pts, hole) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); if (hole) { hole.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); } };
  // the layers in order: the playground's, then any other layer of a drawing; a large drawing skips what is out of view
  const groups = new Map(); LAY.shapes.forEach(s => { let a = groups.get(s.layer); if (!a) groups.set(s.layer, a = []); a.push(s); });
  const order = ORDER.concat([...groups.keys()].filter(k => !ORDER.includes(k)).sort());
  const big = LAY.shapes.length > 3000, [vx0, vy1] = world(0, 0), [vx1, vy0] = world(w, h);
  const out = s => { if (!s._b) { const b = [Infinity, Infinity, -Infinity, -Infinity]; s.pts.forEach(q => { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); s._b = b; } return s._b[2] < vx0 || s._b[0] > vx1 || s._b[3] < vy0 || s._b[1] > vy1; };
  order.forEach(layer => {
    const list = groups.get(layer); if (!list || hidden.has(layer)) return;
    const col = layerInfo(layer).col;
    list.forEach(s => {
      const pv = s.free && PREV.get(s.free), pts = pv ? polyOf(pv, p) : s.pts;
      if (!pts.length || (big && !pv && out(s))) return;
      poly(pts, s.hole);
      if (layer === 'floor') { g.setLineDash([6, 4]); g.strokeStyle = 'rgba(140, 150, 163, 0.7)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]); return; }
      if (layer === 'devrec') { g.setLineDash([3, 3]); g.strokeStyle = col; g.globalAlpha = 0.5; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; g.setLineDash([]); return; }
      g.fillStyle = col; g.globalAlpha = layer === 'si' ? 0.85 : layer === 'pinrec' ? 0.9 : 0.42; g.fill('evenodd'); g.globalAlpha = 1;
      if (layer === 'si' && VW.s > 6) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.6; g.stroke(); }
    });
  });
  // labels: a small cross at the place, the text beside it
  (LAY.texts || []).forEach(t => {
    if (hidden.has(t.layer)) return;
    const pv = t.free && PREV.get(t.free), at = pv ? pv.pts[0] : t.at, x = X(at[0]), y = Y(at[1]);
    g.strokeStyle = g.fillStyle = layerInfo(t.layer).col; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText((pv ? pv.text : t.text) || '(empty label)', x + 4, y - 3);
  });
  // selection, labels, pins
  LAY.items.forEach(it => {
    const b = it.bbox; if (!b) return;
    if (sel === it.id) { g.strokeStyle = AMB; g.lineWidth = 1.5; g.setLineDash([5, 3]); g.strokeRect(X(b[0]) - 3, Y(b[3]) - 3, (b[2] - b[0]) * VW.s + 6, (b[3] - b[1]) * VW.s + 6); g.setLineDash([]); }
    if ((b[2] - b[0]) * VW.s > 50) { g.fillStyle = dim; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(it.label, (X(b[0]) + X(b[2])) / 2, Y(b[3]) - 4); }
  });
  g.textBaseline = 'middle';
  LAY.pins.forEach(pn => { const x = X(pn.label[0]), y = Y(pn.label[1]); g.fillStyle = '#ff8f8f'; g.beginPath(); g.arc(x, y, 3.5, 0, 2 * Math.PI); g.fill(); g.fillStyle = ink; g.textAlign = 'left'; g.fillText(pn.name + (pn.fibre ? ' (fibre)' : ''), x + 6, y); });
  // DRC and LVS markers
  const marks = LAY.drc.concat(LAY.lvs.openPins, LAY.lvs.widthBad, LAY.lvs.overlaps);
  marks.forEach(m => { const x = X(m.x), y = Y(m.y); g.strokeStyle = '#ff5f5f'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, m === mark ? 12 : 8, 0, 2 * Math.PI); g.stroke(); g.lineWidth = 1; });
  // the cut X–X′, and where the cross-section's pointer is along it
  if (cut) {
    const a = [X(cut.a[0]), Y(cut.a[1])], b = [X(cut.b[0]), Y(cut.b[1])];
    g.strokeStyle = AMB; g.lineWidth = 1.5; g.setLineDash([7, 4]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
    const ux = b[0] - a[0], uy = b[1] - a[1], ul = Math.hypot(ux, uy) || 1, ox = -uy / ul * 10, oy = ux / ul * 10;
    g.fillStyle = AMB; g.font = 'bold 12px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('X', a[0] - ux / ul * 10 + ox * 0.4, a[1] - uy / ul * 10 + oy * 0.4); g.fillText('X′', b[0] + ux / ul * 12 + ox * 0.4, b[1] + uy / ul * 12 + oy * 0.4);
    g.font = '11px "IBM Plex Mono", monospace';
    if (xsHover != null) { const t = xsHover / cutLen(); g.beginPath(); g.arc(a[0] + ux * t, a[1] + uy * t, 4.5, 0, 2 * Math.PI); g.fill(); }
  }
  // the chosen shapes, the corners of a single one, a box of choosing, a shape being drawn, the ruler, a snap
  chosen().forEach(f0 => {
    const f = PREV.get(f0.id) || f0; g.strokeStyle = AMB; g.lineWidth = 1.5; g.setLineDash([5, 3]);
    if (f.kind === 'text') { const x = X(f.pts[0][0]), y = Y(f.pts[0][1]); g.strokeRect(x - 6, y - 6, 12, 12); } else { poly(polyOf(f, p)); g.stroke(); }
    g.setLineDash([]); g.lineWidth = 1;
  });
  if (fsel.size === 1 && tool === 'select') {
    const f0 = chosen()[0], f = f0 && (PREV.get(f0.id) || f0);
    if (f && f.kind !== 'text') {
      if (f.kind === 'path') { g.strokeStyle = 'rgba(240, 184, 74, 0.6)'; g.beginPath(); f.pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke(); }
      g.fillStyle = AMB; g.strokeStyle = '#1b2230'; handles(f).forEach(q => { g.fillRect(X(q[0]) - 3.5, Y(q[1]) - 3.5, 7, 7); g.strokeRect(X(q[0]) - 3.5, Y(q[1]) - 3.5, 7, 7); });
    }
  }
  if (act && act.type === 'band') { const [a, b] = [act.a, act.b]; g.strokeStyle = AMB; g.setLineDash([4, 3]); g.strokeRect(X(Math.min(a[0], b[0])), Y(Math.max(a[1], b[1])), Math.abs(b[0] - a[0]) * VW.s, Math.abs(b[1] - a[1]) * VW.s); g.setLineDash([]); }
  const ghost = f => { const pts = polyOf(f, p); if (pts.length < 2) return; poly(pts); g.fillStyle = layerInfo(f.layer).col; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1; g.strokeStyle = AMB; g.stroke(); };
  if (act && act.type === 'box') ghost(withPts({ kind: 'box', layer: curLayer() }, [act.a, act.b]));
  if (draft && draft.cur) {
    const pts = draft.pts.concat([draft.cur]);
    if (draft.kind === 'path') ghost({ kind: 'path', layer: curLayer(), pts, w: pathW(), bend: pathBend() });
    g.strokeStyle = AMB; g.lineWidth = 1.2; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke();
    if (draft.kind === 'poly' && pts.length > 2) { g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(pts[pts.length - 1][0]), Y(pts[pts.length - 1][1])); g.lineTo(X(pts[0][0]), Y(pts[0][1])); g.stroke(); g.setLineDash([]); }
    g.lineWidth = 1; g.fillStyle = AMB; draft.pts.forEach(q => g.fillRect(X(q[0]) - 2.5, Y(q[1]) - 2.5, 5, 5));
  }
  if (ruler) {
    const a = [X(ruler.a[0]), Y(ruler.a[1])], b = [X(ruler.b[0]), Y(ruler.b[1])], dx = ruler.b[0] - ruler.a[0], dy = ruler.b[1] - ruler.a[1];
    g.strokeStyle = '#ffe28a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.lineWidth = 1;
    const ul = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / ul * 5, ny = (b[0] - a[0]) / ul * 5;
    [a, b].forEach(q => { g.beginPath(); g.moveTo(q[0] - nx, q[1] - ny); g.lineTo(q[0] + nx, q[1] + ny); g.stroke(); });
    g.fillStyle = '#ffe28a'; g.textAlign = 'left'; g.textBaseline = 'bottom';
    g.fillText(Math.hypot(dx, dy).toFixed(3) + ' µm (Δx ' + dx.toFixed(3) + ', Δy ' + dy.toFixed(3) + ')', (a[0] + b[0]) / 2 + 8, (a[1] + b[1]) / 2 - 6);
  }
  if (snapAt) { g.strokeStyle = AMB; g.lineWidth = 1.5; g.strokeRect(X(snapAt[0]) - 5, Y(snapAt[1]) - 5, 10, 10); g.lineWidth = 1; }
  // a scale bar
  const target = 100 / VW.s, mag = Math.pow(10, Math.floor(Math.log10(target))), bar = [1, 2, 5, 10].map(k => k * mag).find(v => v >= target * 0.6) || mag;
  g.fillStyle = ink; g.fillRect(14, h - 18, bar * VW.s, 2); g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText((bar >= 1 ? +bar.toPrecision(3) + ' µm' : (bar * 1000).toFixed(0) + ' nm'), 14, h - 22);
  // hover read-out
  const tip = $('pg-ly-tip');
  if (hover) {
    const [x, y] = world(hover[0], hover[1]), parts = ['(' + x.toFixed(3) + ', ' + y.toFixed(3) + ') µm'];
    if (draft && draft.cur) { const a = draft.pts[draft.pts.length - 1]; parts.push('segment ' + Math.hypot(draft.cur[0] - a[0], draft.cur[1] - a[1]).toFixed(3) + ' µm'); }
    else if (act && act.type === 'box') parts.push(Math.abs(act.b[0] - act.a[0]).toFixed(3) + ' × ' + Math.abs(act.b[1] - act.a[1]).toFixed(3) + ' µm');
    else if (tool === 'select' && !act) {
      const f = freeAt(x, y), it = !f && !DOC ? itemAt(x, y) : null, rt = !f && !it && !DOC ? routeAt(x, y) : null;
      if (f) parts.push(describe(f) + ' on ' + layerInfo(f.layer).name + (f.kind === 'text' ? ': ' + f.text : ''));
      else if (it) parts.push(it.label); else if (rt) parts.push(rt.id + ': ' + rt.len.toFixed(2) + ' µm, ' + rt.kind);
    }
    tip.textContent = parts.join(' · ');
    tip.hidden = false; tip.style.left = Math.max(0, Math.min(w - 300, hover[0] + 12)) + 'px'; tip.style.top = Math.max(0, hover[1] - 28) + 'px';
  } else tip.hidden = true;
  const nf = free().length;
  cv.setAttribute('aria-label', (DOC ? 'Drawing ' + DOC.name + ': ' + nf + ' shapes' : 'Layout of the circuit: ' + LAY.items.length + ' cells, ' + LAY.routes.length + ' routes' + (nf ? ', ' + nf + ' shapes drawn by hand' : '')) + '; ' + LAY.drc.length + ' design-rule markers. The tables below list the checks.');
  drawXs();
}

// ---------------------------------------------------------------- the cross-section along X–X′
// The stack it draws: the book's 220 nm silicon on 2 µm of buried oxide (Chapter 38) with oxide over it, the heater
// metal 1.68 µm above the silicon as in Chapter 19's heaters, the routing metal on the oxide (over the heater where they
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
function clip2(iv, by) { const out = []; iv.forEach(([a, b]) => by.forEach(([c, d]) => { const lo = Math.max(a, c), hi = Math.min(b, d); if (hi > lo) out.push([lo, hi]); })); return out; }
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
  ['pdop', 'ndop'].forEach(k => clip2(S[k], si).forEach(([a, b]) => band(a, b, 0, STACK.si, LAYERS[k].col, 0.7)));
  clip2(S.ge, si).forEach(([a, b]) => band(a, b, STACK.ge[0], STACK.ge[1], LAYERS.ge.col, 0.9));
  S.iii.forEach(([a, b]) => band(a, b, STACK.iii[0], STACK.iii[1], LAYERS.iii.col, 0.75));
  S.heater.forEach(([a, b]) => band(a, b, STACK.clad, STACK.clad + STACK.heater, LAYERS.heater.col, 0.95));
  const onHeat = clip2(S.metal, spans('heater'));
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
  g.fillStyle = AMB; g.font = 'bold 12px "IBM Plex Mono", monospace'; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText('X', m.l, 2); g.textAlign = 'right'; g.fillText('X′', w - m.r, 2);
  if (xsHover != null) { g.strokeStyle = AMB; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(xsHover), m.t); g.lineTo(X(xsHover), h - m.b); g.stroke(); g.setLineDash([]); }
  // the chosen piece of silicon (still there after the drawing changed?)
  if (xsSel && !si.some(([a, b]) => Math.abs(a - xsSel[0]) < 1e-3 && Math.abs(b - xsSel[1]) < 1e-3)) xsSel = null;
  if (xsSel) { g.strokeStyle = AMB; g.lineWidth = 2; g.strokeRect(X(xsSel[0]) - 3, Z(STACK.si) - 4, X(xsSel[1]) - X(xsSel[0]) + 6, Z(0) - Z(STACK.si) + 8); g.lineWidth = 1; }
  solveButton();
  XS = { S, si, Lc, X, m, w };
  const f = v => v.toFixed(2);
  note.textContent = 'From (' + f(cut.a[0]) + ', ' + f(cut.a[1]) + ') to (' + f(cut.b[0]) + ', ' + f(cut.b[1]) + ') µm, ' + Lc.toFixed(2) + ' µm long, across ' + si.length + ' silicon feature' + (si.length === 1 ? '' : 's') + '. The stack is illustrative: 220 nm silicon on 2 µm of buried oxide (Chapter 38), the heater 1.68 µm above it (Chapter 19), the routing metal on the oxide; heights are stretched against lengths.';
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
// the topmost shape drawn by hand under (x, y), on a layer that is shown
function freeAt(x, y) {
  const F = free(), tol = 3 / VW.s, p = pOf();
  for (let k = F.length - 1; k >= 0; k--) {
    const f = F[k]; if (hidden.has(f.layer)) continue;
    if (f.kind === 'text') { const sx = (x - f.pts[0][0]) * VW.s, sy = (f.pts[0][1] - y) * VW.s; if (sx >= -6 && sx <= 8 + 6.6 * Math.max(5, f.text.length) && sy >= -16 && sy <= 6) return f; continue; }   // the label's text, drawn up and to the right
    if (hitShape(f, x, y, tol, p)) return f;
  }
  return null;
}
function handleAt(f, px, py) { const hs = handles(f); for (let i = hs.length - 1; i >= 0; i--) { const q = hs[i]; if (Math.abs(VW.ox + VW.s * q[0] - px) <= 6 && Math.abs(VW.oy - VW.s * q[1] - py) <= 6) return i; } return -1; }

// ---------------------------------------------------------------- the reports
function report() {
  const L = LAY; if (!L) return;
  if (DOC) { reportDoc(L); return; }
  const wgLen = L.routes.reduce((s, r) => s + r.len, 0), rings = L.items.filter(it => it.kind === 'ring').length, nf = free().length;
  status(L.items.length + ' cells' + (rings ? ' (' + rings + ' ring' + (rings > 1 ? 's' : '') + ')' : '') + ', ' + L.routes.length + ' routes with ' + wgLen.toFixed(1) + ' µm of waveguide' + (nf ? ', ' + nf + ' shape' + (nf > 1 ? 's' : '') + ' drawn by hand' : '') + ', ' + (L.chip[2] - L.chip[0]).toFixed(0) + ' × ' + (L.chip[3] - L.chip[1]).toFixed(0) + ' µm' + (L.items.some(it => it.c && it.c.type === 'rsoa') ? ' (the chip; the gain chip beside it)' : '') + '; placed at ' + scale.toFixed(3) + ' µm per schematic unit; drawn and checked in ' + L.ms.toFixed(0) + ' ms.' + (L.notes.length ? ' ' + L.notes.join(' ') : ''));
  // DRC
  const dt = $('pg-ly-drc').tBodies[0]; dt.textContent = '';
  const R = L.o.rules;
  if (!L.drc.length) row(dt, ['All clear', 'Si width ≥ ' + (R.width * 1000).toFixed(0) + ' nm, space ≥ ' + (R.space * 1000).toFixed(0) + ' nm, bend radius ≥ ' + R.bend + ' µm'], null, 12);
  L.drc.forEach(d => row(dt, [d.rule, d.msg], d, 12));
  const eu = eulerUnit(L.o.p);
  $('pg-ly-drcnote').textContent = 'Chapter 37’s example deck (SI.W.1, SI.S.1) and a bend rule (WG.R.1). Routes bend with ' + L.o.R + ' µm Euler bends (p = ' + L.o.p + '): ' + (eu.length * L.o.R).toFixed(3) + ' µm long, tightest radius ' + (eu.rmin * L.o.R).toFixed(3) + ' µm. Shapes drawn by hand are checked with the rest. Choose a row to see the place.';
  // LVS
  const lt = $('pg-ly-lvs').tBodies[0]; lt.textContent = ''; const V = L.lvs, ok = b => b ? 'matches' : 'differs';
  row(lt, ['Connections', (V.wanted - V.missing.length) + ' of ' + V.wanted + ' joins of the circuit found in the drawing; ' + V.nets + ' nets, ' + V.comps + ' components' + (nf ? '; the ' + nf + ' shape' + (nf > 1 ? 's' : '') + ' drawn by hand ' + (nf > 1 ? 'are' : 'is') + ' not part of the circuit' : '')]);
  V.missing.forEach(m => row(lt, ['Missing', m]));
  V.openPins.forEach(m => row(lt, ['Open port', m.msg], m, 12));
  V.widthBad.forEach(m => row(lt, ['Pin widths', m.msg], m, 12));
  V.overlaps.forEach(m => row(lt, ['Overlap', m.msg], m, 12));
  const Rb = L.o.R;
  V.lengths.forEach(x => row(lt, ['Waveguide ' + x.id, 'circuit ' + x.circuit.toFixed(2) + ' µm, drawn ' + x.drawn.toFixed(2) + ' µm' + (Math.abs(x.drawn - x.circuit) < 0.02 ? ' (' + ok(true) + ')' : x.balanced ? ' (lengthened to keep the arm difference)' : ' (' + ok(false) + ': ' + (x.drawn - x.circuit > 0 ? 'no route between these ports with ' + Rb + ' µm bends is that short; move the parts closer, Compact, or use smaller bends' : 'the difference is less than a meander can add with ' + Rb + ' µm bends') + ')') + (x.meander ? '; meander ' + x.meander.toFixed(1) + ' µm high' : '')]));
  V.rings.forEach(x => row(lt, ['Ring at ' + x.id, 'circuit loop ' + x.target.toFixed(2) + ' µm, drawn ' + x.drawn.toFixed(2) + ' µm (' + ok(Math.abs(x.drawn - x.target) < 0.05) + '); radius ' + x.r.toFixed(2) + ' µm with ' + x.Lc.toFixed(2) + ' µm coupling straights']));
  V.arms.forEach(a => { const dc = a.circuit[0] - a.circuit[1], dd = a.drawn[0] - a.drawn[1]; row(lt, ['Arms ' + a.from + '→' + a.to, 'ΔL drawn ' + dd.toFixed(3) + ' µm, circuit ' + dc.toFixed(3) + ' µm (' + ok(Math.abs(dd - dc) < 0.02) + '); arms ' + a.drawn.map(v => v.toFixed(2)).join(' and ') + ' µm']); });
  variation();
}
// a row of a check's table; with a marker, choosing the row shows the place (r µm around it)
function row(tb, cells, m, r) {
  const tr = document.createElement('tr');
  cells.forEach((t, i) => { const c = document.createElement(i ? 'td' : 'th'); if (!i) c.scope = 'row'; c.textContent = t; tr.appendChild(c); });
  if (m) { tr.tabIndex = 0; tr.className = 'pg-ly-go'; tr.title = 'Show it'; const go = () => { mark = m; fitView([m.x - r, m.y - r, m.x + r, m.y + r]); draw(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); }); }
  tb.appendChild(tr);
}
// Chapter 39 on the drawn arms: the phase error each pair of arms gets from the width errors along its paths
function variation() {
  const tb = $('pg-ly-var').tBodies[0]; tb.textContent = '';
  const add = (h, t) => { const tr = document.createElement('tr'), a = document.createElement('th'), b = document.createElement('td'); a.scope = 'row'; a.textContent = h; b.textContent = t; tr.append(a, b); tb.appendChild(tr); };
  if (!LAY || LAY.gds) { add('—', 'Draw a circuit with two arms (a Mach–Zehnder) from the Circuits tab.'); return; }
  if (!LAY.lvs.arms.length) { add('No arms', 'This circuit has no pair of arms between the same two parts: open a Mach–Zehnder (or a switch, a modulator, a lattice filter) in the Circuits tab.'); return; }
  const v = id => { const x = parseFloat($(id).value); return isFinite(x) && x >= 0 ? x : 0; };
  const p = { sd: v('pg-ly-vsd'), sl: v('pg-ly-vsl'), l: Math.max(1, v('pg-ly-vl')), ss: v('pg-ly-vss'), ls: Math.max(0.001, v('pg-ly-vls') / 1000) };
  LAY.lvs.arms.forEach(a => {
    const r = armVariation(a, p), f = x => x.toFixed(3);
    add('Arms ' + a.from + '→' + a.to, 'σ(Δφ) = ' + f(r.sigma) + ' rad: the die ' + f(r.die) + ', within the die ' + f(r.field) + ', roughness ' + f(r.rough) + ' rad (each alone). The arms are ' + r.L.map(x => x.toFixed(1)).join(' and ') + ' µm long and ' + r.dMean.toFixed(1) + ' µm apart on average' + (r.shift != null ? '; the fringes move by σ ' + r.shift.toFixed(2) + ' nm (3σ ±' + (3 * r.shift).toFixed(2) + ' nm).' : '; balanced arms, so the bias point moves by that phase.'));
  });
}
function reportDoc(L) {
  const F = DOC.shapes, layers = new Set(F.map(f => f.layer)), nsi = F.filter(f => f.layer === 'si' && f.kind !== 'text').length;
  status((DOC.file ? DOC.file + ', cell ' + DOC.cell + (DOC.tops.length > 1 ? ' (the largest of ' + DOC.tops.length + ' top cells)' : '') : 'The circuit’s layout as plain polygons') + ': ' + F.length + ' shapes on ' + layers.size + ' layer' + (layers.size === 1 ? '' : 's') + ', ' + nsi + ' of them silicon in ' + L.regions + ' connected region' + (L.regions === 1 ? '' : 's') + (DOC.truncated ? '; only the first 60 000 polygons were read' : '') + (DOC.edited ? '; changed (GDS saves the drawing as it is now)' : '') + '. ' + (L.lazy ? 'Checking again…' : 'Checked in ' + L.ms.toFixed(0) + ' ms.') + ' Draw from the circuit returns to the circuit’s own layout.');
  const dt = $('pg-ly-drc').tBodies[0]; dt.textContent = ''; const R = L.o.rules;
  if (!L.drc.length) row(dt, ['All clear', 'Si width ≥ ' + (R.width * 1000).toFixed(0) + ' nm on every silicon polygon, space ≥ ' + (R.space * 1000).toFixed(0) + ' nm between silicon regions'], null, 6);
  L.drc.slice(0, 200).forEach(d => row(dt, [d.rule, d.msg], d, 6));
  if (L.drc.length > 200) row(dt, ['…', (L.drc.length - 200) + ' more']);
  $('pg-ly-drcnote').textContent = 'The drawing’s silicon (1/0), checked as drawn: the narrowest width of every shape, and the gap between regions that do not touch (shapes that touch or overlap merge into one, as a DRC engine merges a layer). A bend radius cannot be read back from polygons, so WG.R.1 runs only on paths drawn here with bends. Choose a row to see the place.';
  const lt = $('pg-ly-lvs').tBodies[0]; lt.textContent = '';
  variation();
  row(lt, ['Not run', 'Layout versus schematic compares a drawing with its circuit: ' + (DOC.file ? 'a file on its own has none' : 'plain polygons have none') + '. Draw from the circuit to compare the two.']);
}

// ---------------------------------------------------------------- editing the cells: move, turn, nudge
// before the first move by hand, keep every cell where it is now
function pinAll() { const net = currentNet(), pos = positions(net); if (LAY.items.every(it => pos[it.id])) return; const m = {}; LAY.items.forEach(it => { m[it.id] = Object.assign({}, it.pl); }); setLayoutAll(m); }
function moveTo(id, x, y, how, now) {
  const it = LAY.items.find(q => q.id === id); if (!it) return; pinAll();
  const net = currentNet(), c = net.comps.find(q => q.id === id); if (!c) return;
  const pl = Object.assign({}, it.pl, { x: r3(x), y: r3(y) });
  setLayoutPos(id, pl); if (now) { build(how); selPanel(); } else queue(how);
}
function turn(id, d, mirror) {
  const it = LAY.items.find(q => q.id === id); if (!it) return; pinAll();
  const pl = Object.assign({}, it.pl); if (mirror) pl.flip = !pl.flip; else pl.rot = (((pl.rot || 0) + d) % 360 + 360) % 360;
  setLayoutPos(id, pl); build($('pg-ly-follow').checked ? null : 'frozen'); selPanel();
}
let pendingHow = null;   // a drag rebuilds once a frame, with the latest way of rebuilding
function queue(how) { pendingHow = how; if (rafQ) return; rafQ = true; requestAnimationFrame(() => { rafQ = false; build(pendingHow); selPanel(); }); }
const follow = () => $('pg-ly-follow').checked ? null : 'frozen';

// ---------------------------------------------------------------- editing the shapes: turn, mirror, copy, arrays
// about the middle of the chosen shapes, on the grid: ccw and cw turn by 90°, mx mirrors left to right, my top to bottom
function xformChosen(kind) {
  const F = chosen(); if (!F.length) return;
  const b = bboxAll(F, pOf()), c = snapGrid([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]);
  const fn = { ccw: q => [c[0] - (q[1] - c[1]), c[1] + (q[0] - c[0])], cw: q => [c[0] + (q[1] - c[1]), c[1] - (q[0] - c[0])], mx: q => [2 * c[0] - q[0], q[1]], my: q => [q[0], 2 * c[1] - q[1]] }[kind];
  replace(F.map(f => withPts(f, f.pts.map(fn))));
}
const nudgeOff = () => { const g = gridStep(); return Math.max(g, Math.round(20 / VW.s / g) * g); };
function duplicate() { const F = chosen(); if (!F.length) return; const o = nudgeOff(); addShapes(F.map(f => moved(f, o, -o))); }
function copyChosen(cutToo) { const F = chosen(); if (!F.length) return; clip = F; status((cutToo ? 'Cut ' : 'Copied ') + F.length + ' shape' + (F.length > 1 ? 's' : '') + ': Ctrl+V pastes ' + (F.length > 1 ? 'them' : 'it') + ' where the pointer is.'); if (cutToo) setFree(free().filter(f => !fsel.has(f.id)), []); }
function paste() {
  if (!clip.length) return;
  const b = bboxAll(clip, pOf()); let d;
  if (hover) { const t = snapGrid(world(hover[0], hover[1])), c = snapGrid([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); d = [t[0] - c[0], t[1] - c[1]]; } else { const o = nudgeOff(); d = [o, -o]; }
  // a layer a drawing has but the circuit's layout does not: silicon instead
  const fix = f => DOC || LAYERS[f.layer] ? f : Object.assign({}, f, { layer: 'si' });
  addShapes(clip.map(f => moved(fix(f), d[0], d[1])));
}
function makeArray(nx, ny, px, py) {
  const F = chosen(); if (!F.length) return;
  nx = Math.max(1, Math.min(500, Math.round(nx))); ny = Math.max(1, Math.min(500, Math.round(ny)));
  if (nx * ny * F.length > 20000) { status('That array would have ' + nx * ny * F.length + ' shapes: at most 20 000.'); return; }
  const add = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (i || j) F.forEach(f => add.push(moved(f, i * px, j * py)));
  if (add.length) { const keep = [...fsel]; addShapes(add); fsel = new Set(keep.concat([...fsel])); selPanel(); draw(); }
}

// ---------------------------------------------------------------- the panel under the drawing
function hint(box, t) { const sp = document.createElement('span'); sp.className = 'pg-ed-note'; sp.textContent = t; box.appendChild(sp); }
function selPanel(focusText) {
  const box = $('pg-ly-sel'); box.textContent = '';
  const F = chosen();
  if (F.length) { shapePanel(box, F, focusText); return; }
  const ln = layerInfo(curLayer()).name;
  if (draft) { hint(box, draft.kind === 'poly' ? 'Click each corner; double-click, Enter or a click on the first corner finishes the polygon. Backspace takes back a corner, Esc gives up; Shift keeps the edges at 45° steps.' : 'Click along the centre line; double-click or Enter finishes the path. Backspace takes back a point, Esc gives up; Shift keeps the segments at 45° steps' + (pathBend() > 0 ? ', and with bends they stay at 90°' : '') + '.'); return; }
  if (tool !== 'select') {
    hint(box, { box: 'Drag to draw a box on ' + ln + '; Shift makes it square.', poly: 'Click the first corner of a polygon on ' + ln + '.', path: 'Click where the path starts: ' + pathW() + ' µm wide on ' + ln + (pathBend() > 0 ? ', with ' + pathBend() + ' µm Euler bends at its corners' : ', with sharp corners (set bends for Euler bends)') + '.', text: 'Click to place a label on ' + ln + ', then type its text.', ruler: 'Drag to measure; Shift keeps the line at 45° steps; Esc clears it.' }[tool] + ' Corners and pins nearby catch the pointer (hold Alt to stop them); otherwise it keeps to the grid. Esc goes back to choosing.');
    return;
  }
  const it = !DOC && LAY && sel && LAY.items.find(q => q.id === sel);
  if (!it) { hint(box, DOC ? 'Choose a shape to move it (drag, or the arrow keys), reshape it by its corners, turn it (R) or mirror it (M); Shift+drag chooses every shape inside a box; drag the empty space to pan, scroll or pinch to zoom.' : 'Choose a cell to drag it, turn it (R), mirror it (M) or nudge it with the arrow keys, or a shape drawn here to move or reshape it; draw shapes with the tools above. Shift+drag chooses every shape inside a box; drag the empty space to pan, scroll or pinch to zoom.'); return; }
  const lab = (t, el) => { const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(t + ' ')); l.appendChild(el); box.appendChild(l); };
  hint(box, it.label);
  ['x', 'y'].forEach(k => { const inp = document.createElement('input'); inp.type = 'number'; inp.step = String(gridStep()); inp.value = (+it.pl[k]).toFixed(3); inp.addEventListener('change', () => { const v = +inp.value; if (isFinite(v)) moveTo(it.id, k === 'x' ? v : it.pl.x, k === 'y' ? v : it.pl.y, follow(), true); }); lab(k + ' (µm)', inp); });
  const btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pg-btn pg-small-btn'; b.textContent = t; b.addEventListener('click', f); box.appendChild(b); };
  btn('turn ↺ 90°', () => turn(it.id, 90)); btn('turn ↻', () => turn(it.id, -90)); btn('mirror', () => turn(it.id, 0, true));
  btn('back to the schematic’s place', () => { setLayoutPos(it.id, null); build(); selPanel(); });
}
// the layers a shape can go on: the playground's, and any other a drawing has
function layerKeys() {
  const keys = ['si', 'heater', 'metal', 'pdop', 'ndop', 'ge', 'iii', 'text', 'devrec', 'pinrec', 'floor'];
  if (DOC) new Set(DOC.shapes.map(f => f.layer)).forEach(k => { if (!keys.includes(k)) keys.push(k); });
  return keys;
}
function layerSelect(value) {
  const s = document.createElement('select');
  layerKeys().forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = layerInfo(k).name; s.appendChild(o); });
  if (value) s.value = value; else { const o = document.createElement('option'); o.value = ''; o.textContent = 'several'; s.prepend(o); s.value = ''; }
  return s;
}
function shapePanel(box, F, focusText) {
  const one = F.length === 1 ? F[0] : null, p = pOf(), b = bboxAll(F, p), g = gridStep();
  const lab = (t, el, title) => { const l = document.createElement('label'); l.className = 'pg-ed-f'; if (title) l.title = title; l.appendChild(document.createTextNode(t + ' ')); l.appendChild(el); box.appendChild(l); return el; };
  const numIn = (t, v, set, step, title) => { const inp = document.createElement('input'); inp.type = 'number'; inp.step = String(step || g); inp.value = (+v).toFixed(3); inp.addEventListener('change', () => { const x = parseFloat(inp.value); if (isFinite(x)) set(x); }); return lab(t, inp, title); };
  const btn = (t, f, title) => { const e = document.createElement('button'); e.type = 'button'; e.className = 'pg-btn pg-small-btn'; e.textContent = t; if (title) e.title = title; e.addEventListener('click', f); box.appendChild(e); };
  hint(box, one ? describe(one) + (one.kind === 'poly' ? ', ' + one.pts.length + ' corners (drag one; double-click an edge to add one, Alt+click one to take it away)' : one.kind === 'path' ? ', ' + one.pts.length + ' points (drag one; double-click the path to add one, Alt+click one to take it away)' : '') : F.length + ' shapes');
  const same = F.every(f => f.layer === F[0].layer), ls = lab('layer', layerSelect(same ? F[0].layer : ''));
  ls.addEventListener('change', () => { if (ls.value) replace(F.map(f => Object.assign({}, f, { layer: ls.value }))); });
  if (one && one.kind === 'text') {
    const t = document.createElement('input'); t.type = 'text'; t.value = one.text; t.maxLength = 200; t.className = 'pg-ly-text';
    t.addEventListener('change', () => replace([Object.assign({}, one, { text: t.value })]));
    t.addEventListener('keydown', ev => { if (ev.key === 'Enter') { t.blur(); $('pg-ly-cv').focus({ preventScroll: true }); } });
    lab('text', t);
    if (focusText) { t.focus(); t.select(); }
  }
  numIn(one && one.kind === 'text' ? 'x (µm)' : 'left (µm)', b[0], v => replace(F.map(f => moved(f, v - b[0], 0))));
  numIn(one && one.kind === 'text' ? 'y (µm)' : 'bottom (µm)', b[1], v => replace(F.map(f => moved(f, 0, v - b[1]))));
  if (one && one.kind === 'box') {
    numIn('width', b[2] - b[0], v => { if (v > 0) replace([withPts(one, [one.pts[0], [one.pts[0][0] + v, one.pts[1][1]]])]); });
    numIn('height', b[3] - b[1], v => { if (v > 0) replace([withPts(one, [one.pts[0], [one.pts[1][0], one.pts[0][1] + v]])]); });
  }
  if (one && one.kind === 'path') {
    numIn('width', one.w, v => { if (v > 0) replace([Object.assign({}, one, { w: r3(v) })]); }, 0.01);
    numIn('bends (µm)', one.bend || 0, v => { if (v >= 0) replace([Object.assign({}, one, { bend: r3(v) })]); }, 1, 'Euler bends of this footprint at each 90° corner; 0 keeps the corners sharp');
    hint(box, pathLength(one, p).toFixed(3) + ' µm long' + (one.bend > 0 && !bendFits(one) ? '; drawn with sharp corners, as the bends do not fit (see the design rules)' : ''));
  }
  if (one && one.kind === 'poly') hint(box, 'area ' + areaOf(one, p).toFixed(3) + ' µm²');
  if (!one || one.kind !== 'text') hint(box, (b[2] - b[0]).toFixed(3) + ' × ' + (b[3] - b[1]).toFixed(3) + ' µm');
  btn('turn ↺ 90°', () => xformChosen('ccw'), 'R'); btn('turn ↻', () => xformChosen('cw'), 'Shift+R'); btn('mirror ↔', () => xformChosen('mx'), 'M'); btn('mirror ↕', () => xformChosen('my'), 'Shift+M');
  btn('duplicate', duplicate, 'Ctrl+D'); btn('delete', removeChosen, 'Delete');
  // copies in rows and columns: a grating's teeth, a row of test structures
  const arr = document.createElement('div'); arr.className = 'pg-ly-arr';
  const ai = (t, v, step) => { const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(t + ' ')); const i = document.createElement('input'); i.type = 'number'; i.step = String(step); i.value = String(v); l.appendChild(i); arr.appendChild(l); return i; };
  const sp = document.createElement('span'); sp.className = 'pg-ed-note'; sp.textContent = 'array:'; arr.appendChild(sp);
  const nx = ai('columns', 1, 1), ny = ai('rows', 1, 1), px = ai('pitch x', r3(Math.max(g, Math.round(2 * (b[2] - b[0]) / g) * g)), g), py = ai('pitch y', r3(Math.max(g, Math.round(2 * (b[3] - b[1]) / g) * g)), g);
  const go = document.createElement('button'); go.type = 'button'; go.className = 'pg-btn pg-small-btn'; go.textContent = 'make the copies';
  go.addEventListener('click', () => makeArray(+nx.value || 1, +ny.value || 1, +px.value || 0, +py.value || 0)); arr.appendChild(go);
  box.appendChild(arr);
}

// ---------------------------------------------------------------- the pointer
// where the pointer lands: a corner or pin within 8 pixels (unless Alt is held), else the grid
function snap(wx, wy, ev, skip) {
  snapAt = null;
  if ($('pg-ly-snap').checked && !(ev && ev.altKey)) {
    const tol = 8 / VW.s, p = pOf(); let best = null, bd = tol;
    const near = q => { const d = Math.hypot(q[0] - wx, q[1] - wy); if (d < bd) { bd = d; best = q; } };
    if (!DOC && LAY.ports) LAY.ports.forEach(pt => { if (!pt.fibre) near([pt.x, pt.y]); });
    if (draft) draft.pts.forEach(near);
    free().forEach(f => {
      if ((skip && skip.has(f.id)) || hidden.has(f.layer)) return;
      const b = bboxOf(f, p); if (wx < b[0] - tol || wx > b[2] + tol || wy < b[1] - tol || wy > b[3] + tol) return;
      handles(f).forEach(near); if (f.kind === 'path' && !(f.bend > 0)) polyOf(f, p).forEach(near);
    });
    if (best) { snapAt = best; return [best[0], best[1]]; }
  }
  return snapGrid([wx, wy]);
}
// Shift keeps a new segment at a multiple of 45° from the last point; a path with bends keeps to 90°
function constrain(from, q, ev, manhattan) {
  if (!from || (!manhattan && !(ev && ev.shiftKey))) return q;
  const dx = q[0] - from[0], dy = q[1] - from[1];
  if (manhattan) return Math.abs(dx) >= Math.abs(dy) ? [q[0], from[1]] : [from[0], q[1]];
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, u = [Math.cos(a), Math.sin(a)], t = dx * u[0] + dy * u[1];
  return round([from[0] + u[0] * t, from[1] + u[1] * t]);
}
function setTool(t) {
  tool = t; draft = null; act = null; snapAt = null; PREV.clear();
  document.querySelectorAll('#pg-ly-tools [data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t ? 'true' : 'false'));
  document.querySelectorAll('.pg-ly-pathf').forEach(e => { e.hidden = t !== 'path'; });
  $('pg-ly-wrap').dataset.tool = t;
  if (t !== 'ruler') ruler = null;
  selPanel(); draw();
}
function finishDraft() {
  const d = draft; draft = null; snapAt = null;
  if (!d) return;
  if (d.kind === 'poly' && d.pts.length >= 3) addShapes([{ kind: 'poly', layer: curLayer(), pts: d.pts }]);
  else if (d.kind === 'path' && d.pts.length >= 2) addShapes([{ kind: 'path', layer: curLayer(), pts: d.pts, w: pathW(), bend: pathBend() }]);
  else { status(d.kind === 'poly' ? 'A polygon needs three corners at least.' : 'A path needs two points at least.'); selPanel(); draw(); }
}
let pinch = null;   // two fingers on the picture zoom it (pg-touch.js); meanwhile a drag or a pan waits
function pointer(ev) {
  const cv = $('pg-ly-cv'), r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
  if (!LAY || !VW) return;
  if (pinch && pinch.active()) { act = null; PREV.clear(); return; }
  const [wx, wy] = world(px, py), grid = v => Math.round(v * 20) / 20;
  // drawing the cut: press, drag, let go (Shift keeps it horizontal or vertical)
  if (cutMode && ev.type === 'pointerdown' && ev.button === 0) { cv.focus({ preventScroll: true }); cutDrag = true; cutAuto = false; cut = { a: [grid(wx), grid(wy)], b: [grid(wx), grid(wy)] }; cv.setPointerCapture(ev.pointerId); draw(); return; }
  if (cutDrag) {
    if (ev.type === 'pointermove') { let x = grid(wx), y = grid(wy); if (ev.shiftKey) { if (Math.abs(x - cut.a[0]) > Math.abs(y - cut.a[1])) y = cut.a[1]; else x = cut.a[0]; } cut.b = [x, y]; hover = [px, py]; draw(); }
    else { cutDrag = false; if (cutLen() < 0.05) defaultCut(); setCutMode(false); draw(); }
    return;
  }
  if (ev.type === 'pointerdown') {
    cv.focus({ preventScroll: true }); mark = null;
    if (ev.button === 1 || spaceDown) { act = { type: 'pan', x: px, y: py, ox: VW.ox, oy: VW.oy }; $('pg-ly-wrap').classList.add('pg-panning'); cv.setPointerCapture(ev.pointerId); return; }
    if (ev.button !== 0) return;
    cv.setPointerCapture(ev.pointerId);
    if (tool === 'select') pressSelect(wx, wy, px, py, ev);
    else if (tool === 'box') { const q = snap(wx, wy, ev); act = { type: 'box', a: q, b: q }; }
    else if (tool === 'ruler') { const q = snap(wx, wy, ev); act = { type: 'ruler' }; ruler = { a: q, b: q }; }
    else if (tool === 'text') { ev.preventDefault(); addShapes([{ kind: 'text', layer: curLayer(), pts: [snap(wx, wy, ev)], text: 'label' }]); act = { type: 'label' }; }   // its text box takes the keys once the pointer is let go
    else if (tool === 'poly' || tool === 'path') {
      const last = draft && draft.pts[draft.pts.length - 1], q = constrain(last, snap(wx, wy, ev), ev, tool === 'path' && pathBend() > 0);
      if (!draft) { draft = { kind: tool, pts: [q], cur: q }; selPanel(); }
      else if (Math.hypot(q[0] - last[0], q[1] - last[1]) > 1e-6) {
        if (tool === 'poly' && draft.pts.length >= 3 && Math.hypot(q[0] - draft.pts[0][0], q[1] - draft.pts[0][1]) < 1e-6) { finishDraft(); return; }
        draft.pts.push(q); draft.cur = q;
      }
    }
    draw();
  } else if (ev.type === 'pointermove') {
    hover = [px, py];
    if (!act) {
      if (draft) { const last = draft.pts[draft.pts.length - 1]; draft.cur = constrain(last, snap(wx, wy, ev), ev, draft.kind === 'path' && pathBend() > 0); }
      else if (tool !== 'select') snap(wx, wy, ev); else snapAt = null;
      draw(); return;
    }
    if (act.type === 'pan') { VW.ox = act.ox + px - act.x; VW.oy = act.oy + py - act.y; if (Math.abs(px - act.x) + Math.abs(py - act.y) > 3) act.panned = true; draw(); }
    else if (act.type === 'cell') { moveTo(act.id, snapGrid([act.ox + wx - act.x, 0])[0], snapGrid([0, act.oy + wy - act.y])[1], follow()); }
    else if (act.type === 'move') {
      if (!act.moved && Math.hypot(wx - act.x, wy - act.y) * VW.s < 3) return;   // a click so far, not a drag
      act.moved = true;
      const q = snap(act.ref[0] + wx - act.x, act.ref[1] + wy - act.y, ev, act.skip), dx = q[0] - act.ref[0], dy = q[1] - act.ref[1];
      PREV.clear(); act.ids.forEach(id => { const f = shape(id); if (f) PREV.set(id, moved(f, dx, dy)); }); draw();
    }
    else if (act.type === 'vertex') { PREV.set(act.id, setHandle(act.orig, act.i, snap(wx, wy, ev, act.skip))); draw(); }
    else if (act.type === 'band') { act.b = [wx, wy]; draw(); }
    else if (act.type === 'box') { let q = snap(wx, wy, ev); if (ev.shiftKey) { const s = Math.max(Math.abs(q[0] - act.a[0]), Math.abs(q[1] - act.a[1])); q = [act.a[0] + Math.sign(q[0] - act.a[0] || 1) * s, act.a[1] + Math.sign(q[1] - act.a[1] || 1) * s]; } act.b = q; draw(); }
    else if (act.type === 'ruler') { ruler.b = constrain(ruler.a, snap(wx, wy, ev), ev, false); draw(); }
  } else {   // pointerup, pointercancel
    const a = act; act = null; $('pg-ly-wrap').classList.remove('pg-panning');
    if (!a) return;
    if (ev.type === 'pointercancel') { PREV.clear(); draw(); return; }
    if (a.type === 'pan' && a.click && !a.panned) { sel = null; fsel = new Set(); selPanel(); draw(); }
    else if (a.type === 'move') { if (a.moved && PREV.size) replace([...PREV.values()]); else if (!ev.shiftKey && a.wasSel) { fsel = new Set([a.hit]); selPanel(); draw(); } }
    else if (a.type === 'vertex') { if (PREV.size) replace([...PREV.values()]); }
    else if (a.type === 'band') {
      const x0 = Math.min(a.a[0], a.b[0]), x1 = Math.max(a.a[0], a.b[0]), y0 = Math.min(a.a[1], a.b[1]), y1 = Math.max(a.a[1], a.b[1]), p = pOf();
      free().forEach(f => { if (hidden.has(f.layer)) return; const b = bboxOf(f, p); if (b[0] >= x0 && b[2] <= x1 && b[1] >= y0 && b[3] <= y1) fsel.add(f.id); });
      selPanel(); draw();
    }
    else if (a.type === 'box') { if (Math.abs(a.b[0] - a.a[0]) > 1e-6 && Math.abs(a.b[1] - a.a[1]) > 1e-6) addShapes([{ kind: 'box', layer: curLayer(), pts: [a.a, a.b] }]); else draw(); }
    else if (a.type === 'ruler') { if (Math.hypot(ruler.b[0] - ruler.a[0], ruler.b[1] - ruler.a[1]) < 1e-6) ruler = null; draw(); }
    else if (a.type === 'label') selPanel(true);
  }
}
// a press with the choosing tool: a corner of the one chosen shape, a shape, a cell, or the empty space
function pressSelect(wx, wy, px, py, ev) {
  if (fsel.size === 1) {
    const f = chosen()[0];
    if (f && !hidden.has(f.layer) && f.kind !== 'text') {
      const i = handleAt(f, px, py);
      if (i >= 0) {
        if (ev.altKey) { const g = removeAt(f, i); if (g) replace([g]); else status('A ' + (f.kind === 'box' ? 'box keeps its four corners' : f.kind === 'poly' ? 'polygon keeps three corners at least' : 'path keeps two points at least') + '.'); return; }
        act = { type: 'vertex', id: f.id, i, orig: f, skip: new Set([f.id]) }; return;
      }
    }
  }
  const f = freeAt(wx, wy);
  if (f) {
    sel = null;
    const wasSel = fsel.has(f.id);
    if (ev.shiftKey) { if (wasSel) fsel.delete(f.id); else fsel.add(f.id); selPanel(); return; }
    if (!wasSel) fsel = new Set([f.id]);
    // the drag carries the corner of the pressed shape nearest the pointer, so that corner lands on the grid or a snap
    const hs = handles(f); let ref = hs[0], bd = Infinity; hs.forEach(q => { const d = Math.hypot(q[0] - wx, q[1] - wy); if (d < bd) { bd = d; ref = q; } });
    act = { type: 'move', x: wx, y: wy, ref, ids: [...fsel], skip: new Set(fsel), moved: false, hit: f.id, wasSel };
    selPanel(); return;
  }
  const it = DOC ? null : itemAt(wx, wy);
  if (it) { fsel = new Set(); sel = it.id; act = { type: 'cell', id: it.id, x: wx, y: wy, ox: it.pl.x, oy: it.pl.y }; selPanel(); return; }
  if (ev.shiftKey) { act = { type: 'band', a: [wx, wy], b: [wx, wy] }; return; }
  act = { type: 'pan', x: px, y: py, ox: VW.ox, oy: VW.oy, click: true };
}
function dblclick(ev) {
  if (draft) { ev.preventDefault(); finishDraft(); return; }
  if (tool !== 'select' || !VW) return;
  const r = $('pg-ly-cv').getBoundingClientRect(), [wx, wy] = world(ev.clientX - r.left, ev.clientY - r.top);
  // on the one chosen polygon's edge, or its path: a new corner there
  if (fsel.size === 1) { const f = chosen()[0], e = f && edgeAt(f, wx, wy, 6 / VW.s); if (e) { replace([insertAfter(f, e.i, e.q)]); return; } }
  if (!freeAt(wx, wy) && !(!DOC && LAY && itemAt(wx, wy))) { mark = null; fitView(); draw(); }
}
function key(ev) {
  const mod = ev.ctrlKey || ev.metaKey, k = ev.key, lower = k.length === 1 ? k.toLowerCase() : k;
  if (k === ' ') { ev.preventDefault(); spaceDown = true; return; }
  if (mod && lower === 'z') { ev.preventDefault(); undoLay(!ev.shiftKey); return; }
  if (mod && lower === 'y') { ev.preventDefault(); undoLay(false); return; }
  if (mod && lower === 'c') { if (fsel.size) { ev.preventDefault(); copyChosen(false); } return; }
  if (mod && lower === 'x') { if (fsel.size) { ev.preventDefault(); copyChosen(true); } return; }
  if (mod && lower === 'v') { ev.preventDefault(); paste(); return; }
  if (mod && lower === 'd') { ev.preventDefault(); duplicate(); return; }
  if (mod && lower === 'a') { ev.preventDefault(); sel = null; fsel = new Set(free().filter(f => !hidden.has(f.layer)).map(f => f.id)); selPanel(); draw(); return; }
  if (mod) return;
  if (draft) {
    if (k === 'Enter') { ev.preventDefault(); finishDraft(); return; }
    if (k === 'Escape') { ev.preventDefault(); draft = null; snapAt = null; selPanel(); draw(); return; }
    if (k === 'Backspace') { ev.preventDefault(); draft.pts.pop(); if (!draft.pts.length) draft = null; selPanel(); draw(); return; }
  }
  const TOOLS = { v: 'select', b: 'box', p: 'poly', w: 'path', t: 'text', k: 'ruler' };
  if (!ev.altKey && TOOLS[lower]) { ev.preventDefault(); setTool(TOOLS[lower]); return; }
  if (lower === 'x' && !ev.altKey) { ev.preventDefault(); setCutMode(!cutMode); return; }
  if (k === 'Escape') {
    if (cutMode) setCutMode(false);
    else if (act) { act = null; PREV.clear(); draw(); }
    else if (ruler) { ruler = null; draw(); }
    else if (tool !== 'select') setTool('select');
    else { sel = null; fsel = new Set(); selPanel(); draw(); }
    return;
  }
  const step = ev.shiftKey ? 1 : gridStep();
  const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[k];
  if (fsel.size) {
    const F = chosen();
    if (mv) { ev.preventDefault(); replace(F.map(f => moved(f, mv[0], mv[1]))); }
    else if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); removeChosen(); }
    else if (lower === 'r') { ev.preventDefault(); xformChosen(ev.shiftKey ? 'cw' : 'ccw'); }
    else if (lower === 'm') { ev.preventDefault(); xformChosen(ev.shiftKey ? 'my' : 'mx'); }
    return;
  }
  const it = !DOC && LAY && sel && LAY.items.find(q => q.id === sel); if (!it) return;
  if (mv) { ev.preventDefault(); moveTo(it.id, it.pl.x + mv[0], it.pl.y + mv[1], follow(), true); }
  else if (lower === 'r') { ev.preventDefault(); turn(it.id, ev.shiftKey ? -90 : 90); }
  else if (lower === 'm') { ev.preventDefault(); turn(it.id, 0, true); }
}
// the layers, each with what it is for; pressing one shows or hides it in the drawing and the cross-section
const ABOUT = { si: 'silicon that stays; the rest is etched to the oxide', heater: 'heater metal', metal: 'routing metal and pads', pdop: 'p-type implant', ndop: 'n-type implant',
  ge: 'germanium, for photodiodes', iii: 'bonded III–V, for gain', text: 'labels', devrec: 'each cell’s outline, for the checks', pinrec: 'each pin, for the checks', floor: 'the chip’s outline' };
function legend() {
  const ul = $('pg-ly-legend'); ul.textContent = '';
  layerKeys().forEach(k => {
    const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'pg-ly-layer'; b.setAttribute('aria-pressed', hidden.has(k) ? 'false' : 'true');
    const tick = document.createElement('span'); tick.className = 'pg-ly-tick'; tick.setAttribute('aria-hidden', 'true');
    const sw = document.createElement('span'); sw.className = 'pg-sw'; sw.style.background = layerInfo(k).col;
    const tx = document.createElement('span'); tx.textContent = layerInfo(k).name; const sm = document.createElement('small'); sm.textContent = ABOUT[k] || 'a layer of the file'; tx.appendChild(sm);
    b.append(tick, sw, tx);
    b.addEventListener('click', () => { if (hidden.has(k)) hidden.delete(k); else hidden.add(k); b.setAttribute('aria-pressed', hidden.has(k) ? 'false' : 'true'); if (hidden.has(k)) fsel = new Set([...fsel].filter(id => { const f = shape(id); return f && f.layer !== k; })); selPanel(); draw(); });
    li.appendChild(b); ul.appendChild(li);
  });
}
// the legend and the drawing tools' layer list, for the layers there are now
function layerLists() {
  legend();
  const s = $('pg-ly-layer'), v = s.value || 'si'; s.textContent = '';
  layerKeys().forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = layerInfo(k).name; s.appendChild(o); });
  s.value = layerKeys().includes(v) ? v : 'si';
}
function gds() {
  if (!LAY) return;
  const p = pOf();
  let name, polys, texts;
  if (DOC) { const g = toGds(DOC.shapes, p); polys = g.polys; texts = g.texts; name = String(DOC.cell || 'TOP').replace(/[^A-Za-z0-9_$]+/g, '_').slice(0, 32) || 'TOP'; }
  else { name = (circuitName() || 'circuit').replace(/[^A-Za-z0-9_]+/g, '_').toUpperCase().slice(0, 30) || 'TOP'; polys = gdsPolys(LAY); texts = toGds(free().filter(f => f.kind === 'text'), p).texts; }
  const bytes = writeGds(polys, { lib: 'PLAYGROUND', cell: name, texts });
  const file = DOC && DOC.file ? DOC.file.replace(/\.gds(ii|2)?$/i, '') + '-edited.gds' : name.toLowerCase() + '.gds';
  ctx.saveFile(file, bytes, 'application/octet-stream');
  if (DOC) DOC.edited = false;
  report();
  status($('pg-ly-status').textContent + ' Wrote ' + file + ' (' + (bytes.length / 1024).toFixed(1) + ' kB, 1 nm database unit' + (DOC ? ', flat' : '') + '; open it in KLayout).');
}

export function initLay(context) {
  ctx = context;
  layerLists(); selPanel();
  $('pg-ly-build').addEventListener('click', () => {
    if (!leaveDoc('Draw from the circuit')) return;
    sel = null; fsel = new Set(); draft = null; act = null; PREV.clear();
    if (DOC) { DOC = null; VW = null; cutAuto = true; LAY = null; layerLists(); }
    build('fresh'); selPanel();
  });
  $('pg-ly-flat').addEventListener('click', toDoc);
  $('pg-ly-open').addEventListener('click', () => { if (leaveDoc('Open GDS')) $('pg-ly-file').click(); });
  $('pg-ly-file').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (f) openGds(f); ev.target.value = ''; });
  $('pg-ly-compact').addEventListener('click', () => { if (DOC) return; const net = currentNet(); net.comps.forEach(c => { if (c.lay) setLayoutPos(c.id, null); }); scale = compactScale(net, readOpts()); build(); fitView(); draw(); });
  $('pg-ly-gds').addEventListener('click', gds);
  $('pg-ly-png').addEventListener('click', () => { if (LAY) ctx.savePng($('pg-ly-cv'), 'layout-' + (DOC ? DOC.name : circuitName() || 'circuit')); });
  $('pg-ly-fit').addEventListener('click', () => { mark = null; fitView(); draw(); });
  ['pg-ly-w', 'pg-ly-rw', 'pg-ly-r', 'pg-ly-p', 'pg-ly-gap', 'pg-ly-rwid', 'pg-ly-rsp', 'pg-ly-rb'].forEach(id => $(id).addEventListener('change', () => build()));
  ['pg-ly-vsd', 'pg-ly-vsl', 'pg-ly-vl', 'pg-ly-vss', 'pg-ly-vls'].forEach(id => $(id).addEventListener('change', variation));
  // the drawing tools
  document.querySelectorAll('#pg-ly-tools [data-tool]').forEach(b => b.addEventListener('click', () => { setTool(b.dataset.tool); $('pg-ly-cv').focus({ preventScroll: true }); }));
  ['pg-ly-layer', 'pg-ly-pw', 'pg-ly-pb', 'pg-ly-grid'].forEach(id => $(id).addEventListener('change', () => { selPanel(); draw(); }));
  $('pg-ly-undo').addEventListener('click', () => undoLay(true)); $('pg-ly-redo').addEventListener('click', () => undoLay(false));
  setTool('select');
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
  cv.addEventListener('pointerleave', () => { hover = null; if (!act) snapAt = null; draw(); });
  cv.addEventListener('mousedown', ev => { if (ev.button === 1) ev.preventDefault(); });   // the middle button pans, without the browser's own scrolling
  cv.addEventListener('keydown', key);
  cv.addEventListener('keyup', ev => { if (ev.key === ' ') spaceDown = false; });
  cv.addEventListener('blur', () => { spaceDown = false; });
  cv.addEventListener('dblclick', dblclick);
  cv.addEventListener('wheel', ev => { if (!VW) return; ev.preventDefault(); zoomAt(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)), ev.clientX, ev.clientY); }, { passive: false });
  new ResizeObserver(() => { if (!$('pg-p-lay').hidden) draw(); }).observe($('pg-ly-wrap'));
  // the side column: all layers back on, the cut tool, the cross-section's read-out and picture
  $('pg-ly-all').addEventListener('click', () => { hidden.clear(); legend(); draw(); });
  $('pg-ly-cut').addEventListener('click', () => { setCutMode(!cutMode); $('pg-ly-cv').focus({ preventScroll: true }); });
  $('pg-ly-xpng').addEventListener('click', () => { if (LAY && cut) ctx.savePng($('pg-ly-xs'), 'cross-section-' + (DOC ? DOC.name : circuitName() || 'circuit')); });
  $('pg-ly-xsolve').addEventListener('click', () => { if (xsSel && ctx.solveWaveguide) ctx.solveWaveguide({ platform: 'soi', w: xsSel[1] - xsSel[0], t: STACK.si, slab: 0 }); });
  const xs = $('pg-ly-xs');
  ['pointermove', 'pointerdown', 'pointerleave'].forEach(t => xs.addEventListener(t, xsPointer));
  new ResizeObserver(() => { if (!$('pg-p-lay').hidden) drawXs(); }).observe($('pg-ly-xswrap'));
}
