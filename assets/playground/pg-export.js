// Photonics Playground: the scene as a script for a full solver, or in a Colab notebook. The converters are Python
// modules next to this file (export/pg_scene.py, pg_meep.py, pg_tidy3d.py); a standalone script is the two modules and
// the scene in one file. The notebooks live in the repository's notebooks/ folder and fetch the same modules.
const BASE = new URL('./export/', import.meta.url);
const REPO = 'kithminrw/silicon-photonics-lasers-tutorial';

export const TOOLS = {
  meep: {
    name: 'MEEP', file: 'pg_meep.py', nb: 'playground_meep.ipynb',
    install: 'MEEP comes from conda-forge: conda install -c conda-forge pymeep (Linux or macOS; on Windows use WSL).',
    main: `if __name__ == '__main__':
    res = simulate(SCENE)
    for k, v in res['T'].items():
        i = len(v) // 2
        print(f"{k}: {100 * v[i]:.2f} % at {res['lam_nm'][i]:.1f} nm")
    plot(res)
`
  },
  beamz: {
    name: 'beamz', file: 'pg_beamz.py', nb: 'playground_beamz.ipynb',
    install: 'pip install beamz (it brings JAX; a GPU runtime helps).',
    main: `if __name__ == '__main__':
    res = simulate(SCENE)
    for k, v in res['T'].items():
        i = len(v) // 2
        print(f"{k}: {100 * v[i]:.2f} % at {res['lam_nm'][i]:.1f} nm")
    plot(res)
`
  },
  tidy3d: {
    name: 'Tidy3D', file: 'pg_tidy3d.py', nb: 'playground_tidy3d.ipynb',
    install: 'pip install tidy3d, then tidy3d configure --apikey=YOUR_KEY (a free account at tidy3d.simulation.cloud). The run itself is on Flexcompute’s cloud.',
    main: `if __name__ == '__main__':
    import matplotlib.pyplot as plt
    sim = make_simulation(SCENE)
    sim.plot(z=0)          # check the set-up before spending credits
    plt.show()
    res = run(SCENE)       # on Flexcompute's cloud: needs your API key
    plot(res)
`
  }
};

export async function scriptFor(tool, scene, title) {
  const T = TOOLS[tool];
  const get = f => fetch(new URL(f, BASE)).then(r => { if (!r.ok) throw new Error('could not load ' + f); return r.text(); });
  const [common, conv] = await Promise.all([get('pg_scene.py'), get(T.file)]);
  const head = '#!/usr/bin/env python3\n"""' + T.name + ' script exported from the Photonics Playground: ' + (title || 'a scene') + '.\n\n' +
    T.install + '\nThen: python ' + (title || 'scene').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + tool + '.py\n' +
    'The scene below is the playground\'s JSON; edit it here, or in the playground and export again.\n"""\n';
  const json = JSON.stringify(scene, null, 1);
  return head + '\n# ======== pg_scene.py: the scene as plain geometry ========\n' + common.replace(/^"""[\s\S]*?"""\n/, '') +
    '\n\n# ======== ' + T.file + ': the converter ========\n' + conv.replace(/^"""[\s\S]*?"""\n/, '').replace(/^from pg_scene import \*.*$/m, '') +
    '\n\n# ======== the scene ========\nSCENE = json.loads(r"""' + json + '""")\n\n' + T.main;
}

export function colabUrl(tool) {
  return 'https://colab.research.google.com/github/' + REPO + '/blob/main/notebooks/' + TOOLS[tool].nb;
}
