// Photonics Playground: the layout editor of the FDTD tab. Draw and change the device with the mouse on a transparent
// canvas over the field: waveguides (paths), boxes, rings, disks, ports and the source; move them, drag their handles,
// add points to paths and polygons (double-click on an edge), with snapping, undo and a panel of exact numbers. The
// first change turns a preset into a custom scene; every change is applied when the mouse is let go.
import { compileShape } from './pg-core.js';

const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const r4 = v => Math.round(v * 1e4) / 1e4;
const HANDLE = 5, HIT = 7;
let ctx = null, on = false, tool = 'select', cur = null, sel = null, drag = null, draft = null, undo = [], redo = [], hoverH = null;
// sel: { kind: 'st' | 'port' | 'src', i } and for a vertex sel.v

export function editorActive() { return on; }

// ---------------------------------------------------------------- geometry and transforms
function geo() {
  // the scene changed from outside (a preset, the JSON panel, a GDS import, undo in the URL): edit that from now on
  if (cur && !drag && !draft && JSON.stringify(ctx.geometry()) !== undo.base) { cur = null; sel = null; undo = []; undo.base = null; redo = []; }
  return cur || ctx.geometry();
}
function T() {
  const v = ctx.view(); if (!v) return null;
  return { X: x => v.x0 + (x / v.d + v.P) * v.sc, Y: y => v.y0 + v.bh - (y / v.d + v.P) * v.sc, x: X => ((X - v.x0) / v.sc - v.P) * v.d, y: Y => ((v.y0 + v.bh - Y) / v.sc - v.P) * v.d, s: v.sc / v.d };
}
function snapStep() { const s = +$('pg-ed-snap').value; return s > 0 ? s : 0; }
function snap(v) { const s = snapStep(); return s ? Math.round(v / s) * s : v; }
function pt(ev) { const r = $('pg-edit').getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
function matOf(g) {   // new structures take the material of the first one
  const s0 = g.structures[0];
  if (s0) { const m = {}; if (s0.material !== undefined) m.material = s0.material; else m.n = s0.n; return m; }
  return { n: ctx.state.core };
}
// start editing a copy of the scene (a preset becomes a custom scene at the first change)
function begin() { geo(); if (!cur) { cur = clone(ctx.geometry()); undo.base = JSON.stringify(cur); } return cur; }
function commit() {
  if (!cur) return;
  const s = JSON.stringify(cur);
  if (!undo.length || undo[undo.length - 1].after !== s) { undo.push({ before: undo.base, after: s }); }
  redo = [];
  ctx.commit(clone(cur));
  undo.base = s;
  props(); draw();
}

// ---------------------------------------------------------------- hit tests
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function planeEnds(o, t) {   // a port or the source as a segment in pixels
  const c = o.center, h = (+o.span || 2) / 2;
  return o.normal === 'y' ? [t.X(c[0] - h), t.Y(c[1]), t.X(c[0] + h), t.Y(c[1])] : [t.X(c[0]), t.Y(c[1] - h), t.X(c[0]), t.Y(c[1] + h)];
}
function handles(item, t) {   // [{ x, y, h: name }] in pixels
  const g = geo(), out = [];
  if (!item) return out;
  if (item.kind === 'st') {
    const s = g.structures[item.i];
    if (s.type === 'box') { const [cx, cy] = s.center, [w, h] = s.size; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => out.push({ x: t.X(cx + a * w / 2), y: t.Y(cy + b * h / 2), h: 'c' + k })); }
    else if (s.type === 'disk') out.push({ x: t.X(s.center[0] + s.radius), y: t.Y(s.center[1]), h: 'r' });
    else if (s.type === 'ring' || s.type === 'arc') {
      const a = s.type === 'arc' ? (s.start + s.end) / 2 * Math.PI / 180 : 0, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ x: t.X(s.center[0] + (s.radius + s.width / 2) * ca), y: t.Y(s.center[1] + (s.radius + s.width / 2) * sa), h: 'ro' });
      out.push({ x: t.X(s.center[0] + (s.radius - s.width / 2) * ca), y: t.Y(s.center[1] + (s.radius - s.width / 2) * sa), h: 'ri' });
      if (s.type === 'arc') ['start', 'end'].forEach(k => { const b = s[k] * Math.PI / 180; out.push({ x: t.X(s.center[0] + s.radius * Math.cos(b)), y: t.Y(s.center[1] + s.radius * Math.sin(b)), h: k }); });
    } else if (s.type === 'polygon' || s.type === 'path') s.points.forEach((p, k) => out.push({ x: t.X(p[0]), y: t.Y(p[1]), h: 'v' + k }));
    else if (s.type === 'sbend') { const e = sbEnd(s); out.push({ x: t.X(e[0]), y: t.Y(e[1]), h: 'sb' }); }
  } else {
    const o = item.kind === 'src' ? g.source : g.ports[item.i], e = planeEnds(o, t);
    out.push({ x: e[0], y: e[1], h: 'e0' }, { x: e[2], y: e[3], h: 'e1' });
  }
  return out;
}
function sbEnd(s) { return s.axis === 'y' ? [s.start[0] + s.offset, s.start[1] + s.length] : [s.start[0] + s.length, s.start[1] + s.offset]; }
function sbCentre(s, n) {   // the centre line of a cosine S-bend, n + 1 points
  const out = [];
  for (let k = 0; k <= n; k++) { const t = k / n, u = s.length * t, v = s.offset * 0.5 * (1 - Math.cos(Math.PI * t)); out.push(s.axis === 'y' ? [s.start[0] + v, s.start[1] + u] : [s.start[0] + u, s.start[1] + v]); }
  return out;
}
// move anything by dx, dy from its original o
function shifted(it, o, dx, dy) {
  if (o.points) it.points = o.points.map(q => [r4(q[0] + dx), r4(q[1] + dy)]);
  else if (o.start) it.start = [r4(o.start[0] + dx), r4(o.start[1] + dy)];
  else it.center = [r4(o.center[0] + dx), r4(o.center[1] + dy)];
}
function hitHandle(p, t) { for (const h of handles(sel, t)) if (Math.abs(h.x - p[0]) <= HIT && Math.abs(h.y - p[1]) <= HIT) return h.h; return null; }
function hitItem(p, t) {
  const g = geo();
  if (g.source) { const e = planeEnds(g.source, t); if (segDist(p[0], p[1], ...e) < HIT) return { kind: 'src', i: 0 }; }
  for (let i = g.ports.length - 1; i >= 0; i--) { const e = planeEnds(g.ports[i], t); if (segDist(p[0], p[1], ...e) < HIT) return { kind: 'port', i }; }
  const x = t.x(p[0]), y = t.y(p[1]), tol = HIT / t.s;
  for (let i = g.structures.length - 1; i >= 0; i--) {
    const s = g.structures[i];
    try {
      const sh = compileShape(s);
      if (sh.inside(x, y)) return { kind: 'st', i };
      if (s.type === 'path' && s.points.some((q, k) => k && segDist(x, y, s.points[k - 1][0], s.points[k - 1][1], q[0], q[1]) < s.width / 2 + tol)) return { kind: 'st', i };
    } catch (e) { /* a broken shape: skip */ }
  }
  return null;
}
// the edge of a path or polygon under the pointer, for inserting a point
function hitEdge(p, t) {
  if (!sel || sel.kind !== 'st') return -1;
  const s = geo().structures[sel.i]; if (s.type !== 'path' && s.type !== 'polygon') return -1;
  const P = s.points, n = P.length, m = s.type === 'polygon' ? n : n - 1;
  for (let k = 0; k < m; k++) { const a = P[k], b = P[(k + 1) % n]; if (segDist(p[0], p[1], t.X(a[0]), t.Y(a[1]), t.X(b[0]), t.Y(b[1])) < HIT) return k; }
  return -1;
}

// ---------------------------------------------------------------- pointer
function down(ev) {
  const t = T(); if (!t) return;
  $('pg-edit').focus({ preventScroll: true });
  const p = pt(ev), x = snap(t.x(p[0])), y = snap(t.y(p[1]));
  if (ev.button === 2) { if (draft && draft.type === 'path') finishPath(); return; }
  if (tool === 'select') {
    const h = sel && hitHandle(p, t);
    if (h) { begin(); drag = { mode: 'handle', h, x0: t.x(p[0]), y0: t.y(p[1]), orig: clone(itemOf(sel)) }; if (h[0] === 'v') sel.v = +h.slice(1); }
    else {
      const it = hitItem(p, t); sel = it;
      if (it) { begin(); drag = { mode: 'move', x0: t.x(p[0]), y0: t.y(p[1]), orig: clone(itemOf(it)) }; }
      props();
    }
  } else if (tool === 'path') {
    if (!draft) draft = { type: 'path', points: [[x, y]], width: +$('pg-ed-w').value || 0.5 };
    else { const last = draft.points[draft.points.length - 1]; if (Math.hypot(last[0] - x, last[1] - y) > 1e-6) draft.points.push(ortho(last, [x, y], ev)); }
  } else if (tool === 'box' || tool === 'disk' || tool === 'ring') draft = { type: tool, a: [x, y], b: [x, y] };
  else if (tool === 'port') addPort(x, y);
  $('pg-edit').setPointerCapture(ev.pointerId);
  draw();
}
// with Shift held a new path segment runs along x or y
function ortho(a, b, ev) { if (!ev.shiftKey) return b; return Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? [b[0], a[1]] : [a[0], b[1]]; }
function move(ev) {
  const t = T(); if (!t) return;
  const p = pt(ev), xr = t.x(p[0]), yr = t.y(p[1]);
  if (drag && sel) {
    const dx = snap(xr - drag.x0), dy = snap(yr - drag.y0), it = itemOf(sel), o = drag.orig;
    if (drag.mode === 'move') shifted(it, o, dx, dy);
    else dragHandle(it, o, drag.h, snap(xr), snap(yr), xr, yr);
    draw(); props(true);
    return;
  }
  if (draft && draft.type === 'path') { draft.hover = ortho(draft.points[draft.points.length - 1], [snap(xr), snap(yr)], ev); draw(); return; }
  if (draft) { draft.b = [snap(xr), snap(yr)]; draw(); return; }
  if (tool === 'select') {
    const h = sel && hitHandle(p, t), it = h ? null : hitItem(p, t);
    $('pg-edit').style.cursor = h ? 'crosshair' : it ? 'move' : 'default';
    if (h !== hoverH) { hoverH = h; draw(); }
  } else $('pg-edit').style.cursor = 'crosshair';
}
function up() {
  if (drag) { drag = null; if (sel) commit(); else draw(); return; }
  if (draft && draft.type !== 'path') {
    const [ax, ay] = draft.a, [bx, by] = draft.b, g = begin(), m = matOf(g), w = +$('pg-ed-w').value || 0.5;
    let s = null;
    if (draft.type === 'box' && Math.abs(bx - ax) > 1e-6 && Math.abs(by - ay) > 1e-6) s = Object.assign({ type: 'box', center: [r4((ax + bx) / 2), r4((ay + by) / 2)], size: [r4(Math.abs(bx - ax)), r4(Math.abs(by - ay))] }, m);
    const R = Math.hypot(bx - ax, by - ay);
    if (draft.type === 'disk' && R > 1e-6) s = Object.assign({ type: 'disk', center: [ax, ay], radius: r4(R) }, m);
    if (draft.type === 'ring' && R > w / 2) s = Object.assign({ type: 'ring', center: [ax, ay], radius: r4(R), width: w }, m);
    draft = null;
    if (s) { g.structures.push(s); sel = { kind: 'st', i: g.structures.length - 1 }; setTool('select'); commit(); } else { draw(); }
  }
}
function dbl(ev) {
  const t = T(); if (!t) return;
  if (draft && draft.type === 'path') { finishPath(); return; }
  const k = hitEdge(pt(ev), t);
  if (k >= 0) {
    const g = begin(), s = g.structures[sel.i], p = pt(ev);
    s.points.splice(k + 1, 0, [r4(snap(t.x(p[0]))), r4(snap(t.y(p[1])))]); sel.v = k + 1; commit();
  }
}
function finishPath() {
  const d = draft; draft = null;
  if (d && d.points.length >= 2) {
    const g = begin(); g.structures.push(Object.assign({ type: 'path', points: d.points.map(q => [r4(q[0]), r4(q[1])]), width: d.width }, matOf(g)));
    sel = { kind: 'st', i: g.structures.length - 1 }; commit();
  }
  draw();
}
function dragHandle(it, o, h, x, y, xr, yr) {
  if (h[0] === 'v') { it.points[+h.slice(1)] = [r4(x), r4(y)]; return; }
  if (h === 'sb') {
    if (it.axis === 'y') { it.length = r4(Math.max(0.05, y - o.start[1])); it.offset = r4(x - o.start[0]); } else { it.length = r4(Math.max(0.05, x - o.start[0])); it.offset = r4(y - o.start[1]); }
    return;
  }
  if (h[0] === 'e') {   // a port's or the source's end: its span, symmetric about the centre
    const c = o.center, half = o.normal === 'y' ? Math.abs(x - c[0]) : Math.abs(y - c[1]); it.span = r4(Math.max(0.1, 2 * snap(half))); return;
  }
  if (it.type === 'box') {
    const k = +h.slice(1), sx = k === 0 || k === 3 ? -1 : 1, sy = k < 2 ? -1 : 1;
    const fx = o.center[0] - sx * o.size[0] / 2, fy = o.center[1] - sy * o.size[1] / 2;   // the opposite corner stays
    it.center = [r4((fx + x) / 2), r4((fy + y) / 2)]; it.size = [r4(Math.max(0.01, Math.abs(x - fx))), r4(Math.max(0.01, Math.abs(y - fy)))]; return;
  }
  const R = Math.hypot(xr - o.center[0], yr - o.center[1]);
  if (h === 'r') it.radius = r4(Math.max(0.01, snap(R)));
  else if (h === 'ro' || h === 'ri') {
    const ro = h === 'ro' ? snap(R) : o.radius + o.width / 2, ri = h === 'ri' ? snap(R) : o.radius - o.width / 2;
    if (ro > ri + 0.01) { it.radius = r4((ro + ri) / 2); it.width = r4(ro - ri); }
  } else if (h === 'start' || h === 'end') it[h] = Math.round(Math.atan2(yr - o.center[1], xr - o.center[0]) * 180 / Math.PI);
}
function addPort(x, y) {
  const g = begin(), [Lx, Ly] = g.size, dl = [x, Lx - x, y, Ly - y], k = dl.indexOf(Math.min(...dl));
  let n = g.ports.length + 1; while (g.ports.some(p => p.name === 'p' + n)) n++;
  g.ports.push({ name: 'p' + n, center: [r4(x), r4(y)], normal: k < 2 ? 'x' : 'y', dir: k === 0 || k === 2 ? '-' : '+', span: 1.8 });
  sel = { kind: 'port', i: g.ports.length - 1 }; setTool('select'); commit();
}
function itemOf(it) { const g = geo(); return it.kind === 'st' ? g.structures[it.i] : it.kind === 'src' ? g.source : g.ports[it.i]; }

function del() {
  if (!sel) return;
  const g = begin();
  if (sel.kind === 'st') {
    const s = g.structures[sel.i];
    if (sel.v != null && (s.type === 'polygon' ? s.points.length > 3 : s.type === 'path' ? s.points.length > 2 : false)) { s.points.splice(sel.v, 1); sel.v = null; }
    else { g.structures.splice(sel.i, 1); sel = null; }
  } else if (sel.kind === 'port') {
    if (g.ports.length <= 1) { ctx.toast('A scene needs at least one port.'); return; }
    const name = g.ports[sel.i].name; g.ports.splice(sel.i, 1); sel = null;
    if (g.source && g.source.port === name) g.source.port = g.ports[0].name;
  } else { ctx.toast('The source can be moved but not deleted.'); return; }
  commit();
}
function nudge(dx, dy) {
  if (!sel) return;
  const g = begin(), it = itemOf(sel), s = snapStep() || 0.01;
  if (sel.v != null) { const q = it.points[sel.v]; it.points[sel.v] = [r4(q[0] + dx * s), r4(q[1] + dy * s)]; }
  else shifted(it, clone(it), dx * s, dy * s);
  commit();
  void g;
}
function key(ev) {
  if (!on) return;
  const k = ev.key, mod = ev.ctrlKey || ev.metaKey;
  if (mod && (k === 'z' || k === 'Z')) { ev.preventDefault(); ev.shiftKey ? doRedo() : doUndo(); return; }
  if (mod && (k === 'y' || k === 'Y')) { ev.preventDefault(); doRedo(); return; }
  if (k === 'Escape') { if (draft) { draft = null; } else { sel = null; props(); } draw(); return; }
  if (k === 'Enter' && draft && draft.type === 'path') { ev.preventDefault(); finishPath(); return; }
  if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); del(); return; }
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  if (arrows[k] && sel) { ev.preventDefault(); nudge(...arrows[k]); }
}
function doUndo() {
  const u = undo.pop(); if (!u) return;
  redo.push(u); const keep = undo; cur = JSON.parse(u.before); keep.base = u.before; sel = null; ctx.commit(clone(cur)); undo = keep; props(); draw();
}
function doRedo() {
  const u = redo.pop(); if (!u) return;
  undo.push(u); cur = JSON.parse(u.after); undo.base = u.after; sel = null; ctx.commit(clone(cur)); props(); draw();
}

// ---------------------------------------------------------------- drawing
export function editorDraw() { if (on) draw(); }
function draw() {
  const cv = $('pg-edit'); if (!cv || !on) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const t = T(); if (!t) return;
  const G = geo();
  // the region's edge and the snapping grid near the pointer would be noise: just the region
  g.strokeStyle = 'rgba(140, 196, 242, 0.5)'; g.setLineDash([2, 3]); g.strokeRect(t.X(0), t.Y(G.size[1]), t.X(G.size[0]) - t.X(0), t.Y(0) - t.Y(G.size[1])); g.setLineDash([]);
  G.structures.forEach((s, i) => outline(g, s, t, sel && sel.kind === 'st' && sel.i === i));
  const plane = (o, col, isSel, label) => {
    const e = planeEnds(o, t); g.strokeStyle = col; g.lineWidth = isSel ? 3 : 2; g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(e[2], e[3]); g.stroke(); g.lineWidth = 1;
    // an arrow along the direction (outward for a port, the launch direction for the source)
    const cx = (e[0] + e[2]) / 2, cy = (e[1] + e[3]) / 2, sgn = o.dir === '-' ? -1 : 1, ax = o.normal === 'y' ? 0 : sgn * 14, ay = o.normal === 'y' ? -sgn * 14 : 0;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ax, cy + ay); g.stroke();
    g.beginPath(); g.moveTo(cx + ax, cy + ay); g.lineTo(cx + ax * 0.6 - ay * 0.3, cy + ay * 0.6 + ax * 0.3); g.lineTo(cx + ax * 0.6 + ay * 0.3, cy + ay * 0.6 - ax * 0.3); g.closePath(); g.fillStyle = col; g.fill();
    if (label) { g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = col; g.textAlign = 'left'; g.fillText(label, e[2] + 4, e[3] - 4); }
  };
  G.ports.forEach((o, i) => plane(o, sel && sel.kind === 'port' && sel.i === i ? '#ffffff' : 'rgba(255, 255, 255, 0.7)', sel && sel.kind === 'port' && sel.i === i, ''));
  if (G.source) plane(G.source, '#f0b84a', sel && sel.kind === 'src', '');
  handles(sel, t).forEach(h => {
    const active = (sel.v != null && h.h === 'v' + sel.v) || h.h === hoverH;
    g.fillStyle = active ? '#f0b84a' : '#ffffff'; g.strokeStyle = '#0a0f1c'; g.lineWidth = 1.5;
    g.fillRect(h.x - HANDLE, h.y - HANDLE, 2 * HANDLE, 2 * HANDLE); g.strokeRect(h.x - HANDLE, h.y - HANDLE, 2 * HANDLE, 2 * HANDLE); g.lineWidth = 1;
  });
  if (draft) {
    g.strokeStyle = '#f0b84a'; g.fillStyle = 'rgba(240, 184, 74, 0.18)'; g.setLineDash([4, 3]);
    if (draft.type === 'path') {
      const pts = draft.points.concat(draft.hover ? [draft.hover] : []);
      g.lineWidth = Math.max(1, draft.width * t.s); g.strokeStyle = 'rgba(240, 184, 74, 0.35)'; g.setLineDash([]); g.lineJoin = 'round';
      g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(t.X(q[0]), t.Y(q[1])) : g.moveTo(t.X(q[0]), t.Y(q[1]))); g.stroke();
      g.lineWidth = 1; g.strokeStyle = '#f0b84a'; g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(t.X(q[0]), t.Y(q[1])) : g.moveTo(t.X(q[0]), t.Y(q[1]))); g.stroke();
    } else if (draft.type === 'box') { const x = t.X(Math.min(draft.a[0], draft.b[0])), y = t.Y(Math.max(draft.a[1], draft.b[1])); g.fillRect(x, y, Math.abs(t.X(draft.b[0]) - t.X(draft.a[0])), Math.abs(t.Y(draft.b[1]) - t.Y(draft.a[1]))); g.strokeRect(x, y, Math.abs(t.X(draft.b[0]) - t.X(draft.a[0])), Math.abs(t.Y(draft.b[1]) - t.Y(draft.a[1]))); }
    else { const R = Math.hypot(draft.b[0] - draft.a[0], draft.b[1] - draft.a[1]) * t.s; g.beginPath(); g.arc(t.X(draft.a[0]), t.Y(draft.a[1]), R, 0, 2 * Math.PI); g.fill(); g.stroke(); }
    g.setLineDash([]);
  }
}
function outline(g, s, t, isSel) {
  g.strokeStyle = isSel ? '#ffffff' : 'rgba(140, 196, 242, 0.85)'; g.lineWidth = isSel ? 2 : 1.2; g.fillStyle = isSel ? 'rgba(255, 255, 255, 0.08)' : 'transparent';
  g.beginPath();
  if (s.type === 'box') { const [cx, cy] = s.center, [w, h] = s.size; g.rect(t.X(cx - w / 2), t.Y(cy + h / 2), w * t.s, h * t.s); }
  else if (s.type === 'disk') g.arc(t.X(s.center[0]), t.Y(s.center[1]), s.radius * t.s, 0, 2 * Math.PI);
  else if (s.type === 'ring') { g.arc(t.X(s.center[0]), t.Y(s.center[1]), (s.radius + s.width / 2) * t.s, 0, 2 * Math.PI); g.moveTo(t.X(s.center[0]) + (s.radius - s.width / 2) * t.s, t.Y(s.center[1])); g.arc(t.X(s.center[0]), t.Y(s.center[1]), Math.max(0, s.radius - s.width / 2) * t.s, 0, 2 * Math.PI); }
  else if (s.type === 'arc') {
    const a0 = -s.start * Math.PI / 180, a1 = -s.end * Math.PI / 180, cx = t.X(s.center[0]), cy = t.Y(s.center[1]);
    g.arc(cx, cy, (s.radius + s.width / 2) * t.s, a0, a1, true); g.arc(cx, cy, Math.max(0, s.radius - s.width / 2) * t.s, a1, a0, false); g.closePath();
  } else if (s.type === 'polygon') { s.points.forEach((q, k) => k ? g.lineTo(t.X(q[0]), t.Y(q[1])) : g.moveTo(t.X(q[0]), t.Y(q[1]))); g.closePath(); }
  else if (s.type === 'path' || s.type === 'sbend') {
    const pts = s.type === 'path' ? s.points : sbCentre(s, 40);
    g.save(); g.lineWidth = Math.max(1, s.width * t.s); g.lineJoin = 'round'; g.strokeStyle = isSel ? 'rgba(255, 255, 255, 0.16)' : 'rgba(140, 196, 242, 0.14)';
    pts.forEach((q, k) => k ? g.lineTo(t.X(q[0]), t.Y(q[1])) : g.moveTo(t.X(q[0]), t.Y(q[1]))); g.stroke(); g.restore();
    g.beginPath(); g.setLineDash([3, 3]); pts.forEach((q, k) => k ? g.lineTo(t.X(q[0]), t.Y(q[1])) : g.moveTo(t.X(q[0]), t.Y(q[1]))); g.stroke(); g.setLineDash([]);
    return;
  }
  else { try { const bb = compileShape(s).bb; g.setLineDash([2, 2]); g.rect(t.X(bb[0]), t.Y(bb[3]), (bb[2] - bb[0]) * t.s, (bb[3] - bb[1]) * t.s); } catch (e) { /* skip */ } }
  g.fill(); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
}

// ---------------------------------------------------------------- the panel of numbers
const FIELDS = {
  box: [['center', 0, 'x (µm)'], ['center', 1, 'y (µm)'], ['size', 0, 'width (µm)'], ['size', 1, 'height (µm)']],
  disk: [['center', 0, 'x (µm)'], ['center', 1, 'y (µm)'], ['radius', null, 'radius (µm)']],
  ring: [['center', 0, 'x (µm)'], ['center', 1, 'y (µm)'], ['radius', null, 'radius (µm)'], ['width', null, 'width (µm)']],
  arc: [['center', 0, 'x (µm)'], ['center', 1, 'y (µm)'], ['radius', null, 'radius (µm)'], ['width', null, 'width (µm)'], ['start', null, 'from (°)'], ['end', null, 'to (°)']],
  path: [['width', null, 'width (µm)']],
  polygon: [],
  sbend: [['start', 0, 'x (µm)'], ['start', 1, 'y (µm)'], ['length', null, 'length (µm)'], ['offset', null, 'offset (µm)'], ['width', null, 'width (µm)']],
  plane: [['center', 0, 'x (µm)'], ['center', 1, 'y (µm)'], ['span', null, 'span (µm)']]
};
function props(light) {
  const box = $('pg-ed-props'); if (!box) return;
  box.hidden = !on; if (!on) return;
  const g = geo();
  if (light && drag) { box.querySelectorAll('input[data-k]').forEach(inp => { const it = itemOf(sel), k = inp.dataset.k, j = inp.dataset.j; const v = j === '' ? it[k] : it[k][+j]; if (document.activeElement !== inp) inp.value = v; }); return; }
  box.textContent = '';
  // what to edit: a list of everything, so the panel works without the mouse too
  const pick = document.createElement('select'); pick.setAttribute('aria-label', 'Item to edit'); pick.id = 'pg-ed-pick';
  const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; pick.appendChild(o); };
  opt('', 'the region'); g.structures.forEach((s, i) => opt('st:' + i, (i + 1) + ': ' + s.type)); opt('src:0', 'the source'); g.ports.forEach((p, i) => opt('port:' + i, 'port ' + p.name));
  pick.value = sel ? sel.kind + ':' + sel.i : '';
  pick.addEventListener('change', () => { const v = pick.value; sel = v ? { kind: v.split(':')[0], i: +v.split(':')[1] } : null; props(); draw(); });
  const lab = document.createElement('label'); lab.className = 'pg-ed-f'; lab.appendChild(document.createTextNode('edit ')); lab.appendChild(pick); box.appendChild(lab);
  const num = (label, get, set, step) => {
    const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(label + ' '));
    const inp = document.createElement('input'); inp.type = 'number'; inp.step = step || 'any'; inp.value = get();
    inp.addEventListener('change', () => { const v = +inp.value; if (!isFinite(v)) return; begin(); set(v); commit(); });
    l.appendChild(inp); box.appendChild(l); return inp;
  };
  const choice = (label, opts, get, set) => {
    const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(label + ' '));
    const s = document.createElement('select'); opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); }); s.value = get();
    s.addEventListener('change', () => { begin(); set(s.value); commit(); }); l.appendChild(s); box.appendChild(l);
  };
  if (!sel) {
    num('width (µm)', () => g.size[0], v => { if (v > 0.5) cur.size = [r4(v), cur.size[1]]; }, 0.1);
    num('height (µm)', () => g.size[1], v => { if (v > 0.5) cur.size = [cur.size[0], r4(v)]; }, 0.1);
    if (typeof g.background === 'number') num('background n', () => g.background, v => { if (v >= 1) cur.background = v; }, 0.001);
    return;
  }
  const it = itemOf(sel); if (!it) { sel = null; props(); return; }
  const list = sel.kind === 'st' ? FIELDS[it.type] || [] : FIELDS.plane;
  list.forEach(([k, j, label]) => {
    const inp = num(label, () => j == null ? it[k] : it[k][j], v => { const o = itemOf(sel); if (j == null) o[k] = v; else { o[k] = o[k].slice(); o[k][j] = v; } }, 0.01);
    inp.dataset.k = k; inp.dataset.j = j == null ? '' : j;
  });
  if (sel.kind === 'st') {
    if (it.material !== undefined && typeof it.material === 'string') { const p = document.createElement('span'); p.className = 'pg-ed-note'; p.textContent = 'material ' + it.material; box.appendChild(p); }
    else if (it.n !== undefined) num('n', () => it.n, v => { if (v >= 1) itemOf(sel).n = v; }, 0.001);
    if (it.points) { const p = document.createElement('span'); p.className = 'pg-ed-note'; p.textContent = it.points.length + ' points: drag them; double-click an edge to add one; Delete removes the chosen one'; box.appendChild(p); }
  } else {
    choice('normal', [['x', 'x'], ['y', 'y']], () => it.normal === 'y' ? 'y' : 'x', v => { itemOf(sel).normal = v; });
    choice('direction', [['+', '+'], ['-', '−']], () => it.dir === '-' ? '-' : '+', v => { itemOf(sel).dir = v; });
    if (sel.kind === 'port') {
      const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode('name '));
      const inp = document.createElement('input'); inp.type = 'text'; inp.value = it.name; inp.size = 8;
      inp.addEventListener('change', () => { const v = inp.value.trim(); if (!v || cur && cur.ports.some((p, i) => i !== sel.i && p.name === v)) { inp.value = it.name; return; } begin(); const old = cur.ports[sel.i].name; cur.ports[sel.i].name = v; if (cur.source && cur.source.port === old) cur.source.port = v; commit(); });
      l.appendChild(inp); box.appendChild(l);
    } else choice('its port', g.ports.map(p => [p.name, p.name]), () => it.port || g.ports[0].name, v => { itemOf(sel).port = v; });
  }
}

function setTool(t) {
  tool = t; draft = null;
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t ? 'true' : 'false'));
  const help = { select: 'Click to choose; drag to move; drag the white squares to reshape. Double-click an edge of a path or polygon to add a point. Arrows nudge, Delete removes, Ctrl+Z undoes.',
    path: 'Click to place the points of a waveguide (Shift keeps it straight along x or y); double-click, Enter or right-click to finish.',
    box: 'Drag out a box.', disk: 'Drag from the centre out to the radius.', ring: 'Drag from the centre out to the radius; the width is the one beside.',
    port: 'Click where a port goes: it faces the nearest edge of the region.' }[t];
  $('pg-ed-help').textContent = help;
  draw();
}

export function setEditing(v) {
  on = !!v;
  $('pg-edit').hidden = !on; $('pg-edit-bar').hidden = !on; $('pg-ed-props').hidden = !on;
  $('pg-ed-toggle').setAttribute('aria-pressed', on ? 'true' : 'false');
  $('pg-ed-toggle').textContent = on ? 'Done editing' : 'Edit layout';
  if (on) { cur = null; sel = null; undo = []; undo.base = null; redo = []; setTool('select'); }
  else { draft = null; drag = null; }
  props(); draw();
}
export function initEditor(context) {
  ctx = context;
  const cv = $('pg-edit');
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; draft = null; draw(); });
  cv.addEventListener('dblclick', dbl); cv.addEventListener('contextmenu', ev => ev.preventDefault());
  cv.addEventListener('keydown', key);
  $('pg-ed-toggle').addEventListener('click', () => setEditing(!on));
  document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $('pg-ed-undo').addEventListener('click', doUndo); $('pg-ed-redo').addEventListener('click', doRedo); $('pg-ed-del').addEventListener('click', del);
  new ResizeObserver(() => draw()).observe(cv);
}
