import { frame, section } from '../../../public/winter/bob/track.js'
import { tuning as p } from './config.js'
import { solveRunners, collide, stability } from './contact.js'

export function newSled(track) {
  const start = frame(track, 0)
  return {
    metres: 0,
    speed: p.launch,
    u: 0,
    cross: 0,
    lift: 0,
    liftRate: 0,
    roll: -start.bank,
    pitch: start.grade,
    yaw: 0,
    rollRate: 0,
    pitchRate: 0,
    yawRate: 0,
    cg: 0,
    lean: 0,
    lateral: 0,
    slip: 0,
    loads: [0, 0, 0, 0],
    balance: 1,
    impact: 0,
    scrape: 0,
    recovering: 0,
    boost: 0,
    hits: 0,
  }
}

// Free motion in orthogonal along-track, cross-ice and surface-normal axes.
// Track curvature contributes inertial acceleration, never a target position.
export function step(s, track, input, dt = p.step) {
  const f = frame(track, s.metres)
  const ice = section(f, s.u)
  const curvature = f.curvature * f.up
  const advance = s.speed / (1 - curvature * ice.x)
  const turn = curvature * advance * s.speed
  s.lean += (input - s.lean) * (1 - Math.exp(-dt * p.response))
  s.impact *= Math.exp(-dt * 11)
  s.scrape = Math.max(0, s.scrape - dt)
  s.boost = Math.max(0, s.boost - dt)
  const contact = solveRunners(s, f, ice, turn, dt)
  const { load, bias, offset, tilt, runner } = contact
  const grounded = Math.min(1, load / p.gravity)
  // Excess overturning moment after the centre of pressure leaves the footprint.
  const tipping = (offset - bias * p.halfGauge) * Math.min(load, 45)
  const steering = s.lean * p.steering * Math.min(1, s.speed / 15)
  const rotation = (steering - s.yaw) * p.yawSpring + s.slip * 0.83 - curvature * advance * 2
  s.yawRate += (rotation * grounded - p.yawDamping * s.yawRate) * dt
  s.pitchRate += ((f.grade - s.pitch) * p.pitchSpring * grounded - s.pitchRate * p.pitchDamping) * dt
  const rollTarget = -s.lean * 0.12 - bias * 0.09
  const rollTorque = (rollTarget - tilt) * p.rollSpring - tipping / p.rollInertia
  s.rollRate += (rollTorque * grounded - s.rollRate * p.rollDamping) * dt
  s.roll += s.rollRate * dt
  s.pitch += s.pitchRate * dt
  s.yaw += s.yawRate * dt
  stability(s, contact)
  // A roll begins once the body rotates past the loaded runner and its
  // centre of mass can no longer fall back inside the support polygon.
  const tippingAngle = Math.atan2(p.halfGauge + Math.sign(tilt) * s.lean * p.cgShift, p.cgHeight)
  if (Math.abs(tilt) > tippingAngle && Math.abs(bias) === 1 && !s.recovering) {
    s.recovering = p.recoveryTime
    s.rollDirection = Math.sign(tilt)
  }
  if (s.recovering) {
    s.recovering = Math.max(0, s.recovering - dt)
    s.balance = 0
  }
  if (Math.abs(s.u) > ice.end - 0.85) s.scrape = 0.24
  // Tangential gravity includes the height change of the banking underneath
  // this specific runner line. Resolve the lateral force back onto the heading.
  const next = section(frame(track, s.metres + 0.5), s.u)
  const grade = f.drop - (next.y - ice.y) * 2 * f.up
  const resistance = f.friction + (s.scrape ? p.scrape : 0) + (s.recovering ? p.rolloverDrag : 0)
  const drag = p.drag * s.speed * s.speed + resistance * load
  const longitudinal =
    p.gravity * grade - drag - runner * Math.sin(s.yaw) + curvature * advance * Math.cos(ice.angle) * s.cross
  const thrust = s.boost && grounded ? p.padAcceleration : 0
  s.speed = Math.max(0, s.speed + (longitudinal + thrust) * dt)
  s.cross += s.lateral * dt
  s.u += s.cross * dt
  collide(s, ice)
  s.metres += Math.max(0, advance) * dt
}
