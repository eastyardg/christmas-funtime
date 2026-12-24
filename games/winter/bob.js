import { existsSync } from 'node:fs'
import { course, padRadius, padSpacing } from '../../public/winter/bob/course.js'
import { clamp, frame, section } from '../../public/winter/bob/track.js'
import { tuning as config } from './bob/config.js'
import { newSled, step } from './bob/physics.js'
import { crewInput } from './bob/input.js'
import { telemetry } from './bob/telemetry.js'

const audio = ['run', 'scrape'].every((id) =>
  existsSync(new URL('../../public/winter/bob-' + id + '.mp3', import.meta.url)),
)
const timeout = 60_000
const { length } = course

function sled(name) {
  return { ...newSled(course), name, crew: [], cue: 0, hold: 0, finish: null, rank: 1 }
}

function coach(s) {
  s.hold -= config.step
  if (s.hold > 0) return
  const f = frame(course, s.metres + s.speed * 0.45)
  const turn = f.curvature * s.speed * s.speed
  const correction =
    (turn * Math.cos(f.bank) - config.gravity * Math.sin(f.bank)) * 0.085 - 0.82 * s.u - 0.65 * s.cross
  const next = Math.abs(correction) > 0.46 ? Math.sign(correction) : s.cue * correction > 0.14 ? s.cue : 0
  if (next !== s.cue) {
    s.cue = next
    s.hold = 0.26
  }
}

function drive(s, elapsed) {
  if (s.finish !== null) {
    if (s.speed > 0) {
      step(s, course, 0)
      s.speed = Math.max(0, s.speed - config.brake * config.step)
      if (s.metres >= length + course.runout - 8) s.speed = 0
    }
    return
  }
  if (!s.crew.some((r) => r.player.online)) return
  const previous = s.metres
  step(s, course, crewInput(s.crew))
  coach(s)
  const pad = (Math.floor(previous / padSpacing) + 1) * padSpacing
  if (s.metres >= pad && pad < length && Math.abs(s.u) <= padRadius && !s.recovering && !s.lift) {
    s.hits++
    s.boost = config.padDuration
  }
  if (s.metres >= length) s.finish = elapsed - (config.step * (s.metres - length)) / (s.metres - previous)
}

function ahead(a, b) {
  if (a.finish !== null && b.finish !== null) return a.finish < b.finish
  return a.metres > b.metres
}

export function create(players, now) {
  const until = now + timeout
  const count = players.length <= 3 ? players.length : players.length < 6 ? 2 : 3
  const teams = ['Puna', 'Kulta', 'Minttu'].slice(0, count).map(sled)
  // All riders in a sled see the same physics sample as the TV.
  const samples = new Map()
  function sample(team) {
    if (!samples.has(team)) samples.set(team, telemetry(team))
    return samples.get(team)
  }
  const seats = new Map()
  players.forEach((player, index) => {
    const team = teams[Math.floor((index * count) / players.length)]
    const rider = { player, x: 0 }
    team.crew.push(rider)
    seats.set(player.id, { team, rider })
  })
  let ceremony = null,
    steps = 0
  const game = {
    until,
    result: null,
    input(id, msg) {
      const seat = seats.get(id)
      if (!game.result && seat && msg.type === 'move' && Number.isFinite(msg.x))
        seat.rider.x = seat.rider.player.online ? clamp(msg.x, -1, 1) : 0
    },
    tick(time) {
      if (game.result) return
      const target = Math.floor((Math.min(time, until) - now) / 1000 / config.step + 1e-7)
      if (target > steps) samples.clear()
      while (steps < target) {
        ++steps
        for (const team of teams) drive(team, steps * config.step)
      }
      for (const team of teams) team.rank = 1 + teams.filter((other) => ahead(other, team)).length
      if (ceremony === null && teams.every((t) => t.finish !== null)) ceremony = time + 1800
      if (time >= until || (ceremony !== null && time >= ceremony)) game.advance()
    },
    advance() {
      if (game.result) return
      game.result = {}
      for (const team of teams) {
        const finishBonus = team.finish === null ? 0 : [105, 65, 35][team.rank - 1]
        const points =
          Math.round((165 * Math.min(team.metres, length)) / length) + 8 * team.hits + finishBonus
        for (const { player } of team.crew) game.result[player.id] = points
      }
    },
    view(id) {
      if (id !== null) {
        const team = seats.get(id)?.team
        if (!team) return { until, waiting: true, cue: 'Seuraa kisaa', feedback: '', action: '' }
        const done = team.finish !== null
        const instruction = team.recovering
          ? 'Tasataan'
          : team.scrape
            ? 'Seinäosuma!'
            : ['Kallista vasemmalle', 'Suorista', 'Kallista oikealle'][team.cue + 1]
        return {
          until,
          waiting: done,
          action: '',
          sled: sample(team),
          audio,
          cue: team.name + ' · ' + (done ? 'Maalissa!' : instruction),
          feedback:
            '#' +
            team.rank +
            ' · ' +
            (done
              ? team.finish.toFixed(2).replace('.', ',') + ' s'
              : Math.round(team.speed * 3.6) + ' km/h') +
            ' · ' +
            team.hits +
            ' vauhtinuolta',
        }
      }
      return {
        until,
        length,
        padSpacing,
        padRadius: padRadius / 2.9,
        teams: teams.map((team) => {
          const f = frame(course, team.metres)
          const limit = section(f, team.u).end - config.halfGauge
          return {
            name: team.name,
            sled: sample(team),
            ids: team.crew.map((r) => r.player.id),
            metres: +Math.min(team.metres, length).toFixed(2),
            speed: Math.round(team.speed * 3.6),
            x: +(team.u / limit).toFixed(4),
            lean: +team.lean.toFixed(2),
            cue: team.cue,
            rank: team.rank,
            finish: team.finish,
            hits: team.hits,
            boost: team.boost > 0,
            scrape: team.scrape > 0,
            balance: team.balance,
            recovering: team.recovering > 0,
          }
        }),
      }
    },
  }
  return game
}
