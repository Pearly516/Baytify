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
// gz = space kept in front and behind (walkways); gx = space side by side (pieces along a wall may stand close)
const overlaps = (a, b, gz = 0.1, gx = Math.min(gz, 0.1)) => a.x1 < b.x2 + gx && b.x1 < a.x2 + gx && a.z1 < b.z2 + gz && b.z1 < a.z2 + gz;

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

// What each setting means for the layout. pieces = most pieces besides dining chairs; gap = walking space in metres.
// min = fewest pieces; when the AI picks fewer, suitable ones are added.
export const FULLNESS = { Minimal: { min: 2, pieces: 3, gap: 0.5 }, Balanced: { min: 3, pieces: 5, gap: 0.35 }, 'Fully furnished': { min: 5, pieces: 7, gap: 0.25 } };
const DROP_FIRST = ['Lighting', 'Storage', 'Tables']; // cut these first when seats or the budget need room

// Turn the AI's picks into a list that seats everyone and fits the budget and the number of pieces.
// Returns the picks plus a note for the customer when the budget can't seat everyone.
export function planPicks(list, catalog, { people = 2, roomType = 'Living room', budget, fullness = 'Balanced', use = 'Relaxing & TV', style }) {
  const byId = id => catalog.find(p => p.id === Number(id));
  let picks = (Array.isArray(list) ? list : []).filter(i => byId(i?.id));
  picks = picks.filter((i, n) => byId(i.id).category === 'Chairs' || picks.findIndex(j => Number(j.id) === Number(i.id)) === n);
  const cost = () => picks.reduce((t, i) => t + byId(i.id).price, 0);
  const isSeat = i => byId(i.id).seats && byId(i.id).category === 'Chairs';
  // Make room for an essential piece by dropping decor, cheapest-to-lose first. Returns false if it still doesn't fit.
  const afford = price => {
    for (const cat of DROP_FIRST) while (cost() + price > budget) {
      const n = picks.findLastIndex(i => byId(i.id).category === cat && !byId(i.id).serves);
      if (n < 0) break;
      picks.splice(n, 1);
    }
    return cost() + price <= budget;
  };
  const cheapest = test => catalog.filter(test).sort((a, b) => a.price - b.price)[0];
  let note = '';
  if (roomType === 'Bedroom') {
    const need = Math.min(people, 2), bed = picks.find(i => byId(i.id).sleeps);
    if (!bed || byId(bed.id).sleeps < need) {
      if (bed) picks.splice(picks.indexOf(bed), 1);
      const b = cheapest(p => p.sleeps >= need);
      if (b && afford(b.price)) picks.unshift({ id: b.id, reason: `Sleeps ${need}.`, facing: 'camera' });
      else { if (bed) picks.unshift(bed); note = `This budget doesn't cover a bed for ${need}${b ? `; about ${b.price - (budget - cost())} EGP more would` : ''}.` }
    }
  } else if (roomType === 'Dining room') {
    let table = picks.find(i => byId(i.id).serves);
    if (!table) { const t = cheapest(p => p.serves); if (t && afford(t.price)) picks.unshift(table = { id: t.id, reason: 'Seats everyone for meals.', facing: 'camera' }) }
    const need = Math.min(people, table ? byId(table.id).serves : 0);
    picks = picks.filter(i => !isSeat(i)).concat(picks.filter(isSeat).slice(0, need)); // keep at most one chair per person
    const chair = byId(picks.find(isSeat)?.id) || cheapest(p => p.kind === 'dining');
    while (chair && picks.filter(isSeat).length < need && afford(chair.price)) picks.push({ id: chair.id, facing: 'camera' });
    for (const i of picks) if (isSeat(i)) i.around = true;
    const seated = picks.filter(isSeat).length;
    if (table && seated < need) note = `This budget seats ${seated} of ${people} people` + (chair ? `; about ${(need - seated) * chair.price - (budget - cost())} EGP more adds the remaining chairs.` : '.');
  } else {
    const seats = () => picks.reduce((t, i) => t + (byId(i.id).seats || 0), 0);
    const chair = cheapest(p => p.category === 'Chairs' && p.kind !== 'dining');
    while (chair && seats() < people && afford(chair.price)) picks.push({ id: chair.id, facing: 'camera', beside: true, reason: 'Extra seat so everyone can sit.' });
    if (seats() < people) note = `This budget seats ${seats()} of ${people} people` + (chair ? `; about ${chair.price - (budget - cost())} EGP more adds another chair.` : '.');
    for (const i of picks) if (isSeat(i)) i.beside = true;
  }
  // Top up a thin layout with pieces that suit the room and its main use, placed next to the main piece.
  const want = { 'Working from home': [p => p.id === 9], Reading: [p => p.id === 6, p => p.category === 'Lighting'], 'Relaxing & TV': [p => p.id === 12], 'Entertaining guests': [p => p.category === 'Tables' && p.h < 50] }[use] || [];
  const extras = [...want, ...{ Bedroom: [p => p.category === 'Lighting', p => p.category === 'Storage'], 'Dining room': [p => p.id === 12, p => p.category === 'Lighting'] }[roomType]
    || [p => p.category === 'Tables' && p.h < 50, p => p.category === 'Lighting', p => p.category === 'Storage']];
  const { min = 3, pieces: limit = 5 } = FULLNESS[fullness] || {};
  for (const test of extras) {
    if (picks.filter(i => !i.around).length >= min) break;
    const p = catalog.filter(p => test(p) && !picks.some(i => Number(i.id) === p.id) && cost() + p.price <= budget)
      .sort((a, b) => (b.style === style) - (a.style === style) || a.price - b.price)[0];
    if (p) picks.push({ id: p.id, facing: 'camera', nextTo: true, reason: '' });
  }
  // Respect "How full": drop decor until the piece count fits (dining chairs don't count).
  for (const cat of DROP_FIRST) while (picks.filter(i => !i.around).length > limit) {
    const n = picks.findLastIndex(i => byId(i.id).category === cat && !byId(i.id).serves);
    if (n < 0) break;
    picks.splice(n, 1);
  }
  return { picks, note };
}

// Chair spots around a dining table: the far side first (chairs face the camera), then the ends, then the near side.
function aroundTable(t, p) {
  const { hw, hd } = half(t.p, t.rot), c = p.d / 200 - 0.12; // chairs tuck 12 cm under the table
  const xs = [-0.45, 0.45].map(dx => t.X + dx * Math.min(1, hw / 0.8));
  return [...xs.map(X => ({ X, Z: t.Z + hd + c, rot: 0 })), { X: t.X - hw - c, Z: t.Z, rot: 270 }, { X: t.X + hw + c, Z: t.Z, rot: 90 },
    ...xs.map(X => ({ X, Z: t.Z - hd - c, rot: 180 }))];
}

// Place the picks at true scale on the floor, nudging pieces that collide. Biggest pieces first, so they get their spot;
// extra armchairs then go beside the main seating, and dining chairs around the table.
export function placeInRoom(s, list, catalog, budget, obstacles, { maxPieces = 4, gap = 0.1 } = {}) {
  const blocked = keepOut(s, obstacles), items = [], reasons = [], placed = [];
  let total = 0, rejected = 0;
  const picks = (Array.isArray(list) ? list : [])
    .map(i => ({ i, p: catalog.find(p => p.id === Number(i?.id)) }))
    .sort((a, b) => (b.p ? b.p.w * b.p.d : 0) - (a.p ? a.p.w * a.p.d : 0));
  for (const { i, p } of picks) {
    if (!p || (!i.around && items.filter(a => !a.around).length >= maxPieces) || (p.category !== 'Chairs' && items.some(a => a.id === p.id)) || total + p.price > budget) { rejected++; continue }
    const table = i.around && placed.find(q => q.p.serves), main = i.beside && placed.find(q => q.p.seats >= 2), host = i.nextTo && placed[0];
    let options;
    if (table) options = aroundTable(table, p);
    else {
      const rot = { left: 90, right: 270, ...(p.category === 'Chairs' && { away: 180 }) }[i.facing] ?? 0; // only chairs face the back wall
      const [py, px] = Array.isArray(i.point) ? i.point : [];
      const starts = main // beside the sofa and forward of it, turned in, so the seats form a U around the coffee table
        ? [{ X: main.fp.x1 - p.w / 200 - 0.4, Z: main.fp.z1 - 0.4, rot: 270 }, { X: main.fp.x2 + p.w / 200 + 0.4, Z: main.fp.z1 - 0.4, rot: 90 }]
        : [Number.isFinite(px) && Number.isFinite(py)
          ? { ...toFloor(s, clamp(px, 0, 1000) / 1000 * s.aspect, clamp(py, 0, 1000) / 1000), rot }
          : host // beside the main piece, lined up with its back edge
            ? { X: host.fp.x1 - half(p, rot).hw - 0.15, Z: host.fp.z2 - half(p, rot).hd, rot }
            : { X: (s.left + s.right) / 2, Z: s.back - 1, rot }];
      if (host) starts.push({ X: host.fp.x2 + half(p, rot).hw + 0.15, Z: host.fp.z2 - half(p, rot).hd, rot });
      if (p.serves) { // a dining table needs room for chairs on every side
        const { hw, hd } = half(p, rot), room = 0.9;
        starts[0].Z = Math.min(starts[0].Z, s.back - hd - room);
        if (s.right - s.left > 2 * (hw + room)) starts[0].X = clamp(starts[0].X, s.left + hw + room, s.right - hw - room);
      }
      options = moves.flatMap(([dx, dz]) => starts.map(o => ({ X: o.X + dx, Z: o.Z + dz, rot: o.rot })));
      // Storage, lamps and desks that don't fit along their wall try the side walls, facing into the room.
      if (['storage', 'lamp'].includes(p.kind) || p.use?.includes('work')) for (const Z of [s.back - 1, s.back - 2.5, s.back - 4])
        options.push(...moves.map(([dx, dz]) => ({ X: s.left + dx, Z: Z + dz, rot: 270 })), ...moves.map(([dx, dz]) => ({ X: s.right + dx, Z: Z + dz, rot: 90 })));
    }
    let spot = null;
    // Try with the preferred walking space first, then with the minimum, so spacing alone never drops a piece.
    for (const g of [...new Set([gap, 0.1])]) {
      for (const o of options) {
        const at = fit(s, p, o.X, o.Z, o.rot);
        if (!at) continue;
        const fp = footprint(p, at, o.rot);
        // a dining set may tuck together; everything else keeps the walking space
        if (!blocked.some(r => (!r.tallOnly || (p.category === 'Storage' && p.h > 110)) && (table && r.set ? overlaps(fp, r, -0.15, -0.15) : overlaps(fp, r, r.tallOnly ? 0 : g)))) { spot = { ...at, rot: o.rot, fp }; break }
      }
      if (spot) break;
    }
    if (!spot) { rejected++; continue }
    blocked.push({ ...spot.fp, set: !!(table || p.serves) });
    placed.push({ p, ...spot });
    items.push({ id: p.id, ...place(s, p, spot.X, spot.Z, spot.rot), ...(i.around && { around: true }) });
    if (!reasons.some(r => r.id === p.id)) reasons.push({ id: p.id, name: p.name, reason: String(i.reason || '').slice(0, 200) });
    total += p.price;
  }
  return { items: items.map(({ around, ...i }) => i), total, rejected, reasons };
}
