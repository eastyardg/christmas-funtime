import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/winter/scooter.js'
import { positions } from '../public/winter/scooter.js'
import { bank, coursePoint, halfWidth, lapLength, scale, surfaceHeight } from '../public/winter/trail.js'

function race(count = 1) {
  const people = Array.from({ length: count }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
  const game = create(people, 0)
  let time = 0
  const view = (id = null) => game.view(id)
  const move = (x, gas, id = 'P1') => game.input(id, { type: 'move', x, y: 0, gas }, time)
  const step = (ms = 50) => game.tick((time += ms), ms / 1000)
  function drive(id = 'P1', lift = true) {
    const { course, cue } = view(id)
    if (!course) return
    const target = course.gates.find((g) => g.at > course.t)?.x ?? 0
    // Aim ahead of the lateral velocity and release gas at the bend warning.
    move(2.1 * (target - course.x - course.v * 0.33), lift && cue === 'Kevennä kaasua' ? 0 : 1, id)
  }
  return { people, game, view, step, drive, move }
}

test('TV separates four riders sharing the start line in every heat of a full lobby', () => {
  const { people, game, view } = race(12)
  for (let heat = 0; heat < 3; heat++) {
    const data = view()
    const racers = positions(data, people)
    assert.equal(racers.length, 4)
    for (const [i, racer] of racers.entries()) {
      assert.equal(racer.rider.x, 0)
      assert.equal(racer.rider.id, 'P' + (heat * 4 + i + 1))
      for (const other of racers.slice(0, i)) {
        assert.ok(Math.hypot(racer.x - other.x, racer.y - other.y) >= 18)
      }
    }
    game.advance((heat + 1) * 1000)
  }
})

test('pedal accelerates, coasts, resumes and times out while idle riders stay at rest', () => {
  const { move, step, view } = race(2)
  const speed = () => view('P1').course.speed
  for (let i = 0; i < 70; i++) {
    move(0, 1)
    step()
  }
  assert.ok(speed() > 0.94 && speed() < 0.97)
  const top = speed()
  move(0, 0)
  step(2000)
  assert.ok(Math.abs(speed() - top / 2) < 0.01)
  move(0, 1)
  step(250)
  assert.ok(speed() > top / 2)
  step(16000)
  assert.equal(speed(), 0)
  assert.equal(view('P2').course.t, 0)
})

test('lifting before bends beats full throttle and clears all 15 gates in three laps', () => {
  const { game, step, drive, view } = race(2)
  const winner = []
  let impacts = 0
  const lapsSeen = new Set()
  while (!game.result) {
    const c = view('P1').course
    if (c) {
      assert.equal(c.collisions, 0)
      assert.equal(view().riders[0].lap, c.lap)
      lapsSeen.add(c.lap)
    }
    impacts = view('P2').course?.collisions ?? impacts
    drive()
    drive('P2', false)
    step()
    for (const rider of view().riders) if (rider.done && !winner.includes(rider.id)) winner.push(rider.id)
  }
  assert.deepEqual([...lapsSeen], [1, 2, 3])
  assert.deepEqual(winner, ['P1', 'P2'])
  assert.ok(impacts > 0)
  assert.equal(view().riders[0].marks, '+'.repeat(15))
  assert.equal(game.result.P1, 500)
  assert.ok(game.result.P2 >= 50 && game.result.P2 < 500)
})

test('both banks stop outward motion, take one impact and allow immediate recovery', () => {
  for (const side of [-1, 1]) {
    const { move, view, step } = race()
    let maxImpact = 0
    for (let i = 0; i < 124; i++) {
      move(i < 64 ? 0 : side, 1)
      step()
      const c = view('P1').course
      assert.ok(Math.abs(c.x) < bank(c.t, side))
      maxImpact = Math.max(maxImpact, c.impact)
    }
    const hit = view('P1').course
    assert.equal(hit.collisions, 1)
    assert.ok(maxImpact > 0.6 && hit.speed < 0.7 && hit.powder > 0.5)
    for (let i = 0; i < 22; i++) {
      move(-side, 1)
      step()
    }
    const back = view('P1').course
    assert.ok(Math.abs(back.x) < 0.45 && back.speed > hit.speed)
  }
})

test('fixed simulation steps give identical trajectories at different tick rates', () => {
  function run(ms) {
    const { move, view, step } = race()
    for (let i = 0; i < 80; i++) {
      move(i >= 36 && i < 58 ? -1 : 0, i < 70 ? 1 : 0)
      for (let j = 0; j < 100; j += ms) step(ms)
    }
    return view('P1').course
  }
  assert.deepEqual(run(10), run(50))
})

test('nine players receive the same course in three heats, with private views and reset inputs', () => {
  const { game, view, step, drive, move } = race(9)
  const track = view().gates
  assert.equal(view().heats, 3)
  assert.equal(view('P4').course, undefined)
  const seen = new Set()
  for (let heat = 1; heat <= 3; heat++) {
    const { riders, gates, until } = view()
    assert.equal(view().heat, heat)
    assert.equal(riders.length, 3)
    assert.deepEqual(gates, track)
    for (const { id } of riders) {
      assert.equal(view(id).until, until)
      assert.equal(view(id).course.speed, 0)
      assert.equal(view(id).course.riders, undefined)
      seen.add(id)
    }
    while (!game.result && view().heat === heat) {
      if (heat < 3) move(-1, 1, 'P9')
      for (const { id } of riders) drive(id)
      step()
    }
  }
  assert.equal(seen.size, 9)
  assert.deepEqual(Object.values(game.result), Array(9).fill(500))
})

test('disconnect clears controls and skip retains only earned gate points', () => {
  const { people, game, view, step, drive, move } = race(12)
  for (let i = 0; i < 105; i++) {
    drive()
    step()
  }
  assert.equal(view('P1').course.marks, '+')
  people[0].online = false
  move(-1, 1)
  step(16000)
  assert.equal(view('P1').course.speed, 0)
  assert.equal(view('P1').course.steer, 0)
  game.advance(22000)
  assert.equal(view().heat, 2)
  assert.equal(view('P1').waiting, true)
  step(100000)
  step(100000)
  assert.equal(game.result.P1, 30)
  assert.equal(Object.keys(game.result).length, 12)
  assert.equal(
    Object.values(game.result).reduce((a, b) => a + b, 0),
    30,
  )
})

test('TV and phone share a wider closed route with continuous banks and forward-facing inner edges', () => {
  assert.equal(lapLength, 18)
  for (let t = 0; t < lapLength; t += 1 / 64) {
    const p = coursePoint(t)
    assert.deepEqual(p, coursePoint(t + lapLength))
    const a = coursePoint(t, -1),
      b = coursePoint(t, 1)
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) * scale - 92 * 1.35) < 1e-6)
    for (const side of [-1, 1]) {
      const x = side * bank(t, side)
      const q = coursePoint(t, x),
        next = coursePoint(t + 0.01, x)
      assert.ok((next.x - q.x) * Math.cos(p.angle) + (next.y - q.y) * Math.sin(p.angle) > 0)
      assert.ok(Math.abs(surfaceHeight(t, x) - surfaceHeight(t + lapLength, x)) < 1e-8)
      assert.ok(Math.abs(x) * halfWidth > 46)
    }
  }
})
