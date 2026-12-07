"""Figure 35.9 (Section 35.7): six benchmark devices in six tools, against grid resolution.

    python -I -X utf8 figsrc/ch34_bench_figs.py

Data: figsrc/bench/results.json (figsrc/ch34_bench_collect.py). One panel per device: the paper's key number at
1550 nm against cells per wavelength in silicon. Lumerical FDTD and Tidy3D 2.7.7 from Liu & Poon; Tidy3D 2.13, the
Photonics Playground's 3D FDTD and MEEP run for this section; femwell's mode-based estimate as a dashed line (it has
no grid of this kind). The ring's panel shows its lowest resonance wavelength.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figstyle import *

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'bench', 'results.json'), encoding='utf-8'))
REF = D['reference']
# fixed colour per tool (the house series order), markers to tell them apart in grey too
TOOLS = [('lumerical', 'Lumerical FDTD 2025 R1 (paper)', BLUE, 's'), ('tidy3d_2.7.7', 'Tidy3D 2.7.7 (paper)', AMBER, '^'),
         ('tidy3d', 'Tidy3D 2.13 (run here)', TEAL, 'D'), ('playground', 'Playground 3D FDTD (run here)', RED, 'o'), ('meep', 'MEEP 1.35 (run here)', VIOLET, 'v')]
PANELS = [('coupler', 'Directional coupler', 'cross-port TE₀'), ('mmi2x2', '2 × 2 MMI', 'cross-port TE₀'),
          ('mode_converter', 'Mode converter', 'cross-port TE₁'), ('crossing', 'Crossing', 'through-port TE₀'),
          ('psr', 'Splitter-rotator (TM₀ in)', 'upper-port TE₀'), ('ring', 'Ring resonator', 'lowest resonance (nm)')]


def series(tool, dev):
    """[(cells per wavelength, value)] for one tool and device."""
    key = 'lam0' if dev == 'ring' else 'T'
    if tool in ('lumerical', 'tidy3d_2.7.7'):
        src = REF[dev].get('lam0' if dev == 'ring' else 'T', {}).get(tool, {})
        return sorted((float(r), v) for r, v in src.items())
    src = D.get(tool, {}).get(dev, {})
    return sorted((float(r), v[key]) for r, v in src.items() if v.get(key) is not None)


def fig():
    f, axs = plt.subplots(2, 3, figsize=(6.6, 4.9))
    for ax, (dev, title, metric), letter in zip(axs.flat, PANELS, 'abcdef'):
        for tool, label, col, mk in TOOLS:
            s = series(tool, dev)
            if s:
                ax.plot([a for a, _ in s], [b for _, b in s], color=col, marker=mk, ms=4.2, lw=1.3, label=label, zorder=3 if tool in ('playground', 'meep', 'tidy3d') else 2)
        fw = D.get('femwell', {}).get(dev)
        if fw:
            ax.axhline(fw['T'], color=INK, lw=1.0, ls=(0, (4, 2)), zorder=1, label='femwell modes + coupled-mode / propagation model')
        ax.set_xticks([6, 10, 15, 20, 25]); ax.set_xlim(4.5, 26.5)
        if dev == 'ring':
            ax.ticklabel_format(axis='y', useOffset=False)
        finish(ax, xlabel='cells per wavelength in Si' if letter in 'def' else None, ylabel=metric, title=title)
        tag(ax, letter)
    h, l = [], []
    for ax in axs.flat:
        for hh, ll in zip(*ax.get_legend_handles_labels()):
            if ll not in l:
                h.append(hh); l.append(ll)
    f.legend(h, l, loc='lower center', ncol=2, bbox_to_anchor=(0.5, -0.02))
    f.tight_layout(rect=(0, 0.1, 1, 1), h_pad=1.2, w_pad=0.8)
    savefig(f, 'ch34_bench')


if __name__ == '__main__':
    fig()
