import test from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../room.js'
import { questions } from '../games/questions.js'

test('twelve seats, duplicate names, stable reconnect, no late join or stale input', () => {
  const r = new Room()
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

for (const bonus of [true, false])
  test(
    'nine active players through the ' + (bonus ? 'full' : 'short') + ' game, points applied exactly once',
    () => {
      const r = new Room()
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
      assert.ok(ps.every((p) => p.score === 1320))
      if (bonus) {
        begin('chorus')
        for (let i = 0; i < 5; i++) {
          for (const p of ps) act(p, 'write', 'Mökki')
          tick()
          next()
        }
        next()
      } else r.host('finish', t)
      tick()
      assert.equal(r.phase, 'final')
      assert.ok(ps.every((p) => p.score === (bonus ? 2070 : 1320)))
      r.host('reset', t)
      assert.equal(r.phase, 'lobby')
      assert.ok(ps.every((p) => p.score === 0))
    },
  )
