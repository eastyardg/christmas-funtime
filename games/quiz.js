import { questions } from './questions.js'

const TAP_SECONDS = 16
const ARENA_SECONDS = 20
const REVEAL_MS = 5_000
const POINTS = 100
const SPEED = 430

// Positions refer to sprite centres in the 1760 x 610 TV playfield.
function corner(x, y) {
  if ((x > 655 && x < 1105) || (y > 264 && y < 346)) return null
  return (x < 880 ? 0 : 1) + (y < 305 ? 0 : 2)
}

function spawn(index, count) {
  const columns = Math.min(4, count)
  const x = 880 + ((index % columns) - (columns - 1) / 2) * 96
  const y = 305 + (Math.floor(index / columns) - (Math.ceil(count / columns) - 1) / 2) * 110
  return { x, y, dx: 0, dy: 0, choice: null }
}

export function create(players, now) {
  const scores = Object.fromEntries(players.map((p) => [p.id, 0]))
  const states = new Map()
  let index = 0
  let question, until, reveal, counts
  let result = null

  function begin(time) {
    question = questions[index]
    reveal = false
    const seconds = question.arena ? ARENA_SECONDS : (question.seconds ?? TAP_SECONDS)
    until = time + seconds * 1000
    players.forEach((p, i) => states.set(p.id, spawn(i, players.length)))
  }

  function advance(time) {
    if (result) return
    if (!reveal) {
      reveal = true
      until = time + REVEAL_MS
      counts = [0, 0, 0, 0]
      for (const [id, state] of states) {
        if (state.choice !== null) counts[state.choice]++
        if (state.choice === question.correct) scores[id] += POINTS
      }
    } else if (index + 1 === questions.length) {
      result = { ...scores }
    } else {
      index++
      begin(time)
    }
  }

  function tick(time, dt) {
    if (result) return
    if (time >= until) return advance(time)
    if (reveal) return

    if (!question.arena) {
      const connected = players.filter((p) => p.online)
      if (connected.length && connected.every((p) => states.get(p.id).choice !== null)) advance(time)
      return
    }
    const distance = SPEED * Math.min(dt, 0.1)
    for (const player of players) {
      const p = states.get(player.id)
      if (!player.online) p.dx = p.dy = 0
      p.x = Math.min(1700, Math.max(60, p.x + p.dx * distance))
      p.y = Math.min(490, Math.max(148, p.y + p.dy * distance))
      p.choice = corner(Math.round(p.x), Math.round(p.y))
    }
  }

  function input(id, msg, time) {
    const p = states.get(id)
    if (!p || result || reveal || time >= until) return
    if (!players.find((v) => v.id === id)?.online) {
      p.dx = p.dy = 0
      return
    }
    if (question.arena) {
      if (msg.type !== 'move' || !Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return
      const length = Math.max(1, Math.hypot(msg.x, msg.y))
      p.dx = msg.x / length
      p.dy = msg.y / length
    } else if (msg.type === 'act' && msg.action === 'pick' && p.choice === null) {
      // Include the question number so a delayed answer can't lock in the next choice.
      const pick = question.choices.findIndex((_, i) => msg.value === index + ':' + i)
      if (pick !== -1) p.choice = pick
    }
  }

  function view(id) {
    const data = {
      index,
      total: questions.length,
      until,
      arena: !!question.arena,
      prompt: question.prompt,
      choices: question.choices,
      reveal,
      points: POINTS,
    }
    if (question.picture) data.picture = question.picture
    if (reveal) {
      data.correct = question.correct
      if (question.explanation) data.explanation = question.explanation
    }
    if (id !== null) {
      data.choice = states.get(id)?.choice ?? null
      return data
    }
    if (reveal) data.counts = counts
    const active = players.filter((p) => p.online)
    data.online = active.length
    data.ready = active.filter((p) => states.get(p.id).choice !== null).length
    if (question.arena) {
      data.actors = players.map((p) => {
        const { x, y, dx, dy, choice } = states.get(p.id)
        return {
          id: p.id,
          x: Math.round(x),
          y: Math.round(y),
          choice,
          moving: !reveal && p.online && (dx !== 0 || dy !== 0),
        }
      })
    }
    return data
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
