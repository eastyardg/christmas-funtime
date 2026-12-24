import {
  bank,
  bend,
  clamp,
  cruise,
  gateHalf,
  halfWidth,
  lapLength,
  laps,
  powderDepth,
} from '../../public/winter/trail.js'

const tuning = {
  hz: 120,
  heatMs: 90_000,
  staleMs: 350,
  drive: 0.86,
  coast: Math.LN2 / 2,
  powderDrag: 0.78,
  grip: 0.79,
  response: 0.19,
  steerRate: 1.43,
  penetration: 0.9,
  recovery: 0.8,
}
const dt = 1 / tuning.hz
const finish = laps * lapLength
const radius = gateHalf / halfWidth
const gates = Array.from({ length: laps }, (_, lap) =>
  [-0.46, 0.53, 0.37, -0.55, 0.52].map((x, i) => ({ x, at: (lap + (2 + 2.1 * i) / 12) * lapLength })),
).flat()
const round = (x) => Math.round(x * 1000) / 1000
const lapOf = (r) => Math.min(laps, 1 + Math.floor(r.t / lapLength))

// Front ski tips, heels and rear belt. Project the rotated footprint onto
// the bank separately at each station. Offsets are in sled model units.
function clearance(t, side, yaw) {
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const edge = (forward, width) =>
    bank(t + (forward * cos - side * width * sin) / cruise, side) * halfWidth -
    width * cos -
    side * forward * sin
  return Math.min(edge(9, 4.4), edge(2, 4.4), edge(-7.8, 1.66)) + tuning.penetration
}
function integrate(r) {
  const powder = powderDepth(r.t, r.x)
  r.impact = Math.max(0, r.impact - dt / tuning.recovery)
  const gas = r.gas * Math.max(0, 1 - r.impact * 1.8)
  const top = r.boost > 0 ? 1.25 : 1
  r.boost = Math.max(0, r.boost - dt)
  const drive = gas * tuning.drive * (top - r.speed)
  r.speed = clamp(
    r.speed + dt * (drive - r.speed * ((1 - gas) * tuning.coast + powder * tuning.powderDrag)),
    0,
    1.25,
  )
  if (!gas && r.speed < 0.012) r.speed = 0
  if (!r.speed) {
    r.v = r.yaw = r.slip = 0
    return
  }

  // Route-relative lateral velocity in half-widths per second. Following
  // the tangent already consumes some traction before steering is applied.
  const rate = cruise / halfWidth
  const curvature = bend(r.t)
  const demand = curvature * r.speed * r.speed * rate
  const grip = tuning.grip * rate * (1 - 0.18 * powder)
  const target = r.steer * tuning.steerRate * Math.min(1, r.speed * 1.35)
  const request = demand + (target - r.v) / tuning.response
  const force = clamp(request, -grip, grip)
  r.v = clamp(r.v + (force - demand) * dt, -rate * r.speed * 0.78, rate * r.speed * 0.78)
  r.slip = clamp((request - force) / rate, -1, 1)
  r.yaw += (clamp(Math.atan2(r.v, rate * r.speed) * 0.51 + 0.14 * r.steer, -0.48, 0.48) - r.yaw) * dt * 10
  const forward = Math.sqrt(Math.max(0, r.speed * r.speed - (r.v / rate) ** 2))
  const next = r.t + dt * forward
  const proposed = r.x + r.v * dt
  const side = Math.sign(proposed)
  // Sweep from the current footprint to the next one. At 120 Hz the
  // furthest advance is 1.48 world units, well below a drift's width.
  if (Math.abs(proposed) > 0.78) {
    const limit = clearance(next, side, r.yaw)
    const gap = limit - Math.abs(proposed) * halfWidth
    if (gap <= 0) {
      const slope = (limit - clearance(r.t, side, r.yaw)) / ((next - r.t) * cruise)
      const normal = ((side * r.v) / rate - forward * slope) / Math.hypot(1, slope)
      if (!r.contact && normal > 0) {
        r.impact = clamp(0.075 + 0.49 * r.speed * r.speed + 1.5 * normal, 0, 1)
        r.speed *= 1 - 0.94 * r.impact
        r.collisions++
      }
      r.contact = true
      r.x = (side * limit) / halfWidth
      r.v = side * Math.min(0, side * r.v)
    } else {
      if (gap > 1.5) r.contact = false
      r.x = proposed
    }
  } else {
    r.contact = false
    r.x = proposed
  }
  r.t = Math.min(finish, next)
  r.grip = grip
}
export function create(players, now) {
  const heats = Math.ceil(players.length / 4)
  const scores = Object.fromEntries(players.map((p) => [p.id, 0]))
  const heatFor = new Map(players.map((p, i) => [p.id, Math.floor((i * heats) / players.length)]))
  let heat = -1,
    started,
    until,
    frames,
    racers
  function start(time) {
    heat++
    started = time
    until = time + tuning.heatMs
    frames = 0
    racers = players
      .filter((p) => heatFor.get(p.id) === heat)
      .map((player) => ({
        player,
        x: 0,
        t: 0,
        v: 0,
        steer: 0,
        gas: 0,
        speed: 0,
        yaw: 0,
        boost: 0,
        lastInput: -Infinity,
        impact: 0,
        contact: false,
        collisions: 0,
        slip: 0,
        grip: 0,
        marks: '',
        hits: 0,
        lastGate: -1,
        done: false,
      }))
  }
  start(now)
  function advance(time) {
    if (game.result) return
    if (heat + 1 < heats) start(time)
    else game.result = { ...scores }
  }
  function simulate(time) {
    const target = Math.floor(((Math.min(time, until) - started) * tuning.hz) / 1000)
    while (frames < target) {
      const elapsed = ++frames * dt
      for (const r of racers) {
        if (r.done) continue
        const { id, online } = r.player
        if (!online || started + elapsed * 1000 - r.lastInput > tuning.staleMs) r.gas = r.steer = 0
        const before = r.t,
          oldX = r.x
        integrate(r)
        const gate = gates[r.marks.length]
        if (gate && r.t >= gate.at) {
          const x = oldX + ((r.x - oldX) * (gate.at - before)) / (r.t - before)
          const hit = online && Math.abs(x - gate.x) <= radius
          r.marks += hit ? '+' : '-'
          r.lastGate = elapsed
          if (hit) {
            scores[id] += 30
            r.hits++
            r.boost = 0.8
          }
        }
        if (r.t >= finish) {
          r.done = true
          r.gas = r.speed = r.v = 0
          if (online) scores[id] += 50
        }
      }
    }
  }
  const game = {
    get until() {
      return until
    },
    result: null,
    tick(time) {
      if (game.result) return
      simulate(time)
      if (time >= until || racers.every((r) => r.done)) advance(time)
    },
    input(id, msg, time) {
      if (game.result || time < started || time >= until || msg.type !== 'move' || !Number.isFinite(msg.x))
        return
      const r = racers.find((r) => r.player.id === id)
      if (!r || time < r.lastInput) return
      simulate(time)
      if (r.done) return
      r.lastInput = time
      r.steer = r.player.online ? clamp(msg.x, -1, 1) : 0
      r.gas = r.player.online && Number.isFinite(msg.gas) ? clamp(msg.gas, 0, 1) : 0
    },
    advance,
    view(id) {
      const elapsed = frames * dt
      if (id === null)
        return {
          heat: heat + 1,
          heats,
          until,
          elapsed: round(elapsed),
          finish,
          gates,
          radius,
          laps,
          lapLength,
          riders: racers.map((r) => ({
            id: r.player.id,
            x: round(r.x),
            v: round(r.v),
            t: round(r.t),
            speed: round(r.speed),
            lap: lapOf(r),
            marks: r.marks,
            lastGate: round(r.lastGate),
            done: r.done,
          })),
        }
      const r = racers.find((r) => r.player.id === id)
      const turn = heatFor.get(id)
      if (!r || r.done) {
        const waiting = turn > heat
        return {
          until,
          waiting: true,
          action: '',
          cue: waiting ? 'Oma eräsi on ' + (turn + 1) : 'Kisa ohi',
          feedback: waiting ? 'Erä ' + (heat + 1) + ' / ' + heats : scores[id] + ' p',
        }
      }
      const gate = gates[r.marks.length]
      const offset = gate ? gate.x - r.x : 0
      const cue = !gate
        ? 'Loppusuora!'
        : Math.abs(offset) < radius * 0.75
          ? 'Pidä suunta'
          : offset < 0
            ? 'Ohjaa vasemmalle'
            : 'Ohjaa oikealle'
      const lap = lapOf(r)
      const recent = elapsed - r.lastGate < 0.8
      const t = round(r.t)
      const course = {
        t,
        x: round(r.x),
        v: round(r.v),
        marks: r.marks,
        lap,
        laps,
        lapLength,
        boosting: r.boost > 0,
        recent,
        finish,
        radius,
        totalGates: gates.length,
        gates: gates.filter((g) => g.at >= t - 0.5 && g.at <= t + 4.2),
        speed: round(r.speed),
        yaw: round(r.yaw),
        steer: round(r.steer),
        slip: round(r.slip),
        grip: round(r.grip),
        powder: round(powderDepth(t, r.x)),
        impact: round(r.impact),
        collisions: r.collisions,
      }
      const warning =
        r.speed > 0.58 &&
        Array.from({ length: 7 }, (_, i) => Math.abs(bend(t + i * 0.2))).some(
          (k) => k * r.speed * r.speed > tuning.grip * 0.96,
        )
      const hint =
        r.impact > 0.18
          ? 'Penkka!'
          : r.speed < 0.05
            ? 'Paina kaasua'
            : warning
              ? 'Kevennä kaasua'
              : recent
                ? r.marks.endsWith('+')
                  ? 'Lisävauhtia!'
                  : 'Ohi'
                : cue
      return {
        until,
        cue: hint,
        feedback: 'Krs ' + lap + '/' + laps + ' · ' + r.hits + '/' + gates.length + ' porttia',
        action: 'KAASU',
        waiting: false,
        course,
      }
    },
  }
  return game
}
