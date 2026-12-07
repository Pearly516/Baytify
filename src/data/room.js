// One-point perspective model of a room photo, shared by the server (AI placement) and Premium Studio (dragging).
// Image units: height = 1, width = aspect. AI points use Gemini's 0–1000 scale. Floor positions are in metres:
// X = sideways from the camera axis, Z = distance from the camera.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Overlay renders are square. The model's floor centre sits ANCHOR of the way down, so most of the frame is above the floor.
export const ANCHOR = 0.7;
// Metres covered by one render: wide enough for the footprint, tall enough for the model seen from up to ~35° above.
export const span = p => { const r = Math.hypot(p.w, p.d) / 200; return 1.05 * Math.max(2 * r, (p.h / 100 + 0.6 * r) / ANCHOR) };

// Gemini's native point format is [y, x] on a 0–1000 scale.
const point = (p, aspect) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) ? { x: clamp(p[1], 0, 1000) / 1000 * aspect, y: clamp(p[0], 0, 1000) / 1000 } : null;
const intersect = (a, b, c, d) => {
  const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
  if (Math.abs(den) < 1e-9) return null;
  const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den;
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
};
export const CEILING = 2.6; // metres, a typical ceiling

// Build the scene from the AI's back-wall box. Returns null when the photo isn't an eye-level room view or the
// geometry breaks physical rules (caller falls back to fixed positions).
// width: the back wall's width in metres if the customer measured it; it then sets the scale.
export function scene(g, aspect, width) {
  const b = g?.backWall;
  if (g?.viewpoint !== 'eye level' || !Array.isArray(b) || b.length !== 4 || !b.every(Number.isFinite)) return null;
  const [ymin, xmin, ymax, xmax] = b.map(v => clamp(v, 0, 1000) / 1000);
  const x1 = xmin * aspect, x2 = xmax * aspect, floorY = ymax, ceilY = ymin > 0.02 ? ymin : null;
  if (x2 - x1 < 0.05 * aspect || floorY < 0.25 || (ceilY !== null && floorY - ceilY < 0.05)) return null;
  // Image units per metre at the back wall: from the wall's height when the ceiling is visible, else from its estimated width.
  const m = width >= 2 && width <= 15 ? (x2 - x1) / width
    : ceilY !== null ? (floorY - ceilY) / CEILING : (x2 - x1) / clamp(Number(g?.backWallMeters) || 4, 2, 12);
  // The camera's eye level (horizon) is where the side walls' floor lines meet. It must lie between floor and ceiling;
  // otherwise assume a phone held 1.4 m up.
  const fl = point(g?.leftFloorExit, aspect), fr = point(g?.rightFloorExit, aspect);
  let v = fl && fr ? intersect({ x: x1, y: floorY }, fl, { x: x2, y: floorY }, fr) : null;
  const height = v ? (floorY - v.y) / m : NaN;
  if (!(height >= 0.6 && height <= (ceilY !== null ? CEILING - 0.3 : 2.5))) v = { x: v && v.x > x1 && v.x < x2 ? v.x : (x1 + x2) / 2, y: floorY - 1.4 * m };
  const f = 0.85 * aspect;                 // focal length, about a 60° field of view (phone camera)
  return {
    aspect, vx: v.x, vy: v.y, k: m / (floorY - v.y), f,
    left: (x1 - v.x) / m, right: (x2 - v.x) / m, // side walls are at a constant X in metres
    back: f / m                                // back wall distance in metres
  };
}

export const toFloor = (s, x, y) => { const sc = s.k * Math.max(y - s.vy, 1e-4); return { X: (x - s.vx) / sc, Z: s.f / sc } };
export const toImage = (s, X, Z) => { const sc = s.f / Z; return { x: s.vx + X * sc, y: s.vy + sc / s.k } };

// Half footprint (metres) of a rotated product.
export const half = (p, rot) => {
  const a = rot * Math.PI / 180, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a));
  return { hw: (p.w * c + p.d * n) / 200, hd: (p.w * n + p.d * c) / 200 };
};

// Keep a footprint inside the walls and in view (front edge above the image bottom, sides inside the frame).
// Returns null when the product can't fit at all.
export function fit(s, p, X, Z, rot) {
  const { hw, hd } = half(p, rot);
  const zMin = s.f / (s.k * (1 - s.vy)) + hd, zMax = s.back - hd;
  if (zMin > zMax) return null;
  Z = clamp(Z, zMin, zMax);
  const view = Z - hd; // the nearest edge limits how much of the width is visible
  const lo = Math.max(s.left + hw, (0 - s.vx) * view / s.f + hw), hi = Math.min(s.right - hw, (s.aspect - s.vx) * view / s.f - hw);
  if (lo > hi) return null;
  return { X: clamp(X, lo, hi), Z };
}

// Overlay box (% of the stage, square in pixels, with the floor point ANCHOR of the way down) plus the camera angles for the render.
export function place(s, p, X, Z, rot, k = 1) {
  const img = toImage(s, X, Z);
  const w = Math.min(150, span(p) * (s.f / Z) * k / s.aspect * 100);
  return {
    x: img.x / s.aspect * 100 - w / 2,
    y: img.y * 100 - ANCHOR * w * s.aspect,
    w, rot,
    elev: Math.atan((img.y - s.vy) / s.f) * 180 / Math.PI,
    az: Math.atan((img.x - s.vx) / s.f) * 180 / Math.PI
  };
}

// Floor point (metres) under an overlay box placed by place().
export const anchor = (s, i) => toFloor(s, (i.x + i.w / 2) / 100 * s.aspect, (i.y + ANCHOR * i.w * s.aspect) / 100);
