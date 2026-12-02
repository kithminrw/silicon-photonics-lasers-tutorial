// Photonics Playground: the Circuits tab. A schematic editor for circuits of compact models (pg-circuit.js): drag the
// parts, join ports by dragging from one to another, set each part's numbers, and read the spectra between the pins.
// The FDTD tab's device can join in as a part: it is run once from each of its ports to measure its S-matrix.
import { TYPES, PRESETS, presetById, portsOf, sizeOf, paramsOf, solve, simulate, DEFAULT_ACT, actIndex, GAIN_MEDIUM, laserAnalysis } from './pg-circuit.js';
import { LUT_MAG, lineChart, niceTicks } from './pg-chart.js';
import { runHeadless } from './pg-headless.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, net = null, sel = null, drag = null, wire = null, VIEW = null, res = null, db = true, about = '', busyF = false, nextId = 1;
// sel: { comp: id } or { wire: index }

// ---------------------------------------------------------------- the netlist
function load(id) {
  const p = presetById(id); net = p.build(); about = p.about; sel = null; res = null; eye = null;
  const rg = p.range || [1500, 1600]; $('pg-ci-l0').value = rg[0]; $('pg-ci-l1').value = rg[1];
  nextId = net.comps.length + 1; $('pg-ci-about').textContent = about; laserPin = p.laser || null; las = null; fillPins(); props(); compute(); eyePreset(p.eye);
}
function newId(type) { let k = nextId++; while (net.comps.some(c => c.id === type + k)) k = nextId++; return type + k; }
function addComp(type, data, at) {
  const b = bounds(), c = { id: newId(type), type, x: Math.round(b[2] + 30), y: Math.round((b[1] + b[3]) / 2 - 20), params: {} };
  if (at) { const [w0, h0] = type === 'act' ? [76, 26] : sizeOf({ type }); c.x = Math.round(at[0] - w0 / 2); c.y = Math.round(at[1] - h0 / 2); }
  if (type === 'gain') c.data = JSON.parse(JSON.stringify(GAIN_MEDIUM));
  if (type === 'pin') { let k = 1; while (net.comps.some(x => x.name === 'pin' + k)) k++; c.name = 'pin' + k; }
  if (data && type === 'act') { c.data = JSON.parse(JSON.stringify(data)); c.params = { L: data.kind === 'eo' ? 5000 : data.kind === 'pn' ? 1000 : 300, drive: data.kind === 'pn' ? 2 : 0 }; }
  else if (data) { c.data = data; c.name = data.name; }
  net.comps.push(c); sel = { comp: c.id }; fillPins(); props(); compute();
  return c;
}
function bounds() {
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  net.comps.forEach(c => { const [w, h] = sizeOf(c); b = [Math.min(b[0], c.x), Math.min(b[1], c.y), Math.max(b[2], c.x + w), Math.max(b[3], c.y + h)]; });
  return isFinite(b[0]) ? b : [0, 0, 400, 300];
}
function portPos(c, name) { const p = portsOf(c).find(q => q.name === name); return p ? [c.x + p.x, c.y + p.y, p] : null; }
function del() {
  if (!sel) return;
  if (sel.comp) { net.wires = net.wires.filter(w => w[0] !== sel.comp && w[2] !== sel.comp); net.comps = net.comps.filter(c => c.id !== sel.comp); }
  else net.wires.splice(sel.wire, 1);
  sel = null; fillPins(); props(); compute();
}

// ---------------------------------------------------------------- solving and the chart
function range() { const a = +$('pg-ci-l0').value / 1000, b = +$('pg-ci-l1').value / 1000, n = Math.max(11, Math.min(20001, +$('pg-ci-n').value | 0)); return [Math.min(a, b), Math.max(a, b), n]; }
function compute() {
  if (!net) return;
  const t0 = performance.now(), [a, b, n] = range();
  try { res = solve(net, a, b, n); $('pg-ci-status').textContent = 'Solved ' + n + ' wavelengths in ' + Math.round(performance.now() - t0) + ' ms: ' + net.comps.filter(c => c.type !== 'pin').length + ' parts, ' + net.wires.length + ' joins.'; }
  catch (e) { res = null; $('pg-ci-status').textContent = 'The circuit could not be solved: ' + e.message; }
  draw(); drawSpec(); fillTable(); laserSoon();
}
function fillPins() {
  const s = $('pg-ci-from'), prev = s.value; s.textContent = '';
  net.comps.filter(c => c.type === 'pin').forEach(c => { const o = document.createElement('option'); o.value = c.name; o.textContent = c.name; s.appendChild(o); });
  if ([...s.options].some(o => o.value === prev)) s.value = prev;
  if ($('pg-ey-mod')) fillEye();
}
function series() {
  if (!res) return [];
  const k = res.pins.indexOf($('pg-ci-from').value); if (k < 0) return [];
  const out = [];
  res.pins.forEach((name, m) => {
    if (m === k) return;
    const y = new Float64Array(res.nf); for (let f = 0; f < res.nf; f++) { const o = 2 * ((f * res.np + m) * res.np + k); y[f] = res.S[o] * res.S[o] + res.S[o + 1] * res.S[o + 1]; }
    out.push({ name, y });
  });
  const back = new Float64Array(res.nf); for (let f = 0; f < res.nf; f++) { const o = 2 * ((f * res.np + k) * res.np + k); back[f] = res.S[o] * res.S[o] + res.S[o + 1] * res.S[o + 1]; }
  if (Math.max(...back) > 1e-6) out.push({ name: 'back to ' + res.pins[k], y: back });
  out.forEach((s, q) => { s.color = css('--s' + (q % 8 + 1)); });
  return out;
}
function drawSpec() {
  const cv = $('pg-ci-spec'); if (!cv || $('pg-p-circ').hidden) return;
  const ser = series(), tf = v => db ? 10 * Math.log10(Math.max(1e-9, v)) : v;
  lineChart(cv, $('pg-ci-tip'), $('pg-ci-legend'), ser.length ? { x: Array.from(res.lam, l => 1000 * l), series: ser.map(s => ({ name: s.name, color: s.color, y: Array.from(s.y, tf) })),
    xlabel: 'wavelength (nm)', xname: 'λ', xunit: 'nm', ymin: db ? null : 0, ymax: db ? null : 1.05, fmt: v => db ? v.toFixed(2).replace('-', '−') + ' dB' : (100 * v).toFixed(1) + ' %' } : null);
}
function fillTable() {
  const tb = $('pg-ci-table').tBodies[0]; tb.textContent = '';
  const ser = series(); if (!ser.length) return;
  const n = res.nf, mid = Math.floor(n / 2);
  ser.forEach(s => {
    let mx = 0, mn = Infinity, fmx = 0, fmn = 0; for (let f = 0; f < n; f++) { if (s.y[f] > mx) { mx = s.y[f]; fmx = f; } if (s.y[f] < mn) { mn = s.y[f]; fmn = f; } }
    const tr = document.createElement('tr'), td = t => { const c = document.createElement('td'); c.textContent = t; tr.appendChild(c); };
    const dB = v => (10 * Math.log10(Math.max(1e-12, v))).toFixed(2).replace('-', '−') + ' dB';
    td(s.name); td(dB(s.y[mid])); td(dB(mx) + ' at ' + (1000 * res.lam[fmx]).toFixed(2)); td(dB(mn) + ' at ' + (1000 * res.lam[fmn]).toFixed(2)); tb.appendChild(tr);
  });
  $('pg-ci-mid').textContent = (1000 * res.lam[mid]).toFixed(1);
}

// ---------------------------------------------------------------- the schematic
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, w: r.width, h: r.height };
}
function label(c) {
  const P = paramsOf(c);
  switch (c.type) {
    case 'wg': return (+P.L.toFixed(2)) + ' µm';
    case 'dc': return Math.round(100 * P.k2) + ' %';
    case 'ybr': return 'Y';
    case 'ps': return 'φ ' + (+P.phase.toFixed(3)) + 'π';
    case 'gc': return 'GC';
    case 'term': return '⊣';
    case 'fdtd': return c.name || 'FDTD';
    case 'gain': return 'gain ' + (+P.drive.toFixed(1)) + ' mA · ' + (+P.L.toFixed(0)) + ' µm';
    case 'mirror': return 'R ' + (+P.R.toFixed(3));
    case 'facet': return 'R ' + (+P.R.toFixed(3));
    case 'dbr': return 'Bragg ' + (+(1000 * P.lamB).toFixed(1)) + ' nm';
    case 'act': return (c.data.kind === 'heater' ? 'heater ' : c.data.kind === 'pn' ? 'PN ' : 'EO ') + (+P.drive.toFixed(2)) + ' ' + c.data.unit + ' · ' + (+P.L.toFixed(1)) + ' µm';
    default: return '';
  }
}
export function draw() {
  const cv = $('pg-ci-cv'); if (!cv || $('pg-p-circ').hidden || !net) return;
  const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
  const b = bounds(), pad = 40, s = Math.min(1.5, (w - 2 * pad) / Math.max(1, b[2] - b[0]), (h - 2 * pad) / Math.max(1, b[3] - b[1]));
  const ox = (w - s * (b[2] - b[0])) / 2 - s * b[0], oy = (h - s * (b[3] - b[1])) / 2 - s * b[1];
  if (!drag) VIEW = { s, ox, oy };
  const V = VIEW, X = x => V.ox + V.s * x, Y = y => V.oy + V.s * y;
  const ink = 'rgba(220, 232, 248, 0.9)', dim = 'rgba(170, 200, 235, 0.55)', acc = '#f0b84a';
  // wires: curves leaving each port outwards
  const out = (c, p) => { const [W, H] = sizeOf(c); return p.x <= 0.5 ? [-1, 0] : p.x >= W - 0.5 ? [1, 0] : p.y <= 0.5 ? [0, -1] : p.y >= H - 0.5 ? [0, 1] : [0, 0]; };
  const curve = (A, B, da, dbb) => { const L = Math.max(30, 0.4 * Math.hypot(B[0] - A[0], B[1] - A[1])); return [A, [A[0] + da[0] * L, A[1] + da[1] * L], [B[0] + dbb[0] * L, B[1] + dbb[1] * L], B]; };
  net.wires.forEach((wr, k) => {
    const ca = net.comps.find(c => c.id === wr[0]), cb = net.comps.find(c => c.id === wr[2]); if (!ca || !cb) return;
    const A = portPos(ca, wr[1]), B = portPos(cb, wr[3]); if (!A || !B) return;
    const cu = curve([X(A[0]), Y(A[1])], [X(B[0]), Y(B[1])], out(ca, A[2]), out(cb, B[2]));
    g.strokeStyle = sel && sel.wire === k ? acc : 'rgba(140, 196, 242, 0.85)'; g.lineWidth = sel && sel.wire === k ? 3 : 2;
    g.beginPath(); g.moveTo(...cu[0]); g.bezierCurveTo(...cu[1], ...cu[2], ...cu[3]); g.stroke(); wr._cu = cu;
  });
  g.lineWidth = 1;
  // parts
  g.font = Math.max(8, Math.min(11, 12 * V.s)).toFixed(1) + 'px "IBM Plex Mono", monospace'; g.textBaseline = 'middle';   // smaller text on a crowded schematic
  net.comps.forEach(c => {
    const [W, H] = sizeOf(c), x = X(c.x), y = Y(c.y), on = sel && sel.comp === c.id;
    if (c.type === 'pin') {
      g.beginPath(); g.arc(X(c.x + 9), Y(c.y + 9), 8 * V.s, 0, 2 * Math.PI); g.fillStyle = on ? acc : '#2a3c58'; g.fill(); g.strokeStyle = ink; g.stroke();
      g.fillStyle = ink; g.textAlign = 'center'; g.fillText(c.name, X(c.x + 9), Y(c.y - 6)); return;
    }
    g.fillStyle = on ? 'rgba(240, 184, 74, 0.18)' : 'rgba(30, 45, 70, 0.9)'; g.strokeStyle = on ? acc : dim; g.lineWidth = on ? 2 : 1;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, W * V.s, H * V.s, 5) : g.rect(x, y, W * V.s, H * V.s); g.fill(); g.stroke(); g.lineWidth = 1;
    // a sketch of what it is
    g.strokeStyle = 'rgba(140, 196, 242, 0.9)'; g.lineWidth = 2; g.beginPath();
    const P = portsOf(c), cx = x + W * V.s / 2, cy = y + H * V.s / 2;
    if (c.type === 'dc') { const yA = Y(c.y + 8), yB = Y(c.y + 36), m = (yA + yB) / 2; g.moveTo(x, yA); g.bezierCurveTo(cx - 10, yA, cx - 14, m - 3, cx, m - 3); g.bezierCurveTo(cx + 14, m - 3, cx + 10, yA, x + W * V.s, yA); g.moveTo(x, yB); g.bezierCurveTo(cx - 10, yB, cx - 14, m + 3, cx, m + 3); g.bezierCurveTo(cx + 14, m + 3, cx + 10, yB, x + W * V.s, yB); }
    else if (c.type === 'ybr') { const a = P[0], b1 = P[1], b2 = P[2]; g.moveTo(X(c.x + a.x), Y(c.y + a.y)); g.lineTo(cx, cy); g.lineTo(X(c.x + b1.x), Y(c.y + b1.y)); g.moveTo(cx, cy); g.lineTo(X(c.x + b2.x), Y(c.y + b2.y)); }
    else if (c.type === 'wg' || c.type === 'ps' || c.type === 'gc' || c.type === 'act' || c.type === 'gain' || c.type === 'dbr' || c.type === 'facet') { g.moveTo(x, cy); g.lineTo(x + W * V.s, cy); }
    else if (c.type === 'mirror') { g.moveTo(x, cy); g.lineTo(cx, cy); }
    g.stroke(); g.lineWidth = 1;
    if (c.type === 'ps') { g.fillStyle = 'rgba(240, 184, 74, 0.85)'; g.fillRect(cx - 14 * V.s, cy - 8 * V.s, 28 * V.s, 4 * V.s); }
    if (c.type === 'gain') { g.fillStyle = 'rgba(227, 73, 72, 0.55)'; g.fillRect(x + 8 * V.s, cy - 6 * V.s, (W - 16) * V.s, 12 * V.s); }
    if (c.type === 'mirror' || c.type === 'facet') { g.fillStyle = 'rgba(220, 232, 248, 0.9)'; g.fillRect(cx - 2 * V.s, cy - 11 * V.s, (c.type === 'mirror' ? 5 : 3) * V.s, 22 * V.s); }
    if (c.type === 'dbr') { g.strokeStyle = 'rgba(240, 184, 74, 0.9)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < 12; k++) { const xx = x + (10 + k * 5) * V.s; g.moveTo(xx, cy - 5 * V.s); g.lineTo(xx, cy + 5 * V.s); } g.stroke(); }
    if (c.type === 'act') {   // a heater strip above, the two halves of a junction, or electrodes either side
      const k = c.data.kind, bw = 52 * V.s, bx = cx - bw / 2;
      if (k === 'heater') { g.fillStyle = 'rgba(240, 120, 74, 0.9)'; g.fillRect(bx, cy - 9 * V.s, bw, 4 * V.s); }
      else if (k === 'pn') { g.fillStyle = 'rgba(227, 73, 72, 0.75)'; g.fillRect(bx, cy - 6 * V.s, bw, 4 * V.s); g.fillStyle = 'rgba(57, 135, 229, 0.85)'; g.fillRect(bx, cy + 2 * V.s, bw, 4 * V.s); }
      else { g.fillStyle = 'rgba(240, 200, 90, 0.85)'; g.fillRect(bx, cy - 9 * V.s, bw, 3 * V.s); g.fillRect(bx, cy + 6 * V.s, bw, 3 * V.s); }
    }
    g.fillStyle = ink; g.textAlign = 'center'; g.fillText(label(c), cx, c.type === 'dc' || c.type === 'ybr' || c.type === 'fdtd' || c.type === 'act' || c.type === 'gain' || c.type === 'mirror' || c.type === 'facet' ? y - 8 : cy - 11 * V.s);
    P.forEach(p => {
      const px = X(c.x + p.x), py = Y(c.y + p.y); g.beginPath(); g.arc(px, py, 3.5, 0, 2 * Math.PI); g.fillStyle = '#dce6f5'; g.fill();
      if ((c.type === 'fdtd' || c.type === 'dc') && V.s >= 0.7) { g.fillStyle = dim; g.textAlign = p.x <= 0 ? 'right' : 'left'; g.fillText(p.name, px + (p.x <= 0 ? -5 : 5), py + (c.type === 'dc' ? (p.y < 20 ? -7 : 7) : 0)); }
    });
  });
  if (wire) { g.strokeStyle = acc; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(wire.from[0]), Y(wire.from[1])); g.lineTo(wire.to[0], wire.to[1]); g.stroke(); g.setLineDash([]); }
  cv.setAttribute('aria-label', 'Circuit schematic: ' + net.comps.length + ' parts and ' + net.wires.length + ' joins. Use the list beside to choose parts and change their numbers.');
}
function hitPort(px, py) {
  const V = VIEW; let best = null, bd = 9;
  net.comps.forEach(c => portsOf(c).forEach(p => { const d = Math.hypot(V.ox + V.s * (c.x + p.x) - px, V.oy + V.s * (c.y + p.y) - py); if (d < bd) { bd = d; best = { c, p }; } }));
  return best;
}
function hitComp(px, py) {
  const V = VIEW;
  for (let k = net.comps.length - 1; k >= 0; k--) { const c = net.comps[k], [W, H] = sizeOf(c), x = V.ox + V.s * c.x, y = V.oy + V.s * c.y; if (px >= x - 4 && px <= x + W * V.s + 4 && py >= y - 4 && py <= y + H * V.s + 4) return c; }
  return null;
}
function hitWire(px, py) {
  for (let k = 0; k < net.wires.length; k++) {
    const cu = net.wires[k]._cu; if (!cu) continue;
    for (let t = 0; t <= 1; t += 0.04) { const u = 1 - t, x = u * u * u * cu[0][0] + 3 * u * u * t * cu[1][0] + 3 * u * t * t * cu[2][0] + t * t * t * cu[3][0], y = u * u * u * cu[0][1] + 3 * u * u * t * cu[1][1] + 3 * u * t * t * cu[2][1] + t * t * t * cu[3][1]; if (Math.hypot(x - px, y - py) < 6) return k; }
  }
  return -1;
}
function pointer(ev) {
  if (!VIEW) return;
  const r = $('pg-ci-cv').getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, V = VIEW;
  if (ev.type === 'pointerdown') {
    $('pg-ci-cv').focus({ preventScroll: true });
    const hp = hitPort(px, py);
    if (hp) { const pp = portPos(hp.c, hp.p.name); wire = { c: hp.c.id, p: hp.p.name, from: [pp[0], pp[1]], to: [px, py] }; }
    else {
      const c = hitComp(px, py);
      if (c) { sel = { comp: c.id }; drag = { c, x: px, y: py, ox: c.x, oy: c.y }; }
      else { const k = hitWire(px, py); sel = k >= 0 ? { wire: k } : null; }
      props();
    }
    $('pg-ci-cv').setPointerCapture(ev.pointerId); draw();
  } else if (ev.type === 'pointermove') {
    if (drag) { drag.c.x = Math.round(drag.ox + (px - drag.x) / V.s); drag.c.y = Math.round(drag.oy + (py - drag.y) / V.s); draw(); }
    else if (wire) { wire.to = [px, py]; draw(); }
    else $('pg-ci-cv').style.cursor = hitPort(px, py) ? 'crosshair' : hitComp(px, py) ? 'move' : 'default';
  } else if (ev.type === 'pointerup' || ev.type === 'pointercancel') {
    if (wire && ev.type === 'pointerup') {
      const hp = hitPort(px, py);
      if (hp && !(hp.c.id === wire.c && hp.p.name === wire.p)) {
        // one join per port: a new one replaces the old
        net.wires = net.wires.filter(w => !((w[0] === wire.c && w[1] === wire.p) || (w[2] === wire.c && w[3] === wire.p) || (w[0] === hp.c.id && w[1] === hp.p.name) || (w[2] === hp.c.id && w[3] === hp.p.name)));
        net.wires.push([wire.c, wire.p, hp.c.id, hp.p.name]); sel = { wire: net.wires.length - 1 }; compute();
      }
    }
    if (drag && ev.type === 'pointerup' && (drag.c.x !== drag.ox || drag.c.y !== drag.oy)) { drag = null; draw(); }
    drag = null; wire = null; draw();
  }
}
function key(ev) {
  if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); del(); }
  else if (ev.key === 'Escape') { sel = null; props(); draw(); }
}

// ---------------------------------------------------------------- the panel of numbers
function props() {
  const box = $('pg-ci-props'); box.textContent = '';
  const pick = document.createElement('select'); pick.setAttribute('aria-label', 'Part to change');
  const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; pick.appendChild(o); };
  opt('', '(choose a part)'); net.comps.forEach(c => opt(c.id, (c.type === 'pin' ? 'pin ' + c.name : (c.type === 'act' ? c.data.name : TYPES[c.type].name) + ' ' + c.id)));
  pick.value = sel && sel.comp ? sel.comp : '';
  pick.addEventListener('change', () => { sel = pick.value ? { comp: pick.value } : null; props(); draw(); });
  const l0 = document.createElement('label'); l0.className = 'pg-ed-f'; l0.appendChild(document.createTextNode('part ')); l0.appendChild(pick); box.appendChild(l0);
  const c = sel && sel.comp && net.comps.find(x => x.id === sel.comp); if (!c) return;
  if (c.type === 'pin') {
    const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode('name ')); const inp = document.createElement('input'); inp.type = 'text'; inp.size = 10; inp.value = c.name;
    inp.addEventListener('change', () => { const v = inp.value.trim(); if (v && !net.comps.some(x => x !== c && x.type === 'pin' && x.name === v)) { c.name = v; fillPins(); compute(); props(); } else inp.value = c.name; });
    l.appendChild(inp); box.appendChild(l);
  }
  Object.entries(TYPES[c.type].params).forEach(([k, [def, lab]]) => {
    const drv = (c.type === 'act' || c.type === 'gain') && k === 'drive';
    const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode((drv && c.type === 'act' ? (c.data.kind === 'heater' ? 'power (mW)' : 'voltage (V)') : lab) + ' '));
    const inp = document.createElement('input'); inp.type = 'number'; inp.step = 'any'; inp.value = c.params[k] != null ? c.params[k] : def;
    let rng = null;
    inp.addEventListener('change', () => { const v = +inp.value; if (isFinite(v)) { c.params[k] = v; if (rng) rng.value = v; compute(); } });
    l.appendChild(inp); box.appendChild(l);
    if (drv) {   // a slider for the drive: the spectrum follows as it moves
      const lo = c.type === 'gain' ? 0 : c.data.dmin || 0, hi = c.type === 'gain' ? 200 : c.data.dmax || 4;
      rng = document.createElement('input'); rng.type = 'range'; rng.className = 'pg-ci-range'; rng.min = lo; rng.max = hi; rng.step = (hi - lo) / 400; rng.value = inp.value;
      rng.setAttribute('aria-label', (c.type === 'gain' ? 'Current' : c.data.kind === 'heater' ? 'Heater power' : 'Voltage') + ' of ' + c.id);
      rng.addEventListener('input', () => { inp.value = rng.value; c.params.drive = +rng.value; live(); });
      box.appendChild(rng);
    }
  });
  if (c.type === 'gain') { const p = document.createElement('span'); p.className = 'pg-ed-note'; p.textContent = c.data.name + ': Γ = ' + c.data.Gam + ', α_i = ' + c.data.ai + ' /cm, gain peak ' + (1000 * c.data.lamp).toFixed(0) + ' nm, ' + (2000 * c.data.half).toFixed(0) + ' nm wide. The spectra above show it at transparency; the Laser card finds what it does when pumped.'; box.appendChild(p); }
  if (c.type === 'act') {
    const D = c.data, P = paramsOf(c), p = document.createElement('span'); p.className = 'pg-ed-note';
    p.textContent = D.name + ' on the ' + D.src + (D.kind === 'heater' ? ': P_π = ' + D.Ppi.toFixed(1) + ' mW (the phase is π P/P_π at any length)' : ': V_πL ' + vpil(D, P.drive) + ' at this bias') + '; n_eff ' + D.neff.toFixed(4) + ', n_g ' + D.ng.toFixed(3) + '.';
    box.appendChild(p);
  }
  if (c.type !== 'pin' && c.type !== 'term') { const fl = document.createElement('button'); fl.type = 'button'; fl.className = 'pg-btn pg-small-btn'; fl.textContent = 'mirror'; fl.addEventListener('click', () => { c.flip = !c.flip; draw(); }); box.appendChild(fl); }
  const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'pg-btn pg-small-btn'; rm.textContent = 'delete'; rm.addEventListener('click', del); box.appendChild(rm);
  if (c.type === 'fdtd') { const p = document.createElement('span'); p.className = 'pg-ed-note'; p.textContent = c.data.ports.length + ' ports, measured from ' + Math.round(1000 * c.data.lam[0]) + ' to ' + Math.round(1000 * c.data.lam[c.data.lam.length - 1]) + ' nm' + (c.data.recip != null ? '; reciprocity |S_ij − S_ji| ≤ ' + c.data.recip.toFixed(3) : ''); box.appendChild(p); }
}

// ---------------------------------------------------------------- the FDTD tab's device as a part
async function takeFdtd() {
  if (busyF) return;
  let sc; try { sc = ctx.makeScene(ctx.state); } catch (e) { $('pg-ci-status').textContent = e.message; return; }
  if (sc.run && sc.run.cw) { $('pg-ci-status').textContent = 'Switch the source to a pulse (Simulation card) first: the S-matrix needs the whole spectrum.'; return; }
  busyF = true; $('pg-ci-fdtd').disabled = true; ctx.pauseMain();
  const P = sc.ports.length, name = ctx.state.custom ? 'device' : (ctx.presetName ? ctx.presetName() : 'device');
  let lam = null, S = null;
  try {
    for (let j = 0; j < P; j++) {
      // the source just outside port j, launching inwards
      const pj = sc.ports[j], sgn = pj.dir === '-' ? -1 : 1, sh = 0.4, c = pj.normal === 'y' ? [pj.center[0], pj.center[1] + sgn * sh] : [pj.center[0] + sgn * sh, pj.center[1]];
      const s2 = Object.assign({}, sc, { source: { center: c, normal: pj.normal, dir: sgn > 0 ? '-' : '+', span: pj.span, port: pj.name, mode: 0 } });
      $('pg-ci-status').textContent = 'Measuring the FDTD device: a run from port ' + pj.name + ' (' + (j + 1) + ' of ' + P + ')…';
      const r = await runHeadless(s2, {}), G = r.G, A = r.A, nf = G.nf;
      if (!lam) { lam = Array.from(G.lam); S = new Float64Array(nf * P * P * 2); }
      for (let f = 0; f < nf; f++) {
        const oj = G.ports[j], aj = A.amps(j, f, 0), ir = oj.dir > 0 ? aj.mr : aj.pr, ii = oj.dir > 0 ? aj.mi : aj.pi, sj = Math.sqrt(aj.N), den = (ir * ir + ii * ii) * sj;
        for (let i = 0; i < P; i++) {
          const oi = G.ports[i], ai = A.amps(i, f, 0), xr = oi.dir > 0 ? ai.pr : ai.mr, xi = oi.dir > 0 ? ai.pi : ai.mi, si = Math.sqrt(ai.N);
          // S_ij = x_i sqrt(N_i) / (x_in sqrt(N_j))
          const o = 2 * ((f * P + i) * P + j); S[o] = (xr * ir + xi * ii) * si / den; S[o + 1] = (xi * ir - xr * ii) * si / den;
        }
      }
    }
    let recip = 0; const nf = lam.length;
    for (let f = 0; f < nf; f++) for (let i = 0; i < P; i++) for (let j = i + 1; j < P; j++) { const a = 2 * ((f * P + i) * P + j), b = 2 * ((f * P + j) * P + i); recip = Math.max(recip, Math.hypot(S[a] - S[b], S[a + 1] - S[b + 1])); }
    addComp('fdtd', { name, ports: sc.ports.map(p => ({ name: p.name, normal: p.normal === 'y' ? 'y' : 'x', dir: p.dir === '-' ? '-' : '+' })), lam, S: Array.from(S), recip });
    $('pg-ci-l0').value = Math.round(1000 * lam[0]); $('pg-ci-l1').value = Math.round(1000 * lam[nf - 1]); compute();
    $('pg-ci-status').textContent += ' The FDTD device is in (' + P + ' runs); its S-matrix is reciprocal to ' + recip.toFixed(3) + '.';
  } catch (e) { $('pg-ci-status').textContent = 'Measuring the device failed: ' + e.message; }
  busyF = false; $('pg-ci-fdtd').disabled = false;
}

// ---------------------------------------------------------------- live drive, and the eye diagram
let liveQ = false, eye = null, eyeHover = null;
function live() { if (liveQ) return; liveQ = true; requestAnimationFrame(() => { liveQ = false; compute(); }); }
function vpil(D, v) {   // V_πL (V·cm) from the table's slope around v
  const h = 0.25, a = Math.max(D.dmin || 0, v - h), b = Math.min(D.dmax, a + 2 * h), s = (actIndex(D, b, 1)[0] - actIndex(D, a, 1)[0]) / (b - a);
  return s ? (D.lam0 * 1e-4 / (2 * Math.abs(s))).toFixed(2) + ' V·cm' : '–';
}
function fillEye() {
  const mod = $('pg-ey-mod'), pp = $('pg-ey-pp'), to = $('pg-ey-to'), pm = mod.value, pv = pp.value, tv = to.value;
  [mod, pp, to].forEach(s => { s.textContent = ''; });
  const add = (s, v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); };
  const parts = net.comps.filter(c => c.type === 'act');
  if (!parts.length) add(mod, '', '(no active part)');
  parts.forEach(c => add(mod, c.id, c.id + ': ' + c.data.name));
  add(pp, '', 'no');
  parts.forEach(c => { add(pp, 'h:' + c.id, 'with ' + c.id + ', half the swing each'); add(pp, 'f:' + c.id, 'with ' + c.id + ', the full swing each'); });
  const pins = net.comps.filter(c => c.type === 'pin'); pins.forEach(c => add(to, c.name, c.name));
  if ([...mod.options].some(o => o.value === pm)) mod.value = pm;
  if ([...pp.options].some(o => o.value === pv)) pp.value = pv;
  if ([...to.options].some(o => o.value === tv)) to.value = tv; else { const o = pins.find(c => c.name !== $('pg-ci-from').value); if (o) to.value = o.name; }
  $('pg-ey-run').disabled = !parts.length;
}
function eyePreset(e) {
  fillEye(); eye = null; drawEye(); fillEyeTable(); $('pg-ey-status').textContent = '';
  if (!e) return;
  $('pg-ey-mod').value = e.mod; $('pg-ey-pp').value = e.pp ? (e.split ? 'h:' : 'f:') + e.pp : '';
  $('pg-ey-sw').value = e.swing; $('pg-ey-rate').value = e.rate; $('pg-ey-bw').value = e.bw; $('pg-ey-to').value = e.to; $('pg-ey-fmt').value = 'nrz'; $('pg-ey-lam').value = 1550;
  steepest(true);
}
// the laser where the chosen output changes fastest with wavelength (the operating point of a ring), nearest the middle
function steepest(quiet) {
  if (!res) return;
  const k = res.pins.indexOf($('pg-ci-from').value), m = res.pins.indexOf($('pg-ey-to').value); if (k < 0 || m < 0) return;
  const T = f => { const o = 2 * ((f * res.np + m) * res.np + k); return res.S[o] * res.S[o] + res.S[o + 1] * res.S[o + 1]; };
  const sl = []; let mx = 0; for (let f = 1; f + 1 < res.nf; f++) { const v = Math.abs(T(f + 1) - T(f - 1)) / (res.lam[f + 1] - res.lam[f - 1]); sl.push([f, v]); mx = Math.max(mx, v); }
  if (mx < 0.5) { if (!quiet) $('pg-ey-status').textContent = 'The output hardly changes with wavelength here (a balanced interferometer), so the laser wavelength is left as it is.'; return; }
  const mid = (res.lam[0] + res.lam[res.nf - 1]) / 2; let best = null;
  sl.forEach(([f, v]) => { if (v >= 0.9 * mx && (best == null || Math.abs(res.lam[f] - mid) < Math.abs(res.lam[best] - mid))) best = f; });
  // refine on a fine grid around it
  const a = res.lam[Math.max(0, best - 2)], b = res.lam[Math.min(res.nf - 1, best + 2)], r2 = solve(net, a, b, 801);
  const T2 = f => { const o = 2 * ((f * r2.np + m) * r2.np + k); return r2.S[o] * r2.S[o] + r2.S[o + 1] * r2.S[o + 1]; };
  let bf = 1, bv = -1; for (let f = 1; f < 800; f++) { const v = Math.abs(T2(f + 1) - T2(f - 1)); if (v > bv) { bv = v; bf = f; } }
  $('pg-ey-lam').value = (1000 * r2.lam[bf]).toFixed(3);
  if (!quiet) $('pg-ey-status').textContent = 'Laser set to ' + (1000 * r2.lam[bf]).toFixed(3) + ' nm, where ' + $('pg-ey-to').value + ' changes fastest with wavelength.';
}
function runEye() {
  const mod = $('pg-ey-mod').value; if (!mod) return;
  const pp = $('pg-ey-pp').value, mods = [{ id: mod, sign: 1 }];
  if (pp && pp.slice(2) !== mod) mods.push({ id: pp.slice(2), sign: -1 });
  const cfg = { lam: +$('pg-ey-lam').value / 1000, from: $('pg-ci-from').value, to: $('pg-ey-to').value, format: $('pg-ey-fmt').value, rate: +$('pg-ey-rate').value,
    swing: +$('pg-ey-sw').value, bw: +$('pg-ey-bw').value, mods, split: pp.startsWith('h:') };
  if (!(cfg.rate > 0) || !(cfg.lam > 0)) { $('pg-ey-status').textContent = 'Set a bit rate and a laser wavelength.'; return; }
  const t0 = performance.now();
  try { eye = simulate(net, cfg); eye.cfg = cfg; }
  catch (e) { eye = null; $('pg-ey-status').textContent = 'The time-domain run failed: ' + e.message; drawEye(); fillEyeTable(); return; }
  $('pg-ey-status').textContent = 'Ran ' + eye.nsym + ' symbols (PRBS7' + (eye.pam ? ', PAM4' : '') + ') after ' + eye.warm + ' to settle: ' + eye.steps.toLocaleString('en') + ' steps of ' + (1000 * eye.dt).toFixed(1) + ' fs in ' + Math.round(performance.now() - t0) + ' ms.';
  drawEye(); fillEyeTable();
}
function drawEye() {
  const cv = $('pg-ey-cv'); if (!cv || $('pg-p-circ').hidden) return;
  const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
  const ink = 'rgba(220, 232, 248, 0.9)', dim = 'rgba(170, 200, 235, 0.7)';
  g.font = '11px "IBM Plex Mono", monospace';
  if (!eye) { g.fillStyle = dim; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Run the eye to see the output here.', w / 2, h / 2); cv.setAttribute('aria-label', 'Eye diagram: not run yet'); $('pg-ey-tip').hidden = true; return; }
  const S = eye.S, P = eye.P, n = P.length, NC = Math.min(2 * S, 240), NR = 150, pl = 52, pr = 10, pt = 10, pb = 30, bw = w - pl - pr, bh = h - pt - pb;
  let pmax = 0; for (let i = 0; i < n; i++) pmax = Math.max(pmax, P[i]); pmax = Math.max(1e-6, pmax * 1.08);
  const H = new Float32Array(NC * NR); let prev = -1, prevC = -1;
  for (let i = 0; i < n; i++) {
    const ph = ((i - eye.phase + (S >> 1)) % (2 * S) + 2 * S) % (2 * S), c = Math.min(NC - 1, Math.floor(ph / (2 * S) * NC)), r = Math.min(NR - 1, Math.floor(P[i] / pmax * NR));
    if (prevC === c && prev >= 0) { const a = Math.min(prev, r), b = Math.max(prev, r); for (let q = a; q <= b; q++) H[q * NC + c] += 1 / (b - a + 1); }
    else H[r * NC + c] += 1;
    prev = r; prevC = c;
  }
  let hm = 0; for (let k = 0; k < H.length; k++) hm = Math.max(hm, H[k]);
  const img = new ImageData(NC, NR), u32 = new Uint32Array(img.data.buffer), L = Math.log(1 + hm);
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const v = H[r * NC + c]; u32[(NR - 1 - r) * NC + c] = v > 0 ? LUT_MAG[Math.min(255, Math.round(255 * (0.25 + 0.75 * Math.log(1 + v) / L)))] : LUT_MAG[0]; }
  const off = document.createElement('canvas'); off.width = NC; off.height = NR; off.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(off, pl, pt, bw, bh);
  // axes: power as a share of the laser's, time across two symbols
  g.strokeStyle = 'rgba(170, 200, 235, 0.25)'; g.fillStyle = dim; g.textAlign = 'right'; g.textBaseline = 'middle';
  const step = pmax > 0.5 ? 0.2 : pmax > 0.2 ? 0.1 : pmax > 0.1 ? 0.05 : pmax > 0.04 ? 0.02 : 0.01;
  for (let v = 0; v <= pmax + 1e-9; v += step) { const y = pt + bh - v / pmax * bh; g.beginPath(); g.moveTo(pl, y); g.lineTo(pl + bw, y); g.stroke(); g.fillText((100 * v).toFixed(step < 0.02 ? 1 : 0) + ' %', pl - 5, y); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  const T2 = 2 * eye.Tsym; [0, 0.25, 0.5, 0.75, 1].forEach(f => g.fillText((f * T2).toFixed(T2 < 20 ? 1 : 0), pl + f * bw, pt + bh + 5));
  g.fillText('time (ps), two symbols', pl + bw / 2, pt + bh + 17);
  g.setLineDash([4, 4]); g.strokeStyle = 'rgba(240, 184, 74, 0.7)';
  [0.25, 0.75].forEach(f => { g.beginPath(); g.moveTo(pl + f * bw, pt); g.lineTo(pl + f * bw, pt + bh); g.stroke(); });
  g.setLineDash([]);
  eye.levels.forEach(l => { const y = pt + bh - l.mu / pmax * bh; g.strokeStyle = ink; g.beginPath(); g.moveTo(pl + bw * 0.25 - 6, y); g.lineTo(pl + bw * 0.25 + 6, y); g.stroke(); });
  const tip = $('pg-ey-tip');
  if (eyeHover && eyeHover[0] >= pl && eyeHover[0] <= pl + bw && eyeHover[1] >= pt && eyeHover[1] <= pt + bh) {
    const [px, py] = eyeHover; g.strokeStyle = ink; g.beginPath(); g.moveTo(px, pt); g.lineTo(px, pt + bh); g.moveTo(pl, py); g.lineTo(pl + bw, py); g.stroke();
    tip.textContent = ((px - pl) / bw * T2).toFixed(1) + ' ps · ' + (100 * (pt + bh - py) / bh * pmax).toFixed(1) + ' % of the input'; tip.hidden = false; tip.style.left = Math.max(0, Math.min(w - 170, px + 10)) + 'px';
  } else tip.hidden = true;
  cv.setAttribute('aria-label', 'Eye diagram: ' + (eye.pam ? 'PAM4' : 'NRZ') + ', extinction ratio ' + eye.ER.toFixed(1) + ' dB, inner eye ' + (100 * Math.min(...eye.eyes)).toFixed(1) + ' % of the input power. The table beside gives the numbers.');
}
function fillEyeTable() {
  const tb = $('pg-ey-table').tBodies[0]; tb.textContent = '';
  if (!eye) return;
  const row = (a, b) => { const tr = document.createElement('tr'), th = document.createElement('th'), td = document.createElement('td'); th.scope = 'row'; th.textContent = a; td.textContent = b; tr.appendChild(th); tr.appendChild(td); tb.appendChild(tr); };
  const pc = v => (100 * v).toFixed(1).replace('-', '−') + ' %', dB = v => v.toFixed(2).replace('-', '−') + ' dB';
  row(eye.pam ? 'Outer extinction ratio' : 'Extinction ratio', dB(eye.ER));
  row('Modulation amplitude (OMA)', pc(eye.OMA) + ' of the input');
  row('Insertion loss (average)', dB(eye.IL));
  if (eye.pam) { row('Eye openings (low, mid, high)', eye.eyes.map(pc).join(', ')); row('Level mismatch (RLM)', eye.RLM.toFixed(3)); }
  else row('Inner eye opening', pc(eye.eyes[0]) + (eye.eyes[0] > 0 ? ' (' + Math.round(100 * eye.eyes[0] / eye.OMA) + ' % of the OMA)' : ' (closed)'));
  row('Levels', eye.levels.map(l => pc(l.mu)).join(', '));
  row('Sampled at', (eye.phase * eye.dt).toFixed(1) + ' ps into the symbol, ' + eye.delaySym + ' symbol' + (eye.delaySym === 1 ? '' : 's') + ' after the drive');
}

export function addActive(data, L) {
  if (!net) load('ring');
  const c = addComp('act', data);
  if (L > 0) { c.params.L = L; props(); compute(); }
  $('pg-ci-status').textContent = 'Added ' + c.id + ': ' + data.name + '. Join its ports (white dots) into the circuit; choose it to set its length and drive.';
  return c;
}
export function redrawCirc() { if (!net) load('ring'); draw(); drawSpec(); fillTable(); drawEye(); drawLaser(); }
export function circBusy() { return busyF; }
export function initCirc(context) {
  ctx = context;
  const ps = $('pg-ci-preset'); PRESETS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; ps.appendChild(o); });
  ps.value = 'ring'; ps.addEventListener('change', () => load(ps.value));
  initPalette();
  $('pg-ci-fdtd').addEventListener('click', takeFdtd);
  ['pg-ci-l0', 'pg-ci-l1', 'pg-ci-n'].forEach(id => $(id).addEventListener('change', compute));
  $('pg-ci-from').addEventListener('change', () => { drawSpec(); fillTable(); fillEye(); });
  document.querySelectorAll('[data-cdb]').forEach(b => b.addEventListener('click', () => { db = b.dataset.cdb === '1'; document.querySelectorAll('[data-cdb]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); drawSpec(); }));
  $('pg-ci-json').addEventListener('click', () => { const t = JSON.stringify({ comps: net.comps.map(c => Object.assign({}, c)), wires: net.wires.map(w => w.slice(0, 4)) }); ctx.saveFile('circuit.json', t, 'application/json'); });
  const cv = $('pg-ci-cv'); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, pointer)); cv.addEventListener('keydown', key);
  cv.addEventListener('dblclick', ev => { const r = cv.getBoundingClientRect(), c = hitComp(ev.clientX - r.left, ev.clientY - r.top); if (c && c.type !== 'pin') { c.flip = !c.flip; draw(); } });
  $('pg-ey-run').addEventListener('click', runEye);
  $('pg-ey-steep').addEventListener('click', () => steepest(false));
  const ec = $('pg-ey-cv');
  ec.addEventListener('pointermove', ev => { const r = ec.getBoundingClientRect(); eyeHover = [ev.clientX - r.left, ev.clientY - r.top]; drawEye(); });
  ec.addEventListener('pointerleave', () => { eyeHover = null; drawEye(); });
  $('pg-la-pin').addEventListener('change', () => { laserPin = $('pg-la-pin').value; drawLaser(); });
  document.querySelectorAll('[data-lav]').forEach(b => b.addEventListener('click', () => { laView = b.dataset.lav; document.querySelectorAll('[data-lav]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); drawLaser(); }));
  const mc = $('pg-la-modes'); mc.addEventListener('pointermove', ev => { const r = mc.getBoundingClientRect(); laHover = [ev.clientX - r.left, ev.clientY - r.top]; drawModes(); }); mc.addEventListener('pointerleave', () => { laHover = null; drawModes(); });
  new ResizeObserver(() => { if (!$('pg-p-circ').hidden) { draw(); drawSpec(); drawEye(); drawLaser(); } }).observe($('pg-ci-wrap'));
}

// ---------------------------------------------------------------- the parts palette: press to add, or drag onto the schematic
const PALETTE = [['Passive', [['wg', 'waveguide'], ['dc', 'coupler'], ['ybr', 'Y-branch'], ['ps', 'phase shifter'], ['gc', 'grating coupler'], ['dbr', 'Bragg grating'], ['term', 'terminator'], ['pin', 'pin']]],
  ['Active', [['act:heater', 'heater (rib)'], ['act:heaterStrip', 'heater (strip)'], ['act:pn', 'PN, 5e17'], ['act:pnL', 'PN, L-shaped 1e18'], ['act:eo', 'Pockels (LiNbO₃)']]],
  ['Laser', [['gain', 'gain section'], ['mirror', 'mirror'], ['facet', 'facet']]]];
function addPart(key, at) { return key.startsWith('act:') ? addComp('act', DEFAULT_ACT[key.slice(4)], at) : addComp(key, null, at); }
function initPalette() {
  const pal = $('pg-ci-pal');
  PALETTE.forEach(([grp, items]) => {
    const g = document.createElement('span'); g.className = 'pg-pal-g'; g.textContent = grp; pal.appendChild(g);
    items.forEach(([key, text]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pg-chip'; b.textContent = text; b.draggable = true; b.title = 'Drag onto the schematic, or press to add';
      b.addEventListener('click', () => addPart(key));
      b.addEventListener('dragstart', ev => { ev.dataTransfer.setData('text/x-pg-part', key); ev.dataTransfer.setData('text/plain', key); ev.dataTransfer.effectAllowed = 'copy'; });
      pal.appendChild(b);
    });
  });
  const cv = $('pg-ci-cv');
  cv.addEventListener('dragover', ev => { if ([...ev.dataTransfer.types].includes('text/x-pg-part')) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; } });
  cv.addEventListener('drop', ev => { const key = ev.dataTransfer.getData('text/x-pg-part'); if (!key || !VIEW) return; ev.preventDefault(); const r = cv.getBoundingClientRect(); addPart(key, [(ev.clientX - r.left - VIEW.ox) / VIEW.s, (ev.clientY - r.top - VIEW.oy) / VIEW.s]); });
}

// ---------------------------------------------------------------- the laser card
let las = null, laserPin = null, laView = 'th', laHover = null, laTimer = 0, laLast = 0;
function laserSoon() {
  const has = !!(net && net.comps.some(c => c.type === 'gain')); $('pg-la-card').hidden = !has;
  if (!has) { las = null; return; }
  clearTimeout(laTimer);
  laTimer = setTimeout(runLaser, Date.now() - laLast > 400 ? 0 : 160);   // at most a few times a second while a slider moves
}
function runLaser() {
  laLast = Date.now();
  const [a, b] = range();
  try { las = laserAnalysis(net, { lam0: a, lam1: b }); } catch (e) { las = { error: 'The laser analysis failed: ' + e.message }; }
  const s = $('pg-la-pin'), pins = las && las.outs ? las.outs : [];
  s.textContent = ''; pins.forEach(p => { const o = document.createElement('option'); o.value = p; o.textContent = p; s.appendChild(o); });
  if (!pins.includes(laserPin) && pins.length) laserPin = pins.includes('out') ? 'out' : pins[pins.length - 1];
  if (pins.length) s.value = laserPin;
  drawLaser();
}
function drawLaser() {
  if ($('pg-la-card').hidden || $('pg-p-circ').hidden) return;
  const st = $('pg-la-status'), dl = $('pg-la-dl'); dl.textContent = '';
  if (!las) { st.textContent = 'Finding the modes…'; return; }
  if (las.error) { st.textContent = las.error; lineChart($('pg-la-li'), $('pg-la-ltip'), $('pg-la-leg'), null); drawModes(); return; }
  const p = laserPin, mW = v => v * 1e3 >= 0.01 ? (v * 1e3).toFixed(2) + ' mW' : (v * 1e6).toFixed(2) + ' µW', above = las.drive > las.Ith;
  st.textContent = (above ? 'Lasing at ' + (1000 * las.lam).toFixed(3) + ' nm' + (las.multimode ? '; another mode reaches threshold too, so the single-mode figures are optimistic' : '') : 'Below threshold: the mode that will lase, from ' + las.Ith.toFixed(1) + ' mA, is at ' + (1000 * las.lam).toFixed(3) + ' nm') +
    '. ' + las.modes.length + ' cavity modes in the gain window, found from ' + las.nf.toLocaleString('en') + ' wavelengths in ' + las.ms + ' ms.';
  const row = (a, b) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; dl.appendChild(dt); dl.appendChild(dd); };
  row('lasing wavelength', (1000 * las.lam).toFixed(3) + ' nm');
  row('threshold current', las.Ith.toFixed(2) + ' mA');
  row('output at ' + (+las.drive.toFixed(2)) + ' mA, ' + p, mW(las.Pnow[p]));
  las.outs.filter(q => q !== p).forEach(q => row('… at ' + q, mW(las.Pnow[q])));
  row('slope efficiency, ' + p, las.slope[p].toFixed(3) + ' W/A');
  row('side-mode suppression', isFinite(las.smsr[p]) ? las.smsr[p].toFixed(1) + ' dB' + (isFinite(las.rival[p]) ? ' (' + (1000 * las.rival[p]).toFixed(2) + ' nm)' : '') : '–');
  row('threshold modal gain', las.gth.toFixed(2) + ' /cm');
  row('single-pass gain', (10 * Math.log10(las.G)).toFixed(2) + ' dB');
  row('carriers at threshold', las.Nth.toExponential(2).replace('e+', ' × 10^') + ' cm⁻³');
  row('mode spacing here', (1e6 * las.spacing).toFixed(1) + ' pm');
  row('margin to the next mode', las.margin.toFixed(2) + ' /cm');
  const cols = [css('--s1'), css('--s2'), css('--s3'), css('--s4')];
  lineChart($('pg-la-li'), $('pg-la-ltip'), $('pg-la-leg'), { x: las.LI.I, series: las.outs.map((q, k) => ({ name: q, color: cols[k % 4], y: las.LI.P[q] })), xlabel: 'current (mA)', xname: 'I', xunit: 'mA', ymin: 0, ylabel: 'mW', fmt: v => v.toFixed(3) + ' mW' });
  drawModes();
}
// cavity modes: the modal gain each needs (dots) against what the gain gives at the lasing threshold (line), or the
// optical spectrum at the chosen pin (the lasing mode and the side modes the rate equations leave room for)
function drawModes() {
  const cv = $('pg-la-modes'); if (!cv || $('pg-la-card').hidden) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const g = cv.getContext('2d'), w = r.width, h = r.height; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const tip = $('pg-la-mtip'); tip.hidden = true;
  if (!las || las.error) return;
  const muted = css('--muted'), grid = css('--grid'), axis = css('--axis'), text = css('--text'), c1 = css('--s1'), c2 = css('--s2');
  g.font = '11px "IBM Plex Mono", monospace';
  let pts, lines = null, xlo, xhi, ylo, yhi, ylab, fy, note;
  if (laView === 'th') {
    pts = las.modes.map((m, i) => ({ x: 1000 * m.lam, y: m.gth, main: Math.abs(m.lam - las.lam) < 1e-9 }));
    lines = las.modes.map((m, i) => ({ x: 1000 * m.lam, y: las.gainAt[i] })).sort((a, b) => a.x - b.x);
    xlo = Math.min(...pts.map(q => q.x)); xhi = Math.max(...pts.map(q => q.x)); ylo = Math.max(0, las.gth - 8); yhi = las.gth + 25; ylab = 'modal gain (/cm)'; fy = v => v.toFixed(2) + ' /cm';
    if (pts.filter(q => q.y > yhi).length > pts.length / 2) {   // a filtered cavity: most modes are far off, so look around the lasing one
      const c = 1000 * las.lam, half = Math.max(1.5, 8 * 1000 * las.spacing); xlo = c - half; xhi = c + half;
      pts = pts.filter(q => q.x >= xlo && q.x <= xhi); lines = lines.filter(q => q.x >= xlo && q.x <= xhi);
    }
    note = 'Dots: the modal gain each cavity mode needs. Line: what the gain section gives across the band at the lasing mode’s threshold. The gold dot touches it first and lases; dots above the chart need more than ' + yhi.toFixed(0) + ' /cm.';
  } else {
    const dBm = W => W > 0 ? 10 * Math.log10(W * 1e3) : -Infinity, p = laserPin;
    pts = [{ x: 1000 * las.lam, y: dBm(las.Pnow[p]), main: true }].concat(las.side.filter(s => s.P).map(s => ({ x: 1000 * s.lam, y: dBm(s.P[p]) })));
    pts = pts.filter(q => isFinite(q.y));
    xlo = Math.min(...pts.map(q => q.x)) - 1; xhi = Math.max(...pts.map(q => q.x)) + 1; yhi = Math.max(...pts.map(q => q.y)) + 5; ylo = yhi - 75; ylab = 'dBm at ' + p; fy = v => v.toFixed(1) + ' dBm';
    note = 'The lasing mode (gold) and the strongest side modes at ' + (+las.drive.toFixed(2)) + ' mA, from the multimode rate equations: each side mode is fed by spontaneous emission and held below threshold by the clamped gain.';
  }
  if (!(xhi > xlo)) { xlo -= 1; xhi += 1; }
  const pl = 46, pr = 10, pt = 20, pb = 34, cw = w - pl - pr, ch = h - pt - pb;
  const X = v => pl + (v - xlo) / (xhi - xlo) * cw, Y = v => pt + ch - (Math.max(ylo, Math.min(yhi, v)) - ylo) / (yhi - ylo) * ch;
  g.strokeStyle = grid; g.fillStyle = muted; g.textAlign = 'right'; g.textBaseline = 'middle';
  niceTicks(ylo, yhi, 4).forEach(v => { const yy = Math.round(Y(v)) + 0.5; g.beginPath(); g.moveTo(pl, yy); g.lineTo(pl + cw, yy); g.stroke(); g.fillText(String(+v.toPrecision(4)).replace('-', '−'), pl - 5, yy); });
  g.strokeStyle = axis; g.beginPath(); g.moveTo(pl, pt + ch + 0.5); g.lineTo(pl + cw, pt + ch + 0.5); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'top';
  niceTicks(xlo, xhi, Math.max(2, Math.floor(cw / 70))).forEach(v => g.fillText(String(+v.toPrecision(6)), X(v), pt + ch + 5));
  g.fillText('wavelength (nm)', pl + cw / 2, pt + ch + 19);
  g.textAlign = 'left'; g.fillText(ylab, pl - 40, 2);
  if (lines) { g.strokeStyle = c1; g.lineWidth = 2; g.beginPath(); lines.forEach((q, i) => { if (i) g.lineTo(X(q.x), Y(q.y)); else g.moveTo(X(q.x), Y(q.y)); }); g.stroke(); g.lineWidth = 1; }
  pts.forEach(q => {
    if (q.main) return;
    if (laView === 'sp') { g.strokeStyle = muted; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(q.x), Y(ylo)); g.lineTo(X(q.x), Y(q.y)); g.stroke(); g.lineWidth = 1; }
    else { const off = q.y > yhi; g.fillStyle = off ? grid : muted; g.beginPath(); g.arc(X(q.x), off ? pt + 2 : Y(q.y), off ? 1.5 : 2.5, 0, 2 * Math.PI); g.fill(); }
  });
  const m = pts.find(q => q.main);
  if (m) { g.strokeStyle = c2; g.fillStyle = c2; if (laView === 'sp') { g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(m.x), Y(ylo)); g.lineTo(X(m.x), Y(m.y)); g.stroke(); g.lineWidth = 1; } g.beginPath(); g.arc(X(m.x), Y(m.y), 4.5, 0, 2 * Math.PI); g.fill(); g.strokeStyle = css('--panel') || '#fff'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; }
  $('pg-la-mh').textContent = laView === 'th' ? 'Cavity modes: the gain each needs' : 'Spectrum at ' + laserPin;
  $('pg-la-mnote').textContent = note;
  cv.setAttribute('aria-label', note);
  if (laHover) {
    let best = null, bd = 10; pts.forEach(q => { const d = Math.abs(X(q.x) - laHover[0]); if (d < bd) { bd = d; best = q; } });
    if (best) { tip.textContent = ''; const hd = document.createElement('div'); hd.className = 'h'; hd.textContent = 'λ ' + best.x.toFixed(3) + ' nm' + (best.main ? ' (lasing)' : ''); const rr = document.createElement('div'); rr.className = 'r'; const b = document.createElement('b'); b.textContent = fy(best.y); rr.appendChild(b); tip.appendChild(hd); tip.appendChild(rr); tip.hidden = false; tip.style.left = Math.max(0, Math.min(w - 150, X(best.x) + 10)) + 'px'; }
  }
}
