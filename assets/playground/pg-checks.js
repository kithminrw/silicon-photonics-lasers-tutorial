// Photonics Playground: the self-check page. Each check runs one of the playground's models on a case the book (or a
// converged MEEP run) has a number for, and compares. A check passes when the two agree within its tolerance, which is
// set by how well the two models should agree, not by how well they happen to. Everything runs in this page.
import { runHeadless, plainResult } from './pg-headless.js';
import { makeScene, presetById as fdtdPreset, DEFAULT_SIM } from './pg-presets.js';
import { eulerUnit, buildLayout, compactScale, gdsPolys, checkGds, armVariation } from './pg-layout.js';
import { PRESETS as CIRCUITS, presetById as circuitPreset, laserAnalysis, simulate, solve, perturb, berOf, filterRecord, dispersion, pole, dispersionPenalty, soaGain, soaNF } from './pg-circuit.js';
import { LIB } from './pg-materials.js';
import { fringes } from './pg-yield.js';

const $ = id => document.getElementById(id);
const BOOK = '../../';   // the book, from playground/checks/
const once = f => { let p = null; return () => p || (p = f()); };

// ---------------------------------------------------------------- runs shared by several checks
const fdtd = (preset, p, simExtra) => {
  const pr = fdtdPreset(preset), sim = Object.assign({}, DEFAULT_SIM, pr.sim || {}, simExtra || {});
  return runHeadless(makeScene({ preset, p: p || {}, core: 2.848, clad: 1.444, mat: '2d', sim }), {}).then(plainResult);
};
const at1550 = (o, arr) => { let k = 0; o.lam_nm.forEach((l, i) => { if (Math.abs(l - 1550) < Math.abs(o.lam_nm[k] - 1550)) k = i; }); return arr[k]; };
const gcRun = once(() => fdtd('gc', {}, { N: 24 }));
// Table 12.1's 250 nm gap: the Circuits tab's all-pass ring (R = 10 µm, 2 dB/cm) with κ² = 0.52 %, read as its read-out does
// Worked Example 28.1's SOA (1 mm, Γg₀ 35 /cm, α_i 5 /cm, P_sat 12 mW, n_sp 2): its small-signal gain, and the input
// and output where the gain has fallen 3 dB, found by halving
const SOA281 = { L: 1000, g0: 35, ai: 5, psat: 12, nsp: 2 };
const soa281 = once(async () => {
  const G0 = soaGain(SOA281, 1e-9); let lo = -40, hi = 20;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (soaGain(SOA281, 1e-3 * 10 ** (m / 10)) > G0 / 2) lo = m; else hi = m; }
  const pin = (lo + hi) / 2; return { G0: 10 * Math.log10(G0), out: pin + 10 * Math.log10(soaGain(SOA281, 1e-3 * 10 ** (pin / 10))), NF: soaNF(SOA281, G0) };
});
// the four-channel ring demultiplexer preset: its channels' spacing, from the through port's notches (Section 14.2)
const demux = once(async () => { const net = circuitPreset('ringdemux').build(), r = solve(net, 1.54, 1.56, 4001); return fringes(net, r, r.pins.indexOf('in'), r.pins.indexOf('through')); });
const ring121 = once(async () => { const net = circuitPreset('ring').build(); net.comps.find(c => c.id === 'dc').params.k2 = 0.0052; const r = solve(net, 1.5, 1.6, 4001); return fringes(net, r, r.pins.indexOf('in'), r.pins.indexOf('through')); });
const layoutAll = once(async () => CIRCUITS.map(pr => { const net = pr.build(), s = compactScale(net, {}); return { id: pr.id, L: buildLayout(net, { scale: s }) }; }));
const fpDyn = once(async () => { const net = circuitPreset('fp').build(); net.comps.find(c => c.id === 'g').params.drive = 50; return laserAnalysis(net, { lam0: 1.5, lam1: 1.6 }); });
const heater = once(async () => { const m = await import('./pg-active.js'); return m.solveActive({ effect: 'heater', platform: 'rib', w: m.XPF.rib.w, lam: 1.55, heater: { type: 'metal', width: 2, height: 1.68, iso: 'none', trench: 3 } }); });
// Table 19.1's lateral PN shifters (symmetric doping, junction at the rib's centre): V_πL at 2 V reverse bias. The
// playground solves Poisson's equation, whose soft depletion edges give 1–3 % less than the book's abrupt-edge
// depletion approximation; the 2e17 case caught the mode weights aliasing on the PN grid (1.89 against 2.04).
const pnRib = N => async () => { const m = await import('./pg-active.js'); const spec = { platform: 'rib', w: m.XPF.rib.w, lam: 1.55, pn: { Na: N, Nd: N, xj: 0, xc: 1.2, Vmax: 2 } }; const r = m.solvePN(spec, m.solveMode(spec)); return r.VpiL[r.V.indexOf(2)]; };
const pn2e17 = once(pnRib(2e17)), pn5e17 = once(pnRib(5e17));

// Worked Example 21.1's photodiode: 15 × 4 µm, 0.5 µm of intrinsic germanium, 3000 /cm, 70 Ω and 5 fF, its mode solved
const geDiode = once(async () => { const m = await import('./pg-active.js'); const r = m.solveActive({ effect: 'pd', platform: 'gepd', w: 4, lam: 1.55, pd: { d: 0.5, alpha: 3000, eta: 0.9, cpl: 0.92, Rl: 70, Cp: 5, dark: 10 } }); return { r, n: m.pdNumbers(r, 15), half: m.pdNumbers(r, 15, null, 0.5) }; });
// a 220 nm silicon slab seen from the side (the grating coupler's TE view), silicon and oxide following n(λ): its group
// index from the phase between two ports 8 µm apart, at 1550 nm
const sideSlabNg = once(async () => {
  const yc = 1.6, sc = { size: [12, 3.2], background: 'SiO2', pol: 'TE', structures: [{ type: 'box', center: [6, yc], size: [16, 0.22], n: 'Si' }],
    source: { center: [1.0, yc], normal: 'x', dir: '+', span: 2.6, port: 'in' }, ports: [{ name: 'in', center: [2, yc], normal: 'x', dir: '+', span: 2.6 }, { name: 'out', center: [10, yc], normal: 'x', dir: '+', span: 2.6 }],
    wavelength: { min: 1.53, max: 1.57, n: 5 }, grid: { cellsPerWavelength: 24 }, run: { decay: 1e-7, maxTime: 4000 } };
  const res = await runHeadless(sc, {}), A = res.A, G = res.G, ph = [];
  for (let f = 0; f < G.nf; f++) { const a = A.amps(0, f, 0), b = A.amps(1, f, 0); ph.push(Math.atan2(b.pi, b.pr) - Math.atan2(a.pi, a.pr)); }
  for (let f = 1; f < G.nf; f++) { while (ph[f] - ph[f - 1] > Math.PI) ph[f] -= 2 * Math.PI; while (ph[f] - ph[f - 1] < -Math.PI) ph[f] += 2 * Math.PI; }
  const k0 = Array.from(G.lam, l => 2 * Math.PI / l), c = 2;   // n_g = (1/L) dφ/dk0, the centre difference at 1550 nm
  return Math.abs((ph[c + 1] - ph[c - 1]) / (k0[c + 1] - k0[c - 1])) / 8;
});

// Worked Example 21.2's receiver: 0.9 A/W, 20 pA/√Hz over 35 GHz, 4 dB extinction, no ISI
function sensitivity(er, Id, shot, target) {
  const q = 1.602e-19, R = 0.9, Bn = 35e9, inz = 20e-12, n = 200, li = Array.from({ length: n }, (_, k) => k % 2);
  const sig = v => Math.sqrt(inz * inz * Bn + (shot ? 2 * q * (v + Id) * Bn : 0)), v = li.map(l => R * 2 * (l ? er : 1) / (er + 1));
  let a = -8, b = 0; for (let it = 0; it < 60; it++) { const m = (a + b) / 2, x = Math.pow(10, m); if (berOf(v.map(z => x * z), li, 2, sig) > target) a = m; else b = m; }
  return 10 * Math.log10(Math.pow(10, (a + b) / 2) * 1e3);
}
// Chapter 25's chirp-free transmitter: an EAM between −3 and −13 dB behind its 56 GHz RC pole, raised-cosine NRZ, PRBS7
function eamPenalty(BR, DL, spb = 64) {
  const bits = []; { let s = [1, 1, 1, 1, 1, 1, 1]; for (let k = 0; k < 127; k++) { bits.push(s[6]); s = [s[6] ^ s[5]].concat(s.slice(0, 6)); } }
  const dt = 1 / BR / spb, N = 127 * spb, kk = Math.max(2, Math.floor(0.3 * spb)), ker = []; let sm = 0;
  for (let j = 0; j < kk; j++) { const v = Math.sin(Math.PI * j / (kk - 1)); ker.push(v); sm += v; }
  const conv = new Float64Array(N);
  for (let k = 0; k < N; k++) { let acc = 0; for (let j = 0; j < kk; j++) acc += bits[Math.floor((((k - (j - (kk >> 1))) % N + N) % N) / spb)] * ker[j] / sm; conv[k] = acc; }
  const u = filterRecord(conv, new Float64Array(N), dt, pole(56.24e9))[0];
  const Er = u.map(v => Math.sqrt(Math.exp(Math.log(10) / 10 * (-13 + 10 * v)))), Ei = new Float64Array(N);
  const [fr, fi] = filterRecord(Er, Ei, dt, dispersion(DL, 1.55));
  return dispersionPenalty(Er, Ei, fr, fi, dt, BR, Float64Array.from(bits), spb, false, 8);
}
// Chapter 31.5's strip ring on 1000 dies: σW 2.1 nm, σt 1.4 nm, correlation 0.66
function ringMonteCarlo() {
  const net = circuitPreset('ring').build();
  const dip = (nt, a, b, n) => { const r = solve(nt, a, b, n), k = r.pins.indexOf('in'), m = r.pins.indexOf('through'); let bf = 0, bv = 9; for (let f = 0; f < r.nf; f++) { const o = 2 * ((f * r.np + m) * r.np + k), v = r.S[o] ** 2 + r.S[o + 1] ** 2; if (v < bv) { bv = v; bf = f; } } return r.lam[bf]; };
  const l0 = dip(net, 1.545, 1.555, 4001), ng = 4.184, rho = 0.66;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, gau = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const xs = [];
  for (let d = 0; d < 1000; d++) {
    const z1 = gau(), z2 = gau(), dW = 2.1 * z1, dt = 1.4 * (rho * z1 + Math.sqrt(1 - rho * rho) * z2), pred = l0 * (1.58e-3 * dW + 3.7e-3 * dt) / ng;
    xs.push(1000 * (dip(perturb(net, { dW, dt }), l0 + pred - 0.003, l0 + pred + 0.003, 601) - l0));
  }
  const mu = xs.reduce((a, b) => a + b, 0) / xs.length;
  return 3 * Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / xs.length);
}
// femwell in the Python worker (Pyodide): the Mode solver tab's own call
function femwellStrip() {
  return new Promise((res, rej) => {
    const w = new Worker(new URL('./pg-py-worker.js', import.meta.url), { type: 'module' }), lam = 1.55, tri = name => [lam - 0.01, lam, lam + 0.01].map(l => LIB[name].n(l));
    w.onmessage = e => { const m = e.data; if (m.type === 'status') setNote('Python: ' + m.text); else if (m.type === 'xsec') { w.terminate(); res(m.result); } else if (m.type === 'xsecerr' || m.type === 'error') { w.terminate(); rej(new Error(m.text)); } };
    w.onerror = e => { w.terminate(); rej(new Error(e.message || 'the Python worker failed')); };
    w.postMessage({ type: 'xsec', id: 1, args: { width: 0.5, t: 0.22, slab: 0, lam, n_core: tri('Si'), n_box: tri('SiO2'), n_clad: tri('SiO2'), modes: 2 } });
  });
}

// ---------------------------------------------------------------- the checks
// ref: the book's (or MEEP's) value; tol: the agreement asked for; fmt: decimals; where: the source, linked
const C = (group, name, ref, tol, unit, dec, where, href, run, slow) => ({ group, name, ref, tol, unit, dec, where, href, run, slow });
export const CHECKS = [
  C('2D FDTD', 'Straight waveguide: power arriving (1550 nm)', 100, 0.5, '%', 2, 'the source launches the guide’s own mode', null, async () => { const o = await fdtd('straight'); return 100 * at1550(o, o.T_total.out); }),
  C('2D FDTD', '90° bend, R = 1.5 µm: power reaching the output (1550 nm)', 96.6, 0.5, '%', 2, 'converged MEEP 2D run (the FDTD demo)', null, async () => { const o = await fdtd('bend'); return 100 * at1550(o, o.T_total.out); }),
  C('2D FDTD', 'Grating coupler: peak wavelength', 1550.6, 2.5, 'nm', 1, 'Lab 6, MEEP converged (Table L6.1)', 'labs/lab-06/', async () => (await gcRun()).gc.peak_nm),
  C('2D FDTD', 'Grating coupler: into the fibre at the peak', -2.68, 0.06, 'dB', 2, 'Lab 6, MEEP converged (Table L6.1)', 'labs/lab-06/', async () => (await gcRun()).gc.peak_dB),
  C('2D FDTD', 'Grating coupler: 1 dB bandwidth', 43.0, 1.0, 'nm', 1, 'Lab 6, MEEP converged (Table L6.1)', 'labs/lab-06/', async () => (await gcRun()).gc.bw_nm),
  C('2D FDTD', 'Grating coupler: directionality', 65.9, 1.0, '%', 1, 'Lab 6, MEEP converged (Table L6.1)', 'labs/lab-06/', async () => 100 * (await gcRun()).gc.directionality),
  C('2D FDTD', 'Grating coupler: overlap with the fibre', 83.5, 1.0, '%', 1, 'Lab 6, MEEP converged (Table L6.1)', 'labs/lab-06/', async () => 100 * (await gcRun()).gc.eta),
  C('2D FDTD', 'Subwavelength grating, 0.2 µm period: power passing (1550 nm)', 100, 1, '%', 1, 'Section 13.7: below the Bragg period nothing is reflected', 'part-3/ch13/', async () => { const o = await fdtd('swg'); return 100 * at1550(o, o.T_total.out); }),
  C('2D FDTD', 'Side view, silicon and oxide following n(λ): 220 nm slab TE0 group index', 3.70, 0.03, '', 3, 'Lab 1, Checkpoint C', 'labs/lab-01/', async () => sideSlabNg()),
  C('Circuits', '10 µm ring, κ² = 0.52 %, 2 dB/cm: resonance width', 11.7, 0.3, 'pm', 1, 'Table 12.1', 'part-3/ch12/', async () => 1e6 * (await ring121()).fwhm),
  C('Circuits', '10 µm ring, κ² = 0.52 %, 2 dB/cm: loaded Q', 132000, 3000, '', 0, 'Table 12.1', 'part-3/ch12/', async () => (await ring121()).Q),
  C('Circuits', '10 µm ring, κ² = 0.52 %, 2 dB/cm: extinction', 11.0, 0.3, 'dB', 1, 'Table 12.1', 'part-3/ch12/', async () => (await ring121()).depth),
  C('Circuits', 'Four-channel ring demultiplexer: channel spacing', 3.2, 0.05, 'nm', 2, 'Section 14.2', 'part-3/ch14/', async () => 1000 * (await demux()).fsr),
  C('Circuits', '1 mm SOA: small-signal gain', 13.0, 0.1, 'dB', 2, 'Worked Example 28.1', 'part-6/ch28/', async () => (await soa281()).G0),
  C('Circuits', '1 mm SOA: output power where the gain is 3 dB down', 8.7, 0.1, 'dBm', 2, 'Worked Example 28.1', 'part-6/ch28/', async () => (await soa281()).out),
  C('Circuits', '1 mm SOA: noise figure', 6.5, 0.1, 'dB', 2, 'Chapter 28, Section 28.3', 'part-6/ch28/', async () => (await soa281()).NF),
  C('Layout', 'Euler bend, 10 µm footprint, p = 0.5: length', 16.637, 0.001, 'µm', 3, 'Chapter 35', 'part-8/ch35/', async () => 10 * eulerUnit(0.5).length),
  C('Layout', 'Euler bend, 10 µm footprint, p = 0.5: tightest radius', 7.061, 0.001, 'µm', 3, 'Chapter 35', 'part-8/ch35/', async () => 10 * eulerUnit(0.5).rmin),
  C('Layout', 'Circuit presets drawn with no design-rule marker', CIRCUITS.length, 0, '', 0, 'every preset should lay out clean', 'part-8/ch36/', async () => (await layoutAll()).filter(x => !x.L.drc.length).length),
  C('Layout', 'Circuit presets whose every join LVS finds', CIRCUITS.length, 0, '', 0, 'layout versus schematic (Chapter 36)', 'part-8/ch36/', async () => (await layoutAll()).filter(x => !x.L.lvs.missing.length).length),
  C('Layout', 'Mach–Zehnder preset: drawn arm difference', 50.0, 0.01, 'µm', 3, 'the circuit’s ΔL', null, async () => { const a = (await layoutAll()).find(x => x.id === 'mzi').L.lvs.arms[0]; return Math.abs(a.drawn[0] - a.drawn[1]); }),
  C('Layout', 'Circuit presets written as GDS and read back: files with no design-rule marker', CIRCUITS.length, 0, '', 0, 'the file check of Open GDS', 'part-8/ch36/', async () => (await layoutAll()).filter(x => { const flat = { layers: new Map(), truncated: false }; gdsPolys(x.L).forEach(p => { const k = p.layer + '/' + p.datatype; if (!flat.layers.has(k)) flat.layers.set(k, []); flat.layers.get(k).push(p.points); }); return !checkGds(flat).drc.length; }).length),
  C('Variability', 'Phase error of two 100 µm arms from roughness', 0.09, 0.005, 'rad', 3, 'Section 38.4', 'part-9/ch38/', async () => armVariation({ paths: [[[[0, 0], [100, 0]]], [[[0, 10], [100, 10]]]], circuit: [100, 100] }).rough),
  C('Variability', 'Within-die phase error of 1 mm arms 100 µm apart', 0.31, 0.01, 'rad', 3, 'Section 38.4', 'part-9/ch38/', async () => armVariation({ paths: [[[[0, 0], [1000, 0]]], [[[0, 100], [1000, 100]]]], circuit: [1000, 1000] }).field),
  C('Links', 'Receiver sensitivity, thermal noise only (4 dB ER)', -11.7, 0.05, 'dBm', 2, 'Worked Example 21.2', 'part-5/ch21/', async () => sensitivity(Math.pow(10, 0.4), 0, false, 1e-12)),
  C('Links', 'Receiver sensitivity with shot noise and 10 nA dark current', -11.6, 0.05, 'dBm', 2, 'Worked Example 21.2', 'part-5/ch21/', async () => sensitivity(Math.pow(10, 0.4), 10e-9, true, 1e-12)),
  C('Links', 'Receiver sensitivity at the KP4 FEC threshold', -14.7, 0.05, 'dBm', 2, 'Worked Example 21.2', 'part-5/ch21/', async () => sensitivity(Math.pow(10, 0.4), 10e-9, true, 2.4e-4)),
  C('Links', 'Receiver sensitivity with a perfect extinction ratio', -15.3, 0.05, 'dBm', 2, 'Worked Example 21.2', 'part-5/ch21/', async () => sensitivity(1e9, 10e-9, true, 1e-12)),
  C('Links', 'Chirp-free EAM at 10 Gb/s: dispersion for a 1 dB penalty', 995, 10, 'ps/nm', 0, 'Worked Example 25.4', 'part-6/ch25/', async () => { let lo = 0, hi = 3000; for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; if (eamPenalty(10e9, m) < 1) lo = m; else hi = m; } return (lo + hi) / 2; }),
  C('Links', 'Chirp-free EAM at 50 Gb/s: penalty of 34 ps/nm', 0.71, 0.03, 'dB', 2, 'Worked Example 25.4', 'part-6/ch25/', async () => eamPenalty(50e9, 34)),
  C('Lasers', 'Chapter 24 laser at 50 mA: relaxation frequency', 4.7, 0.05, 'GHz', 2, 'Worked Example 25.1', 'part-6/ch25/', async () => (await fpDyn()).dyn.fr / 1e9),
  C('Lasers', 'Chapter 24 laser at 50 mA: 3 dB modulation bandwidth', 7.2, 0.1, 'GHz', 2, 'Worked Example 25.1', 'part-6/ch25/', async () => (await fpDyn()).dyn.f3 / 1e9),
  C('Lasers', 'Chapter 24 laser at 50 mA: K factor', 314, 3, 'ps', 0, 'Worked Example 25.1', 'part-6/ch25/', async () => (await fpDyn()).dyn.K * 1e12),
  C('Lasers', 'Chapter 24 laser at 50 mA: linewidth', 2.1, 0.05, 'MHz', 2, 'Worked Example 25.1', 'part-6/ch25/', async () => (await fpDyn()).dyn.linewidth / 1e6),
  C('Active devices', 'TiN heater over a rib guide: P_π', 25.6, 0.3, 'mW', 2, 'Table 18.1', 'part-5/ch18/', async () => (await heater()).Ppi),
  C('Active devices', 'TiN heater over a rib guide: 10–90 % rise', 16, 0.5, 'µs', 1, 'Table 18.1', 'part-5/ch18/', async () => { const r = await heater(); return (r.t90 - r.t10) * 1e6; }),
  C('Active devices', 'PN rib shifter, 2 × 10¹⁷ cm⁻³: V_πL at 2 V (Poisson; the book uses the depletion approximation)', 2.04, 0.07, 'V·cm', 2, 'Table 19.1', 'part-5/ch19/', pn2e17),
  C('Active devices', 'PN rib shifter, 5 × 10¹⁷ cm⁻³: V_πL at 2 V (Poisson; the book uses the depletion approximation)', 1.41, 0.05, 'V·cm', 2, 'Table 19.1', 'part-5/ch19/', pn5e17),
  C('Active devices', 'Ge photodiode, 15 × 4 µm: capacitance with 5 fF of parasitics', 22, 0.5, 'fF', 1, 'Worked Example 21.1', 'part-5/ch21/', async () => (await geDiode()).n.C * 1e15),
  C('Active devices', 'Ge photodiode, 15 × 4 µm: 3 dB bandwidth (RC and transit)', 48, 0.5, 'GHz', 1, 'Worked Example 21.1', 'part-5/ch21/', async () => (await geDiode()).n.f3 / 1e9),
  C('Active devices', 'Ge photodiode, Γ = 0.5: absorbed in 15 µm at 3000 cm⁻¹', 89.5, 0.1, '%', 1, 'Figure 21.1', 'part-5/ch21/', async () => 100 * (await geDiode()).half.absb),
  C('Active devices', 'Ge photodiode, Γ = 0.5: responsivity', 0.93, 0.005, 'A/W', 3, 'Worked Example 21.1', 'part-5/ch21/', async () => (await geDiode()).half.resp),
  C('Variability', 'Strip ring on 1000 dies: resonance spread (3σ)', 9.0, 0.5, 'nm', 2, 'Section 31.5', 'part-8/ch31/', async () => ringMonteCarlo()),
  C('Mode solver', '500 × 220 nm strip: TE0 effective index (femwell)', 2.446, 0.002, '', 4, 'Chapter 6', 'part-2/ch06/', async () => (await femwellRun()).neff[0], true),
  C('Mode solver', '500 × 220 nm strip: TE0 group index (femwell)', 4.18, 0.02, '', 3, 'Chapter 6', 'part-2/ch06/', async () => (await femwellRun()).ng[0], true)
];
const femwellRun = once(femwellStrip);

// ---------------------------------------------------------------- the page
let NOTE = null;
function setNote(t) { if (NOTE) NOTE.textContent = t; }
const fmt = (v, dec) => !isFinite(v) ? '–' : (+v.toFixed(dec)).toLocaleString('en', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace('-', '−');
export function init() {
  NOTE = $('ck-note');
  const tb = $('ck-table').tBodies[0];
  let group = '';
  CHECKS.forEach((c, i) => {
    if (c.group !== group) { group = c.group; const g = document.createElement('tr'); g.className = 'ck-g'; const th = document.createElement('th'); th.colSpan = 5; th.scope = 'colgroup'; th.textContent = group; g.appendChild(th); tb.appendChild(g); }
    const tr = document.createElement('tr'); tr.id = 'ck-' + i;
    const td = (t, cls) => { const e = document.createElement('td'); if (cls) e.className = cls; if (t instanceof Node) e.appendChild(t); else e.textContent = t; tr.appendChild(e); return e; };
    td(c.name + (c.slow ? ' (Python)' : ''));
    const ref = document.createElement('span'); ref.append(fmt(c.ref, c.dec) + (c.unit ? ' ' + c.unit : '') + ' · ');
    if (c.href) { const a = document.createElement('a'); a.href = BOOK + c.href; a.textContent = c.where; ref.appendChild(a); } else ref.append(c.where);
    td(ref); td('–', 'ck-val'); td('± ' + fmt(c.tol, c.dec) + (c.unit ? ' ' + c.unit : ''), 'ck-tol'); td('not run', 'ck-st');
    tb.appendChild(tr);
  });
  $('ck-run').addEventListener('click', () => runAll($('ck-slow').checked));
}
async function runAll(slow) {
  const btn = $('ck-run'); btn.disabled = true;
  let pass = 0, fail = 0, skip = 0; const t0 = performance.now();
  for (let i = 0; i < CHECKS.length; i++) {
    const c = CHECKS[i], tr = $('ck-' + i), val = tr.querySelector('.ck-val'), st = tr.querySelector('.ck-st');
    if (c.slow && !slow) { st.textContent = 'skipped'; st.className = 'ck-st ck-skip'; skip++; continue; }
    st.textContent = 'running…'; st.className = 'ck-st ck-run'; setNote('Running: ' + c.name);
    await new Promise(r => setTimeout(r, 20));
    const ts = performance.now();
    try {
      const v = await c.run(), ok = Math.abs(v - c.ref) <= c.tol + 1e-9;
      val.textContent = fmt(v, c.dec) + (c.unit ? ' ' + c.unit : '');
      st.textContent = (ok ? '✓ pass' : '✗ off by ' + fmt(v - c.ref, c.dec)) + ' · ' + ((performance.now() - ts) / 1000).toFixed(1) + ' s';
      st.className = 'ck-st ' + (ok ? 'ck-pass' : 'ck-fail'); if (ok) pass++; else fail++;
    } catch (e) { st.textContent = '✗ ' + e.message; st.className = 'ck-st ck-fail'; fail++; }
  }
  setNote(pass + ' passed, ' + fail + ' failed' + (skip ? ', ' + skip + ' skipped (Python)' : '') + ' in ' + ((performance.now() - t0) / 1000).toFixed(0) + ' s.');
  btn.disabled = false;
}
