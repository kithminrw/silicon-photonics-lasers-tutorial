// Photonics Playground: active cross-sections. A waveguide's cross-section with something that changes its index:
// a heater (the heat equation, steady and after a step of power), a PN junction (Poisson's equation with the carriers
// in quasi-equilibrium, then the Soref–Bennett relations), or Pockels electrodes on thin-film lithium niobate
// (Laplace's equation with the anisotropic permittivity). Each map is weighted by the waveguide's own TE0 mode
// (pg-fde.js), so the result is the change of n_eff, and from it the phase and loss against the drive.
// The models are those of Chapters 18 and 19 (figsrc/ch18_heater.py, figsrc/ch19_pn.py), solved here on 2D grids.
// A germanium photodiode (Chapter 21) is the fourth: the mode of the germanium-loaded waveguide gives how much of its
// absorption is in the germanium, and the page turns that into responsivity, capacitance and bandwidth.
// Units: µm for lengths unless stated; temperatures in K per (W/m) of heater; densities in cm⁻³.
import { gridLines, cellOf, solveTE } from './pg-fde.js';
import { LIB, slab3 } from './pg-materials.js';

// ---------------------------------------------------------------- materials
const DNDT = { si: 1.86e-4, ox: 1.0e-5, sin: 2.45e-5, ln: 3.3e-5, air: 0 };            // thermo-optic, /K at 1550 nm
const THERM = { si: [148, 1.63e6], ox: [1.38, 1.60e6], tin: [28, 2.85e6], air: [0.026, 1.2e3], sin: [20, 2.2e6], ln: [4.6, 2.9e6] };  // W/(m K), J/(m³ K)
const EPS_RF = { si: [11.7, 11.7], ox: [3.9, 3.9], air: [1, 1], ln: [27.9, 44.3] };   // x-cut LN: crystal z along x (ε33), crystal x vertical (ε11)
function nOf(mat, lam) {   // optical index per field component [x, y, z]
  if (mat === 'si') { const n = LIB.Si.n(lam); return [n, n, n]; }
  if (mat === 'ox') { const n = LIB.SiO2.n(lam); return [n, n, n]; }
  if (mat === 'sin') { const n = LIB.SiN.n(lam); return [n, n, n]; }
  if (mat === 'ln') { const e = LIB.LNe.n(lam), o = LIB.LNo.n(lam); return [e, o, o]; }
  return [1, 1, 1];
}
function ngOf(mat, lam) { const h = 1e-4, a = nOf(mat, lam - h), b = nOf(mat, lam + h), n = nOf(mat, lam); return n.map((v, c) => v - lam * (b[c] - a[c]) / (2 * h)); }
const Q = 1.602176634e-19, EPS0 = 8.8541878128e-12, VT = 0.02585, NI = 1.0e10;

export const XPF = {
  rib: { name: 'SOI rib: 220 nm, 90 nm slab', core: 'si', t: 0.22, slab: 0.09, w: 0.5, box: 2, clad: 'ox', cladT: 2.3, effects: ['heater', 'pn'] },
  strip: { name: 'SOI strip: 220 nm', core: 'si', t: 0.22, slab: 0, w: 0.5, box: 2, clad: 'ox', cladT: 2.3, effects: ['heater'] },
  sin: { name: 'SiN strip: 400 nm', core: 'sin', t: 0.4, slab: 0, w: 1.0, box: 2, clad: 'ox', cladT: 2.3, effects: ['heater'] },
  tfln: { name: 'Thin-film LiNbO₃ rib, x-cut: 600 nm film, 300 nm slab', core: 'ln', t: 0.6, slab: 0.3, w: 1.2, box: 2, clad: 'air', cladT: 0, effects: ['eo'] },
  gepd: { name: 'Ge on 220 nm Si: vertical PIN', core: 'si', t: 0.22, slab: 0, w: 4, box: 2, clad: 'ox', cladT: 2.3, effects: ['pd'] }
};

// ---------------------------------------------------------------- shared numerics
// cell-centred finite volumes: cells of (xs, ys), conductivity kx (across x-faces) and ky per cell (0: no cell), fixed
// cells (value, or NaN for free), and the four sides: null insulated, a number a fixed value. The symmetric matrix is
// stored as a lower band (bandwidth = the shorter side's cell count) for a banded Cholesky factorisation.
function fvSystem(xs, ys, kx, ky, fixed, bc) {
  const nx = xs.length - 1, ny = ys.length - 1, fastY = ny <= nx, b = fastY ? ny : nx, n = nx * ny, W = b + 1;
  const id = (i, j) => fastY ? i * ny + j : j * nx + i;
  const A = new Float64Array(n * W), rhs = new Float64Array(n);
  const put = (p, q, v) => { if (p < q) { const t = p; p = q; q = t; } A[p * W + p - q] += v; };
  const cx = i => 0.5 * (xs[i] + xs[i + 1]), cy = j => 0.5 * (ys[j] + ys[j + 1]);
  const ser = (d1, k1, d2, k2) => (k1 > 0 && k2 > 0) ? 1 / (d1 / (2 * k1) + d2 / (2 * k2)) : 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const p = id(i, j), dxp = xs[i + 1] - xs[i], dyp = ys[j + 1] - ys[j];
    if (!isNaN(fixed[p])) { A[p * W] = 1; rhs[p] = fixed[p]; continue; }
    if (kx[p] === 0 && ky[p] === 0) { A[p * W] = 1; continue; }
    const nb = [[i + 1, j, 0], [i - 1, j, 0], [i, j + 1, 1], [i, j - 1, 1]];
    nb.forEach(([a, c, dir]) => {
      const len = dir === 0 ? dyp : dxp;
      if (a < 0 || a >= nx || c < 0 || c >= ny) {   // the outer boundary
        const side = dir === 0 ? (a < 0 ? bc.left : bc.right) : (c < 0 ? bc.bottom : bc.top);
        if (side == null) return;
        const g = len * (dir === 0 ? kx[p] / (dxp / 2) : ky[p] / (dyp / 2)); put(p, p, g); rhs[p] += g * side; return;
      }
      const q = id(a, c), fq = !isNaN(fixed[q]);   // a fixed cell is a perfect conductor: only this cell's half resists
      const g = len * (dir === 0 ? (fq ? kx[p] / (dxp / 2) : ser(dxp, kx[p], xs[a + 1] - xs[a], kx[q])) : (fq ? ky[p] / (dyp / 2) : ser(dyp, ky[p], ys[c + 1] - ys[c], ky[q])));
      if (g === 0) return;
      put(p, p, g);
      if (!isNaN(fixed[q])) rhs[p] += g * fixed[q];
      else if (p > q) put(p, q, -g);   // each interior pair once (from its higher index)
    });
  }
  return { n, b, W, A, rhs, id, nx, ny, cx, cy };
}
function chol(n, b, A) {
  const W = b + 1;
  for (let i = 0; i < n; i++) {
    const j0 = Math.max(0, i - b), io = i * W + i;
    for (let j = j0; j <= i; j++) {
      const jo = j * W + j, k0 = Math.max(j0, j - b);
      let s = A[io - j];
      for (let k = k0; k < j; k++) s -= A[io - k] * A[jo - k];
      if (j < i) A[io - j] = s / A[j * W]; else A[i * W] = Math.sqrt(Math.max(s, 1e-300));
    }
  }
}
function cholSolve(n, b, L, x) {
  const W = b + 1;
  for (let i = 0; i < n; i++) { const io = i * W + i; let s = x[i]; for (let k = Math.max(0, i - b); k < i; k++) s -= L[io - k] * x[k]; x[i] = s / L[i * W]; }
  for (let i = n - 1; i >= 0; i--) { let s = x[i]; const kmax = Math.min(n - 1, i + b); for (let k = i + 1; k <= kmax; k++) s -= L[k * W + k - i] * x[k]; x[i] = s / L[i * W]; }
}
function bandMul(n, b, A, x, y) {   // y = A x for the symmetric band
  const W = b + 1; y.fill(0);
  for (let i = 0; i < n; i++) { const io = i * W + i; y[i] += A[i * W] * x[i]; for (let k = Math.max(0, i - b); k < i; k++) { const v = A[io - k]; y[i] += v * x[k]; y[k] += v * x[i]; } }
}
// paint: material of a point from rects painted in order
const paint = (rects, bg) => (x, y) => { for (let k = rects.length - 1; k >= 0; k--) { const r = rects[k]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return r.mat; } return bg; };
const linesOf = rects => { const xs = [], ys = []; rects.forEach(r => { xs.push(r.x0, r.x1); ys.push(r.y0, r.y1); }); return [xs, ys]; };

// ---------------------------------------------------------------- the mode
export function solveMode(spec) {
  const pf = XPF[spec.platform], lam = spec.lam, w = spec.w, t = pf.t, sl = pf.slab, mats = {}, N = {}, NG = {};
  ['si', 'ox', 'sin', 'ln', 'air'].forEach(k => { N[k] = nOf(k, lam); NG[k] = ngOf(k, lam); mats[k] = N[k].map(v => v * v); });
  const X = w / 2 + (pf.core === 'ln' ? 2.6 : sl > 0 ? 1.9 : 1.5), Y0 = -(pf.core === 'ln' ? 1.6 : 1.1), Y1 = t + (pf.core === 'ln' ? 1.4 : 1.1);
  const fx = Math.min(0.02, w / 24), fy = Math.min(0.01, t / 22);
  const rects = [{ x0: -99, x1: 99, y0: -99, y1: 0, mat: 'ox' }];
  if (sl > 0) rects.push({ x0: -99, x1: 99, y0: 0, y1: sl, mat: pf.core });
  rects.push({ x0: -w / 2, x1: w / 2, y0: 0, y1: t, mat: pf.core });
  const xs = gridLines(0, X, [w / 2], [[0, w / 2 + 0.05]], fx, 0.15, 1.15), ys = gridLines(Y0, Y1, [0, t, sl], [[-0.02, t + 0.02]], fy, 0.12, 1.15);
  const nb = N.ox[0], nf = N[pf.core][0], nc = N[pf.clad][0];
  const guess = slab3(nb, nf, nc, t, lam, 'TE', 0);
  const m = solveTE({ xs, ys, half: true, bg: pf.clad, rects }, mats, lam, { nGuess: isFinite(guess) ? guess + 0.02 : nf, wx: w / 2, wy: t / 2, cy: t / 2 });
  const ng = m.dneff((x, y, mt, c) => 2 * N[mt][c] * NG[mt][c])[0];
  const dndT = m.dneff((x, y, mt, c) => 2 * N[mt][c] * (DNDT[mt] || 0))[0];   // uniform heating
  return { m, N, NG, ng, dndT, rects };
}
function modePicture(M) {   // |E|² on the nodes, mirrored to the full width, for drawing
  const m = M.m, nx = m.nx, ny = m.ny, xs = [], I = [];
  for (let i = nx; i >= 1; i--) xs.push(-m.xs[i]); for (let i = 0; i <= nx; i++) xs.push(m.xs[i]);
  const cols = xs.length, rows = ny + 1, out = new Float32Array(cols * rows); let mx = 0;
  for (let q = 0; q < cols; q++) { const i = q < nx ? nx - q : q - nx; for (let j = 0; j <= ny; j++) { const v = m.I[i * (ny + 1) + j]; out[j * cols + q] = v; mx = Math.max(mx, v); } }
  for (let k = 0; k < out.length; k++) out[k] /= mx;
  void I;
  return { xs: Float64Array.from(xs), ys: Float64Array.from(m.ys), I: out };
}
// weights of the mode on the cells of another grid: Δn_eff = Σ_cell W_cell × (Δε in that cell), for the samples
// whose material passes 'use'; samples outside the grid go to 'outside'. Each sample stands for a small rectangle
// (hx × hy, from forEachSample) and is shared between the cells it overlaps in proportion to the overlap. Dropping
// it whole into the cell that holds its centre aliased: the rib mode's samples, 4.8 nm apart, against the PN grid's
// 5 nm cells left most cells 4 % light and one cell in every 125 nm (0.06 and 0.19 µm from the rib's centre) 92 %
// heavy, so V_πL jumped wherever a depletion edge crossed one (up to 12 % at 2e17 cm⁻³, Chapter 19).
function weightsOn(M, xs, ys, use) {
  const nx = xs.length - 1, ny = ys.length - 1, W = new Float64Array(nx * ny), fastY = ny <= nx; let outside = 0;
  // the cells [i0, i1] that [a, b] overlaps, with the overlap fractions
  const span = (g, n, a, b, out) => {
    out.length = 0; const lo = Math.max(a, g[0]), hi = Math.min(b, g[n]);
    if (!(hi > lo)) return 0;
    for (let i = cellOf(g, lo); i < n && g[i] < hi; i++) { const o = Math.min(hi, g[i + 1]) - Math.max(lo, g[i]); if (o > 0) out.push(i, o / (b - a)); }
    return (hi - lo) / (b - a);
  };
  const SX = [], SY = [];
  M.m.forEachSample((x, y, mt, c, f, hx, hy) => {
    const k = use(mt, c); if (!k) return;
    if (!(hx > 0 && hy > 0)) {   // no footprint given: the old point rule
      if (x < xs[0] || x > xs[nx] || y < ys[0] || y > ys[ny]) { outside += f * k; return; }
      const i = cellOf(xs, x), j = cellOf(ys, y); W[fastY ? i * ny + j : j * nx + i] += f * k; return;
    }
    const fx = span(xs, nx, x - hx / 2, x + hx / 2, SX), fy = span(ys, ny, y - hy / 2, y + hy / 2, SY);
    outside += f * k * (1 - fx * fy);
    for (let p = 0; p < SX.length; p += 2) for (let q = 0; q < SY.length; q += 2) {
      const i = SX[p], j = SY[q]; W[fastY ? i * ny + j : j * nx + i] += f * k * SX[p + 1] * SY[q + 1];
    }
  });
  return { W, outside };
}

// ---------------------------------------------------------------- heaters
export function solveHeater(spec, M, progress) {
  const pf = XPF[spec.platform], h = spec.heater, w = spec.w, t = pf.t, sl = pf.slab, TB = pf.box, DS = 40, WD = 40;
  const metal = h.type !== 'doped', wh = h.width || 2, hy0 = t + (h.height != null ? h.height : 1.68), hy1 = hy0 + 0.12, TC = Math.max(pf.cladT, hy1 + 0.28);
  const R = [{ x0: -WD, x1: WD, y0: -TB - DS, y1: -TB, mat: 'si' }, { x0: -WD, x1: WD, y0: -TB, y1: 0, mat: 'ox' }, { x0: -WD, x1: WD, y0: 0, y1: TC, mat: 'ox' }];
  const iso = h.iso || 'none', d = h.trench || 3;
  if (iso === 'trench') R.push({ x0: -d - 9, x1: -d, y0: -TB, y1: TC, mat: 'air' }, { x0: d, x1: d + 9, y0: -TB, y1: TC, mat: 'air' });
  if (iso === 'undercut') R.push({ x0: -12, x1: 12, y0: -TB - 6, y1: -TB, mat: 'air' });
  if (sl > 0) R.push({ x0: -2.5, x1: 2.5, y0: 0, y1: sl, mat: pf.core });
  R.push({ x0: -w / 2, x1: w / 2, y0: 0, y1: t, mat: pf.core });
  if (metal) R.push({ x0: -wh / 2, x1: wh / 2, y0: hy0, y1: hy1, mat: 'tin' });
  // heat made in: the TiN strip, or the doped core and the slab within 1.5 µm
  const src = metal ? (x, y) => Math.abs(x) <= wh / 2 && y >= hy0 && y <= hy1
    : (x, y) => (Math.abs(x) <= w / 2 && y >= 0 && y <= t) || (sl > 0 && Math.abs(x) <= 1.5 && y >= 0 && y <= sl);
  const Asrc = metal ? wh * 0.12 : w * t + (sl > 0 ? 2 * (1.5 - w / 2) * sl : 0);
  const [lx, ly] = linesOf(R), mat = paint(R, 'ox');
  const zx = [[-Math.max(1.6, w / 2 + 0.3), Math.max(1.6, w / 2 + 0.3)]]; if (metal) zx.push([-wh / 2 - 0.1, wh / 2 + 0.1]);
  const gr = h.grid || [0.04, 0.03, 1.5, 1.15];   // fine x, fine y, coarsest, growth per cell: G' within 0.4 % (plain) and 2 % (undercut) of a converged grid
  const xs = gridLines(-WD, WD, lx.concat(metal ? [] : [-1.5, 1.5]), zx, gr[0], gr[2], gr[3]);
  const ys = gridLines(-TB - DS, TC, ly, [[-0.05, t + 0.05]].concat(metal ? [[hy0 - 0.05, hy1 + 0.05]] : []), gr[1], gr[2], gr[3]);
  const nx = xs.length - 1, ny = ys.length - 1, n = nx * ny, k = new Float64Array(n), rc = new Float64Array(n), q = new Float64Array(n), fixed = new Float64Array(n).fill(NaN);
  const fastY = ny <= nx, id = (i, j) => fastY ? i * ny + j : j * nx + i, area = new Float64Array(n), core = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const p = id(i, j), x = 0.5 * (xs[i] + xs[i + 1]), y = 0.5 * (ys[j] + ys[j + 1]), mt = mat(x, y), a = (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
    k[p] = THERM[mt][0]; rc[p] = THERM[mt][1] * a * 1e-12; area[p] = a;
    if (src(x, y)) q[p] = a / Asrc;   // 1 W per metre of heater in all
    if (Math.abs(x) <= w / 2 && y >= 0 && y <= t) core.push(p);
  }
  const sys = fvSystem(xs, ys, k, k, fixed, { bottom: 0, top: null, left: null, right: null });
  const K = Float64Array.from(sys.A), L = Float64Array.from(sys.A); chol(n, sys.b, L);
  const T = Float64Array.from(q); cholSolve(n, sys.b, L, T);
  let ac = 0, tc = 0; core.forEach(p => { ac += area[p]; tc += T[p] * area[p]; });
  const dTcore = tc / ac, Gp = 1 / dTcore;   // K per (W/m), W/(m K)
  const WM = weightsOn(M, xs, ys, (mt, c) => 2 * M.N[mt][c] * (DNDT[mt] || 0));
  let dnW = 0; for (let p = 0; p < n; p++) dnW += WM.W[p] * T[p];          // Δn_eff per (W/m) of heater, the mode's own average
  const lam = spec.lam * 1e-6, Ppi = lam / (2 * dnW) * 1e3, PpiCore = lam * Gp / (2 * M.dndT) * 1e3;
  progress && progress('steady state done; stepping the heat equation in time');
  // ---- the step response: BDF2 (second order; implicit Euler for the very first step), the time step doubling every 6
  // steps from 1 ns. The first step of each band has twice the step before it, so it takes the variable-step BDF2
  // weights (w = 2) and a matrix of its own; the rest the constant-step ones. (Implicit Euler alone left the 10-90 % rise
  // about 10 % long, as it did in Chapter 18's own model before it changed to BDF2.)
  const ts = [0], rCore = [0], rMode = [0]; let u = new Float64Array(n), uo = new Float64Array(n), tnow = 0, first = true;
  const A2 = new Float64Array(K.length), A1 = new Float64Array(K.length), rhs = new Float64Array(n);
  for (let band = 0; band < 26 && tnow < 8e-3; band++) {
    const dt = 1e-9 * Math.pow(2, band), w = first ? 0 : 2;
    // a0 u(n+1) - a1 u(n) + a2 u(n-1) = dt (q - K u(n+1)) / rc: w = 0 implicit Euler, w = 2 the band's first step, w = 1 the rest
    const co = ww => ww === 0 ? [1, 1, 0] : [(1 + 2 * ww) / (1 + ww), 1 + ww, ww * ww / (1 + ww)];
    const [b0, b1, b2] = co(w), [g0, g1, g2] = co(1);
    A1.set(K); for (let p = 0; p < n; p++) A1[p * sys.W] += b0 * rc[p] / dt; chol(n, sys.b, A1);
    A2.set(K); for (let p = 0; p < n; p++) A2[p * sys.W] += g0 * rc[p] / dt; chol(n, sys.b, A2);
    for (let s = 0; s < 6; s++) {
      const [A, a1, a2] = s === 0 ? [A1, b1, b2] : [A2, g1, g2];
      for (let p = 0; p < n; p++) rhs[p] = rc[p] / dt * (a1 * u[p] - a2 * uo[p]) + q[p];
      cholSolve(n, sys.b, A, rhs); uo = u; u = Float64Array.from(rhs); tnow += dt; first = false;
      let c1 = 0, c2 = 0; core.forEach(p => { c1 += u[p] * area[p]; }); for (let p = 0; p < n; p++) c2 += WM.W[p] * u[p];
      ts.push(tnow); rCore.push(c1 / ac / dTcore); rMode.push(c2 / dnW);
    }
  }
  const cross = (r, v) => { for (let i = 1; i < r.length; i++) if (r[i] >= v) { const f = (v - r[i - 1]) / (r[i] - r[i - 1]); return Math.exp(Math.log(Math.max(ts[i - 1], 1e-12)) * (1 - f) + Math.log(ts[i]) * f); } return NaN; };
  // crosstalk: the temperature at the waveguide's height against distance, over the heated guide's
  const jy = cellOf(ys, t / 2), xt = [], ft = [];
  for (let i = 0; i < nx; i++) { const x = 0.5 * (xs[i] + xs[i + 1]); if (x >= 0 && x <= 12.01) { xt.push(x); ft.push(T[id(i, jy)] / dTcore); } }
  // the map, cropped, for the picture
  const win = [-12, 12, Math.max(-TB - 2.5, ys[0]), TC], i0 = cellOf(xs, win[0]), i1 = cellOf(xs, win[1]), j0 = cellOf(ys, win[2]), j1 = ny - 1;
  const mxs = xs.slice(i0, i1 + 2), mys = ys.slice(j0, j1 + 2), mT = new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1)), mM = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { mT[(j - j0) * (i1 - i0 + 1) + (i - i0)] = T[id(i, j)] / dTcore; }
  for (let j = j0; j <= j1; j++) { const row = []; for (let i = i0; i <= i1; i++) row.push(mat(0.5 * (xs[i] + xs[i + 1]), 0.5 * (ys[j] + ys[j + 1]))); mM.push(row); }
  return { kind: 'heater', Gp, dTcore, dnPerWm: dnW, Ppi, PpiCore, dndT: M.dndT,
    t10: cross(rCore, 0.1), t63: cross(rCore, 1 - Math.exp(-1)), t90: cross(rCore, 0.9), t10m: cross(rMode, 0.1), t90m: cross(rMode, 0.9),
    step: { t: ts, core: rCore, mode: rMode }, crosstalk: { x: xt, f: ft },
    map: { xs: mxs, ys: mys, v: mT, mats: mM }, grid: [nx, ny], heaterBox: metal ? [-wh / 2, wh / 2, hy0, hy1] : null, cladTop: TC, rects: R };
}

// ---------------------------------------------------------------- PN junctions
// Poisson's equation in the silicon, ∇·(ε ∇ψ) = −q (p − n + N_D − N_A), with Boltzmann carriers whose quasi-Fermi
// levels are those of their own contacts (p: 0 V, n: the reverse bias V), the oxide insulating, and ohmic contacts at
// the ends of the p++ and n++ regions. Newton's method, the bias stepped from 0.
function soref(n, p, lam) {   // 1550 nm Soref–Bennett: [Δn, Δα in 1/cm] → Δn + iκ
  const dn = -(8.8e-22 * n + 8.5e-18 * Math.pow(p, 0.8)), da = 8.5e-18 * n + 6.0e-18 * p;
  return [dn, da * lam * 1e-4 / (4 * Math.PI)];
}
export function dopingOf(spec) {
  const p = spec.pn, xj = p.xj || 0, xc = p.xc || 1.2, Nc = 1e20, L = p.shape === 'L', hL = p.hL || 0.1, xL = p.xL != null ? p.xL : -0.15;
  return (x, y) => x <= -xc ? -Nc : x >= xc ? Nc : (x >= xj || (L && y < hL && x >= xL)) ? p.Nd : -p.Na;
}
export function solvePN(spec, M, progress) {
  const pf = XPF[spec.platform], p = spec.pn, w = spec.w, t = pf.t, sl = pf.slab, xc = p.xc || 1.2, xd = xc + 0.3, xj = p.xj || 0;
  const L = p.shape === 'L', hL = p.hL || 0.1, xL = p.xL != null ? p.xL : -0.15, C = dopingOf(spec);
  const zx = [[xj - 0.25, xj + 0.25]]; if (L) zx.push([xL - 0.05, xj + 0.05]);
  const xs = gridLines(-xd, xd, [-w / 2, w / 2, xj, -xc, xc].concat(L ? [xL] : []), zx, 0.005, 0.03, 1.1);
  const ys = gridLines(0, t, [sl].concat(L ? [hL] : []), [[0, t]], 0.005, 0.005, 1.0);
  const nx = xs.length - 1, ny = ys.length - 1, n = nx * ny, fastY = ny <= nx, id = (i, j) => fastY ? i * ny + j : j * nx + i;
  const eps = new Float64Array(n), dop = new Float64Array(n), area = new Float64Array(n), fixed = new Float64Array(n).fill(NaN), isSi = new Uint8Array(n);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const q = id(i, j), x = 0.5 * (xs[i] + xs[i + 1]), y = 0.5 * (ys[j] + ys[j + 1]);
    if (Math.abs(x) <= w / 2 || y <= sl) { isSi[q] = 1; eps[q] = 11.7; dop[q] = C(x, y); area[q] = (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]); }
  }
  const Vs = [], Vmax = p.Vmax != null ? p.Vmax : 4; for (let v = 0; v <= Vmax + 1e-9; v += 0.25) Vs.push(+v.toFixed(2));
  const K = Q * 1e6 * 1e-12 / (EPS0 * VT);   // ψ in units of kT/q, densities in cm⁻³, lengths in µm
  const neutral = (c, phi) => phi + Math.asinh(c / (2 * NI));
  let psi = new Float64Array(n); for (let q = 0; q < n; q++) if (isSi[q]) psi[q] = neutral(dop[q], dop[q] > 0 ? 0 : 0);
  const sols = []; let newtonTotal = 0;
  for (const V of Vs) {
    const Pn = V / VT, Pp = 0;
    const sys = fvSystem(xs, ys, eps, eps, fixed, { left: neutral(-1e20, Pp), right: neutral(1e20, Pn), top: null, bottom: null });
    const Kb = sys.A, y = new Float64Array(n), J = new Float64Array(Kb.length), R = new Float64Array(n);
    let it = 0, dmax = 1;
    for (it = 0; it < 80 && dmax > 1e-9; it++) {
      bandMul(n, sys.b, Kb, psi, y);
      J.set(Kb);
      for (let q = 0; q < n; q++) {
        if (!isSi[q]) { R[q] = 0; continue; }
        const nn = NI * Math.exp(psi[q] - Pn), pp = NI * Math.exp(Pp - psi[q]);
        R[q] = -y[q] + sys.rhs[q] + K * area[q] * (pp - nn + dop[q]);
        J[q * sys.W] += K * area[q] * (pp + nn);
      }
      chol(n, sys.b, J); cholSolve(n, sys.b, J, R);
      dmax = 0;
      for (let q = 0; q < n; q++) { let d = R[q]; const a = Math.abs(d); if (a > 1) d = Math.sign(d) * (1 + Math.log(a)); psi[q] += d; dmax = Math.max(dmax, a); }
    }
    newtonTotal += it;
    const ne = new Float32Array(n), pe = new Float32Array(n); let charge = 0;
    for (let q = 0; q < n; q++) if (isSi[q]) { ne[q] = NI * Math.exp(psi[q] - Pn); pe[q] = NI * Math.exp(Pp - psi[q]); if (dop[q] > 0) charge += (pe[q] - ne[q] + dop[q]) * area[q]; }
    sols.push({ V, n: ne, p: pe, Q: Q * charge * 1e-12, it, psi0: Float32Array.from(psi) });   // C per µm of length
    progress && progress('PN junction: ' + V.toFixed(2) + ' V reverse bias solved');
  }
  // the mode's weights on this grid, and outside it (the slab beyond the contacts: p++ and n++)
  const nsi = M.N.si[0], WM = weightsOn(M, xs, ys, (mt, c) => mt === 'si' ? 1 : 0);
  let outRe = 0, outIm = 0;
  M.m.forEachSample((x, y, mt, c, f, hx) => {   // the share of each sample beyond the grid (weightsOn has the rest)
    if (mt !== 'si') return;
    const fo = hx > 0 ? 1 - Math.max(0, Math.min(x + hx / 2, xs[nx]) - Math.max(x - hx / 2, xs[0])) / hx : (x >= xs[0] && x <= xs[nx]) ? 0 : 1;
    if (!(fo > 0)) return;
    const s = x < 0 ? soref(0, 1e20, spec.lam) : soref(1e20, 0, spec.lam); outRe += fo * f * 2 * nsi * s[0]; outIm += fo * f * 2 * nsi * s[1];
  });
  const dne = [], dk = [], loss = [], VpiL = [], Cap = [];
  sols.forEach(s => {
    let re = outRe, im = outIm;
    for (let q = 0; q < n; q++) { const wq = WM.W[q]; if (!wq || !isSi[q]) continue; const d = soref(s.n[q], s.p[q], spec.lam); re += wq * 2 * nsi * d[0]; im += wq * 2 * nsi * d[1]; }
    dne.push(re); dk.push(im); loss.push(4.343 * 4 * Math.PI * im / (spec.lam * 1e-4));
  });
  sols.forEach((s, k) => {
    VpiL.push(k === 0 ? NaN : spec.lam * 1e-4 * s.V / (2 * Math.abs(dne[k] - dne[0])));
    const a = Math.max(0, k - 1), b = Math.min(sols.length - 1, k + 1); Cap.push(Math.abs(sols[b].Q - sols[a].Q) / (sols[b].V - sols[a].V) * 1e15);   // fF/µm
  });
  // the depletion width across the rib at mid-height: where the net charge exceeds half the doping
  const width = s => { const j = cellOf(ys, (sl + t) / 2); let lo = Infinity, hi = -Infinity; for (let i = 0; i < nx; i++) { const q = id(i, j), x = 0.5 * (xs[i] + xs[i + 1]); if (!isSi[q] || Math.abs(x) > w / 2) continue; const rho = s.p[q] - s.n[q] + dop[q]; if (Math.abs(rho) > 0.5 * Math.abs(dop[q])) { lo = Math.min(lo, xs[i]); hi = Math.max(hi, xs[i + 1]); } } return isFinite(lo) ? hi - lo : 0; };
  const vbi = VT * Math.log(p.Na * p.Nd / (NI * NI)), Wd = V => 1e6 * Math.sqrt(2 * 11.7 * EPS0 * (vbi + V) * (p.Na + p.Nd) * 1e-6 / (Q * p.Na * p.Nd));
  return { kind: 'pn', V: Vs, dneff: dne, dk, loss, VpiL, C: Cap, vbi, W0: width(sols[0]), W0analytic: Wd(0), W2: width(sols[Math.min(sols.length - 1, 8)]), W2analytic: Wd(2),
    newton: newtonTotal, grid: [nx, ny], xs, ys, isSi, dop: Float32Array.from(dop), sols: sols.map(s => ({ V: s.V, n: s.n, p: s.p })), fastY };
}

// ---------------------------------------------------------------- Pockels electrodes (x-cut thin-film LiNbO₃)
export function solvePockels(spec, M) {
  const pf = XPF[spec.platform], e = spec.eo, w = spec.w, t = pf.t, sl = pf.slab, TB = pf.box, g = e.gap || 5, r33 = (e.r33 || 30.9) * 1e-6;   // µm/V
  const R = [{ x0: -40, x1: 40, y0: -10, y1: -TB, mat: 'si' }, { x0: -40, x1: 40, y0: -TB, y1: 0, mat: 'ox' }, { x0: -40, x1: 40, y0: 0, y1: sl, mat: 'ln' },
    { x0: -w / 2, x1: w / 2, y0: sl, y1: t, mat: 'ln' }, { x0: -g / 2 - 8, x1: -g / 2, y0: sl, y1: sl + 0.8, mat: 'gnd' }, { x0: g / 2, x1: g / 2 + 8, y0: sl, y1: sl + 0.8, mat: 'sig' }];
  const [lx, ly] = linesOf(R), mat = paint(R, 'air');
  const xs = gridLines(-40, 40, lx, [[-g / 2 - 0.5, g / 2 + 0.5]], 0.05, 2, 1.15), ys = gridLines(-10, 20, ly, [[-0.3, sl + 1.0]], 0.025, 2, 1.15);
  const nx = xs.length - 1, ny = ys.length - 1, n = nx * ny, kx = new Float64Array(n), ky = new Float64Array(n), fixed = new Float64Array(n).fill(NaN);
  const fastY = ny <= nx, id = (i, j) => fastY ? i * ny + j : j * nx + i;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const q = id(i, j), mt = mat(0.5 * (xs[i] + xs[i + 1]), 0.5 * (ys[j] + ys[j + 1]));
    if (mt === 'gnd') fixed[q] = 0; else if (mt === 'sig') fixed[q] = 1; else { kx[q] = EPS_RF[mt][0]; ky[q] = EPS_RF[mt][1]; }
  }
  const sys = fvSystem(xs, ys, kx, ky, fixed, { left: null, right: null, top: null, bottom: null });
  chol(n, sys.b, sys.A); const phi = Float64Array.from(sys.rhs); cholSolve(n, sys.b, sys.A, phi);
  const Ex = new Float64Array(n);   // V/µm for 1 V on the signal electrode
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1);
    Ex[id(i, j)] = -(phi[id(b, j)] - phi[id(a, j)]) / (0.5 * (xs[b] + xs[b + 1]) - 0.5 * (xs[a] + xs[a + 1]));
  }
  const ne = M.N.ln[0];
  const dn1 = M.m.dneff((x, y, mt, c) => { if (mt !== 'ln' || c !== 0) return null; return -Math.pow(ne, 4) * r33 * Ex[id(cellOf(xs, x), cellOf(ys, y))]; })[0];   // Δεx = 2 n Δn = −n⁴ r33 E
  const VpiL = spec.lam / (2 * Math.abs(dn1)) * 1e-4 / (e.pushpull ? 2 : 1);   // V·cm
  const Gamma = Math.abs(dn1) / (0.5 * ne * ne * ne * r33 / g), Ec = Math.abs(Ex[id(cellOf(xs, 0), cellOf(ys, (sl + t) / 2))]) * g;
  const win = [-g / 2 - 3, g / 2 + 3, -2, 2.5], i0 = cellOf(xs, win[0]), i1 = cellOf(xs, win[1]), j0 = cellOf(ys, win[2]), j1 = cellOf(ys, win[3]);
  const mv = new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1)), mE = new Float32Array(mv.length), mM = [];
  for (let j = j0; j <= j1; j++) { const row = []; for (let i = i0; i <= i1; i++) { const k = (j - j0) * (i1 - i0 + 1) + (i - i0); mv[k] = phi[id(i, j)]; mE[k] = Ex[id(i, j)] * g; row.push(mat(0.5 * (xs[i] + xs[i + 1]), 0.5 * (ys[j] + ys[j + 1]))); } mM.push(row); }
  return { kind: 'eo', dneffPerV: dn1, VpiL, VpiL1: spec.lam / (2 * Math.abs(dn1)) * 1e-4, Gamma, Ecentre: Ec, gap: g, r33: e.r33 || 30.9, ne, pushpull: !!e.pushpull,
    map: { xs: xs.slice(i0, i1 + 2), ys: ys.slice(j0, j1 + 2), v: mv, E: mE, mats: mM }, grid: [nx, ny] };
}

// ---------------------------------------------------------------- germanium photodiodes (Chapter 21)
// A vertical PIN on a silicon waveguide, as in Worked Example 21.1 and Figure 21.1(a): p-doped silicon, 220 nm thick
// and 1 µm wider than the germanium on each side (its contacts sit there), intrinsic germanium of thickness d and an
// n⁺ germanium cap of 100 nm, in oxide. Germanium's index is about 4.3 (Appendix B), above silicon's, so the mode is
// pulled up into it. The share of the mode's absorption that is in the germanium is
//   Γ = Σ_Ge 2 n_Ge ∂n_eff/∂ε,
// from the same perturbation weights as the other effects, so that the mode loses Γ α_Ge (α_Ge: germanium's own).
export const N_GE = 4.3, PD_CAP = 0.1;
function solvePD(spec) {
  const lam = spec.lam, w = spec.w, d = spec.pd.d, t = 0.22, top = t + d + PD_CAP, sx = w / 2 + 1, N = {}, NG = {}, mats = {};
  ['si', 'ox', 'air'].forEach(k => { N[k] = nOf(k, lam); NG[k] = ngOf(k, lam); });
  N.ge = [N_GE, N_GE, N_GE]; NG.ge = N.ge;
  Object.keys(N).forEach(k => { mats[k] = N[k].map(v => v * v); });
  const rects = [{ x0: -99, x1: 99, y0: -99, y1: 0, mat: 'ox' }, { x0: -sx, x1: sx, y0: 0, y1: t, mat: 'si' }, { x0: -w / 2, x1: w / 2, y0: t, y1: top, mat: 'ge' }];
  const xs = gridLines(0, sx + 1.5, [w / 2, sx], [[0, w / 2 + 0.1]], Math.min(0.04, w / 40), 0.15, 1.15);
  const ys = gridLines(-1.2, top + 1.2, [0, t, t + d, top], [[-0.05, top + 0.05]], 0.012, 0.12, 1.15);
  const guess = slab3(N.ox[0], N_GE, N.ox[0], top, lam, 'TE', 0);   // above the mode: the stack as if all germanium
  const m = solveTE({ xs, ys, half: true, bg: 'ox', rects }, mats, lam, { nGuess: guess + 0.02, wx: w / 2, wy: (top - t) / 2, cy: (t + top) / 2 });
  const ng = m.dneff((x, y, mt, c) => 2 * N[mt][c] * NG[mt][c])[0];
  const Gamma = m.dneff((x, y, mt, c) => mt === 'ge' ? 2 * N_GE : null)[0];
  return { M: { m, N, NG, ng, dndT: 0, rects }, Gamma };
}

// Section 21.3, from the mode's Γ and the set-up: absorbed share and responsivity over L (µm), the diode's capacitance
// (ε A / d plus the parasitics), and its RC, transit (0.45 v_sat / d) and combined bandwidths; germanium ε_r = 16.2 and
// v_sat = 6 × 10⁴ m/s, as in Worked Example 21.1. d and gamma override the set-up's (for curves and comparisons).
const EPSR_GE = 16.2, VSAT_GE = 6e4;
export function pdNumbers(r, L, d, gamma) {
  const s = r.spec, p = s.pd, dd = d || p.d, a = (gamma == null ? r.Gamma : gamma) * p.alpha;   // modal absorption, 1/cm
  const absb = 1 - Math.exp(-a * L * 1e-4), resp = p.eta * p.cpl * absb * s.lam / 1.23984;
  const Cj = EPS0 * EPSR_GE * (s.w * L * 1e-12) / (dd * 1e-6), C = Cj + p.Cp * 1e-15;
  const fRC = 1 / (2 * Math.PI * p.Rl * C), ft = 0.45 * VSAT_GE / (dd * 1e-6), f3 = 1 / Math.sqrt(1 / (fRC * fRC) + 1 / (ft * ft));
  return { a, absb, resp, Cj, C, fRC, ft, f3, L95: -Math.log(0.05) / a * 1e4 };
}

// ---------------------------------------------------------------- a part for the Circuits tab
// a waveguide section whose n_eff moves with its drive: neff and ng of the undriven guide, Δn_eff against the drive
// (a table, or P/Pπ for a heater), and its loss; bw (GHz) is the drive's own bandwidth for time-domain runs
export function circuitPart(r) {
  if (r.kind === 'pd') return null;   // its numbers depend on the length set on the page, which makes the part (pg-acttab.js)
  const s = r.spec, pf = XPF[s.platform], m = r.mode;
  if (r.kind === 'heater') return { kind: 'heater', unit: 'mW', name: 'heater, ' + (s.heater.type === 'doped' ? 'doped Si' : 'TiN') + (s.heater.iso && s.heater.iso !== 'none' ? ', ' + s.heater.iso : ''),
    lam0: s.lam, neff: +m.neff.toFixed(6), ng: +m.ng.toFixed(5), Ppi: +r.Ppi.toFixed(4), loss0: 2, dmax: +(2.2 * r.Ppi).toFixed(1), bw: +(0.35 / (r.t90 - r.t10) / 1e9).toFixed(7), src: pf.name };
  if (r.kind === 'pn') return { kind: 'pn', unit: 'V', name: 'PN ' + (s.pn.shape === 'L' ? 'L-shaped' : 'lateral') + ', ' + s.pn.Na.toExponential(0) + ' / ' + s.pn.Nd.toExponential(0),
    lam0: s.lam, neff: +(m.neff + r.dneff[0]).toFixed(6), ng: +m.ng.toFixed(5), d: r.V.slice(), dn: r.dneff.map(v => +(v - r.dneff[0]).toExponential(5)), loss: r.loss.map(v => +v.toFixed(4)), dmax: r.V[r.V.length - 1], bw: 30, src: pf.name };
  const k = r.dneffPerV;   // one arm; push-pull is two parts driven in opposite directions
  return { kind: 'eo', unit: 'V', name: 'Pockels, ' + r.gap + ' µm gap', lam0: s.lam, neff: +m.neff.toFixed(6), ng: +m.ng.toFixed(5), d: [-20, 20], dn: [+(-20 * k).toExponential(5), +(20 * k).toExponential(5)], loss: [0.3, 0.3], dmax: 20, dmin: -20, bw: 100, src: pf.name };
}

// ---------------------------------------------------------------- everything for one spec (the worker's entry)
export function solveActive(spec, progress) {
  const t0 = Date.now();
  if (spec.effect === 'pd') {
    progress && progress('solving the mode of the germanium-loaded waveguide');
    const P = solvePD(spec), m = P.M.m;
    return { kind: 'pd', Gamma: P.Gamma, grid: [m.nx, m.ny], spec, ms: Date.now() - t0,
      mode: { neff: m.neff, ng: P.M.ng, te: m.te, dndT: 0, residual: m.residual, unknowns: m.unknowns, pic: modePicture(P.M) } };
  }
  progress && progress('solving the waveguide mode');
  const M = solveMode(spec);
  const mode = { neff: M.m.neff, ng: M.ng, te: M.m.te, dndT: M.dndT, residual: M.m.residual, unknowns: M.m.unknowns, pic: modePicture(M) };
  progress && progress('mode found: n_eff ' + M.m.neff.toFixed(4) + '; solving the ' + (spec.effect === 'heater' ? 'heat equation' : spec.effect === 'pn' ? 'carriers' : 'electric field'));
  const r = spec.effect === 'heater' ? solveHeater(spec, M, progress) : spec.effect === 'pn' ? solvePN(spec, M, progress) : solvePockels(spec, M);
  r.mode = mode; r.spec = spec; r.ms = Date.now() - t0;
  return r;
}
