// Photonics Playground: run a scene to the end without drawing, for sweeps and for Python. One run at a time; the GPU
// engine when there is one, else the CPU (yielding between batches so the page stays responsive).
import { buildGrid, CpuEngine, Analyzer, stepTable, hzEnergy, C_UM_FS } from './pg-core.js';
import { GpuEngine, MAX_STEPS } from './pg-gpu.js';

let queue = Promise.resolve();

export function runHeadless(scene, opts) {
  const job = queue.then(() => run(scene, opts || {}));
  queue = job.catch(() => {});
  return job;
}

async function run(scene, { engine = 'auto', onProgress, isCancelled } = {}) {
  const G = buildGrid(scene);
  let E = null;
  if (engine !== 'cpu' && navigator.gpu) { try { E = await GpuEngine.create(G); } catch (e) { E = null; } }
  if (!E) E = new CpuEngine(G);
  const A = new Analyzer(G), decay = scene.run && scene.run.decay || 1e-5, maxT = (scene.run && scene.run.maxTime || 5000) * C_UM_FS / G.d;   // fs -> cell units
  let n = 0, eMax = 0, low = 0, why = 'decayed', last = performance.now();
  const k = E.kind === 'gpu' ? Math.min(MAX_STEPS, 2000) : Math.max(20, Math.min(400, Math.round(4e6 / (G.nx * G.ny))));
  try {
    for (;;) {
      if (isCancelled && isCancelled()) { why = 'cancelled'; break; }
      const T = stepTable(G, n, k);
      const r = await E.run(T.tab, k, T.steps.length, { hz: true });
      A.add(r.rec, T.steps); n += k;
      const e = hzEnergy(G, E.fields().hz);
      if (!(e < 1e30)) { why = 'unstable'; break; }
      eMax = Math.max(eMax, e);
      if (G.cw) { if (n * G.dt > G.ramp * 4) { why = 'cw'; break; } }
      else if (n * G.dt > G.tEnd && e < decay * eMax) { if (++low >= 2) break; } else low = 0;
      if (n * G.dt > maxT) { why = 'time'; break; }
      if (onProgress && performance.now() - last > 150) { last = performance.now(); onProgress({ steps: n, fs: n * G.dt * G.d / C_UM_FS, db: eMax > 0 ? -10 * Math.log10(Math.max(e, 1e-300) / eMax) : 0 }); }
      if (E.kind === 'cpu') await new Promise(res => setTimeout(res, 0));
    }
  } finally { E.dispose(); }
  return { G, sp: A.spectra(), why, steps: n, engine: E.kind };
}

// the spectra as plain numbers: wavelengths in nm, and per port (and mode) the power in the mode and in total
export function plainResult(res) {
  const { G, sp } = res, out = { lam_nm: Array.from(G.lam, l => +(1000 * l).toFixed(4)), T: {}, T_total: {}, R: Array.from(sp.R), R_total: Array.from(sp.Rtot), stopped: res.why, steps: res.steps, engine: res.engine };
  sp.ports.forEach(p => {
    if (p.isSource) return;
    p.T.forEach((t, q) => { out.T[p.T.length > 1 ? p.name + ':' + q : p.name] = Array.from(t, v => isFinite(v) ? v : null); });
    out.T_total[p.name] = Array.from(p.Ttot);
  });
  return out;
}
