import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/winter/scooter.js'

const players = (size) => Array.from({ length: size }, (_, i) => ({ id: 'P' + (i + 1), online: true }))

function race(count) {
  const people = players(count)
  const game = create(people, 5000)
  let time = 5000
  const view = (id = null) => game.view(id, time)
  const move = (id, x) => game.input(id, { type: 'move', x, y: 0 }, time)
  function step(ms = 50) {
    time += ms
    game.tick(time, ms / 1000)
  }
  function follow(id) {
    // The automatic racer only uses live steering cues shown on the phone.
    const { cue } = view(id)
    move(id, cue === 'Steer left' ? -1 : cue === 'Steer right' ? 1 : 0)
  }
  return { people, game, view, step, move, follow }
}

test('green gates reward steering, add a lead and finish sooner than a straight run', () => {
  const { game, view, step, follow } = race(2)
  while (view().elapsed < 22.1) {
    follow('P1')
    step()
  }
  const [clean, idle] = view().riders
  assert.equal(clean.marks, '++++++++++')
  assert.equal(clean.done, true)
  assert.equal(idle.done, false)
  assert.equal(idle.marks, '---------')
  assert.ok(clean.lead > 1.7)
  assert.equal(view('P1').waiting, true)
  step(3200)
  assert.deepEqual(game.result, { P1: 350, P2: 50 })
})

test('nine players get identical gates in three equal heats with no input carryover', () => {
  const { game, view, move, step, follow } = race(9)
  const track = view().gates
  const seen = new Set()
  assert.equal(view().heats, 3)
  for (let heat = 1; heat <= 3; heat++) {
    const { riders, gates, until } = view()
    assert.equal(view().heat, heat)
    assert.equal(riders.length, 3)
    assert.deepEqual(gates, track)
    for (const rider of riders) {
      assert.equal(rider.x, 0)
      assert.equal(view(rider.id).waiting, false)
      assert.equal(view(rider.id).until, until)
      seen.add(rider.id)
    }
    while (!game.result && view().heat === heat) {
      if (heat < 3) {
        move('P9', -1)
        assert.equal(view('P9').waiting, true)
      }
      for (const { id } of riders) follow(id)
      step()
    }
  }
  assert.equal(seen.size, 9)
  assert.deepEqual(Object.values(game.result), Array(9).fill(350))
})

test('a disconnect stops steering, prevents free gates and never blocks the next race', () => {
  const { people, game, move, step, view } = race(1)
  move('P1', -1)
  for (let i = 0; i < 8; i++) step()
  const x = view().riders[0].x
  people[0].online = false
  move('P1', 1)
  step(3000)
  assert.equal(view().riders[0].x, x)
  assert.equal(view().riders[0].marks, '-')
  step(23000)
  assert.deepEqual(game.result, { P1: 0 })
})

test('skip locks in earned gates only and eventually settles every player once', () => {
  const { game, view, step, follow } = race(12)
  for (let i = 0; i < 60; i++) {
    follow('P1')
    step()
  }
  game.advance(8000)
  assert.equal(view().heat, 2)
  assert.equal(view('P1').waiting, true)
  game.advance(9000)
  game.advance(10000)
  assert.equal(game.result.P1, 30)
  assert.equal(Object.keys(game.result).length, 12)
  assert.equal(
    Object.values(game.result).reduce((a, b) => a + b, 0),
    30,
  )
})

test('private views only carry the current rider and repeat the same course on lap two', () => {
  const { step, view } = race(6)
  assert.equal(view('P4').course, undefined)
  const before = view('P1').course
  assert.equal(before.lap, 1)
  assert.equal(before.laps, 2)
  assert.equal(before.riders, undefined)
  assert.equal(before.gates.length, 2)
  step(12000)
  const after = view('P1').course
  assert.equal(after.lap, 2)
  assert.equal(after.t, 12)
  assert.deepEqual(
    after.gates,
    before.gates.map((g) => ({ ...g, at: g.at + before.lapLength })),
  )
  assert.equal(view().riders[0].lap, 2)
})

test('the phone camera and TV share a closed clockwise circuit with 92px track width', async () => {
  const { coursePoint } = await import('../public/winter/scooter.js')
  for (let t = 0; t < 12; t += 0.125) {
    const p = coursePoint(t),
      q = coursePoint(t + 12)
    assert.deepEqual(p, q)
    const a = coursePoint(t, -1),
      b = coursePoint(t, 1)
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 92) < 1e-6)
    const next = coursePoint(t + 0.03, 1)
    assert.ok((next.x - b.x) * Math.cos(p.angle) + (next.y - b.y) * Math.sin(p.angle) > 0)
  }
})
