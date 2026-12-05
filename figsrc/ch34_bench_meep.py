"""Chapter 34, Section 34.7 benchmark: Liu & Poon's GDSFactory devices in 3D MEEP.

The layouts are GDSFactory's generic-PDK cells with 10 um extensions at every port, as Liu & Poon's pipeline writes
them (figsrc/bench/gds/*_extended.gds); the region reaches 1 um past the device's ports in x and y, as theirs does,
with 1 um of PML outside it. 220 nm silicon (n 3.4729, the paper's value at 1550 nm) in oxide (1.4425), constant
indices over the 20 nm band; 1 um of oxide above and below the core, a mirror plane at its mid-height (TE-like,
which halves the work and changes nothing for these z-symmetric devices). An eigenmode source launches TE0 at port
o1; mode monitors at every port, and one 0.5 um after the source for the injected power, give the transmission into
each port's modes (TE0, TE1) at 5 wavelengths in 1540-1560 nm. The run stops when the monitors' spectra have settled
to 1e-5 (stop_when_dft_decayed). Resolution is given in cells per wavelength in silicon, as in the paper:
pixels/um = cells * 3.4729 / 1.55.

    MSYS_NO_PATHCONV=1 docker exec -w /repo photonics-labs /opt/conda/envs/meepmpi/bin/mpirun -np 6 \
        /opt/conda/envs/meepmpi/bin/python figsrc/ch34_bench_meep.py coupler 6

writes figsrc/bench/meep/<device>_cpl<cells>.json. MEEP 1.35.1 (conda-forge, MPI build: pymeep=1.35.1=mpi_mpich, in
its own environment meepmpi) in the photonics-labs Docker container, six processes.
"""
import json
import os
import resource
import sys
import time

import gdstk
import meep as mp
import numpy as np

N_SI, N_OX, T = 3.4729, 1.4425, 0.22
HERE = os.path.dirname(os.path.abspath(__file__))
# the device's own ports (before the 10 um extensions): x, y, width, orientation; o1 is the input
DEV = {
    'coupler': dict(ports={'o1': (-10, -1.63, 0.5, 180), 'o2': (-10, 2.37, 0.5, 180), 'o3': (30, 2.37, 0.5, 0), 'o4': (30, -1.63, 0.5, 0)}, bands=[1, 2]),
    'mmi2x2': dict(ports={'o1': (-12, -2.25, 0.5, 180), 'o2': (-12, 2.25, 0.5, 180), 'o3': (20, 2.25, 0.5, 0), 'o4': (20, -2.25, 0.5, 0)}, bands=[1, 2]),
    'mode_converter': dict(ports={'o1': (-14.14, 6.76, 0.5, 180), 'o2': (-25, 0, 1.2, 180), 'o3': (45, 0, 1.2, 0), 'o4': (34.14, 6.76, 0.5, 0)}, bands=[1, 2]),
    'ring': dict(ports={'o1': (-17, 0, 0.5, 180), 'o2': (13, 0, 0.5, 0)}, bands=[1], step_nm=0.2),
}


def main():
    device, cpl = sys.argv[1], float(sys.argv[2])
    D = DEV[device]
    res = cpl * N_SI / 1.55
    lib = gdstk.read_gds(os.path.join(HERE, 'bench', 'gds', device + '_extended.gds'))
    cell = lib.top_level()[0]
    polys = [p.points for p in cell.get_polygons(layer=1, datatype=0)]
    P = D['ports']
    # the region: 1 um past the ports in x; in y, the ports (with their widths) and the device, plus 1 um
    xs = [p[0] for p in P.values()]
    x0, x1 = min(xs) - 1, max(xs) + 1
    inside = [q for p in polys for q in p if x0 <= q[0] <= x1]
    y0 = min(min(p[1] - p[2] for p in P.values()), min(q[1] for q in inside)) - 1
    y1 = max(max(p[1] + p[2] for p in P.values()), max(q[1] for q in inside)) + 1
    dpml, clad = 1.0, 1.0
    sx, sy, sz = x1 - x0 + 2 * dpml, y1 - y0 + 2 * dpml, T + 2 * clad + 2 * dpml
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    si, ox = mp.Medium(index=N_SI), mp.Medium(index=N_OX)
    geometry = [mp.Prism([mp.Vector3(x - cx, y - cy, -T / 2) for x, y in p], height=T, material=si) for p in polys]

    lam0, span = 1.55, 0.02
    fcen, df = 1 / lam0, 1 / (lam0 - span / 2) - 1 / (lam0 + span / 2)
    step = D.get('step_nm', 5) / 1000
    freqs = list(1 / np.linspace(lam0 - span / 2, lam0 + span / 2, int(round(span / step)) + 1))
    V = lambda x, y: mp.Vector3(x - cx, y - cy, 0)
    o1 = P['o1']
    src = [mp.EigenModeSource(mp.GaussianSource(fcen, fwidth=df), center=V(o1[0], o1[1]), size=mp.Vector3(0, o1[2] + 4, 2),
                              eig_band=1, eig_parity=mp.EVEN_Z, eig_kpoint=mp.Vector3(1, 0, 0), eig_match_freq=True)]
    sim = mp.Simulation(cell_size=mp.Vector3(sx, sy, sz), resolution=res, geometry=geometry, sources=src, default_material=ox,
                        boundary_layers=[mp.PML(dpml)], symmetries=[mp.Mirror(mp.Z)], eps_averaging=True)
    mons = {'in': sim.add_mode_monitor(freqs, mp.ModeRegion(center=V(o1[0] + 0.5, o1[1]), size=mp.Vector3(0, o1[2] + 4, 2)))}
    for name, (x, y, w, a) in P.items():
        if name != 'o1':
            mons[name] = sim.add_mode_monitor(freqs, mp.ModeRegion(center=V(x, y), size=mp.Vector3(0, w + 4, 2)))
    t0, c0 = time.time(), time.process_time()
    sim.init_sim()
    cells = int(round(sx * res)) * int(round(sy * res)) * int(round(sz * res))
    if mp.am_master():
        print(f'{device} at {cpl:g} cells/lambda: resolution {res:.2f}/um, {sx:.2f} x {sy:.2f} x {sz:.2f} um, {cells / 1e6:.1f} M cells ({cells / 2e6:.1f} M computed) on {mp.count_processors()} process(es)', flush=True)
    sim.run(until_after_sources=mp.stop_when_dft_decayed(tol=1e-5, minimum_run_time=50, maximum_run_time=4000))
    wall, cpu = time.time() - t0, time.process_time() - c0
    a_in = sim.get_eigenmode_coefficients(mons['in'], [1], eig_parity=mp.EVEN_Z).alpha[0, :, 0]
    out = {'device': device, 'cells_per_wavelength': cpl, 'resolution': res, 'size_um': [sx, sy, sz], 'cells_full': cells,
           'cells_computed': cells // 2, 'time_steps': int(round(sim.meep_time() / sim.fields.dt)), 'meep_time': sim.meep_time(),
           'wall_s': wall, 'cpu_s': cpu, 'processes': mp.count_processors(), 'peak_rss_mb_per_process': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024,
           'meep': mp.__version__, 'lambda_um': [1 / f for f in freqs], 'ports': {}}
    for name, m in mons.items():
        if name == 'in':
            continue
        al = sim.get_eigenmode_coefficients(m, D['bands'], eig_parity=mp.EVEN_Z).alpha   # [band, freq, fwd/bwd]
        fwd = 0 if P[name][3] == 0 else 1   # a port facing +x takes the light going +x
        out['ports'][name] = {'T_modes': [list(np.abs(al[b, :, fwd]) ** 2 / np.abs(a_in) ** 2) for b in range(len(D['bands']))]}
    if not mp.am_master():
        return
    os.makedirs(os.path.join(HERE, 'bench', 'meep'), exist_ok=True)
    path = os.path.join(HERE, 'bench', 'meep', f'{device}_cpl{cpl:g}.json')
    json.dump(out, open(path, 'w'), indent=1)
    k = len(freqs) // 2
    print(f'done in {wall:.0f} s: ' + ', '.join(f'{n} TE0 {v["T_modes"][0][k]:.4f}' + (f' TE1 {v["T_modes"][1][k]:.4f}' if len(v['T_modes']) > 1 else '') for n, v in out['ports'].items()), flush=True)


if __name__ == '__main__':
    main()
