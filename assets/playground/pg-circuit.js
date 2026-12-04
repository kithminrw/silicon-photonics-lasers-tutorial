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
  eps: 2e-17, beta: 1e-4, A: 1e8, B: 1e-10, C: 3e-29, lamp: 1.55, half: 0.07, aH: 4, nsp: 1.8 };
// the 150 µm laser built for direct modulation in Worked Example 25.4 (figsrc/ch25_tx.py), here at 1550 nm
export const DML_MEDIUM = { name: 'InGaAsP wells for direct modulation (Worked Example 25.4)', lam0: 1.55, neff: 3.2, ng: 3.6, Gam: 0.07, w: 1.5, d: 0.036, eta: 0.8, ai: 12,
  g0: 2400, Ntr: 1.8e18, eps: 2e-17, beta: 1e-4, A: 1e8, B: 1e-10, C: 3e-29, lamp: 1.55, half: 0.07, aH: 3, nsp: 1.8 };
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
  // an output that detects: responsivity, its own bandwidth and dark current, the TIA's input noise, and the
  // receiver's filter (a fourth-order Bessel–Thomson at a multiple of the symbol rate, as in Chapter 25's link study)
  pd: { name: 'photodiode + receiver', w: 52, h: 30, ports: [['in', 0, 15]],
    params: { R: [0.9, 'responsivity (A/W)'], bw: [48, 'photodiode bandwidth (GHz)'], dark: [10, 'dark current (nA)'], noise: [20, 'TIA noise (pA/√Hz)'], rx: [0.75, 'receiver filter (× symbol rate)'] },
    S: () => [[0, 0]] },
  // single-mode fibre: loss and the dispersion D (applied to the received field in time-domain runs)
  fiber: { name: 'fibre', w: 84, h: 22, ports: [['a', 0, 11], ['b', 84, 11]],
    params: { km: [2, 'length (km)'], loss: [0.2, 'loss (dB/km)'], D: [17, 'dispersion (ps/nm/km)'], n: [1.4682, 'n_eff'] },
    S: (lam, p) => { const x = p.n * p.km * 1e9 / lam, t = cexp(Math.pow(10, -p.loss * p.km / 20), -2 * Math.PI * (x - Math.floor(x))); return [[0, 0], t, t, [0, 0]]; } },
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
// a part may be mirrored (c.flip) and turned clockwise by c.rot = 0, 90, 180 or 270 degrees; its ports and its box
// turn with it, about the box's centre
const rotOf = c => c.type === 'pin' ? 0 : (((c.rot || 0) % 360) + 360) % 360;
export function portsOf(c) {
  const P = basePortsOf(c), r = rotOf(c); if (!r) return P;
  const [w, h] = baseSizeOf(c), [W, H] = r % 180 ? [h, w] : [w, h];
  return P.map(p => { const u = p.x - w / 2, v = p.y - h / 2, [a, b] = r === 90 ? [-v, u] : r === 180 ? [-u, -v] : [v, -u]; return { name: p.name, x: W / 2 + a, y: H / 2 + b }; });
}
export function basePortsOf(c) {
  if (c.type !== 'fdtd') { const T = TYPES[c.type]; return T.ports.map(([n, x, y]) => ({ name: n, x: c.flip ? T.w - x : x, y })); }
  // an FDTD device: inputs (facing -x) on the left, outputs (+x) on the right, the others top and bottom
  const D = c.data, side = { l: [], r: [], t: [], b: [] };
  D.ports.forEach((p, k) => { const s = p.normal === 'y' ? (p.dir === '+' ? 't' : 'b') : (p.dir === '+' ? 'r' : 'l'); side[s].push(k); });
  const out = [], w = 80, h = Math.max(60, 26 * Math.max(side.l.length, side.r.length) + 10);
  const put = (list, f) => list.forEach((k, i) => { const [x, y] = f((i + 1) / (list.length + 1)); out[k] = { name: D.ports[k].name, x: c.flip ? w - x : x, y }; });
  put(side.l, v => [0, v * h]); put(side.r, v => [w, v * h]); put(side.t, v => [v * w, 0]); put(side.b, v => [v * w, h]);
  return out;
}
export function sizeOf(c) { const [w, h] = baseSizeOf(c); return rotOf(c) % 180 ? [h, w] : [w, h]; }
export function baseSizeOf(c) { if (c.type !== 'fdtd') return [TYPES[c.type].w, TYPES[c.type].h]; const n = Math.max(1, ...['l', 'r'].map(s => c.data.ports.filter(p => p.normal !== 'y' && (p.dir === '+') === (s === 'r')).length)); return [80, Math.max(60, 26 * n + 10)]; }
export function paramsOf(c) { const P = {}; Object.entries(TYPES[c.type].params).forEach(([k, [v]]) => { P[k] = c.params && c.params[k] != null ? +c.params[k] : v; }); return P; }

// ---------------------------------------------------------------- solving
// pins, and photodiodes, are the circuit's outputs (a photodiode's name is its id)
export const isOut = c => c.type === 'pin' || c.type === 'pd';
export const outName = c => c.type === 'pd' ? c.id : (c.name || c.id);
// returns { lam, pins: [names], S: Float64Array (nf x npin x npin x 2): wave out of pin m for unit wave into pin k }
export function solve(net, lam0, lam1, nf) {
  const comps = net.comps, idx = new Map(), gp = [];   // global port numbers of the non-pin components
  comps.forEach(c => { if (isOut(c)) return; portsOf(c).forEach(p => { idx.set(c.id + '.' + p.name, gp.length); gp.push([c, p.name]); }); });
  const N = gp.length, pins = comps.filter(isOut), pinPort = [], wires = [];
  net.wires.forEach(([a, pa, b, pb]) => {
    const ca = comps.find(c => c.id === a), cb = comps.find(c => c.id === b); if (!ca || !cb) return;
    if (isOut(ca) && !isOut(cb)) pinPort.push([ca.id, idx.get(b + '.' + pb)]);
    else if (isOut(cb) && !isOut(ca)) pinPort.push([cb.id, idx.get(a + '.' + pa)]);
    else if (!isOut(ca)) { const p = idx.get(a + '.' + pa), q = idx.get(b + '.' + pb); if (p != null && q != null && p !== q) wires.push([p, q]); }
  });
  const ext = pins.map(pc => { const w = pinPort.find(x => x[0] === pc.id); return w ? w[1] : -1; });
  const np = pins.length, lam = new Float64Array(nf), out = new Float64Array(nf * np * np * 2);
  const partner = new Int32Array(N).fill(-1); wires.forEach(([p, q]) => { partner[p] = q; partner[q] = p; });
  const blocks = []; let off = 0;
  comps.forEach(c => { if (isOut(c)) return; const n = portsOf(c).length; blocks.push({ c, off, n, P: paramsOf(c) }); off += n; });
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
  return { lam, pins: pins.map(outName), S: out, nf, np };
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
// the drive, −½ … ½ per symbol: through a single pole (the driver's bandwidth), or with raised-cosine edges a fraction of a
// symbol long (the driver of Chapter 25's link studies)
function driveWave(lev, S, warm, nsym, cfg, dt) {
  const total = (warm + nsym) * S, vv = new Float32Array(total);
  if (cfg.edge === 'rc') {
    const per = nsym * S, raw = new Float64Array(per); for (let n = 0; n < per; n++) raw[n] = lev[Math.floor(n / S)] - 0.5;
    const k = Math.max(2, Math.round((cfg.rise || 0.3) * S)), ker = []; let sm = 0; for (let j = 0; j < k; j++) { const v = Math.sin(Math.PI * j / (k - 1)); ker.push(v); sm += v; }
    const wave = new Float64Array(per); for (let n = 0; n < per; n++) { let acc = 0; for (let j = 0; j < k; j++) acc += raw[((n - j + (k >> 1)) % per + per) % per] * ker[j]; wave[n] = acc / sm; }
    for (let n = 0; n < total; n++) vv[n] = wave[((n - warm * S) % per + per) % per];
    return vv;
  }
  const a = 1 - Math.exp(-2 * Math.PI * (cfg.bw || 1e9) * 1e-3 * dt); let vf = lev[(nsym - warm % nsym) % nsym] - 0.5;
  for (let n = 0; n < total; n++) { const m = Math.floor(n / S) - warm, L = lev[((m % nsym) + nsym) % nsym] - 0.5; vf += a * (L - vf); vv[n] = vf; }
  return vv;
}
export function simulate(net, cfg) {
  const gainC = net.comps.find(c => c.type === 'gain');
  if (gainC) return simulateLaser(net, cfg, gainC);
  const lam = cfg.lam, comps = net.comps, pam = cfg.format === 'pam4', amp = Math.sqrt(cfg.Pin || 1);
  const gp = [], idx = new Map();
  comps.forEach(c => { if (isOut(c)) return; portsOf(c).forEach(p => { idx.set(c.id + '.' + p.name, gp.length); gp.push(c); }); });
  const N = gp.length, pins = comps.filter(isOut), partner = new Int32Array(N).fill(-1), pinOf = new Int32Array(N).fill(-1);
  net.wires.forEach(([a, pa, b, pb]) => {
    const ca = comps.find(c => c.id === a), cb = comps.find(c => c.id === b); if (!ca || !cb) return;
    if (isOut(ca) && !isOut(cb)) { const q = idx.get(b + '.' + pb); if (q != null) pinOf[q] = pins.indexOf(ca); }
    else if (isOut(cb) && !isOut(ca)) { const q = idx.get(a + '.' + pa); if (q != null) pinOf[q] = pins.indexOf(cb); }
    else if (!isOut(ca)) { const p = idx.get(a + '.' + pa), q = idx.get(b + '.' + pb); if (p != null && q != null && p !== q) { partner[p] = q; partner[q] = p; } }
  });
  const src = pins.findIndex(p => p.type === 'pin' && p.name === cfg.from), dst = pins.findIndex(p => outName(p) === cfg.to);
  if (src < 0 || dst < 0) throw new Error('choose the input pin and the output');
  // the parts: delay lines (waveguides, active sections) and instant parts
  const blocks = [], kind = new Int8Array(N), loc = new Int32Array(N); let off = 0, nI = 0, nD = 0;
  comps.forEach(c => {
    if (isOut(c)) return;
    const n = portsOf(c).length, P = paramsOf(c), delay = c.type === 'wg' || c.type === 'act' || c.type === 'fiber';
    const bk = { c, off, n, P, delay };
    if (delay) { bk.ng = c.type === 'act' ? c.data.ng : P.ng; bk.tau = c.type === 'fiber' ? 0 : bk.ng * P.L / C_UM_PS; /* a fibre's (long) delay is left out: it only shifts the output */ for (let k = 0; k < n; k++) { kind[off + k] = 1; loc[off + k] = nD++; } }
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
  const nsym = cfg.pattern ? cfg.pattern.length : cfg.nsym || 254, bits = prbs(cfg.prbs || 7, pam ? 2 * nsym : nsym), lev = new Float64Array(nsym);
  const GRAY = [0, 1, 3, 2];   // 00, 01, 11, 10 → levels 0, 1, 2, 3
  for (let m = 0; m < nsym; m++) lev[m] = cfg.pattern ? cfg.pattern[m] : pam ? GRAY.indexOf(2 * bits[2 * m] + bits[2 * m + 1]) / 3 : bits[m];
  const maxTau = dly.reduce((m, b) => m + b.tau, 0), warm = Math.ceil((4 * maxTau + 150) / Tsym) + 8, total = (warm + nsym) * S;
  const vv = driveWave(lev, S, warm, nsym, cfg, dt);
  const mods = new Map(); (cfg.mods || []).forEach(md => mods.set(md.id, md.sign));
  // delay lines: per direction a ring buffer of the wave entering, read τ later
  const lines = dly.map(b => {
    const f = Math.max(1, b.tau / dt), m = Math.floor(f), fr = f - m, M = m + 3;
    const st = { b, m, fr, M, inA: [new Float64Array(M), new Float64Array(M)], inB: [new Float64Array(M), new Float64Array(M)], pa: loc[b.off], pb: loc[b.off + 1] };
    st.lag = Math.round(b.tau / dt);
    if (b.c.type === 'act' && mods.has(b.c.id)) { st.sign = mods.get(b.c.id); st.bias = b.P.drive; st.swing = cfg.swing * (cfg.split ? 0.5 : 1); }
    else st.T = b.c.type === 'act' ? actT(b.c.data, b.P.drive, b.P.L, lam) : b.c.type === 'fiber' ? TYPES.fiber.S(lam, b.P)[1] : actFree(b.P, lam);
    return st;
  });
  const bD = new Float64Array(2 * nD), u = new Float64Array(2 * nu), bI = new Float64Array(2 * nI), Er = new Float64Array(nsym * S), Ei = new Float64Array(nsym * S);
  const rec0 = warm * S, inc = (g, out) => {   // the wave arriving at port g: from its partner, a pin, or nothing
    const h = partner[g];
    if (h >= 0) { const k = loc[h]; if (kind[h]) { out[0] = bD[2 * k]; out[1] = bD[2 * k + 1]; } else { out[0] = bI[2 * k]; out[1] = bI[2 * k + 1]; } return; }
    if (pinOf[g] === src) { out[0] = amp; out[1] = 0; return; }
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
      u.set(bD); u.fill(0, 2 * nD); u[2 * (nD + src)] = amp;
      for (let r = 0; r < nI; r++) { let sr = 0, si = 0; const ro = 2 * r * nu; for (let q = 0; q < nu; q++) { const xr = u[2 * q], xi = u[2 * q + 1]; if (!xr && !xi) continue; const mr = R[ro + 2 * q], mi = R[ro + 2 * q + 1]; sr += mr * xr - mi * xi; si += mr * xi + mi * xr; } bI[2 * r] = sr; bI[2 * r + 1] = si; }
    }
    // 3. what enters the delay lines now
    lines.forEach(st => { const k = n % st.M, b = st.b; inc(b.off, tmp); st.inA[0][k] = tmp[0]; st.inA[1][k] = tmp[1]; inc(b.off + 1, tmp); st.inB[0][k] = tmp[0]; st.inB[1][k] = tmp[1]; });
    // 4. the output pin
    if (n >= rec0) { let g = -1; for (let q = 0; q < N; q++) if (pinOf[q] === dst) { g = q; break; } let pr = 0, pi = 0; if (g >= 0) { const k = loc[g]; if (kind[g]) { pr = bD[2 * k]; pi = bD[2 * k + 1]; } else { pr = bI[2 * k]; pi = bI[2 * k + 1]; } } Er[n - rec0] = pr; Ei[n - rec0] = pi; }
  }
  return finishWave(Er, Ei, { net, cfg, lam, lev, S, dt, Tsym, nsym, warm, pam, steps: total, drive: vv.subarray(rec0), K: Math.ceil((maxTau + 2 * Tsym) / Tsym) + 6, out: pins[dst], Pin: cfg.Pin || 1 });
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
  const ext = { comps: net.comps.filter(c => c !== g && c.type !== 'gain').concat([pin(pa), pin(pb)]),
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
  // the share of the round trip spent in the gain section (1 for a Fabry–Pérot): its single-pass group delay over the
  // mode's, from the phase of μ e^{−iφ} either side of the mode. An external cavity stores photons outside the gain.
  const dl = 2e-7, R3 = solve(ext, main.lam - dl, main.lam + dl, 3), brPh = f => { const { M } = Mof(R3, f), ph = -phiG(R3.lam[f]), zz = eig2(M).map(m => cmul(m, [Math.cos(ph), Math.sin(ph)])), a0 = Math.atan2(zz[0][1], zz[0][0]), a1 = Math.atan2(zz[1][1], zz[1][0]); return Math.abs(a0) <= Math.abs(a1) ? a0 : a1; };
  let dPh = brPh(2) - brPh(0); dPh -= 2 * Math.PI * Math.round(dPh / (2 * Math.PI));
  const tauTot = dPh / (2 * dl) * main.lam * main.lam / (2 * Math.PI * C_UM_PS), tauG = D.ng * P.L / C_UM_PS, Gz = Math.min(1, Math.max(1e-3, tauG / tauTot));
  const tauP = 1 / (vg * main.gth * Gz), Geff = D.Gam * Gz;
  const model = { D, V, vg, s: main.s, gth: main.gth, Gz, tauP, Geff, lam: main.lam, steady: I => steady(I, main), frac: fMain };
  const dyn = P.drive * 1e-3 > Ith * 1.02 ? dynamics(model, now, P.drive * 1e-3) : null;
  return { lam: main.lam, gth: main.gth, G: main.G, Nth: main.Nth, Ith: Ith * 1e3, slope, frac: fMain, Pnow, Nnow: now.N, smsr, rival, multimode, spacing, margin,
    modes: modes.map(m => ({ lam: m.lam, gth: m.gth, s: m.s })), gainAt: modes.map(m => gNow(m.lam)), side, LI, outs, nf, step, ms: Date.now() - t0, drive: P.drive, L: P.L,
    Gz, tauG, tauTot, dyn, model };
}

// ---------------------------------------------------------------- signal processing for links (periodic records)
// FFT of any length (radix 2, or Bluestein's chirp z for the rest), unscaled; inverse = conjugate kernel
function fft2(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = 2 * Math.PI / len * (inv ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
export function fft(re, im, inv) {
  const n = re.length;
  if ((n & (n - 1)) === 0) { const a = Float64Array.from(re), b = Float64Array.from(im); fft2(a, b, inv); return [a, b]; }
  let m = 1; while (m < 2 * n - 1) m <<= 1;
  const s = inv ? 1 : -1, wr = new Float64Array(n), wi = new Float64Array(n);
  for (let k = 0; k < n; k++) { const ang = s * Math.PI * ((k * k) % (2 * n)) / n; wr[k] = Math.cos(ang); wi[k] = Math.sin(ang); }
  const ar = new Float64Array(m), ai = new Float64Array(m), br = new Float64Array(m), bi = new Float64Array(m);
  for (let k = 0; k < n; k++) { ar[k] = re[k] * wr[k] - im[k] * wi[k]; ai[k] = re[k] * wi[k] + im[k] * wr[k]; }
  br[0] = wr[0]; bi[0] = -wi[0];
  for (let k = 1; k < n; k++) { br[k] = br[m - k] = wr[k]; bi[k] = bi[m - k] = -wi[k]; }
  fft2(ar, ai, false); fft2(br, bi, false);
  for (let k = 0; k < m; k++) { const xr = ar[k] * br[k] - ai[k] * bi[k], xi = ar[k] * bi[k] + ai[k] * br[k]; ar[k] = xr; ai[k] = xi; }
  fft2(ar, ai, true);
  const outR = new Float64Array(n), outI = new Float64Array(n);
  for (let k = 0; k < n; k++) { const xr = ar[k] / m, xi = ai[k] / m; outR[k] = xr * wr[k] - xi * wi[k]; outI[k] = xr * wi[k] + xi * wr[k]; }
  return [outR, outI];
}
// a periodic record through a frequency response H(f) → [re, im] (f in Hz, dt in s)
export function filterRecord(re, im, dt, H) {
  const n = re.length, [Xr, Xi] = fft(re, im, false);
  for (let k = 0; k < n; k++) { const f = (k < n / 2 ? k : k - n) / (n * dt), h = H(f); const xr = Xr[k] * h[0] - Xi[k] * h[1], xi = Xr[k] * h[1] + Xi[k] * h[0]; Xr[k] = xr; Xi[k] = xi; }
  const [yr, yi] = fft(Xr, Xi, true); for (let k = 0; k < n; k++) { yr[k] /= n; yi[k] /= n; }
  return [yr, yi];
}
// the receiver of Chapter 25's link study: a fourth-order Bessel–Thomson filter at f3 (Hz); a fibre's dispersion as an
// all-pass on the field, exp(−j β2 L ω²/2) with β2 L = −D L λ²/(2πc) (D L in ps/nm, λ in µm); a single pole
export const bessel4 = f3 => f => { const s = [0, f / f3 * 2.1139], s2 = [-s[1] * s[1], 0], s3 = [0, -s[1] * s[1] * s[1]], s4 = [s[1] ** 4, 0];
  const den = [s4[0] + 10 * s3[0] + 45 * s2[0] + 105 * s[0] + 105, s4[1] + 10 * s3[1] + 45 * s2[1] + 105 * s[1]], m = den[0] * den[0] + den[1] * den[1];
  return [105 * den[0] / m, -105 * den[1] / m]; };
export const dispersion = (DL, lam) => { const b2L = -DL * 1e-3 * (lam * 1e-6) ** 2 / (2 * Math.PI * 2.99792458e8); return f => { const w = 2 * Math.PI * f, ph = -b2L * w * w / 2; return [Math.cos(ph), Math.sin(ph)]; }; };
export const pole = f3 => f => { const x = f / f3, m = 1 + x * x; return [1 / m, -x / m]; };
// Q(x) = ½ erfc(x/√2), accurate to 1e-7 relative far into the tail (Numerical Recipes' erfc)
function erfc(x) { const z = Math.abs(x), t = 1 / (1 + 0.5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; }
export const qfun = x => 0.5 * erfc(x / Math.SQRT2);
export function qOfBer(ber) { let lo = 0, hi = 40; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (qfun(m) > ber) lo = m; else hi = m; } return (lo + hi) / 2; }
// the bit-error ratio from the noiseless samples of each symbol (v, with its level index li) and the noise σ(v):
// each decision threshold placed where it errs least; Gray-coded PAM4 counts half its symbol errors as bit errors
export function berOf(v, li, nl, sig) {
  const n = v.length, mean = Array.from({ length: nl }, (_, k) => { let s = 0, c = 0; for (let m = 0; m < n; m++) if (li[m] === k) { s += v[m]; c++; } return c ? s / c : NaN; });
  const ord = mean.map((mu, k) => k).filter(k => isFinite(mean[k])).sort((p, q) => mean[p] - mean[q]);   // levels from low to high (a modulator may invert)
  let errs = 0;
  for (let q = 0; q + 1 < ord.length; q++) {
    const lo = ord[q], hi = ord[q + 1];
    const err = th => { let e = 0; for (let m = 0; m < n; m++) { if (li[m] === lo) e += qfun((th - v[m]) / sig(v[m])); else if (li[m] === hi) e += qfun((v[m] - th) / sig(v[m])); } return e; };
    let a = mean[lo], b = mean[hi];
    for (let it = 0; it < 60; it++) { const m1 = a + (b - a) * 0.382, m2 = a + (b - a) * 0.618; if (err(m1) < err(m2)) b = m2; else a = m1; }
    errs += err((a + b) / 2);
  }
  return nl === 2 ? errs / n : errs / n / 2;
}

// The worst-case eye (lowest of the upper level minus highest of the lower, over every symbol) at sampling instant tau,
// in samples and fractional: the record is periodic and smooth after the receiver, so it is read between samples by
// linear interpolation, and every symbol counts (the last ones wrap round to the start of the record). The eye peaks in
// a sharp corner when dispersion closes it, so whole samples alone can miss its top by a few per cent; eyeTop finds the
// top within a sample of the best whole one, to 1/32 of a sample.
function eyeAt(P, li, nl, S, k0, tau) {
  const n = P.length, ns = li.length, i0 = Math.floor(tau), f = tau - i0, lo = new Array(nl).fill(Infinity), hi = new Array(nl).fill(-Infinity), sm = new Array(nl).fill(0), c = new Array(nl).fill(0);
  for (let m = 0; m < ns; m++) {
    const a = (((m + k0) * S + i0) % n + n) % n, v = (1 - f) * P[a] + f * P[(a + 1) % n], q = li[m];
    if (v < lo[q]) lo[q] = v; if (v > hi[q]) hi[q] = v; sm[q] += v; c[q]++;
  }
  const ord = lo.map((_, q) => q).filter(q => c[q]).sort((p, q) => sm[p] / c[p] - sm[q] / c[q]);
  let o = Infinity; for (let q = 0; q + 1 < ord.length; q++) o = Math.min(o, lo[ord[q + 1]] - hi[ord[q]]); return o;
}
function eyeTop(P, lev, S, pam, K) {
  const st = eyeStats(P, lev, S, pam, K), nl = pam ? 4 : 2, li = lev.map(v => Math.round(v * (nl - 1)));
  let best = eyeAt(P, li, nl, S, st.delaySym, st.phase);
  for (let j = -32; j <= 32; j++) best = Math.max(best, eyeAt(P, li, nl, S, st.delaySym, st.phase + j / 32));
  return best;
}
// the dispersion penalty: the eye through the reference receiver (a fourth-order Bessel–Thomson at 0.75 × the symbol
// rate) after the fibre (fr, fi), against the same light back to back (Er, Ei), in dB; the field records are periodic
export function dispersionPenalty(Er, Ei, fr, fi, dts, symRate, lev, S, pam, K) {
  const n = Er.length, ref = (re, im) => { const p = new Float64Array(n); for (let k = 0; k < n; k++) p[k] = re[k] * re[k] + im[k] * im[k]; return filterRecord(p, new Float64Array(n), dts, bessel4(0.75 * symRate))[0]; };
  const e0 = eyeTop(ref(Er, Ei), lev, S, pam, K), e1 = eyeTop(ref(fr, fi), lev, S, pam, K);
  return e1 > 0 ? 10 * Math.log10(e0 / e1) : Infinity;
}

// ---------------------------------------------------------------- the received signal: fibre, photodiode, receiver, BER
// The record is one whole period of the pattern, so filters act on it exactly through the FFT. Fibre dispersion acts on
// the field (as if the fibres came just before the output); a photodiode turns power into current through its own pole
// and the receiver's Bessel filter; the noise (TIA, shot and dark current, over 0.7 × the symbol rate, as in Chapter 21)
// gives the BER from the noiseless samples, and the sensitivity is the received power at which it reaches 1e-12.
function finishWave(Er, Ei, o) {
  const { net, lam, lev, S, dt, Tsym, nsym, pam } = o, dts = dt * 1e-12, nl = pam ? 4 : 2, li = Array.from(lev, v => Math.round(v * (nl - 1))), symRate = 1e12 / Tsym;
  let DL = 0; net.comps.forEach(c => { if (c.type === 'fiber') { const p = paramsOf(c); DL += p.D * p.km; } });
  const [fr, fi] = DL ? filterRecord(Er, Ei, dts, dispersion(DL, lam)) : [Er, Ei];
  const n = fr.length, Popt = new Float64Array(n); for (let k = 0; k < n; k++) Popt[k] = fr[k] * fr[k] + fi[k] * fi[k];
  let Pavg = 0; for (let k = 0; k < n; k++) Pavg += Popt[k]; Pavg /= n;
  // what dispersion costs: the eye height through the reference receiver, against the same light back to back
  const dispPen = DL ? { DL, dB: dispersionPenalty(Er, Ei, fr, fi, dts, symRate, lev, S, pam, o.K) } : null;
  const res = { lev, S, dt, Tsym, nsym, warm: o.warm, pam, steps: o.steps, drive: o.drive, chirp: o.chirp || null, DL, dispPen, Pavg };
  if (o.out && o.out.type === 'pd') {
    const p = paramsOf(o.out), Id = p.dark * 1e-9, Hp = pole(p.bw * 1e9), Hb = bessel4(p.rx * symRate), H = f => { const a = Hp(f), b = Hb(f); return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; };
    const iph = new Float64Array(n); for (let k = 0; k < n; k++) iph[k] = p.R * Popt[k];
    const y = filterRecord(iph, new Float64Array(n), dts, H)[0];
    const Bn = 0.7 * symRate, inz = p.noise * 1e-12, sig = v => Math.sqrt(inz * inz * Bn + 2 * Q_E * Math.max(0, v + Id) * Bn);
    const st = eyeStats(y, lev, S, pam, o.K), v = [];
    for (let m = 0; m + st.delaySym < nsym; m++) v.push(y[(m + st.delaySym) * S + st.phase]);
    const lv = li.slice(0, v.length), ber = berOf(v, lv, nl, sig);
    const sens = target => {   // attenuate the light (the noise floor stays) until the BER meets the target
      if (berOf(v.map(q => 1e3 * q), lv, nl, sig) > target) return Infinity;
      let a = -8, b = 3; for (let it = 0; it < 50; it++) { const m = (a + b) / 2, x = Math.pow(10, m); if (berOf(v.map(q => x * q), lv, nl, sig) > target) a = m; else b = m; }
      return 10 * Math.log10(Math.pow(10, (a + b) / 2) * Pavg * 1e3);
    };
    let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed + 0.5) / 0x80000000; };
    const noisy = new Float32Array(n); for (let k = 0; k < n; k++) noisy[k] = y[k] + sig(y[k]) * Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const Prx = 10 * Math.log10(Pavg * 1e3), s12 = sens(1e-12), sfec = sens(2.4e-4);
    return Object.assign(res, st, { P: noisy, clean: y, unit: 'A', ber, Q: qOfBer(Math.max(ber, 1e-300)), Prx, sens12: s12, sensFEC: sfec, margin: Prx - s12, sigma: sig(0), IL: null });
  }
  const P = Float32Array.from(Popt), st = eyeStats(P, lev, S, pam, o.K);
  return Object.assign(res, st, { P, unit: 'W', IL: o.Pin ? -10 * Math.log10(Pavg / o.Pin) : null, Prx: 10 * Math.log10(Pavg * 1e3) });
}

// ---------------------------------------------------------------- a laser as the source: its rate equations in time
// The single-mode rate equations of Chapter 24 for the lasing mode the laser analysis found, with the share of the
// round trip spent in the gain (Γ_z) scaling the confinement and the photon lifetime; the current follows the data
// through the drive's bandwidth; the frequency follows the carriers with the α-factor (Chapter 25.2); the field leaves
// through each output with the share the mode's own field gives it.
function simulateLaser(net, cfg, g) {
  const la = laserAnalysis(net, { lam0: cfg.lam0 || 1.5, lam1: cfg.lam1 || 1.6 });
  if (!la || la.error) throw new Error(la ? la.error : 'there is no laser');
  const out = net.comps.find(c => isOut(c) && outName(c) === cfg.to); if (!out) throw new Error('choose the output');
  const M = la.model, D = M.D, f = M.frac[cfg.to] || 0, pam = cfg.format === 'pam4';
  const Tsym = 1000 / (cfg.rate * (pam ? 0.5 : 1)), S = 64, dt = Tsym / S, dts = dt * 1e-12;
  const nsym = cfg.pattern ? cfg.pattern.length : cfg.nsym || 254, bits = prbs(cfg.prbs || 7, pam ? 2 * nsym : nsym), lev = new Float64Array(nsym), GRAY = [0, 1, 3, 2];
  for (let m = 0; m < nsym; m++) lev[m] = cfg.pattern ? cfg.pattern[m] : pam ? GRAY.indexOf(2 * bits[2 * m] + bits[2 * m + 1]) / 3 : bits[m];
  const warm = Math.ceil(4000 / Tsym) + 8, total = (warm + nsym) * S;
  const md = (cfg.mods || []).find(m => m.id === g.id), bias = paramsOf(g).drive, sw = md ? md.sign * cfg.swing * (cfg.split ? 0.5 : 1) : 0;
  const vv = driveWave(lev, S, warm, nsym, cfg, dt);
  const vg = M.vg, V = M.V, s = M.s, Ge = M.Geff, tp = M.tauP, eps = D.eps, hv = 1.23984 / M.lam * Q_E;
  const rec = N => D.A * N + D.B * N * N + D.C * N * N * N;
  const der = (N, Sd, I) => { const gl = D.g0 * Math.log(N / D.Ntr) * s / (1 + eps * Sd); return [D.eta * I / (Q_E * V) - rec(N) - vg * gl * Sd, Ge * vg * gl * Sd - Sd / tp + Ge * D.beta * D.B * N * N]; };
  const st0 = M.steady(Math.max(0, bias + sw * vv[0]) * 1e-3); let N = st0.N, Sd = st0.S;
  const sub = Math.max(1, Math.ceil(dts / 0.1e-12)), h = dts / sub, ka = D.aH / (4 * Math.PI);
  const len = nsym * S, Pw = new Float64Array(len), chirp = new Float64Array(len), drive = new Float32Array(len), rec0 = warm * S;
  for (let n = 0; n < total; n++) {
    const I = Math.max(0, bias + sw * vv[n]) * 1e-3;
    for (let q = 0; q < sub; q++) {
      const k1 = der(N, Sd, I), k2 = der(N + h / 2 * k1[0], Sd + h / 2 * k1[1], I), k3 = der(N + h / 2 * k2[0], Sd + h / 2 * k2[1], I), k4 = der(N + h * k3[0], Sd + h * k3[1], I);
      N += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); Sd += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    }
    if (n >= rec0) { const k = n - rec0; Pw[k] = hv * Sd * V / D.Gam * vg * M.gth * f; chirp[k] = ka * (Ge * vg * D.g0 * Math.log(N / D.Ntr) * s - 1 / tp); drive[k] = I * 1e3; }
  }
  // the field: √P with the phase the chirp accumulates (its mean, the carrier's own offset, taken out)
  let cm = 0; for (let k = 0; k < len; k++) cm += chirp[k]; cm /= len;
  const Er = new Float64Array(len), Ei = new Float64Array(len); let ph = 0;
  for (let k = 0; k < len; k++) { ph += 2 * Math.PI * (chirp[k] - cm) * dts; const A = Math.sqrt(Math.max(0, Pw[k])); Er[k] = A * Math.cos(ph); Ei[k] = A * Math.sin(ph); }
  const r = finishWave(Er, Ei, { net, cfg, lam: M.lam, lev, S, dt, Tsym, nsym, warm, pam, steps: total * sub, drive, K: 8, out, Pin: null, chirp: Float32Array.from(chirp, v => v - cm) });
  let cmin = Infinity, cmax = -Infinity; for (let k = 0; k < len; k++) { cmin = Math.min(cmin, chirp[k] - cm); cmax = Math.max(cmax, chirp[k] - cm); }
  r.laser = { lam: M.lam, Ith: la.Ith, chirpMin: cmin / 1e9, chirpMax: cmax / 1e9, Gz: M.Gz };
  return r;
}

// ---------------------------------------------------------------- small-signal dynamics at a bias (Chapter 25)
function dynamics(M, now, I) {
  const D = M.D, vg = M.vg, N = now.N, S = now.S, eps = D.eps, Nth = D.Ntr * Math.exp(M.gth / (D.Gam * D.g0 * M.s)), a = D.g0 * M.s / Nth;
  const tp = M.tauP, wr2 = vg * a * S / (tp * (1 + eps * S)), fr = Math.sqrt(wr2) / (2 * Math.PI), K = 4 * Math.PI * Math.PI * (tp + eps / (vg * a));
  const tdn = 1 / (D.A + 2 * D.B * N + 3 * D.C * N * N), gam = K * fr * fr + 1 / tdn;
  const H2 = f => { const re = fr * fr - f * f, im = f * gam / (2 * Math.PI); return fr ** 4 / (re * re + im * im); };   // |H|²
  let f3 = NaN; for (let f = 1e7; f < 500e9; f *= 1.001) if (H2(f) < 0.5) { f3 = f; break; }
  const Np = S * M.V / M.Geff, Rsp = D.nsp / tp, lw = Rsp * (1 + D.aH * D.aH) / (4 * Math.PI * Np);
  const rin = f => { const w = 2 * Math.PI * f, gN = 1 / tdn; return 4 * Rsp * (gN * gN + w * w) / (Np * ((wr2 - w * w) ** 2 + w * w * gam * gam)); };
  const fmax = Math.max(2.5 * (f3 || 0), 2 * fr, 5e9), F = [], Hd = [], Rd = [];
  for (let k = 0; k <= 400; k++) { const fq = Math.max(5e7, fmax * k / 400); F.push(+(fq / 1e9).toFixed(4)); Hd.push(10 * Math.log10(H2(fq))); Rd.push(10 * Math.log10(rin(fq))); }
  const Dfac = Math.sqrt(M.Geff * vg * a * D.eta / (Q_E * M.V)) / (2 * Math.PI);
  return { fr, f3, K, gamma: gam, a, tauP: tp, Np, linewidth: lw, linewidthST: lw / (1 + D.aH * D.aH), rinLF: 10 * Math.log10(rin(1e8)), rinPk: Math.max(...Rd),
    Dfac: Dfac * Math.sqrt(1e-3) / 1e9, H: { f: F, dB: Hd }, rin: { f: F, dB: Rd }, I: I * 1e3 };
}

// ---------------------------------------------------------------- variability: fabrication errors on a circuit
// n_eff per nanometre of width and of thickness: the strip from Chapter 31's femwell differences, the rib from this
// playground's mode solver (slab fixed); a coupler's ln κ² per nanometre from Chapter 31's tornado chart (a lithography
// bias widens the strips and narrows the gap, which nearly cancel; thicker silicon confines more and couples less)
export const SENS = { strip: { W: 1.58e-3, t: 3.7e-3 }, rib: { W: 8.28e-4, t: 2.658e-3 } }, CPL = { W: -0.0013, t: -0.013, g: -0.017 };
export const sensOf = n => n > 2.3 && n < 2.5 ? SENS.strip : n >= 2.5 && n < 2.7 ? SENS.rib : null;
// a copy of the circuit with the process errors of one die: e = { dW, dt } (nm, the whole die), loc and gap (nm, per part)
export function perturb(net, e) {
  const comps = net.comps.map(c => {
    const k = Object.assign({}, c, { params: Object.assign({}, c.params) }), dW = e.dW + ((e.loc && e.loc[c.id]) || 0);
    if (c.type === 'wg') { const P = paramsOf(c), sv = sensOf(P.neff); if (sv) k.params.neff = P.neff + sv.W * dW + sv.t * e.dt; }
    else if (c.type === 'act') { const sv = sensOf(c.data.neff); if (sv) { k.data = Object.assign({}, c.data); k.data.neff = c.data.neff + sv.W * dW + sv.t * e.dt; } }
    else if (c.type === 'dbr') { const P = paramsOf(c), sv = sensOf(P.neff); if (sv) { const dn = sv.W * dW + sv.t * e.dt; k.params.neff = P.neff + dn; k.params.lamB = P.lamB * (1 + dn / P.neff); } }
    else if (c.type === 'dc') { const P = paramsOf(c); k.params.k2 = Math.min(1, P.k2 * Math.exp(CPL.W * dW + CPL.t * e.dt + CPL.g * ((e.gap && e.gap[c.id]) || 0))); }
    return k;
  });
  return { comps, wires: net.wires };
}

// ---------------------------------------------------------------- presets
const C = (id, type, x, y, params, extra) => Object.assign({ id, type, x, y, params: params || {} }, extra || {});
const A = (id, x, y, data, params, extra) => C(id, 'act', x, y, params, Object.assign({ data: JSON.parse(JSON.stringify(data)) }, extra || {}));
const RIBWG = { neff: 2.567337, ng: 3.88383 };
// the reference ring modulator of Chapter 20 (Worked Example 20.2): 50 pm/V over 80 % of a 7.2 µm ring with n_g 3.89,
// its loss set for Q_i = 15 000 (45.65 dB/cm), as an idealised linear junction
const REFRING = { kind: 'pn', unit: 'V', name: 'junction, 50 pm/V (Chapter 20 target)', lam0: 1.55, neff: 2.5, ng: 3.89, d: [-10, 10], dn: [-1.56847e-3, 1.56847e-3], loss: [45.65, 45.65], dmin: -10, dmax: 10, bw: 30, src: 'the reference ring of Chapter 20' };
const STRIPWG = { neff: 2.44516, ng: 4.1808 }, GM = () => JSON.parse(JSON.stringify(GAIN_MEDIUM));
const GAIN = (id, x, y, L, I) => C(id, 'gain', x, y, { L, drive: I }, { data: GM() });
export const PRESETS = [
  { id: 'blank', name: 'Empty: two pins', build: () => ({ comps: [C('in', 'pin', 40, 120, {}, { name: 'in' }), C('out', 'pin', 400, 120, {}, { name: 'out' })], wires: [] }),
    about: 'Two pins and nothing between: add parts (or the 2D FDTD tab’s device) and join them.' },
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
    about: 'The laser of Worked Example 24.1: a 400 µm InGaAsP gain section between two cleaved facets (R = 0.32). The Laser card below finds its modes, threshold and L–I curve; choose the gain section to change its current. Run the eye to switch it between 30 and 70 mA at 2.5 Gb/s, as in Figure 25.2: the power rings at the relaxation frequency and the frequency chirps with it.', laser: 'front',
    eye: { mod: 'g', swing: 40, rate: 2.5, bw: 14, edge: 'rc', to: 'front' } },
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
    about: 'Figure 26.4 as a circuit: a 1 mm reflective gain chip (HR rear facet), 1.5 dB of butt coupling, a phase heater, two silicon rings (R ≈ 10 and 11 µm, FSRs 9.16 and 8.32 nm) dropping in series, and a loop mirror (70 : 30) that lets 16 % out. Heat ring 2 (r2h) and the laser hops between Vernier coincidences 9.2 nm apart; the phase heater (ph) moves the cavity modes under the filter.', laser: 'out', eye: { mod: 'g', swing: 20, rate: 2.5, bw: 14, edge: 'rc', to: 'out' } },
  { id: 'dbrl', name: 'Laser: III–V/Si external cavity, Bragg grating', build: () => ({
    comps: [C('rear', 'pin', 10, 150, {}, { name: 'rear' }), C('hr', 'facet', 40, 135, { R: 0.9 }, { flip: true }), GAIN('g', 80, 135, 600, 50), C('cpl', 'ps', 180, 139, { phase: 0, loss: 1.5 }),
      A('ph', 250, 137, DEFAULT_ACT.heaterStrip, { L: 100, drive: 0 }), C('bg', 'dbr', 370, 138, Object.assign({ L: 500, kappa: 30, lamB: 1.55, loss: 2 }, STRIPWG)), C('out', 'pin', 480, 150, {}, { name: 'out' })],
    wires: [['rear', 'p', 'hr', 'out'], ['hr', 'in', 'g', 'a'], ['g', 'b', 'cpl', 'a'], ['cpl', 'b', 'ph', 'a'], ['ph', 'b', 'bg', 'a'], ['bg', 'b', 'out', 'p']] }),
    about: 'A 600 µm gain chip against a 500 µm silicon Bragg grating (κ = 30 /cm: 82 % peak reflection, about 1.3 nm wide), with a phase heater between them. Only a few cavity modes fit under the grating’s peak: slide the phase heater and the laser hops between them.', laser: 'out', eye: { mod: 'g', swing: 20, rate: 2.5, bw: 14, edge: 'rc', to: 'out' } },
  { id: 'reflink', name: 'Link: the reference lane (Table 41.1), ring modulator to photodiode', build: () => ({
    comps: [C('in', 'pin', 0, 238, {}, { name: 'laser' }), C('dc', 'dc', 60, 208, { k2: 0.040752 }), A('pr', 0, 90, REFRING, { L: 36.191, drive: 0 }), C('w', 'wg', 130, 94, { L: 9.048, neff: 2.5, ng: 3.89, loss: 45.65, lam0: 1.55 }),
      C('rt', 'ps', 180, 226, { phase: 0, loss: 0.8 }), C('gt', 'gc', 260, 222, { lamc: 1.55, il: 3, bw: 35 }), C('f', 'fiber', 330, 226, { km: 2, loss: 0.2, D: 17 }), C('cn', 'ps', 440, 226, { phase: 0, loss: 1.0 }),
      C('gr', 'gc', 520, 222, { lamc: 1.55, il: 3, bw: 35 }, { flip: true }), C('dm', 'ps', 590, 226, { phase: 0, loss: 1.5 }), C('rx', 'pd', 670, 222, { R: 0.9, bw: 48, dark: 10, noise: 20, rx: 0.75 })],
    wires: [['in', 'p', 'dc', 'in1'], ['dc', 'out1', 'rt', 'a'], ['dc', 'out2', 'w', 'b'], ['w', 'a', 'pr', 'b'], ['pr', 'a', 'dc', 'in2'], ['rt', 'b', 'gt', 'wg'], ['gt', 'fiber', 'f', 'a'], ['f', 'b', 'cn', 'a'],
      ['cn', 'b', 'gr', 'fiber'], ['gr', 'wg', 'dm', 'a'], ['dm', 'b', 'rx', 'in']] }),
    about: 'One lane of the reference link of Table 41.1: +10 dBm of laser light; the ring modulator Chapter 20 designs (7.2 µm, Q_i 15 000, Q_L 8000, 50 pm/V over 80 % of it, the laser 109 pm blue of the resonance); 0.8 dB of other rings and routing; grating couplers out and back in (3 dB each); 2 km of fibre and its connectors; 1.5 dB of demultiplexing; and the Ge photodiode of Chapter 21 behind a 20 pA/√Hz TIA. Run the eye for the received power, BER, sensitivity and margin. (The L-shaped junction the Active devices tab computes gives about 20 pm/V: put it in and the lane fails, as Chapter 20 warns.)',
    range: [1540, 1560], eye: { mod: 'pr', swing: 2, rate: 50, bw: 30, to: 'rx', Pin: 10, blue: 109 } },
  { id: 'dmlink', name: 'Link: directly modulated laser over 25 km of fibre', build: () => ({
    comps: [C('mon', 'pin', 0, 140, {}, { name: 'monitor' }), C('fr', 'facet', 30, 125, { R: 0.9 }, { flip: true }), C('g', 'gain', 70, 125, { L: 150, drive: 40 }, { data: JSON.parse(JSON.stringify(DML_MEDIUM)) }),
      C('ff', 'facet', 170, 125, { R: 0.389 }), C('f', 'fiber', 220, 129, { km: 25, loss: 0.2, D: 17 }), C('rx', 'pd', 330, 125, { R: 0.9, bw: 48, dark: 10, noise: 20, rx: 0.75 })],
    wires: [['mon', 'p', 'fr', 'out'], ['fr', 'in', 'g', 'a'], ['g', 'b', 'ff', 'in'], ['ff', 'out', 'f', 'a'], ['f', 'b', 'rx', 'in']] }),
    about: 'The laser built for direct modulation in Worked Example 25.4 (150 µm, an HR rear facet and 35 /cm of mirror loss), its current switched between 20 and 60 mA at 10 Gb/s, through 25 km of standard fibre at 1550 nm to a photodiode. Its chirp and the fibre’s dispersion close the eye: Chapter 25 puts the cost at 1.4 dB. Set the fibre to 0 km to see it back to back.',
    eye: { mod: 'g', swing: 40, rate: 10, bw: 15, edge: 'rc', to: 'rx' } }
];
export function presetById(id) { return PRESETS.find(p => p.id === id); }
