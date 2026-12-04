// Photonics Playground: a four-stop tour for a first visit (once; the About card can replay it). Each stop rings a part
// of the page and says what it is for. Esc, Skip or the last Next ends it; the arrow keys step through it.
const STEPS = [
  { sel: '.pg-top', title: 'Pick a device, press Run',
    text: 'Choose a device: bends, couplers, rings, MMIs, Bragg gratings, or a grating coupler seen from the side. Run steps Maxwell’s equations on your graphics card, and the spectrum fills in on the right as the pulse goes through.' },
  { sel: '[role="tablist"]', title: 'Nine tools',
    text: 'The tabs are the tools: 2D and 3D FDTD, sweeps, a femwell mode solver, Python (with the book’s labs), inverse design, heaters, modulators and detectors, circuits with lasers and links, and a layout with its design-rule and LVS checks.' },
  { sel: '#pg-controls', title: 'Settings and results',
    text: 'The side columns hold the device, its materials and the run settings, and the results. Fold a card by its heading; hide a whole column with Controls or Results at the top.' },
  { sel: '#pg-share', title: 'Keep it, share it',
    text: 'Copy link gives an address that opens this exact set-up; Save writes everything to a file that Open brings back. The book’s worked examples and labs open their own set-ups here, and the self-check page in About runs the models against the book.' }
];

let k = 0, box = null, ring = null, last = null;
function place() {
  const s = STEPS[k], el = document.querySelector(s.sel);
  box.querySelector('h2').textContent = s.title;
  box.querySelector('p').textContent = s.text;
  box.querySelector('.pg-tour-n').textContent = (k + 1) + ' of ' + STEPS.length;
  box.querySelector('[data-t="back"]').disabled = k === 0;
  box.querySelector('[data-t="next"]').textContent = k === STEPS.length - 1 ? 'Done' : 'Next';
  const r = el && el.offsetParent !== null ? el.getBoundingClientRect() : null;
  if (r) { Object.assign(ring.style, { display: 'block', left: (r.left - 4) + 'px', top: (r.top - 4) + 'px', width: (r.width + 8) + 'px', height: (Math.min(r.height, innerHeight - r.top) + 8) + 'px' }); }
  else ring.style.display = 'none';
  // the card beside the part: below it if there is room, else above, else in the middle
  const bw = Math.min(360, innerWidth - 24), bh = box.offsetHeight || 180;
  let x = r ? Math.min(Math.max(12, r.left), innerWidth - bw - 12) : (innerWidth - bw) / 2;
  let y = r ? (r.bottom + 12 + bh < innerHeight ? r.bottom + 12 : r.top - bh - 12) : (innerHeight - bh) / 2;
  if (r && r.height > innerHeight * 0.6) { x = Math.min(r.right + 12, innerWidth - bw - 12); y = Math.max(12, r.top + 40); }
  Object.assign(box.style, { left: x + 'px', top: Math.max(12, Math.min(y, innerHeight - bh - 12)) + 'px', width: bw + 'px' });
  box.querySelector('[data-t="next"]').focus();
}
function end() {
  try { localStorage.setItem('oph-tour', '1'); } catch (e) { /* private mode */ }
  box.remove(); ring.remove(); box = ring = null;
  document.removeEventListener('keydown', key, true); window.removeEventListener('resize', place);
  if (last && last.focus) last.focus();
}
function key(ev) {
  if (!box) return;
  if (ev.key === 'Escape') { ev.preventDefault(); end(); }
  else if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); }
  else if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); }
  else if (ev.key === 'Tab') {   // keep the focus in the card
    const f = [...box.querySelectorAll('button:not([disabled])')], i = f.indexOf(document.activeElement);
    ev.preventDefault(); f[(i + (ev.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
}
function step(d) { const n = k + d; if (n < 0) return; if (n >= STEPS.length) { end(); return; } k = n; place(); }
export function startTour() {
  if (box) return;
  k = 0; last = document.activeElement;
  ring = document.createElement('div'); ring.className = 'pg-tour-ring'; ring.setAttribute('aria-hidden', 'true');
  box = document.createElement('div'); box.className = 'pg-tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'false'); box.setAttribute('aria-labelledby', 'pg-tour-h');
  box.innerHTML = '<span class="pg-tour-n"></span><h2 id="pg-tour-h"></h2><p></p><div class="pg-btnrow"><button type="button" class="pg-btn" data-t="skip">Skip</button><button type="button" class="pg-btn" data-t="back">Back</button><button type="button" class="pg-btn pg-primary" data-t="next">Next</button></div>';
  box.querySelector('[data-t="skip"]').addEventListener('click', end);
  box.querySelector('[data-t="back"]').addEventListener('click', () => step(-1));
  box.querySelector('[data-t="next"]').addEventListener('click', () => step(1));
  document.body.append(ring, box);
  document.addEventListener('keydown', key, true); window.addEventListener('resize', place);
  place();
}
// a first visit with nothing set up by a link
export function maybeTour() {
  let seen = '1'; try { seen = localStorage.getItem('oph-tour'); } catch (e) { /* private mode: no tour */ }
  if (!seen && !location.hash && !location.search) setTimeout(startTour, 1200);
}
