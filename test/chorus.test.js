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
  assert.equal(game.view(null).phase, 'judge')
  game.advance(2)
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
    if (round === 1) game.advance(1)
    assert.equal(game.view('P1').points, round === 1 ? 100 : 150)
    assert.equal(game.view('P4').points, round === 1 ? 100 : 150)
    game.advance(2)
  }
  assert.equal(seen.size, 5)
  assert.deepEqual(game.result, { P1: 700, P2: 700, P3: 700, P4: 700 })
})

test('the judge reviews anonymous variants, merges groups and can undo before scoring', () => {
  const game = create(seats(6), 0)
  const answers = ['Glögi', 'Glögg', 'GLÖGI!', 'milk', 'maito', 'mulled wine']
  answers.forEach((value, i) => write(game, i + 1, value))
  game.tick(1)
  game.tick(120_000)
  const view = () => game.view(null)
  assert.equal(view().phase, 'judge')
  assert.equal(view().until, null)
  assert.equal(view().choices.length, 5)
  assert.ok(view().choices.every((c) => !('ids' in c)))
  assert.equal(game.view('P1').choices, undefined)
  assert.equal(game.view('P3').reply, 'GLÖGI!')
  const group = (text) => view().choices.find((c) => c.text === text).group
  const merge = (a, b) =>
    game.judge({ turn: 1, revision: view().revision, op: 'merge', groups: [group(a), group(b)] })
  const bad = { turn: 1, revision: 0, op: 'merge', groups: [0, 1] }
  for (const patch of [
    { turn: 2 },
    { revision: 1 },
    { groups: [1, 1] },
    { groups: [1, 99] },
    { groups: null },
  ])
    game.judge({ ...bad, ...patch })
  game.input('P1', { ...bad, type: 'act', action: 'judge', value: 'test' }, 2)
  assert.equal(view().revision, 0)
  merge('Glögg', 'Glögi')
  merge('milk', 'maito')
  merge('Glögi', 'maito')
  assert.equal(group('milk'), group('Glögg'))
  game.judge({ turn: 1, revision: 3, op: 'undo' })
  assert.notEqual(group('milk'), group('Glögg'))
  assert.equal(group('milk'), group('maito'))
  merge('Glögg', 'mulled wine')
  assert.equal(group('Glögi'), group('mulled wine'))
  game.advance(120_001)
  assert.deepEqual(
    view().groups.map((g) => [g.ids.length, g.points]),
    [
      [4, 100],
      [2, 40],
    ],
  )
  assert.equal(game.view('P6').reply, 'mulled wine')
  assert.equal(game.view('P6').matches, 4)
  game.tick(120_002)
  assert.equal(game.view('P6').total, 100)
})

test('the judge can award unison, and cannot edit the next prompt with a stale vote', () => {
  const game = create(seats(2), 0)
  const vote = { turn: 1, revision: 0, op: 'merge', groups: [0, 1] }
  for (let turn = 1; turn <= 2; turn++) {
    write(game, 1, 'dog')
    write(game, 2, 'dogs')
    game.tick(1)
    game.judge(vote)
    game.advance(2)
    assert.equal(game.view('P2').points, turn === 1 ? 150 : 0)
    assert.equal(game.view('P1').total, 150)
    game.advance(3)
  }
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
