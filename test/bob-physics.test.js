import test from 'node:test'
import assert from 'node:assert/strict'
import { generateTrack, frame, section } from '../public/winter/bob/track.js'
import { newSled, step } from '../games/winter/bob/physics.js'
import { course } from '../public/winter/bob/course.js'
import { create } from '../games/winter/bob.js'
import { tuning } from '../games/winter/bob/config.js'

const sandbox = generateTrack({
  length: 420,
  corners: [
    [70, 155, 95, 24],
    [180, 255, -78, 25],
    [255, 337, 75, 25],
  ],
  grades: [
    [0, 0.14],
    [160, 0.1],
    [350, 0.11],
  ],
  surface: (m, k) => ({
    bank: Math.atan(k * 60),
    profile: 0.24,
    width: 3,
    left: 2,
    right: 2,
    friction: 0.007,
  }),
})

test('sandbox acceleration, symmetric contact, weight transfer and free steering', () => {
  const neutral = newSled(sandbox),
    right = newSled(sandbox)
  for (let i = 0; i < 120; i++) {
    step(neutral, sandbox, 0)
    step(right, sandbox, 1)
  }
  assert.ok(neutral.speed > tuning.launch + 1)
  assert.equal(neutral.u, 0)
  assert.ok(neutral.loads.every((n) => n > 800 && n < 1100))
  assert.ok(right.u > 0.3 && right.yaw > 0 && right.loads[1] > right.loads[0])
})

test('sandbox banked bend and S stay stable, impulses reverse an outward slide', () => {
  const s = newSled(sandbox)
  let min = 1
  for (let i = 0; i < 3600 && s.metres < 380; i++) {
    step(s, sandbox, 0)
    min = Math.min(min, s.balance)
    assert.equal(s.impact, 0)
    assert.ok(Math.abs(s.u) < 1.9)
  }
  assert.ok(min > 0.4 && s.metres >= 380)
  s.u = section(frame(sandbox, s.metres), 1).end - tuning.halfGauge - 0.01
  s.cross = 5
  step(s, sandbox, 0)
  assert.ok(s.impact > 1000 && s.cross < 0 && s.balance < min)
})

test('entering too fast and leaning away unloads runners', () => {
  const s = newSled(sandbox)
  s.speed = 48
  s.metres = 62
  let min = 1
  for (let i = 0; i < 230; i++) {
    step(s, sandbox, -1)
    min = Math.min(min, s.balance)
  }
  assert.ok(min < 0.15)
})

test('a convex crest unloads the runners before landing under gravity', () => {
  const hill = generateTrack({
    length: 180,
    corners: [],
    grades: [
      [0, 0],
      [10, 0],
      [18, 0.18],
      [120, 0.18],
    ],
    surface: () => ({ bank: 0, profile: 0, width: 3, left: 1.6, right: 1.6, friction: 0.007 }),
  })
  const sled = newSled(hill)
  sled.speed = 29
  let airborne = false,
    landed = false
  for (let i = 0; i < 420; i++) {
    step(sled, hill, 0)
    if (sled.lift > 0) {
      airborne = true
      assert.equal(
        sled.loads.reduce((a, b) => a + b),
        0,
      )
    } else if (airborne && sled.impact > 0) landed = true
  }
  assert.ok(airborne && landed)
})

test('fixed steps give the same runner motion for different server update rates', () => {
  function run(rate) {
    const game = create([{ id: 'P1', online: true, color: '#ffffff' }], 0)
    game.input('P1', { type: 'move', x: 0.37 })
    for (let i = 1; i <= rate * 12; i++) game.tick((i * 1000) / rate)
    return game.view('P1').sled
  }
  assert.deepEqual(run(24), run(60))
})

test('mistimed shifts throw the crew off balance and cost time through the hairpins', () => {
  const poor = newSled(course),
    neutral = newSled(course)
  let rolled = false
  for (let i = 0; i < 5150; i++) {
    step(neutral, course, 0)
    step(poor, course, -Math.sign(frame(course, poor.metres).curvature))
    if (poor.recovering) rolled = true
  }
  assert.ok(rolled)
  assert.ok(poor.metres < neutral.metres)
})
