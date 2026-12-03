// Photonics Playground: runs the Variability and yield card's dies (pg-yield.js) off the page's main thread, sending
// the values back in batches so the histogram fills as it goes. The page stops a run by ending the worker.
import { setupYield, dieStream, cornersOf, metaOf } from './pg-yield.js';

self.onmessage = ev => {
  const { id, net, opt, sig, nd } = ev.data;
  let S;
  try { S = setupYield(net, opt); } catch (e) { S = { error: 'The set-up failed: ' + (e && e.message ? e.message : e) }; }
  if (S.error) { self.postMessage({ id, error: S.error }); return; }
  self.postMessage({ id, meta: metaOf(S), corners: cornersOf(S, sig) });
  const next = dieStream(net, sig); let xs = [], dW = [], dt = [], last = Date.now();
  for (let i = 0; i < nd; i++) {
    const e = next(); let v; try { v = S.eval(e); } catch (err) { v = NaN; }
    xs.push(v); dW.push(e.dW); dt.push(e.dt);
    if (i === nd - 1 || Date.now() - last > 120) { self.postMessage({ id, batch: { xs, dW, dt }, done: i === nd - 1 }); xs = []; dW = []; dt = []; last = Date.now(); }
  }
};
