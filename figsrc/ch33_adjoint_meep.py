"""An independent check of the inverse-designed mode converter of figsrc/ch33_adjoint.py, in MEEP (2D FDTD).

Run in the Docker container, single-threaded, after ch33_adjoint.py run:
    MSYS_NO_PATHCONV=1 docker exec -e OMP_NUM_THREADS=1 -w /repo photonics-labs /opt/conda/envs/labs/bin/python -u figsrc/ch33_adjoint_meep.py

It reads the binary design (figsrc/ch33_adjoint_meep_design.json: one 0/1 value per 20 nm cell of the 2 x 2 um region)
and builds the same device from blocks: the 0.5 um input guide, the 1.0 um output guide, core 2.8482 in oxide 1.4440,
E_z polarisation (MEEP's ODD_Z), 1550 nm. An eigenmode source launches TE0; mode monitors after the source and in the
output guide give the forward TE0 power (the incident power), the power reflected into TE0, and the power in each
output mode. MEEP's subpixel averaging smooths the pixel edges, so this is a different discretisation as well as a
different method (time stepping with a pulse, not a sparse solve at one frequency). Writes figsrc/ch33_adjoint_meep.json.
"""
import json, os, time
import numpy as np
import meep as mp

HERE = os.path.dirname(os.path.abspath(__file__))
mp.verbosity(0)


def run(res, D):
    LX, LY, PML, YC = D["lx"], D["ly"], D["pml"], D["yc"]
    x0, y0, x1, y1 = D["region"]
    h, nco, ncl = D["h"], D["n_core"], D["n_clad"]
    B = np.array(D["binary"], bool)
    core = mp.Medium(index=nco)
    X = lambda x: x - LX / 2                       # MEEP's cell is centred on the origin
    Y = lambda y: y - LY / 2
    geo = [mp.Block(center=mp.Vector3(X((x0 - 1) / 2), Y(YC)), size=mp.Vector3(x0 + 1, D["w_in"]), material=core),
           mp.Block(center=mp.Vector3(X((x1 + LX + 1) / 2), Y(YC)), size=mp.Vector3(LX + 1 - x1, D["w_out"]),
                    material=core)]
    for i in range(B.shape[0]):                    # runs of solid cells along y, one block each
        j = 0
        while j < B.shape[1]:
            if B[i, j]:
                k = j
                while k < B.shape[1] and B[i, k]:
                    k += 1
                geo.append(mp.Block(center=mp.Vector3(X(x0 + (i + 0.5) * h), Y(y0 + (j + k) / 2 * h)),
                                    size=mp.Vector3(h, (k - j) * h), material=core))
                j = k
            else:
                j += 1
    f0 = 1 / D["lam"]
    src = [mp.EigenModeSource(mp.GaussianSource(f0, fwidth=0.2 * f0), center=mp.Vector3(X(D["x_src"]), Y(YC)),
                              size=mp.Vector3(0, 3.0), eig_band=1, eig_parity=mp.ODD_Z)]
    sim = mp.Simulation(cell_size=mp.Vector3(LX, LY), boundary_layers=[mp.PML(PML)], geometry=geo, sources=src,
                        default_material=mp.Medium(index=ncl), resolution=res)
    m_in = sim.add_mode_monitor(f0, 0, 1, mp.ModeRegion(center=mp.Vector3(X(1.2), Y(YC)), size=mp.Vector3(0, 3.0)))
    m_out = sim.add_mode_monitor(f0, 0, 1, mp.ModeRegion(center=mp.Vector3(X(D["x_mon"]), Y(YC)),
                                                         size=mp.Vector3(0, 3.0)))
    t0 = time.time()
    sim.run(until_after_sources=mp.stop_when_fields_decayed(50, mp.Ez, mp.Vector3(X(D["x_mon"]), Y(YC)), 1e-9))
    a_in = sim.get_eigenmode_coefficients(m_in, [1], eig_parity=mp.ODD_Z).alpha
    a_out = sim.get_eigenmode_coefficients(m_out, [1, 2, 3, 4], eig_parity=mp.ODD_Z).alpha
    inc = abs(a_in[0, 0, 0]) ** 2
    T = [float(abs(a_out[m, 0, 0]) ** 2 / inc) for m in range(4)]
    R = float(abs(a_in[0, 0, 1]) ** 2 / inc)
    out = dict(res=res, T=T, R=R, time=time.time() - t0, blocks=len(geo))
    print(out, flush=True)
    return out


if __name__ == "__main__":
    D = json.load(open(os.path.join(HERE, "ch33_adjoint_meep_design.json")))
    runs = [run(r, D) for r in (50, 100, 200)]   # 20, 10 and 5 nm: is MEEP converging?
    json.dump(dict(runs=runs), open(os.path.join(HERE, "ch33_adjoint_meep.json"), "w"), indent=1)
