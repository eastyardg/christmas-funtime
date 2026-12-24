import test from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../room.js'
import { questions } from '../games/questions.js'

test('a late disconnect after a lobby kick cannot stop or unready the new seat owner', () => {
  const room = new Room()
  const old = room.join('Poistettu').player
  room.host('remove', 0, old.id)
  const player = room.join('Uusi').player
  assert.equal(player.id, old.id)
  room.host('next', 0, 'raid', 'single')
  room.host('next', 0)
  room.tick(3000, 0.03)
  room.input(player, { type: 'move', x: 1, y: 0, round: room.round }, 3010)
  room.disconnect(old, 3020)
  assert.equal(room.lastMove.get(player.id), 3010)
  room.host('next', 3030)
  room.input(player, { type: 'act', action: 'ready', round: room.round }, 3040)
  room.disconnect(old, 3050)
  assert.ok(room.ready.has(player.id))
})

test('twelve-player controller snapshots stay self-contained without repeating the roster at 30 Hz', () => {
  const room = new Room()
  const seats = Array.from({ length: 12 }, (_, i) => room.join('Pelaaja ' + i))
  const { player, token } = seats[0]
  for (const game of ['raid', 'quiz', 'cards', 'chorus', 'scooter', 'jump', 'bob']) {
    room.host('next', 0, game, 'single')
    room.host('next', 0)
    room.tick(3000, 0.03)
    room.disconnect(player, 3010)
    const phone = room.view(room.join(null, token).player, 3020)
    assert.equal(phone.me, player)
    assert.ok(phone.data)
    assert.equal(phone.players, undefined)
    assert.equal(room.view(null, 3020).players.length, 12)
    if (game === 'jump') {
      const waiting = room.view(seats[1].player, 3020)
      assert.equal(waiting.players.find((p) => p.id === waiting.data.id).name, player.name)
      room.host('next', 3030)
      assert.ok(room.view(player, 3030).players)
    }
    room.host('reset', 4000)
    assert.equal(room.view(player, 4000).players.length, 12)
  }
})

test('twelve seats, duplicate names, stable reconnect, no late join or stale input', () => {
  const r = new Room(() => 0)
  const { player, token } = r.join('Åke')
  for (let i = 1; i < 12; i++) assert.equal(r.join('Åke').player.id, 'P' + (i + 1))
  assert.ok(r.join('Extra').error)
  r.disconnect(player, 0)
  assert.equal(r.join(null, token).player, player)
  assert.equal(r.players.length, 12)
  r.remove(r.players.at(-1))
  assert.equal(r.join('Åsa').player.id, 'P12')
  r.host('next', 0)
  r.host('next', 0)
  r.host('next', 0)
  r.tick(3000, 0.03)
  const x = () => r.view(null, 3000).data.runners[0].x
  const start = x()
  const msg = { type: 'move', x: 1, y: 0, round: r.round }
  r.input(player, { ...msg, round: r.round - 1 }, 3000)
  r.tick(3100, 0.07)
  assert.equal(x(), start)
  r.input(player, msg, 3100)
  r.tick(3150, 0.05)
  assert.ok(x() > start)
  const after = x()
  r.tick(3501, 0.05)
  assert.equal(x(), after)
  r.disconnect(player, 3502)
  assert.ok(r.join('New person').error)
  assert.equal(r.join(null, token).player, player)
  assert.equal(r.view(player, 3510).me.id, 'P1')
})

test('every valid four-game order is equally likely', () => {
  const counts = new Map()
  // Enumerate all paths through both without-replacement picks and the shuffle.
  for (let path = 0; path < 4 * 3 * 3 * 2 * 4 * 3 * 2; path++) {
    let n = path
    const r = new Room((max) => {
      const i = n % max
      n = Math.floor(n / max)
      return i
    })
    r.join('Sam')
    r.host('next', 0)
    assert.equal(new Set(r.order).size, 4)
    assert.equal(r.order.filter((game) => ['raid', 'quiz', 'cards', 'chorus'].includes(game)).length, 2)
    assert.equal(r.order.filter((game) => ['scooter', 'jump', 'bob'].includes(game)).length, 2)
    const key = r.order.join()
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  assert.equal(counts.size, 6 * 3 * 24)
  assert.ok([...counts.values()].every((count) => count === 4))
})

test('draw order and deadline survive reconnect and reset starts a fresh draw', () => {
  let index = 0
  const r = new Room(() => index)
  r.host('next', 0)
  assert.equal(r.phase, 'lobby')
  const { player, token } = r.join('Player')
  for (const action of ['winter', 'scooter', 'jump', 'bob']) r.host(action, 0)
  assert.equal(r.phase, 'lobby')
  r.host('next', 500)
  const tv = r.view(null, 500)
  assert.equal(tv.phase, 'draw')
  assert.equal(tv.until, 7500)
  assert.equal(tv.game, null)
  assert.deepEqual(tv.order, ['raid', 'quiz', 'scooter', 'jump'])
  r.disconnect(player, 1000)
  r.tick(7499, 0.033)
  assert.equal(r.phase, 'draw')
  r.join(null, token)
  assert.deepEqual(r.view(player, 7499).order, tv.order)
  assert.equal(r.view(player, 7499).until, tv.until)
  r.tick(7500, 0.033)
  assert.equal(r.phase, 'brief')
  assert.equal(r.game, tv.order[0])
  r.host('reset', 8000)
  assert.deepEqual(r.order, [])
  index = 1
  r.host('next', 8100)
  assert.notDeepEqual(r.order, tv.order)
  r.host('reset', 8200)
  r.tick(15100, 0.033)
  assert.equal(r.phase, 'lobby')
  assert.equal(r.game, null)
})

test('early advance starts the first drawn game and cancels the draw timer', () => {
  const picks = [0, 0, 2, 0, 2, 0, 1]
  const r = new Room(() => picks.shift())
  r.join('Sam')
  r.host('next', 0)
  assert.deepEqual(r.order, ['bob', 'raid', 'scooter', 'quiz'])
  r.host('next', 500)
  assert.equal(r.phase, 'brief')
  assert.equal(r.game, 'bob')
  assert.equal(r.view(null, 500).until, undefined)
  r.tick(7000, 0.033)
  assert.equal(r.phase, 'brief')
})

for (const social of [false, true]) {
  const expected = social ? ['cards', 'chorus', 'bob', 'scooter'] : ['raid', 'quiz', 'scooter', 'jump']
  test('nine players finish ' + expected.join(', ') + ' with points applied once', () => {
    const picks = social ? [2, 2, 2, 0, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0]
    const r = new Room(() => picks.shift())
    const ps = Array.from({ length: 9 }, (_, i) => r.join('Guest ' + i).player)
    let t = 1000
    const tick = (ms = 33) => r.tick((t += ms), ms / 1000)
    const next = () => r.host('next', ++t)
    const act = (p, action, value) => r.input(p, { type: 'act', action, value, round: r.round }, t)
    const begin = (game) => {
      next()
      assert.equal(r.phase, 'brief')
      assert.equal(r.game, game)
      next()
      tick(3001)
      assert.equal(r.phase, 'playing')
    }
    next()
    assert.equal(r.phase, 'draw')
    assert.deepEqual(r.order, expected)
    if (!social) {
      begin('raid')
      next()
      assert.equal(r.phase, 'results')
      begin('quiz')
      for (const [i, q] of questions.entries()) {
        if (!q.arena) {
          for (const p of ps) act(p, 'pick', i + ':' + q.correct)
          tick()
        } else {
          for (let j = 0; j < 20; j++) {
            for (const p of ps)
              r.input(
                p,
                { type: 'move', x: q.correct % 2 ? 1 : -1, y: q.correct > 1 ? 1 : -1, round: r.round },
                t,
              )
            tick(100)
          }
          next()
        }
        assert.equal(r.view(null, t).data.counts[q.correct], ps.length)
        next()
      }
      assert.ok(ps.every((p) => p.score === questions.length * 100))
    } else {
      begin('cards')
      for (let i = 0; i < 4; i++) {
        for (const p of ps) act(p, 'play', '0')
        tick()
        const privateViews = ps.map((p) => r.view(p, t).data)
        assert.equal(new Set(privateViews.map((d) => d.mine)).size, 9)
        for (const [j, p] of ps.entries()) act(p, 'vote', String(privateViews[(j + 1) % 9].mine))
        tick()
        next()
      }
      assert.ok(ps.every((p) => p.score === 320))

      begin('chorus')
      for (let i = 0; i < 5; i++) {
        for (const p of ps) act(p, 'write', 'Mökki')
        tick()
        assert.equal(r.view(null, t).data.phase, 'reveal')
        next()
      }
      assert.ok(ps.every((p) => p.score === 1070))
    }
    for (const game of expected.slice(2)) {
      begin(game)
      for (let i = 0; i < 12 && r.phase === 'playing'; i++) next()
      assert.equal(r.phase, 'results')
      r.host('finish', t)
      assert.equal(r.phase, 'results')
    }
    next()
    tick()
    assert.equal(r.phase, 'final')
    assert.ok(ps.every((p) => p.score === (social ? 1070 : questions.length * 100)))
    r.host('reset', t)
    assert.equal(r.phase, 'lobby')
    assert.ok(ps.every((p) => p.score === 0))
  })
}

test('Winter Olympics skips the draw, plays the three sports and records one complete run', () => {
  const r = new Room(() => assert.fail('Unexpected lottery'))
  const start = () => r.host('next', 0, undefined, 'olympics')
  start()
  assert.equal(r.phase, 'lobby')
  const { player } = r.join('Sam')
  for (const mode of ['anything', 'constructor', ['quiz'], null]) {
    r.host('next', 0, undefined, mode)
    assert.equal(r.phase, 'lobby')
  }
  start()
  assert.equal(r.mode, 'olympics')
  assert.deepEqual(r.order, ['scooter', 'jump', 'bob'])
  let t = 0
  const next = () => r.host('next', ++t)
  for (const game of ['scooter', 'jump', 'bob']) {
    assert.equal(r.phase, 'brief')
    assert.equal(r.game, game)
    assert.equal(r.view(player, t).mode, 'olympics')
    next()
    r.tick((t += 3000), 0.03)
    assert.equal(r.phase, 'playing')
    next()
    assert.equal(r.phase, 'results')
    next()
  }
  assert.equal(r.phase, 'final')
  r.host('reset', ++t)
  const lobby = r.view(null, t)
  assert.equal(lobby.mode, null)
  assert.equal(lobby.lastMode, 'olympics')
  assert.equal(lobby.scoreboard.olympics[0].runs, 1)
  assert.equal(lobby.scoreboard.olympics[0].wins, 0)
  assert.deepEqual(lobby.scoreboard.challenge, [])
  assert.deepEqual(lobby.scoreboard.quiz, [])
  assert.equal(r.view(player, t).scoreboard, undefined)
})

test('Snowland Quiz keeps personal bests and tied wins across resets, reconnects and reused seats', () => {
  const r = new Room()
  const { player: a, token } = r.join('Pip')
  const b = r.join('Holly').player
  const tapScore = questions.filter((q) => !q.arena).length * 100
  let t = 0
  const next = () => r.host('next', ++t)
  function quiz(winners) {
    r.host('next', ++t, undefined, 'quiz')
    assert.deepEqual(r.order, ['quiz'])
    assert.equal(r.phase, 'brief')
    next()
    r.tick((t += 3000), 0.03)
    for (const [i, q] of questions.entries()) {
      if (!q.arena)
        for (const p of winners)
          r.input(p, { round: r.round, type: 'act', action: 'pick', value: i + ':' + q.correct }, ++t)
      next()
      next()
    }
    assert.equal(r.phase, 'results')
    next()
    assert.equal(r.phase, 'final')
    r.host('reset', ++t)
    return r.view(null, t).scoreboard.quiz.map((p) => [p.name, p.best, p.runs, p.wins])
  }
  assert.deepEqual(quiz([a]), [
    ['Pip', tapScore, 1, 1],
    ['Holly', 0, 1, 0],
  ])
  r.disconnect(a, ++t)
  assert.equal(r.join(null, token).player, a)
  assert.deepEqual(quiz([b]), [
    ['Pip', tapScore, 2, 1],
    ['Holly', tapScore, 2, 1],
  ])
  assert.deepEqual(quiz([a, b]), [
    ['Pip', tapScore, 3, 2],
    ['Holly', tapScore, 3, 2],
  ])
  r.remove(a)
  const c = r.join('Pip').player
  assert.equal(c.id, a.id)
  assert.deepEqual(quiz([c]), [
    ['Pip', tapScore, 3, 2],
    ['Holly', tapScore, 4, 2],
    ['Pip', tapScore, 1, 1],
  ])
  r.host('next', ++t, undefined, 'olympics')
  next()
  r.tick((t += 3000), 0.03)
  next()
  r.host('reset', ++t)
  const lobby = r.view(null, t)
  assert.equal(lobby.lastMode, 'quiz')
  assert.deepEqual(lobby.scoreboard.olympics, [])
})

test('single games can be replayed and switched without touching ranked scores', () => {
  const r = new Room(() => assert.fail('Unexpected lottery'))
  let t = 0
  const next = () => r.host('next', ++t)
  const choose = (id) => r.host('next', ++t, id, 'single')
  choose('jump')
  assert.equal(r.phase, 'lobby')
  const { player } = r.join('Tester')
  for (const id of [null, undefined, 'winter', 'toString', ['jump'], '']) {
    choose(id)
    assert.equal(r.phase, 'lobby')
  }
  for (const game of ['raid', 'quiz', 'cards', 'chorus', 'bob', 'jump', 'scooter']) {
    choose(game)
    assert.deepEqual(r.order, [game])
    assert.equal(r.view(player, t).mode, 'single')
    assert.equal(r.game, game)
    assert.equal(r.phase, 'brief')
    next()
    r.tick((t += 3000), 0.03)
    assert.equal(r.phase, 'playing')
    if (game === 'quiz')
      r.input(
        player,
        { round: r.round, type: 'act', action: 'pick', value: '0:' + questions[0].correct },
        ++t,
      )
    for (let i = 0; i < 30 && r.phase === 'playing'; i++) next()
    assert.equal(r.phase, 'results')
    if (game === 'quiz') assert.ok(player.score > 0)
    next()
    assert.equal(r.phase, 'brief')
    assert.equal(r.game, game)
    assert.equal(player.score, 0)
    assert.deepEqual(r.points, {})
    r.host('reset', ++t)
    assert.equal(r.phase, 'lobby')
    assert.equal(r.players[0], player)
    assert.deepEqual(r.view(null, t).scoreboard, { challenge: [], olympics: [], quiz: [] })
    assert.equal(r.lastMode, null)
  }
})
