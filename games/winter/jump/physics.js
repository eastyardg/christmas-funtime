import { hill, inrun, landing } from '../../../public/winter/jump-hill.js'
import { physics as p } from './config.js'
import { clearance, touchdown, runout } from './landing.js'
import { fly, clamp } from './flight.js'

const { dt, gravity, air, takeoff, contact } = p

export function athlete() {
  const gate = inrun(hill.start)
  return {
    phase: 'WaitingForPlayer',
    dt,
    mass: p.mass,
    inertia: p.inertia,
    x: hill.start,
    y: gate.y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    ay: -gravity,
    pitch: gate.angle,
    targetPitch: gate.angle,
    roll: 0,
    targetRoll: 0,
    yaw: 0,
    pitchRate: 0,
    rollRate: 0,
    yawRate: 0,
    ground: true,
    tuck: 1,
    spread: 0,
    prepare: 0,
    compression: 0,
    charge: 0,
    extension: 0,
    impulse: 0,
    normalSpeed: 0,
    green: false,
    timeToEdge: Math.sqrt((2 * gate.distance) / (gravity * Math.sin(gate.angle))),
    timing: null,
    inputPitch: 0,
    inputRoll: 0,
    lean: 0,
    inclination: 0,
    airSpeed: 0,
    alpha: 0,
    cl: 0,
    cd: 0,
    lift: 0,
    drag: 0,
    efficiency: 0,
    stability: 1,
    stableTime: 0,
    flight: 0,
    impact: 0,
    distance: 0,
    latency: 0,
    timeToContact: 0,
    predicted: 0,
    landingQuality: 0,
    crash: false,
    contactTime: 0,
    depth: 0,
    maxDepth: 0,
    compressionRate: 0,
    leftLoad: 0.5,
    comHeight: 0.55,
    saturation: 0,
    risk: 0,
  }
}

export function release(s) {
  if (s.phase !== 'Inrun') return
  s.phase = 'TakeoffExtension'
  s.green = false
  s.timing = s.timeToEdge
}

function glide(s, f) {
  s.vx = s.speed * Math.cos(f.angle)
  s.vy = s.speed * Math.sin(f.angle)
  s.x += s.vx * dt
  s.z += s.vz * dt
}

function descend(s) {
  const f = inrun(s.x)
  const future = inrun(s.x + s.speed * dt * Math.cos(f.angle))
  const normal = gravity * Math.cos(f.angle) + (s.speed * (future.angle - f.angle)) / dt
  s.pitchRate = (future.angle - s.pitch) / dt
  s.pitch = s.targetPitch = future.angle
  s.airSpeed = s.speed - air.wind[0]
  s.drag = 0.5 * air.density * s.airSpeed ** 2 * (takeoff.tuckArea + (1 - s.tuck) * takeoff.uprightArea)
  s.speed += dt * (-gravity * Math.sin(f.angle) - contact.friction * normal - s.drag / s.mass)
  s.vz += dt * (s.inputRoll * 0.44 - s.z * contact.grooveSpring - s.vz * contact.grooveDamping)
  if (s.phase === 'Inrun') {
    s.charge = clamp(s.charge + dt / takeoff.prepSeconds)
  } else if (s.extension < 1) {
    const supported = Math.min(dt, -f.distance / s.speed)
    const extension = clamp(s.extension + supported / takeoff.duration)
    // Integrate a half-sine leg force over this fraction of the stroke.
    const delta = (Math.cos(Math.PI * s.extension) - Math.cos(Math.PI * extension)) / 2
    const forceScale = s.charge * clamp(s.speed / 24) * Math.cos(s.inputRoll * 0.32)
    s.normalSpeed += takeoff.launchSpeed * delta * forceScale
    s.extension = extension
    s.tuck = 1 - extension
  } else {
    // An extension spent on the inrun is absorbed as the knees settle.
    s.normalSpeed *= Math.exp(-dt / takeoff.recovery)
  }
  s.impulse = s.mass * s.normalSpeed
  glide(s, f)
  const ground = inrun(s.x)
  s.y = ground.y
  const acceleration = -gravity * Math.sin(ground.angle)
  s.timeToEdge =
    (-2 * ground.distance) / (Math.sqrt(s.speed ** 2 - 2 * acceleration * ground.distance) + s.speed)
  s.green =
    s.phase === 'Inrun' &&
    s.timeToEdge <= takeoff.duration + takeoff.cueLead &&
    s.timeToEdge >= takeoff.duration - takeoff.timingTolerance
  if (s.x >= 0) {
    // Normal momentum belongs to the extending centre of mass while the
    // skis are supported. It becomes free velocity at the end of the table.
    s.vx -= Math.sin(ground.angle) * s.normalSpeed
    s.vy += Math.cos(ground.angle) * s.normalSpeed
    s.y = (s.x * s.vy) / s.vx
    s.ground = false
    s.phase = 'Airborne'
    s.green = false
    s.timeToEdge = 0
  }
}

export function step(s) {
  if (s.phase === 'Inrun' || s.phase === 'TakeoffExtension') descend(s)
  else if (!s.ground) {
    const previousGap = clearance(s)
    fly(s)
    s.distance = landing(s.x).distance
    touchdown(s, previousGap)
  } else if (s.phase === 'GroundContact' || s.phase === 'Outrun' || s.phase === 'Crash') runout(s)
  if (Math.abs(s.z) > contact.halfWidth - 0.3) {
    s.z = Math.sign(s.z) * (contact.halfWidth - 0.3)
    s.vz *= -0.25
    s.rollRate += Math.sign(s.z) * 1.5
    s.risk = Math.max(1, s.risk)
  }
  s.comHeight = 0.55 + 0.47 * s.extension - 0.26 * s.spread
}
