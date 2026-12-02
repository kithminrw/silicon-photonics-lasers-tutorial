// Photonics Playground: circuits. Components described by their S-matrices (compact models, or a device measured in the
// FDTD tab), wired into a netlist and solved at each wavelength: with S the block-diagonal matrix of every component
// and C the wiring (C[p][q] = 1 when port p is joined to port q), the waves leaving the ports obey b = S (C b + e) for an
// excitation e at a pin, so (I - S C) b = S e. Unjoined ports absorb. Time goes as exp(+iωt), so a guide of length L
// passes exp(-i β L).

// ---------------------------------------------------------------- complex helpers: [re, im]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cexp = (amp, ph) => [amp * Math.cos(ph), amp * Math.sin(ph)];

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

// ---------------------------------------------------------------- presets
const C = (id, type, x, y, params, extra) => Object.assign({ id, type, x, y, params: params || {} }, extra || {});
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
    about: 'Fibre to chip and back: two grating couplers and 500 µm of guide, the usual first measurement of a chip.' }
];
export function presetById(id) { return PRESETS.find(p => p.id === id); }
