// Photonics Playground: the Inverse design tab. Pick a starting point (a template or the FDTD tab's device), place the
// design region (drag it on the picture), say what the device should do (goals: the power into a port's mode at a
// wavelength), and let the adjoint optimization (pg-inverse.js) shape the region. The picture shows the density and the
// field as it goes; the result can go to the FDTD tab (as polygons, to check it and run it in 3D) or out as GDS.
import { optimize, densityPolygons, layoutPolygons } from './pg-inverse.js';
import { buildGrid } from './pg-core.js';
import { presetById, defaultParams } from './pg-presets.js';
import { lineChart, LUT_MAG } from './pg-chart.js';
import { writeGds } from './pg-gds.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const fmtPct = v => !isFinite(v) ? '–' : (100 * v >= 10 ? (100 * v).toFixed(1) : (100 * v).toFixed(2)) + ' %';
const r3 = v => Math.round(v * 1000) / 1000;
let ctx = null, busy = false, cancel = false, TPL = 'bend', S = null, last = null, result = null, hist = [], showField = true, base = null, drag = null;

// ---------------------------------------------------------------- templates: input and output guides around an empty
// design region, ports, a source, and the goals that say what the region should do
const box = (x0, x1, yc, w, n) => ({ type: 'box', center: [r3((x0 + x1) / 2), yc], size: [r3(x1 - x0), w], n });
const vbox = (xc, y0, y1, w, n) => ({ type: 'box', center: [xc, r3((y0 + y1) / 2)], size: [w, r3(y1 - y0)], n });
const src = (x, y) => ({ center: [x, y], normal: 'x', dir: '+', span: 1.6, port: 'in' });
const port = (name, x, y, normal, dir, span, modes) => Object.assign({ name, center: [x, y], normal, dir, span }, modes ? { modes } : {});
const TEMPLATES = [
  { id: 'bend', name: '90° bend in 2 × 2 µm', build: (c, b) => ({
    scene: { size: [5, 5], background: b, structures: [box(-1, 1.5, 2.5, 0.5, c), vbox(2.5, 3.5, 6, 0.5, c)], source: src(0.5, 2.5),
      ports: [port('in', 1.0, 2.5, 'x', '-', 1.6), port('out', 2.5, 4.2, 'y', '+', 1.6)] },
    box: [1.5, 1.5, 3.5, 3.5], goals: [{ port: 'out', mode: 0, lam: 1.55, weight: 1 }], symmetry: 'none', band: [1.5, 1.6],
    about: 'Turn the light through 90° inside 2 × 2 µm. The tightest circular bend that fits (1 µm radius) puts 81 % into the output guide’s fundamental mode in this model (88 % counting every mode); let the optimizer find a better shape.' }) },
  { id: 'mode', name: 'Mode converter: TE0 in, TE1 out', build: (c, b) => ({
    scene: { size: [6, 4], background: b, structures: [box(-1, 1.5, 2, 0.5, c), box(4.5, 7, 2, 1.0, c)], source: src(0.5, 2),
      ports: [port('in', 1.0, 2, 'x', '-', 1.6), port('out', 5.2, 2, 'x', '+', 2.0, 2)] },
    box: [1.5, 1, 4.5, 3], goals: [{ port: 'out', mode: 1, lam: 1.55, weight: 1 }], symmetry: 'none', band: [1.5, 1.6],
    about: 'Turn the fundamental mode of a 0.5 µm guide into the first odd mode of a 1 µm guide, as mode-division multiplexing needs.' }) },
  { id: 'split', name: '1 × 2 splitter, 50 : 50', build: (c, b) => ({
    scene: { size: [6, 5], background: b, structures: [box(-1, 1.5, 2.5, 0.5, c), box(4, 7, 3.3, 0.5, c), box(4, 7, 1.7, 0.5, c)], source: src(0.5, 2.5),
      ports: [port('in', 1.0, 2.5, 'x', '-', 1.6), port('upper', 5.0, 3.3, 'x', '+', 1.4), port('lower', 5.0, 1.7, 'x', '+', 1.4)] },
    box: [1.5, 1.25, 4, 3.75], goals: [{ port: 'upper', mode: 0, lam: 1.55, weight: 1 }, { port: 'lower', mode: 0, lam: 1.55, weight: 1 }], symmetry: 'y', band: [1.5, 1.6],
    about: 'Split the power evenly into two guides 1.6 µm apart in 2.5 × 2.5 µm; the region is kept mirror-symmetric, so the split stays even.' }) },
  { id: 'wdm', name: 'Wavelength splitter: 1310 / 1550 nm', build: (c, b) => ({
    scene: { size: [7, 5], background: b, structures: [box(-1, 1.5, 2.5, 0.5, c), box(5, 8, 3.3, 0.5, c), box(5, 8, 1.7, 0.5, c)], source: src(0.5, 2.5),
      ports: [port('in', 1.0, 2.5, 'x', '-', 1.6), port('o1310', 6.0, 3.3, 'x', '+', 1.4), port('o1550', 6.0, 1.7, 'x', '+', 1.4)] },
    box: [1.5, 1.0, 5, 4], goals: [{ port: 'o1310', mode: 0, lam: 1.31, weight: 1 }, { port: 'o1550', mode: 0, lam: 1.55, weight: 1 }], symmetry: 'none', band: [1.25, 1.65],
    about: 'Send 1310 nm to the upper guide and 1550 nm to the lower one: the two bands of a datacom transceiver. (The 2D model keeps the indices constant across the band.)' }) },
  { id: 'gc', name: 'Grating coupler: the teeth for a fibre (side view)', build: gcTemplate },
  { id: 'current', name: 'The device in the 2D FDTD tab', build: null }
];
// the 2D FDTD tab's grating coupler (Lab 6's: 220 nm silicon, 70 nm etch, 2 µm of buried oxide, a fibre at 8°) with its
// etch layer opened over the 30 periods: the optimizer decides, column by column, where the silicon stays. The fibre's
// beam comes down where the uniform grating couples best, and the goal is the power it puts into the waveguide's mode,
// which by reciprocity is the chip-to-fibre efficiency the FDTD tab reports. The uniform grating is the first guess.
function gcTemplate() {
  const pr = presetById('gc'), p = defaultParams(pr), sc = pr.build(p, null, 1.444), g = sc.gc, nSi = 3.476, nOx = 1.444;
  const film = sc.structures[2], ys = r3(film.center[1] - film.size[1] / 2), yt = r3(film.center[1] + film.size[1] / 2), y1 = r3(yt - p.etch), Lx = sc.size[0];
  const rect = (x0, x1, y0, y1b) => box(x0, x1, r3((y0 + y1b) / 2), r3(y1b - y0), nSi), up = sc.ports.find(o => o.name === 'up');
  const structures = [sc.structures[0], sc.structures[1], rect(-1, g.xg, ys, yt), rect(g.xg, r3(g.xg + g.L), ys, y1), rect(r3(g.xg + g.L), Lx + 1, ys, yt)];
  const xf = r3(g.xg + 4.26), x0 = r3(up.center[0] - up.span / 2), x1 = r3(up.center[0] + up.span / 2);
  return {
    scene: Object.assign({}, sc, { structures }), box: [g.xg, y1, r3(g.xg + g.L), yt], goals: [{ port: 'in', mode: 0, lam: 1.55, weight: 1 }],
    symmetry: 'none', band: [1.45, 1.65], nHi: nSi, nLo: nOx, columns: true, N: 24, mf: 100, initDefault: 'layout',
    beam: { y: r3(yt + 0.7), x0, x1, xc: xf, w0: 5.2, angle: g.angle, nc: nOx, port: 'up' },
    initFn: x => { const t = x - g.xg; if (t < 0 || t > g.L) return 1; const u = t / p.per - Math.floor(t / p.per); return u < p.ff ? 1 : 0; },   // the uniform grating's teeth
    about: 'A grating coupler seen from the side, as in the 2D FDTD tab and Lab 6: the optimizer places the teeth in its 70 nm etch layer, column by column, so the result is still one shallow etch. The fibre’s beam comes down where the uniform grating couples best (4.26 µm in, at 8°), and the goal is the power it puts into the waveguide, which by reciprocity is the coupling from chip to fibre. It starts from the uniform grating (−2.7 dB); 40 iterations reach about −2.4 dB with the fibre where it is, and the 2D FDTD tab, which also slides the fibre to its best place, then reads −2.2 dB, beating the apodised grating (−2.3 dB). A long run: about 6 minutes on a laptop’s graphics card.'
  };
}

// ---------------------------------------------------------------- the set-up
function fresh(id) {
  const st = ctx.state, t = TEMPLATES.find(x => x.id === id);
  if (t.build) { const b = t.build(+st.core, +st.clad); return Object.assign({ nHi: +st.core, nLo: +st.clad }, b); }   // a template may set its own indices
  // the FDTD tab's device: a 2 × 2 µm region in its middle, the first output port as the goal
  const sc = ctx.makeScene(st), geo = { size: sc.size, background: sc.background, structures: sc.structures, source: sc.source, ports: sc.ports, materials: sc.materials };
  const [Lx, Ly] = sc.size, sp = sc.source && sc.source.port, out = sc.ports.find(p => p.name !== sp) || sc.ports[0], lc = (st.sim.lmin + st.sim.lmax) / 2;
  // the indices of the region: the scene's own (a layer stack names them core and side)
  const mats = sc.materials || {}, mn = k => mats[k] && +mats[k].n;
  const nHi = mn('core') || Math.max(...sc.structures.map(s => +s.n || 0), +st.core), nLo = typeof sc.background === 'number' ? sc.background : mn(sc.background) || +st.clad;
  return { scene: geo, box: [r3(Lx / 2 - 1), r3(Ly / 2 - 1), r3(Lx / 2 + 1), r3(Ly / 2 + 1)], goals: [{ port: out.name, mode: 0, lam: +lc.toFixed(3), weight: 1 }], symmetry: 'none', band: [st.sim.lmin, st.sim.lmax], nHi, nLo,
    about: 'The current device with a design region in its middle: move and resize the region on the picture, and choose the goals.' };
}
function sceneFor(s) {
  const N = +$('pg-inv-n').value || 14;
  return Object.assign({}, s.scene, { wavelength: { min: s.band[0], max: s.band[1], n: 3 }, grid: { cellsPerWavelength: N }, pml: 12, courant: 0.5, run: { decay: 1e-5, maxTime: 5000 } });
}
function setTemplate(id) {
  TPL = id; S = fresh(id); last = null; result = null; hist = [];
  $('pg-inv-about').textContent = S.about; $('pg-inv-sym').value = S.symmetry;
  $('pg-inv-n').value = S.N || 14; $('pg-inv-init').value = S.initDefault || 'grey'; if (S.mf) $('pg-inv-mf').value = S.mf; $('pg-inv-sym').disabled = !!S.columns;
  rebase(); fillBox(); fillGoals(); draw(); drawChart(); fillTable(); status('');
}
// the fixed layout on the grid, for the picture
function rebase() {
  try { const G = buildGrid(sceneFor(S)); base = { G, img: epsImage(G) }; } catch (e) { base = null; status(e.message); }
}
function epsImage(G) {
  const nx = G.nx, ny = G.ny, W = G.W, c = document.createElement('canvas'); c.width = nx; c.height = ny;
  const g = c.getContext('2d'), im = g.createImageData(nx, ny); let lo = Infinity, hi = -Infinity;
  for (let p = 0; p < G.NN; p++) { lo = Math.min(lo, G.epsCY[p]); hi = Math.max(hi, G.epsCY[p]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const f = (G.epsCY[j * W + i] - lo) / (hi - lo || 1), o = 4 * ((ny - 1 - j) * nx + i), v = Math.round(18 + 200 * f); im.data[o] = v; im.data[o + 1] = Math.round(v * 1.02); im.data[o + 2] = Math.min(255, Math.round(v * 1.1 + 10)); im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
function fillBox() { ['x0', 'y0', 'x1', 'y1'].forEach((k, i) => { $('pg-inv-' + k).value = S.box[i]; }); }
function readBox() { const v = ['x0', 'y0', 'x1', 'y1'].map(k => +$('pg-inv-' + k).value); if (v.every(isFinite) && v[2] > v[0] + 0.2 && v[3] > v[1] + 0.2) { S.box = v; result = null; last = null; draw(); } else fillBox(); }

// goals: a row per goal
function fillGoals() {
  const tb = $('pg-inv-goals').tBodies[0]; tb.textContent = '';
  S.goals.forEach((g, k) => {
    const tr = document.createElement('tr'), cell = el => { const td = document.createElement('td'); td.appendChild(el); tr.appendChild(td); };
    const ps = document.createElement('select'); ps.setAttribute('aria-label', 'Goal ' + (k + 1) + ': port');
    const sp = S.beam ? null : S.scene.source && S.scene.source.port;   // with a beam, the waveguide's port is the goal
    S.scene.ports.filter(p => p.name !== sp && !p.flux).forEach(p => { const o = document.createElement('option'); o.value = p.name; o.textContent = p.name; ps.appendChild(o); });
    ps.value = g.port; ps.addEventListener('change', () => { g.port = ps.value; fillGoals(); });
    const pt = S.scene.ports.find(p => p.name === g.port), nm = Math.max(1, (pt && pt.modes) | 0 || 1);
    const ms = document.createElement('select'); ms.setAttribute('aria-label', 'Goal ' + (k + 1) + ': mode');
    for (let q = 0; q < Math.max(nm, 2); q++) { const o = document.createElement('option'); o.value = q; o.textContent = q === 0 ? 'TE0' : 'TE' + q; ms.appendChild(o); }
    ms.value = g.mode; ms.addEventListener('change', () => { g.mode = +ms.value; if (pt && (pt.modes | 0) <= g.mode) pt.modes = g.mode + 1; });
    const ls = document.createElement('input'); ls.type = 'number'; ls.step = 1; ls.min = 1000; ls.max = 2000; ls.value = Math.round(g.lam * 1000); ls.setAttribute('aria-label', 'Goal ' + (k + 1) + ': wavelength in nm');
    ls.addEventListener('change', () => { const v = +ls.value / 1000; if (v > 0.9 && v < 2.1) { g.lam = v; S.band = [Math.min(S.band[0], v - 0.02), Math.max(S.band[1], v + 0.02)]; } else ls.value = Math.round(g.lam * 1000); });
    const ws = document.createElement('input'); ws.type = 'number'; ws.step = 0.1; ws.min = 0; ws.value = g.weight; ws.setAttribute('aria-label', 'Goal ' + (k + 1) + ': weight');
    ws.addEventListener('change', () => { g.weight = Math.max(0, +ws.value || 0); });
    const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'pg-btn pg-small-btn'; rm.textContent = 'remove'; rm.disabled = S.goals.length < 2;
    rm.addEventListener('click', () => { S.goals.splice(k, 1); fillGoals(); });
    [ps, ms, ls, ws, rm].forEach(cell); tb.appendChild(tr);
  });
}

// ---------------------------------------------------------------- the run
async function run() {
  if (busy) { cancel = true; return; }
  if (!S) return;
  ctx.pauseMain(); busy = true; cancel = false; setBtn(); hist = []; result = null; last = null;
  const t0 = performance.now(), sc = sceneFor(S);
  const ini = $('pg-inv-init').value;
  const cfg = { scene: sc, box: S.box, nLo: S.nLo, nHi: S.nHi, goals: S.goals.map(g => Object.assign({}, g)), iters: +$('pg-inv-it').value || 40, minFeature: (+$('pg-inv-mf').value || 100) / 1000,
    symmetry: $('pg-inv-sym').value, init: ini === 'layout' && S.initFn ? S.initFn : ini, isCancelled: () => cancel, columns: !!S.columns, beam: S.beam || null };
  status('Measuring the adjoint constants (a few short runs)…');
  try {
    result = await optimize(cfg, info => {
      if (info.phase === 'calibrate') return;
      last = info; hist.push({ F: info.F, T: info.T });
      const s = ((performance.now() - t0) / 1000).toFixed(0);
      status('Iteration ' + (info.it + 1) + ' of ' + info.iters + ' · weakest goal ' + fmtPct(info.F) + ' · sharpness β = ' + info.beta + ' · ' + s + ' s');
      $('pg-inv-bar').style.width = (100 * (info.it + 1) / info.iters).toFixed(1) + '%';
      draw(); drawChart(); fillTable();
    });
    last = Object.assign({}, last || {}, { rho: result.rho, nx: result.nx, ny: result.ny, hz: result.hz, G: result.G, box: result.box });
    status('Done in ' + ((performance.now() - t0) / 1000).toFixed(0) + ' s on the ' + (result.engine === 'gpu' ? 'graphics card' : 'CPU') + '. The binary design (every cell core or cladding): ' + S.goals.map((g, k) => g.port + ' ' + fmtPct(result.final.T[k])).join(', ') + '.');
  } catch (e) { status(e.message === 'cancelled' ? 'Stopped.' : 'The optimization stopped: ' + e.message); }
  busy = false; setBtn(); draw(); drawChart(); fillTable();
  $('pg-inv-open').disabled = $('pg-inv-gds').disabled = !result;
}
function setBtn() { $('pg-inv-run').textContent = busy ? 'Stop' : 'Optimize'; ['pg-inv-tpl', 'pg-inv-init', 'pg-inv-n'].forEach(id => { $(id).disabled = busy; }); }
function status(t) { $('pg-inv-status').textContent = t; }

// the design as polygons in the scene, for the FDTD tab and for GDS
function designScene() {
  const polys = densityPolygons(result.rho, result.nx, result.ny, result.box);
  const sc = JSON.parse(JSON.stringify(S.scene));
  polys.forEach(p => sc.structures.push({ type: 'polygon', points: p, n: S.nHi }));
  return sc;
}
function openInFdtd() {
  if (!result) return;
  ctx.useScene(designScene(), { lmin: S.band[0], lmax: S.band[1], N: S.N });
}
function gds() {
  if (!result) return;
  const sc = designScene(), [Lx, Ly] = sc.size, polys = layoutPolygons(sc.structures, [0, 0, Lx, Ly], 0.005);
  const bytes = writeGds(polys.map(p => ({ layer: 1, datatype: 0, points: p })), { cell: 'PG_' + TPL.toUpperCase() });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })); a.download = 'inverse-' + TPL + '.gds'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------------------------------------------------------------- the picture
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, w: r.width, h: r.height };
}
let VIEW = null;
export function draw() {
  const cv = $('pg-inv-cv'); if (!cv || $('pg-p-inv').hidden) return;
  cv.style.touchAction = busy || result ? 'pan-x pan-y' : 'none';   // a finger moves the region while it can move, else scrolls the page
  const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
  const G = last && last.G || base && base.G; if (!G) return;
  const nx = G.nx, ny = G.ny, d = G.d, P = G.P, pad = 22, sc = Math.min((w - 2 * pad) / nx, (h - 2 * pad - 8) / ny), bw = nx * sc, bh = ny * sc, x0 = Math.round((w - bw) / 2), y0 = Math.round((h - bh) / 2) - 4;
  const X = x => x0 + (x / d + P) * sc, Y = y => y0 + bh - (y / d + P) * sc; VIEW = { X, Y, x: px => ((px - x0) / sc - P) * d, y: py => ((y0 + bh - py) / sc - P) * d, s: sc / d };
  g.imageSmoothingEnabled = false;
  if (base && base.G.nx === nx && base.G.ny === ny) g.drawImage(base.img, x0, y0, bw, bh);
  // the density in the region, in the same grey scale as the index map
  const bx = last ? last.box : S.box;
  if (last && last.rho) {
    const c = document.createElement('canvas'); c.width = last.nx; c.height = last.ny; const cg = c.getContext('2d'), im = cg.createImageData(last.nx, last.ny);
    for (let j = 0; j < last.ny; j++) for (let i = 0; i < last.nx; i++) { const r = last.rho[j * last.nx + i], o = 4 * ((last.ny - 1 - j) * last.nx + i), v = Math.round(18 + 200 * r); im.data[o] = v; im.data[o + 1] = Math.round(v * 1.02); im.data[o + 2] = Math.min(255, Math.round(v * 1.1 + 10)); im.data[o + 3] = 255; }
    cg.putImageData(im, 0, 0); g.drawImage(c, X(bx[0]), Y(bx[3]), (bx[2] - bx[0]) * sc / d, (bx[3] - bx[1]) * sc / d);
  }
  // |H_z| at the first goal's wavelength, from the last forward run
  if (showField && last && last.hz && last.G === G) {
    const N = G.NN, re = last.hz.subarray(0, N), im2 = last.hz.subarray(N, 2 * N); let mx = 0;
    for (let j = P; j < ny - P; j++) for (let i = P; i < nx - P; i++) { const p = j * G.W + i, m = re[p] * re[p] + im2[p] * im2[p]; if (m > mx) mx = m; }
    const k = mx > 0 ? 1 / Math.sqrt(mx) : 0, c = document.createElement('canvas'); c.width = nx; c.height = ny; const cg = c.getContext('2d'), id = cg.createImageData(nx, ny), u32 = new Uint32Array(id.data.buffer);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * G.W + i, a = Math.min(1, Math.sqrt(re[p] * re[p] + im2[p] * im2[p]) * k); u32[(ny - 1 - j) * nx + i] = (LUT_MAG[Math.round(255 * a)] & 0x00ffffff) | (Math.round(230 * Math.pow(a, 0.7)) << 24) >>> 0; }
    cg.putImageData(id, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, x0, y0, bw, bh);
  }
  g.imageSmoothingEnabled = true;
  const pw = P * sc; g.fillStyle = 'rgba(4, 8, 18, 0.5)'; g.fillRect(x0, y0, bw, pw); g.fillRect(x0, y0 + bh - pw, bw, pw); g.fillRect(x0, y0 + pw, pw, bh - 2 * pw); g.fillRect(x0 + bw - pw, y0 + pw, pw, bh - 2 * pw);
  // the design region (handles at its corners while it can be changed), the source and the ports
  g.strokeStyle = '#f0b84a'; g.lineWidth = 1.5; g.setLineDash([5, 3]); g.strokeRect(X(bx[0]), Y(bx[3]), (bx[2] - bx[0]) * sc / d, (bx[3] - bx[1]) * sc / d); g.setLineDash([]); g.lineWidth = 1;
  if (!busy && !result) [[0, 1], [2, 1], [2, 3], [0, 3]].forEach(([a, b]) => { g.fillStyle = '#f0b84a'; g.fillRect(X(bx[a]) - 4, Y(bx[b]) - 4, 8, 8); });
  g.font = '11px "IBM Plex Mono", monospace';
  const lab = (t, x, y, col, al) => { g.textAlign = al || 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(10, 15, 28, 0.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); g.lineWidth = 1; };
  lab('design region', X(bx[0]) + 3, Y(bx[3]) - 5, '#f0b84a');
  const plane = (o, col, dash) => { const c = o.center, hs = (+o.span || 2) / 2; g.strokeStyle = col; g.setLineDash(dash || []); g.lineWidth = 1.5; g.beginPath(); if (o.normal === 'y') { g.moveTo(X(c[0] - hs), Y(c[1])); g.lineTo(X(c[0] + hs), Y(c[1])); } else { g.moveTo(X(c[0]), Y(c[1] - hs)); g.lineTo(X(c[0]), Y(c[1] + hs)); } g.stroke(); g.setLineDash([]); g.lineWidth = 1; };
  const scn = S.scene, bm = S.beam;
  if (bm) {   // the fibre's beam: its waist across the plane where it starts, and its direction, tilted from the vertical
    const ya = Y(bm.y), xa = X(bm.xc - bm.w0 / 2), xb = X(bm.xc + bm.w0 / 2), t = bm.angle * Math.PI / 180, L = 40;
    g.strokeStyle = '#f0b84a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, ya); g.stroke(); g.lineWidth = 2;
    const xm = X(bm.xc), dx = -Math.sin(t), dy = Math.cos(t), ex = xm + dx * L, ey = ya - 36 + dy * L;
    g.beginPath(); g.moveTo(xm, ya - 36); g.lineTo(ex, ey); g.moveTo(ex, ey); g.lineTo(ex - 8 * dx + 5 * dy, ey - 8 * dy - 5 * dx); g.moveTo(ex, ey); g.lineTo(ex - 8 * dx - 5 * dy, ey - 8 * dy + 5 * dx); g.stroke(); g.lineWidth = 1;
    lab('fibre, ' + bm.angle + '°', xm + 8, ya - 28, '#f0b84a');
  } else if (scn.source) plane(scn.source, '#f0b84a');
  scn.ports.forEach(o => { plane(o, 'rgba(255, 255, 255, 0.8)', [4, 3]); const c = o.center, hs = (+o.span || 2) / 2; lab(o.name, o.normal === 'y' ? X(c[0] + hs) + 4 : X(c[0]) + 4, o.normal === 'y' ? Y(c[1]) + 4 : Y(c[1] + hs) - 4, '#ffffff'); });
  const um = [0.5, 1, 2, 5].find(v => v * sc / d > 50) || 5, px = um * sc / d, sx = x0 + bw - px - 6, sy = y0 + bh + 14;
  g.strokeStyle = '#dce6f5'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, sy - 4); g.lineTo(sx + px, sy - 4); g.stroke(); g.lineWidth = 1; lab(um + ' µm', sx + px, sy + 8, '#dce6f5', 'right');
  if (showField && last && last.hz) lab((G.te ? '|E_z|' : '|H_z|') + ' at ' + Math.round(1000 * S.goals[0].lam) + ' nm' + (result ? ', the binary design' : ''), x0, y0 + bh + 18, 'rgba(200, 214, 235, 0.85)');
  cv.setAttribute('aria-label', 'The design region in the device' + (last ? ' after iteration ' + hist.length : '') + '. Results are in the table beside.');
}
// drag the region (inside it: move; a corner: resize) before a run
function pointer(ev) {
  if (busy || result || !VIEW) return;
  const r = $('pg-inv-cv').getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, b = S.box, sn = v => Math.round(v / 0.05) * 0.05;
  if (ev.type === 'pointerdown') {
    const tol = ev.pointerType === 'touch' ? 20 : 8;   // a finger is wider than a mouse pointer
    const corner = [[0, 1], [2, 1], [2, 3], [0, 3]].findIndex(([a, c]) => Math.abs(VIEW.X(b[a]) - px) < tol && Math.abs(VIEW.Y(b[c]) - py) < tol);
    const x = VIEW.x(px), y = VIEW.y(py);
    if (corner >= 0) drag = { corner, orig: b.slice() }; else if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) drag = { move: true, x, y, orig: b.slice() };
    if (drag) $('pg-inv-cv').setPointerCapture(ev.pointerId);
  } else if (ev.type === 'pointermove' && drag) {
    const x = VIEW.x(px), y = VIEW.y(py), o = drag.orig;
    if (drag.move) { const dx = sn(x - drag.x), dy = sn(y - drag.y); S.box = [r3(o[0] + dx), r3(o[1] + dy), r3(o[2] + dx), r3(o[3] + dy)]; }
    else { const [a, c] = [[0, 1], [2, 1], [2, 3], [0, 3]][drag.corner], nb = o.slice(); nb[a] = r3(sn(x)); nb[c] = r3(sn(y)); if (nb[2] - nb[0] > 0.3 && nb[3] - nb[1] > 0.3) S.box = nb; }
    fillBox(); draw();
  } else if (ev.type === 'pointerup') drag = null;
}

function drawChart() {
  const cv = $('pg-inv-chart'); if (!cv || $('pg-p-inv').hidden) return;
  if (!hist.length) { lineChart(cv, $('pg-inv-tip'), $('pg-inv-legend'), null); return; }
  const ser = [{ name: 'the weakest goal (power ÷ weight)', color: css('--s1'), y: hist.map(h => h.F) }].concat(S.goals.map((g, k) => ({ name: g.port + ' ' + (g.mode ? 'TE' + g.mode : 'TE0') + ' at ' + Math.round(1000 * g.lam) + ' nm', color: css('--s' + (k + 2)), y: hist.map(h => h.T[k]) })));
  lineChart(cv, $('pg-inv-tip'), $('pg-inv-legend'), { x: hist.map((h, k) => k + 1), series: ser, xlabel: 'iteration', xname: 'iteration', xunit: '', ymin: 0, ymax: 1.05, fmt: v => fmtPct(v) });
}
function fillTable() {
  const tb = $('pg-inv-table').tBodies[0]; tb.textContent = '';
  if (!S) return;
  S.goals.forEach((g, k) => {
    const tr = document.createElement('tr'), td = t => { const c = document.createElement('td'); c.textContent = t; tr.appendChild(c); };
    td(g.port + ', ' + (g.mode ? 'TE' + g.mode : 'TE0') + ', ' + Math.round(1000 * g.lam) + ' nm'); td(hist.length ? fmtPct(hist[hist.length - 1].T[k]) : '–'); td(result ? fmtPct(result.final.T[k]) : '–'); tb.appendChild(tr);
  });
}

export function redrawInv() { if (!S) setTemplate(TPL); draw(); drawChart(); fillTable(); }
export function invBusy() { return busy; }
export function initInv(context) {
  ctx = context;
  const sel = $('pg-inv-tpl'); TEMPLATES.forEach(t => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; sel.appendChild(o); });
  sel.value = TPL; sel.addEventListener('change', () => setTemplate(sel.value));
  ['x0', 'y0', 'x1', 'y1'].forEach(k => $('pg-inv-' + k).addEventListener('change', readBox));
  $('pg-inv-n').addEventListener('change', () => { rebase(); draw(); });
  $('pg-inv-run').addEventListener('click', run);
  $('pg-inv-add').addEventListener('click', () => { if (!S) return; const sp = S.beam ? null : S.scene.source && S.scene.source.port, p = S.scene.ports.find(x => x.name !== sp && !x.flux); S.goals.push({ port: p.name, mode: 0, lam: S.goals[0].lam, weight: 1 }); fillGoals(); });
  $('pg-inv-open').addEventListener('click', openInFdtd); $('pg-inv-gds').addEventListener('click', gds);
  $('pg-inv-field').addEventListener('change', () => { showField = $('pg-inv-field').checked; draw(); });
  $('pg-inv-reset').addEventListener('click', () => { if (!busy) setTemplate(TPL); });
  const cv = $('pg-inv-cv'); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, pointer));
  new ResizeObserver(() => { if (!$('pg-p-inv').hidden) { draw(); drawChart(); } }).observe($('pg-inv-wrap'));
}
