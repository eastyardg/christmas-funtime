import { hill, landing } from '../../../public/winter/jump-hill.js'
import { physics as p } from './config.js'
import { clamp } from './flight.js'

const { dt, gravity, contact: c, air } = p

// Signed normal clearance to the lowest corner of the effective ski footprint.
// This captures either edge, and the tips/heels, without a rigid-body stack.
export function clearance(s, f = landing(s.x)) {
  return (
    (s.y - f.y) * Math.cos(f.angle) -
    c.halfGauge * Math.abs(Math.sin(s.roll)) -
    c.halfLength * Math.abs(Math.sin(s.pitch - f.angle))
  )
}

export function touchdown(s, previousGap) {
  const gap = clearance(s)
  if (gap > 0) return
  // Back up to the first crossing inside this substep. Keep its arc length
  // for scoring even as the athlete continues skiing down the runout.
  const overshoot = dt * clamp(-gap / (previousGap - gap))
  s.flight -= overshoot
  s.stableTime -= overshoot * s.stability
  s.x -= s.vx * overshoot
  s.y -= s.vy * overshoot
  s.z -= s.vz * overshoot
  s.pitch -= s.pitchRate * overshoot
  s.roll -= s.rollRate * overshoot
  s.yaw -= s.yawRate * overshoot
  const f = landing(s.x)
  s.distance = f.distance
  s.impact = Math.max(0, s.vx * Math.sin(f.angle) - s.vy * Math.cos(f.angle))
  s.speed = s.vx * Math.cos(f.angle) + s.vy * Math.sin(f.angle)
  s.ground = true
  s.phase = 'GroundContact'
  s.timeToContact = 0
  s.predicted = s.x
  s.prepare = 1
  s.spread = 0
  s.compressionRate = s.impact
  const angle = s.pitch - f.angle
  const slip = s.yaw - Math.atan2(s.vz, s.speed)
  const rate = Math.hypot(s.pitchRate, s.rollRate, s.yawRate)
  // Off-centre loading transfers normal momentum into angular momentum.
  const bias = clamp((Math.sin(s.roll) * c.halfGauge) / c.contactDepth, -1, 1)
  s.leftLoad = (1 - bias) * 0.5
  const impulse = s.impact * s.mass
  s.rollRate -= (bias * c.halfGauge * impulse) / s.inertia
  s.pitchRate -= (Math.sin(angle) * c.halfLength * impulse) / s.inertia
  s.risk += Math.hypot(
    angle / 0.3,
    s.roll / 0.46,
    rate / 4,
    s.vz / 6,
    slip / 0.35,
    bias * 0.36,
    Math.max(0, s.impact - 3.5) / 6,
  )
}

export function runout(s) {
  const f = landing(s.x)
  s.contactTime += dt
  // A damped leg suspension supports the normal weight after absorbing impact.
  const acceleration =
    gravity * Math.cos(f.angle) - (c.spring * s.depth + c.damping * s.compressionRate) / s.mass
  s.compressionRate += acceleration * dt
  s.depth = Math.max(0, s.depth + s.compressionRate * dt)
  s.compression = clamp(s.depth / c.maxCompression)
  s.maxDepth = Math.max(s.maxDepth, s.depth)
  if (s.phase === 'GroundContact' && s.contactTime >= c.settleTime) {
    s.risk += Math.max(0, s.maxDepth / c.maxCompression - 0.63)
    s.crash = s.risk >= 1
    s.landingQuality = clamp(1 - s.risk * 0.72) * (s.crash ? 0.18 : 1)
    s.phase = s.crash ? 'Crash' : 'Outrun'
  }
  s.extension = 1 - s.compression
  s.targetPitch = f.angle
  s.targetRoll = s.crash ? (s.leftLoad > 0.5 ? -1 : 1) : 0
  s.pitchRate += dt * (110 * (s.targetPitch - s.pitch) - 16 * s.pitchRate)
  s.rollRate += dt * (82 * (s.targetRoll - s.roll) - 13 * s.rollRate)
  s.yawRate += dt * (-23 * s.yaw - 8 * s.yawRate)
  s.pitch += dt * s.pitchRate
  s.roll += dt * s.rollRate
  s.yaw += dt * s.yawRate
  s.vz *= Math.exp(-dt * (s.crash ? 1.8 : 3.2))
  s.airSpeed = s.speed - air.wind[0]
  s.drag = 0.5 * air.density * s.airSpeed ** 2 * c.brakeArea
  s.lift = 0
  // Let the skis run under the rider before progressively edging to a stop.
  const t = clamp((s.contactTime - c.glideTime) / c.brakeRamp)
  const brake = s.crash ? c.crashBrake : c.brake * t * t * (3 - 2 * t)
  s.speed = Math.max(0, s.speed - dt * (gravity * Math.sin(f.angle) + brake + s.drag / s.mass))
  s.vx = s.speed * Math.cos(f.angle)
  s.vy = s.speed * Math.sin(f.angle)
  s.x = Math.min(hill.end, s.x + dt * s.vx)
  s.z += dt * s.vz
  const surface = landing(s.x)
  s.y = s.phase === 'GroundContact' ? s.y - clearance(s, surface) / Math.cos(surface.angle) : surface.y
  if (!s.speed || s.x >= hill.end) s.phase = 'Results'
}
