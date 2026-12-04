// Photonics Playground: the Sweep tab. Steps one setting of the current set-up through a range, runs each to the end
// (runHeadless), and shows the power at the centre wavelength against the setting and a map of one port's spectrum.
import { presetById, defaultParams, stackOf } from './pg-presets.js';
import { runHeadless } from './pg-headless.js';
import { lineChart, heatMap } from './pg-chart.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, runs = [], busy = false, cancel = false, choices = [];

// the settings that can be swept: the device's own, the materials, and the grid resolution (for convergence)
function settings() {
  const st = ctx.state, out = [];
  if (!st.custom) {
    const pr = presetById(st.preset), vals = Object.assign(defaultParams(pr), st.p);
    pr.params.forEach(q => { if (!q.options) out.push({ id: 'p.' + q.k, label: q.label + (q.unit ? ' (' + q.unit + ')' : ''), min: q.min, max: q.max, step: q.step, value: vals[q.k], set: (s, v) => { s.p[q.k] = v; } }); });
    if (st.mat === 'stack') {
      const pf = stackOf(st.stack);
      out.push({ id: 'stack.t', label: 'core thickness (µm)', min: 0.1, max: 1, step: 0.005, value: pf.t, set: (s, v) => { s.stack.t = v; } });
      if (pf.slab > 0) out.push({ id: 'stack.slab', label: 'slab beside the rib (µm)', min: 0, max: pf.t - 0.01, step: 0.005, value: pf.slab, set: (s, v) => { s.stack.slab = v; } });
    } else {
      out.push({ id: 'core', label: 'core index', min: 1.5, max: 3.5, step: 0.001, value: st.core, set: (s, v) => { s.core = v; } });
      out.push({ id: 'clad', label: 'cladding index', min: 1, max: 2, step: 0.001, value: st.clad, set: (s, v) => { s.clad = v; } });
    }
  }
  out.push({ id: 'sim.N', label: 'cells per λ in the core (convergence)', min: 6, max: 40, step: 1, value: st.sim.N, set: (s, v) => { s.sim.N = v; } });
  return out;
}

export function refreshSweepControls() {
  if (!ctx) return;
  const sel = $('pg-sw-par'), prev = sel.value;
  choices = settings();
  sel.textContent = '';
  choices.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = c.label; sel.appendChild(o); });
  sel.value = choices.some(c => c.id === prev) ? prev : choices[0].id;
  pickDefaults(prev !== sel.value);
}
function pickDefaults(force) {
  const c = choices.find(x => x.id === $('pg-sw-par').value); if (!c) return;
  if (force || $('pg-sw-from').value === '') { $('pg-sw-from').value = c.min; $('pg-sw-to').value = c.max; }
  $('pg-sw-from').step = $('pg-sw-to').step = c.step;
}

async function runSweep() {
  if (busy) { cancel = true; return; }
  const c = choices.find(x => x.id === $('pg-sw-par').value);
  let a = +$('pg-sw-from').value, b = +$('pg-sw-to').value, n = Math.round(+$('pg-sw-n').value);
  if (!c || !isFinite(a) || !isFinite(b) || !(n >= 2 && n <= 41)) { ctx.toast('Choose a setting, a range and 2 to 41 runs.'); return; }
  ctx.pauseMain();
  busy = true; cancel = false; runs = []; $('pg-sw-run').textContent = 'Stop';
  const label = c.label, t0 = performance.now();
  for (let i = 0; i < n && !cancel; i++) {
    let v = a + (b - a) * i / (n - 1);
    if (c.step >= 1) v = Math.round(v); else v = +v.toFixed(6);
    const s = JSON.parse(JSON.stringify(ctx.state)); c.set(s, v);
    let res;
    try {
      res = await runHeadless(ctx.makeScene(s), { engine: s.sim.engine, isCancelled: () => cancel,
        onProgress: p => { $('pg-sw-status').textContent = 'Run ' + (i + 1) + ' of ' + n + ' (' + label + ' = ' + v + '): ' + Math.round(p.fs) + ' fs, energy down ' + p.db.toFixed(0) + ' dB'; } });
    } catch (e) { $('pg-sw-status').textContent = 'Run ' + (i + 1) + ' failed: ' + e.message; break; }
    if (res.why === 'cancelled') break;
    runs.push({ v, res });
    draw();
  }
  busy = false; $('pg-sw-run').textContent = 'Run the sweep';
  const s = ((performance.now() - t0) / 1000).toFixed(1);
  $('pg-sw-status').textContent = runs.length ? runs.length + ' runs in ' + s + ' s' + (cancel ? ' (stopped)' : '') + (runs.some(r => r.res.why === 'time') ? '; some reached the time limit before decaying' : '') + '.' : 'No runs finished.';
}

// series as in the main spectrum: per port (and mode), or the total power, and the reflection
function seriesOf(res) {
  const sp = res.sp, tot = ctx.state.spec === 'total', out = [];
  if (!sp.ok) return out;
  sp.ports.forEach(p => {
    if (p.isSource) out.push({ name: 'reflected (' + p.name + ')', y: tot ? sp.Rtot : sp.R });
    else if (tot || !p.T.length) out.push({ name: p.name, y: p.Ttot });   // a line that only counts power: its flux
    else p.T.forEach((t, q) => out.push({ name: p.T.length > 1 ? p.name + ', mode ' + q : p.name, y: t }));
  });
  return out;
}

export function draw() {
  if (!ctx) return;
  const c = choices.find(x => x.id === $('pg-sw-par').value) || { label: 'setting' };
  const hint = (id, t) => { const el = $(id).parentElement; if (t) el.dataset.empty = t; else delete el.dataset.empty; };
  if (!runs.length) {
    lineChart($('pg-sw-line'), $('pg-sw-ltip'), $('pg-sw-legend'), null); heatMap($('pg-sw-map'), $('pg-sw-mtip'), null);
    hint('pg-sw-line', busy ? 'The first run is under way…' : 'Choose a setting and its range above, then press Run the sweep: the power into every port at λ0 appears here, one point per run.');
    hint('pg-sw-map', busy ? '' : 'Each run’s whole spectrum, stacked into a map of wavelength against the setting.');
    return;
  }
  hint('pg-sw-line', ''); hint('pg-sw-map', '');
  const first = runs[0].res, G = first.G, fc = nearest(G.lam, G.lc), names = seriesOf(first).map(s => s.name);
  const db = ctx.state.db, tf = v => db ? 10 * Math.log10(Math.max(1e-7, Math.abs(v))) : v;
  const series = names.map((nm, k) => ({ name: nm, color: css('--s' + (k % 8 + 1)), y: runs.map(r => { const s = seriesOf(r.res).find(x => x.name === nm); return s ? tf(s.y[nearest(r.res.G.lam, r.res.G.lc)]) : null; }) }));
  $('pg-sw-line-h').textContent = 'Power at λ0 = ' + (1000 * G.lam[fc]).toFixed(1) + ' nm' + (db ? ' (dB)' : '');
  lineChart($('pg-sw-line'), $('pg-sw-ltip'), $('pg-sw-legend'), { x: runs.map(r => r.v), series, xlabel: c.label, xname: c.label.replace(/ \(.*\)$/, ''), ymin: db ? null : 0, ymax: db ? null : 1.05, fmt: v => db ? v.toFixed(2) + ' dB' : (100 * v).toFixed(1) + ' %' });
  // the map of one series
  const ps = $('pg-sw-port'), prev = ps.value; ps.textContent = '';
  names.forEach(nm => { const o = document.createElement('option'); o.value = nm; o.textContent = nm; ps.appendChild(o); });
  ps.value = names.includes(prev) ? prev : names[Math.min(1, names.length - 1)];
  const nf = G.nf, z = new Float64Array(runs.length * nf);
  runs.forEach((r, i) => { const s = seriesOf(r.res).find(x => x.name === ps.value); for (let f = 0; f < nf; f++) z[i * nf + f] = s && r.res.G.nf === nf ? tf(s.y[f]) : NaN; });
  let zmin = db ? -30 : 0, zmax = db ? 0 : 1;
  if (!db) { let m = 0; z.forEach(v => { if (isFinite(v)) m = Math.max(m, v); }); zmax = Math.max(0.05, Math.min(1.05, m)); }
  heatMap($('pg-sw-map'), $('pg-sw-mtip'), { x: Array.from(G.lam, l => 1000 * l), y: runs.map(r => r.v), z, zmin, zmax, xlabel: 'wavelength (nm)', xname: 'λ', ylabel: c.label, yname: c.label.replace(/ \(.*\)$/, ''), zname: ps.value, zfmt: v => db ? v.toFixed(1) + ' dB' : (100 * v).toFixed(0) + ' %' });
}
const nearest = (lam, l) => { let b = 0; for (let f = 1; f < lam.length; f++) if (Math.abs(lam[f] - l) < Math.abs(lam[b] - l)) b = f; return b; };

function csv() {
  if (!runs.length) { ctx.toast('Run a sweep first.'); return; }
  const c = choices.find(x => x.id === $('pg-sw-par').value) || { label: 'setting' }, names = seriesOf(runs[0].res).map(s => s.name);
  const lines = ['"' + c.label + '",wavelength_nm,' + names.map(n => '"' + n + '"').join(',')];
  runs.forEach(r => { const ser = seriesOf(r.res); for (let f = 0; f < r.res.G.nf; f++) lines.push(r.v + ',' + (1000 * r.res.G.lam[f]).toFixed(3) + ',' + names.map(nm => { const s = ser.find(x => x.name === nm); return s && isFinite(s.y[f]) ? s.y[f].toPrecision(6) : ''; }).join(',')); });
  ctx.saveFile('sweep.csv', lines.join('\n') + '\n', 'text/csv');
}

export function initSweep(context) {
  ctx = context;
  $('pg-sw-par').addEventListener('change', () => pickDefaults(true));
  $('pg-sw-run').addEventListener('click', runSweep);
  $('pg-sw-csv').addEventListener('click', csv);
  $('pg-sw-port').addEventListener('change', draw);
  refreshSweepControls();
}
export function sweepBusy() { return busy; }
