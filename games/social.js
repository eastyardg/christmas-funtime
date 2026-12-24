export function shuffle(items) {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

// Each round owns its private replies. The shared clock applies the points
// once, on entering the reveal, even if the host skips a deadline.
export function match(players, now, { rounds, prompts, begin }) {
  const order = shuffle(prompts)
  const scores = Object.fromEntries(players.map((p) => [p.id, 0]))
  const online = () => players.filter((p) => p.online)
  let index = 0
  let turn = begin(now)

  const game = {
    result: null,
    tick(time) {
      if (game.result || turn.until === null) return
      const active = online()
      if (time >= turn.until || (active.length && turn.complete(active))) {
        game.advance(time)
      }
    },
    input(id, msg, time) {
      if (game.result || turn.until === null || time >= turn.until || turn.phase === 'reveal') return
      if (msg.type !== 'act' || msg.action !== turn.phase || typeof msg.value !== 'string') return
      if (!players.some((p) => p.id === id && p.online)) return
      turn.submit(id, msg.value)
    },
    judge(msg) {
      if (!game.result && turn.phase === 'judge' && msg.turn === index + 1) turn.judge(msg)
    },
    advance(time) {
      if (game.result) return
      if (turn.phase === 'reveal') {
        if (index + 1 === rounds) game.result = scores
        else {
          index++
          turn = begin(time)
        }
        return
      }
      turn.advance(time)
      if (turn.phase === 'reveal') {
        for (const p of players) scores[p.id] += turn.points[p.id] ?? 0
      }
    },
    view(id) {
      const common = {
        round: index + 1,
        rounds,
        phase: turn.phase,
        prompt: order[index],
        until: turn.until,
      }
      if (id !== null && !Object.hasOwn(scores, id)) return { ...common, spectator: true }
      if (id !== null && turn.phase === 'reveal') {
        return { ...common, points: turn.points[id] ?? 0, total: scores[id], ...turn.personal(id) }
      }
      return { ...common, ...turn.view(id) }
    },
  }
  return game
}
