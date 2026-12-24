import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/winter/jump.js'

const roster = (n) => Array.from({ length: n }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
const tap = { type: 'act', action: 'primary' }
const lean = (x) => ({ type: 'move', x, y: 0 })

test('jump schedules pairs once each, including a final singleton and absent players', () => {
  for (let count = 1; count <= 12; count++) {
    const players = roster(count)
    const game = create(players, 1000)
    players[0].online = false
    const order = []
    let time = 1000
    for (let i = 0; i < Math.ceil(count / 2); i++) {
      const { skiers, until, heat } = game.view(null)
      assert.equal(heat, i + 1)
      assert.equal(until, time + 10500)
      order.push(...skiers.map((p) => p.id))
      for (const { id } of players) {
        const phone = game.view(id)
        assert.equal(phone.until, until)
        assert.equal(phone.waiting, !skiers.some((p) => p.id === id))
      }
      time = until
      game.tick(time, 0.1)
    }
    assert.deepEqual(
      order,
      players.map((p) => p.id),
    )
    assert.deepEqual(Object.values(game.result), Array(count).fill(0))
  }
})

test('green takeoff, right lean, and a timed landing earn the full score in every heat', () => {
  const players = roster(9)
  const game = create(players, 0)
  for (let start = 0; start < 52500; start += 10500) {
    game.tick(start + 3000)
    for (const { id } of game.view(null).skiers) {
      assert.equal(game.view(id).cue, 'JUMP now!')
      game.input(id, tap)
      game.input(id, lean(1))
      assert.equal(game.view(id).action, '')
    }
    game.tick(start + 6850)
    for (const { id } of game.view(null).skiers) {
      assert.equal(game.view(id).cue, 'LAND now!')
      assert.equal(game.view(id).action, 'LAND')
      game.input(id, tap)
    }
    game.tick(start + 8000)
    for (const p of game.view(null).skiers) {
      assert.equal(p.points, 350)
      assert.equal(p.style, 50)
      assert.equal(game.view(p.id).waiting, true)
    }
    game.tick(start + 10500)
  }
  assert.deepEqual(Object.values(game.result), Array(9).fill(350))
})

test('early takeoff and leaning back cost distance, failed landings lose style', () => {
  function attempt(jump, angle, step) {
    const game = create(roster(1), 0)
    game.input('P1', tap, jump)
    game.input('P1', lean(angle), 3150)
    for (let t = 3200; t < 9000; t += step) game.tick(t, step / 1000)
    const skier = game.view(null).skiers[0]
    game.advance()
    assert.equal(game.result.P1, skier.points)
    return skier
  }
  const best = attempt(3000, 1, 16)
  assert.equal(best.style, 0)
  assert.equal(best.points, 300)
  assert.equal(best.metres, attempt(3000, 1, 100).metres)
  assert.ok(best.metres > attempt(1500, 1, 50).metres)
  assert.ok(best.metres > attempt(3000, 0, 50).metres)
  assert.ok(attempt(3000, 0, 50).metres > attempt(3000, -1, 50).metres)
})

test('jump ignores invalid, repeated, offline and queued inputs and honors host skips', () => {
  const players = roster(3)
  const game = create(players, 0)
  game.input('P2', lean(Infinity), 100)
  game.input('P3', tap, 2000)
  game.input('P1', tap, 2200)
  game.input('P1', tap, 3000)
  game.input('P1', lean(1), 3400)
  players[0].online = false
  game.tick(3600)
  const [a, b] = game.view(null).skiers
  assert.ok(a.quality < 1)
  assert.equal(a.lean, 0)
  assert.equal(b.lean, 0)
  game.advance()
  assert.equal(game.view(null).skiers[0].jumped, false)
  game.advance()
  game.tick(100000)
  assert.deepEqual(game.result, { P1: 0, P2: 0, P3: 0 })
})
