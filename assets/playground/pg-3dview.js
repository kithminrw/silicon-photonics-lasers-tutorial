// Photonics Playground: the 3D view of the 3D tab. three.js, loaded from jsDelivr the first time the view opens, draws
// the layer stack, the core, the source and the ports to scale, and the field either as a glowing volume (H_z at every
// node between the absorbing layers, now or its magnitude at the centre wavelength) or as the slice through the middle
// of the core. Drag to turn it, right-drag or shift-drag to move it, the wheel or a pinch to zoom; the arrow keys turn
// it and + and − zoom when it has the focus.
import { compileShape } from './pg-core.js';
import { LUT_HZ, LUT_MAG } from './pg-chart.js';

const BASE = 'https://cdn.jsdelivr.net/npm/three@0.170.0';
let T = null, Orbit = null, loading = null;
// both modules import "/npm/three@0.170.0/+esm", so they share one copy of three.js
export function loadThree() {
  if (!loading) loading = Promise.all([import(BASE + '/+esm'), import(BASE + '/examples/jsm/controls/OrbitControls.js/+esm')])
    .then(([a, b]) => { T = a; Orbit = b.OrbitControls; T.ColorManagement.enabled = false; })
    .catch(err => { loading = null; throw err; });
  return loading;
}

const COL = { core: 0x8cc4f2, edge: 0xd6e8ff, box: 0x7d93ad, clad: 0x9fb6d0, src: 0xf0b84a, port: 0xffffff, sel: 0xffffff };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------------------------------------------------------- the core's outline
// coverage of the core on a lattice over the region (3 × 3 samples a node, a ring of empty nodes around it so the outline
// closes at the region's edge; the last shape over a point decides, and a hole is cladding), then the 0.5 contour by
// marching squares
function coverage(m) {
  const [Lx, Ly] = m.size, h = Math.max(0.004, Math.max(Lx, Ly) / 480), shapes = m.structures.map(s => compileShape(s));
  const nx = Math.ceil(Lx / h) + 3, ny = Math.ceil(Ly / h) + 3, hx = Lx / (nx - 3), hy = Ly / (ny - 3), c = new Float32Array(nx * ny), o = [-1 / 3, 0, 1 / 3];
  for (let j = 1; j < ny - 1; j++) {
    const y = Math.min(Ly, Math.max(0, (j - 1) * hy));
    for (let i = 1; i < nx - 1; i++) {
      const x = Math.min(Lx, Math.max(0, (i - 1) * hx)); let n = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const xx = x + o[a] * hx, yy = y + o[b] * hy;
        for (let q = shapes.length - 1; q >= 0; q--) { const bb = shapes[q].bb; if (xx >= bb[0] && xx <= bb[2] && yy >= bb[1] && yy <= bb[3] && shapes[q].inside(xx, yy)) { if (!m.structures[q].hole) n++; break; } }
      }
      c[j * nx + i] = n / 9;
    }
  }
  return { nx, ny, hx, hy, c, x0: -hx, y0: -hy };
}
function contour(cv) {
  const { nx, ny, hx, hy, c, x0, y0 } = cv, out = [];
  const pt = (i0, j0, i1, j1) => { const a = c[j0 * nx + i0], b = c[j1 * nx + i1], t = (0.5 - a) / (b - a); return [x0 + (i0 + (i1 - i0) * t) * hx, y0 + (j0 + (j1 - j0) * t) * hy]; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = c[j * nx + i], b = c[j * nx + i + 1], d = c[(j + 1) * nx + i + 1], e = c[(j + 1) * nx + i];
    const code = (a > 0.5 ? 1 : 0) | (b > 0.5 ? 2 : 0) | (d > 0.5 ? 4 : 0) | (e > 0.5 ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const E = k => k === 0 ? pt(i, j, i + 1, j) : k === 1 ? pt(i + 1, j, i + 1, j + 1) : k === 2 ? pt(i, j + 1, i + 1, j + 1) : pt(i, j, i, j + 1);
    const add = (p, q) => { out.push(E(p), E(q)); }, mid = (a + b + d + e) / 4 > 0.5;
    switch (code) {
      case 1: case 14: add(3, 0); break;
      case 2: case 13: add(0, 1); break;
      case 3: case 12: add(3, 1); break;
      case 4: case 11: add(1, 2); break;
      case 6: case 9: add(0, 2); break;
      case 7: case 8: add(3, 2); break;
      case 5: if (mid) { add(0, 1); add(2, 3); } else { add(3, 0); add(1, 2); } break;
      case 10: if (mid) { add(3, 0); add(1, 2); } else { add(0, 1); add(2, 3); } break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- textures and shaders
function lutTex(lut) {
  const tex = new T.DataTexture(new Uint8Array(lut.buffer.slice(0)), lut.length, 1, T.RGBAFormat, T.UnsignedByteType);
  tex.magFilter = tex.minFilter = T.LinearFilter; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.needsUpdate = true; tex.userData.keep = true;
  return tex;
}
// a flat quad through four corners, u from the first to the second, v from the first to the fourth
function quadGeo(c) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([...c[0], ...c[1], ...c[2], ...c[0], ...c[2], ...c[3]]), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
  return g;
}
function rgbaTex(px, w, h) {
  const tex = new T.DataTexture(new Uint8Array(px.buffer), w, h, T.RGBAFormat, T.UnsignedByteType);
  tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true; return tex;
}
// three.js turns these into GLSL ES 3.00 (varying -> in/out, gl_FragColor -> its output)
const VOL_VS = `varying vec3 vPos;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// front-to-back ray marching through the box; the opacity per µm grows as the square of the field
const VOL_FS = `precision highp float; precision highp sampler3D;
uniform sampler3D uVol; uniform sampler2D uLut; uniform vec3 uMin; uniform vec3 uMax;
uniform float uSigned; uniform float uGain; uniform float uStep; uniform int uMaxIt;
varying vec3 vPos;
void main() {
  vec3 ro = cameraPosition, rd = normalize(vPos - cameraPosition), inv = 1.0 / rd;
  vec3 t0 = (uMin - ro) * inv, t1 = (uMax - ro) * inv, tn = min(t0, t1), tf = max(t0, t1);
  float a0 = max(max(max(tn.x, tn.y), tn.z), 0.0), a1 = min(min(tf.x, tf.y), tf.z);
  if (a1 <= a0) discard;
  float t = a0 + uStep * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 span = uMax - uMin; vec4 acc = vec4(0.0);
  for (int i = 0; i < 2048; i++) {
    if (i >= uMaxIt || t > a1 || acc.a > 0.985) break;
    float v = texture(uVol, (ro + rd * t - uMin) / span).r;
    vec3 c = texture(uLut, vec2(v, 0.5)).rgb;
    float s = uSigned > 0.5 ? abs(2.0 * v - 1.0) : v, a = 1.0 - exp(-(uSigned > 0.5 ? s * sqrt(s) : s * s) * uGain * uStep);
    acc.rgb += (1.0 - acc.a) * a * c; acc.a += (1.0 - acc.a) * a;
    t += uStep;
  }
  gl_FragColor = acc;
}`;

// ---------------------------------------------------------------- the view
export class View3D {
  constructor(wrap, onNote) {
    this.wrap = wrap; this.onNote = onNote || (() => {});
    const r = this.r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.outputColorSpace = T.LinearSRGBColorSpace;
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.setClearColor(new T.Color(getComputedStyle(wrap).getPropertyValue('--scope').trim() || '#0a0f1c'));
    const cv = r.domElement; cv.className = 'pg-3d-gl'; cv.tabIndex = 0; cv.setAttribute('role', 'img');
    wrap.appendChild(cv);
    this.lab = document.createElement('div'); this.lab.className = 'pg-3d-labels'; this.lab.setAttribute('aria-hidden', 'true'); wrap.appendChild(this.lab);
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(32, 1, 0.01, 1000); this.cam.up.set(0, 0, 1);
    const c = this.ctl = new Orbit(this.cam, cv);
    c.screenSpacePanning = true; c.zoomToCursor = true; c.rotateSpeed = 0.8;
    c.addEventListener('change', () => this.render());
    this.scene.add(new T.AmbientLight(0xffffff, 0.9));
    const dl = new T.DirectionalLight(0xffffff, 1.1); dl.position.set(-0.35, -0.7, 1); this.scene.add(dl);
    const d2 = new T.DirectionalLight(0xffffff, 0.45); d2.position.set(0.6, 0.5, -0.4); this.scene.add(d2);
    this.geo = new T.Group(); this.fx = new T.Group(); this.scene.add(this.geo, this.fx);
    this.luts = { hz: lutTex(LUT_HZ), mag: lutTex(LUT_MAG) };
    this.gain = 1; this.labels = []; this.modelKey = ''; this.bounds = null; this.sel = '';
    cv.addEventListener('keydown', e => this._key(e));
    this.ro = new ResizeObserver(() => this.render()); this.ro.observe(wrap);
    this.maxTex3D = r.getContext().getParameter(r.getContext().MAX_3D_TEXTURE_SIZE) || 256;
  }

  // ---- the device: the stack, the core, the source and the ports, from the scene (µm; the region is [0, Lx] × [0, Ly],
  // z = 0 the top of the box)
  setModel(m) {
    const key = JSON.stringify(m);
    if (key === this.modelKey) return;
    this.modelKey = key;
    clearGroup(this.geo);
    const [Lx, Ly] = m.size, t = m.t, s = m.slab > 0 ? m.slab : 0, zb = -m.below, za = t + m.above;
    const old = this.bounds; this.bounds = { x0: 0, x1: Lx, y0: 0, y1: Ly, z0: zb, z1: za };
    const G = this.geo;
    const fill = (a, b, col, op, ord) => { const g = new T.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      const me = new T.Mesh(g, new T.MeshLambertMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); me.renderOrder = ord; G.add(me); return g; };
    const edges = (g, col, op) => { const l = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); l.renderOrder = 8; G.add(l); };
    edges(fill([0, 0, zb], [Lx, Ly, 0], COL.box, 0.12, 1), COL.box, 0.5);
    if (s > 0) edges(fill([0, 0, 0], [Lx, Ly, s], COL.core, 0.16, 1), COL.core, 0.45);
    const clad = new T.BoxGeometry(Lx, Ly, za - t); clad.translate(Lx / 2, Ly / 2, (t + za) / 2); edges(clad, COL.clad, 0.22);
    // the core: walls along the outline, top and bottom faces cut out by the coverage, bright outlines
    const cv = coverage(m), seg = contour(cv), z0 = s, z1 = t, nW = seg.length / 2;
    if (nW) {
      const pos = new Float32Array(nW * 18), lin = new Float32Array(nW * 12);
      for (let k = 0; k < nW; k++) {
        const [ax, ay] = seg[2 * k], [bx, by] = seg[2 * k + 1], o = 18 * k;
        pos.set([ax, ay, z0, bx, by, z0, bx, by, z1, ax, ay, z0, bx, by, z1, ax, ay, z1], o);
        lin.set([ax, ay, z0, bx, by, z0, ax, ay, z1, bx, by, z1], 12 * k);
      }
      const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(pos, 3)); wg.computeVertexNormals();
      const wall = new T.Mesh(wg, new T.MeshLambertMaterial({ color: COL.core, transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })); wall.renderOrder = 4; G.add(wall);
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lin, 3));
      const ln = new T.LineSegments(lg, new T.LineBasicMaterial({ color: COL.edge, transparent: true, opacity: 0.8, depthWrite: false })); ln.renderOrder = 9; G.add(ln);
      const am = new Uint8Array(4 * cv.nx * cv.ny);
      for (let q = 0; q < cv.nx * cv.ny; q++) { const v = Math.round(255 * clamp((cv.c[q] - 0.35) / 0.3, 0, 1)); am[4 * q] = am[4 * q + 1] = am[4 * q + 2] = am[4 * q + 3] = v; }
      const at = new T.DataTexture(am, cv.nx, cv.ny, T.RGBAFormat, T.UnsignedByteType); at.magFilter = at.minFilter = T.LinearFilter; at.needsUpdate = true;
      const W = (cv.nx - 1) * cv.hx, H = (cv.ny - 1) * cv.hy;
      [z1, z0].forEach((z, k) => {
        const pg = new T.PlaneGeometry(W, H); pg.translate(cv.x0 + W / 2, cv.y0 + H / 2, z);
        const me = new T.Mesh(pg, new T.MeshLambertMaterial({ color: COL.core, transparent: true, opacity: k ? 0.3 : 0.42, alphaMap: at, depthWrite: false, side: T.DoubleSide })); me.renderOrder = 4; G.add(me);
      });
    }
    // the source (amber, with an arrow along its direction) and the ports
    const rect = p => {
      const c0 = p.center, sp = +p.span || 2, za0 = Math.max(zb, -m.win), za1 = Math.min(za, t + m.win);
      if (p.normal === 'y') { const a = Math.max(0, c0[0] - sp / 2), b = Math.min(Lx, c0[0] + sp / 2); return [[a, c0[1], za0], [b, c0[1], za0], [b, c0[1], za1], [a, c0[1], za1]]; }
      const a = Math.max(0, c0[1] - sp / 2), b = Math.min(Ly, c0[1] + sp / 2); return [[c0[0], a, za0], [c0[0], b, za0], [c0[0], b, za1], [c0[0], a, za1]];
    };
    const loop = (pts, col, op) => { const g = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(...p))); const l = new T.LineLoop(g, new T.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); l.renderOrder = 9; G.add(l); return l; };
    const quad = (pts, col, op) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[3]]), 3));
      const me = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); me.renderOrder = 5; G.add(me); };
    this.labels = []; this.lab.replaceChildren();   // the last device's labels go with it
    if (m.src) {
      const r = rect(m.src); quad(r, COL.src, 0.16); loop(r, COL.src, 0.95);
      const ctr = new T.Vector3((r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2, t / 2), dir = m.src.normal === 'y' ? new T.Vector3(0, m.src.dir === '-' ? -1 : 1, 0) : new T.Vector3(m.src.dir === '-' ? -1 : 1, 0, 0);
      const len = Math.min(0.9, 0.12 * Math.max(Lx, Ly)), ar = new T.ArrowHelper(dir, ctr, len, COL.src, 0.3 * len, 0.18 * len); ar.renderOrder = 9; G.add(ar);
      this.labels.push({ text: 'source', at: [ctr.x, ctr.y, r[2][2]], cls: 'src' });
    }
    this.portLoops = {};
    (m.ports || []).forEach(p => {
      const r = rect(p); this.portLoops[p.name] = loop(r, COL.port, 0.55);
      this.labels.push({ text: p.name, at: [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2, r[2][2]], cls: 'port' });
    });
    // axes from the near corner of the box, 1 µm long
    const ax = new T.Vector3(0, 0, zb), L1 = 1;
    [[1, 0, 0, 0xe07070, 'x'], [0, 1, 0, 0x7ccf86, 'y'], [0, 0, 1, 0x79a8ee, 'z']].forEach(([a, b, c2, col, nm]) => {
      const g = new T.BufferGeometry().setFromPoints([ax, new T.Vector3(a * L1, b * L1, zb + c2 * L1)]);
      const l = new T.Line(g, new T.LineBasicMaterial({ color: col })); l.renderOrder = 9; G.add(l);
      this.labels.push({ text: nm, at: [a * L1 * 1.12, b * L1 * 1.12, zb + c2 * L1 * 1.12], cls: 'axis' });
    });
    this.labels.forEach(L => { const el = document.createElement('span'); el.className = 'pg-3d-lab pg-3d-' + L.cls; el.textContent = L.text; this.lab.appendChild(el); L.el = el; });
    this.select(this.sel);
    if (!old || Math.abs(old.x1 - Lx) > 1e-6 || Math.abs(old.y1 - Ly) > 1e-6 || Math.abs(old.z1 - za) > 1e-6 || Math.abs(old.z0 - zb) > 1e-6) this.preset('iso');
    this.render();
  }

  select(name) {
    this.sel = name || '';
    Object.entries(this.portLoops || {}).forEach(([n, l]) => { l.material.opacity = n === this.sel ? 1 : 0.5; l.material.color.setHex(n === this.sel ? COL.sel : COL.port); });
    this.labels.forEach(L => { if (L.cls === 'port') L.el.classList.toggle('pg-3d-on', L.text === this.sel); });
    this.render();
  }

  // ---- the field. f: { mode: 'hz' | 'dft' | 'eps', show: 'volume' | 'slice', G, top, re, im, amp, vol, volAmp } or null
  setField(f) {
    clearGroup(this.fx); this.volMat = null;
    if (!f || f.mode === 'eps') { this.render(); return; }
    const G = f.G, P = G.P, d = G.d;
    if (f.show === 'slice') {
      const nxi = G.nx - 2 * P, nyi = G.ny - 2 * P, px = new Uint32Array(nxi * nyi), Wx = G.Wx;
      if (f.mode === 'dft') {
        let mx = 0; for (let j = P; j < G.ny - P; j++) for (let i = P; i < G.nx - P; i++) { const p = j * Wx + i, v = f.re[p] * f.re[p] + f.im[p] * f.im[p]; if (v > mx) mx = v; }
        const k = mx > 0 ? 1 / Math.sqrt(mx) : 0;
        for (let j = 0; j < nyi; j++) for (let i = 0; i < nxi; i++) { const p = (j + P) * Wx + i + P, a = clamp(Math.sqrt(f.re[p] * f.re[p] + f.im[p] * f.im[p]) * k, 0, 1); px[j * nxi + i] = (LUT_MAG[Math.round(255 * a)] & 0x00ffffff) | (Math.round(255 * Math.pow(a, 0.6)) << 24) >>> 0; }
      } else {
        const k = f.amp > 0 ? 255 / f.amp : 0;
        for (let j = 0; j < nyi; j++) for (let i = 0; i < nxi; i++) { let a = f.top[(j + P) * Wx + i + P] * k; a = a > 255 ? 255 : a < -255 ? -255 : a; px[j * nxi + i] = LUT_HZ[(a + 255.5) | 0]; }
      }
      // H_z sits half a cell in from its node in x and y; the slice is the plane through the middle of the core
      const W = nxi * d, H = nyi * d, z = Math.floor(G.kt / 2) * d;
      const me = new T.Mesh(quadGeo([[0, 0, z], [W, 0, z], [W, H, z], [0, H, z]]), new T.MeshBasicMaterial({ map: rgbaTex(px, nxi, nyi), transparent: true, depthWrite: false, side: T.DoubleSide }));
      me.renderOrder = 3; this.fx.add(me);
    } else if (f.vol) {
      const V = f.vol, n = V.Nv, u8 = new Uint8Array(n), signed = f.mode === 'hz';
      if (signed) { const k = f.volAmp > 0 ? 127 / f.volAmp : 0; for (let q = 0; q < n; q++) u8[q] = clamp(Math.round(128 + V.now[q] * k), 1, 255); }
      else { let mx = 0; for (let q = 0; q < n; q++) if (V.mag[q] > mx) mx = V.mag[q]; const k = mx > 0 ? 255 / mx : 0; for (let q = 0; q < n; q++) u8[q] = Math.min(255, Math.round(V.mag[q] * k)); }
      // a GPU without big enough 3D textures gets every second voxel
      const st = Math.max(1, Math.ceil(Math.max(V.vx, V.vy, V.vz) / this.maxTex3D));
      let w = V.vx, h = V.vy, dz = V.vz, data = u8;
      if (st > 1) {
        w = Math.ceil(V.vx / st); h = Math.ceil(V.vy / st); dz = Math.ceil(V.vz / st); data = new Uint8Array(w * h * dz);
        for (let c = 0; c < dz; c++) for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) data[(c * h + b) * w + a] = u8[((c * st) * V.vy + b * st) * V.vx + a * st];
      }
      const tex = new T.Data3DTexture(data, w, h, dz); tex.format = T.RedFormat; tex.type = T.UnsignedByteType; tex.minFilter = tex.magFilter = T.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
      const f3 = V.vf * st * d, x0 = 0.5 * d - 0.5 * f3, y0 = x0, z0 = (P - G.k0) * d - 0.5 * f3;
      const mn = new T.Vector3(x0, y0, z0), mxv = new T.Vector3(x0 + w * f3, y0 + h * f3, z0 + dz * f3);
      const g = new T.BoxGeometry(mxv.x - mn.x, mxv.y - mn.y, mxv.z - mn.z); g.translate((mn.x + mxv.x) / 2, (mn.y + mxv.y) / 2, (mn.z + mxv.z) / 2);
      const stp = 0.6 * f3, diag = mn.distanceTo(mxv);
      const mat = new T.ShaderMaterial({ vertexShader: VOL_VS, fragmentShader: VOL_FS, side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true,
        uniforms: { uVol: { value: tex }, uLut: { value: signed ? this.luts.hz : this.luts.mag }, uMin: { value: mn }, uMax: { value: mxv }, uSigned: { value: signed ? 1 : 0 },
          uGain: { value: (signed ? 14 : 6) * this.gain }, uStep: { value: stp }, uMaxIt: { value: Math.min(2048, Math.ceil(diag / stp) + 2) } } });
      const me = new T.Mesh(g, mat); me.renderOrder = 7; this.fx.add(me); this.volMat = mat;
    }
    // the power through each port at the centre wavelength, on its plane
    (f.ports || []).forEach(p => {
      const px = new Uint32Array(p.w * p.h), k = p.max > 0 ? 1 / p.max : 0;
      for (let q = 0; q < p.w * p.h; q++) { const a = clamp(p.S[q] * k, 0, 1); px[q] = (LUT_MAG[Math.round(255 * a)] & 0x00ffffff) | (Math.round(235 * Math.pow(a, 0.55)) << 24) >>> 0; }
      // u across the port (texture columns), v up (texture rows)
      const c = p.normal === 'x' ? [[p.pos, p.a0, p.z0], [p.pos, p.a1, p.z0], [p.pos, p.a1, p.z1], [p.pos, p.a0, p.z1]] : [[p.a0, p.pos, p.z0], [p.a1, p.pos, p.z0], [p.a1, p.pos, p.z1], [p.a0, p.pos, p.z1]];
      const me = new T.Mesh(quadGeo(c), new T.MeshBasicMaterial({ map: rgbaTex(px, p.w, p.h), transparent: true, depthWrite: false, side: T.DoubleSide }));
      me.renderOrder = 6; this.fx.add(me);
    });
    this.render();
  }
  setGain(g) { this.gain = g; if (this.volMat) { const s = this.volMat.uniforms.uSigned.value; this.volMat.uniforms.uGain.value = (s ? 14 : 6) * g; } this.render(); }

  // ---- the camera
  preset(kind) {
    const b = this.bounds; if (!b) return;
    const c = new T.Vector3((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2), r = 0.5 * Math.hypot(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0);
    const dir = kind === 'top' ? new T.Vector3(0, -0.001, 1) : kind === 'side' ? new T.Vector3(0, -1, 0.06) : new T.Vector3(-0.5, -1, 0.72);
    this._size();
    const vf = this.cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * this.cam.aspect), dist = 1.04 * r / Math.sin(Math.min(vf, hf) / 2);
    this.cam.position.copy(c).addScaledVector(dir.normalize(), dist);
    this.cam.near = dist / 200; this.cam.far = dist * 20; this.cam.updateProjectionMatrix();
    this.ctl.target.copy(c); this.ctl.update(); this.render();
  }
  _key(e) {
    const k = e.key; let az = 0, po = 0, z = 1;
    if (k === 'ArrowLeft') az = 0.1; else if (k === 'ArrowRight') az = -0.1; else if (k === 'ArrowUp') po = -0.08; else if (k === 'ArrowDown') po = 0.08;
    else if (k === '+' || k === '=') z = 0.85; else if (k === '-' || k === '_') z = 1 / 0.85; else return;
    e.preventDefault();
    const q = new T.Quaternion().setFromUnitVectors(this.cam.up, new T.Vector3(0, 1, 0)), qi = q.clone().invert();
    const off = this.cam.position.clone().sub(this.ctl.target).applyQuaternion(q), sp = new T.Spherical().setFromVector3(off);
    sp.theta += az; sp.phi = clamp(sp.phi + po, 0.02, Math.PI - 0.02); sp.radius *= z;
    off.setFromSpherical(sp).applyQuaternion(qi); this.cam.position.copy(this.ctl.target).add(off); this.ctl.update();
  }

  // ---- drawing, on demand
  _size() {
    const w = Math.max(1, this.wrap.clientWidth), h = Math.max(1, this.wrap.clientHeight);
    if (w !== this._w || h !== this._h) { this._w = w; this._h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  }
  render() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }
  draw() {
    if (!this.wrap.offsetParent) return;
    this._size(); this.r.render(this.scene, this.cam);
    const v = new T.Vector3(), w = this._w, h = this._h;
    this.labels.forEach(L => {
      v.set(...L.at).project(this.cam);
      const vis = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      L.el.style.display = vis ? '' : 'none';
      if (vis) L.el.style.transform = 'translate(' + Math.round((v.x + 1) / 2 * w) + 'px,' + Math.round((1 - v.y) / 2 * h) + 'px)';
    });
  }
  snapshot() { this.draw(); return this.r.domElement; }
}

function clearGroup(g) {
  while (g.children.length) {
    const o = g.children.pop();
    o.traverse(x => {
      if (x.geometry) x.geometry.dispose();
      const ms = x.material ? (Array.isArray(x.material) ? x.material : [x.material]) : [];
      ms.forEach(mt => { Object.values(mt).forEach(v => { if (v && v.isTexture && !v.userData.keep) v.dispose(); }); if (mt.uniforms) Object.values(mt.uniforms).forEach(u => { if (u.value && u.value.isTexture && !u.value.userData.keep) u.value.dispose(); }); mt.dispose(); });
    });
  }
}
