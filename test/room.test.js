import test from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../room.js'
import { questions } from '../games/questions.js'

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
      assert.ok(ps.every((p) => p.score === 1000))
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
    assert.ok(ps.every((p) => p.score === (social ? 1070 : 1000)))
    r.host('reset', t)
    assert.equal(r.phase, 'lobby')
    assert.ok(ps.every((p) => p.score === 0))
  })
}
