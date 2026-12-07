"""Numbers of the pitfall box of Section 43.1 (a limit of detection quoted without its averaging time).

    python -I -X utf8 figsrc/ch42_lod_bandwidth.py

Sensitivities from figsrc/ch42_sensor.py (femwell, 500 x 220 nm strip in water): 54 nm/RIU (TE), 206 nm/RIU (TM);
Worked Example 43.1's tracking noise sigma = 1 pm; thermal drift 75 pm/K as used in Section 43.1 (Chapter 19).
White tracking noise falls as 1/sqrt(averaging time).
"""
import numpy as np

S_TE, S_TM = 54.0, 206.0      # nm/RIU
SIG = 1e-3                    # nm, Worked Example 43.1
DRIFT = 75e-3                 # nm/K


def lod(sig_nm, S, k=3):
    return k * sig_nm / S


def main():
    print(f"WE 42.1: LOD (3 sigma) TM {lod(SIG, S_TM):.2e} RIU, TE {lod(SIG, S_TE):.2e} RIU")
    t_avg, t_need = 10.0, 0.1
    f = np.sqrt(t_avg / t_need)
    print(f"1 pm after {t_avg:g} s of averaging -> {SIG * f * 1e3:.0f} pm at {t_need:g} s (x{f:.0f}); "
          f"LOD TM {lod(SIG * f, S_TM):.2e} RIU")
    print(f"1-sigma definition at 1 pm: TM {lod(SIG, S_TM, k=1):.2e} RIU (x1/3)")
    for dT in (0.01, 0.001):
        sh = DRIFT * dT
        print(f"drift of {dT * 1e3:g} mK: {sh * 1e3:.3f} pm, reads as {sh / S_TM:.1e} RIU (TM), {sh / S_TE:.1e} RIU (TE)")


if __name__ == "__main__":
    main()
