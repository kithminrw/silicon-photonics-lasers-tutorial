// Photonics Playground: the 2D FDTD core.
//
// Geometry, the Yee grid with sub-pixel smoothing, the split-field PML, the grid's own eigenmodes, the TF/SF mode
// source, the port monitors with their mode decomposition, and the CPU engine. The WebGPU engine (pg-gpu.js) runs the
// same update on the graphics card and returns the same records, so everything else is shared.
//
// Units: lengths in µm and c = 1 outside; inside the grid lengths are in cells (dx = 1) and time in cells / c, so the
// time step is the Courant number S. The 2D model is TE-like: E in the plane (Ex, Ey) and H_z normal to it, as for the
// slab-flattened waveguides of Chapter 6. Yee layout (cell units): Hz at (i+½, j+½), Ex at (i+½, j), Ey at (i, j+½).
//
// A scene with pol: 'TE' has E normal to the plane instead (E_z, H_x, H_y), as a side view of a slab needs for its TE
// modes (a grating coupler seen from the side). It is the same update by duality: the arrays named Hz, Ex, Ey hold E_z,
// -H_x and -H_y, the permittivity moves to the Hz update (G.iz = 1/eps there, averaged over the cell: E_z is parallel to
// every interface) and the in-plane nodes are vacuum. The PML stays matched, the monitors' Et Hz product is still the
// Poynting flux, and the mode solver puts eps on its w^2 term. Dispersion works as in the in-plane case: the same
// shared Lorentz pole, here on the E_z (Hz-array) nodes, each with its own epsInf and dEps from its cell's average eps
// at the band edges; in the PML each split part of E_z carries its own share of the polarisation.

import { materialFn } from './pg-materials.js';

export const C_UM_FS = 0.299792458;   // light travels 0.2998 µm per fs
const DEG = Math.PI / 180;
const mod = (a, m) => ((a % m) + m) % m;

// ---------------------------------------------------------------- structures
// Each structure has a type, a material (n: a number, a name from scene.materials or the library, or an object; or
// material: the same) and its own parameters (µm, degrees). Later structures sit on top.
export function compileShape(s) {
  let bb, inside;
  switch (s.type) {
    case 'box': {
      const cx = s.center[0], cy = s.center[1], hw = s.size[0] / 2, hh = s.size[1] / 2;
      bb = [cx - hw, cy - hh, cx + hw, cy + hh];
      inside = (x, y) => x >= bb[0] && x < bb[2] && y >= bb[1] && y < bb[3];
      break;
    }
    case 'disk': {
      const cx = s.center[0], cy = s.center[1], r = s.radius;
      bb = [cx - r, cy - r, cx + r, cy + r];
      inside = (x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;
      break;
    }
    case 'ring':
    case 'arc': {
      const cx = s.center[0], cy = s.center[1], R = s.radius, hw = s.width / 2, ri = R - hw, ro = R + hw;
      bb = [cx - ro, cy - ro, cx + ro, cy + ro];
      if (s.type === 'ring') inside = (x, y) => { const r2 = (x - cx) * (x - cx) + (y - cy) * (y - cy); return r2 > ri * ri && r2 < ro * ro; };
      else {
        const a0 = mod(s.start, 360), sw = mod(s.end - s.start, 360) || 360;
        inside = (x, y) => {
          const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy;
          if (!(r2 > ri * ri && r2 < ro * ro)) return false;
          return mod(Math.atan2(dy, dx) / DEG - a0, 360) <= sw;
        };
      }
      break;
    }
    case 'polygon': {
      const p = s.points, m = p.length;
      if (m < 3) throw new Error('a polygon needs at least three points');
      bb = [Infinity, Infinity, -Infinity, -Infinity];
      p.forEach(q => { bb[0] = Math.min(bb[0], q[0]); bb[1] = Math.min(bb[1], q[1]); bb[2] = Math.max(bb[2], q[0]); bb[3] = Math.max(bb[3], q[1]); });
      inside = (x, y) => {   // even-odd rule
        let c = false;
        for (let a = 0, b = m - 1; a < m; b = a++) {
          const ya = p[a][1], yb = p[b][1];
          if ((ya > y) !== (yb > y) && x < (p[b][0] - p[a][0]) * (y - ya) / (yb - ya) + p[a][0]) c = !c;
        }
        return c;
      };
      break;
    }
    case 'path': {   // a polyline of the given width: flat ends, round joints
      const p = s.points, m = p.length, hw = s.width / 2, h2 = hw * hw;
      if (m < 2) throw new Error('a path needs at least two points');
      bb = [Infinity, Infinity, -Infinity, -Infinity];
      p.forEach(q => { bb[0] = Math.min(bb[0], q[0] - hw); bb[1] = Math.min(bb[1], q[1] - hw); bb[2] = Math.max(bb[2], q[0] + hw); bb[3] = Math.max(bb[3], q[1] + hw); });
      inside = (x, y) => {
        for (let k = 0; k < m - 1; k++) {
          const ax = p[k][0], ay = p[k][1], dx = p[k + 1][0] - ax, dy = p[k + 1][1] - ay, l2 = dx * dx + dy * dy;
          if (l2 === 0) continue;
          const t = ((x - ax) * dx + (y - ay) * dy) / l2;
          if (t >= 0 && t <= 1) { const ex = ax + t * dx - x, ey = ay + t * dy - y; if (ex * ex + ey * ey < h2) return true; }
        }
        for (let k = 1; k < m - 1; k++) { const ex = p[k][0] - x, ey = p[k][1] - y; if (ex * ex + ey * ey < h2) return true; }
        return false;
      };
      break;
    }
    case 'sbend': {   // cosine S-bend: start [x, y], length along the axis, offset across it
      const vert = s.axis === 'y', u0 = s.start[vert ? 1 : 0], v0 = s.start[vert ? 0 : 1], L = s.length, D = s.offset, hw = s.width / 2;
      if (!(L > 0)) throw new Error('an S-bend needs a length > 0');
      const lo = Math.min(v0, v0 + D) - 2 * hw, hi = Math.max(v0, v0 + D) + 2 * hw;
      const f = (u, v) => {
        if (u < u0 || u >= u0 + L) return false;
        const t = (u - u0) / L, vc = v0 + D * 0.5 * (1 - Math.cos(Math.PI * t)), sl = D * Math.PI / (2 * L) * Math.sin(Math.PI * t);
        return Math.abs(v - vc) < hw * Math.sqrt(1 + sl * sl);
      };
      inside = vert ? (x, y) => f(y, x) : f;
      bb = vert ? [lo, u0, hi, u0 + L] : [u0, lo, u0 + L, hi];
      break;
    }
    default: throw new Error('unknown structure type "' + s.type + '"');
  }
  return { bb, inside };
}

// a coarse bucket grid over the domain, so a point only tests the structures near it
function makeLookup(shapes, Lx, Ly) {
  const nb = 48, bx = Math.max(Lx, 1e-6) / nb, by = Math.max(Ly, 1e-6) / nb, buckets = [];
  for (let k = 0; k < nb * nb; k++) buckets.push([]);
  shapes.forEach((s, idx) => {
    const i0 = Math.max(0, Math.floor(s.bb[0] / bx)), i1 = Math.min(nb - 1, Math.floor(s.bb[2] / bx));
    const j0 = Math.max(0, Math.floor(s.bb[1] / by)), j1 = Math.min(nb - 1, Math.floor(s.bb[3] / by));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) buckets[j * nb + i].push(idx);
  });
  return (x, y) => {   // the material id at (x, y) in µm, clamped into the domain (structures run on through the PML)
    x = x < 0 ? 0 : x > Lx ? Lx : x; y = y < 0 ? 0 : y > Ly ? Ly : y;
    const i = Math.min(nb - 1, Math.floor(x / bx)), j = Math.min(nb - 1, Math.floor(y / by)), list = buckets[j * nb + i];
    for (let k = list.length - 1; k >= 0; k--) { const s = shapes[list[k]]; if (x >= s.bb[0] && x <= s.bb[2] && y >= s.bb[1] && y <= s.bb[3] && s.inside(x, y)) return s.mid; }
    return 0;
  };
}

// ---------------------------------------------------------------- dispersion
// Every material is fitted over the band with one Lorentz pole shared by all of them (lossless):
//   eps(w) = epsInf + dEps * w0^2 / (w0^2 - w~^2),   w~ = (2/dt) sin(w dt / 2),
// which the ADE update below reproduces exactly on the grid. A shared pole lets mixed cells be smoothed: a cell's
// epsInf and dEps follow from its smoothed eps at the two band edges.
function fitMaterials(mats, lmin, lmax, d, dt) {
  const K = 15, wt = l => { const w = 2 * Math.PI * d / l; return 2 / dt * Math.sin(w * dt / 2); };
  const samp = [];
  for (let k = 0; k < K; k++) { const l = lmin + (lmax - lmin) * k / (K - 1); samp.push({ l, w: wt(l) }); }
  const target = mats.map(m => samp.map(s => { const n = m.fn(s.l); return n * n; }));
  const fitAt = w0 => {
    let worst = 0; const out = [];
    for (let m = 0; m < mats.length; m++) {
      const L = samp.map(s => w0 * w0 / (w0 * w0 - s.w * s.w)), e = target[m];
      let sL = 0, sLL = 0, sE = 0, sLE = 0;
      for (let k = 0; k < K; k++) { sL += L[k]; sLL += L[k] * L[k]; sE += e[k]; sLE += L[k] * e[k]; }
      const det = K * sLL - sL * sL;
      let b = det > 1e-30 ? (K * sLE - sL * sE) / det : 0, a;
      if (!(b > 0)) b = 0;
      a = (sE - b * sL) / K;
      if (a < 1) return null;   // epsInf below 1 would break the time step
      let err = 0; for (let k = 0; k < K; k++) err = Math.max(err, Math.abs(Math.sqrt(a + b * L[k]) - Math.sqrt(e[k])));
      worst = Math.max(worst, err); out.push([a, b]);
    }
    return { worst, out };
  };
  const wmax = samp[0].w > samp[K - 1].w ? samp[0].w : samp[K - 1].w;
  let best = null;
  for (let q = 0; q <= 80; q++) {
    const r = 1.03 * Math.pow(8 / 1.03, q / 80), f = fitAt(r * wmax);
    if (f && (!best || f.worst < best.worst - 1e-9)) best = Object.assign(f, { w0: r * wmax });
  }
  if (!best) throw new Error('these materials cannot be fitted with a stable dispersion model over this band');
  return best;
}

// 1/eps at node set: a per-node epsInf^-1 array and dEps array -> the 1/eps(w) array the mode solver needs
function invAt(einf, dEps, G, om) {
  if (!G.disp) return einf;
  const w0 = G.disp.w0, wt = 2 / G.dt * Math.sin(om * G.dt / 2), L = w0 * w0 / (w0 * w0 - wt * wt), n = einf.length, out = new Float64Array(n);
  for (let k = 0; k < n; k++) out[k] = 1 / (1 / einf[k] + dEps[k] * L);
  return out;
}

// ---------------------------------------------------------------- the grid's own eigenmodes
// The k-th mode (0 = fundamental) of a 1D cut of the grid, discrete in space and time:
//   beta~^2 Hz = eps_t (L + w~^2) Hz,  symmetrised, eigenvalue by Sturm bisection, vector by inverse iteration.
// ex: 1/eps at the nodes between the Hz nodes (n + 1 of them, the two ends are walls); ey: 1/eps at the Et nodes (n).
export function colMode(ex, ey, n, wt2, kmode, mu) {   // mu: eps on the w^2 term (TE scenes), else 1
  const dg = new Float64Array(n), of = new Float64Array(n);
  let lo = 1e30, hi = -1e30, j;
  for (j = 0; j < n; j++) {
    const e0 = j > 0 ? ex[j] : 0, e1 = j < n - 1 ? ex[j + 1] : 0;
    dg[j] = (wt2 * (mu ? mu[j] : 1) - e0 - e1) / ey[j]; of[j] = j < n - 1 ? ex[j + 1] / Math.sqrt(ey[j] * ey[j + 1]) : 0;
  }
  for (j = 0; j < n; j++) { const r = (j ? Math.abs(of[j - 1]) : 0) + Math.abs(of[j]); lo = Math.min(lo, dg[j] - r); hi = Math.max(hi, dg[j] + r); }
  const below = x => { let c = 0, q = 1; for (let m = 0; m < n; m++) { q = dg[m] - x - (m ? of[m - 1] * of[m - 1] / q : 0); if (q === 0) q = -1e-300; if (q < 0) c++; } return c; };
  const k = Math.min(kmode | 0, n - 1);
  for (let it = 0; it < 80; it++) { const mid = (lo + hi) / 2; if (below(mid) >= n - k) hi = mid; else lo = mid; }
  const lam = (lo + hi) / 2, sg = lam + 1e-9 * Math.abs(lam) + 1e-12;
  const y = new Float64Array(n), cp = new Float64Array(n), dp = new Float64Array(n);
  for (j = 0; j < n; j++) y[j] = 1 + 0.5 * Math.sin(1.7 * j + 0.3);
  for (let it = 0; it < 5; it++) {
    for (j = 0; j < n; j++) { const m = dg[j] - sg - (j ? of[j - 1] * cp[j - 1] : 0); cp[j] = of[j] / m; dp[j] = (y[j] - (j ? of[j - 1] * dp[j - 1] : 0)) / m; }
    y[n - 1] = dp[n - 1]; for (j = n - 2; j >= 0; j--) y[j] = dp[j] - cp[j] * y[j + 1];
    let nr = 0; for (j = 0; j < n; j++) nr += y[j] * y[j]; nr = Math.sqrt(nr); for (j = 0; j < n; j++) y[j] /= nr;
  }
  return { b2: lam, u: y };
}

// 1/eps along a cut. x-normal at Ey column k (rows a..b-1): between-nodes are Ex at (k+½, j), Et nodes Ey at (k, j+½).
// y-normal at Ex row k (columns a..b-1): between-nodes are Ey at (i, k+½), Et nodes Ex at (i+½, k).
function cutEps(G, normal, k, a, b) {
  if (G.te) {   // vacuum on the in-plane nodes; eps at the Et node from the two E_z (Hz-array) nodes either side
    const L = b - a, W = G.W, ex = new Float64Array(L + 1).fill(1), ey = new Float64Array(L).fill(1), ei = new Float64Array(L), de = new Float64Array(L);
    for (let m = 0; m < L; m++) {
      const p1 = normal === 'x' ? (a + m) * W + k - 1 : (k - 1) * W + a + m, p2 = normal === 'x' ? p1 + 1 : p1 + W;
      ei[m] = 0.5 * (1 / G.iz[p1] + 1 / G.iz[p2]); if (G.dez) de[m] = 0.5 * (G.dez[p1] + G.dez[p2]);
    }
    const muAt = om => {   // eps(w) = epsInf + dEps w0^2 / (w0^2 - w~^2) on the grid's own frequency axis
      if (!G.disp) return ei;
      const w0 = G.disp.w0, wt = 2 / G.dt * Math.sin(om * G.dt / 2), Lw = w0 * w0 / (w0 * w0 - wt * wt), mu = new Float64Array(L);
      for (let m = 0; m < L; m++) mu[m] = ei[m] + de[m] * Lw;
      return mu;
    };
    return { exInf: ex, eyInf: ey, L, mu: muAt(G.om0), at: om => ({ ex, ey, mu: muAt(om) }) };
  }
  const L = b - a, W = G.W, ex = new Float64Array(L + 1), ey = new Float64Array(L), dx = new Float64Array(L + 1), dy = new Float64Array(L);
  for (let m = 0; m <= L; m++) { const p = normal === 'x' ? Math.min(a + m, G.ny) * W + k : k * W + Math.min(a + m, G.nx); ex[m] = normal === 'x' ? G.eix[p] : G.eiy[p]; if (G.disp) dx[m] = normal === 'x' ? G.dex[p] : G.dey[p]; }
  for (let m = 0; m < L; m++) { const p = normal === 'x' ? (a + m) * W + k : k * W + a + m; ey[m] = normal === 'x' ? G.eiy[p] : G.eix[p]; if (G.disp) dy[m] = normal === 'x' ? G.dey[p] : G.dex[p]; }
  return { exInf: ex, eyInf: ey, exD: dx, eyD: dy, L, at: om => ({ ex: invAt(ex, dx, G, om), ey: invAt(ey, dy, G, om) }) };
}

// the mode of a cut at angular frequency om (cell units): Hz profile h (peak +1), Et~ = beta~ h / (w~ eps), n_eff
export function cutMode(G, cut, om, kmode) {
  const dt = G.dt, wt = 2 / dt * Math.sin(om * dt / 2), L = cut.L, c = cut.at(om);
  const r = colMode(c.ex, c.ey, L, wt * wt, kmode, c.mu);
  const h = new Float64Array(L);
  let pk = 0;
  for (let m = 0; m < L; m++) { h[m] = r.u[m] / Math.sqrt(c.ey[m]); if (Math.abs(h[m]) > Math.abs(pk)) pk = h[m]; }
  for (let m = 0; m < L; m++) h[m] /= pk;
  const bt = Math.sqrt(Math.max(0, r.b2)), beta = 2 * Math.asin(Math.min(1, bt / 2));
  const e = new Float64Array(L);
  for (let m = 0; m < L; m++) e[m] = bt * h[m] * c.ey[m] / wt;
  const nEdge = c.mu ? Math.sqrt(Math.max(c.mu[0], c.mu[L - 1])) : Math.max(1 / Math.sqrt(c.ey[0]), 1 / Math.sqrt(c.ey[L - 1]));
  const neff = beta / om;
  return { h, e, bt, beta, neff, wt, ey: c.ey, guided: r.b2 > 0 && neff > nEdge * (1 + 1e-6), nEdge };
}

// ---------------------------------------------------------------- building the grid from a scene
export function buildGrid(sc) {
  const t0 = performance.now();
  const wl = sc.wavelength, lmin = Math.min(wl.min, wl.max), lmax = Math.max(wl.min, wl.max), lc = 0.5 * (lmin + lmax);
  const cw = !!(sc.run && sc.run.cw);
  const nf = cw ? 1 : Math.max(2, Math.min(801, (wl.n | 0) || 101));
  // materials: id 0 is the background, then one id per distinct material of the structures
  const named = sc.materials || {}, mats = [], keyOf = m => typeof m === 'object' ? JSON.stringify(m) : String(m);
  const matId = spec => {
    const key = keyOf(spec); let k = mats.findIndex(m => m.key === key);
    if (k < 0) { const fn = materialFn(spec, named), nc = fn(lc); if (!(nc >= 1 && nc < 10)) throw new Error('material ' + key + ' has n = ' + nc + ' at ' + lc + ' µm'); mats.push({ key, fn, nc }); k = mats.length - 1; }
    return k;
  };
  matId(sc.background == null ? 1 : sc.background);
  const shapes = (sc.structures || []).map(s => { const sh = compileShape(s), spec = s.material !== undefined ? s.material : s.n; if (spec === undefined) throw new Error('every structure needs n or material'); sh.mid = matId(spec); return sh; });
  if (mats.length > 255) throw new Error('too many different materials (255 at most)');
  const nbg = mats[0].nc;
  let nmax = 0; mats.forEach(m => { nmax = Math.max(nmax, m.nc); });
  const Ncpw = +(sc.grid && sc.grid.cellsPerWavelength) || 16;
  const d = (sc.grid && +sc.grid.dx) || lc / (nmax * Ncpw);
  const P = Math.max(0, Math.round(sc.pml == null ? 12 : +sc.pml));
  const Lx = +sc.size[0], Ly = +sc.size[1];
  if (!(Lx > 0 && Ly > 0)) throw new Error('the simulation size must be positive');
  const nxi = Math.max(8, Math.round(Lx / d)), nyi = Math.max(8, Math.round(Ly / d));
  const nx = nxi + 2 * P, ny = nyi + 2 * P, W = nx + 1, H = ny + 1, NN = W * H;
  if (NN > 24e6) throw new Error('the grid would have ' + Math.round(NN / 1e6) + ' million cells; make the cells larger or the region smaller');
  const S = Math.min(0.7, Math.max(0.05, +(sc.courant || 0.5))), dt = S, te = sc.pol === 'TE';
  const Lxi = nxi * d, Lyi = nyi * d;   // the interior actually gridded
  const G = { sc, d, P, nx, ny, nxi, nyi, W, H, NN, dt, S, Lx: Lxi, Ly: Lyi, lmin, lmax, lc, nf, nmax, nbg, cw, te, Ncpw: lc / (nmax * d) };
  // dispersion: if any material changes over the band, fit them all with the shared Lorentz pole
  let dispersive = false;
  if (!cw) mats.forEach(m => { const a = m.fn(lmin), b = m.fn(lmax), c = m.fn(lc); if (Math.max(a, b, c) - Math.min(a, b, c) > 1e-6) dispersive = true; });
  if (dispersive) {
    const fit = fitMaterials(mats, lmin, lmax, d, dt);
    mats.forEach((m, k) => { m.einf = fit.out[k][0]; m.deps = fit.out[k][1]; });
    const w0 = fit.w0, w2 = w0 * w0 * dt * dt;
    G.disp = { w0, c1: 2 - w2, c3: w2, fitErr: fit.worst };
  } else { G.disp = null; mats.forEach(m => { m.einf = m.nc * m.nc; m.deps = 0; }); }
  const wtOf = l => { const w = 2 * Math.PI * d / l; return 2 / dt * Math.sin(w * dt / 2); };
  const Lf = l => G.disp ? G.disp.w0 * G.disp.w0 / (G.disp.w0 * G.disp.w0 - wtOf(l) ** 2) : 0;
  const LA = Lf(lmax), LB = Lf(lmin), LC = Lf(lc);
  mats.forEach(m => { m.epsA = m.einf + m.deps * LA; m.epsB = m.einf + m.deps * LB; m.epsC = m.einf + m.deps * LC; });
  G.mats = mats; G.Lc = LC;
  const idAt = makeLookup(shapes, Lxi, Lyi);
  G.epsAt = (x, y) => mats[idAt(x, y)].epsC;

  // material ids on a lattice four times finer than the grid (interior painted, PML copied from the edge)
  const LW = 4 * nx + 1, LH = 4 * ny + 1, lat = new Uint8Array(LW * LH), q = d / 4;
  const li0 = 4 * P, li1 = 4 * (nx - P), lj0 = 4 * P, lj1 = 4 * (ny - P);
  shapes.forEach((s, k) => {
    const a0 = Math.max(li0, Math.ceil(s.bb[0] / q + li0)), a1 = Math.min(li1, Math.floor(s.bb[2] / q + li0));
    const b0 = Math.max(lj0, Math.ceil(s.bb[1] / q + lj0)), b1 = Math.min(lj1, Math.floor(s.bb[3] / q + lj0));
    for (let lj = b0; lj <= b1; lj++) {
      const y = (lj - lj0) * q, row = lj * LW;
      for (let li = a0; li <= a1; li++) if (s.inside((li - li0) * q, y)) lat[row + li] = s.mid;
    }
    void k;
  });
  if (P) for (let lj = 0; lj < LH; lj++) {
    const sj = Math.min(lj1, Math.max(lj0, lj)), row = lj * LW, srow = sj * LW;
    for (let li = 0; li < LW; li++) if (lj !== sj || li < li0 || li > li1) lat[row + li] = lat[srow + Math.min(li1, Math.max(li0, li))];
  }
  // 1/epsInf and dEps at the Ex and Ey nodes. A pure cell takes its material; a mixed one is sampled 16 x 16 and the
  // component sees <1/eps> along the interface normal and 1/<eps> along it (the anisotropic average MEEP uses), at both
  // band edges, from which the cell's own epsInf and dEps follow
  const KF = 16, eix = new Float32Array(NN), eiy = new Float32Array(NN), dex = G.disp ? new Float32Array(NN) : null, dey = G.disp ? new Float32Array(NN) : null;
  const res = [0, 0];
  const node = (cx, cy, comp) => {
    const lx = Math.round(4 * cx), ly = Math.round(4 * cy);
    const xa = Math.max(0, lx - 2), xb = Math.min(LW - 1, lx + 2), ya = Math.max(0, ly - 2), yb = Math.min(LH - 1, ly + 2);
    const m0 = lat[ya * LW + xa];
    let pure = true;
    for (let jj = ya; jj <= yb && pure; jj++) for (let ii = xa; ii <= xb; ii++) if (lat[jj * LW + ii] !== m0) { pure = false; break; }
    if (pure) { res[0] = 1 / mats[m0].einf; res[1] = mats[m0].deps; return; }
    let eaA = 0, iaA = 0, eaB = 0, iaB = 0, mx = 0, my = 0;
    for (let a = 0; a < KF; a++) {
      const ox = (a + 0.5) / KF - 0.5, x = (cx + ox - P) * d;
      for (let b = 0; b < KF; b++) {
        const oy = (b + 0.5) / KF - 0.5, m = mats[idAt(x, (cy + oy - P) * d)], e = m.epsA;
        eaA += e; iaA += 1 / e; eaB += m.epsB; iaB += 1 / m.epsB; mx += e * ox; my += e * oy;
      }
    }
    const K2 = KF * KF; eaA /= K2; iaA /= K2; eaB /= K2; iaB /= K2;
    const mm = mx * mx + my * my, nu = mm > 1e-12 * eaA * eaA ? (comp ? my * my : mx * mx) / mm : 0.5;
    const epsA = 1 / (nu * iaA + (1 - nu) / eaA);
    if (!G.disp) { res[0] = 1 / epsA; res[1] = 0; return; }
    const epsB = 1 / (nu * iaB + (1 - nu) / eaB);
    let de = (epsB - epsA) / (LB - LA), ei = epsA - de * LA;
    if (!(de >= 0)) { de = 0; ei = epsA + (epsB - epsA) * (LC - LA) / (LB - LA); }
    if (ei < 1) { ei = 1; de = Math.max(0, (epsA - 1) / LA); }
    res[0] = 1 / ei; res[1] = de;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = j * W + i;
    if (i < nx) { node(i + 0.5, j, 0); eix[p] = res[0]; if (dex) dex[p] = res[1]; } else eix[p] = 1 / mats[0].einf;
    if (j < ny) { node(i, j + 0.5, 1); eiy[p] = res[0]; if (dey) dey[p] = res[1]; } else eiy[p] = 1 / mats[0].einf;
  }
  G.eix = eix; G.eiy = eiy; G.dex = dex; G.dey = dey;
  if (te) {   // E_z (the Hz array) sees the plain average of eps over its cell; the in-plane nodes are vacuum
    // per node: 1/epsInf (iz), dEps (dez, dispersive scenes) and eps at the centre wavelength (ezz, for pictures)
    const m0e = mats[0], ezz = new Float32Array(NN).fill(m0e.epsC), iz = new Float32Array(NN).fill(1 / m0e.einf), dez = G.disp ? new Float32Array(NN).fill(m0e.deps) : null;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = j * W + i, lx = 4 * i + 2, ly = 4 * j + 2, m0 = lat[ly * LW + lx];
      let pure = true;
      for (let jj = ly - 2; jj <= ly + 2 && pure; jj++) for (let ii = lx - 2; ii <= lx + 2; ii++) if (lat[jj * LW + ii] !== m0) { pure = false; break; }
      let ei = mats[m0].einf, de = mats[m0].deps;
      if (!pure) {   // the cell's average eps at the two band edges, from which its own epsInf and dEps follow
        let eA = 0, eB = 0;
        for (let a = 0; a < KF; a++) for (let b = 0; b < KF; b++) { const m = mats[idAt((i + 0.5 + (a + 0.5) / KF - 0.5 - P) * d, (j + 0.5 + (b + 0.5) / KF - 0.5 - P) * d)]; eA += m.epsA; eB += m.epsB; }
        eA /= KF * KF; eB /= KF * KF;
        if (!G.disp) { ei = eA; de = 0; }
        else {
          de = (eB - eA) / (LB - LA); ei = eA - de * LA;
          if (!(de >= 0)) { de = 0; ei = eA + (eB - eA) * (LC - LA) / (LB - LA); }
          if (ei < 1) { ei = 1; de = Math.max(0, (eA - 1) / LA); }
        }
      }
      ezz[p] = ei + de * LC; iz[p] = 1 / ei; if (dez) dez[p] = de;
    }
    eix.fill(1); eiy.fill(1); if (G.dex) { G.dex.fill(0); G.dey.fill(0); }
    G.ezz = ezz; G.iz = iz; G.dez = dez;
  }
  // eps at the centre wavelength on the Ey nodes (TE scenes: at the E_z nodes), for pictures
  G.epsCY = new Float32Array(NN);
  if (te) G.epsCY.set(G.ezz); else for (let p = 0; p < NN; p++) G.epsCY[p] = 1 / eiy[p] + (dey ? dey[p] * LC : 0);

  // split-field PML: the same damping rate s(depth) = smax (depth/P)^3 for E and H, so it is matched for any eps
  const smax = 0.8 * 4 / nbg;
  const sg = (pos, m) => { if (!P) return 0; const u = Math.max(P - pos, pos - (m - P), 0) / P; return smax * u * u * u; };
  const co = s => { const a = Math.exp(-s * dt); return [a, s > 0 ? (1 - a) / (s * dt) : 1]; };
  const PM = new Float32Array(3 * W + 3 * H), bxe = new Float64Array(W), bye = new Float64Array(H);
  for (let i = 0; i < W; i++) { const c1 = co(sg(i + 0.5, nx)), c2 = co(sg(i, nx)); PM[i] = c1[0]; PM[W + i] = c1[1] * dt; PM[2 * W + i] = c2[0]; bxe[i] = c2[1]; }
  for (let j = 0; j < H; j++) { const c3 = co(sg(j + 0.5, ny)), c4 = co(sg(j, ny)); PM[3 * W + j] = c3[0]; PM[3 * W + H + j] = c3[1] * dt; PM[3 * W + 2 * H + j] = c4[0]; bye[j] = c4[1]; }
  const cex = new Float32Array(NN), cey = new Float32Array(NN);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = j * W + i; cex[p] = bye[j] * dt * eix[p]; cey[p] = bxe[i] * dt * eiy[p]; }
  G.PM = PM; G.cex = cex; G.cey = cey;

  // frequencies
  G.om0 = 2 * Math.PI * d / lc;
  G.lam = new Float64Array(nf); G.om = new Float64Array(nf);
  for (let k = 0; k < nf; k++) { G.lam[k] = nf === 1 ? lc : lmin + (lmax - lmin) * k / (nf - 1); G.om[k] = 2 * Math.PI * d / G.lam[k]; }
  G.stepsPerPeriod = 2 * Math.PI / (G.om0 * dt);
  const omMax = 2 * Math.PI * d / lmin, omMin = 2 * Math.PI * d / lmax;
  G.K = Math.max(1, Math.floor(2 * Math.PI / (omMax * dt) / 8));   // record every K steps: 8 samples a period at the bluest λ

  setupSource(G, sc.source || {});
  setupPorts(G, sc.ports || []);
  // the source's time function: a Gaussian pulse that covers the band, or a sine switched on over ten periods
  if (cw) { G.ramp = 10 * 2 * Math.PI / G.om0; G.tEnd = Infinity; }
  else {
    const dw = Math.max(omMax - G.om0, G.om0 - omMin, 0.02 * G.om0);
    G.tau = 1.48 / dw; G.t0 = 6 * G.tau; G.tEnd = G.t0 + 6 * G.tau;
  }
  G.buildMs = performance.now() - t0;
  return G;
}

function spanIdx(c, span, d, P, nmax) {   // nodes at (k + ½ - P) d inside [c - span/2, c + span/2]
  let a = Math.ceil((c - span / 2) / d + P - 0.5), b = Math.floor((c + span / 2) / d + P - 0.5) + 1;
  a = Math.max(1, a); b = Math.min(nmax - 1, b);
  if (b - a < 3) throw new Error('a source or port span is too small for the grid');
  return [a, b];
}

function setupSource(G, src) {
  const d = G.d, P = G.P, W = G.W, normal = src.normal === 'y' ? 'y' : 'x', s = src.dir === '-' ? -1 : 1;
  const c = src.center || [0.6, G.Ly / 2], span = +src.span || 2;
  let k, a, b;
  if (normal === 'x') { k = Math.round(c[0] / d) + P; [a, b] = spanIdx(c[1], span, d, P, G.ny); if (k < 1 || k >= G.nx) throw new Error('the source is outside the grid'); }
  else { k = Math.round(c[1] / d) + P; [a, b] = spanIdx(c[0], span, d, P, G.nx); if (k < 1 || k >= G.ny) throw new Error('the source is outside the grid'); }
  const cut = cutEps(G, normal, k, a, b), md = cutMode(G, cut, G.om0, src.mode | 0), L = cut.L, dt = G.dt;
  const hIdx = new Uint32Array(L), eIdx = new Uint32Array(L), hCoef = new Float32Array(L), eCoef = new Float32Array(L);
  const cE = normal === 'x' ? s : -s;
  for (let m = 0; m < L; m++) {
    if (normal === 'x') { const row = (a + m) * W; hIdx[m] = row + (s > 0 ? k - 1 : k); eIdx[m] = row + k; }
    else { hIdx[m] = (s > 0 ? k - 1 : k) * W + a + m; eIdx[m] = k * W + a + m; }
    hCoef[m] = dt * (G.iz ? G.iz[hIdx[m]] : 1) * md.bt * md.h[m] * md.ey[m] / md.wt;   // Hz gets dt * Et~_inc (same sign for all four directions; TE: over eps)
    // Et gets +- dt / epsInf * Hz_inc: the correction goes into the curl term, whose coefficient is the node's own
    eCoef[m] = cE * (normal === 'x' ? G.cey[eIdx[m]] : G.cex[eIdx[m]]) * md.h[m];
  }
  G.src = { normal, dir: s, center: c, span, a, b, k, comp: normal === 'x' ? 'Ey' : 'Ex', hIdx, eIdx, hCoef, eCoef, mode: md, cut,
    delay: (md.beta / 2) / G.om0, port: src.port };
}

function setupPorts(G, ports) {
  const d = G.d, P = G.P, W = G.W, NN = G.NN;
  let M = 0;
  G.ports = ports.map((pt, idx) => {
    const normal = pt.normal === 'y' ? 'y' : 'x', s = pt.dir === '-' ? -1 : 1, c = pt.center, span = +pt.span || 2;
    let k, a, b;
    if (normal === 'x') { k = Math.round(c[0] / d) + P; [a, b] = spanIdx(c[1], span, d, P, G.ny); if (k < 1 || k >= G.nx) throw new Error('port ' + (pt.name || idx + 1) + ' is outside the grid'); }
    else { k = Math.round(c[1] / d) + P; [a, b] = spanIdx(c[0], span, d, P, G.nx); if (k < 1 || k >= G.ny) throw new Error('port ' + (pt.name || idx + 1) + ' is outside the grid'); }
    const o = { name: pt.name || 'port ' + (idx + 1), normal, dir: s, center: c, span, k, a, b, L: b - a, off: M, nModes: Math.max(1, Math.min(4, pt.modes | 0 || 1)), fluxOnly: !!pt.flux };   // flux: a line that only counts power (no modes)
    o.cut = cutEps(G, normal, k, a, b);
    M += o.L;
    return o;
  });
  G.M = M;
  // per monitor cell: the Et node, the two Hz nodes either side, and the sign that makes Et~ (Et~ Hz = Poynting along +normal)
  G.monE = new Uint32Array(Math.max(1, M)); G.monEy = new Uint8Array(Math.max(1, M)); G.monH1 = new Uint32Array(Math.max(1, M)); G.monH2 = new Uint32Array(Math.max(1, M)); G.monS = new Float32Array(Math.max(1, M));
  G.ports.forEach(o => {
    for (let m = 0; m < o.L; m++) {
      const q = o.off + m;
      if (o.normal === 'x') { const row = (o.a + m) * W; G.monE[q] = row + o.k; G.monEy[q] = 1; G.monH1[q] = row + o.k - 1; G.monH2[q] = row + o.k; G.monS[q] = 1; }
      else { G.monE[q] = o.k * W + o.a + m; G.monEy[q] = 0; G.monH1[q] = (o.k - 1) * W + o.a + m; G.monH2[q] = o.k * W + o.a + m; G.monS[q] = -1; }
    }
  });
  const sp = G.src.port, si = sp == null ? 0 : typeof sp === 'number' ? sp : G.ports.findIndex(o => o.name === sp);
  G.srcPort = G.ports.length ? Math.max(0, si) : -1;
  void NN;
}

// the source amplitude at time t (cell units)
export function srcTime(G, t) {
  if (G.cw) { const r = t >= G.ramp ? 1 : 0.5 * (1 - Math.cos(Math.PI * t / G.ramp)); return r * Math.sin(G.om0 * t); }
  const u = (t - G.t0) / G.tau;
  return Math.abs(u) > 6 ? 0 : Math.exp(-0.5 * u * u) * Math.sin(G.om0 * (t - G.t0));
}

// ---------------------------------------------------------------- the step table both engines consume
// per step: [srcH, srcE, cos, -sin, dft?, slot]: the source terms of the H and E updates, the phasor for the full-field
// DFT at the centre wavelength (H at (n+½) dt), whether this step is a record step, and its slot in this batch's records
export function stepTable(G, n0, k) {
  const tab = new Float32Array(6 * k), dt = G.dt, K = G.K, steps = [];
  for (let s = 0; s < k; s++) {
    const n = n0 + s, o = 6 * s, tH = (n + 0.5) * dt;
    tab[o] = srcTime(G, n * dt);
    tab[o + 1] = srcTime(G, tH + G.src.delay);
    if (n % K === 0) { tab[o + 2] = Math.cos(G.om0 * tH); tab[o + 3] = -Math.sin(G.om0 * tH); tab[o + 4] = 1; tab[o + 5] = steps.length; steps.push(n); }
    else tab[o + 5] = -1;
  }
  return { tab, steps };
}

// ---------------------------------------------------------------- the CPU engine
export class CpuEngine {
  constructor(G) {
    this.G = G; this.kind = 'cpu';
    const NN = G.NN;
    this.Ex = new Float32Array(NN); this.Ey = new Float32Array(NN); this.Hz = new Float32Array(NN);
    this.Hzx = new Float32Array(NN); this.Hzy = new Float32Array(NN);
    this.DR = new Float32Array(NN); this.DI = new Float32Array(NN);
    if (G.disp) { this.Px = new Float32Array(NN); this.Py = new Float32Array(NN); this.Pxp = new Float32Array(NN); this.Pyp = new Float32Array(NN); }
  }
  // run k steps of the table; returns the records (2 floats per monitor cell per record step) and the fields
  async run(tab, k, nRec) {
    const G = this.G, nx = G.nx, ny = G.ny, W = G.W, P = G.P, dt = G.dt, PM = G.PM, H = G.H;
    const Ex = this.Ex, Ey = this.Ey, Hz = this.Hz, Hx = this.Hzx, Hy = this.Hzy, cex = G.cex, cey = G.cey, DR = this.DR, DI = this.DI;
    const oDB = W, oAE = 2 * W, oAH = 3 * W, oBH = 3 * W + H, oAEy = 3 * W + 2 * H;
    const src = G.src, hIdx = src.hIdx, hCoef = src.hCoef, eIdx = src.eIdx, eCoef = src.eCoef, srcEy = src.comp === 'Ey', ns = hIdx.length;
    const M = G.M, rec = new Float32Array(Math.max(1, nRec * M * 2)), monE = G.monE, monEy = G.monEy, monH1 = G.monH1, monH2 = G.monH2;
    const disp = !!G.disp, dex = G.dex, dey = G.dey, eix = G.eix, eiy = G.eiy, Px = this.Px, Py = this.Py, Pxp = this.Pxp, Pyp = this.Pyp;
    const c1 = disp ? G.disp.c1 : 0, c3 = disp ? G.disp.c3 : 0, iz = G.iz, teD = disp && !!G.te, dez = G.dez;
    let i, j, p, row, hx, hy, z = 1;
    for (let s = 0; s < k; s++) {
      const o = 6 * s, sH = tab[o], sE = tab[o + 1];
      // H to (n + ½) dt: split in the PML, direct inside
      if (teD) {
        // TE with dispersion: the Hz array is E_z, eps0 E_z = (D - P) / epsInf with the Lorentz ADE on each node,
        // P(n+1) = c1 P(n) - P(n-1) + c3 dEps E_z(n); in the PML each split part carries its own share of P (Px, Py)
        for (j = 0; j < ny; j++) {
          row = j * W; const ay = PM[oAH + j], by = PM[oBH + j], pmlRow = j < P || j >= ny - P;
          for (i = 0; i < nx; i++) {
            p = row + i; z = iz[p]; const de = dez[p], dEy = Ey[p + 1] - Ey[p], dEx = Ex[p + W] - Ex[p];
            if (!pmlRow && i >= P && i < nx - P) {
              let corr = 0;
              if (de !== 0) { const p0 = Px[p], pn = c1 * p0 - Pxp[p] + c3 * de * Hz[p]; corr = z * (pn - p0); Pxp[p] = p0; Px[p] = pn; }
              Hz[p] += dt * z * (dEx - dEy) - corr;
            } else {
              const ax = PM[i]; let cx = 0, cy = 0;
              if (de !== 0) {
                const x0 = Px[p], xn = c1 * x0 - Pxp[p] + c3 * de * Hx[p]; cx = z * (xn - ax * x0); Pxp[p] = x0; Px[p] = xn;
                const y0 = Py[p], yn = c1 * y0 - Pyp[p] + c3 * de * Hy[p]; cy = z * (yn - ay * y0); Pyp[p] = y0; Py[p] = yn;
              }
              hx = ax * Hx[p] - PM[oDB + i] * z * dEy - cx; hy = ay * Hy[p] + by * z * dEx - cy; Hx[p] = hx; Hy[p] = hy; Hz[p] = hx + hy;
            }
          }
        }
      } else for (j = 0; j < ny; j++) {
        row = j * W; const ay = PM[oAH + j], by = PM[oBH + j];
        if (j < P || j >= ny - P) {
          for (i = 0; i < nx; i++) { p = row + i; if (iz) z = iz[p]; hx = PM[i] * Hx[p] - PM[oDB + i] * z * (Ey[p + 1] - Ey[p]); hy = ay * Hy[p] + by * z * (Ex[p + W] - Ex[p]); Hx[p] = hx; Hy[p] = hy; Hz[p] = hx + hy; }
        } else {
          for (i = 0; i < P; i++) { p = row + i; if (iz) z = iz[p]; hx = PM[i] * Hx[p] - PM[oDB + i] * z * (Ey[p + 1] - Ey[p]); hy = Hy[p] + by * z * (Ex[p + W] - Ex[p]); Hx[p] = hx; Hy[p] = hy; Hz[p] = hx + hy; }
          if (iz) for (i = P; i < nx - P; i++) { p = row + i; Hz[p] += dt * iz[p] * (Ex[p + W] - Ex[p] - Ey[p + 1] + Ey[p]); }
          else for (i = P; i < nx - P; i++) { p = row + i; Hz[p] += dt * (Ex[p + W] - Ex[p] - Ey[p + 1] + Ey[p]); }
          for (i = nx - P; i < nx; i++) { p = row + i; if (iz) z = iz[p]; hx = PM[i] * Hx[p] - PM[oDB + i] * z * (Ey[p + 1] - Ey[p]); hy = Hy[p] + by * z * (Ex[p + W] - Ex[p]); Hx[p] = hx; Hy[p] = hy; Hz[p] = hx + hy; }
        }
      }
      if (sH !== 0) for (let m = 0; m < ns; m++) { const q = hIdx[m], v = hCoef[m] * sH; Hz[q] += v; Hx[q] += v; }
      if (tab[o + 4]) { const c = tab[o + 2], sn = tab[o + 3]; for (j = 0; j < ny; j++) { row = j * W; for (i = 0; i < nx; i++) { p = row + i; const h = Hz[p]; DR[p] += h * c; DI[p] += h * sn; } } }
      // E to (n + 1) dt (TE scenes: the in-plane nodes are vacuum, whatever the materials)
      if (!disp || G.te) {
        for (j = 1; j < ny; j++) {
          row = j * W; const ae = PM[oAEy + j];
          if (ae === 1) { for (i = 0; i < nx; i++) { p = row + i; Ex[p] += cex[p] * (Hz[p] - Hz[p - W]); } }
          else { for (i = 0; i < nx; i++) { p = row + i; Ex[p] = ae * Ex[p] + cex[p] * (Hz[p] - Hz[p - W]); } }
        }
        for (j = 0; j < ny; j++) { row = j * W; for (i = 1; i < nx; i++) { p = row + i; Ey[p] = PM[oAE + i] * Ey[p] - cey[p] * (Hz[p] - Hz[p - 1]); } }
      } else {
        // Lorentz ADE: P(n+1) = c1 P(n) - P(n-1) + c3 dEps E(n). The PML damps D = epsInf E + P, (d/dt + s) D = curl H, so
        // epsInf E(n+1) = a epsInf E(n) + b dt curl H - (P(n+1) - a P(n)), with a = exp(-s dt) (1 inside the PML-free region)
        for (j = 1; j < ny; j++) {
          row = j * W; const ae = PM[oAEy + j];
          for (i = 0; i < nx; i++) {
            p = row + i; const de = dex[p];
            if (de === 0) { Ex[p] = ae * Ex[p] + cex[p] * (Hz[p] - Hz[p - W]); continue; }
            const p0 = Px[p], pn = c1 * p0 - Pxp[p] + c3 * de * Ex[p];
            Ex[p] = ae * Ex[p] + cex[p] * (Hz[p] - Hz[p - W]) - eix[p] * (pn - ae * p0); Pxp[p] = p0; Px[p] = pn;
          }
        }
        for (j = 0; j < ny; j++) {
          row = j * W;
          for (i = 1; i < nx; i++) {
            p = row + i; const de = dey[p], ae = PM[oAE + i];
            if (de === 0) { Ey[p] = ae * Ey[p] - cey[p] * (Hz[p] - Hz[p - 1]); continue; }
            const p0 = Py[p], pn = c1 * p0 - Pyp[p] + c3 * de * Ey[p];
            Ey[p] = ae * Ey[p] - cey[p] * (Hz[p] - Hz[p - 1]) - eiy[p] * (pn - ae * p0); Pyp[p] = p0; Py[p] = pn;
          }
        }
      }
      if (sE !== 0) { const F = srcEy ? Ey : Ex; for (let m = 0; m < ns; m++) F[eIdx[m]] += eCoef[m] * sE; }
      // records: Et at (n + 1) dt and Hz at (n + ½) dt, averaged across the monitor line
      const slot = tab[o + 5];
      if (slot >= 0) { const r0 = slot * M * 2; for (let m = 0; m < M; m++) { rec[r0 + 2 * m] = (monEy[m] ? Ey : Ex)[monE[m]]; rec[r0 + 2 * m + 1] = 0.5 * (Hz[monH1[m]] + Hz[monH2[m]]); } }
    }
    return { rec };
  }
  fields() { return { hz: this.Hz, re: this.DR, im: this.DI }; }
  dispose() {}
}

// ---------------------------------------------------------------- monitors: DFT and mode decomposition
export class Analyzer {
  constructor(G) {
    this.G = G;
    const nf = G.nf, M = G.M;
    this.acc = new Float64Array(Math.max(1, nf * M * 4));   // per frequency and monitor cell: Et~ re, im, Hz re, im
    this.modes = null; this.nRec = 0;
    this.ph = new Float64Array(4 * nf);
  }
  add(rec, steps) {
    const G = this.G, nf = G.nf, M = G.M, acc = this.acc, om = G.om, dt = G.dt, sgn = G.monS, ph = this.ph;
    if (!M) return;
    for (let r = 0; r < steps.length; r++) {
      const tH = (steps[r] + 0.5) * dt, tE = tH + 0.5 * dt, r0 = r * M * 2;
      for (let f = 0; f < nf; f++) { ph[4 * f] = Math.cos(om[f] * tE); ph[4 * f + 1] = -Math.sin(om[f] * tE); ph[4 * f + 2] = Math.cos(om[f] * tH); ph[4 * f + 3] = -Math.sin(om[f] * tH); }
      for (let f = 0; f < nf; f++) {
        const ce = ph[4 * f], se = ph[4 * f + 1], ch = ph[4 * f + 2], sh = ph[4 * f + 3], b = f * M * 4;
        for (let m = 0; m < M; m++) {
          const e = sgn[m] * rec[r0 + 2 * m], h = rec[r0 + 2 * m + 1], q = b + 4 * m;
          acc[q] += e * ce; acc[q + 1] += e * se; acc[q + 2] += h * ch; acc[q + 3] += h * sh;
        }
      }
    }
    this.nRec += steps.length;
  }
  // the modes of every port at every frequency, as the monitors see them (Hz averaged across the line: x cos(beta/2))
  solveModes() {
    if (this.modes) return this.modes;
    const G = this.G;
    this.modes = G.ports.map(o => {
      const per = [];
      for (let f = 0; f < G.nf; f++) {
        const list = [];
        for (let q = 0; q < o.nModes; q++) {
          const md = cutMode(G, o.cut, G.om[f], q), cb = Math.cos(md.beta / 2);
          const ha = new Float64Array(o.L); let N = 0;
          for (let m = 0; m < o.L; m++) { ha[m] = md.h[m] * cb; N += md.e[m] * ha[m]; }
          list.push({ e: md.e, ha, N, neff: md.neff, guided: md.guided, h: md.h });
        }
        per.push(list);
      }
      return per;
    });
    return this.modes;
  }
  // amplitudes along +normal (a+) and -normal (a-) of mode q at port pi, frequency f; and the flux along +normal
  amps(pi, f, q) {
    const G = this.G, o = G.ports[pi], md = this.solveModes()[pi][f][q], acc = this.acc, b = f * G.M * 4 + 4 * o.off;
    let Ar = 0, Ai = 0, Br = 0, Bi = 0;
    for (let m = 0; m < o.L; m++) { const k = b + 4 * m; Ar += acc[k] * md.ha[m]; Ai += acc[k + 1] * md.ha[m]; Br += md.e[m] * acc[k + 2]; Bi += md.e[m] * acc[k + 3]; }
    const n2 = 2 * md.N;
    return { pr: (Ar + Br) / n2, pi: (Ai + Bi) / n2, mr: (Ar - Br) / n2, mi: (Ai - Bi) / n2, N: md.N, guided: md.guided, neff: md.neff };
  }
  flux(pi, f) {
    const G = this.G, o = G.ports[pi], acc = this.acc, b = f * G.M * 4 + 4 * o.off;
    let s = 0;
    for (let m = 0; m < o.L; m++) { const k = b + 4 * m; s += acc[k] * acc[k + 2] + acc[k + 1] * acc[k + 3]; }
    return 0.5 * s;
  }
  // transmission into every port and mode, normalised to the power the source port sees coming in, mode by mode
  spectra() {
    const G = this.G, nf = G.nf, np = G.ports.length, sp = G.srcPort, sq = (G.sc.source && G.sc.source.mode) | 0;
    const out = { lam: G.lam, ports: [], R: new Float64Array(nf), Rtot: new Float64Array(nf), Pin: new Float64Array(nf), ok: np > 0 && sp >= 0 };
    if (!out.ok) return out;
    const so = G.ports[sp];
    for (let f = 0; f < nf; f++) {
      const a = this.amps(sp, f, Math.min(sq || 0, so.nModes - 1));
      const ir = so.dir > 0 ? a.mr : a.pr, ii = so.dir > 0 ? a.mi : a.pi;   // travelling inward
      out.Pin[f] = 0.5 * (ir * ir + ii * ii) * a.N;
    }
    for (let pi = 0; pi < np; pi++) {
      const o = G.ports[pi], r = { name: o.name, T: [], Ttot: new Float64Array(nf), neff: [], guided: [] };
      const nq = o.fluxOnly ? 0 : o.nModes;
      for (let q = 0; q < nq; q++) { r.T.push(new Float64Array(nf)); r.neff.push(new Float64Array(nf)); r.guided.push(new Uint8Array(nf)); }
      for (let f = 0; f < nf; f++) {
        const Pin = out.Pin[f] || 1e-300;
        for (let q = 0; q < nq; q++) {
          const a = this.amps(pi, f, q), xr = o.dir > 0 ? a.pr : a.mr, xi = o.dir > 0 ? a.pi : a.mi;
          r.T[q][f] = a.guided ? 0.5 * (xr * xr + xi * xi) * a.N / Pin : NaN;
          r.neff[q][f] = a.neff; r.guided[q][f] = a.guided ? 1 : 0;
        }
        r.Ttot[f] = o.dir * this.flux(pi, f) / Pin;
      }
      if (pi === sp) { r.isSource = true; for (let f = 0; f < nf; f++) { out.R[f] = r.T[0][f]; out.Rtot[f] = 1 + r.Ttot[f]; } }
      out.ports.push(r);
    }
    return out;
  }
}

// total field energy proxy from Hz (the interior only)
export function hzEnergy(G, Hz) {
  const W = G.W, P = G.P; let s = 0;
  for (let j = P; j < G.ny - P; j++) { const row = j * W; for (let i = P; i < G.nx - P; i++) { const h = Hz[row + i]; s += h * h; } }
  return s;
}
