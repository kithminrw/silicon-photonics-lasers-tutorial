// Photonics Playground: two small chart helpers for the sweep and Python tabs, in the page's chart style: a line chart
// with a crosshair read-out, and a heat map (one hue, light to dark) with a colour bar and a hover read-out.

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const minus = s => String(s).replace(/-/g, '−');

function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w: r.width, h: r.height };
}

export function niceTicks(lo, hi, n) {
  const span = hi - lo || 1, raw = span / Math.max(1, n), mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9 * span; k++) out.push(+(k * step).toPrecision(12));   // k × step, not a running sum: zero stays 0
  return out;
}
const fmtTick = v => minus(Math.abs(v) >= 100 ? String(Math.round(v)) : Math.abs(v) < 0.01 && v !== 0 ? v.toPrecision(2) : String(+v.toPrecision(4)));

// spread labels at least 'gap' apart inside [top, bottom], keeping their order
export function spread(items, top, bottom, gap) {
  items.sort((a, b) => a.y - b.y);
  for (let k = 0; k < items.length; k++) items[k].y = Math.max(items[k].y, top, k ? items[k - 1].y + gap : -Infinity);
  for (let k = items.length - 1; k >= 0; k--) items[k].y = Math.min(items[k].y, bottom - (items.length - 1 - k) * gap, k < items.length - 1 ? items[k + 1].y - gap : Infinity);
  return items;
}

// ---- line chart: cfg { x, series: [{ name, y, color }], xlabel, ylabel, ymin, ymax, fmt, marks: [{ x, color }] (dashed
// verticals, a resonance's centre say) }
export function lineChart(cv, tip, legend, cfg) {
  const st = cv._lc || (cv._lc = { i: -1 });
  st.cfg = cfg;
  if (!st.wired) {
    st.wired = true;
    cv.addEventListener('pointermove', ev => { const c = st.cfg, r = cv.getBoundingClientRect(); if (!c || !st.X) return; const x = ev.clientX - r.left; let b = -1, bd = 1e9; c.x.forEach((v, i) => { const d = Math.abs(st.X(v) - x); if (d < bd) { bd = d; b = i; } }); st.i = bd < 40 ? b : -1; draw(); });
    cv.addEventListener('pointerleave', () => { st.i = -1; draw(); });
    cv.addEventListener('keydown', ev => { const c = st.cfg; if (!c) return; if (ev.key === 'ArrowRight') st.i = Math.min(c.x.length - 1, st.i + 1); else if (ev.key === 'ArrowLeft') st.i = Math.max(0, (st.i < 0 ? c.x.length : st.i) - 1); else return; ev.preventDefault(); draw(); });
    cv.addEventListener('blur', () => { st.i = -1; draw(); });
  }
  function draw() {
    const c = st.cfg, { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
    if (legend) legend.textContent = '';
    if (!c || !c.x || !c.x.length) { tip.hidden = true; return; }
    const ser = c.series.filter(s => s.y && s.y.length);
    let ymin = c.ymin, ymax = c.ymax;
    if (ymin == null || ymax == null) {
      let lo = Infinity, hi = -Infinity; ser.forEach(s => s.y.forEach(v => { if (v != null && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
      if (!isFinite(lo)) { lo = 0; hi = 1; } if (hi - lo < 1e-12) { hi += 0.5; lo -= 0.5; }
      const pad = 0.06 * (hi - lo); if (ymin == null) ymin = lo - pad; if (ymax == null) ymax = hi + pad;
    }
    g.font = '11px "IBM Plex Mono", monospace';
    const yt = niceTicks(ymin, ymax, 4), xmin = Math.min.apply(null, c.x), xmax = Math.max.apply(null, c.x);
    const pl = Math.max(30, 8 + Math.max.apply(null, yt.map(v => g.measureText(fmtTick(v)).width))), lw = ser.length && ser.length <= 4 ? Math.max.apply(null, ser.map(s => g.measureText(s.name).width)) + 10 : 0;
    const pr = lw && w - pl - lw >= 0.6 * w ? lw : 10, pt = 10, pb = c.xlabel ? 34 : 22, cw = w - pl - pr, ch = h - pt - pb;
    const X = v => pl + (xmax > xmin ? (v - xmin) / (xmax - xmin) : 0.5) * cw, Y = v => pt + ch - (v - ymin) / (ymax - ymin) * ch;
    st.X = X;
    const ink = css('--muted'), grid = css('--grid'), axis = css('--axis'), text = css('--text');
    g.strokeStyle = grid; g.fillStyle = ink; g.textAlign = 'right'; g.textBaseline = 'middle';
    yt.forEach(v => { const yy = Math.round(Y(v)) + 0.5; g.beginPath(); g.moveTo(pl, yy); g.lineTo(pl + cw, yy); g.stroke(); g.fillText(fmtTick(v), pl - 5, yy); });
    g.strokeStyle = axis; g.beginPath(); g.moveTo(pl, pt + ch + 0.5); g.lineTo(pl + cw, pt + ch + 0.5); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'top';
    const xt = niceTicks(xmin, xmax, Math.max(2, Math.floor(cw / 60)));
    xt.forEach(v => g.fillText(fmtTick(v), X(v), pt + ch + 5));
    if (c.xlabel) { g.fillText(c.xlabel, pl + cw / 2, pt + ch + 19); }
    if (c.ylabel) { g.save(); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(c.ylabel, pl + 4, pt); g.restore(); }
    const ends = [];
    ser.forEach(s => {
      g.strokeStyle = s.color; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); let on = false;
      s.y.forEach((v, i) => { if (v == null || !isFinite(v)) { on = false; return; } const xx = X(c.x[i]), yy = Y(Math.max(ymin, Math.min(ymax, v))); if (on) g.lineTo(xx, yy); else { g.moveTo(xx, yy); on = true; } });
      g.stroke(); g.lineWidth = 1;
      if (c.x.length <= 41) s.y.forEach((v, i) => { if (v == null || !isFinite(v)) return; g.fillStyle = s.color; g.beginPath(); g.arc(X(c.x[i]), Y(Math.max(ymin, Math.min(ymax, v))), 3, 0, 2 * Math.PI); g.fill(); });
      const lv = s.y[s.y.length - 1]; if (lv != null && isFinite(lv)) ends.push({ y: Y(Math.max(ymin, Math.min(ymax, lv))), s });
    });
    (c.marks || []).forEach(mk => {
      const xx = Math.round(X(mk.x)) + 0.5; if (!(xx >= pl && xx <= pl + cw)) return;
      g.strokeStyle = mk.color; g.globalAlpha = 0.75; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(xx, pt); g.lineTo(xx, pt + ch); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    });
    if (pr > 20) {
      spread(ends, pt + 4, pt + ch, 12);
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = text;
      ends.forEach(e => g.fillText(e.s.name, pl + cw + 6, e.y));
    }
    if (legend) ser.forEach(s => { const li = document.createElement('li'), k = document.createElement('span'); k.className = 'pg-key'; k.style.borderColor = s.color; li.appendChild(k); li.appendChild(document.createTextNode(s.name)); legend.appendChild(li); });
    if (st.i >= 0 && st.i < c.x.length) {
      const xx = Math.round(X(c.x[st.i])) + 0.5;
      g.strokeStyle = axis; g.beginPath(); g.moveTo(xx, pt); g.lineTo(xx, pt + ch); g.stroke();
      tip.textContent = '';
      const hd = document.createElement('div'); hd.className = 'h'; hd.textContent = (c.xname || 'x') + ' ' + fmtTick(c.x[st.i]) + (c.xunit ? ' ' + c.xunit : ''); tip.appendChild(hd);
      ser.forEach(s => {
        const v = s.y[st.i], r = document.createElement('div'), k = document.createElement('span'), b = document.createElement('b'), nm = document.createElement('span');
        r.className = 'r'; k.className = 'pg-key'; k.style.borderColor = s.color; b.textContent = v == null || !isFinite(v) ? '–' : (c.fmt ? c.fmt(v) : fmtTick(v)); nm.textContent = s.name;
        r.appendChild(k); r.appendChild(b); r.appendChild(nm); tip.appendChild(r);
      });
      tip.hidden = false; const tw = tip.offsetWidth; tip.style.left = (xx + 12 + tw > w ? Math.max(0, xx - 12 - tw) : xx + 12) + 'px';
    } else tip.hidden = true;
  }
  st.draw = draw; draw();
  return st;
}

// ---- heat map: cfg { x (columns), y (rows), z (rows x cols, row-major), zmin, zmax, xlabel, ylabel, zfmt }
export function heatMap(cv, tip, cfg) {
  const st = cv._hm || (cv._hm = { hover: null });
  st.cfg = cfg;
  if (!st.wired) {
    st.wired = true;
    cv.addEventListener('pointermove', ev => { if (!st.box) return; const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, b = st.box;
      if (x < b.x0 || x > b.x0 + b.w || y < b.y0 || y > b.y0 + b.h) { st.hover = null; } else st.hover = [Math.min(b.nc - 1, Math.floor((x - b.x0) / b.w * b.nc)), Math.min(b.nr - 1, Math.floor((b.y0 + b.h - y) / b.h * b.nr))]; draw(); });
    cv.addEventListener('pointerleave', () => { st.hover = null; draw(); });
  }
  function ramp(t) {   // one hue: the panel colour to the darkest blue (light theme), or to the lightest (dark theme)
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    const stops = dark ? [[18, 25, 41], [16, 66, 129], [42, 120, 214], [109, 167, 236], [205, 226, 251]] : [[240, 244, 251], [158, 197, 244], [85, 152, 231], [37, 106, 191], [13, 54, 107]];
    const u = Math.max(0, Math.min(1, t)) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(u)), f = u - k;
    return [0, 1, 2].map(m => Math.round(stops[k][m] + (stops[k + 1][m] - stops[k][m]) * f));
  }
  function draw() {
    const c = st.cfg, { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
    if (!c || !c.x || !c.y || !c.y.length) { tip.hidden = true; return; }
    g.font = '11px "IBM Plex Mono", monospace';
    const nc = c.x.length, nr = c.y.length, ylw = Math.max(...c.y.map(v => g.measureText(fmtTick(v)).width)), pl = Math.max(46, Math.ceil(ylw) + (c.ylabel ? 26 : 10)), pr = 54, pt = 8, pb = 34, bw = w - pl - pr, bh = h - pt - pb;
    st.box = { x0: pl, y0: pt, w: bw, h: bh, nc, nr };
    const zmin = c.zmin, zmax = c.zmax, img = g.createImageData(nc, nr);
    for (let r = 0; r < nr; r++) for (let q = 0; q < nc; q++) {
      const v = c.z[r * nc + q], o = 4 * ((nr - 1 - r) * nc + q);
      if (v == null || !isFinite(v)) { img.data[o + 3] = 0; continue; }
      const col = ramp((v - zmin) / (zmax - zmin)); img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    const off = document.createElement('canvas'); off.width = nc; off.height = nr; off.getContext('2d').putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(off, pl, pt, bw, bh); g.imageSmoothingEnabled = true;
    const ink = css('--muted');
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'top';
    const xmin = c.x[0], xmax = c.x[nc - 1];
    niceTicks(xmin, xmax, Math.max(2, Math.floor(bw / 60))).forEach(v => g.fillText(fmtTick(v), pl + (v - xmin) / (xmax - xmin || 1) * bw, pt + bh + 5));
    if (c.xlabel) g.fillText(c.xlabel, pl + bw / 2, pt + bh + 19);
    g.textAlign = 'right'; g.textBaseline = 'middle';
    const ystep = Math.max(1, Math.ceil(nr / Math.max(2, Math.floor(bh / 18))));
    for (let r = 0; r < nr; r += ystep) g.fillText(fmtTick(c.y[r]), pl - 5, pt + bh - (r + 0.5) / nr * bh);
    if (c.ylabel) { g.save(); g.translate(10, pt + bh / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(c.ylabel, 0, 0); g.restore(); }
    // colour bar
    const cx = pl + bw + 10, cwid = 10;
    for (let k = 0; k < bh; k++) { const col = ramp(1 - k / bh); g.fillStyle = 'rgb(' + col.join(',') + ')'; g.fillRect(cx, pt + k, cwid, 1.5); }
    g.fillStyle = ink; g.textAlign = 'left';
    niceTicks(zmin, zmax, 4).forEach(v => g.fillText(c.zfmt ? c.zfmt(v) : fmtTick(v), cx + cwid + 4, pt + bh - (v - zmin) / (zmax - zmin) * bh));
    if (st.hover) {
      const [q, r] = st.hover, v = c.z[r * nc + q];
      g.strokeStyle = css('--ink'); g.lineWidth = 1.5; g.strokeRect(pl + q / nc * bw, pt + bh - (r + 1) / nr * bh, bw / nc, bh / nr); g.lineWidth = 1;
      tip.textContent = '';
      const hd = document.createElement('div'); hd.className = 'h'; hd.textContent = (c.yname || 'y') + ' ' + fmtTick(c.y[r]) + ' · ' + (c.xname || 'x') + ' ' + fmtTick(c.x[q]); tip.appendChild(hd);
      const row = document.createElement('div'), b = document.createElement('b'); row.className = 'r'; b.textContent = v == null || !isFinite(v) ? '–' : (c.zfmt ? c.zfmt(v) : fmtTick(v)); row.appendChild(b);
      if (c.zname) { const nm = document.createElement('span'); nm.textContent = c.zname; row.appendChild(nm); }
      tip.appendChild(row); tip.hidden = false;
      const px = pl + (q + 0.5) / nc * bw, tw = tip.offsetWidth; tip.style.left = (px + 12 + tw > w ? Math.max(0, px - 12 - tw) : px + 12) + 'px';
    } else tip.hidden = true;
  }
  st.draw = draw; draw();
  return st;
}

// ---- colour tables for the field pictures on the dark scope (RGBA packed for a Uint32Array view of ImageData)
export const LUT_HZ = (() => {   // diverging: blue (−) through transparent to red (+), on the dark scope
  const lut = new Uint32Array(511);
  for (let i = 0; i < 511; i++) {
    const v = (i - 255) / 255, a = Math.pow(Math.abs(v), 0.8), c = v >= 0 ? [227, 73, 72] : [57, 135, 229], wt = Math.max(0, a - 0.7) / 0.3 * 0.5;
    const r = Math.round(c[0] + (255 - c[0]) * wt), g = Math.round(c[1] + (255 - c[1]) * wt), b = Math.round(c[2] + (255 - c[2]) * wt), A = Math.round(255 * a);
    lut[i] = ((A << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
  return lut;
})();
export const LUT_MAG = (() => {   // sequential, one hue: the scope's navy up through the blue ramp to near white
  const stops = [[10, 15, 28], [16, 66, 129], [42, 120, 214], [109, 167, 236], [205, 226, 251]], lut = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = Math.pow(i / 255, 0.75) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t)), f = t - k;
    const c = [0, 1, 2].map(m => Math.round(stops[k][m] + (stops[k + 1][m] - stops[k][m]) * f));
    lut[i] = ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  }
  return lut;
})();
