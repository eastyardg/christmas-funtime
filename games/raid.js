import { randomInt } from 'node:crypto'
import { gifts, pines, rocks, walls, ice, sleigh } from '../public/games/raid-map.js'

const obstacles = [
  ...rocks.map(([x, y]) => [x, y, 14]),
  ...pines.map(([x, y, size]) => [x, y, size ? 15 : 10]),
]
const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
const inside = (p, x, y, rx, ry) => ((p.x - x) / rx) ** 2 + ((p.y - y) / ry) ** 2 <= 1
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function move(p, dt, now) {
  // Steering on the ice has inertia. A released or expired stick always stops.
  const steering = p.dx || p.dy
  const glide = steering && ice.some((zone) => inside(p, ...zone)) ? 1 - Math.exp(-5 * dt) : 1
  const speed = now < p.protectedUntil ? 104 : 80
  p.vx += (p.dx * speed - p.vx) * glide
  p.vy += (p.dy * speed - p.vy) * glide
  const x = clamp(p.x + p.vx * dt, 28, 852)
  if (!walls.some(([l, t, r, b]) => x >= l - 4 && x <= r + 4 && p.y >= t - 4 && p.y <= b + 4)) p.x = x
  const y = clamp(p.y + p.vy * dt, 47, 384)
  if (!walls.some(([l, t, r, b]) => p.x >= l - 4 && p.x <= r + 4 && y >= t - 4 && y <= b + 4)) p.y = y
  for (const [cx, cy, radius] of obstacles) {
    const d = Math.hypot(p.x - cx, p.y - cy)
    if (d < radius && d > 0) {
      p.x = cx + ((p.x - cx) * radius) / d
      p.y = cy + ((p.y - cy) * radius) / d
    }
  }
}

// A short interaction ray must not reach through the cabin walls.
function reachable(a, b, range) {
  if (distance(a, b) > range) return false
  for (let i = 1; i < 10; i++) {
    const x = a.x + ((b.x - a.x) * i) / 10,
      y = a.y + ((b.y - a.y) * i) / 10
    if (walls.some(([l, t, r, bt]) => x >= l && x <= r && y >= t && y <= bt)) return false
  }
  return true
}

function lootTable(draw) {
  const values = gifts.map((_, i) => (i < 3 ? 150 : 50 + 25 * draw(3)))
  const slots = values.map((_, i) => i).slice(3)
  const axes = new Set()
  for (let i = 0; i < 5; i++) axes.add(slots.splice(draw(slots.length), 1)[0])
  const star = draw(3)
  return gifts.map(([x, y], i) => ({
    x,
    y,
    coins: i === star ? 1800 : values[i],
    axe: axes.has(i),
    star: i === star,
    opened: false,
  }))
}

export function create(players, now, draw = randomInt) {
  const boxes = lootTable(draw)
  const party = players.map((player, i) => {
    const angle = (Math.PI * 2 * i) / players.length
    return {
      player,
      id: player.id,
      x: sleigh.x + Math.sin(angle) * 84,
      y: 339 - Math.cos(angle) * 41,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
      hp: 2,
      coins: 0,
      star: false,
      axe: false,
      armed: false,
      bag: false,
      boarded: false,
      protectedUntil: 0,
      hitAt: 0,
      readyAt: 0,
    }
  })
  let until = now + 135000
  let boarding = false
  const packs = []
  const active = (p) => p.hp > 0 && !p.boarded
  const aboard = () => party.filter((p) => p.boarded)
  const haul = () => aboard().reduce((sum, p) => sum + p.coins, 0)
  const atBase = (p) => inside(p, sleigh.x, sleigh.y, sleigh.rx, sleigh.ry)

  function message(p, text, time) {
    p.note = text
    p.noteUntil = time + 2600
  }

  function drop(p) {
    if (!p.coins && !p.axe) return
    packs.push({ x: p.x, y: p.y, coins: p.coins, axe: p.axe, star: p.star })
    p.coins = 0
    p.axe = p.star = p.armed = false
  }

  function choice(p, time) {
    if (atBase(p) && (p.star || boarding)) return { verb: 'BOARD' }
    const pack = packs.find((q) => reachable(p, q, 29))
    if (pack) return { verb: 'TAKE', item: pack }
    const gift = boxes.find((q) => !q.opened && reachable(p, q, 29))
    if (gift) return { verb: 'OPEN', item: gift }
    if (!p.armed) return { verb: 'OPEN' }
    if (time < p.readyAt) return { verb: 'WAIT' }
    const target = party
      .filter(
        (q) => q !== p && active(q) && q.player.online && time >= q.protectedUntil && reachable(p, q, 38),
      )
      .sort((a, b) => distance(p, a) - distance(p, b))[0]
    return { verb: 'HIT', target }
  }

  function act(p, time) {
    const { verb, item, target } = choice(p, time)
    if (verb === 'BOARD') {
      p.boarded = true
      if (!boarding) {
        boarding = true
        until = time + 22000
      }
    } else if (item) {
      if (verb === 'TAKE') packs.splice(packs.indexOf(item), 1)
      else item.opened = true
      p.coins += item.coins
      p.star ||= item.star
      p.axe ||= item.axe
      const extra = item.star ? 'Star! Board the sleigh' : item.axe ? 'Axe! Arm in BAG' : 'Coins'
      message(p, extra + ' +' + item.coins, time)
    } else if (target) {
      p.hitAt = time
      p.readyAt = time + 1400
      target.hp--
      target.protectedUntil = time + 2600
      if (!target.hp) {
        target.dropped = Boolean(target.coins || target.axe)
        drop(target)
      }
      message(p, (target.hp ? 'Hit ' : 'Knocked out ') + target.id, time)
      message(target, 'Hit by ' + p.id + '! Run!', time)
    } else if (verb === 'HIT') message(p, 'Get closer to a rival', time)
    else if (verb !== 'WAIT') message(p, atBase(p) ? 'Bring the star first' : 'Get closer to a gift', time)
  }

  function finish() {
    const share = Math.floor(haul() / Math.max(1, aboard().length))
    game.result = Object.fromEntries(party.map((p) => [p.id, p.boarded ? share : 0]))
  }
  const game = {
    result: null,
    tick(time, dt) {
      if (game.result) return
      if (time >= until || !party.some(active)) return finish()
      for (const p of party) {
        if (!active(p)) continue
        if (!p.player.online) {
          p.dx = p.dy = p.vx = p.vy = 0
          p.offlineSince ??= time
          // Do not strand the key item on a lost connection.
          if (time - p.offlineSince > 4000) drop(p)
        } else {
          p.offlineSince = null
          move(p, clamp(dt, 0, 0.07), time)
        }
      }
    },
    input(id, msg, time) {
      const p = party.find((q) => q.id === id)
      if (!p || !active(p) || game.result || time >= until || !p.player.online) return
      if (msg.type === 'move') {
        if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return
        const norm = Math.max(1, Math.hypot(msg.x, msg.y))
        p.dx = msg.x / norm
        p.dy = msg.y / norm
      }
      if (msg.type !== 'act') return
      if (msg.action === 'primary') act(p, time)
      if (msg.action === 'secondary') p.bag = !p.bag
      if (msg.action === 'arm' && p.bag && p.axe) {
        p.armed = !p.armed
        p.bag = false
        message(p, p.armed ? 'Armed · HIT a nearby rival' : 'Axe stowed', time)
      }
    },
    advance: finish,
    view(id, time) {
      if (id === null) {
        const found = boxes.some((q) => q.star && q.opened)
        return {
          until,
          boarding,
          found,
          bank: haul(),
          opened: boxes.flatMap((q, i) => (q.opened ? [i] : [])),
          drops: packs.map((q) => [Math.round(q.x), Math.round(q.y)]),
          runners: party.map((p) => {
            const item = active(p) && p.player.online ? choice(p, time).item : null
            return {
              id: p.id,
              x: Math.round(p.x),
              y: Math.round(p.y),
              hp: p.hp,
              boarded: p.boarded,
              safe: time < p.protectedUntil,
              swing: p.hitAt > 0 && time < p.hitAt + 400,
              moving: Math.hypot(p.vx, p.vy) > 4,
              focus: item ? [Math.round(item.x), Math.round(item.y)] : undefined,
            }
          }),
        }
      }
      const p = party.find((q) => q.id === id)
      if (!p) return { until, spectating: true }
      if (!active(p))
        return {
          until,
          boarded: p.boarded,
          out: !p.hp,
          dropped: p.dropped,
          bank: haul(),
          count: aboard().length,
        }
      const { verb, target, item } = choice(p, time)
      const cue = boarding
        ? 'Board the sleigh now!'
        : p.star
          ? 'Take the star to the sleigh'
          : packs.some((q) => q.star)
            ? 'Find the star in a green pack'
            : boxes.some((q) => q.star && q.opened)
              ? 'Find loot. Wait for boarding'
              : 'Find the star in a gold gift'
      const hint =
        verb === 'BOARD'
          ? 'Tap BOARD to escape'
          : item
            ? verb === 'TAKE'
              ? 'Take dropped loot'
              : 'Gift in reach!'
            : target
              ? 'In range · ' + target.id
              : p.armed
                ? 'Axe armed'
                : p.axe
                  ? 'BAG to arm your axe'
                  : 'Move close to a gift'
      return {
        until,
        hp: p.hp,
        coins: p.coins,
        star: p.star,
        axe: p.axe,
        armed: p.armed,
        bag: p.bag,
        primary: verb,
        cue,
        feedback: time < p.noteUntil && !item && verb !== 'BOARD' ? p.note : hint,
      }
    },
  }
  return game
}
