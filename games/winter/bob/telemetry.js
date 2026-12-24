import { frame } from '../../../public/winter/bob/track.js'
import { course } from '../../../public/winter/bob/course.js'
import { tuning } from './config.js'

const round = (value) => Math.round(value * 1000) / 1000
export function telemetry(s) {
  const f = frame(course, s.metres)
  return {
    metres: round(s.metres),
    u: round(s.u),
    lift: round(s.lift),
    speed: round(s.speed),
    cross: round(s.cross),
    roll: round(s.roll),
    pitch: round(s.pitch),
    yaw: round(s.yaw),
    lean: round(s.lean),
    grade: round(f.grade),
    bank: round(f.bank),
    curvature: Math.round(f.curvature * 100000) / 100000,
    loads: s.loads.map(Math.round),
    slip: round(s.slip),
    cg: round(s.cg),
    angular: [s.rollRate, s.pitchRate, s.yawRate].map(round),
    lateral: round(s.lateral),
    impact: Math.round(s.impact),
    step: tuning.step,
    balance: round(s.balance),
    scrape: s.scrape > 0,
    recovering: round(s.recovering / tuning.recoveryTime),
    direction: s.rollDirection,
    boost: s.boost > 0,
    team: s.name,
    colors: s.crew.map((r) => r.player.color),
    hits: s.hits,
    finished: s.finish !== null,
  }
}
