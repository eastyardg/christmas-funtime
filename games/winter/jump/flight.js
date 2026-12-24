import { landing } from '../../../public/winter/jump-hill.js'
import { physics as p } from './config.js'

const { dt, gravity, air, controls } = p
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))

function polar(alpha) {
  const deg = (alpha * 180) / Math.PI
  for (let i = 1; i < air.polar.length; i++) {
    const [a, lift, drag] = air.polar[i - 1]
    const [b, nextLift, nextDrag] = air.polar[i]
    if (deg <= b) {
      const t = clamp((deg - a) / (b - a))
      return [lift + t * (nextLift - lift), drag + t * (nextDrag - drag)]
    }
  }
  return air.polar.at(-1).slice(1)
}

// Short local extrapolation for the landing posture controller only.
// Actual contact is tested against the integrated height every substep.
function predict(s) {
  const gap = (t) => s.y + s.vy * t + 0.5 * s.ay * t * t - landing(s.x + s.vx * t).y
  let lo = 0,
    hi = 6
  for (let i = 0; i < 9; i++) {
    const t = (lo + hi) * 0.5
    if (gap(t) > 0) lo = t
    else hi = t
  }
  s.timeToContact = hi
  s.predicted = s.x + s.vx * hi
  if (s.flight > 0.25 && hi < air.approachTime) {
    s.phase = 'LandingPreparation'
    s.prepare = Math.max(s.prepare, 1 - hi / air.approachTime)
  }
}

function orient(s, path, slip) {
  const c = controls
  const filter = 1 - Math.exp(-dt * c.response)
  s.lean += (s.inputRoll - s.lean) * filter
  s.inclination += (s.inputPitch - s.inclination) * filter
  const target = path + air.trim
  const slope = landing(s.predicted).angle
  s.targetPitch = target + (slope - target) * s.prepare + s.inclination * c.pitch
  s.targetRoll = s.lean * c.roll
  const pitchError = s.targetPitch - s.pitch
  const rollError = s.targetRoll - s.roll
  // Lift ahead of the centre of mass pitches the tips up. Asymmetric lean
  // shifts lateral pressure and banks the skis. Actuator torques saturate.
  const restoring = (c.stabilization * s.airSpeed) / 30
  const pitchTorque = s.inertia * (c.stiffness * pitchError - c.damping * s.pitchRate)
  const rollTorque = s.inertia * (c.stiffness * rollError - c.damping * s.rollRate)
  s.saturation = clamp(Math.max(Math.abs(pitchTorque), Math.abs(rollTorque)) / c.torque)
  s.pitchRate +=
    dt *
    ((clamp(pitchTorque, -c.torque, c.torque) + s.lift * air.centreOfPressure) / s.inertia -
      restoring * s.pitchRate)
  s.rollRate +=
    dt * (clamp(rollTorque, -c.torque, c.torque) / s.inertia - restoring * (4 * s.roll + 2 * s.rollRate))
  s.yawRate += dt * ((s.lift * 0.03 * s.lean) / s.inertia - c.yawStiffness * slip - c.yawDamping * s.yawRate)
  s.pitch += dt * s.pitchRate
  s.roll += dt * s.rollRate
  s.yaw += dt * s.yawRate
  const error = Math.hypot(pitchError, rollError)
  const rate = Math.hypot(s.pitchRate, s.rollRate, s.yawRate)
  const offAxis = Math.abs(s.yaw) + Math.abs(slip)
  const cost =
    0.46 * Math.abs(s.roll) +
    0.09 * rate +
    0.26 * offAxis +
    0.055 * Math.abs(s.vz) +
    0.39 * error +
    0.09 * s.saturation +
    0.32 * (1 - s.efficiency) +
    0.32 * Math.abs(s.alpha - air.trim)
  s.stability = clamp(1 - cost)
  s.stableTime += s.stability * dt
}

export function fly(s) {
  s.flight += dt
  predict(s)
  s.tuck = 0
  s.extension = Math.min(1, s.extension + dt / 0.3)
  s.spread = clamp(s.flight / air.spreadTime) * (1 - s.prepare)
  const x = s.vx - air.wind[0],
    y = s.vy - air.wind[1],
    z = s.vz - air.wind[2]
  const horizontal = Math.hypot(x, z)
  const speed = (s.airSpeed = Math.hypot(horizontal, y))
  const path = Math.atan2(y, horizontal)
  const slip = s.yaw - Math.atan2(z, x)
  s.alpha = s.pitch - path
  const [lift, drag] = polar(s.alpha)
  const skew = clamp(Math.abs(slip) + Math.abs(s.inclination) * 0.22)
  s.cl = lift * (0.62 + 0.38 * s.spread) * (1 - 0.66 * skew)
  s.cd = drag + 0.16 * skew + 0.07 * (1 - s.spread) + 0.11 * s.prepare + 0.13 * Math.abs(s.roll)
  const pressure = 0.5 * air.density * speed * speed * air.area
  s.lift = pressure * s.cl
  s.drag = pressure * s.cd
  s.efficiency = clamp(s.cl / s.cd / 4.15)
  orient(s, path, slip)
  // Rotate the lift normal around the airflow. Both its basis vectors
  // are perpendicular to air velocity, so lift alone cannot add airspeed.
  const normal = s.lift * Math.cos(s.roll)
  const side = s.lift * Math.sin(s.roll)
  const along = (-normal * y) / speed
  const ax = ((along * x - side * z) / horizontal - (s.drag * x) / speed) / s.mass
  const az = ((along * z + side * x) / horizontal - (s.drag * z) / speed) / s.mass
  s.ay = ((normal * horizontal) / speed - (s.drag * y) / speed) / s.mass - gravity
  s.vx += ax * dt
  s.vy += s.ay * dt
  s.vz += az * dt
  s.x += s.vx * dt
  s.y += s.vy * dt
  s.z += s.vz * dt
  s.speed = Math.hypot(s.vx, s.vy, s.vz)
}
