// Photonics Playground: Python in a Web Worker (Pyodide). NumPy, SciPy and Matplotlib load on start; scikit-fem and
// femwell (GPL-3.0, loaded from PyPI at run time) on the first cross-section. femwell's mesher (gmsh) has no WebAssembly
// build and is not needed: the cross-sections here are rectangles, meshed as a graded tensor grid.
// The module `playground` (import playground as pg) lets Python run the page's FDTD (the page runs it, on the GPU) and
// femwell; plt.show() sends PNG images to the page.
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.mjs';
import { PRESETS, DEFAULT_SIM, defaultParams, makeScene } from './pg-presets.js';
import { LIB } from './pg-materials.js';

const INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/';
let py = null, starting = null, femOk = false, nextId = 1;
const waiting = new Map();
const post = (m, transfer) => self.postMessage(m, transfer || []);
const status = t => post({ type: 'status', text: t });

// ask the page for something (an FDTD run, the current scene) and wait for its answer
function ask(kind, payload) { const id = nextId++; post({ type: 'ask', id, kind, payload }); return new Promise((res, rej) => waiting.set(id, { res, rej })); }

const BRIDGE = {
  run: (json, engine) => ask('run', { scene: JSON.parse(json), engine }).then(r => JSON.stringify(r)),
  scene: () => ask('scene', {}).then(r => JSON.stringify(r)),
  preset: (id, pjson, sjson) => {
    const pr = PRESETS.find(p => p.id === id);
    if (!pr) throw new Error('no preset "' + id + '"; choose from ' + PRESETS.map(p => p.id).join(', '));
    const p = JSON.parse(pjson), sim = Object.assign({}, DEFAULT_SIM, pr.sim || {}, JSON.parse(sjson));   // the preset's own run settings, as on the page
    const known = Object.keys(defaultParams(pr)).concat(['core', 'clad']);
    Object.keys(p).forEach(k => { if (!known.includes(k)) throw new Error('preset "' + id + '" has no parameter "' + k + '" (it has ' + known.join(', ') + ')'); });
    const st = { preset: id, p, core: p.core || 2.848, clad: p.clad || 1.444, mat: '2d', sim };
    delete p.core; delete p.clad;
    return JSON.stringify(makeScene(st));
  },
  n: (name, lam) => { if (!LIB[name]) throw new Error('no material "' + name + '"; the library has ' + Object.keys(LIB).join(', ')); return LIB[name].n(lam); },
  image: b64 => post({ type: 'image', b64 }),
  status
};

const BOOT = `
import os, io, json, base64, sys, types
os.environ['MPLBACKEND'] = 'Agg'
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pg_js as _js

def _send(fig):
    buf = io.BytesIO()
    _savefig(fig, buf, format='png', dpi=110, bbox_inches='tight')
    _js.image(base64.b64encode(buf.getvalue()).decode())

def _show(*args, **kw):
    for num in plt.get_fignums():
        fig = plt.figure(num)
        if not getattr(fig, '_pg_sent', False): _send(fig)
    plt.close('all')
plt.show = _show

# a figure saved to a file (as the labs' scripts do) is also drawn on the page, once
from matplotlib.figure import Figure as _Figure
_savefig = _Figure.savefig
def _savefig_and_show(self, fname, *args, **kw):
    r = _savefig(self, fname, *args, **kw)
    if isinstance(fname, (str, os.PathLike)):
        _send(self); self._pg_sent = True
    return r
_Figure.savefig = _savefig_and_show

pg = types.ModuleType('playground')
pg.__doc__ = """The Photonics Playground from Python.

preset(name, **params)  a scene dict for one of the devices (straight, bend, dc, ring, mmi, ybranch, crossing, bragg,
                        taper); params are the device's sliders, plus lmin, lmax, points, N, pml, courant, maxPs
scene()                 the scene that is set up on the page now
await run(scene)        run the FDTD on the page (on your GPU if it has WebGPU); returns lam_nm, T, T_total, R
waveguide(...)          modes of a strip or rib cross-section with femwell (see help(pg.waveguide))
xsec(...)               the same with indices instead of material names
n(material, lam)        a library index (Si, SiO2, SiN, LNe, LNo, air, water) at lam in µm
"""

_SIM_KEYS = ('lmin', 'lmax', 'points', 'N', 'pml', 'courant', 'cw', 'decayDb', 'maxPs')

def preset(name, **params):
    sim = {k: params.pop(k) for k in list(params) if k in _SIM_KEYS}
    return json.loads(_js.preset(name, json.dumps(params), json.dumps(sim)))

async def scene():
    return json.loads(await _js.scene())

async def run(scene, engine='auto'):
    r = json.loads(await _js.run(json.dumps(scene), engine))
    out = {'lam_nm': np.array(r['lam_nm']), 'R': np.array(r['R']), 'R_total': np.array(r['R_total']),
           'T': {k: np.array([np.nan if v is None else v for v in a]) for k, a in r['T'].items()},
           'T_total': {k: np.array(a) for k, a in r['T_total'].items()}, 'stopped': r['stopped'], 'steps': r['steps'], 'engine': r['engine']}
    # lines that only count power (a grating coupler's): E_z and H_x along them, one row per wavelength
    out['fields'] = {k: {'x': np.array(v['x']), 'Ez': np.array(v['Er']) + 1j * np.array(v['Ei']), 'Hx': np.array(v['Hr']) + 1j * np.array(v['Hi'])}
                     for k, v in (r.get('fields') or {}).items()}
    if r.get('gc'): out['gc'] = {k: (np.array(v) if isinstance(v, list) else v) for k, v in r['gc'].items()}
    if r.get('map'):   # scene['run']['fieldMap'] = True: the field at the centre wavelength and the index, rows from the bottom
        m = r['map']; shape = (m['ny'], m['nx'])
        out['map'] = {'field': (np.array(m['re']) + 1j * np.array(m['im'])).reshape(shape), 'n': np.array(m['n']).reshape(shape), 'dx': m['dx']}
    return out

def n(material, lam):
    """Refractive index of a library material (Si, SiO2, SiN, LNe, LNo, air, water) at lam (µm), from Appendix B."""
    return float(_js.n(material, float(lam)))

pg.preset, pg.scene, pg.run, pg.n = preset, scene, run, n
sys.modules['playground'] = pg
`;

const FEM = `
import numpy as np
from skfem import MeshTri, Basis, ElementTriP0
from femwell.maxwell.waveguide import compute_modes

def _axis(lo, hi, edges, fine, coarse):
    """Points from lo to hi: every edge included, about 'fine' apart near the edges, growing to 'coarse' far away."""
    pts = {lo, hi, *[e for e in edges if lo < e < hi]}
    x = lo
    while x < hi:
        d = min(abs(x - e) for e in edges) if edges else hi - lo
        x += min(coarse, max(fine, 0.35 * d))
        if x < hi: pts.add(x)
    xs = np.array(sorted(pts))
    keep = [xs[0]]
    for v in xs[1:]:
        if v - keep[-1] > 0.25 * fine or v in edges or v == hi: keep.append(v)
    return np.array(keep)

def xsec(width=0.5, t=0.22, slab=0.0, lam=1.55, n_core=3.4764, n_box=1.444, n_clad=1.444, modes=2, fine=0.02, order=2, ng=True, raster=(160, 100)):
    """Modes of a strip (slab = 0) or rib waveguide: core of width x t on a box, a slab of the core material beside a rib,
    cladding above. Indices may be numbers or (n at lam - 10 nm, n at lam, n at lam + 10 nm) for the group index."""
    nc, nb, nl = [np.atleast_1d(v).astype(float) for v in (n_core, n_box, n_clad)]
    W = max(2.0, width + 2.4); top = max(1.2, t + 1.0); bot = -1.4
    xs = _axis(-W / 2, W / 2, [-width / 2, width / 2], fine, 0.2)
    ys = _axis(bot, top, [0.0, t] + ([slab] if slab > 0 else []), fine, 0.2)
    mesh = MeshTri.init_tensor(xs, ys)
    basis0 = Basis(mesh, ElementTriP0())
    cx, cy = mesh.p[:, mesh.t].mean(axis=1)
    def eps(k):
        pick = lambda a: a[min(k, len(a) - 1)]
        e = np.where(cy < 0, pick(nb) ** 2, pick(nl) ** 2)
        core = (np.abs(cx) < width / 2) & (cy > 0) & (cy < t)
        if slab > 0: core |= (cy > 0) & (cy < slab)
        return np.where(core, pick(nc) ** 2, e)
    k0 = 1 if max(len(nc), len(nb), len(nl)) == 3 else 0
    ms = compute_modes(basis0, eps(k0), wavelength=lam, num_modes=modes, order=order)
    n_lo = max(nb[min(k0, len(nb) - 1)], nl[min(k0, len(nl) - 1)])
    out = {'neff': [], 'te': [], 'ng': [], 'fields': [], 'extent': [float(xs[0]), float(xs[-1]), float(ys[0]), float(ys[-1])], 'elements': int(mesh.t.shape[1])}
    gx = np.linspace(xs[0], xs[-1], raster[0]); gy = np.linspace(ys[0], ys[-1], raster[1])
    X, Y = np.meshgrid(gx, gy)
    pts = np.vstack([X.ravel(), Y.ravel()])
    for m in ms:
        n = float(np.real(m.n_eff))
        if n <= n_lo + 1e-4: continue
        out['neff'].append(n); out['te'].append(float(m.te_fraction))
        b2, I = m.calculate_intensity()
        vals = np.empty(pts.shape[1])
        for s in range(0, pts.shape[1], 4000):   # in chunks: the element finder needs memory per point and candidate
            vals[s:s + 4000] = b2.probes(pts[:, s:s + 4000]) @ I
        out['fields'].append(vals.tolist())
    out['raster'] = list(raster)
    if ng and k0 == 1 and out['neff']:
        d = 0.01
        for side, k in ((-1, 0), (1, 2)):
            mm = compute_modes(basis0, eps(k), wavelength=lam + side * d, num_modes=modes, order=order)
            out['n' + ('lo' if side < 0 else 'hi')] = [float(np.real(x.n_eff)) for x in mm]
        for i, n in enumerate(out['neff']):
            lo = min(out['nlo'], key=lambda v: abs(v - n)); hi = min(out['nhi'], key=lambda v: abs(v - n))
            out['ng'].append(n - lam * (hi - lo) / (2 * d))
    return out

def waveguide(width=0.5, t=0.22, slab=0.0, lam=1.55, core='Si', box='SiO2', clad='SiO2', modes=2, **kw):
    """Modes of a strip or rib waveguide made of library materials (names) or given indices; returns what xsec returns:
    neff, te (TE share), ng (group index), fields (power flow on a raster), raster, extent."""
    tri = lambda m: [pg.n(m, lam + d) for d in (-0.01, 0.0, 0.01)] if isinstance(m, str) else m
    return xsec(width, t, slab, lam, tri(core), tri(box), tri(clad), modes, **kw)

pg.xsec, pg.waveguide = xsec, waveguide
`;

async function start() {
  if (py) return py;
  if (starting) return starting;
  starting = (async () => {
    status('Downloading Python (Pyodide)…');
    const p = await loadPyodide({ indexURL: INDEX, stdout: t => post({ type: 'out', text: t }), stderr: t => post({ type: 'err', text: t }) });
    status('Loading NumPy, SciPy and Matplotlib…');
    await p.loadPackage(['numpy', 'scipy', 'matplotlib', 'micropip']);
    p.registerJsModule('pg_js', BRIDGE);
    await p.runPythonAsync(BOOT);
    py = p;
    status('Python is ready.');
    return p;
  })();
  try { return await starting; } catch (e) { starting = null; throw e; }
}

async function femwell() {
  const p = await start();
  if (femOk) return p;
  status('Installing scikit-fem and femwell from PyPI…');
  await p.runPythonAsync("import micropip\nawait micropip.install('scikit-fem')\nawait micropip.install('femwell', deps=False)");
  await p.runPythonAsync(FEM);
  femOk = true;
  status('femwell is ready.');
  return p;
}

// a lab's script runs as if from its own folder (/home/pyodide/labs): its data files in data/ and the scripts it imports
// beside it (fetched from the site), the working folder there for the files it saves, __file__ and sys.argv set, and its
// own namespace, so that `if __name__ == "__main__"` runs it as `python labNN_x.py` would. The files it writes (a GDS,
// its figure) go back to the page, which offers them for saving.
const LABDIR = '/home/pyodide/labs';
const fetched = new Set();
async function labRun(p, m) {
  const fs = p.FS, mk = d => { try { fs.mkdir(d); } catch (e) { /* there already */ } };
  mk(LABDIR); mk(LABDIR + '/data');
  for (const name of m.lab.data || []) {
    if (fetched.has(name)) continue;
    status('Fetching data/' + name + '…');
    const r = await fetch(m.lab.base + 'data/' + name); if (!r.ok) throw new Error('could not fetch data/' + name + ' (' + r.status + ')');
    fs.writeFile(LABDIR + '/data/' + name, new Uint8Array(await r.arrayBuffer())); fetched.add(name);
  }
  const sources = [m.code];
  for (const name of m.lab.files || []) {               // scripts it imports: fetched afresh, they are small
    const r = await fetch(m.lab.base + name); if (!r.ok) throw new Error('could not fetch ' + name + ' (' + r.status + ')');
    const text = await r.text(); sources.push(text);
    fs.writeFile(LABDIR + '/' + name, text);
  }
  for (const src of sources) await p.loadPackagesFromImports(src, { messageCallback: () => {} });   // Pyodide's own packages they import (shapely, ...)
  const path = LABDIR + '/' + m.lab.file;
  fs.writeFile(path, m.code);
  const keep = new Set([m.lab.file, ...(m.lab.files || []), 'data', '__pycache__']);
  const stamp = () => new Map(fs.readdir(LABDIR).filter(n => n !== '.' && n !== '..' && !keep.has(n)).map(n => { const st = fs.stat(LABDIR + '/' + n); return [n, +new Date(st.mtime) + ':' + st.size]; }));
  const before = stamp();
  const g = p.globals.get('dict')();
  g.set('__name__', '__main__'); g.set('__file__', path);
  p.globals.set('__labpath', path);
  await p.runPythonAsync("import os, sys\nos.chdir(os.path.dirname(__labpath))\nsys.argv = [__labpath]");
  status('Running ' + m.lab.file + '…');
  try { await p.runPythonAsync(m.code, { globals: g, filename: path }); } finally {
    g.destroy();
    for (const [n, s] of stamp()) {                     // what it wrote or changed, back to the page
      if (before.get(n) === s || fs.isDir(fs.stat(LABDIR + '/' + n).mode)) continue;
      const data = fs.readFile(LABDIR + '/' + n); post({ type: 'file', name: n, data }, [data.buffer]);
    }
  }
}

self.onmessage = async ev => {
  const m = ev.data;
  if (m.type === 'reply') { const w = waiting.get(m.id); if (w) { waiting.delete(m.id); if (m.error) w.rej(new Error(m.error)); else w.res(m.result); } return; }
  try {
    if (m.type === 'exec') {
      const p = (m.lab ? m.lab.fem : /\bxsec\b|\bwaveguide\b|femwell|skfem/.test(m.code)) ? await femwell() : await start();
      if (m.lab) await labRun(p, m); else await p.runPythonAsync(m.code);
      await p.runPythonAsync('_show()');
      post({ type: 'done', id: m.id });
    } else if (m.type === 'xsec') {
      const p = await femwell();
      status('Solving with femwell…');
      const t0 = performance.now();
      p.globals.set('__args', p.toPy(m.args));
      const r = await p.runPythonAsync('_r = pg.xsec(**__args); _r');
      const o = r.toJs({ dict_converter: Object.fromEntries }); r.destroy();
      o.fields = o.fields.map(f => Float32Array.from(f));
      post({ type: 'xsec', id: m.id, result: o, ms: performance.now() - t0 });
    } else if (m.type === 'warm') { await start(); post({ type: 'done', id: m.id }); }
  } catch (e) {
    post({ type: m.type === 'xsec' ? 'xsecerr' : 'error', id: m.id, text: String(e && e.message || e) });
  }
};
