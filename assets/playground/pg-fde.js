// Photonics Playground: a full-vector mode solver for a waveguide cross-section, by finite differences on a Yee grid
// (the formulation of the commercial "FDE" solvers). With fields ∝ exp(i(βz − ωt)) and H in units of E (η0 H),
// eliminating Ez and Hz from Maxwell's equations leaves β E_t = P H_t and β H_t = Q E_t, so β² E_t = P Q E_t for the
// transverse electric field. The grid is non-uniform with every material edge on a grid line, and the permittivity
// is averaged over each Yee cell: harmonic across an interface, arithmetic along it, per field component, so
// diagonal anisotropy (lithium niobate) is allowed. The fundamental TE mode is found by inverse iteration with a
// shift above it, on a banded LU factorisation. The guides here are mirror-symmetric, so only x ≥ 0 is solved, with
// an electric wall at x = 0 that the TE0 mode (Ex even) satisfies.
//
// First-order perturbation theory then gives the change of n_eff for any small change of the permittivity:
//   Δn_eff = ∫ Δε |E|² dA / (2 Re ∫ (E × H*)·ẑ dA),
// evaluated through the same cell averages (their exact linearisation), so that it is the derivative of this
// discrete eigenvalue. forEachSample() exposes it point by point, so heat, carrier and field maps on other grids
// can be weighted by the mode.

// ---------------------------------------------------------------- grids
// grid lines on [lo, hi]: every value in 'must', spacing 'fine' inside the zones [a, b], growing by the factor
// 'grow' per cell away from them, up to 'coarse'
export function gridLines(lo, hi, must, zones, fine, coarse, grow) {
  const pts = [lo, hi].concat(must.filter(v => v > lo + 1e-9 && v < hi - 1e-9)).sort((a, b) => a - b), keys = [];
  pts.forEach(v => { if (!keys.length || v - keys[keys.length - 1] > 1e-7) keys.push(v); });
  const dist = x => { let d = Infinity; zones.forEach(([a, b]) => { d = Math.min(d, x < a ? a - x : x > b ? x - b : 0); }); return isFinite(d) ? d : 1e9; };
  const h = x => Math.min(coarse, fine + (grow - 1) * dist(x));
  const out = [keys[0]];
  for (let k = 0; k + 1 < keys.length; k++) {
    const a = keys[k], b = keys[k + 1], m = 400, F = [0];
    for (let i = 1; i <= m; i++) F.push(F[i - 1] + (b - a) / m / h(a + (b - a) * (i - 0.5) / m));
    const n = Math.max(1, Math.ceil(F[m] - 1e-6));
    for (let q = 1; q < n; q++) { const t = F[m] * q / n; let i = 1; while (F[i] < t) i++; out.push(a + (b - a) * (i - 1 + (t - F[i - 1]) / (F[i] - F[i - 1])) / m); }
    out.push(b);
  }
  return Float64Array.from(out);
}
// index of the cell of sorted grid lines g that holds v (clamped)
export function cellOf(g, v) {
  let lo = 0, hi = g.length - 2;
  if (v <= g[0]) return 0; if (v >= g[hi + 1]) return hi;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g[m] <= v) lo = m; else hi = m - 1; }
  return lo;
}

// ---------------------------------------------------------------- banded LU with partial pivoting (as LAPACK dgbtrf/dgbtrs)
// row r of A is stored at r*W, columns r-kl .. r+kl+ku (the extra kl hold the fill-in that pivoting makes)
export function bandLU(n, kl, ku, A) {
  const W = 2 * kl + ku + 1, piv = new Int32Array(n);
  for (let k = 0; k < n; k++) {
    const rmax = Math.min(n - 1, k + kl), cmax = Math.min(n - 1, k + kl + ku);
    let p = k, best = Math.abs(A[k * W + kl]);
    for (let r = k + 1; r <= rmax; r++) { const v = Math.abs(A[r * W + k - r + kl]); if (v > best) { best = v; p = r; } }
    piv[k] = p;
    if (p !== k) { const ko = k * W - k + kl, po = p * W - p + kl; for (let c = k; c <= cmax; c++) { const t = A[ko + c]; A[ko + c] = A[po + c]; A[po + c] = t; } }
    const ko = k * W - k + kl, d = A[ko + k]; if (d === 0) continue;
    for (let r = k + 1; r <= rmax; r++) {
      const ro = r * W - r + kl, f = A[ro + k] / d; if (f === 0) continue;
      A[ro + k] = f;
      for (let c = k + 1; c <= cmax; c++) A[ro + c] -= f * A[ko + c];
    }
  }
  return piv;
}
export function bandLUSolve(n, kl, ku, A, piv, b) {
  const W = 2 * kl + ku + 1;
  for (let k = 0; k < n; k++) {
    const p = piv[k]; if (p !== k) { const t = b[k]; b[k] = b[p]; b[p] = t; }
    const bk = b[k]; if (bk === 0) continue;
    const rmax = Math.min(n - 1, k + kl);
    for (let r = k + 1; r <= rmax; r++) b[r] -= A[r * W + k - r + kl] * bk;
  }
  for (let k = n - 1; k >= 0; k--) {
    const ko = k * W - k + kl, cmax = Math.min(n - 1, k + kl + ku); let s = b[k];
    for (let c = k + 1; c <= cmax; c++) s -= A[ko + c] * b[c];
    b[k] = s / A[ko + k];
  }
}

// ---------------------------------------------------------------- the solver
// geo: { xs, ys: grid lines (xs[0] = 0 is the mirror plane when half), half, bg: material, rects: [{ x0, x1, y0, y1, mat }] }
// mats: { name: [εx, εy, εz] } at the wavelength; later rects paint over earlier ones. Returns the TE0 mode.
export function solveTE(geo, mats, lam, opt) {
  opt = opt || {};
  const xs = geo.xs, ys = geo.ys, nx = xs.length - 1, ny = ys.length - 1, k0 = 2 * Math.PI / lam, S = opt.sub || 4;
  const matAt = (x, y) => { const ax = geo.half ? Math.abs(x) : x; for (let k = geo.rects.length - 1; k >= 0; k--) { const r = geo.rects[k]; if (ax >= r.x0 && ax <= r.x1 && y >= r.y0 && y <= r.y1) return r.mat; } return geo.bg; };
  const xc = i => 0.5 * (xs[i] + xs[i + 1]), yc = j => 0.5 * (ys[j] + ys[j + 1]);
  const dx = i => xs[i + 1] - xs[i], dy = j => ys[j + 1] - ys[j], dxc = i => xc(i) - xc(i - 1), dyc = j => yc(j) - yc(j - 1);
  const NN = (nx + 1) * (ny + 1), node = (i, j) => i * (ny + 1) + j;
  const fastX = nx <= ny, NU = 2 * NN;
  const id = (i, j, c) => 2 * (fastX ? j * (nx + 1) + i : i * (ny + 1) + j) + c;
  const exOK = (i, j) => i >= 0 && i < nx && j >= 1 && j < ny, eyOK = (i, j) => i >= 1 && i < nx && j >= 0 && j < ny;
  // the Yee cell of each component: Ex at (xc_i, y_j), Ey at (x_i, yc_j), Ez at (x_i, y_j)
  const cellBox = (c, i, j) => c === 0 ? [xs[i], xs[i + 1], j > 0 ? yc(j - 1) : ys[0], j < ny ? yc(j) : ys[ny]]
    : c === 1 ? [i > 0 ? xc(i - 1) : xs[0], i < nx ? xc(i) : xs[nx], ys[j], ys[j + 1]]
    : [i > 0 ? xc(i - 1) : xs[0], i < nx ? xc(i) : xs[nx], j > 0 ? yc(j - 1) : ys[0], j < ny ? yc(j) : ys[ny]];
  // averaged permittivity of component c: harmonic along its own direction, arithmetic across
  const epsAvg = (c, i, j) => {
    const [x0, x1, y0, y1] = cellBox(c, i, j);
    if (c === 2) { let s = 0; for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) s += mats[matAt(x0 + (x1 - x0) * (a + 0.5) / S, y0 + (y1 - y0) * (b + 0.5) / S)][2]; return s / (S * S); }
    let s = 0;
    for (let o = 0; o < S; o++) {   // o runs across, q along the component's direction
      let h = 0;
      for (let q = 0; q < S; q++) { const x = c === 0 ? x0 + (x1 - x0) * (q + 0.5) / S : x0 + (x1 - x0) * (o + 0.5) / S, y = c === 0 ? y0 + (y1 - y0) * (o + 0.5) / S : y0 + (y1 - y0) * (q + 0.5) / S; h += 1 / mats[matAt(x, y)][c]; }
      s += S / h;
    }
    return s / S;
  };
  const eX = new Float64Array(NN), eY = new Float64Array(NN), eZ = new Float64Array(NN);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    if (exOK(i, j)) eX[node(i, j)] = epsAvg(0, i, j);
    if (eyOK(i, j)) eY[node(i, j)] = epsAvg(1, i, j);
    if (i >= 1 && i < nx && j >= 1 && j < ny) eZ[node(i, j)] = epsAvg(2, i, j);
  }
  // ---- the operator, as sparse linear forms in the unknowns E
  const add = (m, k, v) => { if (v !== 0) m.set(k, (m.get(k) || 0) + v); };
  const comb = (out, m, f) => { m.forEach((v, k) => add(out, k, f * v)); };
  const hC = new Map(), qxC = new Map(), qyC = new Map(), gC = new Map();
  const hF = (i, j) => {   // ∂x Ey − ∂y Ex at the cell centre (xc_i, yc_j)
    const key = node(i, j); let m = hC.get(key); if (m) return m; m = new Map();
    if (eyOK(i + 1, j)) add(m, id(i + 1, j, 1), 1 / dx(i)); if (eyOK(i, j)) add(m, id(i, j, 1), -1 / dx(i));
    if (exOK(i, j + 1)) add(m, id(i, j + 1, 0), -1 / dy(j)); if (exOK(i, j)) add(m, id(i, j, 0), 1 / dy(j));
    hC.set(key, m); return m;
  };
  const EMPTY = new Map();
  const qHy = (i, j) => {  // β Hy at (xc_i, y_j) = −(1/k0) ∂y h + k0 εx Ex
    if (!exOK(i, j)) return EMPTY; const key = node(i, j); let m = qyC.get(key); if (m) return m; m = new Map();
    comb(m, hF(i, j), -1 / (k0 * dyc(j))); comb(m, hF(i, j - 1), 1 / (k0 * dyc(j))); add(m, id(i, j, 0), k0 * eX[node(i, j)]);
    qyC.set(key, m); return m;
  };
  const qHx = (i, j) => {  // β Hx at (x_i, yc_j) = −(1/k0) ∂x h − k0 εy Ey
    if (!eyOK(i, j)) return EMPTY; const key = node(i, j); let m = qxC.get(key); if (m) return m; m = new Map();
    comb(m, hF(i, j), -1 / (k0 * dxc(i))); comb(m, hF(i - 1, j), 1 / (k0 * dxc(i))); add(m, id(i, j, 1), -k0 * eY[node(i, j)]);
    qxC.set(key, m); return m;
  };
  const gF = (i, j) => {   // β εz⁻¹ (∂x Hy − ∂y Hx) at the node (x_i, y_j); zero on the walls
    if (i < 1 || i >= nx || j < 1 || j >= ny) return EMPTY; const key = node(i, j); let m = gC.get(key); if (m) return m; m = new Map();
    const ez = eZ[key];
    comb(m, qHy(i, j), 1 / (ez * dxc(i))); comb(m, qHy(i - 1, j), -1 / (ez * dxc(i)));
    comb(m, qHx(i, j), -1 / (ez * dyc(j))); comb(m, qHx(i, j - 1), 1 / (ez * dyc(j)));
    gC.set(key, m); return m;
  };
  const rows = new Array(NU); let kl = 0, ku = 0;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    if (exOK(i, j)) {   // β² Ex = k0 (βHy) + (1/k0) ∂x g
      const m = new Map(); comb(m, qHy(i, j), k0); comb(m, gF(i + 1, j), 1 / (k0 * dx(i))); comb(m, gF(i, j), -1 / (k0 * dx(i)));
      rows[id(i, j, 0)] = m;
    }
    if (eyOK(i, j)) {   // β² Ey = −k0 (βHx) + (1/k0) ∂y g
      const m = new Map(); comb(m, qHx(i, j), -k0); comb(m, gF(i, j + 1), 1 / (k0 * dy(j))); comb(m, gF(i, j), -1 / (k0 * dy(j)));
      rows[id(i, j, 1)] = m;
    }
  }
  rows.forEach((m, r) => { if (m) m.forEach((v, c) => { if (c < r) kl = Math.max(kl, r - c); else ku = Math.max(ku, c - r); }); });
  // ---- shift above the mode, factor, iterate
  const nGuess = opt.nGuess || Math.sqrt(Math.max(...Object.values(mats).map(e => e[0])));
  const sig = (k0 * nGuess) ** 2, W = 2 * kl + ku + 1, A = new Float64Array(NU * W);
  for (let r = 0; r < NU; r++) {
    const ro = r * W - r + kl; A[ro + r] = -sig;
    if (rows[r]) rows[r].forEach((v, c) => { A[ro + c] += v; });
  }
  const t0 = Date.now(), piv = bandLU(NU, kl, ku, A), tLU = Date.now() - t0;
  // start: Ex, a broad bump over the core
  const cx = opt.cx || 0, cy = opt.cy || 0, wx = opt.wx || 0.5, wy = opt.wy || 0.3;
  let x = new Float64Array(NU);
  for (let i = 0; i < nx; i++) for (let j = 1; j < ny; j++) x[id(i, j, 0)] = Math.exp(-(((xc(i) - cx) / wx) ** 2) - (((ys[j] - cy) / wy) ** 2));
  let lam2 = 0, prev = 0, it = 0, nrm = Math.hypot(...x); x = x.map(v => v / nrm);
  for (it = 0; it < (opt.maxit || 300); it++) {
    const y = Float64Array.from(x); bandLUSolve(NU, kl, ku, A, piv, y);
    let xy = 0, yy = 0; for (let k = 0; k < NU; k++) { xy += x[k] * y[k]; yy += y[k] * y[k]; }
    lam2 = sig + 1 / xy;   // x is a unit vector: x·y = 1/(λ − σ) at convergence
    const ny2 = Math.sqrt(yy); for (let k = 0; k < NU; k++) x[k] = y[k] / ny2 * (xy < 0 ? -1 : 1);
    if (it > 3 && Math.abs(lam2 - prev) < 1e-13 * Math.abs(lam2)) break;
    prev = lam2;
  }
  // residual |M x − λ x| / |λ x|
  let res = 0; rows.forEach((m, r) => { let s = -lam2 * x[r]; if (m) m.forEach((v, c) => { s += v * x[c]; }); res += s * s; });
  res = Math.sqrt(res) / Math.abs(lam2);
  const beta = Math.sqrt(lam2), neff = beta / k0;
  // ---- fields: E, H = Q E / β, Ez = i g / k0 (g from H)
  const dot = (m) => { let s = 0; m.forEach((v, k) => { s += v * x[k]; }); return s; };
  const Ex = new Float64Array(NN), Ey = new Float64Array(NN), Ez = new Float64Array(NN), Hx = new Float64Array(NN), Hy = new Float64Array(NN);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const q = node(i, j);
    if (exOK(i, j)) { Ex[q] = x[id(i, j, 0)]; Hy[q] = dot(qHy(i, j)) / beta; }
    if (eyOK(i, j)) { Ey[q] = x[id(i, j, 1)]; Hx[q] = dot(qHx(i, j)) / beta; }
    if (i >= 1 && i < nx && j >= 1 && j < ny) Ez[q] = dot(gF(i, j)) / (beta * k0);   // |Ez|, the phase i dropped
  }
  // power flux (this half when half) and the TE share
  let Sz = 0, wx2 = 0, wy2 = 0;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const q = node(i, j);
    if (exOK(i, j)) { const a = dx(i) * dyc(j); Sz += Ex[q] * Hy[q] * a; wx2 += Ex[q] * Ex[q] * a; }
    if (eyOK(i, j)) { const a = dxc(i) * dy(j); Sz -= Ey[q] * Hx[q] * a; wy2 += Ey[q] * Ey[q] * a; }
  }
  const Sfull = geo.half ? 2 * Sz : Sz;
  // ---- the perturbation, sample by sample: Δn_eff = Σ coef × Δε_c(x, y)
  // cb(x, y, mat, component, coef, hx, hy): each sample stands for an hx × hy rectangle centred on (x, y), so that a
  // caller putting the weights on another grid can share each one between the cells it overlaps (pg-active.js
  // weightsOn). Dropping each sample into the one cell holding its centre aliases when the two spacings are close.
  function forEachSample(cb) {
    const visit = (c, i, j, amp2, area) => {
      const [x0, x1, y0, y1] = cellBox(c, i, j), base = amp2 * area / (2 * Sfull), hx = (x1 - x0) / S, hy = (y1 - y0) / S;
      if (c === 2) {
        const f = base / (S * S);
        for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) { const X = x0 + (x1 - x0) * (a + 0.5) / S, Y = y0 + (y1 - y0) * (b + 0.5) / S, mt = matAt(X, Y); cb(X, Y, mt, 2, f, hx, hy); if (geo.half) cb(-X, Y, mt, 2, f, hx, hy); }
        return;
      }
      const avg = c === 0 ? eX[node(i, j)] : eY[node(i, j)];
      for (let o = 0; o < S; o++) {
        let h = 0; const pts = [];
        for (let q = 0; q < S; q++) { const X = c === 0 ? x0 + (x1 - x0) * (q + 0.5) / S : x0 + (x1 - x0) * (o + 0.5) / S, Y = c === 0 ? y0 + (y1 - y0) * (o + 0.5) / S : y0 + (y1 - y0) * (q + 0.5) / S, mt = matAt(X, Y), e = mats[mt][c]; h += 1 / e; pts.push([X, Y, mt, e]); }
        const a = h / S;   // mean of 1/ε along; this row's average is 1/a, and the cell's the mean over rows
        // δ(1/a) / S rows: δε_avg = (1/S) Σ_rows (1/a²)(1/S) Σ δε/ε²
        pts.forEach(([X, Y, mt, e]) => { const f = base / (S * S) / (a * a * e * e); cb(X, Y, mt, c, f, hx, hy); if (geo.half) cb(-X, Y, mt, c, f, hx, hy); });
      }
      void avg;
    };
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const q = node(i, j);
      if (exOK(i, j) && Ex[q] !== 0) visit(0, i, j, Ex[q] * Ex[q], dx(i) * dyc(j));
      if (eyOK(i, j) && Ey[q] !== 0) visit(1, i, j, Ey[q] * Ey[q], dxc(i) * dy(j));
      if (Ez[q] !== 0) visit(2, i, j, Ez[q] * Ez[q], dxc(i) * dyc(j));
    }
  }
  // Δn_eff (complex [re, im]) for pert(x, y, mat, comp) → Δε as a number or [re, im] (null: none)
  function dneff(pert) {
    let re = 0, im = 0;
    forEachSample((X, Y, mt, c, f) => { const d = pert(X, Y, mt, c); if (d == null) return; if (typeof d === 'number') re += f * d; else { re += f * d[0]; im += f * d[1]; } });
    return [re, im];
  }
  // |E|² on the nodes, for pictures (Ex and Ey averaged onto the node)
  const I = new Float64Array(NN);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const q = node(i, j); let s = Ez[q] * Ez[q];
    s += 0.5 * ((i < nx ? Ex[q] ** 2 : 0) + (i > 0 ? Ex[node(i - 1, j)] ** 2 : geo.half ? Ex[q] ** 2 : 0));   // on the symmetry line, E_x's mirror image
    s += 0.5 * ((j < ny ? Ey[q] ** 2 : 0) + (j > 0 ? Ey[node(i, j - 1)] ** 2 : 0));
    I[q] = s;
  }
  return { neff, beta, lam, k0, te: wx2 / (wx2 + wy2), residual: res, iterations: it, unknowns: NU, band: [kl, ku], msLU: tLU,
    xs, ys, nx, ny, half: !!geo.half, I, Ex, Ey, Ez, Hx, Hy, Sz: Sfull, forEachSample, dneff, matAt };
}
