import { physics, timing } from './jump/config.js'
import { athlete, release, step } from './jump/physics.js'
import { clamp } from './jump/flight.js'
import { score, telemetry } from './jump/scoring.js'

const stepMs = physics.dt * 1000
const gate = (phase) => ['WaitingForPlayer', 'ControllerCalibration', 'ReadyAtGate'].includes(phase)

function cue(s) {
  switch (s.phase) {
    case 'Inrun':
      return s.green ? 'Irrota nyt!' : 'Odota vihreää'
    case 'TakeoffExtension':
      return s.timing > physics.takeoff.duration + physics.takeoff.cueLead ? 'Liian aikaisin' : 'Ponnistus'
    case 'Airborne':
      return 'Tasapaino'
    case 'LandingPreparation':
      return 'Valmistaudu alastuloon'
    case 'GroundContact':
      return 'Alastulo'
    case 'Crash':
      return 'Kaatuminen'
    case 'Outrun':
      return 'Pystyssä!'
    case 'Results':
      return 'Hypyn tulos'
    case 'NextPlayer':
      return 'Seuraava hyppääjä'
    default:
      return 'Aloita painamalla'
  }
}

export function create(players, now) {
  let index = 0,
    current = now,
    result = null
  let s, entered, start, until, frames, lastSeq, poseTime
  const results = []
  const history = []
  function begin() {
    s = athlete()
    entered = current
    until = current + timing.gate
    start = null
    frames = 0
    lastSeq = -1
    poseTime = -Infinity
    history.length = 0
  }

  function record() {
    // Host advance during compression still scores the actual impact.
    while (s.phase === 'GroundContact') step(s)
    results.push(score(players[index].id, s))
    results.sort((a, b) => b.points - a.points || b.metres - a.metres)
    s.phase = 'Results'
    until = current + (index + 1 === players.length ? timing.leaderboard : timing.result)
  }

  function next() {
    if (index + 1 === players.length) result = Object.fromEntries(results.map((r) => [r.id, r.points]))
    else {
      index++
      begin()
    }
  }

  function simulate() {
    if (start === null) return
    const target = Math.floor((Math.min(current, until) - start) / stepMs + 1e-7)
    // Anchor substeps to elapsed host time so network and display rates
    // cannot affect takeoff energy, surface crossings or posture decay.
    while (frames < target && s.phase !== 'Results') {
      if (!players[index].online || start + frames * stepMs - poseTime > timing.stale)
        s.inputPitch = s.inputRoll = 0
      if (s.phase === 'Inrun') {
        history.push({ ...s })
        if (history.length > Math.ceil(timing.maxLatency / stepMs)) history.shift()
      }
      step(s)
      frames++
    }
  }

  function tick(time) {
    if (result) return
    current = Math.max(current, time)
    if (s.phase === 'NextPlayer') {
      if (current >= until) next()
      return
    }
    if (s.phase === 'Results') {
      if (current >= until) {
        if (index + 1 === players.length) next()
        else {
          s.phase = 'NextPlayer'
          until = current + timing.next
        }
      }
      return
    }
    if (gate(s.phase)) {
      if (current - entered >= timing.ready) s.phase = 'ReadyAtGate'
      else if (current - entered >= timing.calibration) s.phase = 'ControllerCalibration'
    } else simulate()
    if (s.phase === 'Results' || current >= until) record()
  }

  function advance(time = current) {
    if (result) return
    current = Math.max(current, time)
    if (!['Results', 'NextPlayer'].includes(s.phase)) {
      simulate()
      record()
    }
    next()
  }

  function input(id, msg, time = current) {
    if (result || players[index].id !== id || !players[index].online || time < current || time >= until)
      return
    if (msg.type !== 'act' || !['press', 'release', 'pose'].includes(msg.action)) return
    if (
      !Number.isSafeInteger(msg.seq) ||
      msg.seq <= lastSeq ||
      !Number.isFinite(msg.at) ||
      msg.at < time - timing.stale ||
      msg.at > time + timing.stale
    )
      return
    if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return
    if (['Results', 'NextPlayer', 'Crash', 'Outrun', 'GroundContact'].includes(s.phase)) return
    tick(time)
    if (s.phase === 'Results') return
    lastSeq = msg.seq
    const latency = Math.max(0, time - msg.at)
    if (msg.action === 'press') {
      if (!gate(s.phase)) return
      s.phase = 'Inrun'
      start = current
      until = start + timing.jump
    } else if (msg.action === 'release') {
      if (s.phase !== 'Inrun') return
      // Replay only the recent supported stroke. Once airborne, no event
      // may create a ground impulse, even with a backdated timestamp.
      const rewind = Math.min(history.length, Math.round(Math.min(latency, timing.maxLatency) / stepMs))
      if (rewind) {
        s = history[history.length - rewind]
        frames -= rewind
      }
      release(s)
      history.length = 0
    }
    poseTime = current
    s.inputRoll = clamp(msg.x, -1, 1)
    s.inputPitch = clamp(msg.y, -1, 1)
    s.latency = latency
    simulate()
  }

  function view(id) {
    const active = players[index].id
    const next = players[index + 1]?.id ?? null
    const ownResult = results.find((r) => r.id === id) ?? null
    // Spectators use the turn and results only. Keeping their view stable
    // between phase changes also lets the socket skip redundant frames.
    const waiting = id !== null && (id !== active || !!ownResult)
    const state = {
      id: active,
      turn: index + 1,
      total: players.length,
      next,
      until,
      phase: s.phase,
      cue: cue(s),
      feedback: !waiting && s.flight ? s.distance.toFixed(1).replace('.', ',') + ' m' : 'Katso mäkeä',
      athlete: waiting ? undefined : telemetry(s),
      results: [...results],
    }
    if (id === null) return state
    return {
      ...state,
      waiting,
      ownResult,
      cue: ownResult ? 'Hyppy ohi' : id === next ? 'Olet seuraavana' : waiting ? 'Katso mäkeä' : state.cue,
      action: waiting ? '' : gate(s.phase) ? 'PIDÄ' : s.phase === 'Inrun' ? 'IRROTA' : '',
    }
  }

  begin()
  return {
    tick,
    input,
    advance,
    view,
    get result() {
      return result
    },
  }
}
