import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/winter/bob.js'

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
const steer = (g, id, x) => g.input(id, { type: 'move', x, y: 0 })

test('bobsleigh crews are balanced, contiguous and equally rewarded at each table size', () => {
  for (let n = 1; n <= 12; n++) {
    const players = people(n)
    const game = create(players, 1000)
    const { teams, until } = game.view(null)
    const seats = teams.map((t) => t.ids.length)
    assert.deepEqual(
      teams.flatMap((t) => t.ids),
      players.map((p) => p.id),
    )
    assert.ok(Math.max(...seats) <= 4 && Math.max(...seats) - Math.min(...seats) <= 1)
    for (const p of players) {
      const view = game.view(p.id)
      assert.equal(view.until, until)
      assert.equal(view.waiting, false)
      assert.equal(view.action, '')
      assert.ok(view.cue.includes(teams.find((t) => t.ids.includes(p.id)).name))
    }
    for (let i = 1; i <= 1800 && !game.result; i++) game.tick(1000 + (i * 1000) / 30, 1 / 30)
    assert.equal(Object.keys(game.result).length, n)
    assert.equal(new Set(Object.values(game.result)).size, 1)
  }
})

test('opposing teammates cancel out, disconnected riders do not steer, and invalid input is ignored', () => {
  const players = people(4)
  const game = create(players, 0)
  steer(game, 'P1', 1)
  steer(game, 'P2', -1)
  steer(game, 'P4', NaN)
  steer(game, 'P17', 0.6)
  game.tick(100, 0.1)
  assert.equal(game.view(null).teams[0].x, 0)
  assert.equal(game.view(null).teams[1].x, 0)
  players[1].online = false
  game.tick(200, 0.1)
  assert.ok(game.view(null).teams[0].x > 0)
  game.advance()
  assert.equal(game.result.P1, game.result.P2)
  const scores = { ...game.result }
  game.tick(90000, 0.1)
  assert.deepEqual(game.result, scores)
})

test('following steering cues hits nine boosts, finishes ahead, and awards one shared crew score', () => {
  const game = create(people(9), 0)
  let finishedView
  for (let frame = 1; frame <= 1800 && !game.result; frame++) {
    if (frame % 6 === 0) {
      const [drivers, , wallRiders] = game.view(null).teams
      drivers.ids.forEach((id) => steer(game, id, drivers.cue))
      wallRiders.ids.forEach((id) => steer(game, id, 1))
    }
    game.tick((frame * 1000) / 30, 1 / 30)
    if (!finishedView && game.view('P1').waiting) finishedView = game.view('P1')
  }
  const [fast, coast, slow] = game.view(null).teams
  assert.ok(finishedView.cue.includes('Maalissa'))
  assert.equal(fast.hits, 9)
  assert.ok(fast.finish >= 35 && fast.finish < coast.finish)
  assert.equal(slow.finish, null)
  assert.deepEqual([fast.rank, coast.rank, slow.rank], [1, 2, 3])
  assert.equal(game.result.P1, 342)
  assert.equal(game.result.P3, game.result.P1)
  assert.ok(game.result.P1 > game.result.P4 && game.result.P4 > game.result.P7)
})

test('all crews can tie and finish early, host can end immediately, offline solo times out', () => {
  const game = create(people(2), 0)
  for (let i = 1; i <= 580; i++) game.tick(i * 100, 0.1)
  assert.equal(game.view(null).teams[1].rank, 1)
  assert.equal(game.result.P1, game.result.P2)
  const players = people(1)
  const solo = create(players, 0)
  solo.advance()
  assert.deepEqual(solo.result, { P1: 0 })
  const disconnected = create(players, 0)
  players[0].online = false
  disconnected.tick(60000, 0.1)
  assert.equal(disconnected.result.P1, 0)
})
