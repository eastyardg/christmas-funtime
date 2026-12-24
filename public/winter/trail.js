// One distance unit is a second at cruising speed. World dimensions are
// scaled independently of the fixed-size TV overview.
export const lapLength = 18
export const laps = 3
export const scale = lapLength / 12
export const halfWidth = 46 * 1.35
export const mapHalf = halfWidth / scale
export const gateHalf = 16.1
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const smooth = (x) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

// Catmull–Rom centreline, resampled by arc length. Distance uses the
// server's cruising seconds, so the phone camera and TV share every bend.
const knots = [
  [106, 211],
  [123, 123],
  [208, 77],
  [353, 105],
  [487, 74],
  [681, 82],
  [780, 138],
  [775, 254],
  [696, 333],
  [547, 323],
  [422, 344],
  [304, 313],
  [179, 331],
  [108, 282],
]
const samples = []
for (let i = 0; i < knots.length * 64; i++) {
  const u = (i % 64) / 64
  const indices = [-1, 0, 1, 2].map((j) => knots[(Math.floor(i / 64) + j + knots.length) % knots.length])
  const [x, y] = [0, 1].map((axis) => {
    const [a, b, c, d] = indices.map((p) => p[axis])
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * b - a - 3 * c + d)))
  })
  samples.push({ x, y })
}
const arc = []
let circumference = 0
for (let i = 0; i <= samples.length; i++) {
  // Smooth the tightest bends so even the inner verge travels forward.
  let x = 0,
    y = 0
  for (let k = -18; k <= 18; k++) {
    const p = samples[(samples.length + i + k) % samples.length]
    x += p.x / 37
    y += p.y / 37
  }
  if (i) circumference += Math.hypot(x - arc[i - 1].x, y - arc[i - 1].y)
  arc.push({ x, y, d: circumference })
}
for (let i = 0; i < arc.length; i++) {
  const p = arc[(samples.length + i - 1) % samples.length]
  const q = arc[(i + 1) % samples.length]
  arc[i].angle = Math.atan2(q.y - p.y, q.x - p.x)
}

export function coursePoint(t, x = 0) {
  const d = ((((t % lapLength) + lapLength) % lapLength) * circumference) / lapLength
  let i = 0,
    j = arc.length - 1
  while (j - i > 1) {
    const m = (i + j) >> 1
    if (arc[m].d <= d) i = m
    else j = m
  }
  const a = arc[i],
    b = arc[j]
  const u = (d - a.d) / (b.d - a.d)
  const delta = b.angle - a.angle
  const angle = a.angle + u * Math.atan2(Math.sin(delta), Math.cos(delta))
  return {
    x: a.x + (b.x - a.x) * u - mapHalf * x * Math.sin(angle),
    y: a.y + (b.y - a.y) * u + mapHalf * x * Math.cos(angle),
    angle,
  }
}

export const cruise = (circumference * scale) / lapLength

// Signed change of tangent per distance unit, including across the lap seam.
export function bend(t) {
  const turn = coursePoint(t + 0.06).angle - coursePoint(t - 0.06).angle
  return Math.atan2(Math.sin(turn), Math.cos(turn)) / 0.12
}

export function bank(t, side) {
  const h = (t * Math.PI * 2) / lapLength
  const wave = Math.sin(h * 19 + side * 2) + 0.55 * Math.cos(h * 43 - side)
  return 1 + 0.029 * wave
}
export function powderDepth(t, x) {
  return smooth((Math.abs(x) / bank(t, Math.sign(x)) - 0.78) / 0.18)
}
export function surfaceHeight(t, x) {
  const h = (t * Math.PI * 2) / lapLength
  const side = Math.sign(x)
  const foot = bank(t, side)
  const d = (Math.abs(x) - foot) * halfWidth
  const swell = 0.16 * Math.sin(39 * h + x * 3) + 0.09 * Math.cos(23 * h - x * 5)
  const shoulder = smooth(1 + d / (foot * halfWidth * 0.2))
  const base = 8 * Math.sin(2 * h) + 5 * Math.sin(3 * h + 0.8) + 3 * Math.sin(5 * h) + swell + 0.62 * shoulder
  if (d <= 0) return base
  const crest = 7 + 2 * Math.sin(21 * h + side * 2)
  const height =
    1.8 +
    0.85 * Math.sin(23 * h - side) +
    0.65 * Math.cos(37 * h + side) +
    1.35 * Math.max(0, -side * bend(t))
  return (
    base +
    height * smooth(d / crest) * (1 - smooth((d - crest) / 13)) +
    smooth(d / 14) * (0.8 + 0.65 * Math.sin(19 * h + side * d * 0.12))
  )
}
