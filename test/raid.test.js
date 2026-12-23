import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/raid.js'

// Use the same move / action messages available to a real controller.
function session(draw) {
  const people = [
    { id: 'P1', online: true },
    { id: 'P2', online: true },
  ]
  let time = 10000
  const game = create(people, time, draw)
  const tv = () => game.view(null, time)
  const phone = (id = 'P1') => game.view(id, time)
  const act = (id = 'P1', action = 'primary') => game.input(id, { type: 'act', action }, time)
  const step = (ms = 33) => game.tick((time += ms), ms / 1000)
  function walk(x, y, id = 'P1') {
    for (let i = 0; i < 400; i++) {
      const pos = tv().runners.find((p) => p.id === id)
      const dx = x - pos.x,
        dy = y - pos.y
      const d = Math.hypot(dx, dy)
      game.input(id, { type: 'move', x: dx / Math.max(d, 4), y: dy / Math.max(d, 4) }, time)
      step()
      if (d < 2) {
        game.input(id, { type: 'move', x: 0, y: 0 }, time)
        return
      }
    }
    assert.fail('Could not reach ' + x + ', ' + y)
  }
  function collectGold() {
    walk(440, 91)
    act()
    walk(440, 164)
    for (const x of [121, 760]) {
      walk(x, 164)
      walk(x, 125)
      act()
      walk(x, 164)
    }
    walk(440, 164)
    walk(440, 349)
  }
  return { people, game, step, tv, phone, act, walk, collectGold }
}

test('entire party can escape and share the actual pooled loot', () => {
  const { game, tv, phone, act, collectGold, step } = session()
  act('P2')
  assert.equal(tv().boarding, false)
  collectGold()
  assert.equal(phone().coins, 2100)
  assert.equal(phone().star, true)
  assert.equal(phone('P2').coins, 0)
  assert.doesNotMatch(JSON.stringify(tv()), /coins|axe|star|2100/)
  assert.equal(phone().primary, 'BOARD')
  act()
  assert.equal(tv().boarding, true)
  assert.equal(phone('P2').primary, 'BOARD')
  act('P2')
  step()
  assert.deepEqual(game.result, { P1: 1050, P2: 1050 })
})

test('solo boarding gets the entire haul after the last call', () => {
  const { game, step, act, collectGold } = session()
  collectGold()
  act()
  step(22001)
  act('P2')
  assert.deepEqual(game.result, { P1: 2100, P2: 0 })
})

test('a disconnect drops the star so another player can recover and board', () => {
  const { game, step, people, act, collectGold, phone, tv, walk } = session()
  collectGold()
  people[0].online = false
  step()
  step(4100)
  assert.equal(tv().drops.length, 1)
  walk(440, 350, 'P2')
  act('P2')
  assert.equal(phone('P2').star, true)
  assert.equal(phone().coins, 0)
  act('P2')
  game.advance()
  assert.deepEqual(game.result, { P1: 0, P2: 2100 })
})

test('the axe needs arming, range and two spaced hits to steal the star', () => {
  // Fix the random draw so a gold star and an axe are both in the cabin.
  const { game, step, walk, phone, act, tv } = session(() => 1)
  walk(440, 91, 'P2')
  act('P2')
  assert.equal(phone('P2').star, true)
  walk(440, 101)
  walk(376, 101)
  act()
  assert.equal(phone().axe, true)
  assert.equal(phone().armed, false)
  act('P1', 'secondary')
  act('P1', 'arm')
  assert.equal(phone().armed, true)
  act()
  assert.equal(phone('P2').hp, 2)
  walk(440, 91)
  act()
  assert.equal(phone('P2').hp, 1)
  step(1500)
  act()
  assert.equal(phone('P2').hp, 1)
  step(1200)
  act()
  assert.equal(phone('P2').out, true)
  assert.equal(tv().drops.length, 1)
  assert.equal(phone().primary, 'TAKE')
  act()
  assert.equal(phone().star, true)
  assert.equal(tv().drops.length, 0)
  walk(440, 349)
  act()
  step()
  assert.deepEqual(game.result, { P1: 1875, P2: 0 })
})

test('the deadline awards nothing if the star never arrives', () => {
  const { game, step, act } = session()
  step(135000)
  act()
  assert.deepEqual(game.result, { P1: 0, P2: 0 })
})
