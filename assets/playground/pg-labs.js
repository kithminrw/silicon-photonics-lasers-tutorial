// Photonics Playground: the Hands-On Labs, for the Python tab. Each runnable lab's own script (labs/*.py on the site)
// opens in the editor and runs in the browser (Pyodide) as if from its own folder, with its data files in data/ beside
// it. Lab 6 runs lab06_gc_playground.py, its MEEP script with the playground's own 2D FDTD in MEEP's place. Labs 2, 7
// and 8 need tools that have no WebAssembly build, so they point to the tab that comes closest.
export const LABS = [
  { n: 1, file: 'lab01_slab.py', title: 'Slab and channel waveguide modes' },
  { n: 2, title: 'Mode solving with femwell', local: 'gmsh, femwell’s mesher, which has no browser build', tab: 'xsec', tabName: 'Mode solver' },
  { n: 3, file: 'lab03_couplers.py', title: 'Directional coupler and MMI design' },
  { n: 4, file: 'lab04_sax.py', title: 'MZI and ring circuits with S-parameters' },
  { n: 5, file: 'lab05_bragg.py', title: 'Bragg gratings with transfer matrices' },
  { n: 6, file: 'lab06_gc_playground.py', title: 'A grating coupler in 2D FDTD', note: 'MEEP swapped for the playground’s own 2D FDTD' },
  { n: 7, title: 'Lay out your first chip', local: 'gdsfactory and KLayout', tab: 'lay', tabName: 'Layout' },
  { n: 8, title: 'Verify and submit to openEBL', local: 'KLayout', tab: 'lay', tabName: 'Layout' },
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
