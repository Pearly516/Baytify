// One-point perspective model of a room photo, shared by the server (AI placement) and Premium Studio (dragging).
// Image units: height = 1, width = aspect. AI points use Gemini's 0–1000 scale. Floor positions are in metres:
// X = sideways from the camera axis, Z = distance from the camera.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Overlay renders are square. The model's floor centre sits ANCHOR of the way down, so most of the frame is above the floor.
export const ANCHOR = 0.7;
// Metres covered by one render: wide enough for the footprint, tall enough for the model seen from up to ~35° above.
export const span = p => { const r = Math.hypot(p.w, p.d) / 200; return 1.05 * Math.max(2 * r, (p.h / 100 + 0.6 * r) / ANCHOR) };

const point = (p, aspect) => p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x / 1000 * aspect, y: p.y / 1000 } : null;
const intersect = (a, b, c, d) => {
  const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
  if (Math.abs(den) < 1e-9) return null;
  const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den;
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
};

// Build the scene from the AI's floor corners. Returns null when the geometry can't be trusted (caller falls back).
export function scene(g, aspect) {
  const bl = point(g?.floor?.backLeft, aspect), br = point(g?.floor?.backRight, aspect);
  const fl = point(g?.floor?.frontLeft, aspect), fr = point(g?.floor?.frontRight, aspect);
  if (!bl || !br || br.x - bl.x < 0.05 * aspect) return null;
  const backY = (bl.y + br.y) / 2;
  // The side walls' floor lines meet at the vanishing point; its height is the horizon (camera eye level).
  const meters = clamp(Number(g?.backWallMeters) || 4, 2, 12), m = (br.x - bl.x) / meters; // image units per metre at the back wall
  // The horizon sits at camera height above the floor. Use the side walls' vanishing point, else the AI's horizon;
  // if neither gives a plausible camera height (0.6–2.5 m), assume a phone held at 1.4 m.
  let v = fl && fr ? intersect(bl, fl, br, fr) : null;
  if (!v || v.x < -aspect || v.x > 2 * aspect) v = { x: aspect / 2, y: Number(g?.horizonY) / 1000 };
  const height = (backY - v.y) / m;
  if (!(height >= 0.6 && height <= 2.5)) v.y = backY - 1.4 * m;
  const k = m / (backY - v.y); // image units per metre at row Y = k * (Y - vy)
  const f = 0.85 * aspect;                        // focal length, about a 60° field of view (phone camera)
  return {
    aspect, vx: v.x, vy: v.y, k, f,
    left: (bl.x - v.x) / (k * (bl.y - v.y)),      // side walls are at a constant X in metres
    right: (br.x - v.x) / (k * (br.y - v.y)),
    back: f / (k * (backY - v.y))                 // back wall distance in metres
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
