// Photonics Playground: the 3D tab. The current device on its layer stack in a full-vector 3D FDTD on the graphics card:
// first a short normalization run (the input guide alone, for the power the source puts in), then the device. Shows the
// device in 3D (pg-3dview.js: turn it with the mouse, the field as a glowing volume or a slice through the core; a flat
// top view as before), the power flowing through a port's cross-section, the spectra, and a table at the centre
// wavelength beside the 2D result when the FDTD tab has one for the same device.
import { build3D, buildRef3D, stepTable3D, Analyzer3D, energy3D, C_UM_FS, pmlCells } from './pg-3d.js';
import { Gpu3D, MAX_STEPS_3D, volDims } from './pg-3d-gpu.js';
import { PLATFORMS, platformIndices } from './pg-materials.js';
import { stackOf } from './pg-presets.js';
import { lineChart, LUT_HZ, LUT_MAG } from './pg-chart.js';
import { packSetup, unpackResult, HEADLESS_MAX } from './pg-3drun.js';

export const DEFAULT_3D = { d: 0.044, pad: 0.7 };
// the last two are mostly for runs headless (the Run it headless section), beyond the page's 9 million cells
const GRIDS = [[0.055, 'coarse: 55 nm'], [0.044, 'medium: 44 nm'], [0.037, 'fine: 37 nm'], [0.0275, 'finer: 28 nm'], [0.022, 'very fine: 22 nm'], [0.0183, 'finest: 18 nm']];
const MAX_CELLS = 9e6, PML = 10, NF = 41;
const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const fmtPct = v => !isFinite(v) ? '–' : (100 * v >= 10 ? (100 * v).toFixed(1) : 100 * v >= 0.1 ? (100 * v).toFixed(2) : (100 * v).toPrecision(2)).replace('-', '−') + ' %';
const fmtDb = v => !(v > 0) ? '–' : (10 * Math.log10(v)).toFixed(2).replace('-', '−');
let ctx = null, R = null, busy = false, cancel = false, view = 'dft', spec = 'total', db = false, speed = 0;
// the 3D view: look is 'volume', 'slice' or 'flat'; V the View3D once three.js has loaded
let look = 'volume', V = null, vState = '', vTimer = 0;
// a run headless: the command's set-up is rebuilt a moment after each change; cardMax the largest grid this graphics
// card's buffers allow (its memory may allow fewer)
let hlTimer = 0, hlSeq = 0, cardMax = 0;

// ---------------------------------------------------------------- the set-up
function stack3() {
  const s = ctx.state, pf = stackOf(s.stack), lc = (s.sim.lmin + s.sim.lmax) / 2, r = platformIndices(pf, lc), pad = s.s3.pad;
  return { pf, lc, st: { nCore: r.nCore, nBox: r.nBox, nClad: r.nClad, t: pf.t, slab: pf.slab, below: pad, above: pad } };
}
// what decides the device's geometry, for the "changed since this run" note and the 2D comparison
function geoKey(sc) { return JSON.stringify([sc.size, sc.structures.map(x => { const o = Object.assign({}, x, { hole: x.n === sc.background }); delete o.n; delete o.material; return o; }), sc.source, sc.ports]); }
function keyOf() { const s = ctx.state; return geoKey(ctx.makeScene(s)) + JSON.stringify([stackOf(s.stack), s.s3, s.sim.lmin, s.sim.lmax]); }

function estimate() {
  let sc; try { sc = ctx.makeScene(ctx.state); } catch (e) { return null; }
  const { st } = stack3(), d0 = ctx.state.s3.d, kt = Math.max(3, Math.round(st.t / d0)), d = st.t / kt;
  const nx = Math.max(8, Math.round(sc.size[0] / d)) + 2 * PML, ny = Math.max(8, Math.round(sc.size[1] / d)) + 2 * PML;
  const nz = Math.round(st.below / d) + kt + Math.round(st.above / d) + 2 * PML, N = (nx + 1) * (ny + 1) * (nz + 1);
  // six field components and three of 1/eps per cell, twelve split parts in the absorbing layers, the view's volume
  const g = { nx, ny, nz, P: PML, kHi: nz - PML };
  return { d, nx, ny, nz, N, mb: (N * 36 + 48 * pmlCells(g) + 16 * volDims(g).Nv) / 1e6 };
}

export function refresh3D() {
  if (!ctx) return;
  const s = ctx.state, pf = stackOf(s.stack);
  $('pg-3d-pf').value = s.stack.id; $('pg-3d-t').value = +pf.t.toFixed(3); $('pg-3d-s').value = +pf.slab.toFixed(3);
  $('pg-3d-d').value = String(s.s3.d); $('pg-3d-pad').value = s.s3.pad;
  ['pg-3d-pf', 'pg-3d-t', 'pg-3d-s'].forEach(id => { $(id).disabled = busy; });
  const e = estimate(), el = $('pg-3d-est');
  if (!e) { el.textContent = 'The scene has an error: see the JSON panel.'; return; }
  const big = e.N > MAX_CELLS, sec = speed ? e.N * 7000 / speed : e.N * 7000 / 2e8;
  el.textContent = 'Grid ' + e.nx + ' × ' + e.ny + ' × ' + e.nz + ' = ' + (e.N / 1e6).toFixed(2) + ' million cells of ' + (1000 * e.d).toFixed(1) + ' nm, about ' + Math.round(e.mb) + ' MB on the graphics card. ' +
    (e.N > HEADLESS_MAX ? 'That is more than even a run headless takes (200 million): choose a coarser grid or a smaller device.'
      : big ? 'That is more than this page runs (9 million): choose a coarser grid, or open Run it headless below, which goes as far as the graphics card’s memory.'
      : 'A run takes about ' + (sec < 90 ? Math.max(5, Math.round(sec / 5) * 5) + ' s' : Math.round(sec / 60) + ' min') + (speed ? ' on this graphics card.' : ' on a laptop graphics card.'));
  $('pg-3d-run').disabled = big && !busy;
  if (R && !busy) {
    $('pg-3d-stale').hidden = R.key === keyOf();
    $('pg-3d-stale').textContent = R.loaded ? 'This result was opened from a file, and the set-up here is not the same as its device.' : 'The set-up has changed since this run: run it again to update the results.';
  }
  if (hlOpen()) { clearTimeout(hlTimer); hlTimer = setTimeout(updateHl, 150); }
  if (!busy && look !== 'flat' && !$('pg-p-3d').hidden) { clearTimeout(vTimer); vTimer = setTimeout(updateView, 60); }
}

// ---------------------------------------------------------------- the run
async function run() {
  if (busy) { cancel = true; return; }
  if (!navigator.gpu) { status('The 3D solver needs WebGPU (a recent Chrome, Edge or Safari); this browser has none.'); return; }
  const e = estimate(); if (!e || e.N > MAX_CELLS) { refresh3D(); return; }
  ctx.pauseMain();
  busy = true; cancel = false; setBtn(); refresh3D();
  const t0 = performance.now(), sc = ctx.makeScene(ctx.state), { pf, st } = stack3();
  let G, Gr;
  try { G = build3D(sc, st, { d0: ctx.state.s3.d, P: PML, nf: NF }); Gr = buildRef3D(G); }
  catch (err) { status(err.message); busy = false; setBtn(); refresh3D(); return; }
  R = { G, Gr, A: new Analyzer3D(G), Ar: Gr ? new Analyzer3D(Gr) : null, refOk: false, sc, pf, st, key: keyOf(), geo: geoKey(sc), n: 0, nr: 0, sp: null,
    top: null, re: null, im: null, why: '', t0, wall: 0, amp: 0, ampPk: 0, img: prepare(G), phase: 'ref', gpu: 0, vol: null, volAmp: 0, volPk: 0, pm: null };
  $('pg-3d-stale').hidden = true;
  fillPorts(); draw(); drawXs(); drawSpec(); fillTable(); showGrid();
  try {
    if (Gr) { await loop(Gr, R.Ar, 'ref'); R.refOk = !cancel; }
    if (!cancel) { R.phase = 'dev'; await loop(G, R.A, 'dev'); }
  } catch (err) { R.why = 'error'; status('The 3D run stopped: ' + err.message); }
  R.wall = (performance.now() - t0) / 1000;
  busy = false; setBtn();
  if (R.n && R.phase === 'dev') { R.sp = R.A.spectra(R.refOk ? R.Ar : null); }
  if (R.why !== 'error') status(R.why === 'decayed' ? 'Done in ' + R.wall.toFixed(1) + ' s: the energy decayed.' : R.why === 'time' ? 'Done in ' + R.wall.toFixed(1) + ' s: the time limit (Simulation card) came before the energy decayed, so the spectra are rough.' : 'Stopped after ' + R.wall.toFixed(1) + ' s.');
  $('pg-3d-bar').style.width = R.n ? '100%' : '0';
  draw(); drawXs(); drawSpec(); fillTable(); showGrid(); refresh3D();
}

async function loop(G, A, phase) {
  const E = await Gpu3D.create(G), dec = Math.pow(10, -ctx.state.sim.decayDb / 10), tMax = ctx.state.sim.maxPs * 1000, decDb = ctx.state.sim.decayDb;
  // the first batch from the grid size (about 0.2 s on a laptop GPU), then sized to take about 250 ms: one submission
  // that runs for seconds trips the operating system's GPU watchdog
  let n = 0, eMax = 0, low = 0, k = Math.max(4, Math.min(200, Math.round(4e7 / G.N))), lastSpec = 0, why = '', gpuMs = 0;
  try {
    while (!cancel) {
      // the whole volume comes back only while the 3D view shows it (a few MB a batch)
      const wantVol = phase === 'dev' && look === 'volume' && !!V && !$('pg-p-3d').hidden;
      const tb = performance.now(), T = stepTable3D(G, n, k), r = await E.run(T.tab, k, T.steps.length, { slices: true, vol: wantVol }), dtb = performance.now() - tb;
      A.add(r.rec, T.steps); n += k; gpuMs += dtb;
      k = Math.max(4, Math.min(MAX_STEPS_3D, Math.round(k * Math.min(2, 250 / Math.max(1, dtb)))));   // about four batches a second
      const sl = E.slices(), e = energy3D(G, sl.top); eMax = Math.max(eMax, e);
      const fs = n * G.dt * G.d / C_UM_FS, past = n * G.dt > G.tEnd, down = eMax > 0 && e > 0 ? -10 * Math.log10(e / eMax) : 0;
      if (past && e < dec * eMax) low++; else low = 0;
      const prog = (past ? 0.5 + 0.5 * Math.min(1, down / decDb) : 0.5 * n * G.dt / G.tEnd);
      speed = G.N * n / (gpuMs / 1000);
      if (phase === 'ref') {
        R.nr = n; $('pg-3d-bar').style.width = (20 * prog).toFixed(1) + '%';
        status('Normalization run (the input guide alone): ' + Math.round(fs) + ' fs, energy down ' + down.toFixed(0) + ' dB');
      } else {
        R.n = n; R.top = sl.top; R.re = sl.re; R.im = sl.im; $('pg-3d-bar').style.width = (20 + 80 * prog).toFixed(1) + '%';
        topAmp(G);
        if (wantVol) takeVol(E.vol());
        status('Device: ' + Math.round(fs) + ' fs, energy down ' + down.toFixed(0) + ' dB · ' + Math.round(speed / 1e6) + ' million cell updates per second');
        if (past && performance.now() - lastSpec > 700) { R.sp = A.spectra(R.refOk ? R.Ar : null); lastSpec = performance.now(); drawSpec(); fillTable(); drawXs(); }
        draw();
      }
      if (low >= 2) { why = 'decayed'; break; }
      if (fs >= tMax) { why = 'time'; break; }
    }
    // the volume at the end, so the 3D view can show it whatever it showed during the run
    if (phase === 'dev' && n) { await E.run(null, 0, 0, { vol: true }); takeVol(E.vol()); }
  } finally { E.dispose(); }
  if (phase === 'dev') { R.why = cancel ? 'stopped' : why; R.gpu = gpuMs / 1000; R.speed = speed; }
}

function status(t) { $('pg-3d-status').textContent = t; }
function setBtn() { $('pg-3d-run').textContent = busy ? 'Stop' : 'Run in 3D'; }

// ---------------------------------------------------------------- the top view
function prepare(G) {   // the index of the plane through the middle of the core: a faint fill, a grey map, the outlines
  const nx = G.nx, ny = G.ny;
  let eps = G.coreEps, emin = Infinity, emax = -Infinity;   // a result opened from a file brings its own
  if (!eps) { const Wx = G.Wx, base = (G.k0 + Math.floor(G.kt / 2)) * G.Sz; eps = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) eps[j * nx + i] = 1 / G.eiy[base + j * Wx + i]; }
  for (let p = 0; p < nx * ny; p++) { emin = Math.min(emin, eps[p]); emax = Math.max(emax, eps[p]); }
  const span = emax - emin || 1, mk = () => { const c = document.createElement('canvas'); c.width = nx; c.height = ny; return c; };
  const fill = mk(), map = mk(), edge = mk(), fld = mk();
  const fi = fill.getContext('2d').createImageData(nx, ny), mi = map.getContext('2d').createImageData(nx, ny), ei = edge.getContext('2d').createImageData(nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = j * nx + i, f = (eps[p] - emin) / span, o = 4 * ((ny - 1 - j) * nx + i);
    fi.data[o] = 157; fi.data[o + 1] = 179; fi.data[o + 2] = 204; fi.data[o + 3] = Math.round(64 * f);
    const gv = Math.round(18 + 200 * f); mi.data[o] = gv; mi.data[o + 1] = Math.round(gv * 1.02); mi.data[o + 2] = Math.min(255, Math.round(gv * 1.1 + 10)); mi.data[o + 3] = 255;
    const a = eps[p], dx = i < nx - 1 ? Math.abs(a - eps[p + 1]) : 0, dy = j < ny - 1 ? Math.abs(a - eps[p + nx]) : 0;
    if (Math.max(dx, dy) > 0.02 * a) { ei.data[o] = 220; ei.data[o + 1] = 232; ei.data[o + 2] = 248; ei.data[o + 3] = 150; }
  }
  fill.getContext('2d').putImageData(fi, 0, 0); map.getContext('2d').putImageData(mi, 0, 0); edge.getContext('2d').putImageData(ei, 0, 0);
  const fctx = fld.getContext('2d'), fimg = fctx.createImageData(nx, ny);
  return { fill, map, edge, fld, fctx, fimg, u32: new Uint32Array(fimg.data.buffer), emin, emax };
}

function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w: r.width, h: r.height };
}
function label(g, t, x, y, col, al) { g.textAlign = al || 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(10, 15, 28, 0.85)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); g.lineWidth = 1; }

// the running colour scale of H_z now: follows the peak down slowly, never below 3 % of the largest so far
function topAmp(G) {
  const Hz = R.top, P = G.P, Wx = G.Wx; let mx = 0;
  for (let j = P; j < G.ny - P; j++) for (let i = P; i < G.nx - P; i++) { const a = Math.abs(Hz[j * Wx + i]); if (a > mx) mx = a; }
  if (!(mx < 1e30)) mx = 1e30;
  R.ampPk = Math.max(R.ampPk, mx); R.amp = Math.max(mx, 0.985 * R.amp, 0.03 * R.ampPk);
}
function takeVol(v) {
  if (!v) return;
  let mx = 0; const a = v.now; for (let q = 0; q < a.length; q++) { const x = Math.abs(a[q]); if (x > mx) mx = x; }
  if (!(mx < 1e30)) mx = 1e30;
  R.vol = v; R.volPk = Math.max(R.volPk, mx); R.volAmp = Math.max(mx, 0.9 * R.volAmp, 0.03 * R.volPk);
}

export function draw() {
  if ($('pg-p-3d').hidden) return;
  const flat = look === 'flat' || !V;
  $('pg-3d-top').hidden = !flat; $('pg-3d-gl').hidden = flat; $('pg-3d-tools').hidden = flat;
  if (look !== 'flat' && !V) ensureView();
  if (flat) drawFlat(); else updateView();
}

// ---------------------------------------------------------------- the 3D view
function ensureView() {
  if (vState) return;
  vState = 'loading';
  import('./pg-3dview.js').then(async mod => {
    await mod.loadThree();
    V = new mod.View3D($('pg-3d-gl')); vState = 'ok';
    V.select($('pg-3d-port').value);
    const cv = V.r.domElement; cv.setAttribute('aria-label', 'The device in 3D. Drag to turn it, right-drag or shift-drag to move it, scroll or pinch to zoom; the arrow keys turn it and + and − zoom.');
    draw();
  }).catch(err => {
    vState = 'failed'; look = 'flat'; segAll();
    $('pg-3d-hint').textContent = 'The 3D view needs three.js from cdn.jsdelivr.net, which did not load (' + err.message + '), so this is the flat view.';
    draw();
  });
}
// what the 3D view draws: the run's device while it is current, else the set-up as it is now
function viewModel() {
  const live = R && (busy || R.loaded || R.key === keyOf());
  let sc, st;
  if (live) { sc = R.sc; st = R.st; } else { try { sc = ctx.makeScene(ctx.state); } catch (e) { return null; } st = stack3().st; }
  const src = sc.source ? { normal: sc.source.normal === 'y' ? 'y' : 'x', center: sc.source.center, span: +sc.source.span || 2, dir: sc.source.dir === '-' ? '-' : '+' } : null;
  return { live, m: { size: sc.size.slice(0, 2), structures: sc.structures.filter(x => x.layer !== 'slab').map(x => x.n === sc.background ? Object.assign({}, x, { hole: true }) : x), t: st.t, slab: st.slab, below: st.below, above: st.above, win: 0.6, src,
    ports: (sc.ports || []).map((p, k) => ({ name: p.name || 'port ' + (k + 1), normal: p.normal === 'y' ? 'y' : 'x', center: p.center, span: +p.span || 2, dir: p.dir })) } };
}
function updateView() {
  if (!V || $('pg-p-3d').hidden || look === 'flat') return;
  const vm = viewModel(); if (!vm) return;
  V.setModel(vm.m);
  const has = vm.live && R && R.top;
  V.setField(has ? { mode: view, show: look, G: R.G, top: R.top, re: R.re, im: R.im, amp: R.amp, vol: R.vol, volAmp: R.volAmp, ports: portMaps() } : null);
  const hint = !R ? 'Run in 3D to see the light in it.' : !vm.live ? 'The set-up has changed since the last run: this is the new device; run it to see the field.' : look === 'volume' && !R.vol ? 'The volume appears with the next batch of the run.' : '';
  $('pg-3d-hint').textContent = hint || (look === 'volume' ? (view === 'eps' ? 'The device to scale.' : view === 'dft' ? 'The glow is |H_z| at ' + Math.round(1000 * R.G.lc) + ' nm through the whole volume.' : 'H_z now through the whole volume: red +, blue −.') : 'The slice is the middle of the core, ' + Math.round(1000 * Math.floor(R.G.kt / 2) * R.G.d) + ' nm above the box.');
}
// the power through each output port at λ0 on its plane, on one scale
function portMaps() {
  const sp = R.sp; if (!sp || !sp.ok) return [];
  if (R.pm && R.pm.sp === sp) return R.pm.maps;
  const G = R.G, P = G.P, d = G.d, maps = []; let mx = 0;
  G.ports.forEach((o, pi) => {
    if (pi === G.srcPort) return;
    const r = portPower(pi), pl = o.pl;
    maps.push({ name: o.name, normal: o.normal, pos: (pl.k - P) * d, a0: (pl.a - P) * d, a1: (pl.b - P) * d, z0: (pl.ka - G.k0 - 0.5) * d, z1: (pl.kb - G.k0 - 0.5) * d, w: r.L, h: r.nzp, S: r.S });
    mx = Math.max(mx, r.mx);
  });
  maps.forEach(p => { p.max = mx; });
  R.pm = { sp, maps };
  return maps;
}

function drawFlat() {
  const cv = $('pg-3d-top'); if (!cv || $('pg-p-3d').hidden) return;
  const { g, w, h } = fit(cv);
  g.clearRect(0, 0, w, h);
  g.font = '11px "IBM Plex Mono", monospace';
  if (!R) { label(g, 'Run in 3D to see the field here.', w / 2, h / 2, 'rgba(200, 214, 235, 0.85)', 'center'); cv.setAttribute('aria-label', 'The 3D top view: nothing run yet.'); return; }
  const G = R.G, nx = G.nx, ny = G.ny, Wx = G.Wx, P = G.P, I = R.img;
  const pad = 24, sc = Math.min((w - 2 * pad) / nx, (h - 2 * pad - 6) / ny), bw = nx * sc, bh = ny * sc, x0 = Math.round((w - bw) / 2), y0 = Math.round((h - bh) / 2) - 3;
  const X = i => x0 + i * sc, Y = j => y0 + bh - j * sc;
  g.imageSmoothingEnabled = sc < 1;
  const v = R.top ? view : 'eps';
  if (v === 'eps') g.drawImage(I.map, x0, y0, bw, bh);
  else if (v === 'dft') {
    const re = R.re, im = R.im, u32 = I.u32; let mx = 0;
    for (let j = P; j < ny - P; j++) for (let i = P; i < nx - P; i++) { const p = j * Wx + i, m = re[p] * re[p] + im[p] * im[p]; if (m > mx) mx = m; }
    const k = mx > 0 ? 255 / Math.sqrt(mx) : 0;
    for (let j = 0; j < ny; j++) { const rw = (ny - 1 - j) * nx, rs = j * Wx; for (let i = 0; i < nx; i++) { const p = rs + i; let a = Math.sqrt(re[p] * re[p] + im[p] * im[p]) * k; a = a > 255 ? 255 : a; u32[rw + i] = LUT_MAG[a | 0]; } }
    I.fctx.putImageData(I.fimg, 0, 0); g.drawImage(I.fld, x0, y0, bw, bh); g.drawImage(I.edge, x0, y0, bw, bh);
  } else {
    g.drawImage(I.fill, x0, y0, bw, bh);
    const Hz = R.top, u32 = I.u32;
    if (!R.amp) topAmp(G);
    const k = R.amp > 0 ? 255 / R.amp : 0;
    for (let j = 0; j < ny; j++) { const rw = (ny - 1 - j) * nx, rs = j * Wx; for (let i = 0; i < nx; i++) { let a = Hz[rs + i] * k; a = a > 255 ? 255 : a < -255 ? -255 : a; u32[rw + i] = LUT_HZ[(a + 255.5) | 0]; } }
    I.fctx.putImageData(I.fimg, 0, 0); g.drawImage(I.fld, x0, y0, bw, bh); g.drawImage(I.edge, x0, y0, bw, bh);
  }
  g.imageSmoothingEnabled = true;
  const pw = P * sc; g.fillStyle = 'rgba(4, 8, 18, 0.5)';
  g.fillRect(x0, y0, bw, pw); g.fillRect(x0, y0 + bh - pw, bw, pw); g.fillRect(x0, y0 + pw, pw, bh - 2 * pw); g.fillRect(x0 + bw - pw, y0 + pw, pw, bh - 2 * pw);
  g.strokeStyle = 'rgba(170, 205, 240, 0.4)'; g.setLineDash([3, 3]); g.strokeRect(x0 + pw + 0.5, y0 + pw + 0.5, bw - 2 * pw - 1, bh - 2 * pw - 1); g.setLineDash([]);
  const seg = (o, col, dash, lw) => {
    g.strokeStyle = col; g.setLineDash(dash || []); g.lineWidth = lw || 1.5; g.beginPath();
    if (o.normal === 'x') { const xx = X(o.pl.k); g.moveTo(xx, Y(o.pl.a)); g.lineTo(xx, Y(o.pl.b)); } else { const yy = Y(o.pl.k); g.moveTo(X(o.pl.a), yy); g.lineTo(X(o.pl.b), yy); }
    g.stroke(); g.setLineDash([]); g.lineWidth = 1;
  };
  seg(G.src, '#f0b84a', null, 2.5);
  const xsName = $('pg-3d-port').value;
  G.ports.forEach(o => {
    seg(o, o.name === xsName ? '#ffffff' : 'rgba(255, 255, 255, 0.75)', o.name === xsName ? null : [4, 3], o.name === xsName ? 2 : 1.5);
    if (o.normal === 'x') { const right = o.pl.k > nx / 2; label(g, o.name, X(o.pl.k) + (right ? -4 : 4), Y(o.pl.b) - 4, '#ffffff', right ? 'right' : 'left'); }
    else { const top = o.pl.k > ny / 2; label(g, o.name, X(o.pl.b) + 4, Y(o.pl.k) + (top ? 12 : -4), '#ffffff', 'left'); }
  });
  const um = [0.5, 1, 2, 5, 10, 20].find(u => u / G.d * sc > 50) || 20, px = um / G.d * sc, sx = x0 + bw - px - 6, sy = y0 + bh + 14;
  g.strokeStyle = '#dce6f5'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, sy - 4); g.lineTo(sx + px, sy - 4); g.stroke(); g.lineWidth = 1;
  label(g, um + ' µm', sx + px, sy + 8, '#dce6f5', 'right');
  const zc = Math.round(1000 * Math.floor(G.kt / 2) * G.d), cap = v === 'eps' ? 'index ' + Math.sqrt(I.emin).toFixed(2) + ' (dark) to ' + Math.sqrt(I.emax).toFixed(2) + ' (light)' : v === 'dft' ? '|H_z| at ' + Math.round(1000 * G.lc) + ' nm' : 'H_z now: red +, blue −';
  const full = cap + ', ' + zc + ' nm above the box';
  label(g, g.measureText(full).width < sx - x0 - 10 ? full : cap, x0, y0 + bh + 18, 'rgba(200, 214, 235, 0.85)');
  cv.setAttribute('aria-label', 'Top view of the 3D run, ' + zc + ' nm above the box: ' + (v === 'eps' ? 'the index' : v === 'dft' ? 'the field magnitude at the centre wavelength' : 'the field H_z now') + '. Results are in the table below.');
}

// ---------------------------------------------------------------- the cross-section: power through a port plane
function fillPorts() {
  const sel = $('pg-3d-port'), prev = sel.value; sel.textContent = '';
  if (!R) return;
  R.G.ports.forEach((o, k) => { const op = document.createElement('option'); op.value = o.name; op.textContent = o.name + (k === R.G.srcPort ? ' (source)' : ''); sel.appendChild(op); });
  const names = R.G.ports.map(o => o.name), outs = R.G.ports.filter((o, k) => k !== R.G.srcPort);
  sel.value = names.includes(prev) ? prev : (outs.length ? outs[outs.length - 1].name : names[0]);
}
const nearest = (lam, l) => { let b = 0; for (let f = 1; f < lam.length; f++) if (Math.abs(lam[f] - l) < Math.abs(lam[b] - l)) b = f; return b; };

// S along port pi's outward normal on each node of its plane at λ0, and the index there (a result opened from a file
// keeps the monitors' sums at λ0 alone, and the index on each port's plane)
function portPower(pi) {
  const G = R.G, o = G.ports[pi], pl = o.pl, L = pl.b - pl.a, nzp = pl.kb - pl.ka, fc = nearest(G.lam, G.lc), acc = R.A.acc, b0 = (R.A.fcOnly ? 0 : fc * G.M * 8) + 8 * o.off;
  const S = new Float32Array(L * nzp), eps = new Float32Array(L * nzp); let mx = 0;
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) {
    const q = b0 + 8 * (kz * L + m), v = 0.5 * o.dir * (acc[q] * acc[q + 4] + acc[q + 1] * acc[q + 5] - (acc[q + 2] * acc[q + 6] + acc[q + 3] * acc[q + 7]));
    S[kz * L + m] = v; if (v > mx) mx = v;
    if (o.eps) { eps[kz * L + m] = o.eps[kz * L + m]; continue; }
    const kk = pl.ka + kz, node = o.normal === 'x' ? kk * G.Sz + (pl.a + m) * G.Wx + pl.k : kk * G.Sz + pl.k * G.Wx + pl.a + m;
    eps[kz * L + m] = 1 / (o.normal === 'x' ? G.eiy[node] : G.eix[node]);
  }
  return { S, eps, L, nzp, mx, fc };
}
export function drawXs() {
  const cv = $('pg-3d-xs'); if (!cv || $('pg-p-3d').hidden) return;
  const { g, w, h } = fit(cv);
  g.clearRect(0, 0, w, h); g.font = '11px "IBM Plex Mono", monospace';
  const pi = R ? R.G.ports.findIndex(o => o.name === $('pg-3d-port').value) : -1;
  if (!R || pi < 0) { label(g, 'The cross-section of a port appears here.', w / 2, h / 2, 'rgba(200, 214, 235, 0.85)', 'center'); return; }
  const G = R.G, o = G.ports[pi], pl = o.pl, { S, eps, L, nzp, mx, fc } = portPower(pi);
  const padL = 40, padB = 34, padT = 8, padR = 10, sc = Math.min((w - padL - padR) / L, (h - padT - padB) / nzp), bw = L * sc, bh = nzp * sc;
  const x0 = padL + Math.round((w - padL - padR - bw) / 2), y0 = padT + Math.round((h - padT - padB - bh) / 2);
  g.fillStyle = css('--scope'); g.fillRect(x0, y0, bw, bh);
  const off = document.createElement('canvas'); off.width = L; off.height = nzp;
  const oc = off.getContext('2d'), img = oc.createImageData(L, nzp), u32 = new Uint32Array(img.data.buffer), k = mx > 0 ? 255 / mx : 0;
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) { let a = S[kz * L + m] * k; a = a > 255 ? 255 : a < 0 ? 0 : a; u32[(nzp - 1 - kz) * L + m] = LUT_MAG[a | 0]; }
  oc.putImageData(img, 0, 0); g.imageSmoothingEnabled = sc < 1; g.drawImage(off, x0, y0, bw, bh); g.imageSmoothingEnabled = true;
  // outlines of the materials: one contour halfway between each pair of the stack's permittivities (the smoothed
  // cells at an interface hold values in between)
  const lev = [...new Set([R.st.nBox, R.st.nCore, R.st.nClad].map(n => +(n * n).toFixed(6)))].sort((p, q) => p - q), th = lev.slice(1).map((v, k) => (v + lev[k]) / 2);
  const cross = (p, q) => th.some(t => (p - t) * (q - t) < 0);
  g.strokeStyle = 'rgba(220, 232, 248, 0.75)'; g.lineWidth = 1; g.beginPath();
  for (let kz = 0; kz < nzp; kz++) for (let m = 0; m < L; m++) {
    const a = eps[kz * L + m];
    if (m < L - 1 && cross(a, eps[kz * L + m + 1])) { const xx = x0 + (m + 1) * sc; g.moveTo(xx, y0 + bh - (kz + 1) * sc); g.lineTo(xx, y0 + bh - kz * sc); }
    if (kz < nzp - 1 && cross(a, eps[(kz + 1) * L + m])) { const yy = y0 + bh - (kz + 1) * sc; g.moveTo(x0 + m * sc, yy); g.lineTo(x0 + (m + 1) * sc, yy); }
  }
  g.stroke();
  // axes: across the guide (from the port's centre) and height above the box
  // node m sits (m + ½ - L/2) d from the port's centre; plane kz at z = (ka + kz - k0) d above the box
  const ink = css('--muted'), half = L * G.d / 2, step = half > 2 ? 1 : 0.5;
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let u = -Math.floor(half / step) * step; u <= half + 1e-9; u += step) g.fillText(String(+u.toFixed(2)).replace('-', '−'), x0 + (u / G.d + L / 2) * sc, y0 + bh + 4);
  g.fillText((o.normal === 'x' ? 'y' : 'x') + ' across the port (µm)', x0 + bw / 2, y0 + bh + 18);
  g.textAlign = 'right'; g.textBaseline = 'middle';
  [-1, -0.5, 0, 0.5, 1, 1.5].forEach(u => { const kz = u / G.d + G.k0 - pl.ka; if (kz >= 0 && kz <= nzp - 1) g.fillText(String(u).replace('-', '−'), x0 - 4, y0 + bh - (kz + 0.5) * sc); });
  g.save(); g.translate(10, y0 + bh / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('z (µm)', 0, 0); g.restore();
  const sp = R.sp, p = sp && sp.ok ? sp.ports[pi] : null, lam = Math.round(1000 * G.lam[fc]);
  $('pg-3d-xs-h').textContent = 'Power through ' + o.name + ' at ' + lam + ' nm';
  const txt = p ? (p.isSource ? 'The source port: power going in, less what comes back (' + fmtPct(sp.R[fc]) + ' reflected).' : fmtPct(p.T[fc]) + ' of the input crosses this plane, ' + fmtPct(p.Tmode[fc]) + ' of it in the guide’s TE-like mode.') : 'Waiting for the pulse to pass.';
  $('pg-3d-xs-note').textContent = txt;
  cv.setAttribute('aria-label', 'Power flow through the cross-section of port ' + o.name + ' at ' + lam + ' nm, with the outlines of the core, slab and box. ' + txt);
}

// ---------------------------------------------------------------- spectra and the table
function series() {
  const sp = R && R.sp; if (!sp || !sp.ok) return [];
  const out = [];
  sp.ports.forEach(p => {
    if (p.isSource) out.push({ name: 'reflected (' + p.name + ')', y: sp.R });
    else out.push({ name: p.name, y: spec === 'total' ? p.T : p.Tmode });
  });
  out.forEach((s, k) => { s.color = css('--s' + (k % 8 + 1)); });
  return out;
}
export function drawSpec() {
  const cv = $('pg-3d-spec'); if (!cv || $('pg-p-3d').hidden) return;
  const ser = series(), G = R && R.G, tf = v => db ? 10 * Math.log10(Math.max(1e-7, Math.abs(v))) : v;
  lineChart(cv, $('pg-3d-tip'), $('pg-3d-legend'), ser.length ? { x: Array.from(G.lam, l => 1000 * l), series: ser.map(s => ({ name: s.name, color: s.color, y: Array.from(s.y, tf) })),
    xlabel: 'wavelength (nm)', xname: 'λ', xunit: 'nm', ymin: db ? null : 0, ymax: db ? null : 1.05, fmt: v => db ? v.toFixed(2).replace('-', '−') + ' dB' : fmtPct(v) } : null);
}

function fillTable() {
  const tb = $('pg-3d-table').tBodies[0]; tb.textContent = '';
  const head = $('pg-3d-table').tHead.rows[0];
  if (!R) { $('pg-3d-l0').textContent = '–'; return; }
  const G = R.G, fc = nearest(G.lam, G.lc), sp = R.sp, two = ctx.last2D && ctx.last2D(), same = two && two.sp && two.sp.ok && geoKey(two.sc) === R.geo;
  $('pg-3d-l0').textContent = (1000 * G.lam[fc]).toFixed(1) + ' nm';
  head.cells[3].hidden = !same;
  const f2 = same ? nearest(two.G.lam, G.lam[fc]) : 0, ser = series();
  const rows = sp && sp.ok ? sp.ports.map((p, k) => ({ p, k })) : G.ports.map((o, k) => ({ p: null, k, name: o.name }));
  let sumT = 0;
  rows.forEach(({ p, k, name }) => {
    const tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('td'), c = document.createElement('td'), d = document.createElement('td'), key = document.createElement('span');
    key.className = 'pg-key'; key.style.borderColor = ser[k] ? ser[k].color : 'transparent'; a.appendChild(key);
    if (!p) { a.appendChild(document.createTextNode(name)); b.textContent = c.textContent = d.textContent = '–'; }
    else if (p.isSource) { a.appendChild(document.createTextNode('reflected (' + p.name + ')')); b.textContent = fmtPct(sp.R[fc]); c.textContent = '–'; }
    else { a.appendChild(document.createTextNode(p.name)); b.textContent = fmtPct(p.T[fc]); c.textContent = fmtPct(p.Tmode[fc]); sumT += p.T[fc]; }
    if (same && p) {
      const q = two.sp.ports.find(x => x.name === p.name);
      d.textContent = p.isSource ? fmtPct(two.sp.Rtot[f2]) : q ? fmtPct(q.Ttot[f2]) : '–';
    }
    d.hidden = !same;
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tr.appendChild(d); tb.appendChild(tr);
  });
  if (sp && sp.ok) {
    const lost = 1 - sumT - (sp.exact ? sp.R[fc] : 0), tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('td'), c = document.createElement('td'), d = document.createElement('td');
    a.textContent = 'radiated or scattered'; b.textContent = fmtPct(Math.max(0, lost)); c.textContent = '–'; d.hidden = !same;
    if (same) { let s2 = 0; two.sp.ports.forEach(x => { s2 += x.isSource ? two.sp.Rtot[f2] : x.Ttot[f2]; }); d.textContent = fmtPct(Math.max(0, 1 - s2)); }
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tr.appendChild(d); tb.appendChild(tr);
  }
  $('pg-3d-cmp').textContent = same ? 'The last column is the 2D FDTD tab’s run of the same device (all the power, as in its "total" view): the gap is what the effective-index approximation misses.' : 'Run the same device in the 2D FDTD tab to compare with the 2D model here.';
}

function showGrid() {
  const dl = $('pg-3d-grid'); dl.textContent = '';
  if (!R) return;
  const G = R.G, add = (k, v) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.appendChild(dt); dl.appendChild(dd); };
  add('grid', G.nx + ' × ' + G.ny + ' × ' + G.nz + ' (' + (G.N / 1e6).toFixed(2) + ' M cells)');
  add('cell', (1000 * G.d).toFixed(1) + ' nm; ' + G.kt + ' cells through the core');
  add('stack', R.pf.name.replace(/:.*/, '') + ', core ' + Math.round(1000 * R.st.t) + ' nm' + (R.st.slab > 0 ? ', slab ' + Math.round(1000 * R.st.slab) + ' nm' : ''));
  add('indices at λ0', R.st.nCore.toFixed(3) + ' / ' + R.st.nBox.toFixed(3) + ' / ' + R.st.nClad.toFixed(3));
  if (R.Gr) add('normalization run', R.Gr.nx + ' × ' + R.Gr.ny + ' × ' + R.Gr.nz + ', ' + R.nr + ' steps');
  if (R.n) add('device run', R.n + ' steps, ' + Math.round(R.n * G.dt * G.d / C_UM_FS) + ' fs');
  if (R.wall) add('time', (R.wall < 600 ? R.wall.toFixed(1) + ' s' : (R.wall / 60).toFixed(0) + ' min') + (R.speed ? ', ' + Math.round(R.speed / 1e6) + ' M cell updates/s' : ''));
  if (R.loaded) add('run', 'headless, ' + new Date(R.loaded.saved).toLocaleString() + (R.loaded.gpuName ? ', on ' + R.loaded.gpuName : ''));
}

// ---------------------------------------------------------------- a run headless, and its result
// the browsers a run headless can use: the program, a profile of its own (so it starts apart from a browser already
// open), any switches WebGPU needs there, and a filter that keeps the run's own lines of the browser's log
const PS_FILTER = " 2>&1 | Select-String 'PG3D [^\"]*' | ForEach-Object { $_.Matches[0].Value }", SH_FILTER = " 2>&1 | grep --line-buffered -o 'PG3D [^\"]*'";
const HL = {
  'win-edge': { exe: '& "${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe"', prof: '"$env:TEMP\\pg-headless"', extra: '', filt: PS_FILTER },
  'win-chrome': { exe: '& "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe"', prof: '"$env:TEMP\\pg-headless"', extra: '', filt: PS_FILTER },
  'mac-chrome': { exe: "'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'", prof: '/tmp/pg-headless', extra: '', filt: SH_FILTER },
  'mac-edge': { exe: "'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'", prof: '/tmp/pg-headless', extra: '', filt: SH_FILTER },
  'linux-chrome': { exe: 'google-chrome', prof: '/tmp/pg-headless', extra: ' --enable-unsafe-webgpu --enable-features=Vulkan', filt: SH_FILTER }
};
function headlessSetup() {
  const s = ctx.state, sc = ctx.makeScene(s), { pf, st } = stack3();
  return { name: s.custom ? 'custom device' : ctx.presetName ? ctx.presetName() : 'device', scene: sc, st, pf: { name: pf.name }, d0: s.s3.d, P: PML, nf: NF, decayDb: s.sim.decayDb, maxPs: s.sim.maxPs, key: keyOf(), geo: geoKey(sc) };
}
async function updateHl() {
  if (!hlOpen()) return;
  const seq = ++hlSeq, e = estimate(), cmd = $('pg-3d-hlcmd'), note = $('pg-3d-hlnote');
  if (!e) { cmd.textContent = ''; note.textContent = 'The scene has an error: see the JSON panel.'; return; }
  let s;
  try { s = await packSetup(headlessSetup()); } catch (err) { note.textContent = 'This browser cannot pack the set-up into a link (' + err.message + ').'; return; }
  if (seq !== hlSeq) return;
  const url = new URL('run3d.html', import.meta.url).href, b = HL[$('pg-3d-hlos').value] || HL['win-edge'];
  const line = b.exe + ' --headless=new --user-data-dir=' + b.prof + ' --no-first-run --enable-logging=stderr --v=0' + b.extra + " '" + url + '#close=1&s=' + s + "'" + b.filt;
  cmd.textContent = line; $('pg-3d-hllink').href = url + '#s=' + s;
  const hrs = e.N * 7000 * (0.044 / e.d) / 4e8 / 3600;
  note.textContent = (e.N / 1e6).toFixed(1) + ' million cells of ' + (1000 * e.d).toFixed(1) + ' nm, about ' + (e.mb < 1000 ? Math.round(e.mb) + ' MB' : (e.mb / 1000).toFixed(1) + ' GB') + ' on the graphics card' +
    (e.N > HEADLESS_MAX ? ': too large even for a run headless.' : cardMax && e.N > cardMax ? ': more than this graphics card’s largest buffer allows (' + Math.floor(cardMax / 1e6) + ' million cells).' :
      '; at 0.4 G cell updates a second, a laptop’s integrated graphics, it takes roughly ' + (hrs < 1 ? Math.max(1, Math.round(hrs * 60)) + ' min.' : hrs.toFixed(1) + ' h.')) +
    (line.length > 30000 && $('pg-3d-hlos').value.startsWith('win') ? ' The command is longer than Windows takes (32 767 characters): simplify the device.' : '');
}
// the section folds up under its heading like the side cards, starts folded, and remembers being opened
const hlOpen = () => !$('pg-3d-hlbox').classList.contains('pg-folded');
function toggleHl(open = !hlOpen(), keep = true) {
  $('pg-3d-hlbox').classList.toggle('pg-folded', !open); $('pg-3d-hl').setAttribute('aria-expanded', String(open));
  if (keep) try { localStorage.setItem('oph-hl', open ? '1' : '0'); } catch (e) { /* private mode */ }
  if (open) {
    if (!cardMax && navigator.gpu) navigator.gpu.requestAdapter().then(a => { if (a) { cardMax = Math.floor(a.limits.maxStorageBufferBindingSize / 12); updateHl(); } }).catch(() => {});
    updateHl();
  }
}
// a result saved by run3d.html: drawn as a run of this tab would be
export function openResult(json, fname) {
  if (busy) { status('Stop the run first.'); return; }
  let r;
  try { r = unpackResult(json); } catch (err) { status('Could not open ' + fname + ': ' + err.message); return; }
  const v = r.vol;
  R = Object.assign(r, { img: prepare(r.G), amp: 0, ampPk: 0, vol: null, volAmp: 0, volPk: 0, pm: null, phase: 'dev', t0: 0 });
  takeVol(v);
  fillPorts(); draw(); drawXs(); drawSpec(); fillTable(); showGrid(); refresh3D();
  $('pg-3d-bar').style.width = '100%';
  status('Opened ' + fname + ': ' + r.loaded.name + ', ' + (r.why === 'decayed' ? 'run until the energy decayed' : r.why === 'time' ? 'stopped by the time limit before the energy decayed, so the spectra are rough' : 'stopped early') + '.');
}

// ---------------------------------------------------------------- set-up
function seg(name, get, set) {
  document.querySelectorAll('[data-' + name + ']').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset[name] === get() ? 'true' : 'false');
    if (!b._w) { b._w = true; b.addEventListener('click', () => { set(b.dataset[name]); seg(name, get, set); }); }
  });
}
function segAll() {
  seg('v3', () => view, v => { view = v; draw(); });
  seg('l3', () => look, v => { look = v; draw(); });
  seg('s3', () => spec, v => { spec = v; drawSpec(); });
  seg('d3', () => db ? '1' : '0', v => { db = v === '1'; drawSpec(); });
}
export function redraw3D() { draw(); drawXs(); drawSpec(); fillTable(); refresh3D(); }
export function busy3D() { return busy; }

export function init3D(context) {
  ctx = context;
  const pf = $('pg-3d-pf');
  PLATFORMS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; pf.appendChild(o); });
  const dsel = $('pg-3d-d');
  GRIDS.forEach(([d, t]) => { const o = document.createElement('option'); o.value = String(d); o.textContent = t; dsel.appendChild(o); });
  const s = ctx.state;
  pf.addEventListener('change', () => { const p = PLATFORMS.find(x => x.id === pf.value); s.stack = { id: p.id, t: p.t, slab: p.slab, disp: s.stack.disp }; ctx.stackChanged(); });
  $('pg-3d-t').addEventListener('change', () => { const v = +$('pg-3d-t').value; if (v >= 0.05 && v <= 2) { s.stack.t = v; if (s.stack.slab > v - 0.01) s.stack.slab = Math.max(0, v - 0.01); } ctx.stackChanged(); });
  $('pg-3d-s').addEventListener('change', () => { const v = +$('pg-3d-s').value; if (v >= 0) s.stack.slab = Math.min(v, s.stack.t - 0.01); ctx.stackChanged(); });
  dsel.addEventListener('change', () => { s.s3.d = +dsel.value; ctx.saveState(); refresh3D(); });
  $('pg-3d-pad').addEventListener('change', () => { const v = +$('pg-3d-pad').value; if (v >= 0.3 && v <= 3) s.s3.pad = v; ctx.saveState(); refresh3D(); });
  $('pg-3d-run').addEventListener('click', run);
  $('pg-3d-hl').addEventListener('click', () => toggleHl());
  $('pg-3d-hlos').value = /Mac/.test(navigator.platform) ? 'mac-chrome' : /Linux/.test(navigator.platform) ? 'linux-chrome' : 'win-edge';
  $('pg-3d-hlos').addEventListener('change', updateHl);
  try { if (localStorage.getItem('oph-hl') === '1') toggleHl(true, false); } catch (e) { /* private mode */ }
  $('pg-3d-hlcopy').addEventListener('click', () => {
    navigator.clipboard.writeText($('pg-3d-hlcmd').textContent).then(() => { if (ctx.toast) ctx.toast('Command copied: paste it into a terminal.'); }, () => { if (ctx.toast) ctx.toast('Could not copy: select the command and copy it.'); });
  });
  $('pg-3d-open').addEventListener('click', () => $('pg-3d-file').click());
  $('pg-3d-file').addEventListener('change', async ev => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!f) return;
    let json; try { json = JSON.parse(await f.text()); } catch (err) { status('Could not read ' + f.name + ': ' + err.message); return; }
    openResult(json, f.name);
  });
  $('pg-3d-port').addEventListener('change', () => { if (V) V.select($('pg-3d-port').value); draw(); drawXs(); });
  segAll();
  document.querySelectorAll('[data-cam3]').forEach(b => b.addEventListener('click', () => { if (V) V.preset(b.dataset.cam3); }));
  $('pg-3d-glow').addEventListener('input', () => { if (V) V.setGain(Math.pow(4, +$('pg-3d-glow').value)); });
  const ro = new ResizeObserver(() => { if (!$('pg-p-3d').hidden) { if (look === 'flat' || !V) drawFlat(); drawXs(); drawSpec(); } });
  ['pg-3d-topw', 'pg-3d-xsw', 'pg-3d-chart'].forEach(id => ro.observe($(id)));
  refresh3D();
}
