// Photonics Playground: the page. State and controls, the run loop, the field picture, the spectrum chart, the source
// mode, the checks, and sharing a set-up as a link. The physics is in pg-core.js, the GPU engine in pg-gpu.js.
import { buildGrid, CpuEngine, Analyzer, stepTable, hzEnergy, cutMode, C_UM_FS } from './pg-core.js';
import { GpuEngine, MAX_STEPS } from './pg-gpu.js';
import { PRESETS, MATERIALS, DEFAULT_SIM, DEFAULT_STACK, presetById, defaultParams, makeScene, stackOf } from './pg-presets.js';
import { PLATFORMS, platformIndices } from './pg-materials.js';
import { initSweep, refreshSweepControls, draw as drawSweep, sweepBusy } from './pg-sweep.js';
import { initPy, redrawPy, openLab, solveWaveguide, pyState, setPyState } from './pg-py.js';
import { LABS } from './pg-labs.js';
import { init3D, refresh3D, redraw3D, busy3D, DEFAULT_3D } from './pg-3dtab.js';
import { spread, LUT_HZ, LUT_MAG } from './pg-chart.js';
import { parseGds, flatten, layerTable, sceneFromLayers } from './pg-gds.js';
import { TOOLS, scriptFor, colabUrl } from './pg-export.js';
import { initEditor, editorDraw } from './pg-editor.js';
import { initInv, redrawInv, invBusy } from './pg-invtab.js';
import { initCirc, redrawCirc, circBusy, addActive, circShare, circRestore, circuitName } from './pg-circtab.js';
import { initAct, redrawAct } from './pg-acttab.js';
import { initLay, redrawLay } from './pg-laytab.js';
import { analyse as gcAnalyse } from './pg-gc.js';
import { startTour, maybeTour } from './pg-tour.js';
import { addPinch } from './pg-touch.js';

const $ = id => document.getElementById(id);
const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const fmtPct = v => !isFinite(v) ? '–' : (100 * v >= 99.95 ? (100 * v).toFixed(1) : 100 * v >= 10 ? (100 * v).toFixed(1) : 100 * v >= 0.1 ? (100 * v).toFixed(2) : (100 * v).toPrecision(2)) + ' %';
const fmtDb = v => !(v > 0) ? '–' : (10 * Math.log10(v)).toFixed(2).replace('-', '−');
const minus = s => String(s).replace(/-/g, '−');

// ---------------------------------------------------------------- state
const state = { preset: 'bend', p: {}, core: 2.848, clad: 1.444, mat: '2d', stack: Object.assign({}, DEFAULT_STACK), sim: Object.assign({}, DEFAULT_SIM), s3: Object.assign({}, DEFAULT_3D), custom: null, view: 'hz', spec: 'mode', db: false, speed: 'fast', auto: true };
let S = null, running = false, gen = 0, pending = 0, ui = {}, gpuResets = 0;

// ---------------------------------------------------------------- the simulation
async function rebuild(autorun) {
  const my = ++gen;
  running = false;
  if (S && S.E) S.E.dispose();
  S = null;
  setRunButton();
  let sc, G;
  try { sc = makeScene(state); G = buildGrid(sc); }
  catch (e) { showError(e.message); drawEmpty(); return; }
  let E = null, why = '';
  if (state.sim.engine !== 'cpu') {
    if (!navigator.gpu) why = 'this browser has no WebGPU';
    else { try { E = await GpuEngine.create(G); } catch (e) { why = e.message; } }
  }
  if (my !== gen) { if (E) E.dispose(); return; }
  if (!E) E = new CpuEngine(G);
  S = { G, E, A: new Analyzer(G), sc, n: 0, eMax: 0, e: 0, low: 0, done: false, why: '', gpuWhy: why, k: E.kind === 'gpu' ? clamp(Math.round(4e7 / (G.nx * G.ny)), 1, 400) : 8, busy: false, spec: null, specT: 0, wall: 0, amp: 0, ampPk: 0, sps: 0, frames: 0 };
  S.ng = groupIndex(G);
  prepareImages();
  fieldNames(G);
  showEngine();
  drawMode(); showGrid(); showChecks();
  S.spec = null; drawSpec(); fillTable();
  draw();
  setStatus();
  updateHash();
  if (autorun) start();
}

// a side view (TE scene) shows E_z where the plan views show H_z
function fieldNames(G) {
  const f = G.te ? 'E' : 'H';
  document.querySelector('[data-view="hz"]').innerHTML = f + '<sub>z</sub> now';
  document.querySelector('[data-view="dft"]').innerHTML = '|' + f + '<sub>z</sub>| at λ<sub>0</sub>';
  document.querySelector('[data-view="e"]').hidden = !!G.te;   // a side view's E is E_z itself
  if (G.te && state.view === 'e') { state.view = 'dft'; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === 'dft'))); }
}
// |E| at λ0 from the DFT of H_z (plan views): E_x = ∂H_z/∂y / (jωε), E_y = −∂H_z/∂x / (jωε) on the Yee grid, each
// averaged from its two edges to the cell; cex, cey are dt/ε there (outside the PML), and the common 1/ω drops out
function eMagnitude(G, re, im) {
  const W = G.W, NN = re.length, A = new Float32Array(NN), cx = G.cex, cy = G.cey, k = 1 / G.dt;
  for (let j = 1; j < G.ny - 1; j++) for (let i = 1; i < G.nx - 1; i++) {
    const p = j * W + i, a = cx[p] * k, b = cx[p + W] * k, c = cy[p] * k, e = cy[p + 1] * k;
    const xr = 0.5 * (a * (re[p] - re[p - W]) + b * (re[p + W] - re[p])), xi = 0.5 * (a * (im[p] - im[p - W]) + b * (im[p + W] - im[p]));
    const yr = 0.5 * (c * (re[p] - re[p - 1]) + e * (re[p + 1] - re[p])), yi = 0.5 * (c * (im[p] - im[p - 1]) + e * (im[p + 1] - im[p]));
    A[p] = Math.sqrt(xr * xr + xi * xi + yr * yr + yi * yi);
  }
  return A;
}

function groupIndex(G) {   // n_g of the source mode from beta(omega) on this grid
  const s = G.src, q = (G.sc.source && G.sc.source.mode) | 0, d = 0.004 * G.om0, a = cutMode(G, s.cut, G.om0 - d, q), b = cutMode(G, s.cut, G.om0 + d, q);
  return (b.beta - a.beta) / (2 * d);
}

let pausedByTab = false;   // the 2D FDTD run waits while another tab is open, and carries on when its tab is back
function start() {
  if (!S) return;
  if (currentTab() !== 'fdtd') { pausedByTab = true; setRunButton(); return; }
  if (sweepBusy()) { toast('A sweep is running: stop it first, or wait for it.'); return; }
  if (busy3D()) { toast('A 3D run is going: stop it in the 3D FDTD tab first, or wait for it.'); return; }
  if (invBusy()) { toast('An inverse design is running: stop it in its tab first, or wait for it.'); return; }
  if (circBusy()) { toast('The Circuits tab is measuring the device: wait a moment.'); return; }
  if (S.done) { rebuild(true); return; }
  running = true; setRunButton();
  requestAnimationFrame(tick);
}
function pause() { running = false; setRunButton(); setStatus(); }

async function tick() {
  const s = S;
  if (!running || !s || s.busy) return;
  s.busy = true;
  const G = s.G, slow = state.speed === 'slow';
  let k = Math.round(s.k);
  if (slow) k = Math.max(1, Math.round(G.stepsPerPeriod / 8));
  k = clamp(k, 1, MAX_STEPS);
  const T = stepTable(G, s.n, k);
  const t0 = performance.now();
  try {
    const r = await s.E.run(T.tab, k, T.steps.length, { hz: true, dft: state.view === 'dft' || state.view === 'e' });
    if (s !== S) return;
    s.A.add(r.rec, T.steps);
  } catch (e) {
    if (s !== S) return;
    s.busy = false; running = false;
    // a lost GPU device (a driver reset) gets one fresh start on the GPU; after that, the CPU
    if (s.E.kind === 'gpu' && s.E.lost && gpuResets < 1) { gpuResets++; toast('The GPU was reset; starting the run again.'); rebuild(true); }
    else if (s.E.kind === 'gpu') { toast('The GPU stopped (' + e.message + '); switching to the CPU.'); state.sim.engine = 'cpu'; syncSim(); rebuild(true); }
    else showError(e.message);
    return;
  }
  const el = performance.now() - t0;
  s.n += k; s.wall += el; s.frames++;
  if (!slow) s.k = clamp(k * clamp(22 / Math.max(el, 0.5), 0.5, 2), 1, MAX_STEPS);
  s.sps = 0.8 * (s.sps || k * 1000 / Math.max(el, 1)) + 0.2 * k * 1000 / Math.max(el, 1);
  // stopping: a pulse run ends when the energy in the grid has fallen far enough, or at the time limit
  const F = s.E.fields(), e = hzEnergy(G, F.hz);
  if (!(e < 1e30)) { s.busy = false; running = false; s.done = true; s.why = 'blew up'; setRunButton(); showError('The fields overflowed: the run is unstable.'); return; }
  s.e = e; s.eMax = Math.max(s.eMax, e);
  const tfs = s.n * G.dt * G.d / C_UM_FS;
  if (!G.cw) {
    if (s.n * G.dt > G.tEnd && e < Math.pow(10, -state.sim.decayDb / 10) * s.eMax) s.low++; else s.low = 0;
    if (s.low >= 3) { s.done = true; s.why = 'decayed'; }
    else if (tfs >= state.sim.maxPs * 1000) { s.done = true; s.why = 'time'; }
  }
  // spectra once the whole pulse has gone in (or the CW source is fully on): before that the ratios mean nothing
  const now = performance.now(), ready = G.cw ? s.n * G.dt > G.ramp : s.n * G.dt > G.tEnd;
  if (ready && (s.done || now - s.specT > 350)) {
    s.spec = s.A.spectra(); s.specT = now;
    if (s.sc.gc && s.done) { try { s.gc = gcAnalyse(G, s.A, s.spec, s.sc.gc); } catch (err) { s.gc = null; } }   // the fibre's share (pg-gc.js)
    drawSpec(); fillTable();
  }
  draw(); setStatus();
  s.busy = false;
  if (s.done) { running = false; setRunButton(); return; }
  if (running && s === S) requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- the field picture
let IMG = null;   // per-grid images: the index map, its faint fill, the outlines
function prepareImages() {
  const G = S.G, nx = G.nx, ny = G.ny, W = G.W;
  let emin = Infinity, emax = -Infinity;
  const EC = G.epsCY;   // eps at the centre wavelength on the Ey nodes
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = EC[j * W + i]; if (e < emin) emin = e; if (e > emax) emax = e; }
  const span = emax - emin || 1;
  const mk = () => { const c = document.createElement('canvas'); c.width = nx; c.height = ny; return c; };
  const fill = mk(), map = mk(), edge = mk();
  const fi = fill.getContext('2d').createImageData(nx, ny), mi = map.getContext('2d').createImageData(nx, ny), ei = edge.getContext('2d').createImageData(nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = j * W + i, f = (EC[p] - emin) / span, o = 4 * ((ny - 1 - j) * nx + i);
    fi.data[o] = 157; fi.data[o + 1] = 179; fi.data[o + 2] = 204; fi.data[o + 3] = Math.round(64 * f);
    const gv = Math.round(18 + 200 * f); mi.data[o] = gv; mi.data[o + 1] = Math.round(gv * 1.02); mi.data[o + 2] = Math.min(255, Math.round(gv * 1.1 + 10)); mi.data[o + 3] = 255;
    const a = EC[p], dx = i < nx - 1 ? Math.abs(a - EC[p + 1]) : 0, dy = j < ny - 1 ? Math.abs(a - EC[p + W]) : 0;
    if (Math.max(dx, dy) > 0.02 * a) { ei.data[o] = 220; ei.data[o + 1] = 232; ei.data[o + 2] = 248; ei.data[o + 3] = 150; }
  }
  fill.getContext('2d').putImageData(fi, 0, 0); map.getContext('2d').putImageData(mi, 0, 0); edge.getContext('2d').putImageData(ei, 0, 0);
  const fld = mk();
  IMG = { fill, map, edge, fld, fctx: fld.getContext('2d'), fimg: fld.getContext('2d').createImageData(nx, ny), emin, emax };
  IMG.u32 = new Uint32Array(IMG.fimg.data.buffer);
}

function fitCanvas(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w: r.width, h: r.height };
}

let VIEW = null;   // where the grid sits on the canvas, for the hover read-out
// the 2D FDTD view's zoom: a scale over the fitted picture, and the point of the grid at the centre (fractions from
// the left and the top). Scroll or pinch to zoom about the pointer, drag to pan, double-click (or Fit) to go back.
const ZOOM = { s: 1, cx: 0.5, cy: 0.5 };
function setZoom(s, cx, cy) {
  ZOOM.s = Math.max(1, Math.min(40, s)); ZOOM.cx = ZOOM.s === 1 ? 0.5 : Math.max(0, Math.min(1, cx)); ZOOM.cy = ZOOM.s === 1 ? 0.5 : Math.max(0, Math.min(1, cy));
  $('pg-field').classList.toggle('pg-zoomed', ZOOM.s > 1); $('pg-zoom-reset').hidden = ZOOM.s === 1; draw();
}
function wireZoom() {
  const cv = $('pg-field'), wrap = $('pg-wrap'); let pan = null;
  // scale by f, the grid point under (ax, ay) moving to (bx, by) (client pixels)
  const zoomAt = (f, ax, ay, bx = ax, by = ay) => {
    if (!VIEW) return;
    const r = cv.getBoundingClientRect(), fx = (ax - r.left - VIEW.x0) / VIEW.bw, fy = (ay - r.top - VIEW.y0) / VIEW.bh, s2 = Math.max(1, Math.min(40, ZOOM.s * f)), k = s2 / ZOOM.s;
    setZoom(s2, (r.width / 2 - (bx - r.left)) / (VIEW.bw * k) + fx, (r.height / 2 - 3 - (by - r.top)) / (VIEW.bh * k) + fy);
  };
  wrap.addEventListener('wheel', ev => { if (!VIEW) return; ev.preventDefault(); zoomAt(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)), ev.clientX, ev.clientY); }, { passive: false });
  const pinch = addPinch(cv, zoomAt);
  cv.addEventListener('pointerdown', ev => { if (ev.button !== 0 || ZOOM.s === 1 || pinch.active()) { pan = null; return; } pan = { x: ev.clientX, y: ev.clientY, cx: ZOOM.cx, cy: ZOOM.cy }; cv.setPointerCapture(ev.pointerId); cv.classList.add('pg-panning'); });
  cv.addEventListener('pointermove', ev => { if (!pan || !VIEW || pinch.active()) return; setZoom(ZOOM.s, pan.cx - (ev.clientX - pan.x) / VIEW.bw, pan.cy - (ev.clientY - pan.y) / VIEW.bh); });
  const end = () => { pan = null; cv.classList.remove('pg-panning'); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', () => setZoom(1, 0.5, 0.5));
  $('pg-zoom-reset').addEventListener('click', () => setZoom(1, 0.5, 0.5));
  $('pg-png').addEventListener('click', () => savePng(cv, (state.custom ? 'custom' : state.preset) + '-' + state.view));
}
// a canvas as a PNG, on the background it is shown on
export function savePng(cv, name) {
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
  const g = c.getContext('2d'); g.fillStyle = getComputedStyle(cv.parentElement).backgroundColor || '#0f1726'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0);
  c.toBlob(b => { if (b) saveFile(name.replace(/[^a-z0-9-]+/gi, '-') + '.png', b, 'image/png'); }, 'image/png');
}
function draw() {
  const cv = $('pg-field');
  const { g, w, h } = fitCanvas(cv);
  g.clearRect(0, 0, w, h);
  if (!S || !IMG) return;
  const G = S.G, nx = G.nx, ny = G.ny, W = G.W, P = G.P, d = G.d;
  const pad = 26, sc = ZOOM.s * Math.min((w - 2 * pad) / nx, (h - 2 * pad - 6) / ny), bw = nx * sc, bh = ny * sc, x0 = Math.round(w / 2 - ZOOM.cx * bw), y0 = Math.round(h / 2 - ZOOM.cy * bh) - 3;
  VIEW = { x0, y0, sc, bw, bh };
  const X = i => x0 + i * sc, Y = j => y0 + bh - j * sc;
  g.imageSmoothingEnabled = sc < 1;
  const F = S.E.fields(), u32 = IMG.u32;
  if (state.view === 'eps') g.drawImage(IMG.map, x0, y0, bw, bh);
  else if (state.view === 'dft' || state.view === 'e') {
    const re = F.re, im = F.im, A = state.view === 'e' && !G.te ? eMagnitude(G, re, im) : null; let mx = 0;
    const mag = A ? p => A[p] : p => Math.sqrt(re[p] * re[p] + im[p] * im[p]);
    for (let j = P; j < ny - P; j++) for (let i = P; i < nx - P; i++) { const m = mag(j * W + i); if (m > mx) mx = m; }
    const k = mx > 0 ? 255 / mx : 0;
    for (let j = 0; j < ny; j++) { const rw = (ny - 1 - j) * nx, rs = j * W; for (let i = 0; i < nx; i++) { let v = mag(rs + i) * k; v = v > 255 ? 255 : v; u32[rw + i] = LUT_MAG[v | 0]; } }
    IMG.fctx.putImageData(IMG.fimg, 0, 0); g.drawImage(IMG.fld, x0, y0, bw, bh); g.drawImage(IMG.edge, x0, y0, bw, bh);
  } else {
    g.drawImage(IMG.fill, x0, y0, bw, bh);
    const Hz = F.hz; let mx = 0;
    for (let j = P; j < ny - P; j++) for (let i = P; i < nx - P; i++) { const v = Math.abs(Hz[j * W + i]); if (v > mx) mx = v; }
    if (!(mx < 1e30)) mx = 1e30;
    S.ampPk = Math.max(S.ampPk, mx); S.amp = Math.max(mx, 0.985 * S.amp, 0.03 * S.ampPk);
    const k = S.amp > 0 ? 255 / S.amp : 0;
    for (let j = 0; j < ny; j++) { const rw = (ny - 1 - j) * nx, rs = j * W; for (let i = 0; i < nx; i++) { let v = Hz[rs + i] * k; v = v > 255 ? 255 : v < -255 ? -255 : v; u32[rw + i] = LUT_HZ[(v + 255.5) | 0]; } }
    IMG.fctx.putImageData(IMG.fimg, 0, 0); g.drawImage(IMG.fld, x0, y0, bw, bh); g.drawImage(IMG.edge, x0, y0, bw, bh);
  }
  g.imageSmoothingEnabled = true;
  // PML band
  if (P) {
    const pw = P * sc; g.fillStyle = 'rgba(4, 8, 18, 0.5)';
    g.fillRect(x0, y0, bw, pw); g.fillRect(x0, y0 + bh - pw, bw, pw); g.fillRect(x0, y0 + pw, pw, bh - 2 * pw); g.fillRect(x0 + bw - pw, y0 + pw, pw, bh - 2 * pw);
    g.strokeStyle = 'rgba(170, 205, 240, 0.4)'; g.setLineDash([3, 3]); g.strokeRect(x0 + pw + 0.5, y0 + pw + 0.5, bw - 2 * pw - 1, bh - 2 * pw - 1); g.setLineDash([]);
  } else { g.strokeStyle = '#dce6f5'; g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, bw - 2, bh - 2); g.lineWidth = 1; }
  g.font = '11px "IBM Plex Mono", monospace'; g.textBaseline = 'alphabetic';
  const label = (t, x, y, col, al) => { g.textAlign = al || 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(10, 15, 28, 0.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); g.lineWidth = 1; };
  label(P ? 'PML' : 'metal walls (no PML)', x0 + 4, y0 - 6, 'rgba(200, 214, 235, 0.85)');
  // the source (gold) and the ports (white, dashed)
  const seg = (o, col, dash, lw) => {
    g.strokeStyle = col; g.setLineDash(dash || []); g.lineWidth = lw || 1.5; g.beginPath();
    if (o.normal === 'x') { const xx = X(o.k); g.moveTo(xx, Y(o.a)); g.lineTo(xx, Y(o.b)); } else { const yy = Y(o.k); g.moveTo(X(o.a), yy); g.lineTo(X(o.b), yy); }
    g.stroke(); g.setLineDash([]); g.lineWidth = 1;
  };
  seg(G.src, '#f0b84a', null, 2.5);
  const sl = G.src.normal === 'x' ? [X(G.src.k), Y(G.src.a) + 13] : [X(G.src.b) + 4, Y(G.src.k) + 4];
  label('source', sl[0], sl[1], '#f0b84a', G.src.normal === 'x' ? 'center' : 'left');
  G.ports.forEach(o => {
    seg(o, 'rgba(255, 255, 255, 0.85)', [4, 3], 1.5);
    if (o.normal === 'x') { const right = o.k > nx / 2; label(o.name, X(o.k) + (right ? -4 : 4), Y(o.b) - 4, '#ffffff', right ? 'right' : 'left'); }
    else { const top = o.k > ny / 2; label(o.name, X(o.b) + 4, Y(o.k) + (top ? 12 : -4), '#ffffff', 'left'); }
  });
  // scale bar
  const um = [0.5, 1, 2, 5, 10, 20, 50].find(v => v / d * sc > 50) || 50, px = um / d * sc, sx = x0 + bw - px - 6, sy = y0 + bh + 14;
  g.strokeStyle = '#dce6f5'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, sy - 4); g.lineTo(sx + px, sy - 4); g.stroke(); g.lineWidth = 1;
  label(um + ' µm', sx + px, sy + 8, '#dce6f5', 'right');
  if (state.view === 'hz') label((G.te ? 'E_z' : 'H_z') + ': red +, blue −', x0, y0 + bh + 18, 'rgba(200, 214, 235, 0.85)');
  else if (state.view === 'dft' || state.view === 'e') label((state.view === 'e' && !G.te ? '|E|' : G.te ? '|E_z|' : '|H_z|') + ' at ' + (1000 * G.lc).toFixed(0) + ' nm (DFT of the run)', x0, y0 + bh + 18, 'rgba(200, 214, 235, 0.85)');
  else label('index: ' + Math.sqrt(IMG.emin).toFixed(3) + ' (dark) to ' + Math.sqrt(IMG.emax).toFixed(3) + ' (light)', x0, y0 + bh + 18, 'rgba(200, 214, 235, 0.85)');
  const tfs = S.n * G.dt * G.d / C_UM_FS;
  cv.setAttribute('aria-label', (state.custom ? 'Custom scene' : presetById(state.preset).name) + ': ' + (state.view === 'eps' ? 'refractive index map' : state.view === 'dft' ? 'field magnitude at the centre wavelength' : state.view === 'e' ? 'electric field magnitude at the centre wavelength' : (S.G.te ? 'the electric field E_z' : 'the magnetic field H_z')) + ' after ' + Math.round(tfs) + ' fs. Results are listed beside the picture.');
  editorDraw();
}
function drawEmpty() { const cv = $('pg-field'); const { g, w, h } = fitCanvas(cv); g.clearRect(0, 0, w, h); IMG = null; }

// the hover read-out: position and index under the pointer
function hover(ev) {
  const el = $('pg-hover');
  if (!S || !VIEW) { el.hidden = true; return; }
  const r = $('pg-field').getBoundingClientRect(), G = S.G, cx = ev.clientX - r.left, cy = ev.clientY - r.top;
  const i = (cx - VIEW.x0) / VIEW.sc, j = (VIEW.y0 + VIEW.bh - cy) / VIEW.sc;
  if (i < 0 || j < 0 || i >= G.nx || j >= G.ny) { el.hidden = true; return; }
  const x = (i - G.P) * G.d, y = (j - G.P) * G.d, n = Math.sqrt(G.epsAt(x, y));
  el.textContent = 'x ' + minus(x.toFixed(2)) + ' µm · y ' + minus(y.toFixed(2)) + ' µm · n ' + n.toFixed(3) + (i < G.P || j < G.P || i > G.nx - G.P || j > G.ny - G.P ? ' · PML' : '');
  el.hidden = false;
}

// ---------------------------------------------------------------- the spectrum
function series() {
  const sp = S && S.spec; if (!sp || !sp.ok) return [];
  const out = [], tot = state.spec === 'total';
  sp.ports.forEach(p => {
    if (p.isSource) out.push({ name: 'reflected (' + p.name + ')', y: tot ? sp.Rtot : sp.R });
    else if (tot || p.T.every(t => t.every(v => !isFinite(v)))) out.push({ name: p.name, y: p.Ttot });   // a line with no guided mode: its flux
    else p.T.forEach((t, q) => out.push({ name: p.T.length > 1 ? p.name + ', mode ' + q : p.name, y: t }));
  });
  if (S.gc) out.push({ name: 'into the fibre', y: S.gc.CE, derived: true });
  out.forEach((s, k) => { s.color = css('--s' + (k % 8 + 1)); });
  return out;
}
let TIPX = -1;
function drawSpec() {
  const cv = $('pg-spec'), { g, w, h } = fitCanvas(cv);
  g.clearRect(0, 0, w, h);
  const ser = series(), legend = $('pg-legend'), note = $('pg-specnote');
  legend.textContent = '';
  const G = S && S.G, ink = css('--muted'), grid = css('--grid'), axis = css('--axis'), text = css('--text');
  g.font = '11px "IBM Plex Mono", monospace';
  // direct labels at the right end (up to four series) only where the whole name fits beside a wide enough plot
  const lw = ser.length && ser.length <= 4 ? Math.max.apply(null, ser.map(s => g.measureText(s.name).width)) + 8 : 0;
  const pl = state.db ? 40 : 34, pr = lw && w - 34 - lw >= 0.62 * w ? lw : 10, pt = 10, pb = 22, cw = w - pl - pr, ch = h - pt - pb;
  if (!G) return;
  const lam = G.lam, nf = G.nf;
  const xmin = 1000 * G.lmin, xmax = 1000 * G.lmax;
  if (G.cw) { note.textContent = 'CW source: one wavelength only, read the table below. Switch the source to a pulse for the whole spectrum.'; }
  else note.textContent = S.spec ? (S.done ? (S.why === 'time' ? 'Stopped at the time limit before the field had decayed: sharp features may still be growing.' : 'Final: the field has decayed by ' + state.sim.decayDb + ' dB.') : 'Building up as the run goes: final once the field has decayed.')
    : running || S.n ? 'The spectrum appears once the whole pulse has gone in.' : 'Press Run: one pulse gives the whole spectrum.';
  let ymin = 0, ymax = 1.05;
  const tf = v => state.db ? 10 * Math.log10(Math.max(1e-7, Math.abs(v))) : v;
  if (state.db) {
    ymax = 0; let lo = 0;
    ser.forEach(s => { for (let f = 0; f < nf; f++) { const v = tf(s.y[f]); if (isFinite(v)) lo = Math.min(lo, v); } });
    ymin = clamp(Math.floor(lo / 10) * 10, -60, -10); ymax = 2;
  } else ser.forEach(s => { for (let f = 0; f < nf; f++) if (isFinite(s.y[f])) ymax = Math.max(ymax, Math.min(1.3, s.y[f] + 0.03)); });
  const X = x => pl + (x - xmin) / (xmax - xmin) * cw, Y = y => pt + ch - (y - ymin) / (ymax - ymin) * ch;
  // grid and axes
  g.strokeStyle = grid; g.lineWidth = 1; g.fillStyle = ink; g.textAlign = 'right'; g.textBaseline = 'middle';
  const yt = state.db ? [] : [0, 0.25, 0.5, 0.75, 1];
  if (state.db) for (let v = 0; v >= ymin; v -= (ymin < -30 ? 20 : 10)) yt.push(v);
  yt.forEach(v => { const yy = Math.round(Y(v)) + 0.5; g.beginPath(); g.moveTo(pl, yy); g.lineTo(pl + cw, yy); g.stroke(); g.fillText(state.db ? minus(v) : String(v), pl - 5, yy); });
  g.strokeStyle = axis; g.beginPath(); g.moveTo(pl, Math.round(Y(state.db ? ymin : 0)) + 0.5); g.lineTo(pl + cw, Math.round(Y(state.db ? ymin : 0)) + 0.5); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'top';
  const span = xmax - xmin, step = span > 400 ? 200 : span > 200 ? 100 : span > 80 ? 25 : span > 30 ? 10 : 5, ticks = [];
  for (let v = Math.ceil(xmin / step - 1e-9) * step; v <= xmax + 1e-9; v += step) ticks.push(v);
  if (ticks.length > 2 && cw / (ticks.length - 1) < 44) for (let k = ticks.length - 2; k > 0; k -= 2) ticks.splice(k, 1);
  ticks.forEach((v, k) => {
    const last = k === ticks.length - 1, t = String(Math.round(v)) + (last ? ' nm' : '');
    g.textAlign = last && X(v) + g.measureText(t).width / 2 > w - 2 ? 'right' : 'center';
    g.fillText(t, g.textAlign === 'right' ? Math.min(w - 2, X(v) + g.measureText(String(Math.round(v))).width / 2) : X(v), pt + ch + 5);
  });
  if (G.cw || !ser.length) return;
  // lines (2 px) with direct labels at the right end for up to four series
  const ends = [];
  ser.forEach(s => {
    g.strokeStyle = s.color; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
    let on = false;
    for (let f = 0; f < nf; f++) { const v = tf(s.y[f]); if (!isFinite(v)) { on = false; continue; } const xx = X(1000 * lam[f]), yy = Y(clamp(v, ymin, ymax)); if (on) g.lineTo(xx, yy); else { g.moveTo(xx, yy); on = true; } }
    g.stroke();
    const v = tf(s.y[nf - 1]); if (isFinite(v)) ends.push({ y: Y(clamp(v, ymin, ymax)), s });
  });
  g.lineWidth = 1;
  if (pr > 20) {
    spread(ends, pt + 4, pt + ch, 12);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = text;
    ends.forEach(e => { g.fillText(e.s.name, pl + cw + 5, e.y); });
  }
  ser.forEach(s => {
    const li = document.createElement('li'), k = document.createElement('span');
    k.className = 'pg-key'; k.style.borderColor = s.color; li.appendChild(k); li.appendChild(document.createTextNode(s.name)); legend.appendChild(li);
  });
  // the crosshair and its read-out
  if (TIPX >= 0 && TIPX < nf) {
    const xx = Math.round(X(1000 * lam[TIPX])) + 0.5;
    g.strokeStyle = axis; g.beginPath(); g.moveTo(xx, pt); g.lineTo(xx, pt + ch); g.stroke();
    ser.forEach(s => { const v = tf(s.y[TIPX]); if (!isFinite(v)) return; g.fillStyle = s.color; g.strokeStyle = css('--panel'); g.lineWidth = 2; g.beginPath(); g.arc(xx, Y(clamp(v, ymin, ymax)), 4, 0, 2 * Math.PI); g.fill(); g.stroke(); });
    g.lineWidth = 1;
    const tip = $('pg-tip'); tip.textContent = '';
    const hd = document.createElement('div'); hd.className = 'h'; hd.textContent = (1000 * lam[TIPX]).toFixed(1) + ' nm'; tip.appendChild(hd);
    ser.forEach(s => {
      const r = document.createElement('div'), k = document.createElement('span'), b = document.createElement('b'), nm = document.createElement('span');
      r.className = 'r'; k.className = 'pg-key'; k.style.borderColor = s.color;
      b.textContent = state.db ? fmtDb(s.y[TIPX]) + ' dB' : fmtPct(s.y[TIPX]); nm.textContent = s.name;
      r.appendChild(k); r.appendChild(b); r.appendChild(nm); tip.appendChild(r);
    });
    tip.hidden = false;
    const tw = tip.offsetWidth; tip.style.left = (xx + 12 + tw > w ? Math.max(0, xx - 12 - tw) : xx + 12) + 'px';
  } else $('pg-tip').hidden = true;
  S.chart = { pl, cw, xmin, xmax };
}
function specPointer(ev) {
  if (!S || !S.chart || !S.spec || S.G.cw) return;
  const r = $('pg-spec').getBoundingClientRect(), c = S.chart, x = ev.clientX - r.left, lamNm = c.xmin + (x - c.pl) / c.cw * (c.xmax - c.xmin), G = S.G;
  if (x < c.pl - 10 || x > c.pl + c.cw + 10) { TIPX = -1; drawSpec(); return; }
  let best = 0; for (let f = 1; f < G.nf; f++) if (Math.abs(1000 * G.lam[f] - lamNm) < Math.abs(1000 * G.lam[best] - lamNm)) best = f;
  TIPX = best; drawSpec();
}

function fillTable() {
  const tb = $('pg-table').tBodies[0]; tb.textContent = '';
  const ref = $('pg-ref');
  if (!S) return;
  const G = S.G, fc = G.cw ? 0 : nearest(G, G.lc), sp = S.spec;
  $('pg-l0').textContent = (1000 * G.lam[fc]).toFixed(1) + ' nm';
  const ser = series(), tot = state.spec === 'total';
  const rows = ser.length ? ser : (G.ports.map(o => ({ name: o.name, y: null, color: 'transparent' })));
  rows.forEach(s => {
    const tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('td'), c = document.createElement('td'), k = document.createElement('span');
    k.className = 'pg-key'; k.style.borderColor = s.color; a.appendChild(k); a.appendChild(document.createTextNode(s.name));
    b.textContent = s.y ? fmtPct(s.y[fc]) : '–'; c.textContent = s.y ? fmtDb(s.y[fc]) : '–';
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tb.appendChild(tr);
  });
  if (sp && sp.ok && !tot) {   // what the ports did not collect: radiated, or in modes not counted
    let sum = 0; ser.forEach(s => { if (!s.derived && isFinite(s.y[fc])) sum += s.y[fc]; });
    const tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('td'), c = document.createElement('td');
    a.textContent = 'elsewhere (radiated, other modes)'; b.textContent = fmtPct(Math.max(0, 1 - sum)); c.textContent = fmtDb(Math.max(0, 1 - sum));
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tb.appendChild(tr);
  }
  // a reference result, where the preset has one
  // (references are for the plain 2D indices: with a layer stack the run sees other, dispersive indices)
  const pr = !state.custom && state.mat !== 'stack' && !(presetById(state.preset).side && state.sideDisp) && presetById(state.preset), rf = pr && pr.reference && pr.reference(Object.assign(defaultParams(pr), state.p), state.core, state.clad, G.lmin, G.lmax);
  if (S.sc.gc && !G.cw) {   // a grating coupler: this run's numbers for a fibre, and Lab 6's MEEP run where it applies
    const c = S.gc, sc = S.sc.gc, pct = v => (100 * v).toFixed(1) + ' %';
    let txt = c ? 'Fibre at ' + sc.angle + '° in air (' + c.thC.toFixed(1) + '° in the cladding), ' + c.xf.toFixed(1) + ' µm from the start of the grating: peak ' + minus(c.peak.db.toFixed(2)) + ' dB (' + pct(Math.pow(10, c.peak.db / 10)) + ') at ' + (1000 * c.peak.lam).toFixed(1) + ' nm, 1 dB bandwidth ' + (isFinite(c.peak.bw) ? (1000 * c.peak.bw).toFixed(1) + ' nm' : 'wider than the band') + '. At the peak: ' + pct(c.up) + ' up and ' + pct(c.down) + ' down (directionality ' + pct(c.dir) + '), ' + pct(c.T) + ' through, reflection ' + fmtDb(c.R) + ' dB; ' + pct(c.eta) + ' of the light going up enters the fibre; α = ' + c.alpha.toFixed(3) + ' /µm.'
      : (S.done ? 'The fibre’s share could not be worked out for this run.' : 'The fibre’s share (the fibre’s place, the peak and the bandwidth) is worked out when the run ends.');
    if (rf) txt += ' ' + rf.text;
    ref.textContent = txt; ref.hidden = false;
  } else if (rf && !G.cw) {
    const pi = G.ports.findIndex(o => o.name === rf.port), f = nearest(G, rf.lam);
    let txt = rf.text;
    if (sp && sp.ok && rf.kind === 'R') { let b = 0; for (let k = 1; k < G.nf; k++) if (sp.R[k] > sp.R[b]) b = k; txt += ' This run: a peak of ' + fmtPct(sp.R[b]) + ' at ' + (1000 * G.lam[b]).toFixed(1) + ' nm' + (S.done ? '.' : ' so far.'); }
    else if (sp && sp.ok && pi >= 0) txt += ' This run: ' + fmtPct(sp.ports[pi].Ttot[f]) + (S.done ? '.' : ' so far.');
    ref.textContent = txt; ref.hidden = false;
  } else ref.hidden = true;
}
function nearest(G, lam) { let b = 0; for (let f = 1; f < G.nf; f++) if (Math.abs(G.lam[f] - lam) < Math.abs(G.lam[b] - lam)) b = f; return b; }

function downloadCsv() {
  if (!S || !S.spec) { toast('Run the simulation first.'); return; }
  const ser = series(), G = S.G, lines = ['wavelength_nm,' + ser.map(s => '"' + s.name.replace(/"/g, '') + '"').join(',')];
  for (let f = 0; f < G.nf; f++) lines.push((1000 * G.lam[f]).toFixed(3) + ',' + ser.map(s => isFinite(s.y[f]) ? s.y[f].toPrecision(6) : '').join(','));
  saveFile((state.custom ? 'custom' : state.preset) + '-spectra.csv', lines.join('\n') + '\n', 'text/csv');
}

// ---------------------------------------------------------------- the source mode, the grid, the checks
function drawMode() {
  const cv = $('pg-mode'), { g, w, h } = fitCanvas(cv);
  g.clearRect(0, 0, w, h);
  const info = $('pg-modeinfo'); info.textContent = '';
  if (!S) return;
  const G = S.G, s = G.src, md = s.mode, L = s.cut.L, d = G.d, pad = 8, pb = 18;
  const nArr = []; for (let m = 0; m < L; m++) nArr.push(1 / Math.sqrt(md.ey[m]));
  const nmin = Math.min.apply(null, nArr), nmax = Math.max.apply(null, nArr);
  const X = m => pad + (m + 0.5) / L * (w - 2 * pad), Yn = n => h - pb - (nmax > nmin ? (n - nmin) / (nmax - nmin) : 0) * (h - pb - pad) * 0.6, Yh = v => h - pb - (h - pb - pad) * (0.5 + 0.48 * v);
  g.fillStyle = css('--panel-2'); g.beginPath(); g.moveTo(X(-0.5), h - pb);
  for (let m = 0; m < L; m++) { g.lineTo(X(m - 0.5), Yn(nArr[m])); g.lineTo(X(m + 0.5), Yn(nArr[m])); }
  g.lineTo(X(L - 0.5), h - pb); g.closePath(); g.fill();
  g.strokeStyle = css('--axis'); g.stroke();
  g.strokeStyle = css('--s1'); g.lineWidth = 2; g.beginPath();
  for (let m = 0; m < L; m++) { const xx = X(m), yy = Yh(md.h[m]); if (m) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
  g.stroke(); g.lineWidth = 1;
  g.fillStyle = css('--muted'); g.font = '11px "IBM Plex Mono", monospace'; g.textBaseline = 'top'; g.textAlign = 'left';
  g.fillText((S.G.te ? 'E_z' : 'H_z') + ' across the source (' + (L * d).toFixed(2) + ' µm)', pad, h - pb + 4);
  g.textAlign = 'right'; g.fillText('shaded: index', w - pad, pad);
  const add = (k, v) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; info.appendChild(dt); info.appendChild(dd); };
  add('n_eff on this grid', md.guided ? md.neff.toFixed(4) : 'not guided');
  add('n_g on this grid', md.guided && isFinite(S.ng) ? S.ng.toFixed(3) : '–');
  add('guided wavelength', md.guided ? (1000 * G.lc / md.neff).toFixed(0) + ' nm' : '–');
}

function showGrid() {
  const el = $('pg-grid'); el.textContent = '';
  if (!S) return;
  const G = S.G, add = (k, v) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; el.appendChild(dt); el.appendChild(dd); };
  add('cells (with PML)', G.nx + ' × ' + G.ny + ' = ' + (G.nx * G.ny).toLocaleString('en'));
  add('Δx', (1000 * G.d).toFixed(1) + ' nm');
  add('Δt', (G.dt * G.d / C_UM_FS).toFixed(4) + ' fs');
  add('steps per period', G.stepsPerPeriod.toFixed(1));
  add('cells per λ in the core', G.Ncpw.toFixed(1));
  add('memory for the fields', fmtBytes(G.NN * 4 * (G.disp ? 19 : 12)));
  add('dispersion', G.disp ? 'Lorentz fit, error ≤ ' + G.disp.fitErr.toFixed(4) + ' in n' : 'none (constant indices)');
  add('grid built in', Math.round(G.buildMs) + ' ms');
}
function fmtBytes(b) { return b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : (b / 1e3).toFixed(0) + ' kB'; }

function showChecks() {
  const ul = $('pg-checks'); ul.textContent = '';
  if (!S) return;
  const G = S.G, add = (cls, icon, label, txt) => {
    const li = document.createElement('li'), i = document.createElement('span'), t = document.createElement('span');
    li.className = cls; i.className = 'i'; i.textContent = icon; i.setAttribute('aria-hidden', 'true'); t.textContent = label + ': ' + txt; li.appendChild(i); li.appendChild(t); ul.appendChild(li);
  };
  const N = G.Ncpw;
  if (N >= 14) add('ok', '✓', 'Grid', N.toFixed(0) + ' cells per wavelength in the core');
  else if (N >= 10) add('warn', '!', 'Grid', 'only ' + N.toFixed(0) + ' cells per wavelength in the core: n_eff is off by about 1 %, enough to shift resonances');
  else add('bad', '!', 'Grid', N.toFixed(0) + ' cells per wavelength is coarse: expect errors of several per cent');
  if (!G.P) add('bad', '!', 'Edges', 'no PML: the walls reflect everything, nothing settles');
  else if (G.P < 8) add('warn', '!', 'Edges', 'a thin PML (' + G.P + ' cells) reflects a little');
  else add('ok', '✓', 'Edges', G.P + '-cell PML on every side');
  if (G.disp) add(G.disp.fitErr < 2e-3 ? 'ok' : 'warn', G.disp.fitErr < 2e-3 ? '✓' : '!', 'Dispersion', 'every material follows its n(λ) to within ' + G.disp.fitErr.toFixed(4) + (G.disp.fitErr < 2e-3 ? '' : ': narrow the band for a closer fit'));
  if (G.src.mode.guided) add('ok', '✓', 'Source', 'launches a guided mode, n_eff ' + G.src.mode.neff.toFixed(3));
  else add('bad', '!', 'Source', 'no guided mode across the source: check its position and span');
  if (S.E.kind === 'cpu' && G.nx * G.ny > 1.5e6) add('warn', '!', 'Speed', 'a big grid for the CPU engine: this will be slow');
  if (S.gpuWhy && state.sim.engine !== 'cpu') add('warn', '!', 'Engine', 'running on the CPU because ' + S.gpuWhy);
  const so = G.ports[G.srcPort];
  if (so && ((G.src.normal === 'x' && so.normal === 'x' && (so.k - G.src.k) * (G.src.dir) <= 0) || (G.src.normal === 'y' && so.normal === 'y' && (so.k - G.src.k) * G.src.dir <= 0)))
    add('warn', '!', 'Ports', 'the source port should sit just downstream of the source, where the light starts out');
}

function showEngine() {
  const el = $('pg-engine');
  el.textContent = S ? (S.E.kind === 'gpu' ? 'WebGPU' + (S.E.info ? ' · ' + S.E.info : '') : 'CPU engine') : '';
}

function setStatus(msg) {
  const el = $('pg-status'), bar = $('pg-bar');
  if (msg) { el.textContent = msg; return; }
  if (!S) return;
  const G = S.G, tfs = S.n * G.dt * G.d / C_UM_FS, parts = [];
  parts.push((tfs < 1000 ? tfs.toFixed(0) + ' fs' : (tfs / 1000).toFixed(2) + ' ps') + ' · ' + S.n.toLocaleString('en') + ' steps');
  if (running && S.sps) parts.push(Math.round(S.sps).toLocaleString('en') + ' steps/s · ' + (S.sps * G.nx * G.ny / 1e6).toFixed(0) + ' Mcells/s');
  let p = 0;
  if (G.cw) { p = Math.min(1, S.n * G.dt / (G.ramp * 3)); parts.push(running ? 'CW: the field settles after a few tens of periods' : 'paused'); }
  else {
    const db = S.eMax > 0 && S.e > 0 ? -10 * Math.log10(S.e / S.eMax) : 0;
    if (S.n * G.dt < G.tEnd) p = 0.2 * S.n * G.dt / G.tEnd; else p = 0.2 + 0.8 * clamp(db / state.sim.decayDb, 0, 1);
    if (S.done) { p = 1; parts.push(S.why === 'time' ? 'stopped at the time limit (' + state.sim.maxPs + ' ps)' : 'done: energy down ' + state.sim.decayDb + ' dB'); }
    else if (!running) parts.push(S.n ? 'paused' : 'ready: press Run');
    else parts.push(S.n * G.dt < G.tEnd ? 'pulse going in' : 'energy down ' + db.toFixed(0) + ' of ' + state.sim.decayDb + ' dB');
  }
  bar.style.width = (100 * p).toFixed(1) + '%';
  el.textContent = parts.join(' · ');
}
function showError(m) { setStatus('Error: ' + m); toast(m); }
function setRunButton() { const b = $('pg-run'); b.textContent = running ? 'Pause' : (S && S.done ? 'Run again' : 'Run'); b.setAttribute('aria-pressed', running ? 'true' : 'false'); }
let toastT = 0;
function toast(m) { const el = $('pg-toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

// ---------------------------------------------------------------- controls
function changed() {
  clearTimeout(pending);
  pending = setTimeout(() => { fillJson(); refreshSweepControls(); refresh3D(); rebuild((running || state.auto) && !sweepBusy() && !busy3D() && !invBusy() && currentTab() === 'fdtd'); }, 220);
  updateHash();
}

// ---------------------------------------------------------------- tabs: FDTD, 3D, Sweep, Mode solver, Python
const TABS = ['fdtd', '3d', 'sweep', 'xsec', 'py', 'inv', 'act', 'circ', 'lay'];
function currentTab() { const t = document.querySelector('.pg-tabs [aria-selected="true"]'); return t ? t.id.slice(5) : 'fdtd'; }
function selectTab(id, focus) {
  TABS.forEach(t => { const b = $('pg-t-' + t), on = t === id; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $('pg-p-' + t).hidden = !on; });
  if (focus) $('pg-t-' + id).focus();
  const wide = id === 'act' || id === 'circ' || id === 'lay';
  document.querySelector('.pg-main').classList.toggle('pg-wide', wide);   // tools that do not use the FDTD side columns
  $('pg-hide-ctl').hidden = $('pg-hide-res').hidden = wide;
  if (id !== 'fdtd' && running) { pause(); pausedByTab = true; toast('The 2D FDTD run waits while you are on another tab; it carries on when you come back.'); }
  else if (id === 'fdtd' && pausedByTab) { pausedByTab = false; if (S && !S.done && !running) start(); }
  if (id === 'fdtd') { draw(); drawSpec(); } else if (id === '3d') redraw3D(); else if (id === 'inv') redrawInv(); else if (id === 'circ') redrawCirc(); else if (id === 'act') redrawAct(); else if (id === 'lay') redrawLay(); else if (id === 'sweep') { refreshSweepControls(); drawSweep(); } else if (id === 'xsec') redrawPy();
}
function wireTabs() {
  TABS.forEach((t, i) => {
    const b = $('pg-t-' + t);
    b.addEventListener('click', () => selectTab(t));
    b.addEventListener('keydown', ev => {
      const k = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (k) { ev.preventDefault(); selectTab(TABS[(i + k + TABS.length) % TABS.length], true); }
      else if (ev.key === 'Home') { ev.preventDefault(); selectTab(TABS[0], true); } else if (ev.key === 'End') { ev.preventDefault(); selectTab(TABS[TABS.length - 1], true); }
    });
  });
}

function buildPresetSelect() {
  const sel = $('pg-preset'); sel.textContent = '';
  PRESETS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; sel.appendChild(o); });
  const oc = document.createElement('option'); oc.value = 'custom'; oc.textContent = 'Custom scene (JSON)'; sel.appendChild(oc);
  sel.value = state.custom ? 'custom' : state.preset;
  sel.addEventListener('change', () => {
    if (sel.value === 'custom') { if (!state.custom) state.custom = geometryOf(makeScene(state)); $('pg-json-d').open = true; }
    else {
      const before = presetById(state.preset).sim || {};
      state.custom = null; state.preset = sel.value; state.p = {};
      const pr = presetById(state.preset), ps = pr.sim || {};   // a preset may ask for more wavelengths or a longer run
      state.sim.points = ps.points || DEFAULT_SIM.points; state.sim.maxPs = ps.maxPs || DEFAULT_SIM.maxPs;
      // its own band and grid (the grating coupler's); leaving such a preset brings the defaults back
      ['lmin', 'lmax', 'N'].forEach(k => { if (ps[k] != null) state.sim[k] = ps[k]; else if (before[k] != null) state.sim[k] = DEFAULT_SIM[k]; });
    }
    buildParams(); syncMaterials(); syncSim(); changed();
  });
}

function decimals(step) { const s = String(step); return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1; }
function buildParams() {
  const box = $('pg-params'); box.textContent = '';
  if (state.custom) { $('pg-blurb').textContent = 'A scene of your own. Edit the structures, the source and the ports in the JSON panel and press Apply; the simulation settings below still apply.'; return; }
  const pr = presetById(state.preset), vals = Object.assign(defaultParams(pr), state.p);
  $('pg-blurb').textContent = pr.blurb;
  pr.params.forEach(q => {
    const f = document.createElement('div'); f.className = 'pg-field';
    if (q.options) {
      const lab = document.createElement('span'); lab.className = 'pg-lab'; lab.id = 'pg-pl-' + q.k; lab.textContent = q.label; f.appendChild(lab);
      const sg = document.createElement('div'); sg.className = 'pg-seg'; sg.setAttribute('role', 'group'); sg.setAttribute('aria-labelledby', lab.id);
      q.options.forEach((t, k) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', vals[q.k] === k ? 'true' : 'false');
        b.addEventListener('click', () => { state.p[q.k] = k; sg.querySelectorAll('button').forEach((x, m) => x.setAttribute('aria-pressed', m === k ? 'true' : 'false')); changed(); });
        sg.appendChild(b);
      });
      f.appendChild(sg);
    } else {
      f.classList.add('pg-range');
      const id = 'pg-p-' + q.k, lab = document.createElement('label'), out = document.createElement('output'), inp = document.createElement('input');
      lab.htmlFor = id; lab.textContent = q.label + ' '; out.htmlFor = id;
      const show = v => { out.textContent = (+v).toFixed(decimals(q.step)) + (q.unit ? ' ' + q.unit : ''); };
      inp.type = 'range'; inp.id = id; inp.min = q.min; inp.max = q.max; inp.step = q.step; inp.value = vals[q.k];
      show(vals[q.k]); lab.appendChild(out);
      inp.addEventListener('input', () => { state.p[q.k] = +inp.value; show(inp.value); changed(); });
      f.appendChild(lab); f.appendChild(inp);
    }
    box.appendChild(f);
  });
}

function buildMaterials() {
  ['core', 'clad'].forEach(kind => {
    const sel = $('pg-' + kind + '-sel'), num = $('pg-' + kind);
    sel.textContent = '';
    MATERIALS[kind].forEach(m => { const o = document.createElement('option'); o.value = m[0]; o.textContent = m[1] + ' · ' + m[0]; sel.appendChild(o); });
    const oc = document.createElement('option'); oc.value = 'custom'; oc.textContent = 'another index'; sel.appendChild(oc);
    sel.addEventListener('change', () => { if (sel.value !== 'custom') { state[kind] = +sel.value; num.value = state[kind]; changed(); } else num.focus(); });
    num.addEventListener('change', () => { const v = +num.value; if (!(v >= 1 && v <= 5)) { num.value = state[kind]; return; } state[kind] = v; syncMaterials(); changed(); });
  });
  // the layer stack
  const pf = $('pg-pf');
  PLATFORMS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; pf.appendChild(o); });
  pf.addEventListener('change', () => { const p = PLATFORMS.find(x => x.id === pf.value); state.stack = { id: p.id, t: p.t, slab: p.slab, disp: state.stack.disp }; syncMaterials(); changed(); });
  $('pg-pf-t').addEventListener('input', () => { state.stack.t = +$('pg-pf-t').value; if (state.stack.slab > state.stack.t - 0.01) state.stack.slab = Math.max(0, state.stack.t - 0.01); syncMaterials(); changed(); });
  $('pg-pf-s').addEventListener('input', () => { state.stack.slab = Math.min(+$('pg-pf-s').value, state.stack.t - 0.01); syncMaterials(); changed(); });
  $('pg-pf-d').addEventListener('change', () => { state.stack.disp = $('pg-pf-d').checked; syncMaterials(); changed(); });
  $('pg-side-d').addEventListener('change', () => { state.sideDisp = $('pg-side-d').checked; syncMaterials(); changed(); });
  syncMaterials();
}
function syncMaterials() {
  const side = !state.custom && !!presetById(state.preset).side;   // a side view has its own silicon and oxide
  ['core', 'clad'].forEach(kind => {
    const sel = $('pg-' + kind + '-sel'), num = $('pg-' + kind), m = MATERIALS[kind].find(x => Math.abs(+x[0] - state[kind]) < 1e-9);
    sel.value = m ? m[0] : 'custom'; num.value = state[kind];
    sel.disabled = num.disabled = !!state.custom || (kind === 'core' && side);
  });
  seg('mat', () => state.mat, v => { state.mat = v; syncMaterials(); changed(); });
  $('pg-mat-2d').hidden = state.mat === 'stack' && !side; $('pg-mat-stack').hidden = state.mat !== 'stack' || side;
  $('pg-mat-2d-note').hidden = side; $('pg-side-mat').hidden = !side; $('pg-side-d').checked = !!state.sideDisp; $('pg-side-d').disabled = !!state.custom;
  document.querySelectorAll('[data-mat]').forEach(b => { b.disabled = !!state.custom || side; });
  const st = state.stack, pf = stackOf(st);
  $('pg-pf').value = st.id; $('pg-pf-t').value = pf.t; $('pg-pf-s').value = pf.slab; $('pg-pf-d').checked = !!st.disp;
  $('pg-pf-t-o').textContent = Math.round(1000 * pf.t) + ' nm'; $('pg-pf-s-o').textContent = pf.slab > 0 ? Math.round(1000 * pf.slab) + ' nm' : 'none (strip)';
  ['pg-pf', 'pg-pf-t', 'pg-pf-s', 'pg-pf-d'].forEach(id => { $(id).disabled = !!state.custom; });
  // what the stack gives at the band centre, and how fast the core index falls with wavelength
  const lc = (state.sim.lmin + state.sim.lmax) / 2, r = platformIndices(pf, lc), a = platformIndices(pf, lc - 0.01), b = platformIndices(pf, lc + 0.01);
  $('pg-pf-info').textContent = isFinite(r.core)
    ? 'At ' + Math.round(1000 * lc) + ' nm the core’s slab index is ' + r.core.toFixed(4) + ' and the region beside it ' + r.side.toFixed(4) + '; the core index falls by ' + Math.abs((b.core - a.core) / 0.02).toFixed(3) + ' per µm of wavelength. The 2D model takes these as its indices (the effective-index method, like varFDTD); TE-like only.'
    : 'This stack guides no TE mode at ' + Math.round(1000 * lc) + ' nm: make the core thicker.';
}

function seg(attr, get, set) {
  document.querySelectorAll('[data-' + attr + ']').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset[attr]) === String(get()) ? 'true' : 'false');
    if (!b._wired) { b._wired = true; b.addEventListener('click', () => { set(b.dataset[attr]); seg(attr, get, set); }); }
  });
}
function syncSim() {
  const s = state.sim;
  $('pg-lmin').value = Math.round(1000 * s.lmin); $('pg-lmax').value = Math.round(1000 * s.lmax);
  $('pg-points').value = String(s.points);
  $('pg-N').value = s.N; $('pg-pml').value = s.pml; $('pg-courant').value = s.courant;
  $('pg-decay').value = String(s.decayDb); $('pg-maxps').value = s.maxPs; $('pg-auto').checked = state.auto;
  outputs();
  seg('src', () => s.cw ? 'cw' : 'pulse', v => { s.cw = v === 'cw'; changed(); });
  seg('eng', () => s.engine, v => { s.engine = v; changed(); });
  seg('spd', () => state.speed, v => { state.speed = v; updateHash(); if (S) S.k = S.E.kind === 'gpu' ? 400 : 8; });
  syncMaterials();
}
function outputs() {
  const s = state.sim, G = S && S.G;
  const lc = (s.lmin + s.lmax) / 2;
  let nmax = state.custom ? (G ? G.nmax : state.core) : Math.max(state.core, state.clad);
  if (!state.custom && state.mat === 'stack') { const r = platformIndices(stackOf(state.stack), lc); if (isFinite(r.core)) nmax = Math.max(r.core, r.side); }
  $('pg-N-o').textContent = s.N + ' · Δx ' + (1000 * lc / (nmax * s.N)).toFixed(0) + ' nm';
  $('pg-pml-o').textContent = s.pml + ' cells';
  $('pg-courant-o').textContent = (+s.courant).toFixed(2);
}
function wireSim() {
  const s = state.sim;
  const num = (id, fn) => $(id).addEventListener('change', () => { fn(+$(id).value); syncSim(); changed(); });
  num('pg-lmin', v => { if (v >= 400 && v <= 3000) s.lmin = v / 1000; if (s.lmin >= s.lmax) s.lmax = s.lmin + 0.01; });
  num('pg-lmax', v => { if (v >= 400 && v <= 3000) s.lmax = v / 1000; if (s.lmax <= s.lmin) s.lmin = s.lmax - 0.01; });
  num('pg-points', v => { s.points = v; });
  num('pg-decay', v => { s.decayDb = v; });
  num('pg-maxps', v => { if (v > 0) s.maxPs = Math.min(100, v); });
  const rng = (id, fn) => $(id).addEventListener('input', () => { fn(+$(id).value); outputs(); changed(); });
  rng('pg-N', v => { s.N = v; }); rng('pg-pml', v => { s.pml = v; }); rng('pg-courant', v => { s.courant = v; });
  $('pg-auto').addEventListener('change', () => { state.auto = $('pg-auto').checked; updateHash(); });
}

// ---------------------------------------------------------------- the scene as JSON
function geometryOf(sc) { const g = { size: sc.size, background: sc.background, structures: sc.structures, source: sc.source, ports: sc.ports }; if (sc.materials) g.materials = sc.materials; return g; }
function fillJson() {
  const ta = $('pg-json'); if (document.activeElement === ta) return;
  try { ta.value = JSON.stringify(geometryOf(makeScene(state)), null, 1).replace(/\[\s+([-\d.e]+),\s+([-\d.e]+)\s+\]/g, '[$1, $2]'); } catch (e) { /* keep what is there */ }
  $('pg-json-err').textContent = '';
}
function applyJson(text) {
  const err = $('pg-json-err');
  let o;
  try { o = JSON.parse(text); } catch (e) { err.textContent = 'Not valid JSON: ' + e.message; return; }
  if (!o || !Array.isArray(o.size) || !Array.isArray(o.structures) || !o.source || !Array.isArray(o.ports)) { err.textContent = 'The scene needs size, background, structures, source and ports.'; return; }
  const geo = { size: o.size, background: o.background == null ? 1 : o.background, structures: o.structures, source: o.source, ports: o.ports };
  if (o.materials && typeof o.materials === 'object') geo.materials = o.materials;
  const s = state.sim;
  if (o.wavelength) { if (o.wavelength.min) s.lmin = +o.wavelength.min; if (o.wavelength.max) s.lmax = +o.wavelength.max; if (o.wavelength.n) s.points = +o.wavelength.n; }
  try { buildGrid(Object.assign({}, geo, { wavelength: { min: s.lmin, max: s.lmax, n: 3 }, grid: { cellsPerWavelength: Math.min(8, s.N) }, pml: s.pml, courant: s.courant })); }
  catch (e) { err.textContent = e.message; return; }
  err.textContent = '';
  state.custom = geo; $('pg-preset').value = 'custom';
  buildParams(); syncMaterials(); syncSim();
  clearTimeout(pending); rebuild(true); updateHash();
}

// ---------------------------------------------------------------- GDS import
let GDS = null;
function gdsInfo(t) { $('pg-gds-info').textContent = t; }
async function gdsLoad(file) {
  try {
    const lib = parseGds(await file.arrayBuffer());
    GDS = { lib, name: file.name };
    const cs = $('pg-gds-cell'); cs.textContent = '';
    const names = lib.tops.concat([...lib.cells.keys()].filter(k => !lib.tops.includes(k)));
    names.forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n + (lib.tops.includes(n) ? ' (top)' : ''); cs.appendChild(o); });
    gdsCell();
    $('pg-gds').hidden = false;
  } catch (e) { gdsInfo('Could not read ' + file.name + ': ' + e.message); $('pg-gds').hidden = true; }
}
function gdsCell() {
  const flat = flatten(GDS.lib, $('pg-gds-cell').value), rows = layerTable(flat);
  GDS.flat = flat;
  const ls = $('pg-gds-layer'), ss = $('pg-gds-slab'); ls.textContent = ''; ss.textContent = '';
  const none = document.createElement('option'); none.value = ''; none.textContent = 'none'; ss.appendChild(none);
  rows.forEach(r => { const t = r.key + ': ' + r.count + ' polygon' + (r.count === 1 ? '' : 's') + ', ' + r.area.toFixed(1) + ' µm²'; [ls, ss].forEach(s => { const o = document.createElement('option'); o.value = r.key; o.textContent = t; s.appendChild(o); }); });
  if (rows.some(r => r.key === '1/0')) ls.value = '1/0';
  gdsInfo(GDS.name + ': ' + GDS.lib.cells.size + ' cell' + (GDS.lib.cells.size === 1 ? '' : 's') + ', ' + rows.length + ' layer' + (rows.length === 1 ? '' : 's') + ' in this one' + (flat.truncated ? ' (only the first 60,000 polygons were read)' : '') + '.');
}
function gdsBuild() {
  try {
    const stack = state.mat === 'stack', sc = makeScene(state);
    const r = sceneFromLayers(GDS.flat, $('pg-gds-layer').value, {
      core: stack ? 'core' : state.core, background: stack ? 'side' : state.clad, slab: stack ? 'side' : state.clad,
      slabKey: $('pg-gds-slab').value || null, materials: stack ? sc.materials : null, margin: 2.0 });
    state.custom = r.scene; $('pg-preset').value = 'custom';
    buildParams(); syncMaterials(); syncSim(); fillJson();
    clearTimeout(pending); rebuild(false); updateHash();
    gdsInfo('Built a ' + r.bbox[0].toFixed(1) + ' × ' + r.bbox[1].toFixed(1) + ' µm scene with ' + r.ports + ' port' + (r.ports === 1 ? '' : 's') + ' and the source on the first. Press Run; check the ports in the JSON panel if they need adjusting.');
  } catch (e) { gdsInfo('Could not build a scene: ' + e.message); }
}

// ---------------------------------------------------------------- export to full solvers
async function exportScript() {
  const tool = $('pg-exp-tool').value, title = state.custom ? 'custom scene' : presetById(state.preset).name;
  try {
    const py = await scriptFor(tool, makeScene(state), title);
    saveFile(title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + tool + '.py', py, 'text/x-python');
    $('pg-exp-info').textContent = TOOLS[tool].install;
  } catch (e) { $('pg-exp-info').textContent = 'Could not build the script: ' + e.message; }
}
async function exportColab() {
  const tool = $('pg-exp-tool').value, json = JSON.stringify(makeScene(state));
  let copied = false;
  try { await navigator.clipboard.writeText(json); copied = true; } catch (e) { /* no clipboard: the notebook keeps its example */ }
  window.open(colabUrl(tool), '_blank', 'noopener');
  $('pg-exp-info').textContent = copied ? 'The scene is on your clipboard: paste it into the notebook’s scene cell. ' + TOOLS[tool].install : 'Copy the scene from the JSON panel into the notebook’s scene cell. ' + TOOLS[tool].install;
}

// ---------------------------------------------------------------- sharing: the whole set-up in the link
// the set-up as one object: what a link carries (the circuit only once it differs from its preset, or when its tab is
// open) or, with full, everything a project file keeps
function stateObject(full) {
  const o = { v: 1, preset: state.preset, p: state.p, core: state.core, clad: state.clad, mat: state.mat, stack: state.stack, sim: state.sim, s3: state.s3, view: state.view, speed: state.speed, auto: state.auto };
  if (state.custom) o.custom = state.custom;
  if (state.sideDisp) o.sideDisp = true;
  const tab = currentTab(); if (tab !== 'fdtd') o.tab = tab;
  const ci = circShare(full || tab === 'circ'); if (ci) o.ci = ci;
  return o;
}
async function encodeState() {
  const json = JSON.stringify(stateObject());
  try {
    if (window.CompressionStream) {
      const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
      return 'z' + b64u(new Uint8Array(buf));
    }
  } catch (e) { /* fall back to plain */ }
  return 'j' + b64u(new TextEncoder().encode(json));
}
async function decodeState(h) {
  const kind = h[0], bytes = unb64u(h.slice(1));
  let json;
  if (kind === 'z') json = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  else if (kind === 'j') json = new TextDecoder().decode(bytes);
  else return null;
  return JSON.parse(json);
}
function b64u(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
let hashT = 0, hashCirc = null, hashTab = null;
function updateHash() {
  clearTimeout(hashT);
  hashT = setTimeout(async () => { const h = await encodeState(); history.replaceState(null, '', '#' + h); }, 300);
}
async function readHash() {
  const h = location.hash.slice(1);
  if (!h) return;
  try {
    const o = await decodeState(h);
    if (!o) return;
    applyState(o);
  } catch (e) { toast('The link could not be read; starting from the default set-up.'); }
}
function applyState(o) {
  {
    if (o.preset && PRESETS.some(p => p.id === o.preset)) state.preset = o.preset;
    if (o.p && typeof o.p === 'object') Object.keys(o.p).forEach(k => { if (isFinite(+o.p[k])) state.p[k] = +o.p[k]; });
    if (+o.core >= 1) state.core = +o.core; if (+o.clad >= 1) state.clad = +o.clad;
    if (o.mat === 'stack') state.mat = 'stack';
    state.sideDisp = o.sideDisp === true;
    if (o.stack && PLATFORMS.some(p => p.id === o.stack.id)) state.stack = { id: o.stack.id, t: +o.stack.t || 0, slab: +o.stack.slab || 0, disp: o.stack.disp !== false };
    if (o.sim) Object.keys(DEFAULT_SIM).forEach(k => { if (o.sim[k] !== undefined) state.sim[k] = typeof DEFAULT_SIM[k] === 'number' ? +o.sim[k] : o.sim[k]; });
    if (o.s3) { if (+o.s3.d >= 0.02 && +o.s3.d <= 0.1) state.s3.d = +o.s3.d; if (+o.s3.pad >= 0.3 && +o.s3.pad <= 3) state.s3.pad = +o.s3.pad; }
    if (['hz', 'dft', 'e', 'eps'].includes(o.view)) state.view = o.view;
    if (o.speed === 'slow') state.speed = 'slow';
    if (o.auto === false) state.auto = false;
    if (o.custom && Array.isArray(o.custom.structures)) state.custom = o.custom;
    if (o.ci && typeof o.ci === 'object') hashCirc = o.ci;
    if (TABS.includes(o.tab)) hashTab = o.tab;
  }
}
// a project file: the set-up, the circuit and its layout (the places are in its netlist), and the Python editor
function saveProject() {
  const name = (state.custom ? 'custom' : state.preset) + ('-' + circuitName());
  const proj = { kind: 'photonics-playground-project', version: 1, saved: new Date().toISOString(), state: stateObject(true), python: pyState() };
  saveFile('playground-' + name.replace(/[^A-Za-z0-9_-]+/g, '_') + '.json', JSON.stringify(proj, null, 1), 'application/json');
  toast('Saved the project: Open brings all of it back, here or in another browser.');
}
async function openProject(file) {
  try {
    const proj = JSON.parse(await file.text());
    if (!proj || proj.kind !== 'photonics-playground-project' || !proj.state) throw new Error('not a playground project file');
    hashCirc = null; hashTab = null; state.custom = null; state.p = {}; Object.assign(state.sim, DEFAULT_SIM);
    applyState(proj.state);
    $('pg-preset').value = state.custom ? 'custom' : state.preset;
    buildParams(); syncMaterials(); syncSim(); fillJson(); refresh3D();
    if (hashCirc) circRestore(hashCirc);
    setPyState(proj.python);
    selectTab(hashTab || 'fdtd');
    clearTimeout(pending); await rebuild(false); updateHash();
    toast('Opened ' + file.name + (proj.saved ? ', saved ' + new Date(proj.saved).toLocaleString() : '') + '.');
  } catch (e) { toast('Could not open ' + file.name + ': ' + e.message); }
}
// readable links, as the book's worked examples use: ?device=gc&per=0.6 (a 2D FDTD device and its sliders), ?circuit=mzi,
// ?layout=ring, ?active=heater (or pn, eo, pd), ?tab=xsec, ?lab=12. They apply once and leave the address, so that a
// reload keeps what was changed since (in the #link, as always).
const QUERY = new URLSearchParams(location.search);
function readQuery() {
  const dev = QUERY.get('device');
  if (dev && PRESETS.some(p => p.id === dev)) {
    const pr = presetById(dev), ps = pr.sim || {};
    state.custom = null; state.preset = dev; state.p = {};
    pr.params.forEach(q => { const v = QUERY.get(q.k); if (v != null && v !== '' && isFinite(+v)) state.p[q.k] = clamp(+v, q.min, q.max); });
    state.sim.points = ps.points || DEFAULT_SIM.points; state.sim.maxPs = ps.maxPs || DEFAULT_SIM.maxPs;
    ['lmin', 'lmax', 'N'].forEach(k => { state.sim[k] = ps[k] != null ? ps[k] : DEFAULT_SIM[k]; });
    hashTab = 'fdtd'; hashCirc = null;
  }
  const tab = QUERY.get('tab'); if (TABS.includes(tab)) hashTab = tab;
}
function applyQuery() {   // the tabs' own links, once every tab has started
  const pick = (selId, v) => { const s = $(selId); if (!s || ![...s.options].some(o => o.value === v)) return false; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); return true; };
  const c = QUERY.get('circuit'), l = QUERY.get('layout'), a = QUERY.get('active'), v = QUERY.get('inverse');
  if (c && pick('pg-ci-preset', c)) selectTab('circ');
  if (v && pick('pg-inv-tpl', v)) selectTab('inv');
  if (l && pick('pg-ci-preset', l)) selectTab('lay');
  if (a && pick('pg-ac-eff', a)) selectTab('act');
  if ([...QUERY.keys()].length) history.replaceState(null, '', location.pathname + location.hash);
}
async function copyLink() {
  const h = await encodeState(); history.replaceState(null, '', '#' + h);
  try { await navigator.clipboard.writeText(location.href); toast('Link copied: it opens this exact set-up.'); }
  catch (e) { toast('Copy the address bar: it holds this set-up.'); }
}
function saveFile(name, text, type) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------- theme
function setThemeButton() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  $('pg-theme').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}

// ---------------------------------------------------------------- start-up
async function init() {
  await readHash();
  readQuery();
  buildPresetSelect(); buildParams(); buildMaterials(); wireSim(); syncSim(); fillJson(); wireTabs();
  const ctx = { state, makeScene, toast, saveFile, savePng, solveWaveguide: o => { selectTab('xsec'); return solveWaveguide(o); }, pauseMain: () => { if (running) pause(); pausedByTab = false; },
    stackChanged: () => { syncMaterials(); changed(); }, saveState: updateHash,
    last2D: () => S && S.spec && S.spec.ok && !S.G.cw ? { sc: S.sc, sp: S.spec, G: S.G } : null };
  initSweep(ctx); initPy(ctx); init3D(ctx);
  // the layout editor draws over the field picture in its coordinates and applies each change as a custom scene
  initEditor({ state, toast, geometry: () => geometryOf(makeScene(state)),
    view: () => S && VIEW ? { x0: VIEW.x0, y0: VIEW.y0, sc: VIEW.sc, bh: VIEW.bh, d: S.G.d, P: S.G.P } : null,
    commit: geo => { state.custom = geo; $('pg-preset').value = 'custom'; buildParams(); syncMaterials(); syncSim(); changed(); } });
  // the inverse design tab hands its result over as a custom scene, to be run here
  ctx.useScene = (geo, band) => {
    state.custom = geo; state.mat = '2d'; if (band) { state.sim.lmin = band.lmin; state.sim.lmax = band.lmax; if (band.N) { state.sim.N = band.N; state.sim.points = 101; } }
    $('pg-preset').value = 'custom'; buildParams(); syncMaterials(); syncSim(); selectTab('fdtd', true);
    clearTimeout(pending); fillJson(); refresh3D(); rebuild(true); updateHash();
  };
  initInv(ctx);
  ctx.presetName = () => presetById(state.preset).name;
  initCirc(ctx);
  // the Active devices tab hands a solved cross-section to the Circuits tab as a part
  ctx.addActive = (data, L) => { selectTab('circ', true); addActive(data, L); };
  initAct(ctx);
  initLay(ctx);
  if (hashCirc) circRestore(hashCirc);   // a link that carries a circuit, or opens another tab
  if (hashTab && hashTab !== 'fdtd') selectTab(hashTab);
  // ?lab=12 (the Hands-On Labs' button): the Python tab with that lab's script in the editor
  const labQ = QUERY.get('lab');
  // (a lab that needs tools with no browser build opens the tab that comes closest, with a note)
  const labL = labQ && LABS.find(l => l.n === +labQ);
  if (labL && !labL.file) { selectTab(labL.tab); toast('Lab ' + labL.n + ' needs ' + labL.local + ', so it runs on your computer; the ' + labL.tabName + ' tab is the nearest thing here.'); }
  else if (labQ) { selectTab('py'); openLab(labQ); }
  applyQuery();
  seg('view', () => state.view, v => { state.view = v; updateHash(); if (S && (v === 'dft' || v === 'e') && !running && S.n) refreshFields(); else draw(); });
  seg('spec', () => state.spec, v => { state.spec = v; TIPX = -1; drawSpec(); fillTable(); });
  seg('db', () => state.db ? '1' : '0', v => { state.db = v === '1'; drawSpec(); });
  $('pg-run').addEventListener('click', () => { if (running) { pause(); return; } pausedByTab = false; if (currentTab() !== 'fdtd') selectTab('fdtd'); start(); });
  // the side columns: shown or hidden, remembered
  const panels = { ctl: true, res: true };
  try { Object.assign(panels, JSON.parse(localStorage.getItem('oph-panels') || '{}')); } catch (e) { /* private mode */ }
  const applyPanels = () => {
    const m = document.querySelector('.pg-main'); m.classList.toggle('pg-noctl', !panels.ctl); m.classList.toggle('pg-nores', !panels.res);
    $('pg-hide-ctl').setAttribute('aria-pressed', panels.ctl ? 'true' : 'false'); $('pg-hide-res').setAttribute('aria-pressed', panels.res ? 'true' : 'false');
  };
  [['pg-hide-ctl', 'ctl'], ['pg-hide-res', 'res']].forEach(([id, k]) => $(id).addEventListener('click', () => {
    panels[k] = !panels[k]; applyPanels(); try { localStorage.setItem('oph-panels', JSON.stringify(panels)); } catch (e) { /* private mode */ }
  }));
  applyPanels();
  // the side columns' cards fold up under their headings: what a run needs starts open (the device, its materials,
  // the simulation settings, the spectrum, the table at λ0 and the grid checks), the rest folded; choices are kept
  const FOLD_OPEN = new Set(['device', 'materials', 'simulation', 'spectrum', 'at', 'gridandchecks']);
  let folds = {}; try { folds = JSON.parse(localStorage.getItem('oph-folds') || '{}'); } catch (e) { /* private mode */ }
  document.querySelectorAll('.pg-side.pg-controls > section.pg-card, .pg-side.pg-results > section.pg-card').forEach(sec => {
    const head = sec.querySelector(':scope > h3, :scope > .pg-card-h'), h3 = head && (head.tagName === 'H3' ? head : head.querySelector('h3'));
    if (!h3) return;
    const key = h3.textContent.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 24) || 'card';
    const b = document.createElement('button'), ic = document.createElement('span');
    b.type = 'button'; b.className = 'pg-fold'; ic.className = 'pg-fold-ic'; ic.setAttribute('aria-hidden', 'true');
    b.appendChild(ic); while (h3.firstChild) b.appendChild(h3.firstChild); h3.appendChild(b); head.classList.add('pg-card-top');
    const set = open => { sec.classList.toggle('pg-folded', !open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    set(key in folds ? !!folds[key] : FOLD_OPEN.has(key));
    b.addEventListener('click', () => {
      const open = sec.classList.contains('pg-folded'); set(open); folds[key] = open;
      try { localStorage.setItem('oph-folds', JSON.stringify(folds)); } catch (e) { /* private mode */ }
    });
  });
  // the tool tabs' long introductions show their first sentence or two, and the rest behind Read more
  document.querySelectorAll('.pg-more-btn').forEach(b => {
    const parts = b.getAttribute('aria-controls').split(' ').map($), home = b.parentNode, last = parts[parts.length - 1];
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      parts.forEach(el => { el.hidden = !open; });
      b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Read less' : 'Read more';
      if (last.tagName === 'P') { (open ? last : home).appendChild(b); b.focus(); }
    });
  });
  wireZoom();
  $('pg-reset').addEventListener('click', () => { clearTimeout(pending); rebuild(false); });
  $('pg-share').addEventListener('click', copyLink);
  $('pg-proj-save').addEventListener('click', saveProject);
  $('pg-tour-btn').addEventListener('click', startTour);
  maybeTour();
  $('pg-proj-open').addEventListener('click', () => $('pg-proj-file').click());
  $('pg-proj-file').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (f) openProject(f); ev.target.value = ''; });
  $('pg-csv').addEventListener('click', downloadCsv);
  $('pg-theme').addEventListener('click', () => {
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('oph-theme', t); } catch (e) { /* private mode */ }
    setThemeButton(); drawSpec(); fillTable(); drawMode(); drawSweep(); redrawPy(); redraw3D(); redrawInv(); redrawCirc(); redrawAct(); redrawLay();
  });
  setThemeButton();
  $('pg-json-apply').addEventListener('click', () => applyJson($('pg-json').value));
  $('pg-json-dl').addEventListener('click', () => saveFile((state.custom ? 'custom' : state.preset) + '-scene.json', $('pg-json').value, 'application/json'));
  $('pg-json-file').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (!f) return; f.text().then(t => { $('pg-json').value = t; applyJson(t); }); ev.target.value = ''; });
  $('pg-json-d').addEventListener('toggle', () => { if ($('pg-json-d').open) fillJson(); });
  $('pg-gds-file').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (f) gdsLoad(f); ev.target.value = ''; });
  $('pg-gds-cell').addEventListener('change', gdsCell);
  $('pg-gds-build').addEventListener('click', gdsBuild);
  $('pg-exp-py').addEventListener('click', exportScript);
  $('pg-exp-colab').addEventListener('click', exportColab);
  const fc = $('pg-field');
  fc.addEventListener('pointermove', hover); fc.addEventListener('pointerleave', () => { $('pg-hover').hidden = true; });
  const spc = $('pg-spec');
  spc.addEventListener('pointermove', specPointer); spc.addEventListener('pointerleave', () => { TIPX = -1; drawSpec(); });
  spc.addEventListener('focus', () => { if (S && S.spec && TIPX < 0) { TIPX = Math.floor(S.G.nf / 2); drawSpec(); } });
  spc.addEventListener('blur', () => { TIPX = -1; drawSpec(); });
  spc.addEventListener('keydown', ev => {
    if (!S || !S.spec) return;
    const nf = S.G.nf, st = ev.shiftKey ? 10 : 1;
    if (ev.key === 'ArrowRight') TIPX = Math.min(nf - 1, (TIPX < 0 ? 0 : TIPX) + st); else if (ev.key === 'ArrowLeft') TIPX = Math.max(0, (TIPX < 0 ? nf - 1 : TIPX) - st); else return;
    ev.preventDefault(); drawSpec();
  });
  const ro = new ResizeObserver(() => { const t = currentTab(); if (t === 'fdtd') draw(); drawSpec(); drawMode(); if (t === 'sweep') drawSweep(); if (t === 'xsec') redrawPy(); });
  [$('pg-wrap'), $('pg-chart'), $('pg-sw-line'), $('pg-xs-field'), document.querySelector('.pg-chart.pg-mode')].forEach(el => el && ro.observe(el));
  document.addEventListener('keydown', ev => { if (ev.key === ' ' && ev.target === document.body) { ev.preventDefault(); if (running) pause(); else start(); } });
  await rebuild(!RM);
}
async function refreshFields() { if (!S || !S.E || running) return; await S.E.run(new Float32Array(0), 0, 0, { hz: true, dft: true }); draw(); }

init();
