import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/cards.js'

const seats = (n) => Array.from({ length: n }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
function submit(game, id, action, value, now = 0) {
  game.input(id, { type: 'act', action, value: String(value) }, now)
}

test('Sleigh Mail keeps hands secret, votes anonymous and rejects repeat and self votes', () => {
  const players = seats(3)
  const game = create(players, 0)
  const hands = players.map((p) => game.view(p.id).hand)
  submit(game, 'P1', 'play', '-1')
  submit(game, 'P1', 'play', '4')
  assert.equal(game.view(null).count, 0)
  submit(game, 'P1', 'play', 0)
  submit(game, 'P1', 'play', 1)
  assert.equal(game.view('P1').reply, hands[0][0])
  assert.ok(!JSON.stringify(game.view(null)).includes(hands[0][0]))
  assert.ok(!JSON.stringify(game.view('P2')).includes(hands[0][0]))
  submit(game, 'P2', 'play', 0)
  submit(game, 'P3', 'play', 0)
  game.tick(1)
  const { entries } = game.view(null)
  assert.deepEqual([...entries].sort(), hands.map((h) => h[0]).sort())
  assert.equal(game.view(null).mine, undefined)
  const mine = players.map((p) => game.view(p.id).mine)
  submit(game, 'P1', 'vote', mine[0])
  assert.equal(game.view('P1').voted, -1)
  submit(game, 'P1', 'vote', mine[1])
  submit(game, 'P1', 'vote', mine[2])
  submit(game, 'P2', 'vote', mine[0])
  submit(game, 'P3', 'vote', mine[0])
  game.tick(2)
  assert.equal(game.view('P1').points, 200)
  assert.equal(game.view('P2').points, 120)
  assert.equal(game.view('P3').points, 0)
  assert.equal(game.view(null).phase, 'reveal')
  game.tick(3)
  assert.equal(game.view('P1').total, 200)
})

test('Sleigh Mail deals four full rounds to twelve seats without repeating a posted reply', () => {
  const players = seats(12)
  const game = create(players, 0)
  const posted = new Set()
  for (let round = 1; round <= 4; round++) {
    const hands = players.flatMap((p) => game.view(p.id).hand)
    assert.equal(new Set(hands).size, 48)
    assert.ok(hands.every((t) => !posted.has(t)))
    players.forEach((p) => submit(game, p.id, 'play', 1))
    game.tick(1)
    game.view(null).entries.forEach((t) => posted.add(t))
    players.forEach((p) => submit(game, p.id, 'vote', (game.view(p.id).mine + 1) % 12))
    game.tick(2)
    assert.equal(game.view('P12').total, round * 80)
    game.advance(3)
  }
  assert.equal(game.result.P1, 320)
})

test('Sleigh Mail supports solo play, idle rounds and late input', () => {
  const game = create(seats(1), 0)
  submit(game, 'P1', 'play', 0)
  game.tick(1)
  assert.equal(game.view(null).entries.length, 2)
  submit(game, 'P1', 'vote', 1 - game.view('P1').mine)
  game.tick(2)
  game.advance(3)
  submit(game, 'P1', 'play', 0, game.view(null).until)
  for (let step = 0; step < 6; step++) game.tick(game.view(null).until)
  assert.deepEqual(game.result, { P1: 120 })
})
