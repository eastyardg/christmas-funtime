import { physics as p } from './config.js'
import { clamp } from './flight.js'

export function score(id, s) {
  if (!s.contactTime && s.phase !== 'GroundContact')
    return { id, skipped: true, metres: 0, takeoff: 0, stability: 0, landing: 0, crash: false, points: 0 }
  const metres = Math.round(s.distance * 10) / 10
  const takeoff = Math.round(100 * clamp(s.impulse / (p.mass * p.takeoff.launchSpeed)))
  const stability = Math.round(100 * clamp(s.stableTime / s.flight))
  const landing = Math.round(100 * s.landingQuality)
  const { scores } = p
  const points = Math.max(
    0,
    Math.round(
      metres * scores.metre +
        (takeoff * scores.takeoff + stability * scores.stability + landing * scores.landing) / 100 -
        (s.crash ? scores.crash : 0),
    ),
  )
  return { id, metres, takeoff, stability, landing, crash: s.crash, points }
}

export function telemetry(s) {
  const values = {}
  for (const key of [
    'x',
    'y',
    'z',
    'vx',
    'vy',
    'vz',
    'pitch',
    'roll',
    'yaw',
    'pitchRate',
    'rollRate',
    'yawRate',
    'speed',
    'ground',
    'spread',
    'extension',
    'tuck',
    'compression',
    'prepare',
    'stability',
    'charge',
    'green',
    'timeToEdge',
    'distance',
    'flight',
    'impact',
    'targetPitch',
    'targetRoll',
    'efficiency',
    'lift',
    'drag',
    'cl',
    'cd',
    'alpha',
    'airSpeed',
    'latency',
    'timing',
    'impulse',
    'predicted',
    'timeToContact',
    'comHeight',
    'leftLoad',
    'crash',
    'saturation',
  ])
    values[key] = typeof s[key] === 'number' ? Math.round(s[key] * 10000) / 10000 : s[key]
  values.dt = s.dt
  return values
}
