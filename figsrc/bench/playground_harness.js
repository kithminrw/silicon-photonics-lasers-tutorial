// The Photonics Playground's 3D FDTD on Liu & Poon's benchmark layouts (GDSFactory's generic PDK cells, as their
// pipeline reads them). The scene comes from the playground's own GDS import (pg-gds.js: each waveguide end found on
// the layout's edge, run on through the absorbing layers, a port 0.45 µm beyond it); the run is the 3D tab's loop:
// a normalization run of the input guide alone, then the device, until the field energy has decayed by decayDb.
// Results are POSTed to /__save/<device>_k<k>.json: serve the repository's root with a server that writes such a POST's
// body to a file (Section 34.7's runs wrote them to figsrc/bench/playground), and open
// /figsrc/bench/playground_harness.html?run=coupler:3,mmi2x2:5 (device:k, the cell 220/k nm) in a browser with WebGPU.
// device:k:m steps only the lower half under a mirror plane at the core's mid-height (build3D's mirrorZ; the stack here is
// symmetric, oxide above and below). &tag=x saves to chk-<device>-<k>-x.json instead (checks that must not replace a
// result; chk-<device>-<k>m-x.json with the mirror), &log=name.txt names the log file.
// The crossing's tapers sit on a 150 nm slab (layer 2/0) drawn only around its centre (build3D's localSlab); the
// splitter-rotator has a silicon nitride top cladding (index 2.0 from the core's foot up, oxide below) and is fed TM0
// (the TM source of pg-3d.js), as in the paper's scripts. That source's profile is separable (a slab TM profile times
// a lateral one), and about 7 % of its power radiates within the first few um; tmref:k measures the share that stays
// guided, on a straight 0.542 um guide like the splitter-rotator's input under the same cladding (ports 5 and 15 um on),
// so that its results can be divided by it.
import { build3D, buildRef3D, stepTable3D, Analyzer3D, energy3D, C_UM_FS } from '/assets/playground/pg-3d.js';
import { Gpu3D, MAX_STEPS_3D } from '/assets/playground/pg-3d-gpu.js';
import { parseGds, flatten, sceneFromLayers } from '/assets/playground/pg-gds.js';

const GDS = { coupler: 'gds/coupler.gds', mmi2x2: 'gds/mmi2x2_with_sbend.gds', mode_converter: 'gds/mode_converter.gds', ring: 'gds/ring.gds',
  crossing: 'gds/crossing.gds', psr: 'gds/polarization_splitter_rotator.gds' };
// per device: the slab's thickness (on layer 2/0 only), the top cladding's index, the source's polarisation
const DEV = { crossing: { slab: 0.15 }, psr: { nTop: 2.0, pol: 'TM' }, tmref: { nTop: 2.0, pol: 'TM' } };
// workgroups 32 nodes long in x (the fastest index in memory): 5-10 % faster than the 3D tab's 8 x 8 x 4 on this GPU
Gpu3D.wg = [32, 4, 2];
// the log also goes to /__save/harness_log.txt (at most every 30 s), so a run in a headless browser can be followed
let logSaved = 0;
const QS = new URLSearchParams(location.search), LOGNAME = QS.get('log') || 'harness_log.txt', TAG = QS.get('tag') || '';
const saveLog = () => { logSaved = performance.now(); return fetch('/__save/' + LOGNAME, { method: 'POST', body: document.getElementById('log').textContent }).catch(() => {}); };
const log = t => { const el = document.getElementById('log'); el.textContent += t + '\n'; console.log(t); if (performance.now() - logSaved > 30000) saveLog(); };

export async function sceneOf(device, o) {
  if (device === 'tmref') return { size: [17, 4], background: o.nTop, wavelength: { min: o.lmin, max: o.lmax, n: o.nf },
    structures: [{ type: 'box', n: o.nCore, center: [8.5, 2], size: [26, 0.542] }],
    source: { center: [0.3, 2], normal: 'x', dir: '+', span: 2.342, port: 'near', pol: o.pol },
    ports: [{ name: 'near', center: [0.55, 2], normal: 'x', dir: '-', span: 2.342 }, { name: 'mid', center: [5.55, 2], normal: 'x', dir: '+', span: 2.342 },
            { name: 'far', center: [15.55, 2], normal: 'x', dir: '+', span: 2.342 }] };
  const buf = await (await fetch(GDS[device])).arrayBuffer(), lib = parseGds(buf);
  const top = [...lib.cells.keys()][0], flat = flatten(lib, top);
  const r = sceneFromLayers(flat, '1/0', Object.assign({ core: o.nCore, background: o.nTop || o.nClad, margin: o.margin }, o.slab ? { slabKey: '2/0', slab: o.nCore } : {}));
  r.scene.wavelength = { min: o.lmin, max: o.lmax, n: o.nf };
  if (o.pol) r.scene.source.pol = o.pol;
  // the mode converter's narrow guide ends inside the layout's box (o1 at x = -14.14, o4 at 34.14, y = 6.76), so the
  // import finds only the wide guide's ends. As in the paper's pipeline, run the narrow guide on 10 um past each end
  // (still inside the region), put ports o1 and o4 0.45 um beyond the device's ends like the others, and launch at o1
  if (device === 'mode_converter') {
    const x0 = -25, y0 = -0.6, m = o.margin, sx = x => +(x - x0 + m).toFixed(4), y = +(6.76 - y0 + m).toFixed(4);
    r.scene.structures.push({ type: 'box', n: o.nCore, center: [sx(-19.14), y], size: [10.01, 0.5] }, { type: 'box', n: o.nCore, center: [sx(39.14), y], size: [10.01, 0.5] });
    r.scene.ports.push({ name: 'o1', center: [+(sx(-14.14) - 0.45).toFixed(4), y], normal: 'x', dir: '-', span: 2.3 },
                       { name: 'o4', center: [+(sx(34.14) + 0.45).toFixed(4), y], normal: 'x', dir: '+', span: 2.3 });
    r.scene.source = { center: [+(sx(-14.14) - 0.7).toFixed(4), y], normal: 'x', dir: '+', span: 2.3, port: 'o1' };
  }
  return r.scene;
}

async function loop(G, A, o, label) {
  const E = await Gpu3D.create(G), dec = Math.pow(10, -o.decayDb / 10), tMax = o.maxPs * 1000;
  let n = 0, eMax = 0, low = 0, k = Math.max(4, Math.min(200, Math.round(4e7 / G.N))), why = '', gpuMs = 0, lastLog = 0;
  try {
    for (;;) {
      const tb = performance.now(), T = stepTable3D(G, n, k), r = await E.run(T.tab, k, T.steps.length, { slices: true, vol: false }), dtb = performance.now() - tb;
      A.add(r.rec, T.steps); n += k; gpuMs += dtb;
      k = Math.max(4, Math.min(MAX_STEPS_3D, Math.round(k * Math.min(2, 250 / Math.max(1, dtb)))));
      // the energy watched: H_z across the core layer (quasi-TE light), or |E|^2 in the last port's cross-section (a TM
      // source, whose H_z is small at mid-height)
      const sl = E.slices(), e = G.src.tm ? sl.side.reduce((a, v) => a + v, 0) : energy3D(G, sl.top); eMax = Math.max(eMax, e);
      const fs = n * G.dt * G.d / C_UM_FS, past = n * G.dt > G.tEnd;
      if (past && e < dec * eMax) low++; else low = 0;
      if (performance.now() - lastLog > 15000) { lastLog = performance.now(); log(`  ${label}: ${Math.round(fs)} fs, ${n} steps, energy down ${(eMax > 0 && e > 0 ? -10 * Math.log10(e / eMax) : 0).toFixed(0)} dB, ${(G.N * n / (gpuMs / 1000) / 1e9).toFixed(2)} Gcells/s`); }
      if (low >= 2) { why = 'decayed'; break; }
      if (fs >= tMax) { why = 'time'; break; }
    }
  } finally { E.dispose(); }
  return { n, why, gpu_s: gpuMs / 1000, fs: n * G.dt * G.d / C_UM_FS };
}

// one case: device at k cells across the 220 nm core (d = 0.22 / k µm)
export async function runCase(device, k, opts) {
  const o = Object.assign({ nCore: 3.4729, nClad: 1.4425, t: 0.22, below: 1.0, above: 1.0, margin: 1.0, lmin: 1.54, lmax: 1.56, nf: 41,
    decayDb: 50, maxPs: 8, maxCells: 1.7e8, mirror: false, save: true }, DEV[device] || {}, opts || {});
  const t0 = performance.now(), scene = await sceneOf(device, o), d = o.t / k;
  const st = { nCore: o.nCore, nBox: o.nClad, nClad: o.nTop || o.nClad, t: o.t, slab: o.slab || 0, below: o.below, above: o.above };
  const G = build3D(scene, st, { d0: d, P: 10, nf: o.nf, maxCells: o.maxCells, mirrorZ: o.mirror, localSlab: !!o.slab }), Gr = buildRef3D(G);
  const cpw = 1.55 / o.nCore / G.d;
  log(`${device}, k = ${k}: d = ${(1000 * G.d).toFixed(1)} nm (${cpw.toFixed(1)} cells per wavelength in Si), grid ${G.nx} × ${G.ny} × ${G.nz} = ${(G.N / 1e6).toFixed(1)} M cells`);
  const A = new Analyzer3D(G), Ar = Gr ? new Analyzer3D(Gr) : null;
  const ref = Gr ? await loop(Gr, Ar, o, 'normalization') : null;
  const dev = await loop(G, A, o, 'device');
  const sp = A.spectra(Ar);
  const i0 = sp.lam.reduce((b, l, i) => Math.abs(l - 1.55) < Math.abs(sp.lam[b] - 1.55) ? i : b, 0);
  const out = { device, k, d_um: G.d, cells_per_wavelength: cpw, grid: [G.nx, G.ny, G.nz], cells: G.N, mirror: G.mz, opts: o,
    ports_geo: scene.ports, source: scene.source, size_um: scene.size, ref, dev, wall_s: (performance.now() - t0) / 1000,
    speed_cells_per_s: G.N * dev.n / dev.gpu_s, lam_um: Array.from(sp.lam), R: Array.from(sp.R),
    ports: sp.ports.map(p => ({ name: p.name, isSource: p.isSource, T: Array.from(p.T), Tmode: Array.from(p.Tmode), TmodeP: Array.from(p.TmodeP),
      T1550: p.T[i0], Tmode1550: p.Tmode[i0], TmodeP1550: p.TmodeP[i0] })) };
  log(`  done in ${out.wall_s.toFixed(0)} s (${dev.why}): ` + out.ports.map(p => `${p.name} T ${p.T1550.toFixed(4)} (fundamental ${p.Tmode1550.toFixed(4)})`).join(', '));
  if (o.save) {
    const r = await fetch(TAG ? `/__save/chk-${device}-${k}${o.mirror ? 'm' : ''}-${TAG}.json` : `/__save/${device}_k${k}.json`, { method: 'POST', body: JSON.stringify(out) });
    log('  saved: ' + r.status);
    await saveLog();
  }
  return out;
}

// a queue from the page's query: ?run=coupler:3,mmi2x2:3
export async function runQueue(list, opts) {
  for (const item of list) {
    const [dev, k, flag] = item.split(':');
    // the ring as the paper ran it: 0.2 nm steps across the band, 6.40 ps whatever the decay
    // &maxps=, &decaydb=, &lmin=, &lmax= (µm) and &nf= override a run's length, shut-off and spectrum, e.g. a ring run to full
    // ring-down (issue 3 of JPPhotonics/fdtd-pipeline: the paper's 6.4 ps leaves a few % of the ring's energy)
    const QO = {}; [['maxps', 'maxPs'], ['decaydb', 'decayDb'], ['lmin', 'lmin'], ['lmax', 'lmax'], ['nf', 'nf']].forEach(([q, k]) => { if (QS.get(q) != null) QO[k] = +QS.get(q); });
    const o = Object.assign(dev === 'ring' ? { nf: 101, maxPs: 6.4, decayDb: 300 } : {}, opts || {}, flag === 'm' ? { mirror: true } : {}, QO);
    try { await runCase(dev, +k, o); } catch (e) { log(`${item} failed: ${e.message}`); await fetch(`/__save/${dev}_k${k}.error.json`, { method: 'POST', body: JSON.stringify({ error: String(e && e.message || e) }) }); }
  }
  log('queue finished');
  await saveLog();
  await fetch('/__save/done-' + LOGNAME.replace(/\.txt$/, '') + '.json', { method: 'POST', body: JSON.stringify({ list, at: new Date().toISOString() }) });
}
// the engine's speed on one case for a workgroup shape: steps / s and cell updates / s over n steps after a warm-up
export async function speed(device, k, wg, n = 600, opts) {
  const o = Object.assign({ nCore: 3.4729, nClad: 1.4425, t: 0.22, below: 1.0, above: 1.0, margin: 1.0, lmin: 1.54, lmax: 1.56, nf: 41, maxCells: 1.7e8, mirror: false }, DEV[device] || {}, opts || {});
  const scene = await sceneOf(device, o), st = { nCore: o.nCore, nBox: o.nClad, nClad: o.nTop || o.nClad, t: o.t, slab: o.slab || 0, below: o.below, above: o.above };
  const G = build3D(scene, st, { d0: o.t / k, P: 10, nf: o.nf, maxCells: o.maxCells, mirrorZ: o.mirror, localSlab: !!o.slab });
  const keep = Gpu3D.wg; Gpu3D.wg = wg;
  const E = await Gpu3D.create(G); Gpu3D.wg = keep;
  try {
    const go = async (n0, m) => { for (let s = 0; s < m; s += 100) { const T = stepTable3D(G, n0 + s, 100); await E.run(T.tab, 100, T.steps.length, null); } };
    await go(0, 100);
    const t0 = performance.now(); await go(100, n); const sec = (performance.now() - t0) / 1000;
    return { wg, cells: G.N, steps_per_s: n / sec, gcells: G.N * n / sec / 1e9 };
  } finally { E.dispose(); }
}
window.bench = { runCase, runQueue, sceneOf, speed };
const q = QS.get('run');
if (q) runQueue(q.split(','));
