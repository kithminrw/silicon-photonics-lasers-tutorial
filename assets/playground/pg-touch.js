// Photonics Playground: two-finger pinch on a picture, for phones and tablets. A picture's touch-action (playground.css)
// keeps the browser's own pinch, the page zoom, off it; one finger still scrolls the page until the picture is zoomed
// in, then pans it. Each move of the two fingers calls zoomAt(f, ax, ay, bx, by): scale by f, and bring the point that
// was under their midpoint (ax, ay, client pixels) to where the midpoint is now (bx, by), so the pinch also pans.
export function addPinch(el, zoomAt) {
  const pts = new Map(); let last = null;
  const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  el.addEventListener('pointerdown', ev => {
    if (ev.pointerType !== 'touch') return;
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    last = pts.size === 2 ? mid() : null;
  });
  el.addEventListener('pointermove', ev => {
    if (ev.pointerType !== 'touch' || !pts.has(ev.pointerId)) return;
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pts.size !== 2 || !last) return;
    const m = mid();
    if (last.d > 8 && m.d > 8) zoomAt(m.d / last.d, last.x, last.y, m.x, m.y);
    last = m;
  });
  const up = ev => { pts.delete(ev.pointerId); last = pts.size === 2 ? mid() : null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  // while two fingers are down the picture's own one-finger drag (a pan, moving a part) waits
  return { active: () => pts.size >= 2 };
}
