// Photonics Playground: the Hands-On Labs, for the Python tab. Each lab's script (labs/*.py on the site) opens in the
// editor and runs in the browser (Pyodide) as if from its own folder, with its data files in data/ and any other script
// it imports (files) beside it. Four labs need tools with no WebAssembly build, so they run a version of their script
// with that tool swapped (note; orig is the lab's own script, unchanged): Lab 2 meshes without gmsh, Lab 6 runs the
// playground's FDTD in MEEP's place, and Labs 7 and 8 lay out and check the chip without gdsfactory and KLayout.
// fem: the script needs femwell, which the worker installs before it runs. browserOnly: it runs only here.
// the two EBeam PDK cells Labs 7 and 8 read (copied from ubcpdk, MIT licence: labs/data/EBeam_PDK_LICENSE.txt)
const PDK = ['ebeam_gc_te1550.gds', 'ebeam_y_1550.gds'];
export const LABS = [
  { n: 1, file: 'lab01_slab.py', title: 'Slab and channel waveguide modes' },
  { n: 2, file: 'lab02_femwell_playground.py', orig: 'lab02_femwell.py', title: 'Mode solving with femwell', note: 'gmsh swapped for a mesh made with scikit-fem', fem: true },
  { n: 3, file: 'lab03_couplers.py', title: 'Directional coupler and MMI design' },
  { n: 4, file: 'lab04_sax.py', title: 'MZI and ring circuits with S-parameters' },
  { n: 5, file: 'lab05_bragg.py', title: 'Bragg gratings with transfer matrices' },
  { n: 6, file: 'lab06_gc_playground.py', orig: 'lab06_gc_meep.py', title: 'A grating coupler in 2D FDTD', note: 'MEEP swapped for the playground’s own 2D FDTD', browserOnly: true },
  { n: 7, file: 'lab07_layout_playground.py', orig: 'lab07_layout.py', title: 'Lay out your first chip', note: 'gdsfactory and KLayout swapped for a small layout kit of its own', data: PDK },
  { n: 8, file: 'lab08_checks_playground.py', orig: 'lab08_checks.py', title: 'Verify and submit to openEBL', note: 'KLayout’s checks redone with shapely', files: ['lab07_layout_playground.py'], data: PDK },
  { n: 9, file: 'lab09_analysis.py', title: 'Analyse measured openEBL data',
    data: ['lab09_loopback.csv', 'lab09_mzi_dL100.csv', 'lab09_ring_r10_g200.csv', 'lab09_ring_r10_g250.csv', 'lab09_ring_r10_g300.csv',
      'lab09_cutback_02500um.csv', 'lab09_cutback_05000um.csv', 'lab09_cutback_10000um.csv', 'lab09_cutback_20000um.csv', 'lab09_cutback_40000um.csv'] },
  { n: 10, file: 'lab10_rate_equations.py', title: 'Laser rate equations' },
  { n: 11, file: 'lab11_vernier.py', title: 'Design a Vernier tunable laser' },
  { n: 12, file: 'lab12_link.py', title: 'Close the reference link budget' },
  { n: 13, file: 'lab13_fp.py', title: 'Fabry–Pérot cavities' },
  { n: 14, file: 'lab14_coupling.py', title: 'Coupling light into chips' },
  { n: 15, file: 'lab15_heating.py', title: 'Self-heating and roll-over' },
  { n: 16, file: 'lab16_ringmod.py', title: 'Driving a ring modulator' },
  { n: 17, file: 'lab17_soa.py', title: 'SOA gain, saturation and noise' },
  { n: 18, file: 'lab18_stop.py', title: 'A STOP analysis of a laser package' },
  { n: 19, file: 'lab19_lifetest.py', title: 'Turning a life test into a lifetime' }
];
export const labPage = n => '../labs/lab-' + String(n).padStart(2, '0') + '/';
// where the lab scripts and their data are on the site (beside this file: assets/playground/ -> labs/)
export const LAB_BASE = new URL('../../labs/', import.meta.url).href;
