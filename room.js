import { randomInt, randomUUID } from 'node:crypto'
import { create as raid } from './games/raid.js'
import { create as quiz } from './games/quiz.js'
import { create as cards } from './games/cards.js'
import { create as chorus } from './games/chorus.js'
import { create as scooter } from './games/winter/scooter.js'
import { create as jump } from './games/winter/jump.js'
import { create as bob } from './games/winter/bob.js'

const games = { raid, quiz, cards, chorus, scooter, jump, bob }
const party = ['raid', 'quiz', 'cards', 'chorus']
const winter = ['scooter', 'jump', 'bob']
const modes = {
  challenge: drawGames,
  olympics: () => [...winter],
  quiz: () => ['quiz'],
}
const colors = [
  '#ff6068',
  '#86ff47',
  '#ffca54',
  '#76eeff',
  '#ff97ed',
  '#c2adff',
  '#ff9952',
  '#4affb8',
  '#a1baff',
  '#fff479',
  '#ffd4c6',
  '#bbee78',
]
const avatars = ['santa', 'elf', 'deer']

// Drawing without replacement keeps all pairs equally likely. Shuffle the
// four picks separately so neither group gets a preferred starting position.
function drawGames(random) {
  const take = (pool) => pool.splice(random(pool.length), 1)[0]
  const originals = [...party]
  const sports = [...winter]
  const picks = [take(originals), take(originals), take(sports), take(sports)]
  return [take(picks), take(picks), take(picks), picks[0]]
}

export class Room {
  players = []
  sessions = new Map()
  phase = 'lobby'
  round = 0
  game = null
  engine = null
  lastMove = new Map()
  ready = new Set()
  points = {}
  order = []
  mode = null
  lastMode = null
  competitors = new Set()
  standings = Object.fromEntries(Object.keys(modes).map((mode) => [mode, new Map()]))
  scoreboard = Object.fromEntries(Object.keys(modes).map((mode) => [mode, []]))

  constructor(random = randomInt) {
    this.randomInt = random
  }

  join(raw, token) {
    const existing = this.sessions.get(token)
    if (existing) {
      existing.online = true
      return { player: existing, token }
    }
    if (typeof raw !== 'string') return { error: 'Liity uudelleen omalla nimelläsi.' }
    const name = raw
      .normalize()
      .replace(/[\p{C}]/gu, '')
      .replace(/\s+/gu, ' ')
      .trim()
    if (!name || [...name].length > 16) return { error: 'Nimessä on oltava 1–16 merkkiä.' }
    if (this.phase !== 'lobby') return { error: 'Peli on jo käynnissä. Liity mukaan seuraavassa aulassa.' }
    if (this.players.length >= colors.length) return { error: 'Kaikki 12 paikkaa ovat täynnä.' }
    const i = colors.findIndex((_, i) => !this.players.some((p) => p.id === 'P' + (i + 1)))
    const player = {
      name,
      id: 'P' + (i + 1),
      online: true,
      avatar: avatars[i % 3],
      color: colors[i],
      score: 0,
    }
    this.players.push(player)
    token = randomUUID()
    this.sessions.set(token, player)
    return { player, token }
  }

  disconnect(player, now) {
    // A kicked socket can finish closing after its seat has been reassigned.
    // Never clear the replacement player's inputs or ready flag by seat ID.
    if (!this.players.includes(player)) return
    player.online = false
    this.ready.delete(player.id)
    this.stop(player.id, now)
  }

  remove(player) {
    if (this.phase !== 'lobby' || !player) return
    player.online = false
    this.players = this.players.filter((p) => p !== player)
    for (const [k, p] of this.sessions) if (p === player) this.sessions.delete(k)
  }

  change(phase) {
    this.phase = phase
    this.round++
    this.lastMove.clear()
    this.ready.clear()
  }

  start(mode, now, game) {
    if (mode === 'single') {
      if (typeof game !== 'string' || !Object.hasOwn(games, game)) return
    } else if (typeof mode !== 'string' || !Object.hasOwn(modes, mode)) return
    if (!this.players.some((p) => p.online)) return
    this.mode = mode
    this.order = mode === 'single' ? [game] : modes[mode](this.randomInt)
    if (mode === 'challenge') {
      this.until = now + 7000
      this.change('draw')
    } else {
      this.game = this.order[0]
      this.change('brief')
    }
  }

  host(action, now, id, mode = 'challenge') {
    if (action === 'remove' && this.phase === 'lobby') {
      this.remove(this.players.find((p) => p.id === id))
    } else if (action === 'reset' && this.phase !== 'lobby') {
      this.change('lobby')
      this.order = []
      this.mode = null
      this.competitors.clear()
      this.game = this.engine = null
      this.points = {}
      for (const p of this.players) {
        if (!p.online) this.remove(p)
        else p.score = 0
      }
    } else if (action === 'next') {
      if (this.phase === 'lobby') {
        this.start(mode, now, id)
      } else if (this.phase === 'draw') {
        this.game = this.order[0]
        this.change('brief')
      } else if (this.phase === 'playing') {
        this.engine.advance(now)
        this.settle()
      } else if (this.phase === 'brief') {
        if (!this.players.some((p) => p.online)) return
        this.change('countdown')
        this.until = now + 3000
      } else if (this.phase === 'results' && this.mode === 'single') {
        this.points = {}
        this.competitors.clear()
        for (const p of this.players) p.score = 0
        this.change('brief')
      } else if (this.phase === 'results' && this.game === this.order.at(-1)) {
        this.change('final')
      } else if (this.phase === 'results' && this.players.some((p) => p.online)) {
        this.game = this.order[this.order.indexOf(this.game) + 1]
        this.change('brief')
      }
    }
  }

  input(p, msg, now) {
    if (!p.online || msg.round !== this.round) return
    if (this.phase === 'results' && msg.action === 'ready') this.ready.add(p.id)
    if (!this.engine || !this.participants.includes(p)) return
    // A buffered tap from an earlier prompt cannot post to a new one.
    if (
      (msg.type === 'act' || winter.includes(this.game)) &&
      msg.until !== undefined &&
      msg.until !== (this.engine.until ?? this.engine.view(p.id, now).until)
    )
      return
    if (msg.type === 'move') {
      if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return
      const length = Math.max(1, Math.hypot(msg.x, msg.y))
      this.lastMove.set(p.id, now)
      this.engine.input(p.id, { type: 'move', x: msg.x / length, y: msg.y / length, gas: msg.gas }, now)
    } else if (msg.type === 'act' && typeof msg.action === 'string') {
      this.engine.input(p.id, msg, now)
    }
    this.settle()
  }

  stop(id, now) {
    if (this.lastMove.delete(id)) this.engine?.input(id, { type: 'move', x: 0, y: 0 }, now)
  }

  tick(now, dt) {
    if (this.phase === 'draw' && now >= this.until) this.host('next', now)
    if (this.phase === 'countdown' && now >= this.until) {
      this.participants = this.players.filter((p) => p.online)
      if (!this.participants.length) return this.change('brief')
      for (const p of this.participants) this.competitors.add(p)
      this.engine = games[this.game](this.participants, now)
      this.change('playing')
    }
    if (!this.engine) return
    for (const [id, t] of this.lastMove) if (now - t >= 350) this.stop(id, now)
    this.engine.tick(now, dt)
    this.settle()
  }

  settle() {
    if (!this.engine?.result) return
    this.points = this.engine.result
    for (const p of this.participants) p.score += this.points[p.id] || 0
    if (this.mode !== 'single' && this.game === this.order.at(-1)) this.recordScores()
    this.engine = null
    this.change('results')
  }

  recordScores() {
    // A seat number or name may be reused. The player object is stable for
    // the lifetime of a phone's session, including reconnects and replays.
    const table = this.standings[this.mode]
    this.lastMode = this.mode
    const top = Math.max(...Array.from(this.competitors, (p) => p.score))
    for (const p of this.competitors) {
      const row = table.get(p) ?? {
        name: p.name,
        id: p.id,
        avatar: p.avatar,
        color: p.color,
        best: 0,
        runs: 0,
        wins: 0,
      }
      row.best = Math.max(row.best, p.score)
      row.runs++
      if (this.competitors.size > 1 && top > 0 && p.score === top) row.wins++
      table.set(p, row)
    }
    // Only the completed mode changes. Keep sorting off the 30 Hz view path.
    this.scoreboard[this.mode] = [...table.values()]
      .sort((a, b) => b.best - a.best || b.wins - a.wins)
      .slice(0, 12)
  }

  view(p, now) {
    const { phase, round, game, players, points } = this
    const active = !this.engine || !p || this.participants.includes(p)
    const data = active ? this.engine?.view(p?.id || null, now) : undefined
    // Phones can reconnect from any single snapshot. During play they need
    // their own identity, and only waiting jumpers need other players' names.
    const controller = p && phase === 'playing'
    return {
      phase,
      mode: this.mode,
      lastMode: phase === 'lobby' ? this.lastMode : undefined,
      scoreboard: phase === 'lobby' && !p ? this.scoreboard : undefined,
      order: this.order,
      round,
      game,
      players: !controller || (game === 'jump' && data?.waiting) ? players : undefined,
      me: p,
      ready: [...this.ready],
      points: controller ? undefined : points,
      until: phase === 'countdown' || phase === 'draw' ? this.until : undefined,
      watching: !active,
      data,
    }
  }
}
