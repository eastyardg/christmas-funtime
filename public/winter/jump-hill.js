// Plan coordinates are metres down the hill (x), elevation (y) and right (z).
// Each pair gives a horizontal station and the tangent angle there in degrees.
export const hill = {
  start: -88,
  edge: 0,
  table: -7,
  k: 120,
  size: 140,
  end: 260,
  inrun: [
    [-88, -32],
    [-40, -32],
    [-7, -10],
    [0, -10],
  ],
  drop: 3.2,
  landing: [
    [0, -10],
    [47, -32],
    [77, -36],
    [103, -37],
    [120, -36],
    [173, -5],
    [206, 0],
    [243, 0],
    [260, 6],
  ],
}

// Integrate the smooth tangent field once, independently of mesh resolution.
// Cubic Hermite interpolation retains the physical surface normal between knots.
function profile(stations, origin) {
  const pitch = (x) => {
    const i = stations.findIndex(([at]) => at > x)
    if (i < 0) return (stations.at(-1)[1] * Math.PI) / 180
    const [a, from] = stations[i - 1]
    const [b, to] = stations[i]
    const t = (x - a) / (b - a)
    return ((from + (to - from) * t * t * (3 - 2 * t)) * Math.PI) / 180
  }
  const start = stations[0][0]
  const end = stations.at(-1)[0]
  const knots = []
  let y = 0,
    distance = 0
  for (let x = start; x <= end; x++) {
    if (x > start) {
      const mid = pitch(x - 0.5)
      y += Math.tan(mid)
      distance += 1 / Math.cos(mid)
    }
    knots.push({ y, distance, slope: Math.tan(pitch(x)) })
  }
  const zero = knots[-start]
  return (x) => {
    x = Math.max(start, Math.min(end, x)) - start
    const i = Math.min(knots.length - 2, Math.floor(x))
    const a = knots[i],
      b = knots[i + 1],
      t = x - i
    const delta = b.y - a.y
    const c = 3 * delta - 2 * a.slope - b.slope
    const d = a.slope + b.slope - 2 * delta
    return {
      y: origin + a.y - zero.y + t * (a.slope + t * (c + t * d)),
      angle: Math.atan(a.slope + t * (2 * c + 3 * t * d)),
      distance: a.distance - zero.distance + t * (b.distance - a.distance),
    }
  }
}

export const inrun = profile(hill.inrun, 0)
export const landing = profile(hill.landing, -hill.drop)

export function marker(metres) {
  let lo = 0,
    hi = hill.end
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2
    if (landing(mid).distance < metres) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
