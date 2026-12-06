// Photonics Playground: a layout from a circuit (Chapters 35 and 36). Pure geometry, no page: every part of the Circuits
// tab drawn as a cell on the SiEPIC EBeam layers, rings found in the netlist drawn as racetracks of the circuit's length,
// waveguides drawn as Manhattan routes with Euler bends (lengthened by a meander to the netlist's length), then the design-
// rule check and the comparison of layout and schematic (LVS). Lengths in µm, angles in degrees, y up.
import { paramsOf, sizeOf, portsOf } from './pg-circuit.js';

export const LAYERS = {
  si: { gds: [1, 0], name: 'Si 1/0', col: '#78aef5' },
  heater: { gds: [11, 0], name: 'M1_heater 11/0', col: '#f08a3a' },
  metal: { gds: [12, 0], name: 'M2_router 12/0', col: '#e9c46a' },
  pdop: { gds: [20, 0], name: 'P implant 20/0 (generic)', col: '#e76f6f' },
  ndop: { gds: [21, 0], name: 'N implant 21/0 (generic)', col: '#6f9fe7' },
  ge: { gds: [40, 0], name: 'Ge 40/0 (generic)', col: '#a5aeb8' },
  iii: { gds: [30, 0], name: 'III–V 30/0 (generic)', col: '#d46ad8' },
  devrec: { gds: [68, 0], name: 'DevRec 68/0', col: '#5ad1a0' },
  pinrec: { gds: [1, 10], name: 'PinRec 1/10', col: '#ff6b6b' },
  floor: { gds: [99, 0], name: 'FloorPlan 99/0', col: '#8c96a3' },
  text: { gds: [10, 0], name: 'Text 10/0', col: '#d0d6de' }
};
export const DEFAULTS = { w: 0.5, R: 10, p: 0.5, gap: 0.2, pitch: 4, scale: 1, rules: { width: 0.15, space: 0.2, bend: 5 } };
const RAD = Math.PI / 180, TAU = 2 * Math.PI;
const LX200 = 37.8;   // µm: the cross-over length of two 500 × 220 nm strips 200 nm apart (Chapter 9); ln L_x rises 0.89 %/nm of gap (Chapter 31)
export const couplerLength = (k2, gap) => { const Lx = LX200 * Math.exp(0.0089 * (gap * 1000 - 200)); return 2 * Lx / Math.PI * Math.asin(Math.sqrt(Math.min(1, Math.max(0, k2)))); };

// ---------------------------------------------------------------- small geometry
const rot = (p, a) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const dirOf = a => { const r = ((Math.round(a / 90) % 4) + 4) % 4; return [[1, 0], [0, 1], [-1, 0], [0, -1]][r]; };
const plen = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
// the outline of a guide of width w along a smooth centre line
export function stroke(pts, w) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, hw = (typeof w === 'function' ? w(i, n) : w) / 2;
    L.push([pts[i][0] - dy / d * hw, pts[i][1] + dx / d * hw]); R.push([pts[i][0] + dy / d * hw, pts[i][1] - dx / d * hw]);
  }
  return L.concat(R.reverse());
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// the band between two offsets (to the left of travel positive) of a centre line
function band(line, d0, d1) {
  const off = d => line.map((q, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dd = Math.hypot(dx, dy) || 1; return [q[0] - dy / dd * d, q[1] + dx / dd * d]; });
  return off(d1).concat(off(d0).reverse());
}
const arc = (cx, cy, r, a0, a1, n) => { const out = [], k = n || Math.max(8, Math.ceil(Math.abs(a1 - a0) / 3)); for (let i = 0; i <= k; i++) { const a = (a0 + (a1 - a0) * i / k) * RAD; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; };

// ---------------------------------------------------------------- Euler bends (Chapters 8 and 35)
// gdsfactory's partial Euler bend: curvature rising linearly over a fraction p of the turn, a circular arc between,
// then falling again; scaled so that its footprint (the corner-to-end distance of a 90° turn) is R. With R = 10 µm and
// p = 0.5 it is 16.637 µm long and its tightest radius is 7.061 µm (Chapter 35).
const EU = new Map();
export function eulerUnit(p) {
  if (EU.has(p)) return EU.get(p);
  const al = Math.PI / 2; let pts, length, rmin;
  if (p <= 0) { pts = arc(0, 1, 1, -90, 0, 48).map(q => [q[0], q[1]]); length = al; rmin = 1; }
  else {
    const sp = Math.sqrt(p * al), Rp = 1 / Math.sqrt(p * al), s0 = 2 * sp + Rp * al * (1 - p), N = 6000, ds = s0 / N;
    const kap = s => s < sp ? s : s > s0 - sp ? s0 - s : 1 / Rp;
    let th = 0, x = 0, y = 0; const raw = [[0, 0]];
    for (let i = 0; i < N; i++) { const k = kap((i + 0.5) * ds), thm = th + k * ds / 2; x += Math.cos(thm) * ds; y += Math.sin(thm) * ds; th += k * ds; if ((i + 1) % 100 === 0) raw.push([x, y]); }
    const sc = 1 / x; pts = raw.map(q => [q[0] * sc, q[1] * sc]); length = s0 * sc; rmin = Rp * sc;
  }
  const u = { pts, length, rmin }; EU.set(p, u); return u;
}
// a 90° bend from point a heading d (unit vector) turning to heading e, footprint R: its centre-line points
function bendPts(a, d, e, R, p) {
  const u = eulerUnit(p), left = d[0] * e[1] - d[1] * e[0] > 0, ang = Math.atan2(d[1], d[0]) / RAD;
  return u.pts.map(q => add(a, rot([q[0] * R, (left ? 1 : -1) * q[1] * R], ang)));
}
// an S-bend (raised cosine) of length Ls moving sideways by h: its tightest radius is 2 Ls² / (π² |h|)
const sbendLen = (h, Rmin) => Math.PI * Math.sqrt(Math.abs(h) * Rmin / 2);
function sbendPts(a, d, h, Ls, n) {
  const out = [], k = n || 40, nrm = [-d[1], d[0]];
  for (let i = 0; i <= k; i++) { const t = i / k; out.push(add(add(a, mul(d, t * Ls)), mul(nrm, h * (1 - Math.cos(Math.PI * t)) / 2))); }
  return out;
}

// ---------------------------------------------------------------- cells: one per part type, in the part's own frame
// A cell is { shapes: [{ layer, pts, w (narrowest width), grp (a waveguide's index within the cell) }], ports: { name: { x, y, a, w } },
// len (its optical length, for the arm checks), label }
function wgShape(pts, w, grp, wmin) { return { layer: 'si', pts: stroke(pts, w), w: wmin != null ? wmin : (typeof w === 'number' ? w : 0), grp: grp || 0, line: pts }; }
function straightCell(L, w) { return { shapes: [wgShape([[0, 0], [L, 0]], w)], ports: { a: { x: 0, y: 0, a: 180, w }, b: { x: L, y: 0, a: 0, w } }, len: L }; }
// guides fanning from a body's edge at x (heights ys) out to ports at heights ps, S-bends in direction dir (±1)
function fan(x, ys, ps, w, Rs, dir) {
  const Ls = Math.max(2, ...ys.map((y, i) => sbendLen(ps[i] - y, Rs)));
  return { shapes: ys.map((y, i) => wgShape(sbendPts([x, y], [dir, 0], (ps[i] - y) * dir, Ls), w, 0)), x: x + dir * Ls };
}
// a multimode body (an MMI, a hybrid, a splitter-rotator's taper) Lm × Wm, its inputs and outputs fanned out to ports 2.75 µm apart
function mmiCell(nIn, nOut, Lm, Wm, w, Rs, names, label) {
  const at = (n, sp) => Array.from({ length: n }, (_, k) => ((n - 1) / 2 - k) * sp), x0 = 0, xb = 4, xe = xb + Lm;
  const yi = at(nIn, Math.min(1.5, (Wm - 1) / Math.max(1, nIn - 1) || 1)), yo = at(nOut, Math.min(1.5, (Wm - 1) / Math.max(1, nOut - 1) || 1));
  const fi = fan(xb, yi, at(nIn, 2.75), w, Rs, -1), fo = fan(xe, yo, at(nOut, 2.75), w, Rs, 1);
  const shapes = [{ layer: 'si', pts: rect(xb, -Wm / 2, xe, Wm / 2), w: Math.min(Wm, Lm), grp: 0 }].concat(fi.shapes, fo.shapes), ports = {};
  at(nIn, 2.75).forEach((y, k) => { ports[names[k]] = { x: fi.x, y, a: 180, w }; });
  at(nOut, 2.75).forEach((y, k) => { ports[names[nIn + k]] = { x: fo.x, y, a: 0, w }; });
  return { shapes, ports, len: fo.x - fi.x, label };
}
// a directional coupler's two guides, Lc of coupling between S-bends to the pitch, centred on x0 (top grp 0, bottom grp 1)
function dcLines(Lc, o, w, Rs, x0) {
  const yc = (w + o.gap) / 2, h = o.pitch / 2 - yc, Ls = h > 0 ? sbendLen(h, Rs) : 0;
  const lines = [1, -1].map(sg => sbendPts([x0 - Lc / 2 - Ls, sg * o.pitch / 2], [1, 0], -sg * h, Ls).concat([[x0 + Lc / 2, sg * yc]]).concat(sbendPts([x0 + Lc / 2, sg * yc], [1, 0], sg * h, Ls).slice(1)));
  return { lines, X: Lc / 2 + Ls, Y: o.pitch / 2 };
}
// a ring's guide: the outer edge, and the inner as its hole, counterclockwise from the bottom
function ringShape(cx, cy, R, w, grp) {
  const line = arc(cx, cy, R, -90, 270, 120), ed = s => line.map(q => { const dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy) || 1; return [cx + dx / d * (R + s * w / 2), cy + dy / d * (R + s * w / 2)]; });
  return { layer: 'si', pts: ed(1), hole: ed(-1), w, grp, line, closed: true };
}
export function cellOf(c, o) {
  const w = o.w, P = paramsOf(c), Rs = Math.max(o.rules.bend * 1.2, 5);
  switch (c.type) {
    case 'wg': return Object.assign(straightCell(P.L, w), { label: c.id + ' · ' + (+P.L.toFixed(2)) + ' µm' });
    case 'ps': { const cl = straightCell(20, w); cl.shapes.push({ layer: 'heater', pts: rect(2, -1, 18, 1) }); cl.label = c.id + ' · phase shifter'; cl.len = 20; return cl; }
    case 'act': {
      const L = P.L, cl = straightCell(L, w), k = c.data.kind;
      if (k === 'heater') { cl.shapes.push({ layer: 'heater', pts: rect(0, -1, L, 1) }, { layer: 'metal', pts: rect(-4, -2, 0, 2) }, { layer: 'metal', pts: rect(L, -2, L + 4, 2) }); }
      else if (k === 'pn') { cl.shapes.push({ layer: 'pdop', pts: rect(0, 0, L, 4) }, { layer: 'ndop', pts: rect(0, -4, L, 0) }, { layer: 'metal', pts: rect(0, 3, L, 5) }, { layer: 'metal', pts: rect(0, -5, L, -3) }); }
      else if (k === 'eam') { cl.shapes.push({ layer: 'ge', pts: rect(0, -0.6, L, 0.6) }, { layer: 'pdop', pts: rect(0, -3, L, 0) }, { layer: 'ndop', pts: rect(0, 0, L, 3) }, { layer: 'metal', pts: rect(0, 2.5, L, 4.5) }, { layer: 'metal', pts: rect(0, -4.5, L, -2.5) }); }
      else { cl.shapes.push({ layer: 'metal', pts: rect(0, 2.75, L, 12.75) }, { layer: 'metal', pts: rect(0, -12.75, L, -2.75) }); }
      cl.label = c.id + ' · ' + c.data.name + ', ' + (+L.toFixed(1)) + ' µm'; return cl;
    }
    case 'gain': { const L = P.L, cl = straightCell(L, w); cl.shapes.push({ layer: 'iii', pts: rect(0, -1.5, L, 1.5) }); cl.label = c.id + ' · gain, ' + (+L.toFixed(0)) + ' µm'; return cl; }
    case 'rsoa': {   // a die of its own (its outline on FloorPlan), butt-coupled to the chip: the ridge from the HR-coated rear
      // facet to the front, the p contact beside it; the port 1 µm past the front facet, the gap at the chip's edge
      const L = P.L, H = 60;
      return { shapes: [{ layer: 'floor', pts: rect(0, -H / 2, L, H / 2) }, { layer: 'iii', pts: rect(0, -1.5, L, 1.5) }, { layer: 'metal', pts: rect(0, -H / 2, 3, H / 2) }, { layer: 'metal', pts: rect(10, 3, L - 10, 12) }],
        ports: { out: { x: L + 1, y: 0, a: 0, w } }, len: L, label: c.id + ' · reflective SOA die, ' + (+L.toFixed(0)) + ' µm, HR rear facet' };
    }
    case 'soa': { const L = P.L, cl = straightCell(L, w); cl.shapes.push({ layer: 'iii', pts: rect(0, -1.5, L, 1.5) }, { layer: 'metal', pts: rect(10, 2, L - 10, 6) }); cl.label = c.id + ' · SOA, ' + (+L.toFixed(0)) + ' µm'; return cl; }
    case 'voa': { const cl = straightCell(40, w); cl.shapes.push({ layer: 'pdop', pts: rect(0, 0.6, 40, 4) }, { layer: 'ndop', pts: rect(0, -4, 40, -0.6) }, { layer: 'metal', pts: rect(0, 3, 40, 5) }, { layer: 'metal', pts: rect(0, -5, 40, -3) }); cl.label = c.id + ' · attenuator (PIN)'; return cl; }
    case 'iso': { const cl = straightCell(60, w); cl.shapes.push({ layer: 'iii', pts: rect(5, -3, 55, 3) }); cl.label = c.id + ' · isolator (bonded garnet)'; return cl; }
    case 'ec': {   // an inverse taper to a 200 nm tip at the chip's edge, where the fibre meets it
      const Lt = 30; return { shapes: [{ layer: 'si', pts: [[0, -0.1], [Lt, -w / 2], [Lt, w / 2], [0, 0.1]], w: 0.2, grp: 0, line: [[0, 0], [Lt, 0]] }, { layer: 'floor', pts: rect(-0.1, -6, 0, 6) }],
        ports: { fiber: { x: 0, y: 0, a: 180, w: 0.2, fibre: true }, wg: { x: Lt, y: 0, a: 0, w } }, len: Lt, label: c.id + ' · edge coupler (inverse taper)' };
    }
    case 'mmi12': return mmiCell(1, 2, 8, 3, w, Rs, ['in', 'out1', 'out2'], c.id + ' · MMI 1 × 2');
    case 'mmi22': return mmiCell(2, 2, 24, 3, w, Rs, ['in1', 'in2', 'out1', 'out2'], c.id + ' · MMI 2 × 2');
    case 'psr': return Object.assign(mmiCell(2, 2, 40, 1.6, w, Rs, ['TE', 'TM', 'out1', 'out2'], c.id + ' · polarisation splitter-rotator'), {});
    case 'hyb': return mmiCell(2, 4, 60, 6, w, Rs, ['S', 'L', 'o1', 'o2', 'o3', 'o4'], c.id + ' · 90° hybrid (4 × 4 MMI)');
    case 'cross': {   // two guides crossing through a widened middle
      const a = 6, sh = [wgShape([[-a, 0], [a, 0]], w), wgShape([[0, -a], [0, a]], w), { layer: 'si', pts: [[-2, -w / 2], [-0.6, -0.6], [-w / 2, -2], [w / 2, -2], [0.6, -0.6], [2, -w / 2], [2, w / 2], [0.6, 0.6], [w / 2, 2], [-w / 2, 2], [-0.6, 0.6], [-2, w / 2]], w, grp: 0 }];
      return { shapes: sh, ports: { w: { x: -a, y: 0, a: 180, w }, e: { x: a, y: 0, a: 0, w }, n: { x: 0, y: a, a: 90, w }, s: { x: 0, y: -a, a: 270, w } }, len: 2 * a, label: c.id + ' · crossing' };
    }
    case 'ring': case 'ring2': {   // a ring of the part's radius beside one bus (all-pass) or between two (add-drop)
      const R = P.R, g = o.gap, Lb = 2 * R + 8, cy = R + w + g, sh = [wgShape([[0, 0], [Lb, 0]], w, 0), ringShape(Lb / 2, cy, R, w, 1)], ports = { in: { x: 0, y: 0, a: 180, w }, thru: { x: Lb, y: 0, a: 0, w } };
      if (c.type === 'ring2') { const yt = 2 * cy; sh.push(wgShape([[0, yt], [Lb, yt]], w, 2)); ports.drop = { x: 0, y: yt, a: 180, w }; ports.add = { x: Lb, y: yt, a: 0, w }; }
      return { shapes: sh, ports, len: Lb, label: c.id + ' · ring, R ' + (+R.toFixed(2)) + ' µm' };
    }
    case 'cdc': case 'tap': case 'mzi22': {
      const d1 = dcLines(c.type === 'cdc' ? P.L : couplerLength(c.type === 'tap' ? P.k2 : P.k2, o.gap), o, w, Rs, 0), X = d1.X, Y = d1.Y;
      if (c.type !== 'mzi22') {
        const sh = d1.lines.map((l, i) => wgShape(l, w, i));
        if (c.type === 'cdc') return { shapes: sh, ports: { in: { x: -X, y: Y, a: 180, w }, thru: { x: X, y: Y, a: 0, w }, drop: { x: -X, y: -Y, a: 180, w }, add: { x: X, y: -Y, a: 0, w } }, len: 2 * X, label: c.id + ' · contra-directional coupler, ' + (+P.L.toFixed(0)) + ' µm' };
        sh.push({ layer: 'si', pts: [[-X, -Y - w / 2], [-X - 10, -Y - 0.075], [-X - 10, -Y + 0.075], [-X, -Y + w / 2]], w: 0.15, grp: 1 });   // the unused input, terminated
        return { shapes: sh, ports: { in: { x: -X, y: Y, a: 180, w }, out: { x: X, y: Y, a: 0, w }, tap: { x: X, y: -Y, a: 0, w } }, len: 2 * X, label: c.id + ' · ' + (+(100 * P.k2).toFixed(1)) + ' % tap' };
      }
      // a tunable MZI: two 3 dB couplers and 30 µm arms between them, a heater on the upper arm
      const La = 30, x2 = 2 * X + La, d2 = dcLines(couplerLength(P.k2, o.gap), o, w, Rs, x2), lines = [0, 1].map(i => d1.lines[i].concat(d2.lines[i]));
      return { shapes: lines.map((l, i) => wgShape(l, w, i)).concat([{ layer: 'heater', pts: rect(X + 3, Y - 1, X + La - 3, Y + 1) }, { layer: 'heater', pts: rect(-X + 1, Y - 1, -X + 9, Y + 1) }]),
        ports: { in1: { x: -X, y: Y, a: 180, w }, in2: { x: -X, y: -Y, a: 180, w }, out1: { x: x2 + X, y: Y, a: 0, w }, out2: { x: x2 + X, y: -Y, a: 0, w } }, len: x2 + 2 * X, label: c.id + ' · tunable MZI' };
    }
    case 'awg': {   // drawn schematically: a free-propagation region, eight arrayed guides, a second region, four channel guides
      const sh = [wgShape([[0, 0], [4, 0]], w), { layer: 'si', pts: [[4, -w / 2], [16, -4.6], [16, 4.6], [4, w / 2]], w, grp: 0 }, { layer: 'si', pts: [[44, -4.6], [56, -2.6], [56, 2.6], [44, 4.6]], w, grp: 0 }];
      for (let k = 0; k < 8; k++) { const y = -4.2 + 1.2 * k; sh.push(wgShape([[16, y], [24, y + Math.sign(y) * 0.6], [36, y + Math.sign(y) * 0.6], [44, y]], w, 0)); }
      const fo = fan(56, [2.25, 0.75, -0.75, -2.25], [4.125, 1.375, -1.375, -4.125], w, Rs, 1), ports = { in: { x: 0, y: 0, a: 180, w } };
      [4.125, 1.375, -1.375, -4.125].forEach((y, k) => { ports['ch' + (k + 1)] = { x: fo.x, y, a: 0, w }; });
      return { shapes: sh.concat(fo.shapes), ports, len: fo.x, label: c.id + ' · AWG, 4 channels (drawn schematically)' };
    }
    case 'bpd': {   // two photodiodes in series, their inputs 2.75 µm apart
      const sh = [], ports = {};
      [['p', 1.375 + 2.6], ['n', -1.375 - 2.6]].forEach(([nm, y]) => { sh.push(wgShape([[0, y], [2, y]], w), { layer: 'si', pts: [[2, y - w / 2], [4, y - 2.2], [14, y - 2.2], [14, y + 2.2], [4, y + 2.2], [2, y + w / 2]], w, grp: 0 }, { layer: 'ge', pts: rect(4, y - 1.8, 14, y + 1.8) }); ports[nm] = { x: 0, y, a: 180, w }; });
      sh.push({ layer: 'metal', pts: rect(15, -6, 18, 6) });
      return { shapes: sh, ports, len: 2, label: c.id + ' · balanced Ge photodiodes' };
    }
    case 'dbr': {
      const L = P.L, lam = P.lamB / (2 * P.neff), dw = Math.min(0.12, 0.02 + 6e-4 * P.kappa), n = Math.max(1, Math.round(L / lam)), top = [], bot = [];
      for (let k = 0; k < n; k++) { const x0 = k * lam, x1 = x0 + lam / 2, x2 = x0 + lam; top.push([x0, w / 2 + dw / 2], [x1, w / 2 + dw / 2], [x1, w / 2 - dw / 2], [x2, w / 2 - dw / 2]); bot.push([x0, -w / 2 - dw / 2], [x1, -w / 2 - dw / 2], [x1, -w / 2 + dw / 2], [x2, -w / 2 + dw / 2]); }
      const Lr = n * lam;
      return { shapes: [{ layer: 'si', pts: top.concat(bot.reverse()), w: w - dw, grp: 0, line: [[0, 0], [Lr, 0]] }], ports: { a: { x: 0, y: 0, a: 180, w }, b: { x: Lr, y: 0, a: 0, w } }, len: Lr, label: c.id + ' · Bragg grating, Λ ' + (1000 * lam).toFixed(1) + ' nm' };
    }
    case 'dc': {
      const Lc = couplerLength(P.k2, o.gap), yc = (w + o.gap) / 2, h = o.pitch / 2 - yc, Ls = h > 0 ? sbendLen(h, Rs) : 0, sh = [];
      [1, -1].forEach((sg, gi) => {
        const line = sbendPts([-Lc / 2 - Ls, sg * o.pitch / 2], [1, 0], -sg * h, Ls).concat([[Lc / 2, sg * yc]]).concat(sbendPts([Lc / 2, sg * yc], [1, 0], sg * h, Ls).slice(1));
        sh.push(wgShape(line, w, gi));
      });
      const X = Lc / 2 + Ls, Y = o.pitch / 2;
      return { shapes: sh, ports: { in1: { x: -X, y: Y, a: 180, w }, in2: { x: -X, y: -Y, a: 180, w }, out1: { x: X, y: Y, a: 0, w }, out2: { x: X, y: -Y, a: 0, w } }, len: 2 * X, Lc, label: c.id + ' · coupler, ' + (+Lc.toFixed(2)) + ' µm at ' + (1000 * o.gap).toFixed(0) + ' nm' };
    }
    case 'ybr': {
      const P2 = 2.75 / 2, h = P2 - 0.4, Ls = sbendLen(h, Rs), sh = [wgShape([[0, 0], [1, 0]], w), { layer: 'si', pts: [[1, -w / 2], [3, -0.65], [3, 0.65], [1, w / 2]], w, grp: 0 }];
      [1, -1].forEach(sg => sh.push(wgShape(sbendPts([3, sg * 0.4], [1, 0], sg * h, Ls), w, 0)));
      return { shapes: sh, ports: { in: { x: 0, y: 0, a: 180, w }, out1: { x: 3 + Ls, y: P2, a: 0, w }, out2: { x: 3 + Ls, y: -P2, a: 0, w } }, len: 3 + Ls, label: c.id + ' · Y-branch' };
    }
    case 'gc': {
      const Lam = 0.607, Ng = 30, W2 = 12, Lt = 15, sh = [{ layer: 'si', pts: [[0, -W2 / 2], [Lt, -w / 2], [Lt, w / 2], [0, W2 / 2]], w, grp: 0 }];
      for (let k = 0; k < Ng; k++) { const x1 = -k * Lam, x0 = x1 - Lam / 2; sh.push({ layer: 'si', pts: rect(x0, -W2 / 2, x1, W2 / 2), w: Lam / 2, grp: 0, tooth: true }); }
      return { shapes: sh, ports: { wg: { x: Lt, y: 0, a: 0, w }, fiber: { x: -Ng * Lam / 2, y: 0, a: 90, w: 10, fibre: true } }, len: Lt, label: c.id + ' · grating coupler, Λ 607 nm' };
    }
    case 'term': return { shapes: [{ layer: 'si', pts: [[0, -w / 2], [10, -0.075], [10, 0.075], [0, w / 2]], w: 0.15, grp: 0 }], ports: { a: { x: 0, y: 0, a: 180, w } }, len: 10, label: c.id + ' · terminator' };
    case 'mirror': return { shapes: [wgShape([[0, 0], [3, 0]], w), { layer: 'metal', pts: rect(3, -1.5, 5, 1.5) }], ports: { a: { x: 0, y: 0, a: 180, w } }, len: 3, label: c.id + ' · mirror (R ' + P.R + ')' };
    case 'facet': return { shapes: [wgShape([[0, 0], [10, 0]], w), { layer: 'floor', pts: rect(4.9, -6, 5.1, 6) }], ports: { in: { x: 0, y: 0, a: 180, w }, out: { x: 10, y: 0, a: 0, w } }, len: 10, label: c.id + ' · facet (R ' + P.R + ')' };
    case 'pd': return { shapes: [wgShape([[0, 0], [2, 0]], w), { layer: 'si', pts: [[2, -w / 2], [4, -2.5], [14, -2.5], [14, 2.5], [4, 2.5], [2, w / 2]], w, grp: 0 }, { layer: 'ge', pts: rect(4, -2, 14, 2) }, { layer: 'metal', pts: rect(4, 3, 14, 5) }, { layer: 'metal', pts: rect(4, -5, 14, -3) }],
      ports: { in: { x: 0, y: 0, a: 180, w } }, len: 2, label: c.id + ' · Ge photodiode' };
    case 'fdtd': {
      const [W, H] = sizeOf(Object.assign({}, c, { rot: 0 })), k = 0.25, ports = {};
      portsOf(Object.assign({}, c, { rot: 0, flip: false })).forEach(p => { const a = p.x <= 0.5 ? 180 : p.x >= W - 0.5 ? 0 : p.y <= 0.5 ? 90 : 270; ports[p.name] = { x: p.x * k, y: (H - p.y) * k, a, w }; });
      return { shapes: [{ layer: 'devrec', pts: rect(0, 0, W * k, H * k) }], ports, len: 0, label: c.id + ' · 2D FDTD device (draw it in its own tab)', box: true };
    }
    default: return null;
  }
}
function place(cell, pl) {
  // pl = { x, y, rot, flip }: mirror in x, turn by rot (counterclockwise), then move; ports turn with it
  const T = q => add(rot([pl.flip ? -q[0] : q[0], q[1]], pl.rot), [pl.x, pl.y]);
  const shapes = cell.shapes.map(s => Object.assign({}, s, { pts: s.pts.map(T), line: s.line ? s.line.map(T) : null }));
  const ports = {}; Object.entries(cell.ports).forEach(([n, p]) => { const q = T([p.x, p.y]); ports[n] = Object.assign({}, p, { x: q[0], y: q[1], a: (((pl.flip ? 180 - p.a : p.a) + pl.rot) % 360 + 360) % 360 }); });
  return Object.assign({}, cell, { shapes, ports, pl });
}
function bboxOf(shapes) { let b = [Infinity, Infinity, -Infinity, -Infinity]; shapes.forEach(s => s.pts.forEach(q => { b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])]; })); return b; }

// ---------------------------------------------------------------- rings: cycles of waveguide through couplers
// A dc's two straights are waveguides (in1–out1 and in2–out2). A cycle through one coupler's straight and a chain of
// two-port parts is an all-pass ring; through two couplers' straights, an add-drop ring. Its perimeter is the circuit's
// loop length (the couplers count as part of it), drawn as a racetrack whose straights are the coupling sections.
const TWO = { wg: ['a', 'b'], act: ['a', 'b'], ps: ['a', 'b'], dbr: ['a', 'b'], gain: ['a', 'b'], soa: ['a', 'b'], voa: ['a', 'b'], iso: ['a', 'b'] };
const DC_PAIR = { in1: 'out1', out1: 'in1', in2: 'out2', out2: 'in2' };
function findRings(net) {
  const byId = new Map(net.comps.map(c => [c.id, c])), link = new Map();
  net.wires.forEach(([a, pa, b, pb]) => { link.set(a + '.' + pa, [b, pb]); link.set(b + '.' + pb, [a, pa]); });
  const used = new Set(), rings = [];
  net.comps.filter(c => c.type === 'dc').forEach(d1 => {
    if (used.has(d1.id)) return;
    for (const start of ['in2', 'in1']) {
      const out = DC_PAIR[start], chains = [[]], dcs = [{ c: d1, enter: start, exit: out }];
      let at = link.get(d1.id + '.' + out), ok = false, guard = 0;
      while (at && guard++ < 40) {
        const c = byId.get(at[0]); if (!c || used.has(c.id)) break;
        if (c.id === d1.id) { ok = at[1] === start; break; }
        if (TWO[c.type]) { const other = TWO[c.type].find(n => n !== at[1]); chains[chains.length - 1].push({ c, from: at[1], to: other }); at = link.get(c.id + '.' + other); continue; }
        if (c.type === 'dc' && dcs.length === 1 && DC_PAIR[at[1]]) { const ex = DC_PAIR[at[1]]; dcs.push({ c, enter: at[1], exit: ex }); chains.push([]); at = link.get(c.id + '.' + ex); continue; }
        break;
      }
      if (ok && chains.every(ch => ch.length)) {
        rings.push({ dcs, chains }); dcs.forEach(d => used.add(d.c.id)); chains.forEach(ch => ch.forEach(q => used.add(q.c.id))); break;
      }
    }
  });
  return { rings, used };
}
const chainLen = ch => ch.reduce((s, q) => s + (+paramsOf(q.c).L || 0), 0);
// a ring in its first coupler's frame: the bus along x below the ring, the ring above
function ringCell(R, o) {
  const w = o.w, g = o.gap, d1 = R.dcs[0], d2 = R.dcs[1], P1 = paramsOf(d1.c), Lc1 = couplerLength(P1.k2, g), Lc2 = d2 ? couplerLength(paramsOf(d2.c).k2, g) : 0;
  const Lc = Math.max(Lc1, Lc2), loop = R.chains.reduce((s, ch) => s + chainLen(ch), 0), r = (loop - 2 * Lc) / TAU;
  const shapes = [], ports = {}, yb = -(w + g), busHalf = Lc / 2 + Math.max(r, 2) + 4;
  if (!(r > 0.5)) return { error: 'the loop through ' + d1.c.id + ' is ' + loop.toFixed(2) + ' µm, too short for a ring around a ' + Lc.toFixed(2) + ' µm coupler' };
  // the ring's centre line, counterclockwise from the east end of the bottom straight
  const right = arc(Lc / 2, r, r, -90, 90), top = [[Lc / 2, 2 * r], [-Lc / 2, 2 * r]], left = arc(-Lc / 2, r, r, 90, 270), bottom = [[-Lc / 2, 0], [Lc / 2, 0]];
  const ringLine = right.concat(top.slice(1), left.slice(1), bottom.slice(1));
  shapes.push({ layer: 'si', pts: stroke(ringLine, w).concat(), w, grp: 1, line: ringLine, closed: true });
  // the ring as one closed outline: outer and inner edges
  const hw = w / 2;
  const edge = (line, s) => line.map((q, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dd = Math.hypot(dx, dy) || 1; return [q[0] + s * dy / dd * hw, q[1] - s * dx / dd * hw]; });
  shapes[0].pts = edge(ringLine, 1); shapes[0].hole = edge(ringLine, -1);   // outer (to the right of travel) and inner
  // the first bus: in1 at the west end, out1 at the east (the ring side runs in2 to out2, eastwards)
  const bus1 = d1.enter === 'in2' ? ['in1', 'out1'] : ['in2', 'out2'];
  shapes.push(wgShape([[-busHalf, yb], [busHalf, yb]], w, 0));
  ports[d1.c.id + '.' + bus1[0]] = { x: -busHalf, y: yb, a: 180, w }; ports[d1.c.id + '.' + bus1[1]] = { x: busHalf, y: yb, a: 0, w };
  if (d2) {   // the second coupler's straight is the top of the racetrack, run westwards: it is entered at its east end
    const yt = 2 * r + w + g, eastBus = (d2.enter.startsWith('in') ? 'in' : 'out') + (d2.enter.endsWith('1') ? '2' : '1'), westBus = (d2.exit.startsWith('in') ? 'in' : 'out') + (d2.exit.endsWith('1') ? '2' : '1');
    shapes.push(wgShape([[-busHalf, yt], [busHalf, yt]], w, 2));
    ports[d2.c.id + '.' + eastBus] = { x: busHalf, y: yt, a: 0, w }; ports[d2.c.id + '.' + westBus] = { x: -busHalf, y: yt, a: 180, w };
  }
  // where each chain part lies along the ring (its overlays), as lengths from the east end of the first coupler
  const segs = [], perim = plen(ringLine), scaleTo = (perim - (d2 ? 2 : 1) * Lc) / loop;
  const walk = (ch, from) => { let t = from; ch.forEach(q => { const L = (+paramsOf(q.c).L || 0) * scaleTo; segs.push({ c: q.c, s0: t, s1: t + L }); t += L; }); return t; };
  if (!d2) walk(R.chains[0], 0);
  else { const e = walk(R.chains[0], 0); walk(R.chains[1], e + Lc); }
  const at = sv => { let acc = 0; for (let i = 1; i < ringLine.length; i++) { const d = Math.hypot(ringLine[i][0] - ringLine[i - 1][0], ringLine[i][1] - ringLine[i - 1][1]); if (acc + d >= sv) { const t = (sv - acc) / (d || 1); return [ringLine[i - 1][0] + t * (ringLine[i][0] - ringLine[i - 1][0]), ringLine[i - 1][1] + t * (ringLine[i][1] - ringLine[i - 1][1])]; } acc += d; } return ringLine[ringLine.length - 1]; };
  segs.forEach(sg => {
    const k = sg.c.type === 'act' ? sg.c.data.kind : sg.c.type, n = Math.max(6, Math.ceil((sg.s1 - sg.s0) / 0.5)), line = []; for (let i = 0; i <= n; i++) line.push(at(sg.s0 + (sg.s1 - sg.s0) * i / n));
    if (k === 'heater' || k === 'ps') shapes.push({ layer: 'heater', pts: stroke(line, 2) });
    else if (k === 'pn') { shapes.push({ layer: 'pdop', pts: band(line, 0, 3) }, { layer: 'ndop', pts: band(line, -3, 0) }); }
    else if (k === 'eo') shapes.push({ layer: 'metal', pts: stroke(line, 6) });
    else if (k === 'gain') shapes.push({ layer: 'iii', pts: stroke(line, 3) });
    sg.line = line;
  });
  return { shapes: shapes.filter(s => s.pts.length), ports, segs, r, Lc, loop, perim, label: 'ring through ' + R.dcs.map(d => d.c.id).join(' and ') + ': r ' + r.toFixed(2) + ' µm, ' + perim.toFixed(2) + ' µm round' };
}

// ---------------------------------------------------------------- routes: Manhattan with Euler bends, and meanders
// The corners of a route are found by trying every sequence of up to four 90° turns from the start's heading to the
// heading that arrives at the end, solving for the straight lengths (each at least the bends' footprint), and keeping
// the shortest. Then each corner becomes an Euler bend. A target length is met with a meander in the longest straight.
function corners(P, Q, R) { const all = cornerList(P, Q, R); return all.length ? all[0] : null; }
function cornerList(P, Q, R) {
  const d0 = dirOf(P.a), dE = mul(dirOf(Q.a), -1), D = sub([Q.x, Q.y], [P.x, P.y]), found = [];
  for (let k = 0; k <= 4; k++) {
    for (let m = 0; m < (1 << k); m++) {
      const dirs = [d0]; for (let i = 0; i < k; i++) { const d = dirs[i], left = (m >> i) & 1; dirs.push(left ? [-d[1], d[0]] : [d[1], -d[0]]); }
      const last = dirs[k]; if (last[0] !== dE[0] || last[1] !== dE[1]) continue;
      const mins = dirs.map((d, i) => k === 0 ? 0 : (i === 0 || i === k) ? R : 2 * R), L = mins.slice(); let ok = true;
      for (const ax of [0, 1]) {
        const idx = dirs.map((d, i) => d[ax] !== 0 ? i : -1).filter(i => i >= 0), base = idx.reduce((s, i) => s + dirs[i][ax] * mins[i], 0), rem = D[ax] - base;
        if (!idx.length) { if (Math.abs(D[ax]) > 1e-6) ok = false; continue; }
        if (Math.abs(rem) < 1e-9) continue;
        const cand = idx.filter(i => Math.sign(dirs[i][ax]) === Math.sign(rem)); if (!cand.length) { ok = false; continue; }
        const mid = cand[Math.floor((cand.length - 1) / 2)]; L[mid] += Math.abs(rem);
      }
      if (!ok) continue;
      const tot = L.reduce((s, v) => s + v, 0), score = tot + 2 * R * k;
      const pts = [[P.x, P.y]]; let cur = [P.x, P.y];
      L.forEach((len, i) => { cur = add(cur, mul(dirs[i], len)); pts.push(cur); });
      found.push({ pts, score });
    }
  }
  return found.sort((a, b) => a.score - b.score).map(f => f.pts);   // each: the start, the corners and the end
}
// does a centre line come closer than `clear` to the routes already drawn, or run through a cell?
function clashes(line, ob, clear) {
  if (!ob) return false;
  for (let i = 2; i < line.length - 2; i++) { const q = line[i]; for (const b of ob.boxes) if (q[0] > b[0] + 0.01 && q[0] < b[2] - 0.01 && q[1] > b[1] + 0.01 && q[1] < b[3] - 0.01) return true; }
  const lb = bboxOf([{ pts: line }]);
  for (const L2 of ob.lines) {
    const b = bboxOf([{ pts: L2 }]); if (lb[0] > b[2] + clear || b[0] > lb[2] + clear || lb[1] > b[3] + clear || b[1] > lb[3] + clear) continue;
    for (let i = 1; i < line.length; i++) for (let j = 1; j < L2.length; j++) {
      const a0 = line[i - 1], a1 = line[i], c0 = L2[j - 1], c1 = L2[j];
      if (Math.max(a0[0], a1[0]) < Math.min(c0[0], c1[0]) - clear || Math.max(c0[0], c1[0]) < Math.min(a0[0], a1[0]) - clear || Math.max(a0[1], a1[1]) < Math.min(c0[1], c1[1]) - clear || Math.max(c0[1], c1[1]) < Math.min(a0[1], a1[1]) - clear) continue;
      if (segDist(a0, a1, c0, c1) < clear) return true;
    }
  }
  return false;
}
// a corner list to a smooth centre line: Euler bends of footprint R at each corner
function fillet(cs, R, p) {
  const out = [cs[0]]; let bends = 0;
  for (let i = 1; i < cs.length - 1; i++) {
    const d = norm(sub(cs[i], cs[i - 1])), e = norm(sub(cs[i + 1], cs[i]));
    const a = sub(cs[i], mul(d, R)); out.push(a); bendPts(a, d, e, R, p).slice(1).forEach(q => out.push(q)); bends++;
  }
  out.push(cs[cs.length - 1]);
  return { line: dedupe(out), bends };
}
// a centre line through the corner points cs (90° corners) with Euler bends of footprint R: the Layout tab's paths
export const eulerLine = (cs, R, p) => fillet(cs, R, p).line;
const norm = v => { const d = Math.hypot(v[0], v[1]) || 1; return [v[0] / d, v[1] / d]; };
const dedupe = pts => pts.filter((q, i) => i === 0 || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1e-7);
function routeLength(cs, R, p) { const u = eulerUnit(p); let s = 0; for (let i = 1; i < cs.length; i++) s += Math.hypot(cs[i][0] - cs[i - 1][0], cs[i][1] - cs[i - 1][1]); return s - (cs.length - 2) * (2 * R - u.length * R); }
export function route(P, Q, o, target, centre, ob) {
  const R = o.R, p = o.p, u = eulerUnit(p), Rs = Math.max(o.rules.bend * 1.2, 5);
  const d0 = dirOf(P.a), dQ = dirOf(Q.a), D = sub([Q.x, Q.y], [P.x, P.y]), along = D[0] * d0[0] + D[1] * d0[1], side = -D[0] * d0[1] + D[1] * d0[0];
  // facing ports a little apart sideways: an S-bend
  if (d0[0] === -dQ[0] && d0[1] === -dQ[1] && Math.abs(side) > 1e-6 && Math.abs(side) < 2 * R) {
    const Ls = sbendLen(side, Rs);
    if (along >= Ls - 1e-6) {
      const line = sbendPts([P.x, P.y], d0, side, Ls).concat(along > Ls ? [[Q.x, Q.y]] : []), len = plen(line);
      if (!(target > len + 0.01)) return { line: dedupe(line), len, rmin: 2 * Ls * Ls / (Math.PI * Math.PI * Math.abs(side)), bends: 0, kind: 'S-bend' };
    }
  }
  const list = cornerList(P, Q, R);
  if (!list.length) return { error: 'no Manhattan route between these ports', line: [[P.x, P.y], [Q.x, Q.y]], len: Math.hypot(D[0], D[1]) };
  let cs = list[0];   // the shortest, unless it runs into a cell or too close to another route and a longer one does not
  if (ob) { const clear = (o.routeW || o.w) + o.rules.space; for (const c of list.slice(0, 16)) if (!clashes(fillet(c, R, p).line, ob, clear)) { cs = c; break; } }
  let len = routeLength(cs, R, p), meander = 0;
  if (target > len + 0.005) {   // a meander: up, along 2R, and back down in the longest straight with room
    const need = target - len, H = (need - 4 * (u.length * R - 2 * R)) / 2;
    if (H >= 2 * R - 1e-9) {
      let bi = -1, bl = 0;
      for (let i = 0; i + 1 < cs.length; i++) {
        const segL = Math.hypot(cs[i + 1][0] - cs[i][0], cs[i + 1][1] - cs[i][1]), room = segL - (i === 0 ? R : 2 * R) - (i + 2 === cs.length ? R : 2 * R) - 2 * R;
        if (room >= 0 && segL > bl) { bl = segL; bi = i; }
      }
      if (bi >= 0) {
        const A = cs[bi], B = cs[bi + 1], d = norm(sub(B, A)), mid = mul(add(A, B), 0.5), segL = Math.hypot(B[0] - A[0], B[1] - A[1]);
        let n = [-d[1], d[0]]; if (centre && (mid[0] - centre[0]) * n[0] + (mid[1] - centre[1]) * n[1] < 0) n = mul(n, -1);
        const t1 = segL / 2 - R, b1 = add(A, mul(d, t1)), t2 = add(b1, mul(n, H)), t3 = add(t2, mul(d, 2 * R)), b2 = add(t3, mul(n, -H));
        cs = cs.slice(0, bi + 1).concat([b1, t2, t3, b2], cs.slice(bi + 1)); len = routeLength(cs, R, p); meander = H;
      }
    }
  }
  const f = fillet(cs, R, p);
  return { line: f.line, len, rmin: f.bends ? u.rmin * R : Infinity, bends: f.bends, kind: f.bends ? f.bends + ' Euler bends' : 'straight', meander };
}

// ---------------------------------------------------------------- the whole layout
// net: the Circuits netlist; o: options (DEFAULTS); pos: placements moved by hand, { id: { x, y, rot, flip } }
export function buildLayout(net, opt, pos) {
  const o = Object.assign({}, DEFAULTS, opt || {}, { rules: Object.assign({}, DEFAULTS.rules, (opt || {}).rules || {}) });
  const byId = new Map(net.comps.map(c => [c.id, c])), link = new Map();
  net.wires.forEach(([a, pa, b, pb]) => { link.set(a + '.' + pa, [b, pb]); link.set(b + '.' + pb, [a, pa]); });
  const { rings, used } = findRings(net), items = [], notes = [];
  const off = new Set(net.comps.filter(c => c.type === 'fiber').map(c => c.id)), isFibrePort = (id, pn) => { const c = byId.get(id); return c && (((c.type === 'gc' || c.type === 'ec') && pn === 'fiber') || off.has(id)); };
  for (let again = true; again;) { again = false; net.comps.forEach(c => { if (off.has(c.id) || !TWO[c.type]) return; const ends = TWO[c.type].map(n => link.get(c.id + '.' + n)); if (ends.every(e => !e || isFibrePort(e[0], e[1]))) { off.add(c.id); again = true; } }); }
  const sch = c => { const [W, H] = sizeOf(c); return [(c.x + W / 2) * o.scale, -(c.y + H / 2) * o.scale]; };
  const defaultPl = c => { const q = sch(c); return { x: q[0], y: q[1], rot: -(c.rot || 0), flip: !!c.flip }; };
  const plOf = c => Object.assign(defaultPl(c), (pos && pos[c.id]) || {});
  // rings first: each in its first coupler's place
  rings.forEach(R => {
    const cell = ringCell(R, o); if (cell.error) { notes.push(cell.error); return; }
    const b = bboxOf(cell.shapes), pl = plOf(R.dcs[0].c), c0 = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    const shifted = Object.assign({}, cell, { shapes: cell.shapes.map(s => Object.assign({}, s, { pts: s.pts.map(q => sub(q, c0)), hole: s.hole ? s.hole.map(q => sub(q, c0)) : null, line: s.line ? s.line.map(q => sub(q, c0)) : null })),
      ports: Object.fromEntries(Object.entries(cell.ports).map(([k, p]) => [k, Object.assign({}, p, { x: p.x - c0[0], y: p.y - c0[1] })])), segs: cell.segs.map(sg => Object.assign({}, sg, { line: sg.line.map(q => sub(q, c0)) })) });
    const placed = place(shifted, pl); placed.holes = shifted.shapes.map(s => s.hole ? s.hole.map(q => add(rot([pl.flip ? -q[0] : q[0], q[1]], pl.rot), [pl.x, pl.y])) : null);
    placed.shapes.forEach((s, i) => { if (placed.holes[i]) s.hole = placed.holes[i]; });
    placed.segs = shifted.segs.map(sg => Object.assign({}, sg, { line: sg.line.map(q => add(rot([pl.flip ? -q[0] : q[0], q[1]], pl.rot), [pl.x, pl.y])) }));
    items.push(Object.assign(placed, { kind: 'ring', id: R.dcs[0].c.id, ring: R, members: [...R.dcs.map(d => d.c.id), ...R.chains.flat().map(q => q.c.id)] }));
  });
  // the other parts: cells, except waveguides (which become routes), fibres (off the chip) and pins
  net.comps.forEach(c => {
    if (used.has(c.id) || c.type === 'pin' || off.has(c.id)) return;
    if (c.type === 'wg') { const a = link.get(c.id + '.a'), b = link.get(c.id + '.b'); if (a && b && byId.get(a[0]) && byId.get(b[0]) && byId.get(a[0]).type !== 'pin' && byId.get(b[0]).type !== 'pin' && byId.get(a[0]).type !== 'fiber' && byId.get(b[0]).type !== 'fiber') return; }
    const cell = cellOf(c, o); if (!cell) return;
    const b = bboxOf(cell.shapes), c0 = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    const centred = Object.assign({}, cell, { shapes: cell.shapes.map(s => Object.assign({}, s, { pts: s.pts.map(q => sub(q, c0)), line: s.line ? s.line.map(q => sub(q, c0)) : null })), ports: Object.fromEntries(Object.entries(cell.ports).map(([k, p]) => [k, Object.assign({}, p, { x: p.x - c0[0], y: p.y - c0[1] })])) });
    items.push(Object.assign(place(centred, plOf(c)), { kind: 'cell', id: c.id, c, members: [c.id], centred }));
  });
  // cells are as long as they really are, the schematic's boxes are not: push each cell to the right of the cells that
  // feed it (joined to it from the left in the schematic), at least two bends' footprints apart; cells placed by hand stay
  pushApart(items, net, link, byId, o, pos);
  // a reflective SOA's die goes against the tip of the edge coupler it is joined to, facing it (unless placed by hand)
  items.forEach(it => {
    if (it.kind !== 'cell' || it.c.type !== 'rsoa' || (pos && pos[it.id])) return;
    const l = link.get(it.id + '.out'), e = l && l[1] === 'fiber' && items.find(x => x.kind === 'cell' && x.id === l[0] && x.c.type === 'ec'); if (!e) return;
    const q = e.ports.fiber, r = ((q.a + 180) % 360 + 360) % 360, p0 = it.centred.ports.out, d = rot([p0.x, p0.y], r);
    Object.assign(it, place(it.centred, { x: q.x - d[0], y: q.y - d[1], rot: r, flip: false }));
  });
  // where a part's port is now: in its cell, or on a ring
  const portAt = (id, pn) => { for (const it of items) { if (it.kind === 'cell' && it.id === id && it.ports[pn]) return it.ports[pn]; if (it.kind === 'ring' && it.ports[id + '.' + pn]) return it.ports[id + '.' + pn]; } return null; };
  const inRing = id => items.some(it => it.kind === 'ring' && it.members.includes(id) && it.ring.chains.flat().some(q => q.c.id === id));
  let cx = 0, cy = 0, nc = 0; items.forEach(it => it.shapes.forEach(s => s.pts.forEach(q => { cx += q[0]; cy += q[1]; nc++; }))); const centre = nc ? [cx / nc, cy / nc] : [0, 0];
  // routes: every join between two drawn ports, and every waveguide part between two drawn ports (with its length)
  const routes = [], pins = [], seen = new Set();
  // a route: new, or (with o.frozen) the one drawn before, left where it was even if its ends have moved away
  const addRoute = (A, B, info) => {
    const P = portAt(A[0], A[1]), Q = portAt(B[0], B[1]); if (!P || !Q) return;
    const fz = o.frozen && o.frozen.find(r => info.wg ? r.wg === info.wg : (!r.wg && r.from.join('.') === A.join('.') && r.to.join('.') === B.join('.')));
    const key = info.wg || A.join('.') + '>' + B.join('.'), tg = o.targets && o.targets[key] != null ? o.targets[key] : info.target;
    const ob = { lines: routes.map(x => x.line).filter(Boolean), boxes: items.filter(it => !it.members.includes(A[0]) && !it.members.includes(B[0])).map(it => bboxOf(it.shapes)) };
    const r = fz ? Object.assign({}, fz) : route(P, Q, o, tg, centre, ob);
    routes.push(Object.assign(r, info, { key, from: A, to: B, P, Q, w: fz ? fz.w : (o.routeW || o.w), balanced: info.balanced || (!info.wg && tg != null) }));
  };
  net.comps.forEach(c => {
    if (c.type !== 'wg' || used.has(c.id)) return;
    const a = link.get(c.id + '.a'), b = link.get(c.id + '.b'); if (!a || !b) return;
    if (!portAt(a[0], a[1]) || !portAt(b[0], b[1])) return;
    const tg = o.targets && o.targets[c.id] != null ? o.targets[c.id] : +paramsOf(c).L;
    addRoute(a, b, { wg: c.id, target: +paramsOf(c).L, circuitL: +paramsOf(c).L, balanced: tg !== +paramsOf(c).L }); seen.add(c.id + '.a'); seen.add(c.id + '.b');
  });
  net.wires.forEach(([a, pa, b, pb]) => {
    if (seen.has(a + '.' + pa) || seen.has(b + '.' + pb) || inRing(a) && inRing(b)) return;
    const ca = byId.get(a), cb = byId.get(b); if (!ca || !cb) return;
    if (ca.type === 'pin' || cb.type === 'pin') { const [pc, ppn, pinC] = ca.type === 'pin' ? [b, pb, ca] : [a, pa, cb]; const P = portAt(pc, ppn); if (P) pins.push({ name: pinC.name || pinC.id, id: pinC.id, at: [pc, ppn], P, fibre: !!P.fibre }); return; }
    if (off.has(a) || off.has(b)) return;   // off the chip
    const Pa = portAt(a, pa), Pb = portAt(b, pb); if (!Pa || !Pb) return;
    if (Pa.fibre || Pb.fibre) return;
    if (Math.hypot(Pa.x - Pb.x, Pa.y - Pb.y) < 1e-6) return;   // ports already touching
    addRoute([a, pa], [b, pb], { target: null });
  });
  const expect = new Set();
  net.wires.forEach(([a, pa, b, pb]) => {
    const ca = byId.get(a), cb = byId.get(b); if (!ca || !cb || ca.type === 'pin' || cb.type === 'pin' || off.has(a) || off.has(b)) return;
    if (isFibrePort(a, pa) || isFibrePort(b, pb)) return;
    if (!(ca.type === 'wg' && !used.has(a) && !items.some(it => it.id === a))) expect.add(a + '.' + pa);
    if (!(cb.type === 'wg' && !used.has(b) && !items.some(it => it.id === b))) expect.add(b + '.' + pb);
  });
  const L = finish({ items, routes, pins, notes, o, net, rings, off, expect });
  // balance the arms: where a pair of arms runs between the same two parts, lengthen one so that the drawn difference
  // is the circuit's (the absolute lengths often cannot be met, the difference can)
  if (o.balance !== false && !o._balanced && !o.frozen && L.lvs.arms.length) {
    const tg = Object.assign({}, o.targets || {}); let changed = false;
    const minE = 4 * o.R * (eulerUnit(o.p).length - 1);   // the least a meander can add: two straights of 2R and four bends for four corners
    L.lvs.arms.forEach(a => {
      const want = (a.circuit[0] - a.circuit[1]) - (a.drawn[0] - a.drawn[1]);   // what arm 0 must gain over arm 1
      if (Math.abs(want) < 0.005) return;
      const [side, extra] = want > 0 ? [0, want] : [1, -want], ids = a.wgs[side], other = a.wgs[1 - side];
      const pick = list => { const rs = list.map(k => L.routes.find(x => x.key === k)).filter(Boolean); return rs.find(x => x.wg) || rs.sort((a, b) => b.len - a.len)[0]; };
      const r = pick(ids); if (!r) return;
      if (extra >= minE - 1e-6 || r.meander) { tg[r.key] = r.len + extra; changed = true; return; }
      // too little for one meander: a meander in both arms, the one taller by half the difference
      const ro = pick(other); if (!ro || ro.meander) return;
      tg[ro.key] = ro.len + minE + 0.01; tg[r.key] = r.len + minE + 0.01 + extra; changed = true;
    });
    if (changed) return buildLayout(net, Object.assign({}, opt || {}, { targets: tg, _balanced: true }), pos);
  }
  return L;
}
// the placement scale (µm per schematic unit) that makes the layout compact: the largest at which every waveguide's
// route can be as short as the netlist says, else the one that comes closest before parts start to overlap
export function compactScale(net, opt) {
  const at = s => { const L = buildLayout(net, Object.assign({}, opt || {}, { scale: s, balance: false }), null); return { excess: L.lvs.lengths.reduce((m, x) => Math.max(m, x.drawn - x.target), 0), overlap: L.lvs.overlaps.length > 0 }; };
  let best = null, s = 1, prev = null;
  for (let k = 0; k < 28; k++, s *= 0.82) {
    const r = at(s); if (r.overlap) break;
    if (!best || r.excess < best.excess - 0.01) best = { s, excess: r.excess };
    if (r.excess <= 0.01) {   // then the largest scale that fits, between this one and the last
      if (prev == null) return s;
      let lo = s, hi = prev; for (let i = 0; i < 12; i++) { const m = Math.sqrt(lo * hi), q = at(m); if (q.excess <= 0.01 && !q.overlap) lo = m; else hi = m; }
      return lo;
    }
    prev = s;
  }
  return best ? best.s : 1;
}

function shiftItem(it, dx) {
  const T = q => [q[0] + dx, q[1]];
  it.shapes = it.shapes.map(s => Object.assign({}, s, { pts: s.pts.map(T), hole: s.hole ? s.hole.map(T) : s.hole, line: s.line ? s.line.map(T) : s.line }));
  Object.values(it.ports).forEach(p => { p.x += dx; });
  if (it.segs) it.segs = it.segs.map(sg => Object.assign({}, sg, { line: sg.line.map(T) }));
  it.pl = Object.assign({}, it.pl, { x: it.pl.x + dx });
}
function pushApart(items, net, link, byId, o, pos) {
  const itemOf = new Map(); items.forEach(it => it.members.forEach(m => itemOf.set(m, it)));
  const across = (id, pn) => {   // the part at the far end of a join, through a waveguide part drawn as a route
    const l = link.get(id + '.' + pn); if (!l) return null; const c = byId.get(l[0]); if (!c) return null;
    if (c.type === 'wg' && !itemOf.has(c.id)) { const other = l[1] === 'a' ? 'b' : 'a', m = link.get(c.id + '.' + other); return m ? itemOf.get(m[0]) || null : null; }
    return itemOf.get(l[0]) || null;
  };
  const edges = new Map(); items.forEach(it => edges.set(it, new Set()));
  items.forEach(it => it.members.forEach(id => { const c = byId.get(id); if (!c) return; Object.keys(it.kind === 'ring' ? { in1: 1, in2: 1, out1: 1, out2: 1 } : it.ports).forEach(pn => { const u = across(id, pn); if (u && u !== it) edges.get(it).add(u); }); }));
  const order = items.slice().sort((a, b) => a.pl.x - b.pl.x), rank = new Map(order.map((it, k) => [it, k])), gap = 2 * o.R, bb = it => bboxOf(it.shapes);
  order.forEach(v => {
    if (pos && pos[v.id]) return;
    let need = -Infinity; edges.get(v).forEach(u => { if (rank.get(u) < rank.get(v)) need = Math.max(need, bb(u)[2] + gap); });
    const left = bb(v)[0]; if (left < need) shiftItem(v, need - left);
  });
}
// ---------------------------------------------------------------- flat shapes, ports, checks
function finish(L) {
  const shapes = [], ports = [], o = L.o;
  L.items.forEach((it, ii) => {
    it.shapes.forEach(s => shapes.push(Object.assign({ owner: it.id, grpKey: it.id + ':' + (s.grp || 0) }, s)));
    const b = bboxOf(it.shapes.filter(s => s.layer !== 'text')); it.bbox = b;
    shapes.push({ layer: 'devrec', pts: rect(b[0] - 0.5, b[1] - 0.5, b[2] + 0.5, b[3] + 0.5), owner: it.id });
    Object.entries(it.ports).forEach(([n, p]) => { const nm = it.kind === 'ring' ? n : it.id + '.' + n; ports.push(Object.assign({ key: nm, owner: it.id, item: ii }, p)); });
    void ii;
  });
  L.routes.forEach((r, k) => {
    r.id = r.wg || ('route' + (k + 1));
    if (r.line && r.line.length > 1) shapes.push({ layer: 'si', pts: stroke(r.line, r.w), w: r.w, owner: r.id, grpKey: r.id, line: r.line, route: true });
    // a route leaves and arrives along the grid; its first and last chords, sampled from an S-bend, lean a little
    const grid = v => { const g = Math.round(v / 90) * 90; return Math.abs(v - g) < 3 ? g : v; };
    ports.push({ key: r.id + '.a', owner: r.id, x: r.line[0][0], y: r.line[0][1], a: grid(dirAngle(r.line[1], r.line[0])), w: r.w, route: true });
    const n = r.line.length; ports.push({ key: r.id + '.b', owner: r.id, x: r.line[n - 1][0], y: r.line[n - 1][1], a: grid(dirAngle(r.line[n - 2], r.line[n - 1])), w: r.w, route: true });
  });
  L.pins.forEach(pn => { const d = pn.fibre ? [0, 0] : dirOf(pn.P.a); pn.label = [pn.P.x + d[0] * 3, pn.P.y + d[1] * 3]; });
  // pin boxes (PinRec) and the floorplan
  ports.forEach(p => { if (p.fibre) return; const d = dirOf(p.a), n = [-d[1], d[0]], h = p.w / 2; shapes.push({ layer: 'pinrec', pts: [add(add([p.x, p.y], mul(d, -0.1)), mul(n, h)), add(add([p.x, p.y], mul(d, 0.1)), mul(n, h)), add(add([p.x, p.y], mul(d, 0.1)), mul(n, -h)), add(add([p.x, p.y], mul(d, -0.1)), mul(n, -h))], owner: p.owner }); });
  // shapes drawn by hand in the Layout tab, already outlines (pg-layedit.js): on the chip and checked with the rest,
  // not part of the circuit
  L.texts = [];
  (o.extra || []).forEach(e => { if (e.text != null) L.texts.push(e); else shapes.push(Object.assign({ grpKey: e.owner }, e)); });
  // the chip: everything on it (a reflective SOA is a die of its own, off it) and 10 µm more, but an edge coupler at
  // the outside has its tip on the chip's edge
  const dies = new Set(L.items.filter(it => it.c && it.c.type === 'rsoa').map(it => it.id)), drawn = s => s.layer !== 'pinrec' && s.layer !== 'devrec';
  const onChip = shapes.filter(s => drawn(s) && !dies.has(s.owner)), all = bboxOf(onChip.length ? onChip : [{ pts: [[0, 0], [1, 1]] }]);
  const fp = [all[0] - 10, all[1] - 10, all[2] + 10, all[3] + 10];
  L.items.forEach(it => {
    if (!it.c || it.c.type !== 'ec') return; const q = it.ports.fiber, a = Math.round(q.a / 90) % 4;
    if (a === 2 && q.x - 0.2 <= all[0]) fp[0] = q.x; else if (a === 0 && q.x + 0.2 >= all[2]) fp[2] = q.x; else if (a === 3 && q.y - 0.2 <= all[1]) fp[1] = q.y; else if (a === 1 && q.y + 0.2 >= all[3]) fp[3] = q.y;
  });
  shapes.push({ layer: 'floor', pts: rect(fp[0], fp[1], fp[2], fp[3]), owner: 'floorplan', outline: true });
  const every = bboxOf(shapes.filter(drawn));   // the chip and any die beside it
  Object.assign(L, { shapes, ports, bbox: every, chip: fp });
  L.lvs = lvs(L); L.drc = drc(L);
  return L;
}
const dirAngle = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]) / RAD;

// ---------------------------------------------------------------- layout versus schematic
// Extract the connections from the drawing (two ports join where they coincide, face each other and are equally wide),
// trace each join of the circuit through them, and compare the lengths: every waveguide part against its route, every
// ring's perimeter against the circuit's loop, and the arm-length difference of every pair of arms.
function lvs(L) {
  const P = L.ports, nets = [], openPins = [], widthBad = [], used = new Array(P.length).fill(false);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; if (a.fibre || b.fibre || a.owner === b.owner) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) > 0.001) continue;
    const opp = Math.abs((((a.a - b.a) % 360) + 360) % 360 - 180) < 1;
    if (!opp) continue;
    nets.push([i, j]); used[i] = used[j] = true;
    if (Math.abs(a.w - b.w) > 0.001) widthBad.push({ x: a.x, y: a.y, msg: a.key + ' (' + (a.w * 1000).toFixed(0) + ' nm) joins ' + b.key + ' (' + (b.w * 1000).toFixed(0) + ' nm)' });
  }
  const pinAt = new Set(L.pins.map(p => p.at.join('.')));
  P.forEach((p, i) => { if (!used[i] && !p.fibre && !pinAt.has(p.key) && (p.route || L.expect.has(p.key))) openPins.push({ x: p.x, y: p.y, msg: p.key + ' is joined to nothing, but the circuit joins it' }); });
  // joins the circuit asks for, and whether the drawing makes them
  const keyOf = (id, pn) => { for (const it of L.items) { if (it.kind === 'cell' && it.id === id) return it.id + '.' + pn; if (it.kind === 'ring' && it.ports[id + '.' + pn]) return id + '.' + pn; } return null; };
  const idx = new Map(P.map((p, i) => [p.key, i])), adj = new Map(); nets.forEach(([i, j]) => { adj.set(i, j); adj.set(j, i); });
  const via = i => { const j = adj.get(i); if (j == null) return null; const q = P[j]; if (q.route) { const other = idx.get(q.owner + (q.key.endsWith('.a') ? '.b' : '.a')); const k = adj.get(other); return k == null ? null : P[k].key; } return q.key; };
  const want = [], missing = [];
  L.routes.forEach(r => want.push({ a: keyOf(r.from[0], r.from[1]), b: keyOf(r.to[0], r.to[1]), what: r.wg ? 'the route for ' + r.wg : 'the join ' + r.from.join('.') + '–' + r.to.join('.') }));
  want.forEach(wn => { if (!wn.a || !wn.b) return; const i = idx.get(wn.a); const got = i == null ? null : via(i); if (got !== wn.b) missing.push(wn.what + ' does not reach ' + wn.b); });
  const lengths = L.routes.filter(r => r.wg).map(r => ({ id: r.wg, target: r.target, circuit: r.circuitL, balanced: r.balanced, drawn: r.len, kind: r.kind, meander: r.meander }));
  const rings = L.items.filter(it => it.kind === 'ring').map(it => ({ id: it.id, target: it.ring.chains.reduce((s, ch) => s + chainLen(ch), 0), drawn: it.perim, r: it.r, Lc: it.Lc }));
  // pairs of arms: from a splitter's two ports on one side, through two-port parts and routes, to the same part
  const arms = [];
  const itemById = new Map(L.items.filter(it => it.kind === 'cell').map(it => [it.id, it]));
  const comp = id => L.net.comps.find(c => c.id === id);
  const follow = (id, pn) => {   // from a port of a splitter: the path's drawn and circuit lengths, and where it ends
    let drawn = 0, circuit = 0, k = idx.get(id + '.' + pn), guard = 0; const wgs = [], paths = [];   // paths: the arm's drawn centre lines
    while (k != null && guard++ < 30) {
      const j = adj.get(k); if (j == null) return null; const q = P[j];
      if (q.route) { const r = L.routes.find(x => x.id === q.owner); drawn += r.len; if (r.wg) { circuit += r.circuitL; } wgs.push(r.key); paths.push(r.line); const other = idx.get(q.owner + (q.key.endsWith('.a') ? '.b' : '.a')); const m = adj.get(other); if (m == null) return null; const e = P[m]; return step(e); }
      return step(q);
    }
    return null;
    function step(e) {
      const it = itemById.get(e.owner); if (!it) return { end: e.owner, drawn, circuit, wgs, paths };
      const c = comp(e.owner); if (!c || !TWO[c.type]) return { end: e.owner, endPort: e.key, drawn, circuit, wgs, paths };
      drawn += it.len || 0; circuit += c.type === 'ps' ? 0 : (+paramsOf(c).L || 0);
      const other = TWO[c.type].find(n => e.key !== c.id + '.' + n); k = idx.get(c.id + '.' + other);
      if (k != null && (it.len || 0) > 0) paths.push([[e.x, e.y], [P[k].x, P[k].y]]);   // a two-port cell: straight through
      const j = adj.get(k); if (j == null) return null; const q = P[j];
      if (q.route) { const r = L.routes.find(x => x.id === q.owner); drawn += r.len; if (r.wg) { circuit += r.circuitL; } wgs.push(r.key); paths.push(r.line); const o2 = idx.get(q.owner + (q.key.endsWith('.a') ? '.b' : '.a')); const m = adj.get(o2); if (m == null) return null; return step(P[m]); }
      return step(q);
    }
  };
  L.items.filter(it => it.kind === 'cell' && (it.c.type === 'ybr' || it.c.type === 'dc')).forEach(it => {
    const pairs = it.c.type === 'ybr' ? [['out1', 'out2']] : [['out1', 'out2'], ['in1', 'in2']];
    pairs.forEach(([p1, p2]) => {
      const A = follow(it.id, p1), B = follow(it.id, p2);
      if (A && B && A.end === B.end && A.end !== it.id) arms.push({ from: it.id, to: A.end, drawn: [A.drawn, B.drawn], circuit: [A.circuit, B.circuit], wgs: [A.wgs, B.wgs], ports: [p1, p2], paths: [A.paths, B.paths] });
    });
  });
  const seenArm = new Set(); const armsU = arms.filter(a => { const k = [a.from, a.to].sort().join('|'); if (seenArm.has(k)) return false; seenArm.add(k); return true; });
  const comps = L.items.length + L.routes.length;
  // components whose outlines (DevRec, 68/0) overlap: two devices drawn on top of each other
  const overlaps = [];
  for (let i = 0; i < L.items.length; i++) for (let j = i + 1; j < L.items.length; j++) {
    const a = L.items[i].bbox, b = L.items[j].bbox, ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
    if (ox > 0.05 && oy > 0.05) overlaps.push({ x: (Math.max(a[0], b[0]) + Math.min(a[2], b[2])) / 2, y: (Math.max(a[1], b[1]) + Math.min(a[3], b[3])) / 2, msg: L.items[i].id + ' and ' + L.items[j].id + ' overlap (their outlines on DevRec 68/0)' });
  }
  return { nets: nets.length, comps, openPins, widthBad, missing, lengths, rings, arms: armsU, wanted: want.length, overlaps };
}

// ---------------------------------------------------------------- design rules (Chapter 36's example deck, and a bend rule)
function segDist(p, q, r, s) {   // distance between segments pq and rs
  const d = (a, b, c) => { const abx = b[0] - a[0], aby = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * abx + (c[1] - a[1]) * aby) / (abx * abx + aby * aby || 1))); return Math.hypot(a[0] + t * abx - c[0], a[1] + t * aby - c[1]); };
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (Math.sign(cr(p, q, r)) !== Math.sign(cr(p, q, s)) && Math.sign(cr(r, s, p)) !== Math.sign(cr(r, s, q))) return 0;
  return Math.min(d(p, q, r), d(p, q, s), d(r, s, p), d(r, s, q));
}
function drc(L) {
  const R = L.o.rules, out = [];
  // width: every silicon shape's narrowest drawn width
  L.shapes.forEach(s => { if (s.layer === 'si' && s.w > 0 && s.w < R.width - 1e-9) { const q = s.pts[Math.floor(s.pts.length / 2)]; out.push({ rule: 'SI.W.1', x: q[0], y: q[1], msg: s.owner + ': ' + (s.w * 1000).toFixed(0) + ' nm wide, under ' + (R.width * 1000).toFixed(0) + ' nm' }); } });
  // bend radius
  L.routes.forEach(r => { if (r.rmin < R.bend - 1e-9) { const q = r.line[Math.floor(r.line.length / 2)]; out.push({ rule: 'WG.R.1', x: q[0], y: q[1], msg: r.id + ': tightest radius ' + r.rmin.toFixed(2) + ' µm, under ' + R.bend + ' µm' }); } });
  L.items.forEach(it => { if (it.kind === 'ring' && it.r < R.bend - 1e-9) out.push({ rule: 'WG.R.1', x: it.ports[Object.keys(it.ports)[0]].x, y: it.ports[Object.keys(it.ports)[0]].y, msg: 'ring of ' + it.id + ': radius ' + it.r.toFixed(2) + ' µm, under ' + R.bend + ' µm' }); });
  // space between silicon of different waveguides: the joined ones (through their ports) count as one
  const si = L.shapes.filter(s => s.layer === 'si'), group = new Map(), find = k => { while (group.get(k) !== k) k = group.get(k); return k; };
  si.forEach(s => group.set(s.grpKey, s.grpKey));
  const P = L.ports, keyShape = p => p.route ? p.owner : (() => { const it = L.items.find(x => x.id === p.owner); if (!it) return p.owner + ':0'; if (it.kind === 'ring') return it.id + ':' + (p.key.startsWith(it.ring.dcs[0].c.id + '.') ? 0 : 2); const s = it.shapes.find(sh => sh.layer === 'si' && sh.line && Math.hypot(sh.line[0][0] - p.x, sh.line[0][1] - p.y) < 0.01 || sh.line && Math.hypot(sh.line[sh.line.length - 1][0] - p.x, sh.line[sh.line.length - 1][1] - p.y) < 0.01); return it.id + ':' + (s ? s.grp || 0 : 0); })();
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; if (Math.hypot(a.x - b.x, a.y - b.y) > 0.001) continue;
    const ka = keyShape(a), kb = keyShape(b); if (group.has(ka) && group.has(kb)) group.set(find(ka), find(kb));
  }
  const bb = s => { if (!s._b) s._b = bboxOf([s]); return s._b; };
  const pairs = new Set();
  for (let i = 0; i < si.length; i++) for (let j = i + 1; j < si.length; j++) {
    const A = si[i], B = si[j]; if (find(A.grpKey) === find(B.grpKey)) continue;
    const a = bb(A), b = bb(B), m = R.space; if (a[0] > b[2] + m || b[0] > a[2] + m || a[1] > b[3] + m || b[1] > a[3] + m) continue;
    const k = [find(A.grpKey), find(B.grpKey)].sort().join('|'); if (pairs.has(k)) continue;
    let best = Infinity, at = null; const ea = edges(A), eb = edges(B);
    for (const e of ea) { for (const f of eb) { if (Math.min(e[0][0], e[1][0]) > Math.max(f[0][0], f[1][0]) + m || Math.min(f[0][0], f[1][0]) > Math.max(e[0][0], e[1][0]) + m) continue; const d = segDist(e[0], e[1], f[0], f[1]); if (d < best) { best = d; at = [e, f]; } } }
    // shapes that touch or overlap merge into one, as a DRC engine merges a layer before it measures (an overlap of two
    // devices is the layout-versus-schematic check's to find)
    if (best > 1e-6 && best < m - 1e-6 && !inShape(B, A.pts[0][0], A.pts[0][1]) && !inShape(A, B.pts[0][0], B.pts[0][1])) { pairs.add(k); at = gapAt(at[0], at[1]); out.push({ rule: 'SI.S.1', x: at[0], y: at[1], msg: A.owner + ' and ' + B.owner + ': ' + (best * 1000).toFixed(0) + ' nm apart, under ' + (m * 1000).toFixed(0) + ' nm' }); }
  }
  return out;
}
// the middle of the shortest join between two segments that do not cross: where a gap's marker goes
function gapAt(e, f) {
  const proj = (q, a, b) => { const ab = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / ((ab[0] * ab[0] + ab[1] * ab[1]) || 1))); return [a[0] + t * ab[0], a[1] + t * ab[1]]; };
  let best = e[0], bd = Infinity;
  [[e[0], proj(e[0], f[0], f[1])], [e[1], proj(e[1], f[0], f[1])], [f[0], proj(f[0], e[0], e[1])], [f[1], proj(f[1], e[0], e[1])]].forEach(([p, q]) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } });
  return best;
}
// inside a shape, a ring's hole not counting (one shape inside another is one region, not a gap)
function inShape(s, x, y) { return inPoly(s.pts, x, y) && !(s.hole && inPoly(s.hole, x, y)); }
function edges(s) { const e = [], add2 = pts => { for (let i = 0; i < pts.length; i++) e.push([pts[i], pts[(i + 1) % pts.length]]); }; add2(s.pts); if (s.hole) add2(s.hole); return e; }

// ---------------------------------------------------------------- fabrication variation on the drawn arms (Chapter 38)
// The phase error between two arms from the width errors along their drawn paths: the die's own offset (common to
// both, so it counts through their length difference), a smooth within-die field with a Gaussian correlation, and edge
// roughness, short-correlated along each arm:
//   var(dphi) = kW^2 [ sd^2 (L1 - L2)^2 + sl^2 (G11 + G22 - 2 G12) + ss^2 (I(L1, ls) + I(L2, ls)) ],
// Gab the double integral of exp(-r^2 / 2 l^2) over arm a and arm b, sampled along the drawn centre lines, and
// I(L, l) its value for one straight arm. For two straight parallel arms d apart it is Section 38.4's formula.
export const VAR38 = { sd: 1.5, sl: 0.5, l: 1000, ss: 2.8, ls: 0.05, kW: 2 * Math.PI / 1.55 * 1.58e-3, ng: 4.18, lam: 1.55 };
function erf(x) { const t = 1 / (1 + 0.5 * Math.abs(x)), y = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? y : -y; }
export const Ipair = (L, l) => L * Math.sqrt(2 * Math.PI) * l * erf(L / (Math.SQRT2 * l)) - 2 * l * l * (1 - Math.exp(-L * L / (2 * l * l)));
function samples(paths, ds) {   // points along the polylines, each with its share of length
  const out = [];
  (paths || []).forEach(line => { for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 0)) continue; const n = Math.max(1, Math.ceil(L / ds)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), L / n]); } } });
  return out;
}
export function armVariation(arm, p) {
  const P = Object.assign({}, VAR38, p || {}), ds = Math.min(2, P.l / 20);
  const A = samples(arm.paths[0], ds), B = samples(arm.paths[1], ds), L1 = A.reduce((s, q) => s + q[2], 0), L2 = B.reduce((s, q) => s + q[2], 0);
  const G = (X, Y) => { let s = 0; const k = 1 / (2 * P.l * P.l); for (const a of X) for (const b of Y) { const dx = a[0] - b[0], dy = a[1] - b[1]; s += a[2] * b[2] * Math.exp(-(dx * dx + dy * dy) * k); } return s; };
  const die = P.sd * P.sd * (L1 - L2) * (L1 - L2), field = P.sl * P.sl * Math.max(0, G(A, A) + G(B, B) - 2 * G(A, B)), rough = P.ss * P.ss * (Ipair(L1, P.ls) + Ipair(L2, P.ls));
  const k2 = P.kW * P.kW, sig = Math.sqrt(k2 * (die + field + rough));
  // the mean distance between the arms, for the report
  let dsum = 0; A.forEach(a => { let m = Infinity; B.forEach(b => { m = Math.min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }); dsum += m * a[2]; });
  const dL = Math.abs(arm.circuit[0] - arm.circuit[1]);
  return { sigma: sig, die: Math.sqrt(k2 * die), field: Math.sqrt(k2 * field), rough: Math.sqrt(k2 * rough), L: [L1, L2], dMean: L1 > 0 ? dsum / L1 : NaN,
    shift: dL > 0.01 ? sig / (2 * Math.PI) * P.lam * P.lam / (P.ng * dL) * 1000 : null };   // nm, when the arms make a filter
}

// ---------------------------------------------------------------- a GDS file of your own, checked as drawn
// The polygons of a flattened cell (pg-gds.js), on the layers this tab knows (the rest counted), and the design rules
// a DRC engine would run on them: SI.W.1 on every silicon polygon's narrowest width (inward rays from points along each
// edge to the far side), SI.S.1 between merged silicon regions (polygons that touch or overlap are one region). A bend
// radius cannot be read back from polygons, and the layout-versus-schematic check needs the circuit: neither runs here.
function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
// covered(x, y): inside another silicon polygon. An edge with silicon just beyond it is internal (a seam between two
// polygons of one shape, as a ring cut in two halves has), so it neither starts a measurement nor ends one
export function minWidth(pts, covered) {
  const n = pts.length; let area = 0; for (let i = 0, j = n - 1; i < n; j = i++) area += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]);
  const ccw = area > 0;   // the sum above runs each edge backwards (previous minus this point): positive for counter-clockwise points
  let best = Infinity, at = pts[0];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey); if (L < 1e-9) continue;
    const nx = (ccw ? -ey : ey) / L, ny = (ccw ? ex : -ex) / L;   // inward normal
    for (const f of [0.25, 0.5, 0.75]) {
      const px = a[0] + f * ex, py = a[1] + f * ey, eps = 2e-3;
      if (covered && covered(px - eps * nx, py - eps * ny)) continue;   // a seam: silicon on both sides
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        const c = pts[k], d = pts[(k + 1) % n], fx = d[0] - c[0], fy = d[1] - c[1], den = nx * fy - ny * fx; if (Math.abs(den) < 1e-12) continue;
        const t = ((c[0] - px) * fy - (c[1] - py) * fx) / den, u = ((c[0] - px) * ny - (c[1] - py) * nx) / den;
        if (t > 1e-6 && u >= 0 && u <= 1 && t < best && !(covered && covered(px + (t + eps) * nx, py + (t + eps) * ny))) { best = t; at = [px + t * nx / 2, py + t * ny / 2]; }
      }
    }
  }
  return { w: best, at };
}
export function checkGds(flat, rules) {
  const R = Object.assign({}, DEFAULTS.rules, rules || {}), byGds = new Map(Object.entries(LAYERS).map(([k, v]) => [v.gds[0] + '/' + v.gds[1], k]));
  const shapes = [], other = [];
  flat.layers.forEach((list, key) => {
    const name = byGds.get(key);
    if (!name || name === 'text') { other.push(key + ' (' + list.length + ')'); return; }
    list.forEach((q, i) => shapes.push({ layer: name, pts: q.pts || q, owner: q.owner || 'polygon ' + (i + 1) + ' on ' + key }));   // bare points, or { pts, owner }
  });
  const si = shapes.filter(s => s.layer === 'si'), drc = [], bb = s => s._b || (s._b = bboxOf([s]));
  si.forEach((s, i) => {
    const b0 = bb(s), nb = si.filter((t, j) => j !== i && !(bb(t)[0] > b0[2] + 0.01 || b0[0] > bb(t)[2] + 0.01 || bb(t)[1] > b0[3] + 0.01 || b0[1] > bb(t)[3] + 0.01));
    const covered = nb.length ? (x, y) => nb.some(t => { const b = bb(t); return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inPoly(t.pts, x, y); }) : null;
    const m = minWidth(s.pts, covered); if (m.w < R.width - 1e-9) drc.push({ rule: 'SI.W.1', x: m.at[0], y: m.at[1], msg: s.owner + ': ' + (m.w * 1000).toFixed(0) + ' nm wide, under ' + (R.width * 1000).toFixed(0) + ' nm' }); });
  // regions: polygons that touch or overlap merge
  const par = si.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const near = (a, b, m) => !(a[0] > b[2] + m || b[0] > a[2] + m || a[1] > b[3] + m || b[1] > a[3] + m);
  const order = si.map((s, i) => i).sort((p, q) => bb(si[p])[0] - bb(si[q])[0]);
  const dist = (A, B) => { let d = Infinity, at = null; const ea = edges(A), eb = edges(B); for (const e of ea) for (const f of eb) { const v = segDist(e[0], e[1], f[0], f[1]); if (v < d) { d = v; at = e[0]; } } return { d, at }; };
  const close = [];
  for (let x = 0; x < order.length; x++) {
    const i = order[x], a = bb(si[i]);
    for (let y = x + 1; y < order.length; y++) {
      const j = order[y], b = bb(si[j]); if (b[0] > a[2] + R.space) break; if (!near(a, b, R.space)) continue;
      const r = dist(si[i], si[j]);
      if (r.d <= 1e-6 || inPoly(si[j].pts, si[i].pts[0][0], si[i].pts[0][1]) || inPoly(si[i].pts, si[j].pts[0][0], si[j].pts[0][1])) par[find(i)] = find(j);
      else if (r.d < R.space - 1e-6) close.push({ i, j, d: r.d, at: [(Math.max(a[0], b[0]) + Math.min(a[2], b[2])) / 2, (Math.max(a[1], b[1]) + Math.min(a[3], b[3])) / 2] });   // where the two face each other
    }
  }
  const seen = new Set();
  close.forEach(c => { const k = [find(c.i), find(c.j)].sort().join('|'); if (find(c.i) === find(c.j) || seen.has(k)) return; seen.add(k); drc.push({ rule: 'SI.S.1', x: c.at[0], y: c.at[1], msg: si[c.i].owner + ' and ' + si[c.j].owner + ': ' + (c.d * 1000).toFixed(0) + ' nm apart, under ' + (R.space * 1000).toFixed(0) + ' nm' }); });
  const box = bboxOf(shapes.length ? shapes : [{ pts: [[0, 0], [1, 1]] }]), regions = new Set(si.map((_, i) => find(i))).size;
  return { gds: true, shapes, items: [], routes: [], pins: [], drc, bbox: [box[0] - 5, box[1] - 5, box[2] + 5, box[3] + 5], other, regions, o: { rules: R },
    lvs: { openPins: [], widthBad: [], overlaps: [], missing: [], lengths: [], rings: [], arms: [], nets: 0, comps: 0, wanted: 0 }, notes: [] };
}

// ---------------------------------------------------------------- GDS: the shapes, by layer, in µm
export function gdsPolys(L) {
  const polys = [];
  L.shapes.forEach(s => {
    const [ly, dt] = LAYERS[s.layer].gds;
    if (s.hole) {   // a ring: cut into two halves so that each is a simple polygon
      const n = s.pts.length, h = s.hole, m = Math.floor(n / 2);
      polys.push({ layer: ly, datatype: dt, points: s.pts.slice(0, m + 1).concat(h.slice(0, m + 1).reverse()) });
      polys.push({ layer: ly, datatype: dt, points: s.pts.slice(m).concat([s.pts[0]], [h[0]], h.slice(m).reverse()) });
    } else polys.push({ layer: ly, datatype: dt, points: s.pts });
  });
  return polys;
}
