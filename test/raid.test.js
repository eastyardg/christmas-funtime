import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/raid.js'
import { caches, door, summit } from '../public/games/raid-map.js'

// Use only the messages and snapshots available to the controllers and TV.
function match(count = 2) {
  const players = Array.from({ length: count }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
  let time = 10000
  const game = create(players, time, () => 0)
  const tv = () => game.view(null, time)
  const me = (id = 'P1') => game.view(id, time)
  const runner = (id = 'P1') => tv().runners.find((p) => p.id === id)
  const act = (action = 'primary', id = 'P1') => game.input(id, { type: 'act', action }, time)
  function tick(ms) {
    while (ms > 0 && !game.result) {
      const dt = Math.min(33, ms)
      game.tick((time += dt), dt / 1000)
      ms -= dt
    }
  }
  function walk(x, y, id = 'P1') {
    for (let i = 0; i < 200; i++) {
      const p = runner(id)
      const dx = x - p.x,
        dy = y - p.y,
        d = Math.hypot(dx, dy)
      if (d < 3) {
        game.input(id, { type: 'move', x: 0, y: 0 }, time)
        return
      }
      game.input(id, { type: 'move', x: dx / d, y: dy / d }, time)
      tick(33)
    }
    assert.fail('Failed to reach ' + [x, y])
  }
  return { game, tv, me, runner, act, tick, walk, players }
}

test('snowballs travel, cooldown prevents spam, healing restores health and kicks send rivals downhill', () => {
  const { act, tick, me, tv, walk, runner } = match()
  act()
  act()
  assert.equal(tv().shots.length, 1)
  assert.equal(me('P2').hp, 6)
  tick(700)
  assert.equal(me('P2').hp, 5)
  walk(646, 323, 'P2')
  assert.equal(me('P2').hp, 6)
  walk(440, 214, 'P2')
  walk(440, 180)
  act('secondary')
  act('secondary')
  assert.equal(me('P2').hp, 5)
  tick(450)
  assert.ok(runner('P2').y > 300)
})

test('axe is visible, auto-equips and can win the fight. Only the survivor can find the key and enter', () => {
  const { game, act, tick, me, tv, walk, runner } = match()
  assert.equal(tv().boxes[0], 'axe')
  walk(304, 134)
  assert.equal(me().primary, 'LYÖ')
  walk(304, 108, 'P2')
  act()
  act()
  assert.equal(me('P2').hp, 3)
  tick(900)
  const rival = runner('P2')
  walk(rival.x, rival.y)
  act()
  assert.equal(tv().survivor, 'P1')
  assert.ok(me('P2').out)
  assert.equal(me().primary, 'AVAA')
  assert.equal(tv().keyIndex, undefined)
  walk(caches[1].x, caches[1].y)
  act()
  assert.equal(me().hasKey, false)
  walk(caches[0].x, caches[0].y)
  act()
  assert.equal(me().primary, 'SISÄÄN')
  act()
  assert.equal(game.result, null)
  walk(door.x, door.y)
  act()
  assert.ok(game.result.P1 >= 390)
  const score = game.result.P1
  act()
  game.advance()
  assert.equal(game.result.P1, score)
})

test('gun rounds can miss moving players and expire at range', () => {
  const { me, tv, walk, tick, act } = match()
  walk(502, 125)
  assert.equal(me().primary, 'AMMU')
  act()
  assert.equal(me().ammo, 4)
  walk(650, 358, 'P2')
  tick(500)
  assert.equal(tv().shots.length, 0)
  assert.equal(me('P2').hp, 6)
})

test('only uncontested summit time scores, the storm clears the slope and the key hunt expires', () => {
  const { game, tv, walk, tick, me } = match()
  walk(summit.x, summit.y)
  tick(2100)
  assert.ok(me().points >= 10)
  walk(454, 159, 'P2')
  const score = me().points
  tick(1500)
  assert.equal(me().points, score)
  walk(440, 380, 'P2')
  tick(66000)
  assert.equal(tv().survivor, 'P1')
  tick(35000)
  assert.deepEqual(game.result, { P1: 150, P2: 0 })
})

test('short disconnects preserve a place, extended disconnects yield the key hunt', () => {
  const { players, tv, tick } = match()
  players[1].online = false
  tick(5000)
  players[1].online = true
  tick(1500)
  assert.equal(tv().survivor, undefined)
  players[1].online = false
  tick(6100)
  assert.equal(tv().survivor, 'P1')
})

test('solo opponents fight but never occupy leaderboard seats', () => {
  const { game, tv, tick } = match(1)
  assert.equal(tv().runners.length, 3)
  tick(120000)
  assert.deepEqual(Object.keys(game.result), ['P1'])
})
