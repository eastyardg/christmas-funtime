import test from 'node:test'
import assert from 'node:assert/strict'
import { cardPrompts, cardReplies, chorusPrompts } from '../games/wordlists.js'
import { questions } from '../games/questions.js'
import { create as chorus } from '../games/chorus.js'
import { renderScale } from '../public/winter/resolution.js'

test('Finnish decks cover a full table with unique, nonempty texts and one gap per card prompt', () => {
  for (const list of [cardPrompts, cardReplies, chorusPrompts, questions.map((q) => q.prompt)]) {
    const keys = list.map((text) => text.trim().normalize('NFC').toLocaleLowerCase('fi-FI'))
    assert.ok(keys.every(Boolean))
    assert.equal(new Set(keys).size, list.length)
  }
  assert.ok(cardPrompts.length >= 4 && chorusPrompts.length >= 5)
  assert.ok(cardReplies.length >= 12 * (4 + 3))
  for (const prompt of cardPrompts) {
    assert.equal(prompt.match(/___/g)?.length, 1)
    for (const reply of cardReplies) {
      assert.doesNotMatch(prompt.replace('___', reply), /___/)
    }
  }
})

test('Finnish variants stay distinct until judged, while spelling and punctuation normalize', () => {
  const values = ['JÄÄTELÖ!', 'jää telö', 'jaatelo', 'vihta', 'vasta', 'vihtaa']
  const game = chorus(
    values.map((_, i) => ({ id: 'P' + i, online: true })),
    0,
  )
  values.forEach((value, i) => game.input('P' + i, { type: 'act', action: 'write', value }, 1))
  game.tick(2)
  const { choices, revision, round } = game.view(null)
  assert.equal(choices.length, 5)
  assert.equal(choices.find((c) => c.text === values[0]).count, 2)
  const groups = choices.filter((c) => values.slice(3).includes(c.text)).map((c) => c.group)
  game.judge({ op: 'merge', groups, revision, turn: round })
  game.advance(3)
  assert.deepEqual(
    values.map((_, i) => game.view('P' + i).points),
    [40, 40, 0, 100, 100, 100],
  )
})

test('render resolution changes only after sustained slow frames and stays stable', () => {
  const scale = renderScale()
  for (let i = 0; i < 7; i++) assert.equal(scale(0.06), 1)
  assert.equal(scale(0.016), 1)
  for (let i = 0; i < 7; i++) assert.equal(scale(0.05), 1)
  assert.equal(scale(0.05), 0.75)
  assert.equal(scale(0.016), 0.75)
})
