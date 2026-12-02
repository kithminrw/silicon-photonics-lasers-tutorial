// Photonics Playground: runs the active cross-section solvers (pg-active.js) off the page's main thread.
import { solveActive, circuitPart } from './pg-active.js';

self.onmessage = ev => {
  const { id, spec } = ev.data;
  try {
    const r = solveActive(spec, msg => self.postMessage({ id, progress: msg }));
    r.part = circuitPart(r);
    self.postMessage({ id, result: r });
  } catch (e) { self.postMessage({ id, error: e && e.message ? e.message : String(e) }); }
};
