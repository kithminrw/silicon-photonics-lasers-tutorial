// Photonics Playground: GDSII import. Reads a layout (binary GDSII), flattens its cell hierarchy (SREF and AREF with
// mirroring, magnification and rotation), turns the polygons of one layer into scene structures and adds ports where
// waveguides leave the layout's bounding box, extended outwards so the light reaches the absorbing layers.

const REC = { HEADER: 0x00, BGNLIB: 0x01, UNITS: 0x03, ENDLIB: 0x04, BGNSTR: 0x05, STRNAME: 0x06, ENDSTR: 0x07, BOUNDARY: 0x08, PATH: 0x09,
  SREF: 0x0a, AREF: 0x0b, TEXT: 0x0c, LAYER: 0x0d, DATATYPE: 0x0e, WIDTH: 0x0f, XY: 0x10, ENDEL: 0x11, SNAME: 0x12, COLROW: 0x13,
  STRANS: 0x1a, MAG: 0x1b, ANGLE: 0x1c, PATHTYPE: 0x21, BOX: 0x2d, TEXTTYPE: 0x16, STRING: 0x19 };

function real8(dv, o) {   // GDSII excess-64 base-16 real
  const b0 = dv.getUint8(o), sign = b0 & 0x80 ? -1 : 1, exp = (b0 & 0x7f) - 64;
  let mant = 0; for (let k = 1; k < 8; k++) mant = mant * 256 + dv.getUint8(o + k);
  return sign * mant / Math.pow(2, 56) * Math.pow(16, exp);
}

// the raw library: units and cells with their elements
export function parseGds(buf) {
  const dv = new DataView(buf), cells = new Map();
  let o = 0, cell = null, el = null, units = { user: 1e-3, meters: 1e-9 };
  while (o + 4 <= dv.byteLength) {
    const len = dv.getUint16(o), type = dv.getUint8(o + 2), body = o + 4, n = len - 4;
    if (len < 4) break;
    const str = () => { let s = ''; for (let k = 0; k < n; k++) { const c = dv.getUint8(body + k); if (c) s += String.fromCharCode(c); } return s; };
    switch (type) {
      case REC.UNITS: units = { user: real8(dv, body), meters: real8(dv, body + 8) }; break;
      case REC.BGNSTR: cell = { name: '', polys: [], paths: [], refs: [], texts: [] }; break;
      case REC.STRNAME: cell.name = str(); cells.set(cell.name, cell); break;
      case REC.ENDSTR: cell = null; break;
      case REC.BOUNDARY: case REC.BOX: el = { kind: 'poly', layer: 0, dt: 0 }; break;
      case REC.PATH: el = { kind: 'path', layer: 0, dt: 0, width: 0, ptype: 0 }; break;
      case REC.SREF: el = { kind: 'sref', name: '', refl: false, mag: 1, angle: 0 }; break;
      case REC.AREF: el = { kind: 'aref', name: '', refl: false, mag: 1, angle: 0, cols: 1, rows: 1 }; break;
      case REC.TEXT: el = { kind: 'text', layer: 0, dt: 0, text: '' }; break;
      case REC.TEXTTYPE: if (el) el.dt = dv.getInt16(body); break;
      case REC.STRING: if (el) el.text = str(); break;
      case REC.LAYER: if (el) el.layer = dv.getInt16(body); break;
      case REC.DATATYPE: if (el) el.dt = dv.getInt16(body); break;
      case 0x2e: if (el) el.dt = dv.getInt16(body); break;   // BOXTYPE
      case REC.WIDTH: if (el) el.width = Math.abs(dv.getInt32(body)); break;
      case REC.PATHTYPE: if (el) el.ptype = dv.getInt16(body); break;
      case REC.SNAME: if (el) el.name = str(); break;
      case REC.STRANS: if (el) el.refl = !!(dv.getUint16(body) & 0x8000); break;
      case REC.MAG: if (el) el.mag = real8(dv, body); break;
      case REC.ANGLE: if (el) el.angle = real8(dv, body); break;
      case REC.COLROW: if (el) { el.cols = dv.getInt16(body); el.rows = dv.getInt16(body + 2); } break;
      case REC.XY: if (el) { const pts = []; for (let k = 0; k + 8 <= n; k += 8) pts.push([dv.getInt32(body + k), dv.getInt32(body + k + 4)]); el.xy = pts; } break;
      case REC.ENDEL:
        if (el && cell) {
          if (el.kind === 'poly' && el.xy) { const p = el.xy.slice(); if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop(); cell.polys.push({ layer: el.layer, dt: el.dt, pts: p }); }
          else if (el.kind === 'path' && el.xy) cell.paths.push(el);
          else if ((el.kind === 'sref' || el.kind === 'aref') && el.xy) cell.refs.push(el);
          else if (el.kind === 'text' && el.xy) cell.texts.push({ layer: el.layer, dt: el.dt, xy: el.xy[0], text: el.text });
        }
        el = null; break;
      case REC.ENDLIB: o = dv.byteLength; continue;
      default: break;
    }
    o += len;
  }
  if (!cells.size) throw new Error('no cells in this file: is it a GDSII layout?');
  const um = units.meters * 1e6;   // database unit in um
  const referenced = new Set(); cells.forEach(c => c.refs.forEach(r => referenced.add(r.name)));
  const tops = [...cells.keys()].filter(k => !referenced.has(k));
  return { cells, um, tops: tops.length ? tops : [...cells.keys()] };
}

// every polygon (um) of a cell, its hierarchy flattened, by "layer/datatype"; and its labels (at most 5000)
export function flatten(lib, top, maxPolys) {
  const out = new Map(), texts = [], limit = maxPolys || 60000;
  let count = 0;
  const add = (key, pts) => { if (count >= limit) return; if (!out.has(key)) out.set(key, []); out.get(key).push(pts); count++; };
  const walk = (name, T, depth) => {
    const c = lib.cells.get(name); if (!c || depth > 40) return;
    const tp = p => T(p[0] * lib.um, p[1] * lib.um);
    c.polys.forEach(p => add(p.layer + '/' + p.dt, p.pts.map(tp)));
    (c.texts || []).forEach(t => { if (texts.length < 5000) texts.push({ key: t.layer + '/' + t.dt, at: tp(t.xy), text: t.text }); });
    c.paths.forEach(p => { const poly = pathPolygon(p.xy.map(q => [q[0] * lib.um, q[1] * lib.um]), p.width * lib.um, p.ptype); poly.forEach(q => add(p.layer + '/' + p.dt, q.map(v => T(v[0], v[1])))); });
    c.refs.forEach(r => {
      const a = r.angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), m = r.mag;
      const place = (ox, oy) => (x, y) => { const yy = r.refl ? -y : y, X = m * (ca * x - sa * yy) + ox, Y = m * (sa * x + ca * yy) + oy; return T(X, Y); };
      if (r.kind === 'sref') walk(r.name, place(r.xy[0][0] * lib.um, r.xy[0][1] * lib.um), depth + 1);
      else {
        const [p0, pc, pr] = r.xy.map(q => [q[0] * lib.um, q[1] * lib.um]);
        const dc = [(pc[0] - p0[0]) / r.cols, (pc[1] - p0[1]) / r.cols], dr = [(pr[0] - p0[0]) / r.rows, (pr[1] - p0[1]) / r.rows];
        for (let i = 0; i < r.cols; i++) for (let j = 0; j < r.rows; j++) walk(r.name, place(p0[0] + i * dc[0] + j * dr[0], p0[1] + i * dc[1] + j * dr[1]), depth + 1);
      }
    });
  };
  walk(top, (x, y) => [x, y], 0);
  return { layers: out, texts, truncated: count >= limit };
}

// a path as polygons: one quadrilateral per segment (ends extended by w/2 for path type 2), plus a joint square
function pathPolygon(pts, w, ptype) {
  const hw = w / 2, polys = [];
  if (pts.length < 2 || !(w > 0)) return polys;
  for (let k = 0; k < pts.length - 1; k++) {
    let [ax, ay] = pts[k], [bx, by] = pts[k + 1];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    if (ptype === 2 && k === 0) { ax -= ux * hw; ay -= uy * hw; }
    if (ptype === 2 && k === pts.length - 2) { bx += ux * hw; by += uy * hw; }
    if (k > 0) { ax -= ux * hw; ay -= uy * hw; }   // overlap the joint so no notch opens at a corner
    const nx = -uy * hw, ny = ux * hw;
    polys.push([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]);
  }
  return polys;
}

// a summary for the import form: cells, and the layers of a cell with their polygon counts and areas
export function layerTable(flat) {
  const rows = [];
  flat.layers.forEach((list, key) => {
    let area = 0; list.forEach(p => { let a = 0; for (let k = 0, j = p.length - 1; k < p.length; j = k++) a += (p[j][0] + p[k][0]) * (p[j][1] - p[k][1]); area += Math.abs(a) / 2; });
    rows.push({ key, count: list.length, area });
  });
  return rows.sort((a, b) => b.area - a.area);
}

// the scene: the core layer's polygons (and optionally a slab layer) moved so the layout sits inside a margin, the
// waveguides that end on the layout's edge carried out to the region's edge, and a port on each (the first one the source)
export function sceneFromLayers(flat, coreKey, opts) {
  const o = Object.assign({ margin: 2.0, core: 2.848, slab: null, slabKey: null, background: 1.444, materials: null }, opts || {});
  const core = flat.layers.get(coreKey) || [];
  if (!core.length) throw new Error('no polygons on layer ' + coreKey);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  core.forEach(p => p.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
  const m = o.margin, W = x1 - x0, H = y1 - y0;
  if (W * H > 4e4) throw new Error('the layout is ' + W.toFixed(0) + ' × ' + H.toFixed(0) + ' µm: too large for a 2D FDTD in the browser (keep it under about 200 × 200 µm)');
  const sx = x => +(x - x0 + m).toFixed(4), sy = y => +(y - y0 + m).toFixed(4);
  const structures = [], r4 = v => +v.toFixed(4);
  if (o.slabKey && flat.layers.get(o.slabKey)) flat.layers.get(o.slabKey).forEach(p => structures.push({ type: 'polygon', n: o.slab, layer: 'slab', points: p.map(([x, y]) => [sx(x), sy(y)]) }));
  core.forEach(p => structures.push({ type: 'polygon', n: o.core, points: p.map(([x, y]) => [sx(x), sy(y)]) }));
  // waveguide ends: pieces of polygon edge on the bounding box. After merging the pieces of one end, a real end has core
  // carrying on inwards from its middle, and none just beside it along the box (an arm that runs along the box has a long
  // side edge there too, but its core carries on along the box)
  const tol = 1e-3, ends = [];
  const inPoly = (p, x, y) => { let c = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const ya = p[a][1], yb = p[b][1]; if ((ya > y) !== (yb > y) && x < (p[b][0] - p[a][0]) * (y - ya) / (yb - ya) + p[a][0]) c = !c; } return c; };
  const inside = (x, y) => core.some(p => inPoly(p, x, y));
  core.forEach(p => {
    for (let k = 0; k < p.length; k++) {
      const a = p[k], b = p[(k + 1) % p.length];
      const on = (va, vb, c) => Math.abs(va - c) < tol && Math.abs(vb - c) < tol;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, wx = Math.abs(a[0] - b[0]), wy = Math.abs(a[1] - b[1]);
      if (on(a[0], b[0], x0)) ends.push({ side: 'W', c: my, w: wy });
      else if (on(a[0], b[0], x1)) ends.push({ side: 'E', c: my, w: wy });
      else if (on(a[1], b[1], y0)) ends.push({ side: 'S', c: mx, w: wx });
      else if (on(a[1], b[1], y1)) ends.push({ side: 'N', c: mx, w: wx });
    }
  });
  // merge ends that are pieces of one waveguide end (touching edges on the same side), keep the waveguide-sized ones
  ends.sort((a, b) => a.side < b.side ? -1 : a.side > b.side ? 1 : a.c - b.c);
  const merged = [];
  ends.forEach(e => { const l = merged[merged.length - 1]; if (l && l.side === e.side && e.c - e.w / 2 <= l.c + l.w / 2 + tol) { const lo = Math.min(l.c - l.w / 2, e.c - e.w / 2), hi = Math.max(l.c + l.w / 2, e.c + e.w / 2); l.c = (lo + hi) / 2; l.w = hi - lo; } else merged.push(Object.assign({}, e)); });
  const real = e => {   // inward normal, the direction along the box, and the two tests
    const n = { W: [1, 0], E: [-1, 0], S: [0, 1], N: [0, -1] }[e.side], t = [Math.abs(n[1]), Math.abs(n[0])];
    const base = { W: [x0, e.c], E: [x1, e.c], S: [e.c, y0], N: [e.c, y1] }[e.side], d = Math.max(0.3, 1.2 * e.w), s = 0.12;
    const at = (along, depth) => inside(base[0] + t[0] * along + n[0] * depth, base[1] + t[1] * along + n[1] * depth);
    return at(0, d) && at(0, s) && !at(e.w / 2 + 0.15, s) && !at(-e.w / 2 - 0.15, s);
  };
  const wgs = merged.filter(e => e.w > 0.05 && e.w < 4 && real(e));
  const Lx = r4(W + 2 * m), Ly = r4(H + 2 * m), ports = [];
  const order = { W: 0, S: 1, N: 2, E: 3 };
  wgs.sort((a, b) => order[a.side] - order[b.side] || a.c - b.c);
  wgs.forEach((e, k) => {
    const span = r4(Math.min(e.w + 1.8, 2 * m + e.w)), name = (e.side === 'W' ? 'west' : e.side === 'E' ? 'east' : e.side === 'S' ? 'south' : 'north') + (k + 1);
    if (e.side === 'W' || e.side === 'E') {
      const y = sy(e.c), xe = e.side === 'W' ? m : r4(Lx - m), xo = e.side === 'W' ? -1 : Lx + 1;
      structures.push({ type: 'box', n: o.core, center: [r4((xe + xo) / 2), y], size: [r4(Math.abs(xe - xo) + 0.01), r4(e.w)] });
      ports.push({ name, center: [e.side === 'W' ? r4(m * 0.55) : r4(Lx - m * 0.55), y], normal: 'x', dir: e.side === 'W' ? '-' : '+', span });
    } else {
      const x = sx(e.c), ye = e.side === 'S' ? m : r4(Ly - m), yo = e.side === 'S' ? -1 : Ly + 1;
      structures.push({ type: 'box', n: o.core, center: [x, r4((ye + yo) / 2)], size: [r4(e.w), r4(Math.abs(ye - yo) + 0.01)] });
      ports.push({ name, center: [x, e.side === 'S' ? r4(m * 0.55) : r4(Ly - m * 0.55)], normal: 'y', dir: e.side === 'S' ? '-' : '+', span });
    }
  });
  if (!ports.length) throw new Error('no waveguide ends on the edge of the layout on layer ' + coreKey + ': add ports by hand in the JSON');
  // the source sits just outside the first port, pointing into the device
  const p0 = ports[0], inward = p0.dir === '-' ? '+' : '-', d = m * 0.25;
  const sc = p0.normal === 'x' ? [r4(p0.center[0] + (p0.dir === '-' ? -d : d)), p0.center[1]] : [p0.center[0], r4(p0.center[1] + (p0.dir === '-' ? -d : d))];
  const scene = { size: [Lx, Ly], background: o.background, structures, source: { center: sc, normal: p0.normal, dir: inward, span: p0.span, port: p0.name }, ports };
  if (o.materials) scene.materials = o.materials;
  return { scene, ports: ports.length, bbox: [W, H] };
}

// ---------------------------------------------------------------- GDSII export
// polys: [{ layer, datatype, points: [[x, y], ...] }] in µm, written as BOUNDARY elements of one cell with 1 nm database
// units; a loop longer than a GDS record allows (8190 points) is thinned
function real8Bytes(v) {
  const out = new Uint8Array(8); if (v === 0) return out;
  const sign = v < 0 ? 0x80 : 0; v = Math.abs(v);
  let e = Math.floor(Math.log(v) / Math.log(16)) + 1, m = v / Math.pow(16, e);
  while (m >= 1) { m /= 16; e++; } while (m < 1 / 16) { m *= 16; e--; }
  out[0] = sign | (e + 64);
  let mant = BigInt(Math.round(m * 2 ** 52)) << 4n;
  for (let k = 7; k >= 1; k--) { out[k] = Number(mant & 0xffn); mant >>= 8n; }
  return out;
}
export function writeGds(polys, opts) {
  const o = Object.assign({ lib: 'PLAYGROUND', cell: 'TOP' }, opts || {}), parts = [];
  const rec = (type, dt, data) => { const len = 4 + (data ? data.length : 0), b = new Uint8Array(len); b[0] = len >> 8; b[1] = len & 255; b[2] = type; b[3] = dt; if (data) b.set(data, 4); parts.push(b); };
  const i2 = a => { const b = new Uint8Array(2 * a.length); a.forEach((v, k) => { b[2 * k] = (v >> 8) & 255; b[2 * k + 1] = v & 255; }); return b; };
  const i4 = a => { const b = new Uint8Array(4 * a.length), dv = new DataView(b.buffer); a.forEach((v, k) => dv.setInt32(4 * k, v)); return b; };
  const str = s => { let t = s; if (t.length % 2) t += '\0'; return Uint8Array.from(t, ch => ch.charCodeAt(0)); };
  const now = new Date(), stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()];
  rec(0x00, 0x02, i2([600])); rec(0x01, 0x02, i2(stamp.concat(stamp))); rec(0x02, 0x06, str(o.lib));
  const u = new Uint8Array(16); u.set(real8Bytes(1e-3), 0); u.set(real8Bytes(1e-9), 8); rec(0x03, 0x05, u);
  rec(0x05, 0x02, i2(stamp.concat(stamp))); rec(0x06, 0x06, str(o.cell));
  polys.forEach(p => {
    let pts = p.points;
    if (pts.length > 8190) { const st = Math.ceil(pts.length / 8190); pts = pts.filter((q, k) => k % st === 0); }
    if (pts.length < 3) return;
    const xy = []; pts.concat([pts[0]]).forEach(q => { xy.push(Math.round(q[0] * 1000), Math.round(q[1] * 1000)); });
    rec(0x08, 0x00); rec(0x0d, 0x02, i2([p.layer | 0])); rec(0x0e, 0x02, i2([p.datatype | 0])); rec(0x10, 0x03, i4(xy)); rec(0x11, 0x00);
  });
  // labels (TEXT): ASCII, at most 512 characters
  (o.texts || []).forEach(t => {
    const s = String(t.text || '').replace(/[^ -~]/g, '?').slice(0, 512) || ' ';
    rec(0x0c, 0x00); rec(0x0d, 0x02, i2([t.layer | 0])); rec(0x16, 0x02, i2([t.datatype | 0])); rec(0x10, 0x03, i4([Math.round(t.x * 1000), Math.round(t.y * 1000)])); rec(0x19, 0x06, str(s)); rec(0x11, 0x00);
  });
  rec(0x07, 0x00); rec(0x04, 0x00);
  const n = parts.reduce((s, b) => s + b.length, 0), out = new Uint8Array(n); let k = 0; parts.forEach(b => { out.set(b, k); k += b.length; });
  return out;
}
