// Photonics Playground: the Circuits tab. A schematic editor for circuits of compact models (pg-circuit.js): drag the
// parts, join ports by dragging from one to another, set each part's numbers, and read the spectra between the pins.
// The FDTD tab's device can join in as a part: it is run once from each of its ports to measure its S-matrix.
import { TYPES, PRESETS, presetById, portsOf, sizeOf, paramsOf, solve } from './pg-circuit.js';
import { runHeadless } from './pg-headless.js';
import { lineChart } from './pg-chart.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ctx = null, net = null, sel = null, drag = null, wire = null, VIEW = null, res = null, db = true, about = '', busyF = false, nextId = 1;
// sel: { comp: id } or { wire: index }

// ---------------------------------------------------------------- the netlist
function load(id) {
  const p = presetById(id); net = p.build(); about = p.about; sel = null; res = null;
  nextId = net.comps.length + 1; $('pg-ci-about').textContent = about; fillPins(); props(); compute();
}
function newId(type) { let k = nextId++; while (net.comps.some(c => c.id === type + k)) k = nextId++; return type + k; }
function addComp(type, data) {
  const b = bounds(), c = { id: newId(type), type, x: Math.round(b[2] + 30), y: Math.round((b[1] + b[3]) / 2 - 20), params: {} };
  if (type === 'pin') { let k = 1; while (net.comps.some(x => x.name === 'pin' + k)) k++; c.name = 'pin' + k; }
  if (data) { c.data = data; c.name = data.name; }
  net.comps.push(c); sel = { comp: c.id }; fillPins(); props(); compute();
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
  draw(); drawSpec(); fillTable();
}
function fillPins() {
  const s = $('pg-ci-from'), prev = s.value; s.textContent = '';
  net.comps.filter(c => c.type === 'pin').forEach(c => { const o = document.createElement('option'); o.value = c.name; o.textContent = c.name; s.appendChild(o); });
  if ([...s.options].some(o => o.value === prev)) s.value = prev;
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
  g.font = '11px "IBM Plex Mono", monospace'; g.textBaseline = 'middle';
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
    else if (c.type === 'wg' || c.type === 'ps' || c.type === 'gc') { g.moveTo(x, cy); g.lineTo(x + W * V.s, cy); }
    g.stroke(); g.lineWidth = 1;
    if (c.type === 'ps') { g.fillStyle = 'rgba(240, 184, 74, 0.85)'; g.fillRect(cx - 14 * V.s, cy - 8 * V.s, 28 * V.s, 4 * V.s); }
    g.fillStyle = ink; g.textAlign = 'center'; g.fillText(label(c), cx, c.type === 'dc' || c.type === 'ybr' || c.type === 'fdtd' ? y - 8 : cy - 11 * V.s);
    P.forEach(p => {
      const px = X(c.x + p.x), py = Y(c.y + p.y); g.beginPath(); g.arc(px, py, 3.5, 0, 2 * Math.PI); g.fillStyle = '#dce6f5'; g.fill();
      if (c.type === 'fdtd' || c.type === 'dc') { g.fillStyle = dim; g.textAlign = p.x <= 0 ? 'right' : 'left'; g.fillText(p.name, px + (p.x <= 0 ? -5 : 5), py + (c.type === 'dc' ? (p.y < 20 ? -7 : 7) : 0)); }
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
  opt('', '(choose a part)'); net.comps.forEach(c => opt(c.id, (c.type === 'pin' ? 'pin ' + c.name : TYPES[c.type].name + ' ' + c.id)));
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
    const l = document.createElement('label'); l.className = 'pg-ed-f'; l.appendChild(document.createTextNode(lab + ' '));
    const inp = document.createElement('input'); inp.type = 'number'; inp.step = 'any'; inp.value = c.params[k] != null ? c.params[k] : def;
    inp.addEventListener('change', () => { const v = +inp.value; if (isFinite(v)) { c.params[k] = v; compute(); } });
    l.appendChild(inp); box.appendChild(l);
  });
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

export function redrawCirc() { if (!net) load('ring'); draw(); drawSpec(); fillTable(); }
export function circBusy() { return busyF; }
export function initCirc(context) {
  ctx = context;
  const ps = $('pg-ci-preset'); PRESETS.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; ps.appendChild(o); });
  ps.value = 'ring'; ps.addEventListener('change', () => load(ps.value));
  const add = $('pg-ci-type'); Object.entries(TYPES).forEach(([k, T]) => { if (k === 'fdtd') return; const o = document.createElement('option'); o.value = k; o.textContent = T.name; add.appendChild(o); });
  $('pg-ci-add').addEventListener('click', () => addComp(add.value));
  $('pg-ci-fdtd').addEventListener('click', takeFdtd);
  ['pg-ci-l0', 'pg-ci-l1', 'pg-ci-n'].forEach(id => $(id).addEventListener('change', compute));
  $('pg-ci-from').addEventListener('change', () => { drawSpec(); fillTable(); });
  document.querySelectorAll('[data-cdb]').forEach(b => b.addEventListener('click', () => { db = b.dataset.cdb === '1'; document.querySelectorAll('[data-cdb]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); drawSpec(); }));
  $('pg-ci-json').addEventListener('click', () => { const t = JSON.stringify({ comps: net.comps.map(c => Object.assign({}, c)), wires: net.wires.map(w => w.slice(0, 4)) }); ctx.saveFile('circuit.json', t, 'application/json'); });
  const cv = $('pg-ci-cv'); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, pointer)); cv.addEventListener('keydown', key);
  cv.addEventListener('dblclick', ev => { const r = cv.getBoundingClientRect(), c = hitComp(ev.clientX - r.left, ev.clientY - r.top); if (c && c.type !== 'pin') { c.flip = !c.flip; draw(); } });
  new ResizeObserver(() => { if (!$('pg-p-circ').hidden) { draw(); drawSpec(); } }).observe($('pg-ci-wrap'));
}
