import { randomInt } from 'node:crypto'
import { caches, door, foot, gifts, halfWidth, maxHP, summit } from '../public/games/raid-map.js'

const weapons = {
  snow: { damage: 1, force: 225, reach: 248, speed: 330, cooldown: 610, verb: 'HEITÄ' },
  gun: { damage: 2, force: 150, reach: 360, speed: 680, cooldown: 520, verb: 'AMMU' },
  axe: { damage: 3, force: 355, reach: 54, cooldown: 790, verb: 'LYÖ' },
  kick: { damage: 1, force: 575, reach: 44, cooldown: 850, verb: 'POTKI' },
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const living = (p) => p.hp > 0
const available = (p) => living(p) && p.player.online
const onHill = (p) => distance(p, summit) <= summit.radius
const points = (p) => Math.floor(p.hold) * 5 + p.kills * 40 + (p.won ? 350 : 0)

function stock(draw) {
  const crates = []
  for (const count of [4, 5, 6, 7, 4]) {
    const row = ['axe', 'hp', 'gun', 'snow', 'axe', 'hp', 'gun'].slice(0, count)
    while (row.length) {
      const [item] = row.splice(draw(row.length), 1)
      crates.push({ ...gifts[crates.length], item, ready: 0 })
    }
  }
  return crates
}

function spawn(player, i, total) {
  const arc = Math.min(2.46, 0.88 + 0.23 * (total - 2))
  const angle = (i / (total - 1) - 0.5) * arc
  return {
    id: player.id,
    player,
    x: 440 + 219 * Math.sin(angle),
    y: summit.y + 219 * Math.cos(angle),
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
    hp: maxHP,
    hold: 0,
    kills: 0,
    weapon: 'snow',
    ammo: 4,
    ready: 0,
    kick: 0,
    safe: 0,
    hit: 0,
  }
}

function move(p, dt) {
  const speed = p.player.bot ? 74 : 127
  const steer = Math.hypot(p.vx, p.vy) > 140 ? 0.2 : 1
  const climb = p.dy < 0 ? 0.84 : 1.12
  p.y = clamp(p.y + (p.dy * speed * climb * steer + p.vy) * dt, door.y, foot)
  const width = halfWidth(p.y)
  p.x = clamp(p.x + (p.dx * speed * steer + p.vx) * dt, 440 - width, 440 + width)
  const decay = Math.exp(-4.2 * dt)
  p.vx *= decay
  p.vy *= decay
}

function nearest(p, party, reach) {
  let target
  for (const q of party) {
    if (q === p || !available(q)) continue
    const d = distance(p, q)
    if (d <= reach) {
      reach = d
      target = q
    }
  }
  return target
}

function message(p, note, time) {
  p.note = note
  p.noteUntil = time + 1250
}

export function create(players, now, draw = randomInt) {
  const roster = [...players]
  if (players.length === 1) {
    roster.unshift({ id: 'CPU1', bot: true, online: true, avatar: 'elf', color: '#88ff4e' })
    roster.push({ id: 'CPU2', bot: true, online: true, avatar: 'deer', color: '#ffa841' })
  }
  const party = roster.map((player, i) => spawn(player, i, roster.length))
  const boxes = stock(draw)
  const shots = []
  const events = []
  const deadline = now + 80000
  let until = deadline,
    survivor,
    keyIndex,
    hasKey = false
  const searched = new Set()
  const radius = (time) => clamp(35 + (deadline - time - 6000) * 0.008, 35, 490)
  const cacheAt = (p) => caches.findIndex((box, i) => !searched.has(i) && distance(p, box) <= 33)

  function finish() {
    game.result ??= Object.fromEntries(party.filter((p) => !p.player.bot).map((p) => [p.id, points(p)]))
  }

  function startHunt(p, time) {
    if (!p || p.player.bot) return finish()
    survivor = p
    until = time + 35000
    keyIndex = draw(caches.length)
    shots.length = 0
    p.vx = p.vy = 0
    message(p, 'Tutki kultaiset lahjat', time)
  }

  function eliminate(p, time, attacker) {
    p.hp = 0
    if (attacker) attacker.kills++
    if (players.length === 1 && !p.player.bot) return finish()
    events.push({ x: p.x, y: p.y, text: attacker ? attacker.id + ' PUDOTUS ' + p.id : p.id + ' ULOS', at: time })
    const left = party.filter(living)
    if (left.length <= 1) startHunt(left[0], time)
  }

  function hit(p, q, kind, x, y, time) {
    if (time < q.safe) return
    const w = weapons[kind]
    q.hp = Math.max(0, q.hp - w.damage)
    q.safe = time + 460
    q.hit = time
    q.vx = x * w.force
    // A boot sends the opponent tumbling downhill, even when kicked from below.
    q.vy = kind === 'kick' ? w.force * (0.83 + 0.35 * y) : (y + 0.3) * w.force
    message(q, '−' + w.damage + ' ♥ · ' + p.id, time)
    events.push({ x: q.x, y: q.y, text: '−' + w.damage, at: time })
    if (!q.hp) eliminate(q, time, p)
  }

  function attack(p, kind, time) {
    const kick = kind === 'kick'
    const w = weapons[kind]
    if (time < (kick ? p.kick : p.ready)) return
    const q = nearest(p, party, w.reach)
    if (!q) {
      message(p, 'Mene lähemmäs vastustajaa', time)
      return
    }
    const angle = Math.atan2(q.y - p.y, q.x - p.x)
    const x = Math.cos(angle),
      y = Math.sin(angle)
    p.swing = { kind, angle, at: time }
    if (kick) p.kick = time + w.cooldown
    else p.ready = time + w.cooldown
    if (!w.speed) return hit(p, q, kind, x, y, time)
    shots.push({ owner: p, kind, x: p.x, y: p.y, dx: x, dy: y, remaining: w.reach })
    if (--p.ammo === 0) {
      p.weapon = 'snow'
      p.ammo = 4
      p.ready = time + 1500
      message(p, 'Tehdään lumipalloja…', time)
    }
  }

  function fly(dt, time) {
    for (let i = shots.length - 1; i >= 0 && !survivor && !game.result; i--) {
      const s = shots[i]
      let travel = Math.min(s.remaining, weapons[s.kind].speed * dt)
      // Substeps keep fast rounds from tunnelling through a moving player.
      while (travel > 0) {
        const d = Math.min(travel, 8)
        s.x += s.dx * d
        s.y += s.dy * d
        s.remaining -= d
        travel -= d
        const q = party.find((p) => p !== s.owner && available(p) && distance(s, p) < 15)
        if (q) {
          hit(s.owner, q, s.kind, s.dx, s.dy, time)
          s.remaining = 0
          break
        }
      }
      if (s.remaining <= 0.001) shots.splice(i, 1)
    }
  }

  function pickup(p, time) {
    const box = boxes.find((b) => time >= b.ready && distance(p, b) < 20 && (b.item !== 'hp' || p.hp < maxHP))
    if (!box) return
    box.ready = time + 14000
    if (box.item === 'hp') {
      const gain = Math.min(3, maxHP - p.hp)
      p.hp += gain
      message(p, '+' + gain + ' ♥', time)
    } else {
      p.weapon = box.item
      p.ammo = box.item === 'gun' ? 5 : box.item === 'snow' ? 10 : 0
      message(p, { axe: 'Sait kirveen', gun: 'Ase · 5 panosta', snow: '10 lumipalloa' }[box.item], time)
    }
    const text = { hp: 'ELÄMÄÄ', snow: 'PALLOT', axe: 'KIRVES', gun: 'ASE' }[box.item]
    events.push({ x: box.x, y: box.y, text, at: time })
  }

  function bot(p, time) {
    const target = nearest(p, party, Infinity)
    if (onHill(p)) p.pursuing = true
    const goal = target && (p.pursuing || distance(p, target) < 190) ? target : summit
    const length = Math.max(1, distance(p, goal))
    p.dx = (goal.x - p.x) / length
    p.dy = (goal.y - p.y) / length
    if (time >= (p.think ?? now + 2800) && target) {
      p.think = time + 1750
      attack(p, distance(p, target) < 40 && p.weapon !== 'axe' ? 'kick' : p.weapon, time)
    }
  }

  function search(p, time) {
    if (hasKey) {
      if (distance(p, door) > 38) return message(p, 'Mene mökin ovelle', time)
      p.won = true
      return finish()
    }
    const i = cacheAt(p)
    if (i < 0) return message(p, 'Mene kultaisen lahjan viereen', time)
    searched.add(i)
    hasKey = i === keyIndex
    message(p, hasKey ? 'Avain löytyi!' : 'Tyhjä · Kokeile toista', time)
  }

  const game = {
    result: null,
    tick(time, dt) {
      if (game.result) return
      if (time >= until) {
        if (survivor) return finish()
        // Break a standoff by summit control, then health and proximity.
        const ranked = party
          .filter(available)
          .sort((a, b) => b.hold - a.hold || b.hp - a.hp || distance(a, summit) - distance(b, summit))
        for (const p of party) if (p !== ranked[0]) p.hp = 0
        return startHunt(ranked[0], time)
      }
      dt = clamp(dt, 0, 0.1)
      while (events.length && time - events[0].at > 950) events.shift()
      if (survivor) {
        if (survivor.player.online) move(survivor, dt)
        return
      }
      for (const p of party) {
        if (!living(p)) continue
        if (!p.player.online) {
          p.offline ??= time
          p.dx = p.dy = 0
          if (time - p.offline >= 6000) eliminate(p, time)
        } else {
          p.offline = null
          if (p.player.bot) bot(p, time)
          if (survivor || game.result) return
          move(p, dt)
          pickup(p, time)
          if (distance(p, summit) > radius(time)) {
            p.cold ??= time + 1000
            if (time >= p.cold) {
              p.cold = time + 1000
              p.hit = time
              if (--p.hp === 0) eliminate(p, time)
            }
          } else p.cold = null
        }
        if (survivor || game.result) return
      }
      fly(dt, time)
      if (survivor || game.result) return
      const rulers = party.filter((p) => available(p) && onHill(p))
      if (rulers.length === 1) rulers[0].hold = Math.min(30, rulers[0].hold + dt)
    },
    input(id, msg, time) {
      const p = party.find((q) => q.id === id)
      if (!p || !available(p) || p.player.bot || game.result || time >= until) return
      if (msg.type === 'move' && Number.isFinite(msg.x) && Number.isFinite(msg.y)) {
        const length = Math.max(1, Math.hypot(msg.x, msg.y))
        p.dx = msg.x / length
        p.dy = msg.y / length
      }
      if (msg.type !== 'act') return
      if (msg.action === 'primary') {
        if (survivor) search(p, time)
        else attack(p, p.weapon, time)
      } else if (msg.action === 'secondary' && !survivor) attack(p, 'kick', time)
    },
    advance: finish,
    view(id, time) {
      if (id === null)
        return {
          until,
          radius: survivor ? null : radius(time),
          survivor: survivor?.id,
          hasKey,
          searched: [...searched],
          boxes: survivor ? [] : boxes.map((b) => (time >= b.ready ? b.item : null)),
          shots: shots.map((s) => ({
            x: Math.round(s.x),
            y: Math.round(s.y),
            kind: s.kind,
            angle: Math.atan2(s.dy, s.dx),
          })),
          events: events.map((e) => ({ ...e, age: time - e.at })),
          runners: party.map((p) => ({
            id: p.id,
            bot: p.player.bot ? p.player : undefined,
            x: Math.round(p.x),
            y: Math.round(p.y),
            hp: p.hp,
            safe: time - p.hit < 340 && !!p.hit,
            moving: !!(p.dx || p.dy),
            swing: time - p.swing?.at < 240 ? p.swing : undefined,
            weapon: p.weapon,
            holding: available(p) && onHill(p),
            hold: Math.floor(p.hold),
            points: points(p),
            cold: !!p.cold && !survivor,
          })),
        }
      const p = party.find((q) => q.id === id)
      if (!p || !living(p)) return { until, out: true, points: p ? points(p) : 0 }
      const common = { until, hp: p.hp, points: points(p) }
      if (survivor) {
        const near = hasKey ? distance(p, door) <= 38 : cacheAt(p) >= 0
        const hint = hasKey
          ? 'Kiipeä takaisin ovelle'
          : distance(p, caches[keyIndex]) < 115
            ? 'Polttaa!'
            : 'Etsi kultaisia lahjoja'
        return {
          ...common,
          cue: hasKey ? 'Avaa mökin ovi' : 'Etsi piilotettu avain',
          hasKey,
          primary: hasKey ? 'SISÄÄN' : 'AVAA',
          feedback: near ? 'Olet tarpeeksi lähellä!' : time < p.noteUntil ? p.note : hint,
        }
      }
      const w = weapons[p.weapon]
      const target = nearest(p, party, w.reach)
      return {
        ...common,
        weapon: p.weapon,
        ammo: p.ammo,
        primary: w.verb,
        secondary: 'POTKI',
        cooling: time < p.ready,
        kicking: time < p.kick,
        cue: p.cold ? 'Jäädyt! Kiipeä ylös' : onHill(p) ? 'Pidä huippu hallussasi' : 'Valtaa huippu',
        feedback: time < p.noteUntil ? p.note : target ? 'Kohde · ' + target.id : 'Juokse lahjojen yli',
      }
    },
  }
  return game
}
