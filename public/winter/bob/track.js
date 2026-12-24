// The plan describes horizontal curvature and grade as functions of distance.
// Integrate the unit tangent to obtain a 3D centreline with a metre-spaced knot table.
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const smooth = (t) => t * t * (3 - 2 * t)
const blend = (a, b, t) => a + (b - a) * t

export function generateTrack({ length, corners, grades, runout = 110, surface }) {
  const points = []
  let heading = 0,
    x = 0,
    y = 0,
    z = 0
  for (let m = 0; m <= length + runout; m++) {
    const i = grades.findLastIndex(([at]) => m >= at)
    const [start, slope] = grades[i]
    const [end, target] = grades[i + 1] ?? [m + 1, slope]
    const grade = Math.atan(blend(slope, target, smooth((m - start) / (end - start))))
    const bend = corners.find(([from, to]) => m >= from && m <= to)
    let curvature = 0
    if (bend) {
      const [from, to, radius, ramp] = bend
      curvature = smooth(Math.min(1, (m - from) / ramp, (to - m) / ramp)) / radius
    }
    const last = points.at(-1)
    if (last) heading += (last.curvature + curvature) / 2
    const dx = Math.sin(heading) * Math.cos(grade)
    const dy = -Math.sin(grade)
    const dz = -Math.cos(heading) * Math.cos(grade)
    if (last) {
      x += (last.dx + dx) / 2
      y += (last.dy + dy) / 2
      z += (last.dz + dz) / 2
    }
    points.push({ x, y, z, dx, dy, dz, heading, grade, curvature, ...surface(m, curvature) })
  }
  return { length, corners, runout, points }
}

// Cubic Hermite interpolation keeps position and tangent continuous. Since the
// course never goes vertical, projecting gravity gives a twist-free zero-bank
// frame even through S bends. Positive heading turns right towards world +X.
export function frame(track, distance) {
  const s = clamp(distance, 0, track.points.length - 1)
  const i = Math.min(Math.floor(s), track.points.length - 2)
  const a = track.points[i],
    b = track.points[i + 1],
    t = s - i
  const p = smooth(t),
    q = t * (t - 1) ** 2,
    r = t * t * (t - 1)
  const heading = blend(a.heading, b.heading, t)
  const grade = blend(a.grade, b.grade, t)
  return {
    x: blend(a.x, b.x, p) + q * a.dx + r * b.dx,
    y: blend(a.y, b.y, p) + q * a.dy + r * b.dy,
    z: blend(a.z, b.z, p) + q * a.dz + r * b.dz,
    heading,
    grade,
    cos: Math.cos(heading),
    sin: Math.sin(heading),
    up: Math.cos(grade),
    drop: Math.sin(grade),
    curvature: blend(a.curvature, b.curvature, t),
    crest: b.grade - a.grade,
    bank: blend(a.bank, b.bank, t),
    width: blend(a.width, b.width, t),
    profile: blend(a.profile, b.profile, t),
    friction: blend(a.friction, b.friction, t),
    left: blend(a.left, b.left, t),
    right: blend(a.right, b.right, t),
    environment: a.environment,
  }
}

// Lateral position u measures arc length across the ice. A broad, nearly flat
// middle arc blends tangentially into two tighter, asymmetric wall arcs and
// vertical lips. Collision queries use the exact arcs, independent of mesh LOD.
export function section(f, u) {
  const side = u < 0 ? -1 : 1
  const edge = f.width / 2
  const centre = Math.min(edge, Math.abs(u))
  const angle0 = -f.bank
  let angle = angle0 + side * f.profile * centre
  let x = f.profile ? (Math.sin(angle) - Math.sin(angle0)) / f.profile : side * centre
  let y = f.profile ? (Math.cos(angle0) - Math.cos(angle)) / f.profile : 0
  if (!f.profile) {
    x *= Math.cos(angle0)
    y = side * centre * Math.sin(angle0)
  }
  const wall = side < 0 ? f.left : f.right
  const end = edge + wall
  let curvature = f.profile
  if (Math.abs(u) > edge) {
    const arc = wall * 0.82
    const extra = Math.abs(u) - edge
    const k = (Math.PI / 2 - angle * side) / arc
    const theta = angle + side * k * Math.min(extra, arc)
    x += (Math.sin(theta) - Math.sin(angle)) / k
    y += (Math.cos(angle) - Math.cos(theta)) / k + Math.max(0, extra - arc)
    angle = theta
    curvature = extra > arc ? 0 : k
  }
  return { x, y, angle, curvature, end }
}

export function position(f, u, height = 0) {
  const ice = section(f, u)
  const x = ice.x - height * Math.sin(ice.angle)
  const y = ice.y + height * Math.cos(ice.angle)
  return {
    x: f.x + f.cos * x + f.sin * f.drop * y,
    y: f.y + f.up * y,
    z: f.z + f.sin * x - f.cos * f.drop * y,
  }
}
