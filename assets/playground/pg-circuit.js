// Photonics Playground: circuits. Components described by their S-matrices (compact models, or a device measured in the
// FDTD tab), wired into a netlist and solved at each wavelength: with S the block-diagonal matrix of every component
// and C the wiring (C[p][q] = 1 when port p is joined to port q), the waves leaving the ports obey b = S (C b + e) for an
// excitation e at a pin, so (I - S C) b = S e. Unjoined ports absorb. Time goes as exp(+iωt), so a guide of length L
// passes exp(-i β L).

// ---------------------------------------------------------------- complex helpers: [re, im]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cexp = (amp, ph) => [amp * Math.cos(ph), amp * Math.sin(ph)];

// ---------------------------------------------------------------- active sections
// [Δn_eff, loss in dB/cm] at a drive: a heater's phase is π P/Pπ whatever its length; tables are linear between points
const interp = (d, y, v) => { const n = d.length; if (v <= d[0]) return y[0]; if (v >= d[n - 1]) return y[n - 1]; let k = 1; while (d[k] < v) k++; return y[k - 1] + (y[k] - y[k - 1]) * (v - d[k - 1]) / (d[k] - d[k - 1]); };
export function actIndex(D, drive, L) {
  if (D.kind === 'heater') return [D.lam0 * Math.max(0, drive) / (2 * L * D.Ppi), D.loss0 || 0];   // a heater only heats
  return [interp(D.d, D.dn, drive), interp(D.d, D.loss, drive)];
}
function actT(D, drive, L, lam) {
  const [dn, db] = actIndex(D, drive, L), n = D.neff + (D.neff - D.ng) * (lam - D.lam0) / D.lam0 + dn;
  return cexp(Math.pow(10, -db * L * 1e-4 / 20), -2 * Math.PI * n * L / lam);
}
// the parts the Active devices tab makes with its default settings (pg-active.js, 1550 nm), so that the presets and
// the part list work before that tab is opened
const RIB = 'SOI rib: 220 nm, 90 nm slab', VS = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4];
export const DEFAULT_ACT = {
  heater: { kind: 'heater', unit: 'mW', name: 'heater, TiN 1.7 µm above', lam0: 1.55, neff: 2.567337, ng: 3.88383, Ppi: 25.50, loss0: 2, dmax: 56, bw: 2.0e-5, src: RIB },
  pn: { kind: 'pn', unit: 'V', name: 'PN lateral, 5e17 / 5e17', lam0: 1.55, neff: 2.56663, ng: 3.88383, d: VS, src: RIB, dmax: 4, bw: 30,
    dn: [0, 1.82317e-5, 3.44984e-5, 4.93549e-5, 6.31977e-5, 7.63466e-5, 8.9059e-5, 1.01525e-4, 1.13852e-4, 1.26035e-4, 1.37947e-4, 1.49366e-4, 1.60066e-4, 1.69925e-4, 1.78962e-4, 1.87301e-4, 1.95096e-4],
    loss: [13.276, 12.932, 12.624, 12.343, 12.081, 11.831, 11.588, 11.349, 11.113, 10.880, 10.653, 10.439, 10.240, 10.059, 9.893, 9.740, 9.596] },
  pnL: { kind: 'pn', unit: 'V', name: 'PN L-shaped, 1e18 / 1e18', lam0: 1.55, neff: 2.56627, ng: 3.88383, d: VS, src: RIB, dmax: 4, bw: 30,
    dn: [0, 3.07438e-5, 5.73905e-5, 8.10552e-5, 1.02444e-4, 1.22028e-4, 1.40136e-4, 1.57003e-4, 1.72805e-4, 1.87677e-4, 2.01724e-4, 2.15035e-4, 2.27682e-4, 2.39728e-4, 2.51227e-4, 2.62218e-4, 2.72729e-4],
    loss: [27.721, 27.077, 26.518, 26.021, 25.571, 25.158, 24.776, 24.421, 24.087, 23.773, 23.476, 23.194, 22.926, 22.670, 22.424, 22.189, 21.963] },
  heaterStrip: { kind: 'heater', unit: 'mW', name: 'heater, TiN 1.7 µm above', lam0: 1.55, neff: 2.44516, ng: 4.1808, Ppi: 19.72, loss0: 2, dmax: 44, bw: 2.1e-5, src: 'SOI strip: 220 nm' },
  eo: { kind: 'eo', unit: 'V', name: 'Pockels, 5 µm gap', lam0: 1.55, neff: 1.892046, ng: 2.29073, d: [-20, 20], dn: [-3.16062e-4, 3.16062e-4], loss: [0.3, 0.3], dmin: -20, dmax: 20, bw: 100,
    src: 'Thin-film LiNbO₃ rib, x-cut: 600 nm film, 300 nm slab' }
};

// ---------------------------------------------------------------- lasers
// The gain medium of Chapter 24 (Worked Example 24.1, figsrc/ch2x_lasers.py): InGaAsP quantum wells, Γ = 0.06,
// modal gain Γ g0 ln(N/Ntr) shaped by a parabola 70 nm wide either side of its peak (the Vernier demo's window),
// recombination A N + B N² + C N³; lengths in µm, the rest in cm and s as in the book.
export const GAIN_MEDIUM = { name: 'InGaAsP quantum wells (Chapter 24)', lam0: 1.55, neff: 3.2, ng: 3.6, Gam: 0.06, w: 2, d: 0.05, eta: 0.8, ai: 15, g0: 1500, Ntr: 2e18,
  eps: 2e-17, beta: 1e-4, A: 1e8, B: 1e-10, C: 3e-29, lamp: 1.55, half: 0.07, aH: 3 };
const gainShape = (D, lam) => Math.max(0, 1 - ((lam - D.lamp) / D.half) ** 2);
export function modalGain(D, N, lam) { return D.Gam * D.g0 * Math.log(Math.max(N, 1) / D.Ntr) * gainShape(D, lam); }   // cm⁻¹
// a uniform Bragg grating (coupled modes, Coldren): field coupling κ, detuning δ = β − π/Λ, γ² = κ² − δ²
function bragg(lam, p) {
  const n = p.neff + (p.neff - p.ng) * (lam - p.lamB) / p.lamB, beta = 2 * Math.PI * n / lam * 1e4, bB = 2 * Math.PI * p.neff / p.lamB * 1e4;   // 1/cm
  const d = beta - bB, k = p.kappa, L = p.L * 1e-4, g2 = k * k - d * d;
  // sinh, cosh of γL for real or imaginary γ, as complex numbers
  let sh, ch, gm;
  if (g2 >= 0) { const g = Math.sqrt(g2); gm = [g, 0]; sh = [Math.sinh(g * L), 0]; ch = [Math.cosh(g * L), 0]; }
  else { const g = Math.sqrt(-g2); gm = [0, g]; sh = [0, Math.sin(g * L)]; ch = [Math.cos(g * L), 0]; }
  const den = [gm[0] * ch[0] - gm[1] * ch[1] - d * sh[1], gm[0] * ch[1] + gm[1] * ch[0] + d * sh[0]];   // γ cosh + iδ sinh
  const dv = (a, b) => { const m = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; };
  const r = dv([k * sh[1], -k * sh[0]], den);   // −iκ sinh / den
  const ph = -bB * L, t = cmul(dv(gm, den), [Math.cos(ph), Math.sin(ph)]);
  const a = Math.pow(10, -(p.loss || 0) * p.L * 1e-4 / 20);
  // the far side's reflection from losslessness: r' = −r* t / t*
  const tc = [t[0], -t[1]], rr = cmul([-r[0], r[1]], dv(t, tc));
  return [[a * r[0], a * r[1]], [a * t[0], a * t[1]], [a * t[0], a * t[1]], [a * rr[0], a * rr[1]]];
}

// ---------------------------------------------------------------- the components
// ports: name and place on the symbol (x, y in units of the symbol, 0..w, 0..h); S(lam, p) returns the matrix as a
// flat array of [re, im] pairs, row = output port, column = input port
export const TYPES = {
  wg: { name: 'waveguide', w: 70, h: 18, ports: [['a', 0, 9], ['b', 70, 9]],
    params: { L: [100, 'length (µm)'], neff: [2.4458, 'n_eff at λ0'], ng: [4.184, 'n_g'], loss: [2, 'loss (dB/cm)'], lam0: [1.55, 'λ0 (µm)'] },
    S: (lam, p) => { const n = p.neff + (p.neff - p.ng) * (lam - p.lam0) / p.lam0, t = cexp(Math.pow(10, -p.loss * p.L * 1e-4 / 20), -2 * Math.PI * n * p.L / lam); return [[0, 0], t, t, [0, 0]]; } },
  dc: { name: 'directional coupler', w: 74, h: 44, ports: [['in1', 0, 8], ['in2', 0, 36], ['out1', 74, 8], ['out2', 74, 36]],
    params: { k2: [0.5, 'power coupled across at λ0'], slope: [0, 'change of it per nm'], loss: [0, 'excess loss (dB)'], lam0: [1.55, 'λ0 (µm)'] },
    // out1 = t in1 - iκ in2, out2 = -iκ in1 + t in2 (and the same backwards)
    S: (lam, p) => {
      const k2 = Math.min(1, Math.max(0, p.k2 + p.slope * (lam - p.lam0) * 1000)), a = Math.pow(10, -p.loss / 20), t = [a * Math.sqrt(1 - k2), 0], k = [0, -a * Math.sqrt(k2)], z = [0, 0];
      return [z, z, t, k, z, z, k, t, t, k, z, z, k, t, z, z];
    } },
  ybr: { name: 'Y-branch', w: 60, h: 44, ports: [['in', 0, 22], ['out1', 60, 8], ['out2', 60, 36]],
    params: { loss: [0.2, 'excess loss (dB)'] },
    // half the power into each arm; light coming back in phase from both arms recombines, the odd part radiates
    S: (lam, p) => { const a = [Math.pow(10, -p.loss / 20) / Math.SQRT2, 0], z = [0, 0]; return [z, a, a, a, z, z, a, z, z]; } },
  ps: { name: 'phase shifter', w: 56, h: 22, ports: [['a', 0, 11], ['b', 56, 11]],
    params: { phase: [0, 'phase (π)'], loss: [0, 'loss (dB)'] },
    S: (lam, p) => { const t = cexp(Math.pow(10, -p.loss / 20), -Math.PI * p.phase); return [[0, 0], t, t, [0, 0]]; } },
  gc: { name: 'grating coupler', w: 46, h: 30, ports: [['fiber', 0, 15], ['wg', 46, 15]],
    params: { lamc: [1.55, 'centre (µm)'], il: [3, 'loss at the centre (dB)'], bw: [35, '1 dB bandwidth (nm)'] },
    S: (lam, p) => { const dl = (lam - p.lamc) * 1000 / (p.bw / 2), db = -p.il - dl * dl, t = [Math.pow(10, db / 20), 0]; return [[0, 0], t, t, [0, 0]]; } },
  term: { name: 'terminator', w: 22, h: 18, ports: [['a', 0, 9]], params: {}, S: () => [[0, 0]] },
  // a waveguide section whose index moves with its drive (a heater's power, a junction's or electrodes' voltage),
  // with the numbers from the Active devices tab: c.data = { kind, unit, lam0, neff, ng, Ppi | d, dn, loss, loss0, bw }
  act: { name: 'active section', w: 76, h: 26, ports: [['a', 0, 13], ['b', 76, 13]],
    params: { L: [300, 'length (µm)'], drive: [0, 'drive'] },
    S: (lam, p, c) => { const t = actT(c.data, p.drive, p.L, lam); return [[0, 0], t, t, [0, 0]]; } },
  // a semiconductor gain section, pumped with a current: in these spectra it is shown at transparency (only its
  // internal loss); the Laser card finds the gain each cavity mode needs (laserAnalysis below)
  gain: { name: 'gain section', w: 80, h: 30, ports: [['a', 0, 15], ['b', 80, 15]],
    params: { L: [400, 'length (µm)'], drive: [50, 'current (mA)'] },
    S: (lam, p, c) => { const D = c.data, n = D.neff + (D.neff - D.ng) * (lam - D.lam0) / D.lam0, t = cexp(Math.exp(-D.ai * p.L * 1e-4 / 2), -2 * Math.PI * n * p.L / lam); return [[0, 0], t, t, [0, 0]]; } },
  // a reflector closing a port (a high-reflection facet, a metal mirror), and a partial mirror between two ports
  // (a cleaved or coated facet: field reflection +√R from the cavity side, −√R from outside)
  mirror: { name: 'mirror', w: 22, h: 30, ports: [['a', 0, 15]], params: { R: [0.9, 'reflectance'] }, S: (lam, p) => [[-Math.sqrt(Math.min(1, Math.max(0, p.R))), 0]] },
  facet: { name: 'facet (partial mirror)', w: 26, h: 30, ports: [['in', 0, 15], ['out', 26, 15]], params: { R: [0.32, 'reflectance'] },
    S: (lam, p) => { const R = Math.min(1, Math.max(0, p.R)), r = Math.sqrt(R), t = Math.sqrt(1 - R); return [[r, 0], [t, 0], [t, 0], [-r, 0]]; } },
  dbr: { name: 'Bragg grating', w: 80, h: 24, ports: [['a', 0, 12], ['b', 80, 12]],
    params: { L: [300, 'length (µm)'], kappa: [50, 'κ (1/cm)'], lamB: [1.55, 'Bragg λ (µm)'], neff: [2.4458, 'n_eff'], ng: [4.184, 'n_g'], loss: [2, 'loss (dB/cm)'] },
    S: (lam, p) => bragg(lam, p) },
  pin: { name: 'pin', w: 18, h: 18, ports: [['p', 9, 9]], params: {}, S: () => [[0, 0]] },
  fdtd: { name: 'FDTD device', w: 80, h: 60, ports: [], params: {},
    // S measured in the FDTD tab, linear in λ between its samples
    S: (lam, p, c) => {
      const D = c.data, nf = D.lam.length, P = D.ports.length; let f = 0;
      while (f < nf - 2 && D.lam[f + 1] < lam) f++;
      const u = Math.min(1, Math.max(0, (lam - D.lam[f]) / (D.lam[f + 1] - D.lam[f] || 1))), out = [];
      for (let q = 0; q < P * P; q++) { const a = 2 * (f * P * P + q), b = 2 * ((f + 1) * P * P + q); out.push([(1 - u) * D.S[a] + u * D.S[b], (1 - u) * D.S[a + 1] + u * D.S[b + 1]]); }
      return out;
    } }
};
export function portsOf(c) {
  if (c.type !== 'fdtd') { const T = TYPES[c.type]; return T.ports.map(([n, x, y]) => ({ name: n, x: c.flip ? T.w - x : x, y })); }
  // an FDTD device: inputs (facing -x) on the left, outputs (+x) on the right, the others top and bottom
  const D = c.data, side = { l: [], r: [], t: [], b: [] };
  D.ports.forEach((p, k) => { const s = p.normal === 'y' ? (p.dir === '+' ? 't' : 'b') : (p.dir === '+' ? 'r' : 'l'); side[s].push(k); });
  const out = [], w = 80, h = Math.max(60, 26 * Math.max(side.l.length, side.r.length) + 10);
  const put = (list, f) => list.forEach((k, i) => { const [x, y] = f((i + 1) / (list.length + 1)); out[k] = { name: D.ports[k].name, x: c.flip ? w - x : x, y }; });
  put(side.l, v => [0, v * h]); put(side.r, v => [w, v * h]); put(side.t, v => [v * w, 0]); put(side.b, v => [v * w, h]);
  return out;
}
export function sizeOf(c) { if (c.type !== 'fdtd') return [TYPES[c.type].w, TYPES[c.type].h]; const n = Math.max(1, ...['l', 'r'].map(s => c.data.ports.filter(p => p.normal !== 'y' && (p.dir === '+') === (s === 'r')).length)); return [80, Math.max(60, 26 * n + 10)]; }
export function paramsOf(c) { const P = {}; Object.entries(TYPES[c.type].params).forEach(([k, [v]]) => { P[k] = c.params && c.params[k] != null ? +c.params[k] : v; }); return P; }

// ---------------------------------------------------------------- solving
// returns { lam, pins: [names], S: Float64Array (nf x npin x npin x 2): wave out of pin m for unit wave into pin k }
export function solve(net, lam0, lam1, nf) {
  const comps = net.comps, idx = new Map(), gp = [];   // global port numbers of the non-pin components
  comps.forEach(c => { if (c.type === 'pin') return; portsOf(c).forEach(p => { idx.set(c.id + '.' + p.name, gp.length); gp.push([c, p.name]); }); });
  const N = gp.length, pins = comps.filter(c => c.type === 'pin'), pinPort = [], wires = [];
  net.wires.forEach(([a, pa, b, pb]) => {
    const ca = comps.find(c => c.id === a), cb = comps.find(c => c.id === b); if (!ca || !cb) return;
    if (ca.type === 'pin' && cb.type !== 'pin') pinPort.push([ca.id, idx.get(b + '.' + pb)]);
    else if (cb.type === 'pin' && ca.type !== 'pin') pinPort.push([cb.id, idx.get(a + '.' + pa)]);
    else if (ca.type !== 'pin') { const p = idx.get(a + '.' + pa), q = idx.get(b + '.' + pb); if (p != null && q != null && p !== q) wires.push([p, q]); }
  });
  const ext = pins.map(pc => { const w = pinPort.find(x => x[0] === pc.id); return w ? w[1] : -1; });
  const np = pins.length, lam = new Float64Array(nf), out = new Float64Array(nf * np * np * 2);
  const partner = new Int32Array(N).fill(-1); wires.forEach(([p, q]) => { partner[p] = q; partner[q] = p; });
  const blocks = []; let off = 0;
  comps.forEach(c => { if (c.type === 'pin') return; const n = portsOf(c).length; blocks.push({ c, off, n, P: paramsOf(c) }); off += n; });
  const A = new Float64Array(2 * N * N), B = new Float64Array(2 * N * np), Sm = new Float64Array(2 * N * N);
  for (let f = 0; f < nf; f++) {
    const l = nf === 1 ? lam0 : lam0 + (lam1 - lam0) * f / (nf - 1); lam[f] = l;
    Sm.fill(0);
    blocks.forEach(bk => { const s = TYPES[bk.c.type].S(l, bk.P, bk.c); for (let r = 0; r < bk.n; r++) for (let q = 0; q < bk.n; q++) { const v = s[r * bk.n + q], o = 2 * ((bk.off + r) * N + bk.off + q); Sm[o] = v[0]; Sm[o + 1] = v[1]; } });
    // A = I - S C: column q of S C is column partner(q)... (S C)[r][q] = S[r][partner[q]]
    for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const o = 2 * (r * N + q), pq = partner[q]; A[o] = (r === q ? 1 : 0) - (pq >= 0 ? Sm[2 * (r * N + pq)] : 0); A[o + 1] = -(pq >= 0 ? Sm[2 * (r * N + pq) + 1] : 0); }
    // right-hand sides: S e_k for each pin k (the wave entering the component port at the pin)
    B.fill(0);
    ext.forEach((p, k) => { if (p < 0) return; for (let r = 0; r < N; r++) { B[2 * (r * np + k)] = Sm[2 * (r * N + p)]; B[2 * (r * np + k) + 1] = Sm[2 * (r * N + p) + 1]; } });
    luSolve(A, B, N, np);
    ext.forEach((pm, m) => { if (pm < 0) return; for (let k = 0; k < np; k++) { const o = 2 * ((f * np + m) * np + k); out[o] = B[2 * (pm * np + k)]; out[o + 1] = B[2 * (pm * np + k) + 1]; } });
  }
  return { lam, pins: pins.map(p => p.name || p.id), S: out, nf, np };
}
// Gaussian elimination with partial pivoting on a complex N x N system with m right-hand sides (in place: B holds X)
function luSolve(A, B, N, m) {
  for (let k = 0; k < N; k++) {
    let piv = k, best = -1;
    for (let r = k; r < N; r++) { const o = 2 * (r * N + k), v = A[o] * A[o] + A[o + 1] * A[o + 1]; if (v > best) { best = v; piv = r; } }
    if (best < 1e-300) continue;
    if (piv !== k) {
      for (let q = 0; q < N; q++) { const a = 2 * (k * N + q), b = 2 * (piv * N + q); [A[a], A[b]] = [A[b], A[a]]; [A[a + 1], A[b + 1]] = [A[b + 1], A[a + 1]]; }
      for (let q = 0; q < m; q++) { const a = 2 * (k * m + q), b = 2 * (piv * m + q); [B[a], B[b]] = [B[b], B[a]]; [B[a + 1], B[b + 1]] = [B[b + 1], B[a + 1]]; }
    }
    const pr = A[2 * (k * N + k)], pi = A[2 * (k * N + k) + 1], pd = pr * pr + pi * pi, ir = pr / pd, ii = -pi / pd;
    for (let r = k + 1; r < N; r++) {
      const o = 2 * (r * N + k), fr = A[o] * ir - A[o + 1] * ii, fi = A[o] * ii + A[o + 1] * ir;
      if (fr === 0 && fi === 0) continue;
      for (let q = k; q < N; q++) { const a = 2 * (r * N + q), b = 2 * (k * N + q); A[a] -= fr * A[b] - fi * A[b + 1]; A[a + 1] -= fr * A[b + 1] + fi * A[b]; }
      for (let q = 0; q < m; q++) { const a = 2 * (r * m + q), b = 2 * (k * m + q); B[a] -= fr * B[b] - fi * B[b + 1]; B[a + 1] -= fr * B[b + 1] + fi * B[b]; }
    }
  }
  for (let k = N - 1; k >= 0; k--) {
    const pr = A[2 * (k * N + k)], pi = A[2 * (k * N + k) + 1], pd = pr * pr + pi * pi;
    for (let q = 0; q < m; q++) {
      let sr = B[2 * (k * m + q)], si = B[2 * (k * m + q) + 1];
      for (let c = k + 1; c < N; c++) { const a = 2 * (k * N + c), b = 2 * (c * m + q); sr -= A[a] * B[b] - A[a + 1] * B[b + 1]; si -= A[a] * B[b + 1] + A[a + 1] * B[b]; }
      B[2 * (k * m + q)] = pd > 1e-300 ? (sr * pr + si * pi) / pd : 0; B[2 * (k * m + q) + 1] = pd > 1e-300 ? (si * pr - sr * pi) / pd : 0;
    }
  }
}

// ---------------------------------------------------------------- time domain
// The circuit driven by a CW laser at one wavelength, with some active sections following a data signal. Waveguides
// and active sections are delay lines (group delay n_g L / c, linearly interpolated between time steps, with their
// exact phase at the laser's wavelength); every other part acts at once, so the instant parts are solved together
// once, as a matrix from the delay lines' outputs and the pins to their own outputs (the same algebra as solve()).
// The slowly varying field is followed step by step; the drive reaches a section's index through a single-pole
// low-pass (its electrical bandwidth), and the light leaving a section sees the drive from when it entered.
const C_UM_PS = 299.792458;   // µm per ps
function prbs(order, nbits) {   // PRBS7 (x^7 + x^6 + 1) or PRBS9 (x^9 + x^5 + 1)
  const [n, tap] = order === 9 ? [9, 5] : [7, 6], out = new Uint8Array(nbits); let s = (1 << n) - 1;
  for (let k = 0; k < nbits; k++) { const b = ((s >> (n - 1)) ^ (s >> (tap - 1))) & 1; s = ((s << 1) | b) & ((1 << n) - 1); out[k] = b; }
  return out;
}
export function simulate(net, cfg) {
  const lam = cfg.lam, comps = net.comps, pam = cfg.format === 'pam4';
  const gp = [], idx = new Map();
  comps.forEach(c => { if (c.type === 'pin') return; portsOf(c).forEach(p => { idx.set(c.id + '.' + p.name, gp.length); gp.push(c); }); });
  const N = gp.length, pins = comps.filter(c => c.type === 'pin'), partner = new Int32Array(N).fill(-1), pinOf = new Int32Array(N).fill(-1);
  net.wires.forEach(([a, pa, b, pb]) => {
    const ca = comps.find(c => c.id === a), cb = comps.find(c => c.id === b); if (!ca || !cb) return;
    if (ca.type === 'pin' && cb.type !== 'pin') { const q = idx.get(b + '.' + pb); if (q != null) pinOf[q] = pins.indexOf(ca); }
    else if (cb.type === 'pin' && ca.type !== 'pin') { const q = idx.get(a + '.' + pa); if (q != null) pinOf[q] = pins.indexOf(cb); }
    else if (ca.type !== 'pin') { const p = idx.get(a + '.' + pa), q = idx.get(b + '.' + pb); if (p != null && q != null && p !== q) { partner[p] = q; partner[q] = p; } }
  });
  const src = pins.findIndex(p => p.name === cfg.from), dst = pins.findIndex(p => p.name === cfg.to);
  if (src < 0 || dst < 0) throw new Error('choose the input and output pins');
  // the parts: delay lines (waveguides, active sections) and instant parts
  const blocks = [], kind = new Int8Array(N), loc = new Int32Array(N); let off = 0, nI = 0, nD = 0;
  comps.forEach(c => {
    if (c.type === 'pin') return;
    const n = portsOf(c).length, P = paramsOf(c), delay = c.type === 'wg' || c.type === 'act';
    const bk = { c, off, n, P, delay };
    if (delay) { bk.ng = c.type === 'act' ? c.data.ng : P.ng; bk.tau = bk.ng * P.L / C_UM_PS; for (let k = 0; k < n; k++) { kind[off + k] = 1; loc[off + k] = nD++; } }
    else { bk.S = TYPES[c.type].S(lam, P, c); for (let k = 0; k < n; k++) { kind[off + k] = 0; loc[off + k] = nI++; } }
    blocks.push(bk); off += n;
  });
  const dly = blocks.filter(b => b.delay), np = pins.length;
  // the symbol clock and the time step: fine enough for the shortest delay line, at least 32 steps a symbol
  const Tsym = 1000 / (cfg.rate * (pam ? 0.5 : 1)), minTau = dly.reduce((m, b) => b.tau > 1e-3 ? Math.min(m, b.tau) : m, Infinity);
  const S = Math.max(32, Math.min(cfg.maxSteps || 512, Math.ceil(1.5 * Tsym / (isFinite(minTau) ? minTau : Tsym)))), dt = Tsym / S;
  // instant parts solved together: b_I = R [b_D; e]
  const Sg = (r, q) => {   // the S entry between two instant global ports (same part), else 0
    const br = blocks.find(b => r >= b.off && r < b.off + b.n); if (!br || br.delay || q < br.off || q >= br.off + br.n) return [0, 0];
    return br.S[(r - br.off) * br.n + (q - br.off)];
  };
  const Iports = [], Dports = []; for (let g = 0; g < N; g++) (kind[g] ? Dports : Iports).push(g);
  const nu = nD + np, R = new Float64Array(2 * nI * nu);
  if (nI) {
    const A = new Float64Array(2 * nI * nI), B = new Float64Array(2 * nI * nu);
    Iports.forEach((r, ri) => {
      Iports.forEach((s, si) => { const q = partner[s], v = q >= 0 && !kind[q] ? Sg(r, q) : [0, 0]; A[2 * (ri * nI + si)] = (ri === si ? 1 : 0) - v[0]; A[2 * (ri * nI + si) + 1] = -v[1]; });
      Iports.forEach(q => {   // the wave into instant port q comes from a delay port or a pin
        const v = Sg(r, q); if (!v[0] && !v[1]) return;
        const h = partner[q], col = h >= 0 && kind[h] ? loc[h] : h < 0 && pinOf[q] >= 0 ? nD + pinOf[q] : -1;
        if (col >= 0) { B[2 * (ri * nu + col)] += v[0]; B[2 * (ri * nu + col) + 1] += v[1]; }
      });
    });
    luSolve(A, B, nI, nu); R.set(B);
  }
  // the drive: symbols, levels 0..1, a single-pole low-pass, then bias ± swing on each modulated part
  const nsym = cfg.pattern ? cfg.pattern.length : cfg.nsym || (pam ? 256 : 254), bits = prbs(cfg.prbs || 7, pam ? 2 * nsym : nsym), lev = new Float64Array(nsym);
  const GRAY = [0, 1, 3, 2];   // 00, 01, 11, 10 → levels 0, 1, 2, 3
  for (let m = 0; m < nsym; m++) lev[m] = cfg.pattern ? cfg.pattern[m] : pam ? GRAY.indexOf(2 * bits[2 * m] + bits[2 * m + 1]) / 3 : bits[m];
  const maxTau = dly.reduce((m, b) => m + b.tau, 0), warm = Math.ceil((4 * maxTau + 150) / Tsym) + 8, total = (warm + nsym) * S;
  const vv = new Float32Array(total), a = 1 - Math.exp(-2 * Math.PI * (cfg.bw || 1e9) * 1e-3 * dt); let vf = lev[(nsym - warm % nsym) % nsym] - 0.5;
  for (let n = 0; n < total; n++) { const m = Math.floor(n / S) - warm, L = lev[((m % nsym) + nsym) % nsym] - 0.5; vf += a * (L - vf); vv[n] = vf; }
  const mods = new Map(); (cfg.mods || []).forEach(md => mods.set(md.id, md.sign));
  // delay lines: per direction a ring buffer of the wave entering, read τ later
  const lines = dly.map(b => {
    const f = Math.max(1, b.tau / dt), m = Math.floor(f), fr = f - m, M = m + 3;
    const st = { b, m, fr, M, inA: [new Float64Array(M), new Float64Array(M)], inB: [new Float64Array(M), new Float64Array(M)], pa: loc[b.off], pb: loc[b.off + 1] };
    st.lag = Math.round(b.tau / dt);
    if (b.c.type === 'act' && mods.has(b.c.id)) { st.sign = mods.get(b.c.id); st.bias = b.P.drive; st.swing = cfg.swing * (cfg.split ? 0.5 : 1); }
    else st.T = b.c.type === 'act' ? actT(b.c.data, b.P.drive, b.P.L, lam) : actFree(b.P, lam);
    return st;
  });
  const bD = new Float64Array(2 * nD), u = new Float64Array(2 * nu), bI = new Float64Array(2 * nI), P = new Float32Array(nsym * S);
  const rec0 = warm * S, inc = (g, out) => {   // the wave arriving at port g: from its partner, a pin, or nothing
    const h = partner[g];
    if (h >= 0) { const k = loc[h]; if (kind[h]) { out[0] = bD[2 * k]; out[1] = bD[2 * k + 1]; } else { out[0] = bI[2 * k]; out[1] = bI[2 * k + 1]; } return; }
    if (pinOf[g] === src) { out[0] = 1; out[1] = 0; return; }
    out[0] = 0; out[1] = 0;
  };
  const tmp = [0, 0];
  for (let n = 0; n < total; n++) {
    // 1. the delay lines' outputs now
    lines.forEach(st => {
      let T = st.T;
      if (!T) { const d = st.bias + st.sign * st.swing * vv[Math.max(0, n - st.lag)]; T = actT(st.b.c.data, d, st.b.P.L, lam); }
      const i0 = ((n - st.m) % st.M + st.M) % st.M, i1 = ((n - st.m - 1) % st.M + st.M) % st.M, w0 = 1 - st.fr, w1 = st.fr;
      const ar = w0 * st.inA[0][i0] + w1 * st.inA[0][i1], ai = w0 * st.inA[1][i0] + w1 * st.inA[1][i1];   // a → b
      const br = w0 * st.inB[0][i0] + w1 * st.inB[0][i1], bi = w0 * st.inB[1][i0] + w1 * st.inB[1][i1];   // b → a
      bD[2 * st.pb] = T[0] * ar - T[1] * ai; bD[2 * st.pb + 1] = T[0] * ai + T[1] * ar;
      bD[2 * st.pa] = T[0] * br - T[1] * bi; bD[2 * st.pa + 1] = T[0] * bi + T[1] * br;
    });
    // 2. the instant parts
    if (nI) {
      u.set(bD); u.fill(0, 2 * nD); u[2 * (nD + src)] = 1;
      for (let r = 0; r < nI; r++) { let sr = 0, si = 0; const ro = 2 * r * nu; for (let q = 0; q < nu; q++) { const xr = u[2 * q], xi = u[2 * q + 1]; if (!xr && !xi) continue; const mr = R[ro + 2 * q], mi = R[ro + 2 * q + 1]; sr += mr * xr - mi * xi; si += mr * xi + mi * xr; } bI[2 * r] = sr; bI[2 * r + 1] = si; }
    }
    // 3. what enters the delay lines now
    lines.forEach(st => { const k = n % st.M, b = st.b; inc(b.off, tmp); st.inA[0][k] = tmp[0]; st.inA[1][k] = tmp[1]; inc(b.off + 1, tmp); st.inB[0][k] = tmp[0]; st.inB[1][k] = tmp[1]; });
    // 4. the output pin
    if (n >= rec0) { let g = -1; for (let q = 0; q < N; q++) if (pinOf[q] === dst) { g = q; break; } let pr = 0, pi = 0; if (g >= 0) { const k = loc[g]; if (kind[g]) { pr = bD[2 * k]; pi = bD[2 * k + 1]; } else { pr = bI[2 * k]; pi = bI[2 * k + 1]; } } P[n - rec0] = pr * pr + pi * pi; }
  }
  return Object.assign({ P, lev, S, dt, Tsym, nsym, warm, pam, steps: total, drive: vv.subarray(rec0) }, eyeStats(P, lev, S, pam, Math.ceil((maxTau + 2 * Tsym) / Tsym) + 2));
}
function actFree(P, lam) { const n = P.neff + (P.neff - P.ng) * (lam - P.lam0) / P.lam0; return cexp(Math.pow(10, -P.loss * P.L * 1e-4 / 20), -2 * Math.PI * n * P.L / lam); }
// levels, extinction and eye openings: the symbol delay and sampling phase that best match the output to the data,
// then, at that delay, the phase with the widest inner eye
function eyeStats(P, lev, S, pam, K) {
  const ns = lev.length, nl = pam ? 4 : 2, li = lev.map(v => Math.round(v * (nl - 1)));
  let best = { c: -2, k: 0, s: 0 };
  const mean = lev.reduce((a, b) => a + b, 0) / ns;
  for (let k = 0; k <= Math.min(K, ns - 8); k++) for (let s = 0; s < S; s += Math.max(1, S >> 5)) {
    let sxy = 0, sxx = 0, syy = 0, my = 0, c = 0;
    for (let m = 0; m + k < ns; m++) { my += P[(m + k) * S + s]; c++; } my /= c;
    for (let m = 0; m + k < ns; m++) { const x = lev[m] - mean, y = P[(m + k) * S + s] - my; sxy += x * y; sxx += x * x; syy += y * y; }
    const cc = Math.abs(sxy) / Math.sqrt(sxx * syy || 1); if (cc > best.c) best = { c: cc, k, s, sgn: Math.sign(sxy) };
  }
  const at = s => { const g = Array.from({ length: nl }, () => []); for (let m = 0; m + best.k < ns; m++) { const n = (m + best.k) * S + s; if (n < P.length) g[li[m]].push(P[n]); } return g; };
  const open = g => { const ord = g.map((v, i) => ({ i, mu: v.reduce((a, b) => a + b, 0) / Math.max(1, v.length) })).sort((a, b) => a.mu - b.mu); let o = Infinity; for (let q = 0; q + 1 < nl; q++) o = Math.min(o, Math.min(...g[ord[q + 1].i]) - Math.max(...g[ord[q].i])); return o; };
  let bs = best.s, bo = -Infinity;
  for (let s = 0; s < S; s++) { const o = open(at(s)); if (o > bo) { bo = o; bs = s; } }
  const g = at(bs), st = g.map(v => { const mu = v.reduce((a, b) => a + b, 0) / v.length; return { mu, sd: Math.sqrt(v.reduce((a, b) => a + (b - mu) * (b - mu), 0) / v.length), lo: Math.min(...v), hi: Math.max(...v) }; }).sort((a, b) => a.mu - b.mu);
  const eyes = []; for (let q = 0; q + 1 < nl; q++) eyes.push(st[q + 1].lo - st[q].hi);
  const top = st[nl - 1].mu, bot = st[0].mu, avg = P.reduce((a, b) => a + b, 0) / P.length;
  return { levels: st, eyes, ER: 10 * Math.log10(top / Math.max(bot, 1e-12)), OMA: top - bot, IL: -10 * Math.log10(avg), phase: bs, delaySym: best.k, corr: best.c,
    RLM: pam ? 3 * Math.min(st[1].mu - st[0].mu, st[2].mu - st[1].mu, st[3].mu - st[2].mu) / (top - bot) : null };
}

// ---------------------------------------------------------------- lasers: which cavity mode lases, and how much comes out
// The rest of the circuit, seen from the gain section's two ports, is a 2 × 2 matrix E(λ): waves leaving the
// section's ports a, b come back into them as E b. The section passes a wave from one port to the other with the
// single-pass amplitude t = √G e^{−iφ}, so the field repeats itself when (J E) b = b / t (J swaps the ports): with μ an
// eigenvalue of J E, a mode sits where μ e^{−iφ} is real and positive, and needs the single-pass gain G = 1/|μ|². Each
// mode's threshold modal gain is then α_i + ln(G)/L, and the one needing the fewest carriers (the gain spectrum is
// curved) lases. Above threshold the rate equations of Chapter 24 give the photon density, and the mode's own field
// (the eigenvector) says what share of the light it loses leaves through each pin.
const Q_E = 1.602176634e-19, C_CM = 2.99792458e10;
function eig2(M) {   // eigenvalues and eigenvectors of a complex 2 × 2 [[a, b], [c, d]]
  const [a, b, c, d] = M, tr = [a[0] + d[0], a[1] + d[1]], ad = cmul(a, d), bc = cmul(b, c), det = [ad[0] - bc[0], ad[1] - bc[1]];
  const q = [tr[0] * tr[0] - tr[1] * tr[1] - 4 * det[0], 2 * tr[0] * tr[1] - 4 * det[1]], m = Math.hypot(q[0], q[1]);
  const sq = [Math.sqrt((m + q[0]) / 2), Math.sign(q[1] || 1) * Math.sqrt(Math.max(0, (m - q[0]) / 2))];
  return [[(tr[0] + sq[0]) / 2, (tr[1] + sq[1]) / 2], [(tr[0] - sq[0]) / 2, (tr[1] - sq[1]) / 2]];
}
function eigvec(M, mu) {
  const [a, b, c, d] = M, v1 = [b, [mu[0] - a[0], mu[1] - a[1]]], v2 = [[mu[0] - d[0], mu[1] - d[1]], c];
  const n1 = Math.hypot(...v1[0], ...v1[1]), n2 = Math.hypot(...v2[0], ...v2[1]);
  return n1 >= n2 ? v1 : v2;
}
export function laserAnalysis(net, cfg) {
  const t0 = Date.now(), g = net.comps.find(c => c.type === 'gain'); if (!g) return null;
  const D = g.data, P = paramsOf(g), Lcm = P.L * 1e-4, V = Lcm * D.w * 1e-4 * D.d * 1e-4, vg = C_CM / D.ng;
  // the rest of the circuit, with the gain section's ports made into pins
  const pa = '\u0001a', pb = '\u0001b', pin = n => ({ id: n, type: 'pin', name: n, x: 0, y: 0, params: {} });
  const ext = { comps: net.comps.filter(c => c !== g).concat([pin(pa), pin(pb)]),
    wires: net.wires.map(w => { const x = w.slice(0, 4); if (x[0] === g.id) { x[0] = x[1] === 'a' ? pa : pb; x[1] = 'p'; } if (x[2] === g.id) { x[2] = x[3] === 'a' ? pa : pb; x[3] = 'p'; } return x; }) };
  if (!net.wires.some(w => w[0] === g.id || w[2] === g.id)) return { error: 'Join the gain section into the circuit.' };
  const lo = Math.max(cfg.lam0, D.lamp - D.half), hi = Math.min(cfg.lam1, D.lamp + D.half);
  if (!(hi > lo)) return { error: 'The gain window (' + (1000 * (D.lamp - D.half)).toFixed(0) + '–' + (1000 * (D.lamp + D.half)).toFixed(0) + ' nm) is outside the wavelength range.' };
  // sample finely enough to follow the round-trip phase: a quarter of the mode spacing of the longest path, at most 20 pm
  let opt = D.ng * P.L; net.comps.forEach(c => { if (c.type === 'wg' || c.type === 'act') { const q = paramsOf(c); opt += (c.type === 'act' ? c.data.ng : q.ng) * q.L; } });
  const step = Math.min(2e-5, D.lamp * D.lamp / (2 * opt) / 6), nf = Math.min(40001, Math.ceil((hi - lo) / step) + 1);
  const r = solve(ext, lo, hi, nf), np = r.np, ia = r.pins.indexOf(pa), ib = r.pins.indexOf(pb), outs = r.pins.filter(p => p !== pa && p !== pb);
  const phiG = lam => 2 * Math.PI * (D.neff + (D.neff - D.ng) * (lam - D.lam0) / D.lam0) * P.L / lam;
  const Mof = (R, f) => { const S = (m, k) => { const o = 2 * ((f * R.np + m) * R.np + k); return [R.S[o], R.S[o + 1]]; }, Ia = R.pins.indexOf(pa), Ib = R.pins.indexOf(pb); return { M: [S(Ib, Ia), S(Ib, Ib), S(Ia, Ia), S(Ia, Ib)], S, Ia, Ib }; };
  // the two branches of μ e^{−iφ}, followed continuously; modes where the phase passes through zero
  const modes = []; let prev = null, za = null;
  for (let f = 0; f < nf; f++) {
    const lam = r.lam[f], { M } = Mof(r, f); let mu = eig2(M);
    if (prev && Math.hypot(mu[0][0] - prev[0][0], mu[0][1] - prev[0][1]) + Math.hypot(mu[1][0] - prev[1][0], mu[1][1] - prev[1][1]) > Math.hypot(mu[1][0] - prev[0][0], mu[1][1] - prev[0][1]) + Math.hypot(mu[0][0] - prev[1][0], mu[0][1] - prev[1][1])) mu = [mu[1], mu[0]];
    const ph = -phiG(lam), z = mu.map(m => cmul(m, [Math.cos(ph), Math.sin(ph)])).map(v => [Math.atan2(v[1], v[0]), Math.hypot(v[0], v[1])]);
    if (za) for (let k = 0; k < 2; k++) {
      const [a0, m0] = za[k], [a1, m1] = z[k];
      if (((a0 <= 0 && a1 > 0) || (a0 >= 0 && a1 < 0)) && Math.abs(a1 - a0) < Math.PI) {
        const t = -a0 / (a1 - a0), m = m0 + t * (m1 - m0), l = r.lam[f - 1] + t * (lam - r.lam[f - 1]);
        if (m > 1e-6) { const G = 1 / (m * m), gth = D.ai + Math.log(G) / Lcm, s = gainShape(D, l); if (s > 0.02) modes.push({ lam: l, G, gth, s, k, Nth: D.Ntr * Math.exp(gth / (D.Gam * D.g0 * s)) }); }
      }
    }
    za = z; prev = mu;
  }
  if (!modes.length) return { error: 'No cavity closes on itself through the gain section: the light it emits does not come back.' };
  const order = modes.map((m, i) => i).sort((a, b) => modes[a].Nth - modes[b].Nth), main = modes[order[0]];
  // a mode's field: the eigenvector at its wavelength gives the waves leaving the gain section, hence every pin's share
  const fieldOf = md => {
    const R = solve(ext, md.lam, md.lam, 1), { M, S, Ia, Ib } = Mof(R, 0), ph = -phiG(md.lam), mus = eig2(M);
    const zz = mus.map(m => cmul(m, [Math.cos(ph), Math.sin(ph)])), k = Math.abs(Math.atan2(zz[0][1], zz[0][0])) <= Math.abs(Math.atan2(zz[1][1], zz[1][0])) ? 0 : 1;
    const v = eigvec(M, mus[k]), b = { a: v[0], b: v[1] };
    const inA = [S(Ia, Ia)[0] * b.a[0] - S(Ia, Ia)[1] * b.a[1] + S(Ia, Ib)[0] * b.b[0] - S(Ia, Ib)[1] * b.b[1], S(Ia, Ia)[0] * b.a[1] + S(Ia, Ia)[1] * b.a[0] + S(Ia, Ib)[0] * b.b[1] + S(Ia, Ib)[1] * b.b[0]];
    const inB = [S(Ib, Ia)[0] * b.a[0] - S(Ib, Ia)[1] * b.a[1] + S(Ib, Ib)[0] * b.b[0] - S(Ib, Ib)[1] * b.b[1], S(Ib, Ia)[0] * b.a[1] + S(Ib, Ia)[1] * b.a[0] + S(Ib, Ib)[0] * b.b[1] + S(Ib, Ib)[1] * b.b[0]];
    const dP = b.a[0] ** 2 + b.a[1] ** 2 + b.b[0] ** 2 + b.b[1] ** 2 - inA[0] ** 2 - inA[1] ** 2 - inB[0] ** 2 - inB[1] ** 2;
    const gnet = Math.log(md.G) / Lcm, Pst = gnet > 1e-9 ? md.gth / gnet * dP : dP, f = {};
    outs.forEach(p => { const ip = R.pins.indexOf(p), s1 = S(ip, Ia), s2 = S(ip, Ib), o = [s1[0] * b.a[0] - s1[1] * b.a[1] + s2[0] * b.b[0] - s2[1] * b.b[1], s1[0] * b.a[1] + s1[1] * b.a[0] + s2[0] * b.b[1] + s2[1] * b.b[0]]; f[p] = Pst > 0 ? (o[0] ** 2 + o[1] ** 2) / Pst : 0; });
    return f;
  };
  // the single-mode rate equations in steady state at a current (A): carrier density N, photon density S (cm⁻³)
  const rec = N => D.A * N + D.B * N * N + D.C * N * N * N;
  const steady = (I, md) => {
    const gam = vg * md.gth, s = md.s;
    const SofN = N => { const Gp = D.Gam * vg * D.g0 * Math.log(N / D.Ntr) * s, SP = D.Gam * D.beta * D.B * N * N, b = gam - Gp - SP * D.eps, a = gam * D.eps; return (-b + Math.sqrt(b * b + 4 * a * SP)) / (2 * a); };
    let l0 = Math.log(1e15), l1 = Math.log(2e20);
    for (let it = 0; it < 80; it++) { const lm = (l0 + l1) / 2, N = Math.exp(lm), S = SofN(N), f = D.eta * I / (Q_E * V) - rec(N) - vg * D.g0 * Math.log(N / D.Ntr) * s * S / (1 + D.eps * S); if (f > 0) l0 = lm; else l1 = lm; }
    const N = Math.exp((l0 + l1) / 2); return { N, S: SofN(N) };
  };
  const hv = md => 1.23984 / md.lam * Q_E;   // J
  const fMain = fieldOf(main), Ith = Q_E * V * rec(main.Nth) / D.eta;
  const power = (md, S, f) => { const o = {}; outs.forEach(p => { o[p] = hv(md) * S * V / D.Gam * vg * md.gth * (f[p] || 0); }); return o; };
  // the L–I curve
  const Imax = Math.max(cfg.Imax || 0, 2.5 * Ith * 1e3, 1.2 * P.drive), LI = { I: [], P: {} }; outs.forEach(p => { LI.P[p] = []; });
  for (let k = 0; k <= 120; k++) { const I = Imax * k / 120, st = steady(I * 1e-3, main), pw = power(main, st.S, fMain); LI.I.push(+I.toFixed(4)); outs.forEach(p => LI.P[p].push(pw[p] * 1e3)); }
  // at the drive: the main mode and the side modes it leaves room for
  const now = steady(P.drive * 1e-3, main), Pnow = power(main, now.S, fMain), side = [];
  let multimode = false;
  order.slice(1, 41).forEach(i => {
    const md = modes[i], gam = vg * md.gth, den = gam - D.Gam * vg * D.g0 * Math.log(now.N / D.Ntr) * md.s / (1 + D.eps * now.S);
    const Sk = den > 0 ? D.Gam * D.beta * D.B * now.N * now.N / den : Infinity; if (!isFinite(Sk)) multimode = true;
    side.push({ lam: md.lam, gth: md.gth, P: isFinite(Sk) ? power(md, Sk, fieldOf(md)) : null });
  });
  const smsr = {}, rival = {};
  outs.forEach(p => { let best = 0, bl = NaN; side.forEach(sd => { if (sd.P && sd.P[p] > best) { best = sd.P[p]; bl = sd.lam; } }); smsr[p] = best > 0 ? 10 * Math.log10(Pnow[p] / best) : Infinity; rival[p] = bl; });
  const sorted = modes.map(m => m.lam).sort((a, b) => a - b), mi = sorted.indexOf(main.lam), spacing = Math.min(mi > 0 ? main.lam - sorted[mi - 1] : Infinity, mi + 1 < sorted.length ? sorted[mi + 1] - main.lam : Infinity);
  const gNow = lam => D.Gam * D.g0 * Math.log(main.Nth / D.Ntr) * gainShape(D, lam);
  let margin = Infinity; order.slice(1).forEach(i => { margin = Math.min(margin, modes[i].gth - gNow(modes[i].lam)); });
  const slope = {}; outs.forEach(p => { slope[p] = fMain[p] * D.eta * 1.23984 / main.lam; });   // W/A, above threshold without gain compression
  return { lam: main.lam, gth: main.gth, G: main.G, Nth: main.Nth, Ith: Ith * 1e3, slope, frac: fMain, Pnow, Nnow: now.N, smsr, rival, multimode, spacing, margin,
    modes: modes.map(m => ({ lam: m.lam, gth: m.gth, s: m.s })), gainAt: modes.map(m => gNow(m.lam)), side, LI, outs, nf, step, ms: Date.now() - t0, drive: P.drive, L: P.L };
}

// ---------------------------------------------------------------- presets
const C = (id, type, x, y, params, extra) => Object.assign({ id, type, x, y, params: params || {} }, extra || {});
const A = (id, x, y, data, params, extra) => C(id, 'act', x, y, params, Object.assign({ data: JSON.parse(JSON.stringify(data)) }, extra || {}));
const RIBWG = { neff: 2.567337, ng: 3.88383 };
const STRIPWG = { neff: 2.44516, ng: 4.1808 }, GM = () => JSON.parse(JSON.stringify(GAIN_MEDIUM));
const GAIN = (id, x, y, L, I) => C(id, 'gain', x, y, { L, drive: I }, { data: GM() });
export const PRESETS = [
  { id: 'blank', name: 'Empty: two pins', build: () => ({ comps: [C('in', 'pin', 40, 120, {}, { name: 'in' }), C('out', 'pin', 400, 120, {}, { name: 'out' })], wires: [] }),
    about: 'Two pins and nothing between: add parts (or the FDTD tab’s device) and join them.' },
  { id: 'mzi', name: 'Mach–Zehnder, arms 50 µm apart in length', build: () => ({
    comps: [C('in', 'pin', 30, 150, {}, { name: 'in' }), C('y1', 'ybr', 80, 128), C('top', 'wg', 200, 60, { L: 150 }), C('bot', 'wg', 200, 230, { L: 100 }), C('y2', 'ybr', 340, 128, {}, { flip: true }), C('out', 'pin', 440, 150, {}, { name: 'out' })],
    wires: [['in', 'p', 'y1', 'in'], ['y1', 'out1', 'top', 'a'], ['y1', 'out2', 'bot', 'a'], ['top', 'b', 'y2', 'out1'], ['bot', 'b', 'y2', 'out2'], ['y2', 'in', 'out', 'p']] }),
    about: 'Two arms that differ by 50 µm: the outputs swing with a free spectral range of λ²/(n_g ΔL) = 11.5 nm.' },
  { id: 'ring', name: 'Ring resonator, all-pass (R = 10 µm)', build: () => ({
    comps: [C('in', 'pin', 40, 230, {}, { name: 'in' }), C('dc', 'dc', 180, 208, { k2: 0.05 }), C('ring', 'wg', 182, 90, { L: +(2 * Math.PI * 10).toFixed(4) }), C('thru', 'pin', 360, 230, {}, { name: 'through' })],
    wires: [['in', 'p', 'dc', 'in1'], ['dc', 'out1', 'thru', 'p'], ['dc', 'out2', 'ring', 'b'], ['ring', 'a', 'dc', 'in2']] }),
    about: 'A 10 µm ring beside a bus, 5 % of the power coupled across: dips every λ²/(n_g 2πR) = 9.1 nm.' },
  { id: 'adddrop', name: 'Ring resonator, add-drop', build: () => ({
    comps: [C('in', 'pin', 40, 290, {}, { name: 'in' }), C('dc1', 'dc', 180, 268, { k2: 0.1 }), C('thru', 'pin', 360, 290, {}, { name: 'through' }),
      C('r1', 'wg', 330, 175, { L: +(Math.PI * 10).toFixed(4) }), C('r2', 'wg', 40, 175, { L: +(Math.PI * 10).toFixed(4) }, { flip: true }),
      C('dc2', 'dc', 180, 80, { k2: 0.1 }, { flip: true }), C('drop', 'pin', 40, 60, {}, { name: 'drop' }), C('add', 'pin', 360, 60, {}, { name: 'add' })],
    wires: [['in', 'p', 'dc1', 'in1'], ['dc1', 'out1', 'thru', 'p'], ['dc1', 'out2', 'r1', 'a'], ['r1', 'b', 'dc2', 'in2'], ['dc2', 'out2', 'r2', 'b'], ['r2', 'a', 'dc1', 'in2'], ['dc2', 'in1', 'add', 'p'], ['dc2', 'out1', 'drop', 'p']] }),
    about: 'A ring between two buses: at resonance the light leaves through the drop port; 10 % coupling on each side.' },
  { id: 'switch', name: 'Mach–Zehnder switch', build: () => ({
    comps: [C('i1', 'pin', 30, 90, {}, { name: 'in1' }), C('i2', 'pin', 30, 200, {}, { name: 'in2' }), C('c1', 'dc', 90, 123), C('ps', 'ps', 220, 70, { phase: 0.5 }), C('w', 'wg', 213, 210, { L: 0.001, loss: 0 }),
      C('c2', 'dc', 340, 123), C('o1', 'pin', 470, 90, {}, { name: 'out1' }), C('o2', 'pin', 470, 200, {}, { name: 'out2' })],
    wires: [['i1', 'p', 'c1', 'in1'], ['i2', 'p', 'c1', 'in2'], ['c1', 'out1', 'ps', 'a'], ['ps', 'b', 'c2', 'in1'], ['c1', 'out2', 'w', 'a'], ['w', 'b', 'c2', 'in2'], ['c2', 'out1', 'o1', 'p'], ['c2', 'out2', 'o2', 'p']] }),
    about: 'Two 50 : 50 couplers and a phase shifter: a phase of 0 sends the light across, π straight through, π/2 splits it.' },
  { id: 'lattice', name: 'Two-stage lattice filter', build: () => ({
    comps: [C('i', 'pin', 20, 90, {}, { name: 'in' }), C('c1', 'dc', 60, 123, { k2: 0.5 }), C('a1', 'wg', 170, 70, { L: 120 }), C('b1', 'wg', 170, 200, { L: 100 }),
      C('c2', 'dc', 280, 123, { k2: 0.25 }), C('a2', 'wg', 390, 70, { L: 140 }), C('b2', 'wg', 390, 200, { L: 100 }), C('c3', 'dc', 500, 123, { k2: 0.5 }),
      C('o1', 'pin', 620, 90, {}, { name: 'out1' }), C('o2', 'pin', 620, 200, {}, { name: 'out2' })],
    wires: [['i', 'p', 'c1', 'in1'], ['c1', 'out1', 'a1', 'a'], ['c1', 'out2', 'b1', 'a'], ['a1', 'b', 'c2', 'in1'], ['b1', 'b', 'c2', 'in2'], ['c2', 'out1', 'a2', 'a'], ['c2', 'out2', 'b2', 'a'], ['a2', 'b', 'c3', 'in1'], ['b2', 'b', 'c3', 'in2'], ['c3', 'out1', 'o1', 'p'], ['c3', 'out2', 'o2', 'p']] }),
    about: 'Three couplers and two delays (20 and 40 µm): a filter with flatter passbands than a single Mach–Zehnder.' },
  { id: 'loop', name: 'Grating-coupler loopback', build: () => ({
    comps: [C('i', 'pin', 20, 120, {}, { name: 'fibre in' }), C('g1', 'gc', 70, 105), C('w', 'wg', 170, 111, { L: 500 }), C('g2', 'gc', 290, 105, {}, { flip: true }), C('o', 'pin', 380, 120, {}, { name: 'fibre out' })],
    wires: [['i', 'p', 'g1', 'fiber'], ['g1', 'wg', 'w', 'a'], ['w', 'b', 'g2', 'wg'], ['g2', 'fiber', 'o', 'p']] }),
    about: 'Fibre to chip and back: two grating couplers and 500 µm of guide, the usual first measurement of a chip.' },
  { id: 'tmzi', name: 'Mach–Zehnder tuned by a heater', build: () => ({
    comps: [C('in', 'pin', 30, 150, {}, { name: 'in' }), C('y1', 'ybr', 80, 128), A('h', 190, 58, DEFAULT_ACT.heater, { L: 300, drive: 0 }), C('w', 'wg', 200, 232, Object.assign({ L: 250 }, RIBWG)),
      C('y2', 'ybr', 340, 128, {}, { flip: true }), C('out', 'pin', 440, 150, {}, { name: 'out' })],
    wires: [['in', 'p', 'y1', 'in'], ['y1', 'out1', 'h', 'a'], ['y1', 'out2', 'w', 'a'], ['h', 'b', 'y2', 'out1'], ['w', 'b', 'y2', 'out2'], ['y2', 'in', 'out', 'p']] }),
    about: 'Arms 50 µm apart in length on the SOI rib, one under a TiN heater (P_π = 25.5 mW, from the Active devices tab). Choose the heater and slide its power: the fringes move, by one free spectral range (12.3 nm) at 2 P_π.' },
  { id: 'tring', name: 'Ring tuned by a heater (R = 10 µm)', build: () => ({
    comps: [C('in', 'pin', 40, 230, {}, { name: 'in' }), C('dc', 'dc', 180, 208, { k2: 0.01 }), A('h', 96, 90, DEFAULT_ACT.heater, { L: 47.1239, drive: 0 }), C('w', 'wg', 240, 94, Object.assign({ L: 15.708 }, RIBWG)), C('thru', 'pin', 360, 230, {}, { name: 'through' })],
    wires: [['in', 'p', 'dc', 'in1'], ['dc', 'out1', 'thru', 'p'], ['dc', 'out2', 'w', 'b'], ['w', 'a', 'h', 'b'], ['h', 'a', 'dc', 'in2']] }),
    about: 'A 10 µm rib ring with a TiN heater over three quarters of it, 1 % of the power coupled across. Slide the heater’s power: 2 P_π (51 mW) moves the resonances one free spectral range (9.8 nm), whatever the ring’s size.', range: [1540, 1562] },
  { id: 'mzm', name: 'Silicon modulator: Mach–Zehnder, push-pull PN (3 mm)', build: () => ({
    comps: [C('in', 'pin', 20, 150, {}, { name: 'in' }), C('y1', 'ybr', 60, 128), C('wt', 'wg', 150, 60, Object.assign({ L: 100 }, RIBWG)), A('pt', 260, 56, DEFAULT_ACT.pn, { L: 3000, drive: 2 }),
      A('pb', 150, 226, DEFAULT_ACT.pn, { L: 3000, drive: 2 }), A('hb', 260, 226, DEFAULT_ACT.heater, { L: 100, drive: 12.75 }), C('y2', 'ybr', 380, 128, {}, { flip: true }), C('out', 'pin', 470, 150, {}, { name: 'out' })],
    wires: [['in', 'p', 'y1', 'in'], ['y1', 'out1', 'wt', 'a'], ['wt', 'b', 'pt', 'a'], ['pt', 'b', 'y2', 'out1'], ['y1', 'out2', 'pb', 'a'], ['pb', 'b', 'hb', 'a'], ['hb', 'b', 'y2', 'out2'], ['y2', 'in', 'out', 'p']] }),
    about: 'Two 3 mm lateral PN phase shifters (5 × 10¹⁷, from the Active devices tab) at 2 V reverse bias, and a heater at P_π/2 that sets quadrature. Run the eye below: push-pull, the 2 Vpp drive split between the arms.',
    eye: { mod: 'pt', pp: 'pb', split: true, swing: 2, rate: 50, bw: 30, to: 'out' } },
  { id: 'rmod', name: 'Silicon modulator: ring, PN (R = 7.2 µm)', build: () => ({
    comps: [C('in', 'pin', 40, 230, {}, { name: 'in' }), C('dc', 'dc', 180, 208, { k2: 0.0507 }), A('pr', 96, 90, DEFAULT_ACT.pnL, { L: 36.191, drive: 2 }), C('w', 'wg', 240, 94, Object.assign({ L: 9.048 }, RIBWG)), C('thru', 'pin', 360, 230, {}, { name: 'through' })],
    wires: [['in', 'p', 'dc', 'in1'], ['dc', 'out1', 'thru', 'p'], ['dc', 'out2', 'w', 'b'], ['w', 'a', 'pr', 'b'], ['pr', 'a', 'dc', 'in2']] }),
    about: 'A 7.2 µm rib ring with an L-shaped 10¹⁸ junction over 80 % of it (from the Active devices tab) at 2 V, coupled for a loaded Q near 10 000. Its resonance moves about 20 pm per volt; Chapter 20 explains why a ring modulator wants more.',
    eye: { mod: 'pr', swing: 2, rate: 50, bw: 30, to: 'through' } },
  { id: 'tflnm', name: 'Thin-film LiNbO₃ modulator, push-pull (1 cm)', build: () => ({
    comps: [C('in', 'pin', 20, 150, {}, { name: 'in' }), C('y1', 'ybr', 60, 128), A('et', 170, 58, DEFAULT_ACT.eo, { L: 10000, drive: 0 }), C('q', 'ps', 290, 60, { phase: 0.5 }),
      A('eb', 170, 230, DEFAULT_ACT.eo, { L: 10000, drive: 0 }), C('y2', 'ybr', 380, 128, {}, { flip: true }), C('out', 'pin', 470, 150, {}, { name: 'out' })],
    wires: [['in', 'p', 'y1', 'in'], ['y1', 'out1', 'et', 'a'], ['et', 'b', 'q', 'a'], ['q', 'b', 'y2', 'out1'], ['y1', 'out2', 'eb', 'a'], ['eb', 'b', 'y2', 'out2'], ['y2', 'in', 'out', 'p']] }),
    about: 'Two 1 cm Pockels arms on x-cut thin-film LiNbO₃ (5 µm gaps, from the Active devices tab) and a π/2 phase for quadrature. Ground–signal–ground electrodes drive the arms in opposite directions with the full voltage: run the eye below.',
    eye: { mod: 'et', pp: 'eb', split: false, swing: 2, rate: 100, bw: 100, to: 'out' } },
  { id: 'fp', name: 'Laser: Fabry–Pérot (400 µm, cleaved facets)', build: () => ({
    comps: [C('rear', 'pin', 20, 140, {}, { name: 'rear' }), C('fr', 'facet', 60, 125, { R: 0.32 }, { flip: true }), GAIN('g', 120, 125, 400, 50), C('ff', 'facet', 240, 125, { R: 0.32 }), C('front', 'pin', 300, 140, {}, { name: 'front' })],
    wires: [['rear', 'p', 'fr', 'out'], ['fr', 'in', 'g', 'a'], ['g', 'b', 'ff', 'in'], ['ff', 'out', 'front', 'p']] }),
    about: 'The laser of Worked Example 24.1: a 400 µm InGaAsP gain section between two cleaved facets (R = 0.32). The Laser card below finds its modes, threshold and L–I curve; choose the gain section to change its current.', laser: 'front' },
  { id: 'ecl', name: 'Laser: III–V/Si external cavity, Vernier rings', build: () => ({
    comps: [C('rear', 'pin', 0, 255, {}, { name: 'rear' }), C('hr', 'facet', 26, 240, { R: 0.9 }, { flip: true }), GAIN('g', 62, 240, 1000, 60), C('cpl', 'ps', 154, 244, { phase: 0, loss: 1.5 }),
      A('ph', 218, 242, DEFAULT_ACT.heaterStrip, { L: 100, drive: 0 }),
      C('c1', 'dc', 330, 200, { k2: 0.1 }), A('r1h', 420, 120, DEFAULT_ACT.heaterStrip, { L: 31.378, drive: 0 }), C('r1w', 'wg', 300, 124, Object.assign({ L: 31.378, loss: 3 }, STRIPWG), { flip: true }), C('d1', 'dc', 330, 40, { k2: 0.1 }, { flip: true }),
      C('c2', 'dc', 540, 40, { k2: 0.1 }), A('r2h', 630, 120, DEFAULT_ACT.heaterStrip, { L: 34.548, drive: 0 }), C('r2w', 'wg', 510, 124, Object.assign({ L: 34.548, loss: 3 }, STRIPWG), { flip: true }), C('d2', 'dc', 540, 200, { k2: 0.1 }, { flip: true }),
      C('lm', 'dc', 720, 200, { k2: 0.3 }), C('lp', 'wg', 810, 150, Object.assign({ L: 40, loss: 3 }, STRIPWG)), C('out', 'pin', 690, 280, {}, { name: 'out' })],
    wires: [['rear', 'p', 'hr', 'out'], ['hr', 'in', 'g', 'a'], ['g', 'b', 'cpl', 'a'], ['cpl', 'b', 'ph', 'a'], ['ph', 'b', 'c1', 'in1'],
      ['c1', 'out2', 'r1h', 'a'], ['r1h', 'b', 'd1', 'in2'], ['d1', 'out2', 'r1w', 'b'], ['r1w', 'a', 'c1', 'in2'], ['d1', 'out1', 'c2', 'in1'],
      ['c2', 'out2', 'r2h', 'a'], ['r2h', 'b', 'd2', 'in2'], ['d2', 'out2', 'r2w', 'b'], ['r2w', 'a', 'c2', 'in2'], ['d2', 'out1', 'lm', 'in1'],
      ['lm', 'out1', 'lp', 'a'], ['lp', 'b', 'lm', 'out2'], ['lm', 'in2', 'out', 'p']] }),
    about: 'Figure 26.4 as a circuit: a 1 mm reflective gain chip (HR rear facet), 1.5 dB of butt coupling, a phase heater, two silicon rings (R ≈ 10 and 11 µm, FSRs 9.16 and 8.32 nm) dropping in series, and a loop mirror (70 : 30) that lets 16 % out. Heat ring 2 (r2h) and the laser hops between Vernier coincidences 9.2 nm apart; the phase heater (ph) moves the cavity modes under the filter.', laser: 'out' },
  { id: 'dbrl', name: 'Laser: III–V/Si external cavity, Bragg grating', build: () => ({
    comps: [C('rear', 'pin', 10, 150, {}, { name: 'rear' }), C('hr', 'facet', 40, 135, { R: 0.9 }, { flip: true }), GAIN('g', 80, 135, 600, 50), C('cpl', 'ps', 180, 139, { phase: 0, loss: 1.5 }),
      A('ph', 250, 137, DEFAULT_ACT.heaterStrip, { L: 100, drive: 0 }), C('bg', 'dbr', 370, 138, Object.assign({ L: 500, kappa: 30, lamB: 1.55, loss: 2 }, STRIPWG)), C('out', 'pin', 480, 150, {}, { name: 'out' })],
    wires: [['rear', 'p', 'hr', 'out'], ['hr', 'in', 'g', 'a'], ['g', 'b', 'cpl', 'a'], ['cpl', 'b', 'ph', 'a'], ['ph', 'b', 'bg', 'a'], ['bg', 'b', 'out', 'p']] }),
    about: 'A 600 µm gain chip against a 500 µm silicon Bragg grating (κ = 30 /cm: 82 % peak reflection, about 1.3 nm wide), with a phase heater between them. Only a few cavity modes fit under the grating’s peak: slide the phase heater and the laser hops between them.', laser: 'out' }
];
export function presetById(id) { return PRESETS.find(p => p.id === id); }
