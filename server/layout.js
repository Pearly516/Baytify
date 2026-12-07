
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
