"""Run one benchmark case in Tidy3D through Liu & Poon's pipeline, and save what it returns.

(Kept here as the record of Section 35.7's Tidy3D runs. It runs from a bench/ folder added to a checkout of
https://github.com/JPPhotonics/fdtd-pipeline, commit 622e0a9, whose code it imports; figsrc/ch34_bench_collect.py
--from <checkout> copies its results into figsrc/bench/tidy3d. For the ring, --runx= multiplies their code's run
time of 3.20 ps (default 2, the paper's 6.40 ps) and --wstep= sets the spectrum step in nm (default 0.2); Table
35.3's long runs, kept in figsrc/bench/checks, used --runx=10 --wstep=0.02: 32.0 ps, read every 0.02 nm.)

Their code (helper_functions/tidy3d) builds the simulation as in their latest commit: auto grid with min_steps_per_wvl
= the resolution, absorbing boundaries, contour-path subpixel averaging, a TE0 mode source at o1, mode monitors at the
other ports. It creates a web.Job (an upload to your Tidy3D account) and estimates its cost even when not running.

  .venv-t3d\\Scripts\\python.exe bench\\run_tidy3d.py coupler 6 [span_nm] [--dry]

--dry builds the simulation here and reports its size and time steps without uploading anything. Otherwise it
uploads, runs, downloads the results and writes bench/results/tidy3d/<device>_res<N>_span<S>.json: the task id, the
estimated and billed FlexCredits, the wall time, the grid and steps, and each port's |mode amplitude|² (forward,
modes 0–4) against wavelength.
"""
import json
import os
import sys
import time

import numpy as np

# GDSFactory 7.8 (their pin) predates NumPy 2, which Tidy3D 2.13 needs: restore the aliases it still uses
for _old, _new in (('float_', np.float64), ('complex_', np.complex128), ('asfarray', lambda a, dtype=np.float64: np.asarray(a, dtype=dtype)),
                   ('product', np.prod), ('cumproduct', np.cumprod), ('alltrue', np.all), ('sometrue', np.any), ('round_', np.round),
                   ('Inf', np.inf), ('Infinity', np.inf), ('infty', np.inf), ('NaN', np.nan), ('trapz', getattr(np, 'trapezoid', None))):
    if _new is not None and not hasattr(np, _old):
        setattr(np, _old, _new)

ROOT =os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, ROOT)

GDS = {'coupler': 'coupler.gds', 'mmi2x2': 'mmi2x2_with_sbend.gds', 'mode_converter': 'mode_converter.gds',
       'crossing': 'crossing.gds', 'psr': 'polarization_splitter_rotator.gds', 'ring': 'ring.gds'}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry' in sys.argv
    cap = next((float(a.split('=')[1]) for a in sys.argv if a.startswith('--max-cost=')), 20.0)
    device, res = args[0], int(args[1])
    ring = device == 'ring'
    span = float(args[2]) if len(args) > 2 else 20.0
    tag = f'{device}_res{res}_span{span:g}'
    runx = next((float(a.split('=')[1]) for a in sys.argv if a.startswith('--runx=')), 2.0)   # ring: the paper's 6.4 ps is 2 x their code's run time
    wstep = next((float(a.split('=')[1]) for a in sys.argv if a.startswith('--wstep=')), 0.2)  # ring: spectrum step, nm
    if ring and (runx != 2.0 or wstep != 0.2):
        tag += f'_run{runx:g}x_step{wstep:g}'
    out_dir = os.path.join(ROOT, 'bench', 'results', 'tidy3d')
    work = os.path.join(out_dir, 'work' + ('_dry' if dry else ''), tag)
    if not dry and os.path.exists(work + '_results.hdf5'):
        sys.exit(f'{work}_results.hdf5 exists already: move it away to run this case again')
    os.makedirs(os.path.dirname(work), exist_ok=True)

    import tidy3d as td
    import tidy3d.web as realweb
    from gds_library import pdk_universal  # noqa: F401  (their PDK: layers and the 220 nm stack)
    import helper_functions.tidy3d.initiate_fdtd as ini
    from helper_functions.tidy3d.simulate_device import simulate_predefined_gds

    got = {}

    class Web:   # their code's `web`: record the Job it makes; in a dry run, make no Job at all
        def __getattr__(self, name):
            return getattr(realweb, name)

        def Job(self, **kw):
            if ring:   # the device-plane field at all 101 wavelengths is only for pictures, and ~12 GB at 25 cells/λ
                sim = kw['simulation']
                # and the paper ran the ring for 6.40 ps in both solvers (30 domain transits, as their Lumerical code
                # sets for silicon), not the 15 their Tidy3D code now sets: a resonance rings down slowly
                kw['simulation'] = sim.updated_copy(monitors=[m for m in sim.monitors if m.name != 'z-normal field'], run_time=runx * sim.run_time)
            got['sim'] = kw['simulation']
            if dry:
                return type('DryJob', (), {'task_id': None})()
            got['job'] = realweb.Job(**kw)
            return got['job']

        def estimate_cost(self, task_id):
            if dry:
                return float('nan')
            got['estimate'] = realweb.estimate_cost(task_id)
            if got['estimate'] is not None and got['estimate'] > cap:   # their code runs straight after estimating
                sys.exit(f'{tag}: estimated {got["estimate"]:.2f} FlexCredits, over the cap of {cap:g}; not run (task {task_id} left as a draft)')
            return got['estimate']

    ini.web = Web()

    psr = device == 'psr'   # their PSR script: a Si3N4 top cladding, TM0 in (Tidy3D's mode 1)
    gds = os.path.join(ROOT, 'gds_library', 'cells_from_gds', 'gdsfactory_generic_pdk', GDS[device])
    p = dict(wav_span=span * 1e-3, resolution=res, predefined_gds=gds, file_name=work, task_name=f'bench_{tag}',
             mode_idx=1 if psr else 0, flag_run_simulation=0 if dry else 1, change_cladding=psr)
    if ring:
        p['wav_step'] = wstep * 1e-3   # their ring script: 0.2 nm steps, to resolve the resonance (--wstep= to refine)
    t0 = time.time()
    sim_data = simulate_predefined_gds(parameters=p)
    wall = time.time() - t0

    sim = got['sim']
    g = sim.grid
    size = {'cells': [len(g.boundaries.x) - 1, len(g.boundaries.y) - 1, len(g.boundaries.z) - 1]}
    size['total_cells'] = int(np.prod(size['cells']))
    size['time_steps'] = int(sim.num_time_steps)
    size['min_step_um'] = float(min(np.diff(g.boundaries.x).min(), np.diff(g.boundaries.y).min(), np.diff(g.boundaries.z).min()))
    size['domain_um'] = [float(v) for v in sim.size]
    print(json.dumps({'case': tag, 'tidy3d': td.__version__, **size}))
    if dry:
        return

    job = got['job']
    out = {'device': device, 'resolution': res, 'span_nm': span, 'tidy3d': td.__version__, 'task_id': job.task_id,
           'estimated_flexcredits': got.get('estimate'), 'wall_s': wall, **size, 'ports': {}}
    try:
        out['billed_flexcredits'] = realweb.real_cost(job.task_id)
    except Exception as e:   # billing can lag the run
        out['billed_flexcredits'] = None
        out['billing_note'] = str(e)[:200]
    out.update(read_results(sim_data))
    path = os.path.join(out_dir, tag + '.json')
    json.dump(out, open(path, 'w'), indent=1)
    print('saved', path)


def read_results(sim_data):
    """From a run's data: the solver's summary (its log) and each port's forward mode powers, with each mode's n_eff
    and TE fraction at the centre wavelength (to tell TE1 from TM0 at a wide port)."""
    import re
    import tidy3d as td
    log = sim_data.log or ''
    num = lambda pat: (lambda m: float(m.group(1)) if m else None)(re.search(pat, log))
    steps = re.findall(r'Time step\s+(\d+)\s*/', log)
    out = {'solver_time_s': num(r'Solver time \(s\):\s*([0-9.eE+-]+)'), 'time_stepping_s': num(r'Time-stepping time \(s\):\s*([0-9.eE+-]+)'),
           'speed_cells_per_s': num(r'Time-stepping speed \(cells/s\):\s*([0-9.eE+-]+)'), 'steps_run': int(steps[-1]) if steps else None,
           'shutoff_reached': 'smaller than shutoff' in log, 'ports': {}}
    for name in sim_data.monitor_data:
        if not name.endswith(' mode'):
            continue
        md = sim_data[name]
        amps = md.amps.sel(direction='+')
        f = amps.f.values
        k = int(np.argmin(abs(td.C_0 / f - 1.55)))
        info = {}
        try:
            info['n_eff'] = [float(x) for x in md.n_eff.isel(f=k).values]
            info['te_fraction'] = [float(x) for x in md.pol_fraction.te.isel(f=k).values]
        except Exception as e:
            info['note'] = str(e)[:120]
        out['ports'][name.replace(' mode', '')] = {'lambda_um': (td.C_0 / f).tolist(), 'T_modes': (np.abs(amps.values) ** 2).T.tolist(), 'modes_at_1550': info}
    return out


if __name__ == '__main__':
    main()
