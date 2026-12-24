// Track distance is measured in seconds at cruising speed. All heats share
// one course and an automatic throttle. Each clean gate earns a short boost.
const lapLength = 12
const laps = 2
const firstLap = [-0.46, 0.53, 0.37, -0.55, 0.52].map((x, i) => ({ at: 2 + 2.1 * i, x }))
const gates = [...firstLap, ...firstLap.map(({ at, x }) => ({ at: at + lapLength, x }))]
const radius = 0.35
const finish = lapLength * laps
const heatMs = 25100
const round = (x) => Math.round(x * 1000) / 1000

export function create(players, now) {
  // Fill the lanes evenly, so nine riders play three groups of three.
  const heats = Math.ceil(players.length / 4)
  const scores = Object.fromEntries(players.map((p) => [p.id, 0]))
  const heatFor = new Map(players.map((p, i) => [p.id, Math.floor((i * heats) / players.length)]))
  let heat = -1,
    started,
    until,
    elapsed,
    racers

  function start(time) {
    heat++
    started = time
    until = time + heatMs
    elapsed = 0
    racers = players
      .filter((p) => heatFor.get(p.id) === heat)
      .map((player) => ({
        player,
        x: 0,
        steer: 0,
        v: 0,
        boost: 0,
        lead: 0,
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

  function ride(r, previous, dt) {
    if (r.done) return
    const { id, online } = r.player
    if (!online) r.steer = r.v = 0
    const oldX = r.x
    // A little lateral inertia, integrated analytically for consistent turns.
    const target = 1.43 * r.steer
    const decay = Math.exp(-dt / 0.11)
    r.x += target * dt + (r.v - target) * 0.11 * (1 - decay)
    r.v = target + (r.v - target) * decay
    if (Math.abs(r.x) > 0.88) {
      r.x = Math.sign(r.x) * 0.88
      r.v = 0
    }

    const before = previous + r.lead
    const gain = Math.min(r.boost, (elapsed - previous) * 0.25)
    r.boost -= gain
    r.lead += gain
    const distance = elapsed + r.lead
    while (r.marks.length < gates.length && distance >= gates[r.marks.length].at) {
      const gate = gates[r.marks.length]
      const cross = (gate.at - before) / (distance - before)
      const x = oldX + (r.x - oldX) * cross
      const hit = online && Math.abs(x - gate.x) <= radius
      r.marks += hit ? '+' : '-'
      r.lastGate = previous + (elapsed - previous) * cross
      if (hit) {
        scores[id] += 30
        r.hits++
        r.boost += 0.2
      }
    }
    if (distance >= finish) {
      r.done = true
      r.v = 0
      if (online) scores[id] += 50
    }
  }

  const game = {
    result: null,
    tick(time, dt) {
      if (game.result) return
      const previous = elapsed
      elapsed = Math.max(previous, (Math.min(until, time) - started) / 1000)
      for (const r of racers) ride(r, previous, Math.max(0, Math.min(0.1, dt, elapsed - previous)))
      if (time >= until) advance(time)
    },
    input(id, msg, time) {
      if (game.result || time < started || time >= until || msg.type !== 'move' || !Number.isFinite(msg.x))
        return
      const r = racers.find((r) => r.player.id === id)
      if (r?.player.online && !r.done) r.steer = Math.max(-1, Math.min(1, msg.x))
    },
    advance,
    view(id) {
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
            lead: round(r.lead),
            lap: elapsed + r.lead >= lapLength ? 2 : 1,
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
          cue: waiting ? 'Race in heat ' + (turn + 1) : 'Race complete',
          feedback: waiting ? 'Heat ' + (heat + 1) + ' of ' + heats : (scores[id] || 0) + ' points',
        }
      }
      const gate = gates[r.marks.length]
      const offset = gate ? gate.x - r.x : 0
      const cue = !gate
        ? 'Finish straight!'
        : Math.abs(offset) < radius * 0.75
          ? 'Hold your line'
          : offset < 0
            ? 'Steer left'
            : 'Steer right'
      const lap = elapsed + r.lead >= lapLength ? 2 : 1
      const note =
        elapsed - r.lastGate < 0.75
          ? r.marks.endsWith('+')
            ? 'Boost!'
            : 'Missed'
          : 'Lap ' + lap + '/' + laps
      // The phone camera follows its own rider, including any speed boosts.
      // Send only the visible stretch, without the other lanes or riders.
      const t = round(elapsed + r.lead)
      const course = {
        t,
        x: round(r.x),
        v: round(r.v),
        marks: r.marks,
        lap,
        laps,
        lapLength,
        boosting: r.boost > 0,
        recent: elapsed - r.lastGate < 0.8,
        finish,
        radius,
        gates: gates.filter((g) => g.at >= t - 0.5 && g.at <= t + 4.2),
      }
      return {
        until,
        cue,
        feedback: r.hits + '/' + gates.length + ' gates · ' + note,
        action: '',
        waiting: false,
        course,
      }
    },
  }
  return game
}
