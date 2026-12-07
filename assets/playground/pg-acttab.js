// Photonics Playground: the Active devices tab. Pick a waveguide and an effect (heater, PN junction, Pockels
// electrodes), solve the cross-section in a worker (pg-active.js), and read the change of n_eff as phase and loss
// against the drive; the result goes to the Circuits tab as a part. A germanium photodiode (Chapter 22) is solved for
// its mode's absorption Γ; its responsivity, capacitance and bandwidth follow on the page (Section 22.3), and it goes
// to the Circuits tab as a photodiode with its receiver.
import { XPF, pdNumbers as pdNums } from './pg-active.js';
import { cellOf } from './pg-fde.js';
import { lineChart, LUT_MAG, LUT_HZ } from './pg-chart.js';
import { addPinch } from './pg-touch.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, worker = null, busy = false, R = null, view = 'effect', zoom = 'all', c2view = null, hover = null, jobId = 0, started = false;
// the mouse zoom over the picture: a scale and the centre of the window (µm); MAPV is the last drawn mapping
const ZV = { s: 1, cx: 0, cy: 0 }; let MAPV = null, panAc = null;
function resetZoom() { ZV.s = 1; const f = $('pg-ac-fit'); if (f) f.hidden = true; const cv = $('pg-ac-map'); if (cv) cv.classList.remove('pg-zoomed'); }
const PFS = { heater: ['rib', 'strip', 'sin'], pn: ['rib'], eo: ['tfln'], pd: ['gepd'] }, LDEF = { heater: 300, pn: 3000, eo: 10000, pd: 15 };
const pdGeo = s => { const t = 0.22, top = t + s.pd.d + 0.1; return { t, top, hw: s.w / 2, sx: s.w / 2 + 1 }; };
function pdPart(R) {   // the Circuits tab's photodiode + receiver, with this diode's numbers (its TIA and filter as there)
  const n = pdNums(R, R.L), s = R.spec;
  return { kind: 'pd', name: 'Ge photodiode, ' + R.L + ' × ' + s.w + ' µm, ' + s.pd.d + ' µm i-Ge', params: { R: +n.resp.toFixed(3), bw: +(n.f3 / 1e9).toFixed(1), dark: s.pd.dark } };
}

// ---------------------------------------------------------------- the set-up
function num(id, lo, hi, def) { const v = parseFloat($(id).value); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; }
function spec() {
  const effect = $('pg-ac-eff').value, platform = $('pg-ac-pf').value, s = { effect, platform, w: num('pg-ac-w', 0.25, effect === 'pd' ? 10 : 3, XPF[platform].w), lam: num('pg-ac-lam', 1200, 2000, 1550) / 1000 };
  if (effect === 'heater') s.heater = { type: platform === 'sin' ? 'metal' : $('pg-ac-ht').value, width: num('pg-ac-hw', 0.5, 6, 2), height: num('pg-ac-hh', 0.3, 3, 1.68), iso: $('pg-ac-iso').value, trench: num('pg-ac-td', 1, 10, 3) };
  if (effect === 'pn') s.pn = { shape: $('pg-ac-js').value, Na: num('pg-ac-na', 1e15, 1e19, 5e17), Nd: num('pg-ac-nd', 1e15, 1e19, 5e17), xj: num('pg-ac-xj', -200, 200, 0) / 1000, xc: num('pg-ac-xc', 0.5, 3, 1.2), Vmax: num('pg-ac-vm', 1, 8, 4) };
  if (effect === 'eo') s.eo = { gap: num('pg-ac-gap', 2, 15, 5), r33: num('pg-ac-r33', 1, 1000, 30.9), pushpull: $('pg-ac-pp').value === '1' };
  if (effect === 'pd') s.pd = { d: num('pg-ac-pdd', 0.1, 2, 0.5), alpha: num('pg-ac-pda', 10, 20000, 3000), eta: num('pg-ac-pde', 0.1, 1, 0.9), cpl: num('pg-ac-pdc', 0.1, 1, 0.92),
    Rl: num('pg-ac-pdr', 1, 1000, 70), Cp: num('pg-ac-pdp', 0, 100, 5), dark: num('pg-ac-pdk', 0, 1e5, 10) };
  return s;
}
function syncControls(effectChanged) {
  const e = $('pg-ac-eff').value, pf = $('pg-ac-pf'), prev = pf.value;
  pf.textContent = '';
  PFS[e].forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = XPF[k].name; pf.appendChild(o); });
  if (PFS[e].includes(prev)) pf.value = prev;
  if (effectChanged || !PFS[e].includes(prev)) { $('pg-ac-w').value = XPF[pf.value].w; $('pg-ac-L').value = LDEF[e]; }
  $('pg-ac-heat').hidden = e !== 'heater'; $('pg-ac-pn').hidden = e !== 'pn'; $('pg-ac-eo').hidden = e !== 'eo'; $('pg-ac-pd').hidden = e !== 'pd';
  $('pg-ac-w').max = e === 'pd' ? 10 : 3; document.querySelector('label[for="pg-ac-w"]').textContent = e === 'pd' ? 'Ge width (µm)' : 'width (µm)';
  const sin = pf.value === 'sin'; $('pg-ac-ht').disabled = sin; if (sin) $('pg-ac-ht').value = 'metal';
  $('pg-ac-hw').disabled = $('pg-ac-hh').disabled = $('pg-ac-ht').value !== 'metal';
  $('pg-ac-td').disabled = $('pg-ac-iso').value !== 'trench';
}

// ---------------------------------------------------------------- solving (in a worker when the browser allows)
function getWorker() {
  if (worker !== null) return worker;
  try { worker = new Worker(new URL('./pg-active-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = onMsg; worker.onerror = () => { worker.terminate(); worker = false; if (busy) { busy = false; run(); } }; }
  catch (e) { worker = false; }
  return worker;
}
function onMsg(ev) {
  const d = ev.data; if (d.id !== jobId) return;
  if (d.progress) { $('pg-ac-status').textContent = d.progress + '…'; return; }
  busy = false; $('pg-ac-run').disabled = false;
  if (d.error) { $('pg-ac-status').textContent = 'The solve failed: ' + d.error; return; }
  R = d.result; resetZoom(); R.L = num('pg-ac-L', 1, 1e5, LDEF[R.kind === 'eo' ? 'eo' : R.kind]);
  $('pg-ac-send').disabled = false; $('pg-ac-csv').disabled = false;
  if (R.kind === 'pd') $('pg-ac-status').textContent = 'Solved in ' + (R.ms / 1000).toFixed(1) + ' s: the mode of the germanium-loaded waveguide (' + R.mode.unknowns.toLocaleString('en') + ' unknowns); the responsivity and bandwidth follow from it (Section 22.3), for any length.';
  else $('pg-ac-status').textContent = 'Solved in ' + (R.ms / 1000).toFixed(1) + ' s: the mode (' + R.mode.unknowns.toLocaleString('en') + ' unknowns) and the ' + (R.kind === 'heater' ? 'heat equation on ' + R.grid[0] + ' × ' + R.grid[1] + ' cells, steady and in time' : R.kind === 'pn' ? 'carriers on ' + R.grid[0] + ' × ' + R.grid[1] + ' cells at ' + R.V.length + ' biases' : 'electric field on ' + R.grid[0] + ' × ' + R.grid[1] + ' cells') + '.';
  if (R.kind === 'pn') { const v = $('pg-ac-v'); v.max = R.V[R.V.length - 1]; v.value = Math.min(+v.value, +v.max); }
  c2view = null; redrawAct();
}
async function run() {
  if (busy) return;
  const s = spec(); busy = true; jobId++; $('pg-ac-run').disabled = true; $('pg-ac-status').textContent = 'Solving…';
  const wk = getWorker();
  if (wk) { wk.postMessage({ id: jobId, spec: s }); return; }
  // no module workers: solve here (the page waits a few seconds)
  const id = jobId; await new Promise(r => setTimeout(r, 30));
  try { const m = await import('./pg-active.js'), r = m.solveActive(s); r.part = m.circuitPart(r); onMsg({ data: { id, result: r } }); }
  catch (e) { onMsg({ data: { id, error: e.message } }); }
}

// ---------------------------------------------------------------- the cross-section picture
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { g: cv.getContext('2d'), w, h, dpr };
}
const nodeLines = xs => { const n = xs.length, out = new Float64Array(n + 1); out[0] = xs[0] - (xs[1] - xs[0]) / 2; for (let i = 1; i < n; i++) out[i] = (xs[i - 1] + xs[i]) / 2; out[n] = xs[n - 1] + (xs[n - 1] - xs[n - 2]) / 2; return out; };
// line segments where the value crosses a level, on a lattice of points (cx, cy) with values V[j][i]
function contour(cx, cy, V, L, seg) {
  const nx = cx.length;
  for (let j = 0; j + 1 < cy.length; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = V[j * nx + i], b = V[j * nx + i + 1], c = V[(j + 1) * nx + i + 1], d = V[(j + 1) * nx + i], p = [];
    const e = (v0, v1, x0, y0, x1, y1) => { const t = (L - v0) / (v1 - v0); return [x0 + t * (x1 - x0), y0 + t * (y1 - y0)]; };
    if ((a < L) !== (b < L)) p.push(e(a, b, cx[i], cy[j], cx[i + 1], cy[j]));
    if ((b < L) !== (c < L)) p.push(e(b, c, cx[i + 1], cy[j], cx[i + 1], cy[j + 1]));
    if ((c < L) !== (d < L)) p.push(e(c, d, cx[i + 1], cy[j + 1], cx[i], cy[j + 1]));
    if ((d < L) !== (a < L)) p.push(e(d, a, cx[i], cy[j + 1], cx[i], cy[j]));
    if (p.length >= 2) seg(p[0], p[1]); if (p.length === 4) seg(p[2], p[3]);
  }
}
function picture() {
  const cv = $('pg-ac-map'); if (!cv || $('pg-p-act').hidden) return;
  const { g, w, h, dpr } = fit(cv); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  const ink = 'rgba(220, 232, 248, 0.92)', dim = 'rgba(170, 200, 235, 0.7)';
  g.font = (11 * dpr) + 'px "IBM Plex Mono", monospace';
  $('pg-ac-zseg').hidden = !(R && R.kind === 'heater' && view !== 'mode');
  if (!R) { g.fillStyle = dim; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(busy ? 'Solving…' : 'Press Solve.', w / 2, h / 2); return; }
  const s = R.spec, pf = XPF[s.platform], t = pf.t, sl = pf.slab, hw = s.w / 2, mode = view === 'mode';
  // the window, to scale
  const pad = 26 * dpr, bw = w - 2 * pad, bh = h - 2 * pad;
  let win;
  if (R.kind === 'pd') { const q = pdGeo(s); win = [-q.sx - 0.7, q.sx + 0.7, -0.6, q.top + 0.9]; }
  else if (mode) { const mx = R.kind === 'eo' ? 1.6 : 1.0; win = [-hw - mx, hw + mx, -0.7, t + 0.7]; }
  else if (R.kind === 'heater' && zoom === 'near') {   // the guide, the heater and any trenches, without the far cladding and substrate
    let hx = Math.max(hw, R.heaterBox ? Math.max(Math.abs(R.heaterBox[0]), Math.abs(R.heaterBox[1])) : 0);
    R.rects.forEach(r => { if (r.mat === 'air' && r.x0 > 0 && r.x0 < 12) hx = Math.max(hx, r.x0 + 0.8); });
    const y0 = Math.max(R.map.ys[0], -pf.box - 0.4), y1 = R.cladTop + 0.3;
    hx = Math.min(12, Math.max(hx + 1.6, (y1 - y0) * bw / bh / 2)); win = [-hx, hx, y0, y1];   // as wide as the box allows
  }
  else if (R.kind === 'heater') win = [-12, 12, R.map.ys[0], R.cladTop + 0.3];
  else if (R.kind === 'pn') win = [-0.9, 0.9, -0.22, t + 0.22];
  else win = [-R.gap / 2 - 3, R.gap / 2 + 3, -1.6, 2.3];
  const base = win.slice();
  if (ZV.s > 1) { const W = (base[1] - base[0]) / ZV.s, H = (base[3] - base[2]) / ZV.s; win = [ZV.cx - W / 2, ZV.cx + W / 2, ZV.cy - H / 2, ZV.cy + H / 2]; }
  const sc = Math.min(bw / (win[1] - win[0]), bh / (win[3] - win[2]));
  const ox = pad + (bw - sc * (win[1] - win[0])) / 2, oy = pad + (bh - sc * (win[3] - win[2])) / 2 + sc * (win[3] - win[2]);
  const X = x => ox + sc * (x - win[0]), Y = y => oy - sc * (y - win[2]), WX = px => win[0] + (px - ox) / sc, WY = py => win[2] + (oy - py) / sc;
  MAPV = { win, base, sc, ox, oy, dpr, w, h };
  const px0 = Math.max(0, Math.floor(X(win[0]))), px1 = Math.min(w, Math.ceil(X(win[1]))), py0 = Math.max(0, Math.floor(Y(win[3]))), py1 = Math.min(h, Math.ceil(Y(win[2])));
  // colour per pixel from a field on cells (lines xs, ys) through f(i, j) -> packed RGBA or 0
  const paint = (xs, ys, f) => {
    const W2 = px1 - px0, H2 = py1 - py0; if (W2 < 1 || H2 < 1) return;
    const img = g.createImageData(W2, H2), u = new Uint32Array(img.data.buffer), ci = new Int32Array(W2), cj = new Int32Array(H2);
    for (let p = 0; p < W2; p++) { const x = WX(px0 + p + 0.5); ci[p] = x < xs[0] || x > xs[xs.length - 1] ? -1 : cellOf(xs, x); }
    for (let q = 0; q < H2; q++) { const y = WY(py0 + q + 0.5); cj[q] = y < ys[0] || y > ys[ys.length - 1] ? -1 : cellOf(ys, y); }
    for (let q = 0; q < H2; q++) { if (cj[q] < 0) continue; for (let p = 0; p < W2; p++) { if (ci[p] < 0) continue; const c = f(ci[p], cj[q]); if (c) u[q * W2 + p] = c; } }
    g.putImageData(img, px0, py0);
  };
  const lut = (L, v) => L[Math.max(0, Math.min(L.length - 1, Math.round(v * (L.length - 1))))];
  // the same for a value known at cell centres (cx, cy), interpolated between them so the cells do not show
  const paintSmooth = (cx, cy, V, f) => {
    const W2 = px1 - px0, H2 = py1 - py0, nx = cx.length, ny = cy.length; if (W2 < 1 || H2 < 1) return;
    const img = g.createImageData(W2, H2), u = new Uint32Array(img.data.buffer);
    const idx = (c, v) => { if (v <= c[0]) return [0, 0]; if (v >= c[c.length - 1]) return [c.length - 2, 1]; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= v) lo = m; else hi = m; } return [lo, (v - c[lo]) / (c[lo + 1] - c[lo])]; };
    const ix = [], iy = [];
    for (let p = 0; p < W2; p++) ix.push(idx(cx, WX(px0 + p + 0.5)));
    for (let q = 0; q < H2; q++) iy.push(idx(cy, WY(py0 + q + 0.5)));
    for (let q = 0; q < H2; q++) { const [j, b] = iy[q]; for (let p = 0; p < W2; p++) { const [i, a] = ix[p];
      const v = (1 - a) * (1 - b) * V[j * nx + i] + a * (1 - b) * V[j * nx + i + 1] + (1 - a) * b * V[(j + 1) * nx + i] + a * b * V[(j + 1) * nx + i + 1];
      u[q * W2 + p] = f(v); } }
    g.putImageData(img, px0, py0);
  };
  g.save(); g.beginPath(); g.rect(X(win[0]), Y(win[3]), sc * (win[1] - win[0]), sc * (win[3] - win[2])); g.clip();   // lines stay inside the window
  let note = '';
  if (R.kind === 'pd') {   // the mode, and (Absorption) where it is absorbed: bright in the germanium, dimmed elsewhere
    const q = pdGeo(s), P = R.mode.pic, xl = nodeLines(P.xs), yl = nodeLines(P.ys), nc = P.xs.length;
    paint(xl, yl, (i, j) => { const v = Math.sqrt(P.I[j * nc + i]), inGe = Math.abs(P.xs[i]) <= q.hw && P.ys[j] >= q.t && P.ys[j] <= q.top; return lut(LUT_MAG, mode || inGe ? v : 0.3 * v); });
    const n = pdNums(R, R.L);
    note = mode ? 'The mode’s |E|² (square-root scale): n_eff ' + R.mode.neff.toFixed(4) + '. Germanium’s index, about 4.3, pulls the light up out of the silicon into it.'
      : 'Where the light is absorbed: the mode’s |E|² in the germanium (dimmed elsewhere). Γ = ' + R.Gamma.toFixed(3) + ', so at α = ' + s.pd.alpha + ' cm⁻¹ the mode loses ' + n.a.toFixed(0) + ' cm⁻¹, ' + (4.343e-4 * n.a).toFixed(3) + ' dB/µm. Gold: the contacts, on the n⁺ cap and on the p silicon beside the germanium.';
  } else if (mode) {
    const P = R.mode.pic, xl = nodeLines(P.xs), yl = nodeLines(P.ys), nc = P.xs.length;
    paint(xl, yl, (i, j) => lut(LUT_MAG, Math.sqrt(P.I[j * nc + i])));
    note = 'The TE0 mode’s |E|² (square-root scale): n_eff ' + R.mode.neff.toFixed(4) + ', n_g ' + R.mode.ng.toFixed(3) + ', ' + (100 * R.mode.te).toFixed(1) + ' % of |E_t|² in E_x.';
  } else if (R.kind === 'heater') {
    const M = R.map, ncx = M.xs.length - 1, top = 1.6;
    const cx = [], cy = []; for (let i = 0; i < ncx; i++) cx.push((M.xs[i] + M.xs[i + 1]) / 2); for (let j = 0; j + 1 < M.ys.length; j++) cy.push((M.ys[j] + M.ys[j + 1]) / 2);
    paintSmooth(cx, cy, M.v, v => lut(LUT_MAG, Math.min(1, v / top)));
    g.lineWidth = 1 * dpr;
    [[0.25, 'rgba(240, 184, 74, 0.55)'], [0.5, 'rgba(240, 184, 74, 0.7)'], [1, 'rgba(240, 184, 74, 0.95)']].forEach(([L, col]) => { g.strokeStyle = col; g.beginPath(); contour(cx, cy, M.v, L, (a, b) => { g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); }); g.stroke(); });
    note = 'Temperature rise as a multiple of the waveguide’s (colour up to 1.6×; gold contours at ¼, ½ and 1). At P_π over ' + R.L + ' µm the waveguide is ' + (R.Ppi * 1e-3 * R.dTcore / (R.L * 1e-6)).toFixed(1) + ' K warmer.';
  } else if (R.kind === 'pn') {
    const k = Math.max(0, R.V.indexOf(+$('pg-ac-v').value)), S = R.sols[k], nx = R.xs.length - 1, ny = R.ys.length - 1, id = (i, j) => R.fastY ? i * ny + j : j * nx + i;
    paint(R.xs, R.ys, (i, j) => { const q = id(i, j); if (!R.isSi[q]) return 0; const n = S.n[q], p = S.p[q], m = Math.max(n, p), v = Math.max(0, Math.min(1, (Math.log10(Math.max(m, 1)) - 15) / 5)); return lut(LUT_HZ, 0.5 + (p >= n ? 0.5 : -0.5) * v); });
    // the doping junction (dashed)
    g.setLineDash([3 * dpr, 3 * dpr]); g.strokeStyle = ink; g.lineWidth = 1 * dpr; g.beginPath();
    const xj = s.pn.xj || 0; if (s.pn.shape === 'L') { const hL = 0.1, xL = -0.15; g.moveTo(X(xj), Y(t)); g.lineTo(X(xj), Y(hL)); g.lineTo(X(xL), Y(hL)); g.lineTo(X(xL), Y(0)); } else { g.moveTo(X(xj), Y(t)); g.lineTo(X(xj), Y(0)); }
    g.stroke(); g.setLineDash([]);
    note = 'Free carriers at ' + R.V[k] + ' V reverse bias: holes red, electrons blue (log scale, 10¹⁵ to 10²⁰ cm⁻³); the dark gap is the depleted region, the dashed line the doping junction, the white curves the mode at ½ and ⅒ of its peak.';
  } else {
    const M = R.map, ncx = M.xs.length - 1;
    paint(M.xs, M.ys, (i, j) => { if (M.mats[j][i] === 'gnd' || M.mats[j][i] === 'sig') return 0; return lut(LUT_MAG, Math.min(1, Math.abs(M.E[j * ncx + i]) / 1.6)); });
    const rect = (x0, x1, y0, y1) => { g.fillStyle = 'rgba(214, 170, 72, 0.85)'; g.fillRect(X(x0), Y(y1), sc * (x1 - x0), sc * (y1 - y0)); };
    rect(-R.gap / 2 - 8, -R.gap / 2, sl, sl + 0.8); rect(R.gap / 2, R.gap / 2 + 8, sl, sl + 0.8);
    note = 'The horizontal field |E_x| for 1 V across the ' + R.gap + ' µm gap, as a multiple of V/g (colour up to 1.6); gold: the electrodes. It reaches ' + R.Ecentre.toFixed(2) + ' V/g at the ridge centre.';
  }
  // the waveguide's outline, and the mode's contours over the effect
  if (R.kind === 'pd') {   // the silicon, the germanium with its n⁺ cap, and the contacts
    const q = pdGeo(s);
    g.strokeStyle = ink; g.lineWidth = 1 * dpr; g.beginPath();
    g.rect(X(-q.sx), Y(q.t), sc * 2 * q.sx, sc * q.t); g.rect(X(-q.hw), Y(q.top), sc * 2 * q.hw, sc * (q.top - q.t));
    g.moveTo(X(-q.hw), Y(q.top - 0.1)); g.lineTo(X(q.hw), Y(q.top - 0.1)); g.moveTo(X(win[0]), Y(0)); g.lineTo(X(win[1]), Y(0)); g.stroke();
    g.fillStyle = 'rgba(214, 170, 72, 0.85)';
    [[-0.4, 0.4, q.top, q.top + 0.45], [-q.sx + 0.2, -q.sx + 0.6, q.t, q.t + 0.45], [q.sx - 0.6, q.sx - 0.2, q.t, q.t + 0.45]].forEach(([x0, x1, y0, y1]) => g.fillRect(X(x0), Y(y1), sc * (x1 - x0), sc * (y1 - y0)));
  } else {
  g.strokeStyle = ink; g.lineWidth = 1 * dpr; g.beginPath();
  if (sl > 0) { g.moveTo(X(win[0]), Y(sl)); g.lineTo(X(-hw), Y(sl)); g.lineTo(X(-hw), Y(t)); g.lineTo(X(hw), Y(t)); g.lineTo(X(hw), Y(sl)); g.lineTo(X(win[1]), Y(sl)); }
  else { g.rect(X(-hw), Y(t), sc * 2 * hw, sc * t); }
  g.moveTo(X(win[0]), Y(0)); g.lineTo(X(win[1]), Y(0));
  if (!mode && R.kind === 'heater') {
    if (R.heaterBox) { const b = R.heaterBox; g.rect(X(b[0]), Y(b[3]), sc * (b[1] - b[0]), sc * (b[3] - b[2])); }
    g.moveTo(X(win[0]), Y(R.cladTop)); g.lineTo(X(win[1]), Y(R.cladTop)); g.moveTo(X(win[0]), Y(-pf.box)); g.lineTo(X(win[1]), Y(-pf.box));
    R.rects.forEach(r => { if (r.mat === 'air') g.rect(X(Math.max(win[0], r.x0)), Y(Math.min(win[3], r.y1)), sc * (Math.min(win[1], r.x1) - Math.max(win[0], r.x0)), sc * (Math.min(win[3], r.y1) - Math.max(win[2], r.y0))); });
  }
  g.stroke();
  if (!mode && R.kind !== 'heater') {
    const P = R.mode.pic; g.strokeStyle = 'rgba(255, 255, 255, 0.8)'; g.setLineDash([2 * dpr, 2 * dpr]); g.beginPath();
    [0.5, 0.1].forEach(L => contour(P.xs, P.ys, P.I, L, (a, b) => { g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); }));
    g.stroke(); g.setLineDash([]);
  }
  }
  g.restore();
  // a scale bar
  const span = win[1] - win[0], bar = span > 10 ? 5 : span > 4 ? 1 : span > 1.5 ? 0.5 : 0.2;
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillRect(X(win[0]) + 6 * dpr, h - pad + 8 * dpr, sc * bar, 2 * dpr);
  g.fillText(bar >= 1 ? bar + ' µm' : (bar * 1000) + ' nm', X(win[0]) + 6 * dpr + sc * bar / 2, h - pad + 12 * dpr);
  $('pg-ac-map-note').textContent = note;
  cv.setAttribute('aria-label', 'Cross-section: ' + note);
  // hover read-out
  const tip = $('pg-ac-mtip');
  if (hover) {
    const x = WX(hover[0] * dpr), y = WY(hover[1] * dpr); let txt = '';
    if (x >= win[0] && x <= win[1] && y >= win[2] && y <= win[3]) {
      if (mode || R.kind === 'pd') { const P = R.mode.pic, i = cellOf(nodeLines(P.xs), x), j = cellOf(nodeLines(P.ys), y); txt = '|E|² ' + (100 * P.I[j * P.xs.length + i]).toFixed(1) + ' % of the peak';
        if (R.kind === 'pd') { const q = pdGeo(s); txt += Math.abs(x) <= q.hw && y >= q.t && y <= q.top ? (y > q.top - 0.1 ? ', n⁺ germanium' : ', intrinsic germanium') : Math.abs(x) <= q.sx && y >= 0 && y <= q.t ? ', p silicon' : ', oxide'; } }
      else if (R.kind === 'heater') { const M = R.map, i = cellOf(M.xs, x), j = cellOf(M.ys, y), v = M.v[j * (M.xs.length - 1) + i]; txt = v.toFixed(2) + ' × the waveguide’s rise; ' + (v * R.Ppi * 1e-3 * R.dTcore / (R.L * 1e-6)).toFixed(1) + ' K at P_π over ' + R.L + ' µm'; }
      else if (R.kind === 'pn') { if (x >= R.xs[0] && x <= R.xs[R.xs.length - 1] && y >= 0 && y <= t) { const nx = R.xs.length - 1, ny = R.ys.length - 1, i = cellOf(R.xs, x), j = cellOf(R.ys, y), q = R.fastY ? i * ny + j : j * nx + i, S = R.sols[Math.max(0, R.V.indexOf(+$('pg-ac-v').value))]; if (R.isSi[q]) txt = 'holes ' + S.p[q].toExponential(1) + ', electrons ' + S.n[q].toExponential(1) + ' cm⁻³'; } }
      else { const M = R.map, i = cellOf(M.xs, x), j = cellOf(M.ys, y); txt = 'E_x ' + M.E[j * (M.xs.length - 1) + i].toFixed(2) + ' × V/g'; }
    }
    if (txt) { tip.textContent = '(' + x.toFixed(2) + ', ' + y.toFixed(2) + ') µm · ' + txt; tip.hidden = false; tip.style.left = Math.max(0, Math.min(w / dpr - 260, hover[0] + 12)) + 'px'; tip.style.top = Math.max(0, hover[1] - 30) + 'px'; }
    else tip.hidden = true;
  } else tip.hidden = true;
}

// ---------------------------------------------------------------- charts and numbers
function charts() {
  if (!R || $('pg-p-act').hidden) return;
  const col = k => css('--s' + k), L = R.L, lam = R.spec.lam;
  const seg = $('pg-ac-c2seg'), opts = R.kind === 'heater' ? [['step', 'Step'], ['xt', 'Crosstalk']] : R.kind === 'pn' ? [['vpil', 'V_πL'], ['loss', 'Loss'], ['cap', 'Capacitance']] : R.kind === 'pd' ? [['bw', 'Bandwidth']] : [['field', 'Field']];
  if (!c2view || !opts.some(o => o[0] === c2view)) c2view = opts[0][0];
  if (seg.dataset.k !== R.kind) {
    seg.textContent = ''; seg.dataset.k = R.kind;
    opts.forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c2 = k; b.textContent = t; b.addEventListener('click', () => { c2view = k; charts(); }); seg.appendChild(b); });
  }
  [...seg.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.c2 === c2view ? 'true' : 'false'));
  seg.hidden = opts.length < 2;
  // chart 1: the phase over this length against the drive
  let c1;
  if (R.kind === 'pd') {   // responsivity against length: this cross-section's Γ, and Worked Example 22.1's assumed 0.5
    const Lm = Math.max(40, 3 * L), x = []; for (let k = 0; k <= 40; k++) x.push(+(Lm * k / 40).toFixed(2));
    c1 = { x, series: [{ name: 'this cross-section, Γ = ' + R.Gamma.toFixed(2), color: col(1), y: x.map(l => pdNums(R, l).resp) }, { name: 'Γ = 0.5 (Worked Example 22.1)', color: col(2), y: x.map(l => pdNums(R, l, null, 0.5).resp) }],
      xlabel: 'germanium length (µm)', xname: 'L', xunit: 'µm', ylabel: 'A/W', fmt: v => v.toFixed(3) + ' A/W' };
    $('pg-ac-c1-h').textContent = 'Responsivity against length at ' + Math.round(1000 * lam) + ' nm';
  } else if (R.kind === 'heater') { const x = []; for (let k = 0; k <= 40; k++) x.push(+(2 * R.Ppi * k / 40).toFixed(3)); c1 = { x, series: [{ name: 'phase', color: col(1), y: x.map(P => P / R.Ppi) }], xlabel: 'heater power (mW)', xname: 'P', xunit: 'mW', fmt: v => v.toFixed(3) + ' π' }; $('pg-ac-c1-h').textContent = 'Phase against heater power (any length)'; }
  else if (R.kind === 'pn') { c1 = { x: R.V, series: [{ name: 'phase', color: col(1), y: R.dneff.map(d => 2 * (d - R.dneff[0]) * L / lam) }], xlabel: 'reverse bias (V)', xname: 'V', xunit: 'V', fmt: v => v.toFixed(3) + ' π' }; $('pg-ac-c1-h').textContent = 'Phase over ' + L + ' µm against reverse bias'; }
  else { const x = [], k = (R.pushpull ? 2 : 1) * Math.abs(R.dneffPerV); for (let v = 0; v <= 10; v += 0.5) x.push(v); c1 = { x, series: [{ name: R.pushpull ? 'phase difference' : 'phase', color: col(1), y: x.map(v => 2 * k * v * L / lam) }], xlabel: 'voltage (V)', xname: 'V', xunit: 'V', fmt: v => v.toFixed(3) + ' π' }; $('pg-ac-c1-h').textContent = (R.pushpull ? 'Phase difference' : 'Phase') + ' over ' + (L / 10000) + ' cm against voltage'; }
  c1.ymin = 0; if (R.kind !== 'pd') c1.ylabel = 'phase (π)';
  lineChart($('pg-ac-c1'), $('pg-ac-t1'), $('pg-ac-l1'), c1);
  // chart 2
  let c2 = null; const h2 = $('pg-ac-c2-h');
  if (c2view === 'step') { const t90 = R.t90 || 1e-5, idx = R.step.t.map((t, i) => i).filter(i => R.step.t[i] <= 3 * t90); c2 = { x: idx.map(i => 1e6 * R.step.t[i]), series: [{ name: 'waveguide', color: col(1), y: idx.map(i => 100 * R.step.mode[i]) }], xlabel: 'time after a step of power (µs)', xname: 't', xunit: 'µs', ymin: 0, ymax: 105, ylabel: '% of the final rise', fmt: v => v.toFixed(1) + ' %' }; h2.textContent = 'Step response'; }
  else if (c2view === 'xt') { c2 = { x: R.crosstalk.x.map(v => +v.toFixed(3)), series: [{ name: 'rise', color: col(1), y: R.crosstalk.f.map(v => 100 * v) }], xlabel: 'distance from the heated waveguide (µm)', xname: 'x', xunit: 'µm', ymin: 0, ylabel: '% of the heated guide’s rise', fmt: v => v.toFixed(1) + ' %' }; h2.textContent = 'Crosstalk at the waveguide’s height'; }
  else if (c2view === 'vpil') { const k = R.V.map((v, i) => i).filter(i => i > 0); c2 = { x: k.map(i => R.V[i]), series: [{ name: 'V_πL', color: col(1), y: k.map(i => R.VpiL[i]) }], xlabel: 'reverse bias driven to (V)', xname: 'V', xunit: 'V', ylabel: 'V·cm', fmt: v => v.toFixed(3) + ' V·cm' }; h2.textContent = 'V_πL from 0 V to the bias'; }
  else if (c2view === 'loss') { c2 = { x: R.V, series: [{ name: 'loss', color: col(1), y: R.loss }], xlabel: 'reverse bias (V)', xname: 'V', xunit: 'V', ylabel: 'dB/cm', fmt: v => v.toFixed(2) + ' dB/cm' }; h2.textContent = 'Free-carrier loss against bias'; }
  else if (c2view === 'cap') { c2 = { x: R.V, series: [{ name: 'capacitance', color: col(1), y: R.C }], xlabel: 'reverse bias (V)', xname: 'V', xunit: 'V', ymin: 0, ylabel: 'fF/µm', fmt: v => v.toFixed(3) + ' fF/µm' }; h2.textContent = 'Junction capacitance per length'; }
  else if (c2view === 'bw') {   // Figure 22.2(a) for this diode: thin layers are RC-limited, thick ones transit-limited
    const x = []; for (let k = 0; k <= 28; k++) x.push(+(0.1 + 0.05 * k).toFixed(2));
    const nn = x.map(d => pdNums(R, L, d));
    c2 = { x, series: [{ name: '3 dB', color: col(1), y: nn.map(n => n.f3 / 1e9) }, { name: 'RC limit', color: col(2), y: nn.map(n => n.fRC / 1e9) }, { name: 'transit limit', color: col(3), y: nn.map(n => n.ft / 1e9) }],
      xlabel: 'intrinsic germanium thickness (µm)', xname: 'd', xunit: 'µm', ymin: 0, ymax: 150, ylabel: 'GHz', fmt: v => v.toFixed(1) + ' GHz' };
    h2.textContent = 'Bandwidth against thickness (' + L + ' × ' + R.spec.w + ' µm)';
  }
  else if (c2view === 'field') {
    const M = R.map, ncx = M.xs.length - 1, j = cellOf(M.ys, (XPF.tfln.slab + XPF.tfln.t) / 2), x = [], y = [];
    for (let i = 0; i < ncx; i++) { const cx = (M.xs[i] + M.xs[i + 1]) / 2; if (Math.abs(cx) <= R.gap / 2) { x.push(+cx.toFixed(3)); y.push(M.E[j * ncx + i]); } }
    c2 = { x, series: [{ name: 'E_x', color: col(1), y }], xlabel: 'across the gap, at the ridge’s mid-height (µm)', xname: 'x', xunit: 'µm', ymin: 0, ylabel: '× V/g', fmt: v => v.toFixed(3) + ' V/g' }; h2.textContent = 'Field across the gap';
  }
  lineChart($('pg-ac-c2'), $('pg-ac-t2'), $('pg-ac-l2'), c2);
}
function numbers() {
  const dl = $('pg-ac-dl'); dl.textContent = ''; $('pg-ac-cmp').textContent = '';
  if (!R) return;
  const row = (a, b) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; dl.appendChild(dt); dl.appendChild(dd); };
  const m = R.mode, s = R.spec, L = R.L;
  row('n_eff (TE0)', m.neff.toFixed(5)); row('group index n_g', m.ng.toFixed(4));
  if (R.kind === 'heater') {
    row('dn_eff/dT (all warmed)', (m.dndT * 1e4).toFixed(3) + ' × 10⁻⁴ /K');
    row('G′ (core rise)', R.Gp.toFixed(3) + ' W/(m·K)');
    row('P_π', R.Ppi.toFixed(2) + ' mW');
    row('ΔT·L for π', (s.lam * 1e-3 / (2 * m.dndT)).toFixed(2) + ' K·mm');
    row('10–90 % rise', ((R.t90 - R.t10) * 1e6).toFixed(1) + ' µs'); row('time constant (63 %)', (R.t63 * 1e6).toFixed(1) + ' µs');
    row('P_π × rise', (R.Ppi * (R.t90 - R.t10) * 1e6).toFixed(0) + ' mW·µs');
    const at = x => { const X = R.crosstalk.x, F = R.crosstalk.f, k = X.findIndex(v => v >= x); if (k < 1) return k === 0 ? 100 * F[0] : NaN; return 100 * (F[k - 1] + (F[k] - F[k - 1]) * (x - X[k - 1]) / (X[k] - X[k - 1])); };
    row('crosstalk at 5 / 10 µm', at(5).toFixed(0) + ' / ' + at(10).toFixed(0) + ' %');
    // Chapter 19's Table 19.1 (converged: quadratic elements on a fine mesh, BDF2 time steps; corrected on 3 Dec 2026)
    const book = { 'metal none': [25.6, 16], 'metal trench': [16.3, 20], 'metal undercut': [4.3, 184], 'doped none': [21.6, 13], 'doped trench': [15.6, 18], 'doped undercut': [4.1, 181] }[s.heater.type + ' ' + s.heater.iso];
    if (book && s.platform === 'rib' && Math.abs(s.w - 0.5) < 1e-6 && Math.abs(s.lam - 1.55) < 1e-6 && (s.heater.type === 'doped' || (Math.abs(s.heater.width - 2) < 1e-6 && Math.abs(s.heater.height - 1.68) < 1e-6)))
      $('pg-ac-cmp').textContent = 'Chapter 19, Table 19.1 gives ' + book[0] + ' mW and ' + book[1] + ' µs for this heater, from a converged finite-element model of the same cross-section.';
  } else if (R.kind === 'pn') {
    const at = v => R.V.indexOf(v);
    row('built-in voltage', R.vbi.toFixed(3) + ' V');
    row('depleted at 0 V', (1000 * R.W0).toFixed(0) + ' nm (abrupt: ' + (1000 * R.W0analytic).toFixed(0) + ')');
    [1, 2, 4].forEach(v => { if (at(v) > 0) row('V_πL at ' + v + ' V', R.VpiL[at(v)].toFixed(3) + ' V·cm'); });
    row('loss at 0 / 2 V', R.loss[0].toFixed(1) + ' / ' + (at(2) >= 0 ? R.loss[at(2)].toFixed(1) : '–') + ' dB/cm');
    row('capacitance at 0 / 2 V', R.C[0].toFixed(3) + ' / ' + (at(2) >= 0 ? R.C[at(2)].toFixed(3) : '–') + ' fF/µm');
    const ph = R.dneff.map(d => 2 * (d - R.dneff[0]) * L / s.lam), kpi = ph.findIndex(p => p >= 1);
    row('V_π over ' + L + ' µm', kpi > 0 ? (R.V[kpi - 1] + (1 - ph[kpi - 1]) / (ph[kpi] - ph[kpi - 1]) * (R.V[kpi] - R.V[kpi - 1])).toFixed(2) + ' V' : '> ' + R.V[R.V.length - 1] + ' V');
    row('loss over ' + L + ' µm at 2 V', at(2) >= 0 ? (R.loss[at(2)] * L * 1e-4).toFixed(2) + ' dB' : '–');
    const book = { 2e17: [106, 2.04, 4.7], 5e17: [69, 1.41, 13], 1e18: [50, 1.09, 28] }[s.pn.Na];
    if (book && s.pn.Na === s.pn.Nd && s.pn.shape === 'lateral' && !s.pn.xj && Math.abs(s.pn.xc - 1.2) < 1e-6 && Math.abs(s.w - 0.5) < 1e-6 && Math.abs(s.lam - 1.55) < 1e-6)
      $('pg-ac-cmp').textContent = 'Chapter 20, Table 20.1 (the depletion approximation with femwell’s mode) gives ' + book[0] + ' nm, ' + book[1] + ' V·cm at 2 V and ' + book[2] + ' dB/cm. Here Poisson’s equation is solved, so the depletion edges are soft, not abrupt: that puts V_πL 1–3 % below the book’s.';
  } else if (R.kind === 'pd') {
    const n = pdNums(R, L), p = s.pd;
    row('Γ (absorption in the Ge)', R.Gamma.toFixed(3));
    row('modal absorption', n.a.toFixed(0) + ' cm⁻¹, ' + (4.343e-4 * n.a).toFixed(3) + ' dB/µm');
    row('absorbed in ' + L + ' µm', (100 * n.absb).toFixed(1) + ' %'); row('95 % absorbed in', n.L95.toFixed(1) + ' µm');
    row('responsivity', n.resp.toFixed(3) + ' A/W');
    row('capacitance', (1e15 * n.Cj).toFixed(1) + ' + ' + p.Cp + ' fF');
    row('RC / transit limit', (n.fRC / 1e9).toFixed(0) + ' / ' + (n.ft / 1e9).toFixed(0) + ' GHz'); row('3 dB bandwidth', (n.f3 / 1e9).toFixed(1) + ' GHz');
    row('dark current', p.dark + ' nA');
    if (Math.abs(s.w - 4) < 1e-6 && Math.abs(p.d - 0.5) < 1e-6 && Math.abs(L - 15) < 1e-6 && p.alpha === 3000 && p.eta === 0.9 && p.cpl === 0.92 && p.Rl === 70 && p.Cp === 5 && Math.abs(s.lam - 1.55) < 1e-6) {
      const b = pdNums(R, L, null, 0.5);
      $('pg-ac-cmp').textContent = 'Worked Example 22.1 assumes half of the mode in the germanium (Γ = 0.5): ' + (100 * b.absb).toFixed(0) + ' % absorbed in 15 µm and ' + b.resp.toFixed(2) + ' A/W; 17 + 5 fF, 102 GHz RC, 54 GHz transit, 48 GHz together. This cross-section’s own mode gives Γ = ' + R.Gamma.toFixed(2) + ': germanium’s index is above silicon’s, so this mode is in effect a germanium mode (Γ weighs the field by n_Ge/n_eff, so it can pass 1). Light arriving from the silicon waveguide starts in a mix of it and slower-absorbing modes, so the book’s 0.5 is the cautious figure; the chart shows both.';
    }
  } else {
    row('V_πL, one arm', R.VpiL1.toFixed(2) + ' V·cm'); row('V_πL, push-pull', (R.VpiL1 / 2).toFixed(2) + ' V·cm');
    row('overlap Γ', R.Gamma.toFixed(3)); row('field at the ridge centre', R.Ecentre.toFixed(3) + ' × V/g');
    row('V_π over ' + (L / 10000) + ' cm', (R.VpiL / (L * 1e-4)).toFixed(2) + ' V (' + (R.pushpull ? 'push-pull' : 'one arm') + ')');
    if (Math.abs(R.gap - 5) < 1e-6 && Math.abs(R.r33 - 30.9) < 1e-6 && Math.abs(s.w - 1.2) < 1e-6)
      $('pg-ac-cmp').textContent = 'Chapter 20, Worked Example 20.2 assumes Γ = 0.5: 5.1 V·cm for one arm, 2.6 V·cm push-pull. Its field picture (sloped ridge walls, ground–signal–ground) gives 0.56 V/g at the ridge centre.';
  }
}
function csv() {
  if (!R) return;
  const L = R.L, lam = R.spec.lam; let lines;
  if (R.kind === 'heater') { lines = ['time_s,core_rise_fraction,mode_rise_fraction']; R.step.t.forEach((t, i) => lines.push(t.toExponential(4) + ',' + R.step.core[i].toFixed(5) + ',' + R.step.mode[i].toFixed(5))); lines.push('', 'distance_um,crosstalk_fraction'); R.crosstalk.x.forEach((x, i) => lines.push(x.toFixed(4) + ',' + R.crosstalk.f[i].toFixed(5))); }
  else if (R.kind === 'pn') { lines = ['reverse_bias_V,dneff_re,dneff_im,phase_pi_over_' + L + 'um,loss_dB_per_cm,VpiL_Vcm,capacitance_fF_per_um']; R.V.forEach((v, i) => lines.push([v, R.dneff[i].toExponential(6), R.dk[i].toExponential(6), (2 * (R.dneff[i] - R.dneff[0]) * L / lam).toFixed(5), R.loss[i].toFixed(4), isFinite(R.VpiL[i]) ? R.VpiL[i].toFixed(4) : '', R.C[i].toFixed(5)].join(','))); }
  else if (R.kind === 'pd') {
    lines = ['length_um,absorbed_fraction,responsivity_A_per_W'];
    for (let k = 0; k <= 60; k++) { const l = Math.max(40, 3 * L) * k / 60, n = pdNums(R, l); lines.push([l.toFixed(2), n.absb.toFixed(5), n.resp.toFixed(5)].join(',')); }
    lines.push('', 'intrinsic_Ge_um,f3dB_GHz,fRC_GHz,ftransit_GHz,capacitance_fF');
    for (let k = 0; k <= 28; k++) { const d = 0.1 + 0.05 * k, n = pdNums(R, L, d); lines.push([d.toFixed(2), (n.f3 / 1e9).toFixed(3), (n.fRC / 1e9).toFixed(3), (n.ft / 1e9).toFixed(3), (1e15 * n.C).toFixed(3)].join(',')); }
  }
  else { lines = ['dneff_per_V_one_arm,VpiL_one_arm_Vcm,Gamma,field_at_centre_over_V_per_g', [R.dneffPerV.toExponential(6), R.VpiL1.toFixed(4), R.Gamma.toFixed(4), R.Ecentre.toFixed(4)].join(',')]; }
  ctx.saveFile('active-' + R.kind + '.csv', lines.join('\n') + '\n', 'text/csv');
}

export function redrawAct() {
  if ($('pg-p-act').hidden) return;
  if (!started) { started = true; run(); }
  $('pg-ac-vwrap').hidden = !(R && R.kind === 'pn' && view === 'effect');
  if (R && R.kind === 'pn') $('pg-ac-vout').textContent = (+$('pg-ac-v').value).toFixed(2) + ' V';
  $('pg-ac-m1').textContent = R ? (R.kind === 'heater' ? 'Temperature' : R.kind === 'pn' ? 'Carriers' : R.kind === 'pd' ? 'Absorption' : 'Field') : 'Effect';
  picture(); charts(); numbers();
}
export function actBusy() { return busy; }
export function initAct(context) {
  ctx = context;
  $('pg-ac-eff').addEventListener('change', () => { syncControls(true); });
  $('pg-ac-pf').addEventListener('change', () => { $('pg-ac-w').value = XPF[$('pg-ac-pf').value].w; syncControls(false); });
  ['pg-ac-ht', 'pg-ac-iso'].forEach(id => $(id).addEventListener('change', () => syncControls(false)));
  syncControls(true);
  $('pg-ac-run').addEventListener('click', run);
  $('pg-ac-L').addEventListener('change', () => { if (R) { R.L = num('pg-ac-L', 1, 1e5, R.L); redrawAct(); } });
  $('pg-ac-send').addEventListener('click', () => { if (R) ctx.addActive(R.kind === 'pd' ? pdPart(R) : R.part, R.L); });
  $('pg-ac-csv').addEventListener('click', csv);
  $('pg-ac-v').addEventListener('input', () => { $('pg-ac-vout').textContent = (+$('pg-ac-v').value).toFixed(2) + ' V'; picture(); });
  document.querySelectorAll('[data-acm]').forEach(b => b.addEventListener('click', () => { view = b.dataset.acm; resetZoom(); document.querySelectorAll('[data-acm]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); redrawAct(); }));
  document.querySelectorAll('[data-acz]').forEach(b => b.addEventListener('click', () => { zoom = b.dataset.acz; resetZoom(); document.querySelectorAll('[data-acz]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); picture(); }));
  const cv = $('pg-ac-map');
  // scroll or pinch to zoom about the pointer, drag to pan, double-click to fit: scale by f, the point under (ax, ay)
  // moving to (bx, by) (client pixels)
  const zoomAt = (f, ax, ay, bx = ax, by = ay) => {
    if (!MAPV || !R) return;
    const r = cv.getBoundingClientRect(), M = MAPV, px = (ax - r.left) * M.dpr, py = (ay - r.top) * M.dpr, qx = (bx - r.left) * M.dpr, qy = (by - r.top) * M.dpr;
    const wx = M.win[0] + (px - M.ox) / M.sc, wy = M.win[2] + (M.oy - py) / M.sc;
    const s2 = Math.max(1, Math.min(40, ZV.s * f)); if (s2 === 1) { resetZoom(); picture(); return; }
    const sc2 = M.sc * s2 / ZV.s, cxp = M.ox + M.sc * (M.win[1] - M.win[0]) / 2, cyp = M.oy - M.sc * (M.win[3] - M.win[2]) / 2;   // the box centre stays put
    ZV.cx = wx - (qx - cxp) / sc2; ZV.cy = wy + (qy - cyp) / sc2; ZV.s = s2;
    $('pg-ac-fit').hidden = false; cv.classList.add('pg-zoomed'); picture();
  };
  cv.addEventListener('wheel', ev => { if (!MAPV || !R) return; ev.preventDefault(); zoomAt(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)), ev.clientX, ev.clientY); }, { passive: false });
  const pinch = addPinch(cv, zoomAt);
  cv.addEventListener('pointerdown', ev => { if (ev.button !== 0 || ZV.s === 1 || !MAPV || pinch.active()) { panAc = null; return; } panAc = { x: ev.clientX, y: ev.clientY, cx: ZV.cx, cy: ZV.cy }; cv.setPointerCapture(ev.pointerId); cv.classList.add('pg-panning'); });
  const endPan = () => { panAc = null; cv.classList.remove('pg-panning'); };
  cv.addEventListener('pointerup', endPan); cv.addEventListener('pointercancel', endPan);
  cv.addEventListener('dblclick', () => { resetZoom(); picture(); });
  $('pg-ac-fit').addEventListener('click', () => { resetZoom(); picture(); });
  $('pg-ac-png').addEventListener('click', () => { if (R) ctx.savePng(cv, 'cross-section-' + R.kind + '-' + view); });
  cv.addEventListener('pointermove', ev => { if (panAc && MAPV && !pinch.active()) { const M = MAPV; ZV.cx = panAc.cx - (ev.clientX - panAc.x) * M.dpr / M.sc; ZV.cy = panAc.cy + (ev.clientY - panAc.y) * M.dpr / M.sc; } });
  cv.addEventListener('pointermove', ev => { const r = cv.getBoundingClientRect(); hover = [ev.clientX - r.left, ev.clientY - r.top]; picture(); });
  cv.addEventListener('pointerleave', () => { hover = null; picture(); });
  new ResizeObserver(() => { if (!$('pg-p-act').hidden) { picture(); charts(); } }).observe(cv.parentElement);
}
