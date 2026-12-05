// Photonics Playground: a small 3D FDTD. The current 2D device is extruded onto a layer stack (box, core layer of
// thickness t, an optional slab for ribs, cladding), stepped on a full Yee grid with a split-field PML on all six faces,
// fed by a one-way quasi-TE mode source, and measured by the power through each port plane.
//
// Cell units inside (dx = 1, c = 1, dt = Courant number). The grid is cubic with d = t / round(t / d0), so the core's
// top and bottom lie on grid planes; side walls take the 2D anisotropic smoothing, layers are averaged exactly in z
// (arithmetic for E along the layers, harmonic for E across them). Constant indices at the centre wavelength.
// Yee layout: Ex(i+½,j,k) Ey(i,j+½,k) Ez(i,j,k+½) Hx(i,j+½,k+½) Hy(i+½,j,k+½) Hz(i+½,j+½,k).
import { buildGrid, colMode, srcTime, C_UM_FS } from './pg-core.js';
import { slab3 } from './pg-materials.js';

const clampv = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------------------------------------------------------- the grid
// scene: the 2D scene (every structure is core material, except one in the scene's background index, a hole or a slot,
// which is cladding; a GDS slab layer becomes the uniform slab of the stack);
// st: { nCore, nBox, nClad, t, slab, below, above }
export function build3D(scene, st, opts) {
  const o = Object.assign({ d0: 0.04, P: 10, courant: 0.5, nf: 41, window: 0.6, maxCells: 9e6, mirrorZ: false, localSlab: false }, opts || {});   // maxCells: the 3D tab's limit; the benchmark harness raises it
  const wl = scene.wavelength, lmin = Math.min(wl.min, wl.max), lmax = Math.max(wl.min, wl.max), lc = (lmin + lmax) / 2;
  const t = st.t, s = st.slab > 0 ? st.slab : 0, kt = Math.max(3, Math.round(t / o.d0)), d = t / kt, P = o.P;
  const eC = st.nCore ** 2, eB = st.nBox ** 2, eL = st.nClad ** 2;
  // the in-plane smoothing of the core layer: the 2D scene with core material in cladding, on this grid
  const sc2 = Object.assign({}, scene, { background: st.nClad, materials: undefined, structures: scene.structures.filter(x => x.layer !== 'slab').map(x => Object.assign({}, x, { n: x.n === scene.background ? st.nClad : st.nCore, material: undefined })),
    grid: { dx: d }, pml: P, courant: o.courant, wavelength: { min: lmin, max: lmax, n: 3 }, run: {} });
  const G2 = buildGrid(sc2);
  const nx = G2.nx, ny = G2.ny, Wx = G2.W, Hy = G2.H;
  // localSlab: the slab only where the scene's slab-layer structures are (a partly etched region, as in a crossing's
  // tapers), with its own in-plane smoothing; elsewhere the slab layer has the core layer's pattern. The ports are then
  // taken to be on strip guides. Without it, a slab is uniform under the whole device (a rib everywhere)
  const slabStr = scene.structures.filter(x => x.layer === 'slab'), local = s > 0 && o.localSlab && slabStr.length > 0;
  const S2 = local ? buildGrid(Object.assign({}, sc2, { structures: slabStr.map(x => Object.assign({}, x, { n: st.nCore, material: undefined, layer: undefined })).concat(sc2.structures) })) : null;
  // mirrorZ: a mirror plane at the core's mid-height, for quasi-TE light in a stack symmetric about it (E_x, E_y, H_z
  // even, E_z, H_x, H_y odd), so that only the lower half is stepped and there is no absorbing layer at its top. With an
  // odd number of cells across the core the plane lies at half-integer height, where E_z, H_x and H_y vanish (mz 1);
  // with an even number it is the integer plane kM, whose E_x and E_y see the image of the H_x, H_y below it (mz 2)
  const zb = Math.round(st.below / d), za = Math.round(st.above / d), nzi = zb + kt + za;
  let mz = 0, kM = -1;
  if (o.mirrorZ) {
    if (st.nBox !== st.nClad || s > 0 || zb !== za) throw new Error('a mirror plane needs a stack symmetric about the core');
    mz = kt % 2 ? 1 : 2; kM = P + zb + Math.floor(kt / 2);
  }
  const nz = mz ? kM + 1 : nzi + 2 * P, Dz = nz + 1, kHi = mz ? nz : nz - P;   // kHi: the top of the interior (no PML above it)
  const Sz = Wx * Hy, N = Sz * Dz;
  if (N > o.maxCells) throw new Error('the 3D grid would have ' + (N / 1e6).toFixed(1) + ' million cells; choose a coarser grid or a smaller device');
  const k0 = P + zb;   // grid plane index of z = 0 (the top of the box)
  const zOf = k => (k - k0) * d;   // z (um) of plane k
  // eps of the layers at a column: z < 0 box; 0 < z < s slab (core material); s < z < t core or cladding; z > t cladding
  const layers = [[-Infinity, 0, 'box'], [0, s, 'slab'], [s, t, 'core'], [t, Infinity, 'clad']].filter(L => L[1] > L[0]);
  const frac = (z0, z1) => layers.map(L => [L[2], Math.max(0, Math.min(z1, L[1]) - Math.max(z0, L[0])) / (z1 - z0)]);
  const epsLayer = (name, epsCoreLayer, epsSlabLayer) => name === 'box' ? eB : name === 'slab' ? epsSlabLayer : name === 'clad' ? eL : epsCoreLayer;
  // corner fill (for Ez, tangential to the side walls: arithmetic): eps at (i, j) averaged over the cell around it
  const cornerOf = g => {
    const c = new Float32Array(Sz);
    for (let j = 0; j < Hy; j++) for (let i = 0; i < Wx; i++) {
      let sum = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) sum += g.epsAt((i - 0.5 + (a + 0.5) / 4 - P) * d, (j - 0.5 + (b + 0.5) / 4 - P) * d);
      c[j * Wx + i] = sum / 16;
    }
    return c;
  };
  const corner = cornerOf(G2), cornerS = S2 ? cornerOf(S2) : null;
  const eix = new Float32Array(N), eiy = new Float32Array(N), eiz = new Float32Array(N);
  const fz = []; for (let k = 0; k < Dz; k++) fz.push(frac(zOf(k - 0.5), zOf(k + 0.5)));
  const fzh = []; for (let k = 0; k < Dz; k++) fzh.push(frac(zOf(k), zOf(k + 1)));
  for (let k = 0; k < Dz; k++) {
    const F = fz[k], Fh = fzh[k], base = k * Sz;
    for (let q = 0; q < Sz; q++) {
      let ex = 0, ey = 0, iz = 0;
      const exC = 1 / G2.eix[q], eyC = 1 / G2.eiy[q], ezC = corner[q];
      const exS = S2 ? 1 / S2.eix[q] : eC, eyS = S2 ? 1 / S2.eiy[q] : eC, ezS = S2 ? cornerS[q] : eC;
      for (let m = 0; m < F.length; m++) { const [nm, f] = F[m]; if (f) { ex += f * epsLayer(nm, exC, exS); ey += f * epsLayer(nm, eyC, eyS); } }
      for (let m = 0; m < Fh.length; m++) { const [nm, f] = Fh[m]; if (f) iz += f / epsLayer(nm, ezC, ezS); }
      eix[base + q] = 1 / ex; eiy[base + q] = 1 / ey; eiz[base + q] = iz;
    }
  }
  // PML: the same graded damping rate as in 2D, on every face
  const dt = o.courant, smax = 0.8 * 4 / st.nClad, prof = n => pmlProfile(n, P, smax, dt);
  const G = { scene, st, d, P, nx, ny, nz, Wx, Hy, Dz, Sz, N, dt, k0, kt, zb, za, lmin, lmax, lc, eix, eiy, eiz, G2, corner, smax, mz, kM, kHi, localSlab: local,
    px: prof(nx), py: prof(ny), pz: mz ? pmlProfile(nz, P, smax, dt, true) : prof(nz), om0: 2 * Math.PI * d / lc, zOf, nf: o.nf };
  G.lam = new Float64Array(o.nf); G.om = new Float64Array(o.nf);
  for (let f = 0; f < o.nf; f++) { G.lam[f] = o.nf === 1 ? lc : lmin + (lmax - lmin) * f / (o.nf - 1); G.om[f] = 2 * Math.PI * d / G.lam[f]; }
  const omMax = 2 * Math.PI * d / lmin, omMin = 2 * Math.PI * d / lmax;
  G.K = Math.max(1, Math.floor(2 * Math.PI / (omMax * dt) / 8));
  const dw = Math.max(omMax - G.om0, G.om0 - omMin, 0.02 * G.om0);
  G.tau = 1.48 / dw; G.t0 = 6 * G.tau; G.tEnd = G.t0 + 6 * G.tau; G.cw = false;
  G.stepsPerPeriod = 2 * Math.PI / (G.om0 * dt);
  setupSource3D(G, scene.source, o.window);
  setupPorts3D(G, scene.ports, o.window);
  return G;
}

// per axis: the PML's a and b*dt at integer (I) and half-integer (H) positions (lowOnly: no layer at the high end)
function pmlProfile(n, P, smax, dt, lowOnly) {
  const aI = new Float32Array(n + 1), bI = new Float32Array(n + 1), aH = new Float32Array(n + 1), bH = new Float32Array(n + 1);
  const sg = pos => { const u = Math.max(P - pos, lowOnly ? 0 : pos - (n - P), 0) / P; return P ? smax * u * u * u : 0; };
  const co = sv => { const a = Math.exp(-sv * dt); return [a, (sv > 0 ? (1 - a) / (sv * dt) : 1) * dt]; };
  for (let i = 0; i <= n; i++) { const c1 = co(sg(i)), c2 = co(sg(i + 0.5)); aI[i] = c1[0]; bI[i] = c1[1]; aH[i] = c2[0]; bH[i] = c2[1]; }
  return { aI, bI, aH, bH };
}

// the normalization run: the source's cross-section carried on as a straight guide along the source's normal, with
// one port at the source port's place. What flows through it is the power the source puts into the guide when
// nothing comes back, so T and R of the device are exact ratios (as MEEP and Lumerical do it).
export function buildRef3D(G) {
  const s = G.src, sp = G.ports[G.srcPort];
  if (!sp || sp.normal !== s.normal) return null;
  const P = G.P, off = sp.pl.k - s.pl.k, mg = 8, ks = P + mg + Math.max(0, -off), n1 = ks + Math.max(0, off) + mg + P;
  const R = Object.assign({}, G, { ref: true, modeOf: { G, pi: G.srcPort } });
  let col;
  if (s.normal === 'x') { R.nx = n1; R.Wx = n1 + 1; col = (k, j) => k * G.Sz + j * G.Wx + s.pl.k; }
  else { R.ny = n1; R.Hy = n1 + 1; col = (k, i) => k * G.Sz + s.pl.k * G.Wx + i; }
  R.Sz = R.Wx * R.Hy; R.N = R.Sz * R.Dz;
  ['eix', 'eiy', 'eiz'].forEach(key => {
    const a = new Float32Array(R.N), src = G[key];
    for (let k = 0; k < R.Dz; k++) for (let j = 0; j < R.Hy; j++) for (let i = 0; i < R.Wx; i++)
      a[k * R.Sz + j * R.Wx + i] = s.normal === 'x' ? src[col(k, j)] : src[col(k, i)];
    R[key] = a;
  });
  if (s.normal === 'x') R.px = pmlProfile(R.nx, P, G.smax, G.dt); else R.py = pmlProfile(R.ny, P, G.smax, G.dt);
  const pl = Object.assign({}, s.pl, { k: ks }), n = s.hIdx.length, L = s.pl.b - s.pl.a, hIdx = new Uint32Array(n), eIdx = new Uint32Array(n);
  for (let q = 0; q < n; q++) {
    const kz = Math.floor(q / L), m = q % L, kk = s.pl.ka + kz;
    if (s.normal === 'x') { const row = kk * R.Sz + (s.pl.a + m) * R.Wx; hIdx[q] = row + (s.dir > 0 ? ks - 1 : ks); eIdx[q] = row + ks; }
    else { hIdx[q] = kk * R.Sz + (s.dir > 0 ? ks - 1 : ks) * R.Wx + s.pl.a + m; eIdx[q] = kk * R.Sz + ks * R.Wx + s.pl.a + m; }
  }
  R.src = Object.assign({}, s, { pl, hIdx, eIdx });
  R.ports = [Object.assign({}, sp, { pl: Object.assign({}, sp.pl, { k: ks + off }), off: 0 })];
  R.M = R.ports[0].L; R.srcPort = 0;
  portIndex(R);
  return R;
}

// the vertical TE slab profile of the core layer (E along the layers; H_z follows it) at heights z (um)
function slabProfile(st, lam, zs) {
  const n = slab3(st.nBox, st.nCore, st.nClad, st.t, lam, 'TE', 0), k0 = 2 * Math.PI / lam;
  const kk = k0 * Math.sqrt(st.nCore ** 2 - n * n), gs = k0 * Math.sqrt(n * n - st.nBox ** 2), gc = k0 * Math.sqrt(n * n - st.nClad ** 2), ph = Math.atan(gs / kk);
  return { n, g: zs.map(z => z < 0 ? Math.cos(ph) * Math.exp(gs * z) : z > st.t ? Math.cos(kk * st.t - ph) * Math.exp(-gc * (z - st.t)) : Math.cos(kk * z - ph)) };
}

// a plane across a guide: in-plane nodes a..b-1 (as in 2D), vertical nodes ka..kb-1 inside the window around the core
function planeIdx(G, d, normal, c, span, win) {
  const P = G.P;
  let k, a, b;
  if (normal === 'x') { k = Math.round(c[0] / G.d) + P; a = Math.ceil((c[1] - span / 2) / G.d + P - 0.5); b = Math.floor((c[1] + span / 2) / G.d + P - 0.5) + 1; a = Math.max(1, a); b = Math.min(G.ny - 1, b); }
  else { k = Math.round(c[1] / G.d) + P; a = Math.ceil((c[0] - span / 2) / G.d + P - 0.5); b = Math.floor((c[0] + span / 2) / G.d + P - 0.5) + 1; a = Math.max(1, a); b = Math.min(G.nx - 1, b); }
  const ka = Math.max(1, G.k0 - Math.round(win / G.d)), kb = Math.min(G.mz ? G.nz : G.nz - 1, G.k0 + G.kt + Math.round(win / G.d) + 1);
  return { k, a, b, ka, kb };
  void d;
}

// the quasi-TE mode on a plane: the 2D lateral mode (Hz, as in the playground's 2D model with the slab index of the core)
// times the vertical slab profile. Returns Hz and Et~ = beta~ Hz / (w~ eps) on the plane's nodes, and n_eff
function planeMode(G, pl, normal, om) {
  const st = G.st, lam = 2 * Math.PI * G.d / om, L = pl.b - pl.a, nzp = pl.kb - pl.ka, W2 = G.G2.W;
  const vert = slabProfile(st, lam, Array.from({ length: nzp }, (_, m) => G.zOf(pl.ka + m)));
  // lateral: the 2D cut with the core's slab index in the side material (strip: cladding; rib: the slab's index)
  const nSide = st.slab > 0 && !G.localSlab ? slab3(st.nBox, st.nCore, st.nClad, st.slab, lam, 'TE', 0) : st.nClad, e1 = vert.n ** 2, e2 = nSide ** 2;
  const eC = st.nCore ** 2, eL = st.nClad ** 2;
  const map = inv => { const e = 1 / inv, f = clampv((e - eL) / (eC - eL), 0, 1); return 1 / (e2 + f * (e1 - e2)); };
  const ex = new Float64Array(L + 1), ey = new Float64Array(L);
  for (let m = 0; m <= L; m++) { const q = normal === 'x' ? Math.min(pl.a + m, G.ny) * W2 + pl.k : pl.k * W2 + Math.min(pl.a + m, G.nx); ex[m] = map(normal === 'x' ? G.G2.eix[q] : G.G2.eiy[q]); }
  for (let m = 0; m < L; m++) { const q = normal === 'x' ? (pl.a + m) * W2 + pl.k : pl.k * W2 + pl.a + m; ey[m] = map(normal === 'x' ? G.G2.eiy[q] : G.G2.eix[q]); }
  const dt = G.dt, wt = 2 / dt * Math.sin(om * dt / 2), r = colMode(ex, ey, L, wt * wt, 0);
  const lat = new Float64Array(L); let pk = 0;
  for (let m = 0; m < L; m++) { lat[m] = r.u[m] / Math.sqrt(ey[m]); if (Math.abs(lat[m]) > Math.abs(pk)) pk = lat[m]; }
  for (let m = 0; m < L; m++) lat[m] /= pk;
  const bt = Math.sqrt(Math.max(0, r.b2)), beta = 2 * Math.asin(Math.min(1, bt / 2));
  let vpk = 0; vert.g.forEach(v => { vpk = Math.max(vpk, Math.abs(v)); });
  const hz = new Float64Array(L * nzp), et = new Float64Array(L * nzp);
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) {
    const q = kz * L + m, kk = pl.ka + kz, node = normal === 'x' ? kk * G.Sz + (pl.a + m) * G.Wx + pl.k : kk * G.Sz + pl.k * G.Wx + pl.a + m;
    hz[q] = lat[m] * vert.g[kz] / vpk;
    et[q] = bt * hz[q] * (normal === 'x' ? G.eiy[node] : G.eix[node]) / wt;
  }
  return { hz, et, beta, bt, wt, neff: beta / om, L, nzp };
}

// the quasi-TM mode on an x-normal plane (E_z dominant): the vertical TM slab profile of H_y times a lateral profile of
// E_z, which is tangential to the side walls, so the lateral operator has no 1/eps (d2/dy2 + w~2 eps_eff, eps_eff from
// the corner fill as planeMode maps the core to the slab's index). H_y and E_z = -beta~ H_y / (w~ eps) on the plane's
// half-integer heights, at the integer lateral nodes a..b-1
function planeModeTM(G, pl, om) {
  const st = G.st, lam = 2 * Math.PI * G.d / om, L = pl.b - pl.a, nzp = pl.kb - pl.ka, W2 = G.G2.W;
  const eB = st.nBox ** 2, eC = st.nCore ** 2, eL = st.nClad ** 2, ns = slab3(st.nBox, st.nCore, st.nClad, st.t, lam, 'TM', 0), k0 = 2 * Math.PI / lam;
  const kk = k0 * Math.sqrt(eC - ns * ns), gs = k0 * Math.sqrt(ns * ns - eB), gc = k0 * Math.sqrt(ns * ns - eL), ph = Math.atan(eC * gs / (eB * kk));
  const vert = Array.from({ length: nzp }, (_, m) => { const z = G.zOf(pl.ka + m + 0.5); return z < 0 ? Math.cos(ph) * Math.exp(gs * z) : z > st.t ? Math.cos(kk * st.t - ph) * Math.exp(-gc * (z - st.t)) : Math.cos(kk * z - ph); });
  const e1 = ns * ns, e2 = eL, epsLat = new Float64Array(L), ones = new Float64Array(L + 1).fill(1);
  for (let m = 0; m < L; m++) { const e = G.corner[(pl.a + m) * W2 + pl.k], f = clampv((e - eL) / (eC - eL), 0, 1); epsLat[m] = e2 + f * (e1 - e2); }
  const dt = G.dt, wt = 2 / dt * Math.sin(om * dt / 2), r = colMode(ones, ones, L, wt * wt, 0, epsLat);
  const lat = new Float64Array(L); let pk = 0;
  for (let m = 0; m < L; m++) { lat[m] = r.u[m]; if (Math.abs(lat[m]) > Math.abs(pk)) pk = lat[m]; }
  for (let m = 0; m < L; m++) lat[m] /= pk;
  const bt = Math.sqrt(Math.max(0, r.b2)), beta = 2 * Math.asin(Math.min(1, bt / 2));
  let vpk = 0; vert.forEach(v => { vpk = Math.max(vpk, Math.abs(v)); });
  const hy = new Float64Array(L * nzp), ez = new Float64Array(L * nzp);
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) {
    const q = kz * L + m, node = (pl.ka + kz) * G.Sz + (pl.a + m) * G.Wx + pl.k;
    hy[q] = lat[m] * vert[kz] / vpk;
    ez[q] = -bt * hy[q] * G.eiz[node] / wt;
  }
  return { hy, ez, beta, bt, wt, neff: beta / om, L, nzp, tm: true };
}

function setupSource3D(G, src, win) {
  const normal = src.normal === 'y' ? 'y' : 'x', s = src.dir === '-' ? -1 : 1, pl = planeIdx(G, G.d, normal, src.center, +src.span || 2, win);
  if (src.pol === 'TM') {   // TF/SF on (H_y, E_z): H_y at k - 1/2 takes -dt E_z,inc(k); E_z at k takes -dt/eps H_y,inc(k - 1/2)
    if (normal !== 'x' || s < 0) throw new Error('a TM source must launch along +x');
    const md = planeModeTM(G, pl, G.om0), n = md.L * md.nzp, dt = G.dt;
    const hIdx = new Uint32Array(n), eIdx = new Uint32Array(n), hCoef = new Float32Array(n), eCoef = new Float32Array(n);
    for (let kz = 0; kz < md.nzp; kz++) for (let m = 0; m < md.L; m++) {
      const q = kz * md.L + m, row = (pl.ka + kz) * G.Sz + (pl.a + m) * G.Wx;
      hIdx[q] = row + pl.k - 1; eIdx[q] = row + pl.k;
      hCoef[q] = -dt * md.ez[q]; eCoef[q] = -dt * G.eiz[eIdx[q]] * md.hy[q];
    }
    G.src = { normal, dir: s, pl, comp: 'Ez', tm: true, hIdx, eIdx, hCoef, eCoef, mode: md, delay: (md.beta / 2) / G.om0, port: src.port };
    return;
  }
  const md = planeMode(G, pl, normal, G.om0), L = md.L, nzp = md.nzp, n = L * nzp, dt = G.dt;
  const hIdx = new Uint32Array(n), eIdx = new Uint32Array(n), hCoef = new Float32Array(n), eCoef = new Float32Array(n), cE = normal === 'x' ? s : -s;
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) {
    const q = kz * L + m, kk = pl.ka + kz, base = kk * G.Sz;
    if (normal === 'x') { const row = base + (pl.a + m) * G.Wx; hIdx[q] = row + (s > 0 ? pl.k - 1 : pl.k); eIdx[q] = row + pl.k; }
    else { hIdx[q] = base + (s > 0 ? pl.k - 1 : pl.k) * G.Wx + pl.a + m; eIdx[q] = base + pl.k * G.Wx + pl.a + m; }
    hCoef[q] = dt * md.et[q];
    eCoef[q] = cE * dt * (normal === 'x' ? G.eiy[eIdx[q]] : G.eix[eIdx[q]]) * md.hz[q];
  }
  G.src = { normal, dir: s, pl, comp: normal === 'x' ? 'Ey' : 'Ex', hIdx, eIdx, hCoef, eCoef, mode: md, delay: (md.beta / 2) / G.om0, port: src.port };
}

// per port: the plane's nodes; records hold Et1, Et2 (the two E components in the plane) and Ht1, Ht2 (H averaged
// across the plane), ordered so that Et1 Ht1 - Et2 Ht2 is the power flow along +normal
function setupPorts3D(G, ports, win) {
  let M = 0;
  G.ports = ports.map((p, idx) => {
    const normal = p.normal === 'y' ? 'y' : 'x', pl = planeIdx(G, G.d, normal, p.center, +p.span || 2, win);
    const o = { name: p.name || 'port ' + (idx + 1), normal, dir: p.dir === '-' ? -1 : 1, pl, L: (pl.b - pl.a) * (pl.kb - pl.ka), off: M };
    M += o.L; return o;
  });
  G.M = M;
  portIndex(G);
  const sp = G.src.port, si = typeof sp === 'number' ? sp : G.ports.findIndex(o => o.name === sp);
  G.srcPort = G.ports.length ? Math.max(0, si) : -1;
}

// the six field indices each port node records
function portIndex(G) {
  const M = G.M;
  // x-normal: S_x = Ey Hz - Ez Hy;  y-normal: S_y = Ez Hx - Ex Hz = (-Ex) Hz - (-Ez) Hx  (sign folded into monS)
  // with a mirror plane at the integer plane kM (mz 2) its nodes stand for themselves alone, the others for a pair: weight 1/2
  const idx = new Uint32Array(Math.max(1, M) * 6), sgn = new Float32Array(Math.max(1, M)), wgt = new Float32Array(Math.max(1, M));
  G.ports.forEach(o => {
    const { a, b, ka, kb, k } = o.pl, L = b - a;
    for (let kz = ka; kz < kb; kz++) for (let m = 0; m < L; m++) {
      const q = o.off + (kz - ka) * L + m, base = kz * G.Sz;
      wgt[q] = G.mz === 2 && kz === G.kM ? 0.5 : 1;
      // indices into the six fields laid end to end: Ex 0, Ey 1, Ez 2, Hx 3, Hy 4, Hz 5 (times N)
      if (o.normal === 'x') {
        const p = base + (a + m) * G.Wx + k;
        idx.set([1 * G.N + p, 2 * G.N + p, 5 * G.N + p - 1, 5 * G.N + p, 4 * G.N + p - 1, 4 * G.N + p], 6 * q);   // Ey, Ez | Hz pair, Hy pair
        sgn[q] = 1;
      } else {
        const p = base + k * G.Wx + a + m;
        idx.set([0 * G.N + p, 2 * G.N + p, 5 * G.N + p - G.Wx, 5 * G.N + p, 3 * G.N + p - G.Wx, 3 * G.N + p], 6 * q);   // Ex, Ez | Hz pair, Hx pair
        sgn[q] = -1;
      }
    }
  });
  G.monIdx = idx; G.monS = sgn; G.monW = wgt;
}

// the cells of the absorbing layers, where the GPU engine keeps the split parts (packed slab by slab, see sIdx there)
export function pmlCells(G) {
  const P = G.P, nzm = G.kHi - P;
  return G.nx * G.ny * (P + G.nz - G.kHi) + 2 * G.nx * P * nzm + 2 * P * (G.ny - 2 * P) * nzm;
}

export function stepTable3D(G, n0, k) {
  const tab = new Float32Array(6 * k), dt = G.dt, steps = [];
  for (let s = 0; s < k; s++) {
    const n = n0 + s, o = 6 * s, tH = (n + 0.5) * dt;
    tab[o] = srcTime(G, n * dt); tab[o + 1] = srcTime(G, tH + G.src.delay);
    if (n % G.K === 0) { tab[o + 5] = steps.length; steps.push(n); tab[o + 2] = Math.cos(G.om0 * tH); tab[o + 3] = -Math.sin(G.om0 * tH); } else tab[o + 5] = -1;
  }
  return { tab, steps };
}

// ---------------------------------------------------------------- the CPU engine (for small grids and as the reference)
export class Cpu3D {
  constructor(G) {
    if (G.mz || G.src.tm) throw new Error('the CPU engine has no mirror plane and no TM source');
    this.G = G; this.kind = 'cpu'; const N = G.N;
    this.E = [new Float32Array(N), new Float32Array(N), new Float32Array(N)]; this.H = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
    this.SE = Array.from({ length: 6 }, () => new Float32Array(N)); this.SH = Array.from({ length: 6 }, () => new Float32Array(N));
  }
  async run(tab, k, nRec) {
    const G = this.G, { nx, ny, nz, Wx, Sz, P } = G, [Ex, Ey, Ez] = this.E, [Hx, Hy, Hz] = this.H, SE = this.SE, SH = this.SH;
    const { px, py, pz } = G, ix = G.eix, iy = G.eiy, iz = G.eiz, M = G.M, rec = new Float32Array(Math.max(1, nRec * M * 4)), F = [Ex, Ey, Ez, Hx, Hy, Hz];
    const src = G.src, ns = src.hIdx.length, Esrc = src.comp === 'Ey' ? Ey : Ex;
    const inside = (i, j, kk) => i >= P && i < nx - P && j >= P && j < ny - P && kk >= P && kk < nz - P;
    for (let s = 0; s < k; s++) {
      const o = 6 * s, sH = tab[o], sE = tab[o + 1];
      // H
      for (let kk = 0; kk < nz; kk++) for (let j = 0; j < ny; j++) {
        const row = kk * Sz + j * Wx;
        for (let i = 0; i < nx; i++) {
          const p = row + i;
          const dEzy = Ez[p + Wx] - Ez[p], dEyz = Ey[p + Sz] - Ey[p], dExz = Ex[p + Sz] - Ex[p], dEzx = Ez[p + 1] - Ez[p], dEyx = Ey[p + 1] - Ey[p], dExy = Ex[p + Wx] - Ex[p];
          if (inside(i, j, kk)) { Hx[p] -= G.dt * (dEzy - dEyz); Hy[p] -= G.dt * (dExz - dEzx); Hz[p] -= G.dt * (dEyx - dExy); continue; }
          let a = py.aH[j] * SH[0][p] - py.bH[j] * dEzy, b = pz.aH[kk] * SH[1][p] + pz.bH[kk] * dEyz; SH[0][p] = a; SH[1][p] = b; Hx[p] = a + b;
          a = pz.aH[kk] * SH[2][p] - pz.bH[kk] * dExz; b = px.aH[i] * SH[3][p] + px.bH[i] * dEzx; SH[2][p] = a; SH[3][p] = b; Hy[p] = a + b;
          a = px.aH[i] * SH[4][p] - px.bH[i] * dEyx; b = py.aH[j] * SH[5][p] + py.bH[j] * dExy; SH[4][p] = a; SH[5][p] = b; Hz[p] = a + b;
        }
      }
      if (sH !== 0) { const hs = src.normal === 'x' ? SH[4] : SH[5]; for (let m = 0; m < ns; m++) { const q = src.hIdx[m], v = src.hCoef[m] * sH; Hz[q] += v; hs[q] += v; } }
      // E
      for (let kk = 0; kk < nz; kk++) for (let j = 0; j < ny; j++) {
        const row = kk * Sz + j * Wx;
        for (let i = 0; i < nx; i++) {
          const p = row + i;
          const dHzy = Hz[p] - Hz[p - Wx], dHyz = Hy[p] - Hy[p - Sz], dHxz = Hx[p] - Hx[p - Sz], dHzx = Hz[p] - Hz[p - 1], dHyx = Hy[p] - Hy[p - 1], dHxy = Hx[p] - Hx[p - Wx];
          const doX = j >= 1 && kk >= 1, doY = i >= 1 && kk >= 1, doZ = i >= 1 && j >= 1;
          if (inside(i, j, kk)) {
            if (doX) Ex[p] += G.dt * ix[p] * (dHzy - dHyz);
            if (doY) Ey[p] += G.dt * iy[p] * (dHxz - dHzx);
            if (doZ) Ez[p] += G.dt * iz[p] * (dHyx - dHxy);
            continue;
          }
          if (doX) { const a = py.aI[j] * SE[0][p] + py.bI[j] * ix[p] * dHzy, b = pz.aI[kk] * SE[1][p] - pz.bI[kk] * ix[p] * dHyz; SE[0][p] = a; SE[1][p] = b; Ex[p] = a + b; }
          if (doY) { const a = pz.aI[kk] * SE[2][p] + pz.bI[kk] * iy[p] * dHxz, b = px.aI[i] * SE[3][p] - px.bI[i] * iy[p] * dHzx; SE[2][p] = a; SE[3][p] = b; Ey[p] = a + b; }
          if (doZ) { const a = px.aI[i] * SE[4][p] + px.bI[i] * iz[p] * dHyx, b = py.aI[j] * SE[5][p] - py.bI[j] * iz[p] * dHxy; SE[4][p] = a; SE[5][p] = b; Ez[p] = a + b; }
        }
      }
      // the x-derivative part of Ey (SE[3]) or the y-derivative part of Ex (SE[0]): the part across the source plane
      if (sE !== 0) { const sidx = src.comp === 'Ey' ? 3 : 0; for (let m = 0; m < ns; m++) { const q = src.eIdx[m], v = src.eCoef[m] * sE; Esrc[q] += v; SE[sidx][q] += v; } }
      const slot = tab[o + 5];
      if (slot >= 0) { const r0 = slot * M * 4, I = G.monIdx; for (let m = 0; m < M; m++) { const b = 6 * m, rd = q => F[Math.floor(q / G.N)][q % G.N]; rec[r0 + 4 * m] = rd(I[b]); rec[r0 + 4 * m + 1] = rd(I[b + 1]); rec[r0 + 4 * m + 2] = 0.5 * (rd(I[b + 2]) + rd(I[b + 3])); rec[r0 + 4 * m + 3] = 0.5 * (rd(I[b + 4]) + rd(I[b + 5])); } }
    }
    return { rec };
  }
  slices(kz, ix0) { return sliceCpu(this, kz, ix0); }
  dispose() {}
}

function sliceCpu(e, kz, ix0) {
  const G = e.G, top = new Float32Array(G.Sz), side = new Float32Array(G.Hy * G.Dz);
  top.set(e.H[2].subarray(kz * G.Sz, (kz + 1) * G.Sz));
  for (let k = 0; k < G.Dz; k++) for (let j = 0; j < G.Hy; j++) { const p = k * G.Sz + j * G.Wx + ix0; side[k * G.Hy + j] = e.E[0][p] ** 2 + e.E[1][p] ** 2 + e.E[2][p] ** 2; }
  return { top, side };
}

// ---------------------------------------------------------------- the analysis: DFT on the port planes, flux, an approximate mode split
export class Analyzer3D {
  constructor(G) { this.G = G; this.acc = new Float64Array(Math.max(1, G.nf * G.M * 8)); this.modes = null; }
  add(rec, steps) {
    const G = this.G, nf = G.nf, M = G.M, acc = this.acc, dt = G.dt, sg = G.monS;
    for (let r = 0; r < steps.length; r++) {
      const tH = (steps[r] + 0.5) * dt, tE = tH + 0.5 * dt, r0 = r * M * 4;
      for (let f = 0; f < nf; f++) {
        const ce = Math.cos(G.om[f] * tE), se = -Math.sin(G.om[f] * tE), ch = Math.cos(G.om[f] * tH), sh = -Math.sin(G.om[f] * tH), b = f * M * 8;
        for (let m = 0; m < M; m++) {
          const e1 = sg[m] * rec[r0 + 4 * m], e2 = sg[m] * rec[r0 + 4 * m + 1], h1 = rec[r0 + 4 * m + 2], h2 = rec[r0 + 4 * m + 3], q = b + 8 * m;
          acc[q] += e1 * ce; acc[q + 1] += e1 * se; acc[q + 2] += e2 * ce; acc[q + 3] += e2 * se; acc[q + 4] += h1 * ch; acc[q + 5] += h1 * sh; acc[q + 6] += h2 * ch; acc[q + 7] += h2 * sh;
        }
      }
    }
  }
  flux(pi, f) {   // power along +normal through the port plane (in units of the source's)
    const G = this.G, o = G.ports[pi], acc = this.acc, b = f * G.M * 8 + 8 * o.off, w = G.monW; let s = 0;
    for (let m = 0; m < o.L; m++) { const q = b + 8 * m; s += w[o.off + m] * (acc[q] * acc[q + 4] + acc[q + 1] * acc[q + 5] - (acc[q + 2] * acc[q + 6] + acc[q + 3] * acc[q + 7])); }
    return 0.5 * s;
  }
  amps(pi, f) {   // the quasi-TE mode's amplitudes along +/- normal, from the dominant pair (Et1, Ht1)
    const G = this.G, o = G.ports[pi], w = G.monW.subarray(o.off, o.off + o.L);
    if (!this.modes) this.modes = G.ports.map(() => []);
    let md = this.modes[pi][f];
    if (!md) { const MG = G.modeOf ? G.modeOf.G : G; md = planeMode(MG, G.modeOf ? MG.ports[G.modeOf.pi].pl : o.pl, o.normal, G.om[f]); const cb = Math.cos(md.beta / 2); md.ha = md.hz.map(v => v * cb); md.N = md.et.reduce((s, v, q) => s + w[q] * v * md.ha[q], 0); this.modes[pi][f] = md; }
    const acc = this.acc, b = f * G.M * 8 + 8 * o.off; let Ar = 0, Ai = 0, Br = 0, Bi = 0;
    for (let m = 0; m < o.L; m++) { const q = b + 8 * m, wm = w[m]; Ar += wm * acc[q] * md.ha[m]; Ai += wm * acc[q + 1] * md.ha[m]; Br += wm * md.et[m] * acc[q + 4]; Bi += wm * md.et[m] * acc[q + 5]; }
    const n2 = 2 * md.N;
    return { pr: (Ar + Br) / n2, pi: (Ai + Bi) / n2, mr: (Ar - Br) / n2, mi: (Ai - Bi) / n2, N: md.N, neff: md.neff };
  }
  // the incoming power at the source port: all of it (flux) and in the quasi-TE mode, measured here (in a
  // normalization run) or, without one, estimated from this run's own source port
  incoming() {
    const G = this.G, nf = G.nf, so = G.ports[G.srcPort], P = new Float64Array(nf), Pm = new Float64Array(nf), back = new Float64Array(nf);
    for (let f = 0; f < nf; f++) {
      const a = this.amps(G.srcPort, f), ir = so.dir > 0 ? a.mr : a.pr, ii = so.dir > 0 ? a.mi : a.pi, rr = so.dir > 0 ? a.pr : a.mr, ri = so.dir > 0 ? a.pi : a.mi;
      Pm[f] = 0.5 * (ir * ir + ii * ii) * a.N; back[f] = 0.5 * (rr * rr + ri * ri) * a.N;
      P[f] = -so.dir * this.flux(G.srcPort, f);
    }
    return { P, Pm, back };
  }
  // T: the power through each port plane (all modes and radiation crossing it) over the incoming power; Tmode: the
  // quasi-TE mode's power over the incoming mode's power (the separable profile is approximate, but its error cancels
  // between like cross-sections); R: what does not go on past the source port, 1 - net / incoming (with a reference),
  // else the backward mode at the source port (which has a floor of about 1e-3 from the approximate profile)
  spectra(ref) {
    const G = this.G, nf = G.nf, sp = G.srcPort, out = { lam: G.lam, ports: [], Pin: new Float64Array(nf), R: new Float64Array(nf), ok: sp >= 0, exact: !!ref };
    if (!out.ok) return out;
    const own = this.incoming(), inc = ref ? ref.incoming() : null, Min = new Float64Array(nf);
    for (let f = 0; f < nf; f++) {
      if (inc) { out.Pin[f] = inc.P[f]; Min[f] = inc.Pm[f]; out.R[f] = 1 - own.P[f] / inc.P[f]; }
      else { out.Pin[f] = own.P[f] + own.back[f]; Min[f] = own.Pm[f]; out.R[f] = own.back[f] / own.Pm[f]; }
    }
    G.ports.forEach((o, pi) => {
      const r = { name: o.name, T: new Float64Array(nf), Tmode: new Float64Array(nf), TmodeP: new Float64Array(nf), isSource: pi === sp };
      for (let f = 0; f < nf; f++) {
        r.T[f] = o.dir * this.flux(pi, f) / out.Pin[f];
        const a = this.amps(pi, f), xr = o.dir > 0 ? a.pr : a.mr, xi = o.dir > 0 ? a.pi : a.mi;
        r.Tmode[f] = 0.5 * (xr * xr + xi * xi) * a.N / Min[f];
        r.TmodeP[f] = 0.5 * (xr * xr + xi * xi) * a.N / out.Pin[f];
      }
      out.ports.push(r);
    });
    return out;
  }
}

export function energy3D(G, hz) { let s = 0; for (let p = 0; p < hz.length; p++) s += hz[p] * hz[p]; return s; }
export { C_UM_FS };
