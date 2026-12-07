import { toFloor, fit, place, half } from '../src/data/room.js';

const clamp = (n, min, max) =>
  Math.max(min, Math.min(max, n));

export function validateLayout(
  list, products, budget, aspect = 1.5
) {
  const items = [];
  let total = 0;

  aspect = clamp(Number(aspect) || 1.5, 0.5, 3);

  for (const i of list.slice(0, 4)) {
    const p = products.find(
      p => p.id === Number(i.id)
    );

    if (!p) continue;
    if (items.some(a => a.id === p.id)) continue;
    if (total + p.price > budget) continue;

    if (![i.x, i.y, i.w, i.rot]
      .every(Number.isFinite)) continue;

    const w = clamp(
      i.w, 8, Math.min(48, 90 / aspect)
    );

    const h = w * aspect;

    const x = clamp(i.x, 2, 98 - w);
    const y = clamp(i.y, 0, 99 - h);

    items.push({
      id: p.id,
      x,
      y,
      w,
      rot: ((i.rot % 360) + 360) % 360
    });

    total += p.price;
  }

  return {
    items,
    total,
    rejected: list.length - items.length
  };
}

const footprint = (p, at, rot) => { const { hw, hd } = half(p, rot); return { x1: at.X - hw, x2: at.X + hw, z1: at.Z - hd, z2: at.Z + hd } };
const overlaps = (a, b, gap = 0.1) => a.x1 < b.x2 + gap && b.x1 < a.x2 + gap && a.z1 < b.z2 + gap && b.z1 < a.z2 + gap;

// Floor areas to keep clear, in metres: in front of doors, existing furniture, and (for tall storage) below windows.
// Beds and sofas may stand under a window, as they often do.
export function keepOut(s, obstacles = []) {
  const rects = [];
  for (const o of Array.isArray(obstacles) ? obstacles : []) {
    const b = o?.box_2d;
    if (!Array.isArray(b) || b.length !== 4 || !b.every(Number.isFinite)) continue;
    const [ymin, xmin, ymax, xmax] = b.map(v => clamp(v, 0, 1000) / 1000);
    const label = String(o.label).toLowerCase();
    if (label === 'window') {
      const sc = s.f / s.back; // windows hang on the wall: use their width at the back wall
      rects.push({ x1: (xmin * s.aspect - s.vx) / sc, x2: (xmax * s.aspect - s.vx) / sc, z1: s.back - 1, z2: s.back, tallOnly: true });
      continue;
    }
    if (ymax <= s.vy + 0.01) continue;
    const l = toFloor(s, xmin * s.aspect, ymax), r = toFloor(s, xmax * s.aspect, ymax);
    rects.push(label === 'door'
      ? { x1: l.X - 0.3, x2: r.X + 0.3, z1: l.Z - 1, z2: l.Z + 0.3 } // keep the doorway and its swing clear
      : { x1: l.X, x2: r.X, z1: l.Z, z2: l.Z + 0.8 });               // the box bottom is the furniture's front edge
  }
  return rects;
}

// Nudges to try when a spot is taken, nearest first. Moving forward counts double, so wall pieces stay against the wall.
const moves = [];
for (let dx = -3; dx <= 3; dx += 0.25) for (const dz of [0, -0.3, -0.6, -0.9, -1.2, -1.5, 0.3]) moves.push([dx, dz]);
moves.sort((a, b) => Math.abs(a[0]) + 2 * Math.abs(a[1]) - Math.abs(b[0]) - 2 * Math.abs(b[1]));

// Place the AI's picks at true scale on the floor, nudging pieces that collide. Biggest pieces first, so they get their spot.
export function placeInRoom(s, list, catalog, budget, obstacles) {
  const blocked = keepOut(s, obstacles), items = [], reasons = [];
  let total = 0, rejected = 0;
  const picks = (Array.isArray(list) ? list : [])
    .map(i => ({ i, p: catalog.find(p => p.id === Number(i?.id)) }))
    .sort((a, b) => (b.p ? b.p.w * b.p.d : 0) - (a.p ? a.p.w * a.p.d : 0));
  for (const { i, p } of picks) {
    if (!p || items.length >= 4 || items.some(a => a.id === p.id) || total + p.price > budget) { rejected++; continue }
    const rot = { left: 90, right: 270 }[i.facing] ?? 0;
    const [py, px] = Array.isArray(i.point) ? i.point : [];
    const start = Number.isFinite(px) && Number.isFinite(py)
      ? toFloor(s, clamp(px, 0, 1000) / 1000 * s.aspect, clamp(py, 0, 1000) / 1000)
      : { X: (s.left + s.right) / 2, Z: s.back - 1 };
    let spot = null;
    for (const [dx, dz] of moves) {
      const at = fit(s, p, start.X + dx, start.Z + dz, rot);
      if (at && !blocked.some(r => (!r.tallOnly || (p.category === 'Storage' && p.h > 110)) && overlaps(footprint(p, at, rot), r))) { spot = at; break }
    }
    if (!spot) { rejected++; continue }
    blocked.push(footprint(p, spot, rot));
    items.push({ id: p.id, ...place(s, p, spot.X, spot.Z, rot) });
    reasons.push({ id: p.id, name: p.name, reason: String(i.reason || '').slice(0, 200) });
    total += p.price;
  }
  return { items, total, rejected, reasons };
}
