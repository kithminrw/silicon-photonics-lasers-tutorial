"""Chapter 35, Section 35.7: gather the benchmark's numbers from every solver into figsrc/bench/results.json.

    python -I -X utf8 figsrc/ch34_bench_collect.py [--from <path to the fdtd-benchmark checkout>]

With --from, the Tidy3D and playground result files are first copied from that checkout (bench/results/tidy3d and
bench/results/playground) into figsrc/bench/tidy3d and figsrc/bench/playground, where they are kept.

Sources:
- the paper (Liu & Poon, arXiv:2506.16665): Lumerical FDTD 2025 R1 and Tidy3D 2.7.7, read from its figures and
  tables (figsrc/bench/reference.json);
- Tidy3D 2.13.0, run for this section through Liu & Poon's own pipeline (their code at commit 622e0a9, the setting of
  its latest commit: auto grid, absorbing boundaries, contour-path subpixel averaging), figsrc/bench/tidy3d/*.json
  (written by figsrc/bench/run_tidy3d.py, run inside a checkout of their repository);
- the Photonics Playground's 3D FDTD (WebGPU), figsrc/bench/playground/*.json (the harness
  figsrc/bench/playground_harness.js);
- MEEP 1.35.1, figsrc/bench/meep/*.json (figsrc/ch34_bench_meep.py);
- femwell 0.1.12 mode-based models, figsrc/bench/femwell.json (figsrc/ch34_bench_femwell.py).
The key number is the paper's: transmission at 1550 nm into the cross port's TE0 (the crossing's through port, the
PSR's upper port; TE1 for the mode converter), and for the ring the lowest resonance in 1540-1560 nm and its width.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(HERE, 'bench')
REF = json.load(open(os.path.join(HERE, 'bench', 'reference.json'), encoding='utf-8'))['devices']
# the playground's port names from the GDS import (ports sorted west, south, north, east, then by position)
PG_PORT = {'coupler': ('east4', 'te0'), 'mmi2x2': ('east4', 'te0'), 'mode_converter': ('east2', 'te1'), 'ring': ('east2', 'te0'),
           'crossing': ('east4', 'te0'), 'psr': ('east3', 'psr')}


def at1550(lam, T):
    lam, T = np.asarray(lam, float), np.asarray(T, float)
    k = np.argsort(lam)
    return float(np.interp(1.55, lam[k], T[k]))


def resonance(lam_um, T):
    """The paper's method: normalise to the maximum, interpolate on 0.02 nm steps (cubic spline), half level midway
    between 1 and the deepest dip; the lowest resonance is the first dip whose half-level crossings both lie inside."""
    from scipy.interpolate import CubicSpline
    lam, T = np.asarray(lam_um, float) * 1000, np.asarray(T, float)
    k = np.argsort(lam); lam, T = lam[k], T[k] / T.max()
    f = CubicSpline(lam, T)
    x = np.arange(lam[0], lam[-1], 0.02); y = f(x)
    half = 0.5 + 0.5 * y.min()
    down = [i for i in range(1, len(x)) if y[i] < half <= y[i - 1]]
    up = [i for i in range(1, len(x)) if y[i - 1] < half <= y[i]]
    for d in down:
        u = [i for i in up if i > d]
        if u:
            a, b = x[d], x[u[0]]
            return {'lam0': float((a + b) / 2), 'fwhm': float(b - a), 'Q': float((a + b) / 2 / (b - a))}
    return None


def tidy3d():
    out = {}
    for f in glob.glob(os.path.join(B, 'tidy3d', '*_span20.json')):
        r = json.load(open(f, encoding='utf-8'))
        dev, res, R = r['device'], r['resolution'], REF[r['device']]
        p = r['ports'][R['cross_port']]
        e = {'cells': r['total_cells'], 'steps': r.get('steps_run'), 'solver_s': r.get('solver_time_s'), 'speed': r.get('speed_cells_per_s'),
             'flexcredits_estimated': r.get('estimated_flexcredits'), 'flexcredits_billed': r.get('billed_flexcredits')}
        if R.get('kind') == 'ring':
            e.update(resonance(p['lambda_um'], p['T_modes'][0]) or {})
        else:
            e['T'] = at1550(p['lambda_um'], p['T_modes'][R['mode']])
            e['T_te0'] = at1550(p['lambda_um'], p['T_modes'][0])
        out.setdefault(dev, {})[str(res)] = e
    return out


def playground():
    out = {}
    for f in glob.glob(os.path.join(B, 'playground', '*_k*.json')):
        if f.endswith('.error.json'):
            continue
        r = json.load(open(f, encoding='utf-8'))
        dev = r['device']
        if dev == 'tmref':   # the TM source's guided share, used by the splitter-rotator's entries
            continue
        port, kind = PG_PORT[dev]
        p = next(q for q in r['ports'] if q['name'] == port)
        e = {'cells_per_wavelength': r['cells_per_wavelength'], 'd_nm': 1000 * r['d_um'], 'cells': r['cells'], 'steps': r['dev']['n'],
             'gpu_s': r['dev']['gpu_s'] + (r['ref']['gpu_s'] if r.get('ref') else 0), 'wall_s': r['wall_s'], 'speed': r['speed_cells_per_s'], 'stopped': r['dev']['why'],
             'mirror': r.get('mirror', 0)}
        if dev == 'ring':
            e.update(resonance(r['lam_um'], p['Tmode']) or {})
        elif kind == 'psr':   # fed TM0: the upper port's power (nearly all TE0) over the source's guided share (tmref)
            e['T_raw'] = at1550(r['lam_um'], p['T']); e['T_te0_raw'] = at1550(r['lam_um'], p['TmodeP'])
            g = os.path.join(B, 'playground', f"tmref_k{r['k']}.json")
            if os.path.exists(g):
                q = json.load(open(g, encoding='utf-8'))
                e['guided'] = at1550(q['lam_um'], next(x for x in q['ports'] if x['name'] == 'far')['T'])
                e['T'] = e['T_raw'] / e['guided']; e['T_te0'] = e['T_te0_raw'] / e['guided']
            else:
                e['T'] = e['T_raw']
        elif kind == 'te1':   # the wide guide's end: everything but its TE0 is (nearly all) TE1
            e['T_total'] = at1550(r['lam_um'], p['T']); e['T_te0'] = at1550(r['lam_um'], p['Tmode']); e['T'] = e['T_total'] - e['T_te0']
        else:
            e['T'] = at1550(r['lam_um'], p['Tmode']); e['T_total'] = at1550(r['lam_um'], p['T'])
        out.setdefault(dev, {})[f"{r['cells_per_wavelength']:.1f}"] = e
    return out


def meep():
    out = {}
    for f in glob.glob(os.path.join(HERE, 'bench', 'meep', '*.json')):
        r = json.load(open(f, encoding='utf-8'))
        dev, R = r['device'], REF[r['device']]
        p = r['ports'][R['cross_port']]
        e = {'cells': r['cells_full'], 'cells_computed': r['cells_computed'], 'steps': r['time_steps'], 'cpu_s': r['cpu_s'], 'wall_s': r['wall_s']}
        if R.get('kind') == 'ring':
            e.update(resonance(r['lambda_um'], p['T_modes'][0]) or {})
        else:
            e['T'] = at1550(r['lambda_um'], p['T_modes'][R['mode']])
        out.setdefault(dev, {})[f"{r['cells_per_wavelength']:g}"] = e
    return out


if __name__ == '__main__':
    if '--from' in sys.argv:
        src = sys.argv[sys.argv.index('--from') + 1]
        for sub, pat in (('tidy3d', '*_span20.json'), ('playground', '*_k*.json')):
            os.makedirs(os.path.join(B, sub), exist_ok=True)
            for f in glob.glob(os.path.join(src, 'bench', 'results', sub, pat)):
                if not f.endswith('.error.json'):   # the copy leaves out the cloud task's id
                    r = json.load(open(f, encoding='utf-8')); r.pop('task_id', None)
                    json.dump(r, open(os.path.join(B, sub, os.path.basename(f)), 'w', encoding='utf-8'), indent=1)
    fw = json.load(open(os.path.join(HERE, 'bench', 'femwell.json'))) if os.path.exists(os.path.join(HERE, 'bench', 'femwell.json')) else {}
    res = {'reference': REF, 'tidy3d': tidy3d(), 'playground': playground(), 'meep': meep(),
           'femwell': {k: {'T': v['T_cross']} for k, v in fw.items() if isinstance(v, dict) and 'T_cross' in v}}
    json.dump(res, open(os.path.join(HERE, 'bench', 'results.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    for s in ('tidy3d', 'playground', 'meep', 'femwell'):
        print(s, json.dumps({d: ({r: round(v.get('T', v.get('lam0', float('nan'))), 4) for r, v in x.items()} if s != 'femwell' else round(x['T'], 4)) for d, x in res[s].items()}))
