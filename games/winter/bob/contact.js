import { clamp } from '../../../public/winter/bob/track.js'
import { tuning as p } from './config.js'

// Four runner loads computed from effective gravity, the footprint and
// centre-of-mass offset. No tensile reactions on unload or over a crest.
export function solveRunners(s, f, ice, turn, dt) {
  const gravity = p.gravity * f.up - f.crest * s.speed * s.speed
  const cos = Math.cos(ice.angle),
    sin = Math.sin(ice.angle)
  const lateral = -turn * cos - gravity * sin
  const normal = gravity * cos - turn * sin + ice.curvature * s.cross * s.cross
  s.liftRate -= normal * dt
  s.lift += s.liftRate * dt
  let load = 0
  if (s.lift <= 0 && s.liftRate < 0) {
    load = -s.liftRate / dt
    if (s.liftRate < -1) s.impact = Math.max(s.impact, -s.liftRate * p.mass)
    s.lift = s.liftRate = 0
  }
  const tilt = s.roll - ice.angle
  s.cg = s.lean * p.cgShift - p.cgHeight * Math.sin(tilt)
  const offset = s.cg + (p.cgHeight * lateral) / Math.max(1, normal)
  const bias = clamp(offset / p.halfGauge, -1, 1)
  const pitchBias = clamp(((s.pitch - f.grade) * p.halfWheelbase) / p.cgHeight, -1, 1)
  const pressure = load * p.mass * 0.25
  const left = pressure * (1 - bias),
    right = pressure * (1 + bias)
  s.loads = [left * (1 + pitchBias), right * (1 + pitchBias), left * (1 - pitchBias), right * (1 - pitchBias)]
  s.slip = s.cross - s.speed * Math.sin(s.yaw)
  const grip = p.grip * Math.min(load, 45) * (1 - 0.55 * Math.abs(bias))
  const runner = clamp(-p.runnerDamping * s.slip, -grip, grip)
  s.lateral = lateral + runner
  return { load, bias, runner, offset, tilt }
}

export function collide(s, ice) {
  const side = Math.sign(s.u)
  const edge = ice.end - p.halfGauge
  if (Math.abs(s.u) <= edge) return
  s.u = side * edge
  if (s.cross * side <= 0) return
  const velocity = Math.abs(s.cross)
  s.cross *= -p.rebound
  s.impact = p.mass * velocity * (1 + p.rebound)
  s.yawRate -= side * velocity * 0.22
  s.rollRate += side * velocity * 0.65
  s.speed = Math.max(0, s.speed - velocity * p.impactLoss)
  s.scrape = 0.42
}

export function stability(s, contact) {
  const support = Math.min(1, contact.load / p.gravity) * (1 - Math.abs(contact.bias) * 0.55)
  const risk =
    Math.abs(contact.tilt) * 0.38 +
    Math.abs(s.rollRate) * 0.047 +
    Math.abs(s.slip) * 0.08 +
    s.impact / (p.mass * 9)
  s.balance = clamp(support - risk, 0, 1)
}
