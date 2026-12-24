// Two skiers share the hill. World units are logical TV pixels and seconds.
const HEAT_MS = 10500
const LIP = 3.3
const GREEN = 2.25
const LAND_WINDOW = 0.88
const GRACE = 0.13
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const rounded = (x) => Math.round(x * 100) / 100
const slope = (d) => 211 + 46 * (1 - Math.cos(Math.PI * Math.min(1, d / 510)))
const height = (quality, t) => 180 - (23 + 33 * quality) * t + 23 * t * t
const speed = (p) => 89 + 24 * p.quality + 24 * p.lean

// Find contact with the curved hill under the current lean. Re-evaluate when a
// new tilt arrives. This avoids changing the jump length with server tick rate.
function predict(p) {
  let lo = p.flight
  let hi = 4
  const vx = speed(p)
  for (let i = 0; i < 13; i++) {
    const mid = (lo + hi) / 2
    const d = p.d + vx * (mid - p.flight)
    if (height(p.quality, mid) < slope(d)) lo = mid
    else hi = mid
  }
  p.contact = hi
}

function simulate(p, t) {
  if (t <= LIP || p.done) return
  const flight = Math.min(t - LIP, p.contact)
  p.d += (flight - p.flight) * speed(p)
  p.flight = flight
  if (t < LIP + p.contact + GRACE) return
  p.done = true
  p.metres = Math.round((p.d / 3.5) * 10) / 10
  const timing = p.landing ?? Infinity
  p.style = timing <= 0.48 ? 50 : timing <= LAND_WINDOW ? 35 : timing <= 1.15 ? 15 : 0
  p.points = p.jump || p.landing !== null ? Math.min(350, Math.round(p.metres * 2) + p.style) : 0
}

function run(p, t) {
  if (t < LIP) {
    if (p.jump) return p.quality === 1 ? 'Perfect takeoff!' : p.jump < GREEN ? 'Early jump' : 'Good jump!'
    return t >= GREEN ? 'JUMP now!' : 'Jump on green'
  }
  if (p.done) return p.style === 50 ? 'Perfect landing!' : p.style > 0 ? 'Landed!' : 'Tumble!'
  if (p.landing !== null) return p.landing <= LAND_WINDOW ? 'Skis ready!' : 'Early landing'
  if (LIP + p.contact - t <= LAND_WINDOW) return 'LAND now!'
  if (LIP + p.contact - t <= 1.35) return 'Land on green'
  return p.lean >= 0.8 ? 'Hold right' : 'Lean right'
}

export function create(players, now) {
  const heats = Math.ceil(players.length / 2)
  const scores = Object.fromEntries(players.map((p) => [p.id, 0]))
  let heat = 0
  let current = now
  let start,
    until,
    active,
    result = null

  function begin(time) {
    start = time
    until = time + HEAT_MS
    active = players.slice(heat * 2, heat * 2 + 2).map((player) => {
      const p = { player, quality: 0, lean: 0, jump: null, landing: null, d: 0, flight: 0, done: false }
      predict(p)
      return p
    })
  }
  function advance(time = current) {
    if (result) return
    current = time
    for (const p of active) {
      simulate(p, (time - start) / 1000)
      scores[p.player.id] = p.points ?? 0
    }
    if (heat + 1 >= heats) result = scores
    else {
      heat++
      begin(time)
    }
  }
  function tick(time) {
    if (result) return
    current = time
    if (time >= until) return advance(time)
    for (const p of active) {
      simulate(p, (time - start) / 1000)
      if (!p.player.online && !p.done && p.landing === null && p.lean !== 0) {
        p.lean = 0
        predict(p)
      }
    }
  }
  function input(id, msg, time = current) {
    const p = active.find((s) => s.player.id === id)
    if (result || !p || time < start || time >= until || p.done) return
    current = time
    const t = (time - start) / 1000
    simulate(p, t)
    if (p.done || p.landing !== null) return
    if (msg.type === 'move' && Number.isFinite(msg.x) && p.flight < p.contact) {
      const lean = p.player.online ? clamp(msg.x, -1, 1) : 0
      if (p.lean !== lean) {
        p.lean = lean
        predict(p)
      }
    }
    if (!p.player.online || msg.type !== 'act' || msg.action !== 'primary') return
    if (t >= 0.5 && t < LIP && p.jump === null) {
      p.jump = t
      p.quality = clamp(1.13 - Math.abs(t - 3) * 0.66, 0.1, 1)
      predict(p)
    } else if (t >= LIP + 0.6) {
      p.landing = LIP + p.contact - t
    }
  }
  function view(id, time = current) {
    const t = Math.max(0, (time - start) / 1000)
    if (id === null) {
      return {
        until,
        heat: heat + 1,
        heats,
        t: rounded(t),
        next: players.slice(heat * 2 + 2, heat * 2 + 4).map((p) => p.id),
        skiers: active.map((p) => ({
          id: p.player.id,
          cue: run(p, t),
          lean: rounded(p.lean),
          jumped: !!p.jump,
          prepare: p.landing !== null,
          quality: rounded(p.quality),
          distance: rounded(p.d),
          altitude: rounded(slope(p.d) - height(p.quality, p.flight)),
          landing: rounded(t - LIP - p.contact),
          points: p.points,
          style: p.style,
          metres: p.metres ?? Math.floor(p.d / 3.5),
        })),
      }
    }
    const p = active.find((s) => s.player.id === id)
    if (!p) {
      const turn = Math.floor(players.findIndex((player) => player.id === id) / 2)
      const later = turn > heat
      return {
        until,
        cue: later ? (turn === heat + 1 ? 'You’re next!' : 'Watch the hill') : 'Jump complete',
        feedback: later ? 'Your heat · ' + (turn + 1) + ' / ' + heats : '+' + scores[id] + ' points',
        waiting: true,
        action: '',
      }
    }
    const feedback = p.done
      ? p.metres + ' m · +' + p.points + ' points'
      : t < LIP
        ? p.jump
          ? 'Lean right next'
          : 'Aim for the ramp edge'
        : p.landing !== null
          ? 'Watch the TV'
          : Math.floor(p.d / 3.5) + ' m · Land on green'
    const action = t < LIP ? (p.jump ? '' : 'JUMP') : p.done || p.landing !== null ? '' : 'LAND'
    return { until, cue: run(p, t), feedback, action, waiting: p.done }
  }

  begin(now)
  return {
    tick,
    input,
    view,
    advance,
    get result() {
      return result
    },
  }
}
