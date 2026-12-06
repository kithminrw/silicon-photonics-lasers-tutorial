// Photonics Playground: the shapes drawn by hand in the Layout tab. Boxes, polygons, paths (waveguides, with Euler bends
// at their corners if asked) and labels, on the layers of pg-layout.js or on any other GDS layer an opened file has.
// A shape is a plain object { id, kind, layer, pts, w, bend, text } that an edit replaces rather than changes, so that a
// drawing's history can keep whole drawings cheaply and the outlines worked out for one stay right. Pure geometry, no
// page. Lengths in µm (rounded to the 1 nm of a GDS database unit), y up.
import { LAYERS, eulerLine, eulerUnit, minWidth } from './pg-layout.js';

export const KINDS = { box: 'box', poly: 'polygon', path: 'path', text: 'label' };
const BYGDS = new Map(Object.entries(LAYERS).map(([k, v]) => [v.gds.join('/'), k]));
const PAL = ['#9bd17a', '#c79bf2', '#f2a65a', '#5ac8d8', '#e3d26f', '#f28fb1', '#8fa8f2', '#b8c97a'];
// a layer is one of LAYERS' names, or "layer/datatype" for any other
export const layerOfGds = key => BYGDS.get(key) || key;
export function layerInfo(k) {
  if (LAYERS[k]) return LAYERS[k];
  const m = /^(\d+)\/(\d+)$/.exec(k); let h = 7; for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { gds: m ? [+m[1], +m[2]] : [0, 0], name: String(k), col: PAL[h % PAL.length] };
}
const r3 = v => Math.round(v * 1000) / 1000;
export const round = q => [r3(q[0]), r3(q[1])];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = v => Math.hypot(v[0], v[1]), unit = v => { const d = len(v) || 1; return [v[0] / d, v[1] / d]; };
export const describe = f => KINDS[f.kind] + ' ' + f.id;

// ---------------------------------------------------------------- making and changing
// a box keeps its lower-left corner first; every point lands on the 1 nm grid
export function withPts(f, pts) {
  const g = Object.assign({}, f, { pts: pts.map(round) });
  if (g.kind === 'box') { const [a, b] = g.pts; g.pts = [[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])]]; }
  return g;
}
export const moved = (f, dx, dy) => withPts(f, f.pts.map(q => [q[0] + dx, q[1] + dy]));
// fresh ids for a drawing: s1, s2, … that it does not use yet
export function idMaker(list) {
  const have = new Set(list.map(f => f.id)); let k = list.length;
  return () => { do k++; while (have.has('s' + k)); have.add('s' + k); return 's' + k; };
}
// the points a shape is reshaped by: a box's four corners, a polygon's corners, a path's centre-line points, a label's place
export const handles = f => f.kind === 'box' ? polyOf(f) : f.pts;
export function setHandle(f, i, q) {
  if (f.kind === 'box') { const c = polyOf(f); return withPts(f, [q, c[(i + 2) % 4]]); }
  const pts = f.pts.slice(); pts[i] = q; return withPts(f, pts);
}
export function insertAfter(f, i, q) { const pts = f.pts.slice(); pts.splice(i + 1, 0, q); return withPts(f, pts); }
export function removeAt(f, i) {
  if (f.kind === 'box' || f.kind === 'text' || f.pts.length <= (f.kind === 'poly' ? 3 : 2)) return null;
  const pts = f.pts.slice(); pts.splice(i, 1); return withPts(f, pts);
}

// ---------------------------------------------------------------- outlines
// a path's centre line without repeated points or points along a straight
function simplify(pts) {
  const out = [];
  pts.forEach(q => { if (!out.length || len(sub(q, out[out.length - 1])) > 1e-6) out.push(q); });
  for (let i = out.length - 2; i >= 1; i--) {
    const a = sub(out[i], out[i - 1]), b = sub(out[i + 1], out[i]);
    if (Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-9 * len(a) * len(b) && a[0] * b[0] + a[1] * b[1] > 0) out.splice(i, 1);
  }
  return out;
}
// Euler bends of footprint R fit a path whose corners are all 90° and whose straights leave room for them: R at
// each end, 2R between two corners (each bend starts R before its corner and ends R after it)
export function bendFits(f) {
  if (f.kind !== 'path' || !(f.bend > 0)) return true;
  const c = simplify(f.pts), R = f.bend; if (c.length < 3) return true;
  for (let i = 1; i < c.length; i++) {
    if (len(sub(c[i], c[i - 1])) < (i === 1 || i === c.length - 1 ? 1 : 2) * R - 1e-6) return false;
    if (i < c.length - 1) { const a = sub(c[i], c[i - 1]), b = sub(c[i + 1], c[i]); if (Math.abs(a[0] * b[0] + a[1] * b[1]) > 1e-6 * len(a) * len(b)) return false; }
  }
  return true;
}
// the centre line as drawn: with the bends where they fit, else with the corners as clicked
export function lineOf(f, p) {
  const c = simplify(f.pts);
  return f.bend > 0 && c.length > 2 && bendFits(f) ? eulerLine(c, f.bend, p) : c;
}
// a centre line as a band of width w, mitred at its corners (a miter at most four half-widths long)
function outline(line, w) {
  const n = line.length, hw = w / 2, L = [], R = [];
  if (n < 2) return [];
  for (let i = 0; i < n; i++) {
    const d1 = i > 0 ? unit(sub(line[i], line[i - 1])) : null, d2 = i < n - 1 ? unit(sub(line[i + 1], line[i])) : null;
    const a = d1 || d2, b = d2 || d1, n1 = [-a[1], a[0]], n2 = [-b[1], b[0]];
    let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = len(m);
    m = ml < 1e-9 ? n1 : [m[0] / ml, m[1] / ml];
    const k = hw / Math.max(0.25, m[0] * n1[0] + m[1] * n1[1]);
    L.push([line[i][0] + m[0] * k, line[i][1] + m[1] * k]); R.push([line[i][0] - m[0] * k, line[i][1] - m[1] * k]);
  }
  return L.concat(R.reverse());
}
// a shape's outline (p: the Euler bends' share, as the layout's routes use) and its bounding box, kept with the shape
const CACHE = new WeakMap();
function cached(f, p) {
  let c = CACHE.get(f);
  if (!c || c.p !== p) {
    let pts;
    if (f.kind === 'box') { const [a, b] = f.pts; pts = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]; }
    else if (f.kind === 'path') pts = outline(lineOf(f, p), f.w);
    else if (f.kind === 'text') pts = [];
    else pts = f.pts;
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    (f.kind === 'text' ? f.pts : pts).forEach(q => { if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1]; if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1]; });
    c = { p, pts, b }; CACHE.set(f, c);
  }
  return c;
}
export const polyOf = (f, p = 0.5) => cached(f, p).pts;
export const bboxOf = (f, p = 0.5) => cached(f, p).b;
export function bboxAll(list, p) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  list.forEach(f => { const c = bboxOf(f, p); b[0] = Math.min(b[0], c[0]); b[1] = Math.min(b[1], c[1]); b[2] = Math.max(b[2], c[2]); b[3] = Math.max(b[3], c[3]); });
  return b;
}
// four points, every edge along x or y: a box
export function rectOf(pts) {
  if (pts.length !== 4) return null;
  for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; if (Math.abs(a[0] - b[0]) > 1e-6 && Math.abs(a[1] - b[1]) > 1e-6) return null; }
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return x1 - x0 > 1e-6 && y1 - y0 > 1e-6 ? [round([x0, y0]), round([x1, y1])] : null;
}

// ---------------------------------------------------------------- measuring and finding
function segDist(q, a, b) {
  const ab = sub(b, a), t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / ((ab[0] * ab[0] + ab[1] * ab[1]) || 1)));
  return { d: Math.hypot(q[0] - a[0] - t * ab[0], q[1] - a[1] - t * ab[1]), at: [a[0] + t * ab[0], a[1] + t * ab[1]] };
}
function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
// is (x, y) on the shape? tol: how near counts (µm), for thin shapes and labels
export function hitShape(f, x, y, tol, p) {
  const b = bboxOf(f, p);
  if (x < b[0] - 3 * tol || x > b[2] + 3 * tol || y < b[1] - 3 * tol || y > b[3] + 3 * tol) return false;
  if (f.kind === 'text') return Math.hypot(x - f.pts[0][0], y - f.pts[0][1]) <= 2.5 * tol;
  if (f.kind === 'path') { const l = lineOf(f, p); for (let i = 1; i < l.length; i++) if (segDist([x, y], l[i - 1], l[i]).d <= f.w / 2 + tol) return true; return false; }
  const pts = polyOf(f, p); if (inPoly(pts, x, y)) return true;
  for (let i = 0; i < pts.length; i++) if (segDist([x, y], pts[i], pts[(i + 1) % pts.length]).d <= tol) return true;
  return false;
}
// the edge of a polygon (closed) or of a path's centre line (open) nearest (x, y), within tol: { i, q }, a new corner
// at q going after point i
export function edgeAt(f, x, y, tol) {
  if (f.kind !== 'poly' && f.kind !== 'path') return null;
  const n = f.pts.length, m = f.kind === 'poly' ? n : n - 1, reach = tol + (f.kind === 'path' ? f.w / 2 : 0); let best = null;
  for (let i = 0; i < m; i++) { const s = segDist([x, y], f.pts[i], f.pts[(i + 1) % n]); if (s.d <= reach && (!best || s.d < best.d)) best = { i, q: round(s.at), d: s.d }; }
  return best;
}
export function areaOf(f, p) { const pts = polyOf(f, p); let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]); return Math.abs(a) / 2; }
export function pathLength(f, p) { const l = lineOf(f, p); let s = 0; for (let i = 1; i < l.length; i++) s += len(sub(l[i], l[i - 1])); return s; }
// the narrowest drawn width, for the design-rule check
export function minWidthOf(f, p) {
  if (f.kind === 'box') return Math.min(f.pts[1][0] - f.pts[0][0], f.pts[1][1] - f.pts[0][1]);
  if (f.kind === 'path') return f.w;
  if (f.kind === 'poly') { const m = minWidth(f.pts); return isFinite(m.w) ? m.w : 0; }
  return 0;
}
// the tightest radius of a path's bends (null: it has none)
export function rminOf(f, p) { return f.kind === 'path' && f.bend > 0 ? (bendFits(f) ? eulerUnit(p).rmin * f.bend : 0) : null; }

// ---------------------------------------------------------------- reading, writing and the layout's records
// shapes from a netlist file or a link: what can be read, nothing else (at most `max`)
export function sanitize(list, max = 20000) {
  if (!Array.isArray(list)) return [];
  const out = [], ids = new Set(), num = v => typeof v === 'number' && isFinite(v), need = { box: 2, poly: 3, path: 2, text: 1 };
  for (const s of list) {
    if (out.length >= max) break;
    if (!s || !KINDS[s.kind] || typeof s.layer !== 'string' || !(LAYERS[s.layer] || /^\d{1,5}\/\d{1,5}$/.test(s.layer)) || !Array.isArray(s.pts)) continue;
    const pts = s.pts.filter(q => Array.isArray(q) && num(q[0]) && num(q[1]));
    if (pts.length < need[s.kind]) continue;
    let id = typeof s.id === 'string' ? s.id.slice(0, 24) : '';
    if (!id || ids.has(id)) { let k = out.length + 1; while (ids.has('s' + k)) k++; id = 's' + k; }
    ids.add(id);
    const f = { id, kind: s.kind, layer: s.layer };
    if (s.kind === 'path') { f.w = num(s.w) && s.w > 0 ? Math.min(s.w, 1000) : 0.5; f.bend = num(s.bend) && s.bend > 0 ? Math.min(s.bend, 1000) : 0; }
    if (s.kind === 'text') f.text = String(s.text == null ? '' : s.text).slice(0, 200);
    out.push(withPts(f, s.kind === 'box' ? pts.slice(0, 2) : s.kind === 'text' ? pts.slice(0, 1) : pts.slice(0, 8000)));
  }
  return out;
}
// an opened file's polygons (by "layer/datatype") and labels as shapes: rectangles become boxes
export function fromFlat(flat) {
  const out = [], next = idMaker([]);
  flat.layers.forEach((list, key) => {
    const layer = layerOfGds(key);
    list.forEach(pts => { if (pts.length < 3) return; const r = rectOf(pts); out.push(r ? { id: next(), kind: 'box', layer, pts: r } : { id: next(), kind: 'poly', layer, pts: pts.map(round) }); });
  });
  (flat.texts || []).forEach(t => out.push({ id: next(), kind: 'text', layer: layerOfGds(t.key), pts: [round(t.at)], text: t.text }));
  return out;
}
// for writeGds: polygons and labels with their GDS layer and datatype
export function toGds(list, p) {
  const polys = [], texts = [];
  list.forEach(f => {
    const [layer, datatype] = layerInfo(f.layer).gds;
    if (f.kind === 'text') texts.push({ layer, datatype, x: f.pts[0][0], y: f.pts[0][1], text: f.text });
    else { const pts = polyOf(f, p); if (pts.length >= 3) polys.push({ layer, datatype, points: pts }); }
  });
  return { polys, texts };
}
// what buildLayout takes for a shape drawn by hand: its outline, its narrowest width if it is silicon, or a label
export function record(f, p) {
  if (f.kind === 'text') return { layer: f.layer, text: f.text, at: f.pts[0], free: f.id, owner: describe(f) };
  return { layer: f.layer, pts: polyOf(f, p), w: f.layer === 'si' ? minWidthOf(f, p) : 0, owner: describe(f), free: f.id };
}
