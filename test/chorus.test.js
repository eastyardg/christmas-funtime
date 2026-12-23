import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/chorus.js'

const seats = (n) => Array.from({ length: n }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
function write(game, i, value, now = 0) {
  game.input('P' + i, { type: 'act', action: 'write', value }, now)
}

test('Snow Chorus hides text and merges case, spaces, Nordic letters and punctuation', () => {
  const game = create(seats(6), 0)
  write(game, 1, 'JÄÄ TELÖ')
  write(game, 1, 'overwrite')
  assert.equal(game.view('P1').reply, 'JÄÄ TELÖ')
  assert.equal(game.view('P2').reply, undefined)
  assert.equal(game.view(null).count, 1)
  assert.ok(!JSON.stringify(game.view(null)).includes('JÄÄ'))
  write(game, 2, '  jäätelö! ')
  write(game, 3, 'jäätelo\u0308')
  write(game, 4, 'kiwi')
  write(game, 5, 'KIWI')
  write(game, 6, 'ice cream')
  game.tick(1)
  assert.deepEqual(
    game.view(null).groups.map((g) => g.points),
    [100, 40, 0],
  )
  assert.equal(game.view('P2').matches, 3)
  assert.equal(game.view('P6').points, 0)
})

test('Snow Chorus awards ties and a bonus for perfect unison, then adds exactly five rounds', () => {
  const players = seats(4)
  const game = create(players, 0)
  const seen = new Set()
  for (let round = 1; round <= 5; round++) {
    seen.add(game.view(null).prompt)
    players.forEach((p, i) => write(game, i + 1, round === 1 && i > 1 ? 'bells' : 'snow'))
    game.tick(1)
    assert.equal(game.view('P1').points, round === 1 ? 100 : 150)
    assert.equal(game.view('P4').points, round === 1 ? 100 : 150)
    game.advance(2)
  }
  assert.equal(seen.size, 5)
  assert.deepEqual(game.result, { P1: 700, P2: 700, P3: 700, P4: 700 })
})

test('Snow Chorus skips disconnected players, ignores invalid answers and closes at the deadline', () => {
  const players = seats(3)
  players[2].online = false
  const game = create(players, 0)
  for (const bad of [null, 3, ' ', '...', '\u202e', 'x'.repeat(25)]) write(game, 1, bad)
  write(game, 3, 'milk')
  write(game, 2, 'milk', game.view(null).until)
  assert.equal(game.view(null).count, 0)
  write(game, 1, 'milk')
  write(game, 2, 'milk')
  game.tick(2)
  assert.equal(game.view('P1').points, 100)
  game.advance(3)
  game.tick(game.view(null).until)
  assert.deepEqual(game.view(null).groups, [])
  assert.equal(game.view('P1').total, 100)
})
