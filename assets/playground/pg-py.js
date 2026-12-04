// Photonics Playground: the page side of Python. Starts the Pyodide worker when first needed, runs the Mode solver
// (femwell) tab and the Python tab, and answers the worker's requests: FDTD runs go through runHeadless on this page,
// so Python gets the GPU engine.
import { PLATFORMS, LIB, platformIndices, slab3 } from './pg-materials.js';
import { runHeadless, plainResult } from './pg-headless.js';
import { LABS, labPage, LAB_BASE } from './pg-labs.js';
import { currentNet } from './pg-circtab.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, worker = null, nextId = 1, execDone = null, xsecWait = new Map(), lastX = null, shown = 0, curLab = null;

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./pg-py-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = onMsg;
  worker.onerror = e => { out('The Python worker failed: ' + (e.message || 'see the browser console'), 'err'); xsStatus('Python could not start: ' + (e.message || 'see the browser console')); finishExec(); xsecWait.forEach(w => w.rej(new Error('Python could not start'))); xsecWait.clear(); };
  return worker;
}

function onMsg(e) {
  const m = e.data;
  if (m.type === 'status') { xsStatus(m.text); out(m.text, 'sys'); }
  else if (m.type === 'out') out(m.text);
  else if (m.type === 'err') out(m.text, 'err');
  else if (m.type === 'image') img(m.b64);
  else if (m.type === 'file') file(m.name, m.data);
  else if (m.type === 'done') finishExec();
  else if (m.type === 'error') { out(m.text, 'err'); finishExec(); }
  else if (m.type === 'xsec' || m.type === 'xsecerr') { const w = xsecWait.get(m.id); if (w) { xsecWait.delete(m.id); if (m.type === 'xsec') w.res(m); else w.rej(new Error(m.text)); } }
  else if (m.type === 'ask') answer(m);
}

// the worker's questions: run a scene on this page's engine, or hand over the scene that is set up now
async function answer(m) {
  try {
    let result;
    if (m.kind === 'run') {
      ctx.pauseMain();
      const t0 = performance.now();
      const res = await runHeadless(m.payload.scene, { engine: m.payload.engine === 'cpu' ? 'cpu' : ctx.state.sim.engine,
        onProgress: p => { $('pg-py-run').textContent = 'FDTD: ' + Math.round(p.fs) + ' fs'; } });
      result = plainResult(res);
      out('FDTD run: ' + res.G.nx + ' × ' + res.G.ny + ' cells, ' + res.steps.toLocaleString('en') + ' steps on the ' + (res.engine === 'gpu' ? 'GPU' : 'CPU') + ' in ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s' + (res.why === 'time' ? ' (stopped at the time limit)' : ''), 'sys');
      $('pg-py-run').textContent = 'Running…';
    } else if (m.kind === 'scene') result = ctx.makeScene(ctx.state);
    else if (m.kind === 'circuit') result = currentNet();
    worker.postMessage({ type: 'reply', id: m.id, result });
  } catch (err) { worker.postMessage({ type: 'reply', id: m.id, error: String(err.message || err) }); }
}

// ---------------------------------------------------------------- the Python tab
const EXAMPLES = [
  { name: 'A first FDTD run from Python', code: `import playground as pg

# a 90° bend of radius 1.5 µm, run by the page's FDTD (on your GPU if it has WebGPU)
scene = pg.preset('bend', R=1.5)
res = await pg.run(scene)

i = len(res['lam_nm']) // 2
print(f"at {res['lam_nm'][i]:.1f} nm the bend passes {100*res['T_total']['out'][i]:.1f} % of the power,")
print(f"{100*res['T']['out:0'][i]:.1f} % in the fundamental mode and {100*res['T']['out:1'][i]:.1f} % in the second")
` },
  { name: 'Sweep a directional coupler', code: `import numpy as np, matplotlib.pyplot as plt
import playground as pg

lengths = np.arange(0, 21, 2.5)
cross = []
for L in lengths:
    res = await pg.run(pg.preset('dc', gap=0.2, Lc=float(L), points=11))
    i = len(res['lam_nm']) // 2
    cross.append(res['T']['cross'][i])
    print(f'Lc = {L:5.1f} µm   cross port {100*cross[-1]:5.1f} %')

plt.plot(lengths, np.array(cross) * 100, 'o-')
plt.xlabel('coupling length (µm)'); plt.ylabel('power in the cross port (%)')
plt.title('2D directional coupler, 200 nm gap, 1550 nm')
plt.show()
` },
  { name: 'femwell: modes of a silicon strip', code: `import numpy as np, matplotlib.pyplot as plt
import playground as pg

# 500 x 220 nm silicon strip in oxide, 1550 nm (Chapter 6: TE0 2.446, n_g 4.18)
m = pg.waveguide(width=0.5, t=0.22, lam=1.55, modes=2)
for i, (n, te, ng) in enumerate(zip(m['neff'], m['te'], m['ng'])):
    print(f'mode {i}: n_eff {n:.4f}   TE share {100*te:3.0f} %   n_g {ng:.3f}')

nx, ny = m['raster']
plt.imshow(np.array(m['fields'][0]).reshape(ny, nx), origin='lower', extent=m['extent'], cmap='Blues')
plt.gca().add_patch(plt.Rectangle((-0.25, 0), 0.5, 0.22, fill=False, color='k', lw=0.8))
plt.xlabel('x (µm)'); plt.ylabel('y (µm)'); plt.title('power flow of the fundamental mode')
plt.show()
` },
  { name: 'femwell: n_eff against width', code: `import numpy as np, matplotlib.pyplot as plt
import playground as pg

widths = np.arange(0.3, 0.81, 0.1)
n0, n1 = [], []
for w in widths:
    m = pg.waveguide(width=float(w), t=0.22, lam=1.55, modes=3, ng=False, fine=0.03)
    te = [n for n, f in zip(m['neff'], m['te']) if f > 0.5]
    n0.append(te[0] if te else np.nan); n1.append(te[1] if len(te) > 1 else np.nan)
    print(f'w = {w:.2f} µm   TE0 {n0[-1]:.4f}   TE1 {n1[-1]:.4f}')

plt.plot(widths, n0, 'o-', label='TE0'); plt.plot(widths, n1, 's-', label='TE1')
plt.axhline(1.444, color='gray', lw=0.8); plt.legend()
plt.xlabel('width (µm)'); plt.ylabel('n_eff'); plt.title('220 nm SOI strips at 1550 nm')
plt.show()
` },
  { name: 'Active devices: detector length against bandwidth', code: `import numpy as np, matplotlib.pyplot as plt
import playground as pg

# Chapter 21's germanium photodiode, as the Active devices tab solves it: the mode of the germanium-loaded guide gives
# the share of its absorption in the germanium (Γ); Section 21.3 then gives responsivity and bandwidth for any length
L = np.linspace(2, 60, 59)
fig, (a, b) = plt.subplots(2, 1, sharex=True, figsize=(6, 5.5))
for d in (0.3, 0.5, 0.8):                      # the intrinsic germanium's thickness, µm
    r = pg.active('pd', w=4, d=d)              # one mode solve per thickness
    nums = [pg.photodiode(r, float(l)) for l in L]
    a.plot(L, [n['resp'] for n in nums], label=f'{d} µm i-Ge (Γ = {r["Gamma"]:.2f})')
    b.plot(L, [n['f3'] / 1e9 for n in nums])
    n15 = pg.photodiode(r, 15)
    print(f"d = {d} µm: at 15 µm {n15['resp']:.3f} A/W, {n15['C'] * 1e15:.1f} fF, RC {n15['fRC'] / 1e9:.0f} GHz, transit {n15['ft'] / 1e9:.0f} GHz, together {n15['f3'] / 1e9:.1f} GHz")
a.set_ylabel('responsivity (A/W)'); a.legend()
b.set_ylabel('3 dB bandwidth (GHz)'); b.set_xlabel('germanium length (µm)')
a.set_title('Ge photodiode, 4 µm wide, 70 Ω load')
plt.show()
` },
  { name: 'Circuits: tune a Mach–Zehnder with its heater', code: `import numpy as np, matplotlib.pyplot as plt
import playground as pg

# the Circuits tab's Mach–Zehnder with a TiN heater on one arm (P_π from the Active devices tab)
net = pg.circuit('tmzi')
heater = pg.part(net, 'h')
print(heater['data']['name'], '  P_π =', heater['data']['Ppi'], 'mW')
for P in (0, 12.75, 25.5, 51):
    heater['params']['drive'] = P              # mW
    s = pg.spectrum(net, 1.53, 1.57, 801)
    plt.plot(s['lam_nm'], 10 * np.log10(s['T']['out']), label=f'{P} mW')
plt.ylim(-40, 0); plt.legend(title='heater power')
plt.xlabel('wavelength (nm)'); plt.ylabel('power at out (dB)'); plt.title('a heater-tuned Mach–Zehnder: 2 P_π moves it one FSR')
plt.show()
` },
  { name: 'Your own scene, written by hand', code: `import matplotlib.pyplot as plt
import playground as pg

# a ring of radius 2 µm, 150 nm from a straight bus (2D indices: 2.848 core, 1.444 oxide)
R, gap, w = 2.0, 0.15, 0.5
yb = 1.2; yc = yb + w + gap + R
scene = {
    'size': [10, yc + R + 1.5], 'background': 1.444,
    'structures': [
        {'type': 'box', 'center': [5, yb], 'size': [12, w], 'n': 2.848},
        {'type': 'ring', 'center': [5, yc], 'radius': R, 'width': w, 'n': 2.848},
    ],
    'source': {'center': [0.6, yb], 'normal': 'x', 'dir': '+', 'span': 1.8, 'port': 'in'},
    'ports': [{'name': 'in', 'center': [1.2, yb], 'normal': 'x', 'dir': '-', 'span': 1.8},
              {'name': 'through', 'center': [9, yb], 'normal': 'x', 'dir': '+', 'span': 1.8}],
    'wavelength': {'min': 1.5, 'max': 1.6, 'n': 301}, 'grid': {'cellsPerWavelength': 16},
    'run': {'decay': 1e-5, 'maxTime': 8000},
}
res = await pg.run(scene)
plt.plot(res['lam_nm'], res['T']['through'])
plt.xlabel('wavelength (nm)'); plt.ylabel('through port'); plt.title(f'ring, R = {R} µm, gap = {gap} µm')
plt.show()
` }
];

function out(text, cls) {
  const el = $('pg-py-out'), line = document.createElement('div');
  if (cls) line.className = cls;
  line.textContent = text; el.appendChild(line); el.scrollTop = el.scrollHeight;
}
function img(b64) {
  const el = $('pg-py-out'), im = document.createElement('img');
  im.alt = 'A figure drawn by the Python code (figure ' + (++shown) + ')'; im.src = 'data:image/png;base64,' + b64;
  el.appendChild(im); el.scrollTop = el.scrollHeight;
}
// a file the lab wrote (its GDS, its figure): a link that saves it (kept for the page's life, as the output keeps it)
function file(name, data) {
  const el = $('pg-py-out'), line = document.createElement('div'), a = document.createElement('a'), url = URL.createObjectURL(new Blob([data]));
  line.className = 'sys';
  a.href = url; a.download = name; a.textContent = name;
  line.append('Wrote ', a, ' (' + (data.byteLength < 1e4 ? data.byteLength + ' bytes' : Math.round(data.byteLength / 1024).toLocaleString('en') + ' kB') + '): click to save it.');
  el.appendChild(line); el.scrollTop = el.scrollHeight;
}
function finishExec() { const b = $('pg-py-run'); b.disabled = false; b.textContent = 'Run (Ctrl+Enter)'; if (execDone) { execDone(); execDone = null; } }
function runCode() {
  const b = $('pg-py-run'); if (b.disabled) return;
  const code = $('pg-py-code').value, lab = curLab && LABS.find(l => l.n === curLab);
  try { localStorage.setItem('pg-py-code', code); localStorage.setItem('pg-py-lab', lab ? String(lab.n) : ''); } catch (e) { /* private mode */ }
  out('▶ run' + (lab ? ' ' + lab.file : ''), 'sys');
  b.disabled = true; b.textContent = 'Running…';
  const msg = { type: 'exec', id: nextId++, code };
  if (lab) msg.lab = { file: lab.file, data: lab.data || [], files: lab.files || [], fem: !!lab.fem, base: LAB_BASE };
  new Promise(res => { execDone = res; getWorker().postMessage(msg); });
}

// ---------------------------------------------------------------- the Hands-On Labs in the Python tab
// a lab's own script opens in the editor; Run runs it as from its folder, so it prints its checkpoints and its figure
// appears in the output (pg-py-worker.js). Labs that need tools without a browser build point to the nearest tab.
function labNote(lab) {
  const el = $('pg-py-lab'); el.textContent = '';
  if (!lab) { el.hidden = true; return; }
  el.hidden = false;
  const a = (href, text, dl) => { const x = document.createElement('a'); x.href = href; x.textContent = text; if (dl) x.setAttribute('download', ''); return x; };
  const code = t => Object.assign(document.createElement('code'), { textContent: t });
  el.append('Lab ' + lab.n + ' · ' + lab.title + ': ' + (lab.note ? 'the lab’s script with ' + lab.note : 'the lab’s own script') + ', run here as ', code(lab.file),
    lab.data || lab.files ? ' with ' + [...(lab.files || []), ...(lab.data ? ['its data files in data/'] : [])].join(' and ') + ' beside it' : '',
    '. Press Run: it prints each checkpoint, and its figure appears below. Read along on the ', a(labPage(lab.n), 'lab page'), ', or download ');
  if (lab.orig) el.append(...(lab.browserOnly ? [] : [a(LAB_BASE + lab.file, 'this version', true), ' or ']), a(LAB_BASE + lab.orig, 'the lab’s own script', true), ' (', code(lab.orig), ')');
  else el.append(a(LAB_BASE + lab.file, 'the script', true));
  el.append(' to run it on your computer.');
}
function setLab(n) { curLab = n; labNote(n ? LABS.find(l => l.n === n) : null); }
export async function openLab(n) {
  const lab = LABS.find(l => l.n === +n);
  if (!lab) { out('There is no Lab ' + n + '.', 'err'); return false; }
  if (!lab.file) {
    out('Lab ' + lab.n + ' (' + lab.title + ') needs ' + lab.local + ', so it runs on your computer, not in the browser; the ' + lab.tabName + ' tab comes closest here.', 'sys');
    return false;
  }
  try {
    const r = await fetch(LAB_BASE + lab.file); if (!r.ok) throw new Error(r.status + ' ' + r.statusText);
    $('pg-py-code').value = await r.text(); $('pg-py-code').scrollTop = 0;
  } catch (e) { out('Could not load ' + lab.file + ': ' + e.message, 'err'); return false; }
  setLab(lab.n); $('pg-py-ex').value = 'lab:' + lab.n;
  try { localStorage.setItem('pg-py-code', $('pg-py-code').value); localStorage.setItem('pg-py-lab', String(lab.n)); } catch (e) { /* private mode */ }
  out('Loaded Lab ' + lab.n + ', ' + lab.file + '. Press Run (the first run starts Python, which takes a little while).', 'sys');
  return true;
}
function restart() {
  if (worker) worker.terminate();
  worker = null; xsecWait.forEach(w => w.rej(new Error('Python was restarted'))); xsecWait.clear();
  finishExec(); out('Python was restarted.', 'sys');
}

// ---------------------------------------------------------------- the Mode solver tab (femwell cross-sections)
function xsStatus(t) { const el = $('pg-xs-status'); if (el) el.textContent = t; }
function fillPlatform() {
  const p = PLATFORMS.find(x => x.id === $('pg-xs-pf').value) || PLATFORMS[0];
  $('pg-xs-t').value = p.t; $('pg-xs-s').value = p.slab;
}
async function solve() {
  const p = PLATFORMS.find(x => x.id === $('pg-xs-pf').value) || PLATFORMS[0];
  const w = +$('pg-xs-w').value, t = +$('pg-xs-t').value, slab = Math.min(+$('pg-xs-s').value, t - 0.005), lam = +$('pg-xs-l').value / 1000, modes = Math.round(+$('pg-xs-m').value);
  if (!(w > 0.05 && t > 0.03 && lam > 0.3 && modes >= 1 && modes <= 6)) { ctx.toast('Check the width, thickness, wavelength and number of modes.'); return; }
  const tri = name => [lam - 0.01, lam, lam + 0.01].map(l => LIB[name].n(l));
  const btn = $('pg-xs-run'); btn.disabled = true;
  const id = nextId++, t0 = performance.now();
  try {
    const m = await new Promise((res, rej) => { xsecWait.set(id, { res, rej }); getWorker().postMessage({ type: 'xsec', id, args: { width: w, t, slab: Math.max(0, slab), lam, n_core: tri(p.core), n_box: tri(p.box), n_clad: tri(p.clad), modes } }); });
    lastX = { r: m.result, w, t, slab: Math.max(0, slab), lam, p, sel: 0 };
    xsStatus(m.result.neff.length + ' guided mode' + (m.result.neff.length === 1 ? '' : 's') + ' in ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s (' + m.result.elements.toLocaleString('en') + ' triangles, second-order elements).');
    table(); drawField();
  } catch (e) { xsStatus('femwell failed: ' + e.message); }
  btn.disabled = false;
}
function table() {
  const tb = $('pg-xs-table').tBodies[0]; tb.textContent = '';
  if (!lastX) return;
  const r = lastX.r;
  r.neff.forEach((n, i) => {
    const tr = document.createElement('tr'), c0 = document.createElement('td'), b = document.createElement('button');
    b.type = 'button'; b.className = 'pg-btn pg-small'; b.textContent = (r.te[i] > 0.5 ? 'TE' : 'TM') + '-like ' + i; b.setAttribute('aria-pressed', i === lastX.sel ? 'true' : 'false');
    b.addEventListener('click', () => { lastX.sel = i; table(); drawField(); });
    c0.appendChild(b); tr.appendChild(c0);
    [n.toFixed(4), (100 * r.te[i]).toFixed(0) + ' %', r.ng[i] ? r.ng[i].toFixed(3) : '–'].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  // the same guide in the 2D model: the effective-index method (core slab index, region beside it, E across the width)
  const pf = Object.assign({}, lastX.p, { t: lastX.t, slab: lastX.slab }), ix = platformIndices(pf, lastX.lam);
  const eim = slab3(ix.side, ix.core, ix.side, lastX.w, lastX.lam, 'TM', 0), fem = r.neff.find((n, i) => r.te[i] > 0.5);
  $('pg-xs-cmp').textContent = isFinite(eim) && fem
    ? 'The model of the 2D FDTD tab (the effective-index method) puts this guide’s TE-like mode at n_eff = ' + eim.toFixed(4) + ', ' + Math.abs(100 * (eim / fem - 1)).toFixed(1) + ' % ' + (eim > fem ? 'above' : 'below') + ' femwell’s ' + fem.toFixed(4) + ': the price of flattening the guide to 2D.'
    : '';
}
function drawField() {
  const cv = $('pg-xs-field'), r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  if (!lastX || !lastX.r.fields.length) { cv.parentElement.dataset.empty = 'Press Solve with femwell: the chosen mode’s power flow across the waveguide appears here. The first solve loads Python and femwell into the page, which takes a little while.'; return; }
  delete cv.parentElement.dataset.empty;
  const X = lastX, f = X.r.fields[X.sel], [nx, ny] = X.r.raster, [x0, x1, y0, y1] = X.r.extent;
  let mx = 0; for (let k = 0; k < f.length; k++) mx = Math.max(mx, f[k]);
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const stops = dark ? [[18, 25, 41], [16, 66, 129], [42, 120, 214], [109, 167, 236], [205, 226, 251]] : [[248, 250, 253], [158, 197, 244], [85, 152, 231], [37, 106, 191], [13, 54, 107]];
  const im = g.createImageData(nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const t = Math.max(0, f[j * nx + i] / (mx || 1)), u = t * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(u)), q = u - k, o = 4 * ((ny - 1 - j) * nx + i);
    for (let c = 0; c < 3; c++) im.data[o + c] = Math.round(stops[k][c] + (stops[k + 1][c] - stops[k][c]) * q);
    im.data[o + 3] = 255;
  }
  const off = document.createElement('canvas'); off.width = nx; off.height = ny; off.getContext('2d').putImageData(im, 0, 0);
  // show the part around the core: the solved region is much larger than the mode
  const vx0 = Math.max(x0, -X.w / 2 - 0.9), vx1 = Math.min(x1, X.w / 2 + 0.9), vy0 = Math.max(y0, -0.8), vy1 = Math.min(y1, X.t + 0.8);
  const sx = (vx0 - x0) / (x1 - x0) * nx, sw = (vx1 - vx0) / (x1 - x0) * nx, sy = (y1 - vy1) / (y1 - y0) * ny, sh = (vy1 - vy0) / (y1 - y0) * ny;
  const pad = 30, sc = Math.min((r.width - 2 * pad) / (vx1 - vx0), (r.height - 2 * pad) / (vy1 - vy0)), bw = (vx1 - vx0) * sc, bh = (vy1 - vy0) * sc, ox = (r.width - bw) / 2, oy = (r.height - bh) / 2;
  g.imageSmoothingEnabled = true; g.drawImage(off, sx, sy, sw, sh, ox, oy, bw, bh);
  const PX = x => ox + (x - vx0) * sc, PY = y => oy + bh - (y - vy0) * sc;
  g.save(); g.beginPath(); g.rect(ox, oy, bw, bh); g.clip();
  g.strokeStyle = css('--ink'); g.lineWidth = 1;
  g.strokeRect(PX(-X.w / 2), PY(X.t), X.w * sc, X.t * sc);
  if (X.slab > 0) { g.beginPath(); g.moveTo(PX(x0), PY(X.slab)); g.lineTo(PX(-X.w / 2), PY(X.slab)); g.moveTo(PX(X.w / 2), PY(X.slab)); g.lineTo(PX(x1), PY(X.slab)); g.stroke(); }
  g.setLineDash([3, 3]); g.beginPath(); g.moveTo(PX(x0), PY(0)); g.lineTo(PX(x1), PY(0)); g.stroke(); g.setLineDash([]);
  g.restore();
  g.fillStyle = css('--muted'); g.font = '11px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText('box', ox + 4, PY(0) + 4); g.fillText(LIB[X.p.clad].name.split(' (')[0] + ' above', ox + 4, oy + 4);
  g.textAlign = 'right'; g.fillText('0.5 µm', ox + bw, oy + bh + 7);
  g.strokeStyle = css('--muted'); g.lineWidth = 2; g.beginPath(); g.moveTo(ox + bw - 0.5 * sc, oy + bh + 4); g.lineTo(ox + bw, oy + bh + 4); g.stroke(); g.lineWidth = 1;
  $('pg-xs-fh').textContent = 'Power flow of mode ' + X.sel + ' (n_eff ' + X.r.neff[X.sel].toFixed(4) + ')';
}

// another tab's waveguide (the Layout tab's cross-section): set the Mode solver to it and solve
export function solveWaveguide({ platform = 'soi', w, t, slab }) {
  const pf = $('pg-xs-pf'); if (PLATFORMS.some(p => p.id === platform)) pf.value = platform;
  fillPlatform();
  if (w > 0) $('pg-xs-w').value = (+w).toFixed(3);
  if (t > 0) $('pg-xs-t').value = (+t).toFixed(3);
  if (slab >= 0 && slab != null) $('pg-xs-s').value = (+slab).toFixed(3);
  return solve();
}

// the Python editor for a project file: its code and its lab
export function pyState() { return { code: $('pg-py-code').value, lab: curLab }; }
export function setPyState(o) {
  if (!o || typeof o.code !== 'string') return;
  $('pg-py-code').value = o.code; setLab(LABS.some(l => l.n === o.lab && l.file) ? o.lab : null);
  $('pg-py-ex').value = curLab ? 'lab:' + curLab : 'ex:0';
  try { localStorage.setItem('pg-py-code', o.code); localStorage.setItem('pg-py-lab', curLab ? String(curLab) : ''); } catch (e) { /* private mode */ }
}

export function initPy(context) {
  ctx = context;
  $('pg-xs-cmp').textContent = 'Each mode’s effective index, its share of TE and its group index appear in the table once the cross-section is solved.';
  const ex = $('pg-py-ex'), group = label => { const g = document.createElement('optgroup'); g.label = label; ex.appendChild(g); return g; };
  const gEx = group('Examples'), gLab = group('Hands-On Labs (their own scripts)');
  EXAMPLES.forEach((e, i) => { const o = document.createElement('option'); o.value = 'ex:' + i; o.textContent = e.name; gEx.appendChild(o); });
  LABS.forEach(l => {
    const o = document.createElement('option'); o.value = 'lab:' + l.n;
    o.textContent = 'Lab ' + l.n + ' · ' + l.title + (l.file ? '' : ' (needs ' + l.local.split(',')[0] + ': run it locally)');
    o.disabled = !l.file; gLab.appendChild(o);
  });
  let saved = null, savedLab = null; try { saved = localStorage.getItem('pg-py-code'); savedLab = +localStorage.getItem('pg-py-lab') || null; } catch (e) { /* private mode */ }
  $('pg-py-code').value = saved || EXAMPLES[0].code;
  if (saved && savedLab && LABS.some(l => l.n === savedLab && l.file)) { setLab(savedLab); ex.value = 'lab:' + savedLab; } else ex.value = 'ex:0';
  ex.addEventListener('change', () => {
    const [kind, v] = ex.value.split(':');
    if (kind === 'lab') openLab(+v);
    else { $('pg-py-code').value = EXAMPLES[+v].code; setLab(null); }
  });
  $('pg-py-run').addEventListener('click', runCode);
  $('pg-py-restart').addEventListener('click', restart);
  $('pg-py-code').addEventListener('keydown', ev => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); runCode(); }
    else if (ev.key === 'Tab' && !ev.shiftKey) { ev.preventDefault(); const ta = ev.target, s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); }
  });
  out('Python starts when you first run something here or use the Mode solver tab.', 'sys');
  const pf = $('pg-xs-pf');
  PLATFORMS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; pf.appendChild(o); });
  pf.addEventListener('change', fillPlatform); fillPlatform();
  $('pg-xs-run').addEventListener('click', solve);
}
export function redrawPy() { drawField(); }
