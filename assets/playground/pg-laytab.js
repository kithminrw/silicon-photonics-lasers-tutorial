// Photonics Playground: the Layout tab. The Circuits tab's netlist drawn as a chip (pg-layout.js): cells on the SiEPIC
// EBeam layers, rings of the circuit's length, routes with Euler bends and meanders, then the design-rule check and the
// layout-versus-schematic comparison of Chapter 36. Drag a cell to move it (the routes follow), R turns it, the arrow keys
// nudge it by 50 nm; GDS writes the file a foundry would take.
import { buildLayout, compactScale, LAYERS, gdsPolys, eulerUnit } from './pg-layout.js';
import { writeGds } from './pg-gds.js';
import { currentNet, setLayoutPos, setLayoutAll, circuitName } from './pg-circtab.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, LAY = null, lastKey = '', lastBare = '', scale = null, VW = null, sel = null, drag = null, pan = null, hover = null, mark = null, rafQ = false;
const hidden = new Set(['pinrec']);

function num(id, d) { const v = parseFloat($(id).value); return isFinite(v) ? v : d; }
function readOpts() {
  return { w: num('pg-ly-w', 0.5), routeW: num('pg-ly-rw', 0.5), R: Math.max(1, num('pg-ly-r', 10)), p: Math.min(1, Math.max(0, num('pg-ly-p', 0.5))), gap: Math.max(0.05, num('pg-ly-gap', 0.2)),
    rules: { width: num('pg-ly-rwid', 150) / 1000, space: num('pg-ly-rsp', 200) / 1000, bend: num('pg-ly-rb', 5) } };
}
const positions = net => { const pos = {}; net.comps.forEach(c => { if (c.lay) pos[c.id] = c.lay; }); return pos; };

// ---------------------------------------------------------------- building
function build(how) {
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
  draw(); report();
}
function stale() { const net = currentNet(); return JSON.stringify({ c: net.comps, w: net.wires, o: readOpts() }) !== lastKey; }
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
}
function itemAt(x, y) { for (let k = LAY.items.length - 1; k >= 0; k--) { const b = LAY.items[k].bbox; if (b && x >= b[0] - 0.5 && x <= b[2] + 0.5 && y >= b[1] - 0.5 && y <= b[3] + 0.5) return LAY.items[k]; } return null; }
function routeAt(x, y) { let best = null, bd = 4 / VW.s; LAY.routes.forEach(r => r.line.forEach(q => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = r; } })); return best; }

// ---------------------------------------------------------------- the reports
function report() {
  const L = LAY; if (!L) return;
  const wgLen = L.routes.reduce((s, r) => s + r.len, 0), rings = L.items.filter(it => it.kind === 'ring').length;
  $('pg-ly-status').textContent = L.items.length + ' cells' + (rings ? ' (' + rings + ' ring' + (rings > 1 ? 's' : '') + ')' : '') + ', ' + L.routes.length + ' routes with ' + wgLen.toFixed(1) + ' µm of waveguide, ' + (L.bbox[2] - L.bbox[0]).toFixed(0) + ' × ' + (L.bbox[3] - L.bbox[1]).toFixed(0) + ' µm; placed at ' + scale.toFixed(3) + ' µm per schematic unit; drawn and checked in ' + L.ms.toFixed(0) + ' ms.' + (L.notes.length ? ' ' + L.notes.join(' ') : '');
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
  const it = LAY && sel && LAY.items.find(q => q.id === sel); if (!it) { box.textContent = 'Choose a cell to move it, turn it (R), mirror it (M) or nudge it by 50 nm with the arrow keys.'; return; }
  const lab = (t, el) => { const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(t + ' ')); l.appendChild(el); box.appendChild(l); };
  const sp = document.createElement('span'); sp.className = 'pg-ed-note'; sp.textContent = it.label; box.appendChild(sp);
  ['x', 'y'].forEach(k => { const inp = document.createElement('input'); inp.type = 'number'; inp.step = '0.05'; inp.value = (+it.pl[k]).toFixed(3); inp.addEventListener('change', () => { const v = +inp.value; if (isFinite(v)) moveTo(it.id, k === 'x' ? v : it.pl.x, k === 'y' ? v : it.pl.y, $('pg-ly-follow').checked ? null : 'frozen', true); }); lab(k + ' (µm)', inp); });
  const btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pg-btn pg-small-btn'; b.textContent = t; b.addEventListener('click', f); box.appendChild(b); };
  btn('turn ↺ 90°', () => turn(it.id, 90)); btn('turn ↻', () => turn(it.id, -90)); btn('mirror', () => turn(it.id, 0, true));
  btn('back to the schematic’s place', () => { setLayoutPos(it.id, null); build(); selPanel(); });
}
function pointer(ev) {
  const cv = $('pg-ly-cv'), r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
  if (!LAY || !VW) return;
  const wx = (px - VW.ox) / VW.s, wy = (VW.oy - py) / VW.s;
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
  const it = LAY && sel && LAY.items.find(q => q.id === sel); if (!it) return;
  const step = ev.shiftKey ? 1 : 0.05, how = $('pg-ly-follow').checked ? null : 'frozen';
  const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[ev.key];
  if (mv) { ev.preventDefault(); moveTo(it.id, it.pl.x + mv[0], it.pl.y + mv[1], how, true); }
  else if (ev.key === 'r' || ev.key === 'R') { ev.preventDefault(); turn(it.id, ev.shiftKey ? -90 : 90); }
  else if (ev.key === 'm' || ev.key === 'M') { ev.preventDefault(); turn(it.id, 0, true); }
  else if (ev.key === 'Escape') { sel = null; selPanel(); draw(); }
}
function legend() {
  const ul = $('pg-ly-legend'); ul.textContent = '';
  ['si', 'heater', 'metal', 'pdop', 'ndop', 'ge', 'iii', 'devrec', 'pinrec', 'floor'].forEach(k => {
    const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'pg-chip pg-ly-layer'; b.setAttribute('aria-pressed', hidden.has(k) ? 'false' : 'true');
    const sw = document.createElement('span'); sw.className = 'pg-sw'; sw.style.background = LAYERS[k].col; b.appendChild(sw); b.appendChild(document.createTextNode(LAYERS[k].name));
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
  $('pg-ly-build').addEventListener('click', () => { sel = null; build('fresh'); selPanel(); });
  $('pg-ly-compact').addEventListener('click', () => { const net = currentNet(); net.comps.forEach(c => { if (c.lay) setLayoutPos(c.id, null); }); scale = compactScale(net, readOpts()); build(); fitView(); draw(); });
  $('pg-ly-gds').addEventListener('click', gds);
  $('pg-ly-png').addEventListener('click', () => { if (LAY) ctx.savePng($('pg-ly-cv'), 'layout-' + (circuitName() || 'circuit')); });
  $('pg-ly-fit').addEventListener('click', () => { mark = null; fitView(); draw(); });
  ['pg-ly-w', 'pg-ly-rw', 'pg-ly-r', 'pg-ly-p', 'pg-ly-gap', 'pg-ly-rwid', 'pg-ly-rsp', 'pg-ly-rb'].forEach(id => $(id).addEventListener('change', () => build()));
  const cv = $('pg-ly-cv');
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, pointer));
  cv.addEventListener('pointerleave', () => { hover = null; draw(); });
  cv.addEventListener('keydown', key);
  cv.addEventListener('dblclick', () => { mark = null; fitView(); draw(); });
  cv.addEventListener('wheel', ev => {
    if (!VW) return; ev.preventDefault();
    const r = cv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, f = Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015));
    VW.ox = px - (px - VW.ox) * f; VW.oy = py - (py - VW.oy) * f; VW.s *= f; draw();
  }, { passive: false });
  new ResizeObserver(() => { if (!$('pg-p-lay').hidden) draw(); }).observe($('pg-ly-wrap'));
}
