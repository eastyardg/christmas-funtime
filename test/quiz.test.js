import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/quiz.js'
import { questions } from '../games/questions.js'

const roster = (count) => Array.from({ length: count }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
const pick = (index, i) => ({ type: 'act', action: 'pick', value: index + ':' + i })
const move = (i) => ({ type: 'move', x: i % 2 ? 1 : -1, y: i < 2 ? -1 : 1 })

test('fifteen questions with four valid choices and mixed modes', () => {
  assert.equal(questions.length, 15)
  assert.equal(questions.filter((q) => q.arena).length, 4)
  for (const q of questions) {
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(q.choices[q.correct])
  }
})

test('TV and players share the clue but only get the solution at reveal', () => {
  const game = create(roster(2), 0)
  let time = 0
  assert.ok(questions.some((q) => q.picture))
  for (const [index, q] of questions.entries()) {
    if (q.picture) {
      assert.ok(!q.arena)
      assert.ok(q.picture.id && q.picture.alt.trim() && q.explanation.trim())
      game.input('P1', pick(index, q.correct), ++time)
    }
    for (const id of [null, 'P1', 'P2']) {
      const before = game.view(id)
      assert.deepEqual(before.picture, q.picture)
      assert.equal(before.correct, undefined)
      assert.equal(before.explanation, undefined)
    }
    game.advance(++time)
    for (const id of [null, 'P1', 'P2']) {
      const after = game.view(id)
      assert.equal(after.correct, q.correct)
      assert.equal(after.explanation, q.explanation)
    }
    game.advance(++time)
  }
  assert.deepEqual(game.result, { P1: questions.filter((q) => q.picture).length * 100, P2: 0 })
})

test('tap answers are private until reveal and lock on the first valid answer', () => {
  const players = roster(3)
  const game = create(players, 0)
  game.input('P1', pick(0, 9), 1)
  game.input('P1', pick(0, 2), 1)
  game.input('P1', pick(0, 1), 2)
  assert.equal(game.view('P1').choice, 2)
  assert.equal(game.view('P2').choice, null)
  const tv = game.view(null)
  assert.equal(tv.ready, 1)
  for (const data of [tv, game.view('P1'), game.view('P2')]) {
    assert.equal(data.correct, undefined)
    assert.equal(data.counts, undefined)
  }
  players[2].online = false
  game.input('P2', pick(0, 1), 3)
  game.tick(4, 0.03)
  const reveal = game.view(null)
  assert.equal(reveal.reveal, true)
  assert.deepEqual(reveal.counts, [0, 1, 1, 0])
  game.tick(reveal.until, 0.03)
  game.input('P1', pick(0, 1), reveal.until + 1)
  assert.equal(game.view('P1').choice, null)
  const end = game.view(null).until
  game.input('P1', pick(1, 1), end)
  game.tick(end, 0.03)
  assert.equal(game.view('P1').choice, null)
})

test('arena rejects taps and bad vectors, stops offline players and permits switching zones', () => {
  const players = roster(4)
  const game = create(players, 0)
  while (!game.view(null).arena) game.advance(1)
  game.input('P1', pick(2, 1), 2)
  game.input('P1', { type: 'move', x: NaN, y: 1 }, 3)
  game.tick(4, 0.03)
  assert.equal(game.view('P1').choice, null)
  assert.ok(Number.isFinite(game.view(null).actors[0].x))
  players.forEach(({ id }, i) => game.input(id, move(i), 5))
  for (let t = 1; t <= 30; t++) game.tick(t * 100, 0.1)
  assert.deepEqual(
    game.view(null).actors.map((a) => a.choice),
    [0, 1, 2, 3],
  )
  assert.equal(game.view(null).reveal, false)
  game.input('P1', move(1), 3001)
  players[0].online = false
  game.tick(3100, 0.1)
  players[0].online = true
  const x = game.view(null).actors[0].x
  game.tick(3200, 0.1)
  assert.equal(game.view(null).actors[0].x, x)
  game.input('P1', move(3), 3201)
  for (let t = 33; t <= 80; t++) game.tick(t * 100, 0.1)
  assert.equal(game.view('P1').choice, 3)
  game.tick(game.view(null).until, 0.03)
  assert.deepEqual(game.view(null).counts, [0, 1, 1, 2])
})

test('nine players finish the quiz on timers with no double scoring', () => {
  const players = roster(9)
  const game = create(players, 0)
  let now = 0
  for (const [index, q] of questions.entries()) {
    assert.equal(game.result, null)
    assert.equal(game.view(null).index, index)
    const seconds = q.arena ? 20 : (q.seconds ?? 16)
    assert.equal(game.view(null).until, now + seconds * 1000)
    assert.equal(game.view('P1').until, game.view(null).until)
    for (const [i, p] of players.entries()) {
      if (i === 8) continue
      const choice = i % 2 ? (q.correct + 1) % 4 : q.correct
      game.input(p.id, q.arena ? move(choice) : pick(index, choice), now)
    }
    for (let t = 0; t < 30; t++) game.tick((now += 100), 0.1)
    game.tick((now = game.view(null).until), 0.03)
    assert.equal(game.view(null).counts[q.correct], 4)
    game.tick((now = game.view(null).until), 0.03)
  }
  game.advance(now)
  game.tick(now + 1000, 0.03)
  const perfectScore = questions.length * 100
  assert.deepEqual(Object.values(game.result), [
    perfectScore,
    0,
    perfectScore,
    0,
    perfectScore,
    0,
    perfectScore,
    0,
    0,
  ])
})

test('host can advance all questions with a single absent player', () => {
  const players = roster(1)
  const game = create(players, 0)
  players[0].online = false
  game.tick(10, 0.01)
  assert.equal(game.view(null).reveal, false)
  for (let i = 1; i <= questions.length * 2; i++) game.advance(i * 100)
  assert.deepEqual(game.result, { P1: 0 })
})
