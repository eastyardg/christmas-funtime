import { pine, head, label } from './art.js'
import { panorama } from './panorama.js'
import { course, padRadius, padSpacing } from './bob/course.js'
import { frame, position } from './bob/track.js'

const palettes = {
  Puna: ['#ff686e', '#e3294e', '#801841'],
  Kulta: ['#ffe059', '#ed941a', '#974026'],
  Minttu: ['#59ffcd', '#00bda6', '#006b74'],
}
const chalk = '#faffff'
const lime = '#9bff41'
const blue = '#072741'
const floor = 442
const round = Math.round

function block(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(round(x), round(y), round(w), round(h))
}

// Canvas fallback for TVs without WebGL 2. Project both walls and the ice
// from the actual course so banks, turns and boost pads follow the race.
function track(c, s, width) {
  const centre = frame(course, s.metres)
  const eye = position(centre, s.u * 0.65, 0)
  const focus = Math.min(300, width * 0.76)
  function project(p) {
    const dx = p.x - eye.x,
      dz = p.z - eye.z
    const ahead = dx * centre.sin - dz * centre.cos
    const scale = focus / Math.max(0.4, 5.4 + ahead)
    return {
      x: width / 2 + (dx * centre.cos + dz * centre.sin) * scale,
      y: 176 + (eye.y + 2.3 - p.y - ahead * Math.tan(centre.grade)) * scale,
      scale,
    }
  }
  const sky = panorama()
  const offset = round(width / 2 - centre.heading * 260)
  for (let i = Math.floor(-offset / 1640); offset + i * 1640 < width; i++)
    c.drawImage(sky, offset + 1640 * i, -174, 1640, 410)
  block(c, '#b1ceea', 0, 235, width, 162)
  let far
  for (let m = Math.floor(s.metres) + 66; m >= s.metres - 4.9; m--) {
    const f = frame(course, m)
    const half = f.width / 2
    const row = [
      -half - f.left,
      -half - f.left * 0.87,
      -half - f.left * 0.52,
      -half,
      -padRadius,
      -0.03,
      0.03,
      padRadius,
      half,
      half + f.right * 0.52,
      half + f.right * 0.87,
      half + f.right,
    ].map((u) => project(position(f, u)))
    if (m % 5 === 0) {
      for (const side of [-1, 1]) {
        const edge = row[side < 0 ? 0 : row.length - 1]
        const x = edge.x + side * edge.scale * 3.4
        if (x > -160 && x < width + 160)
          pine(c, x, edge.y + edge.scale * 2, Math.min(300, edge.scale * (6 + Math.sin(m))))
      }
    }
    if (far) {
      const stripe = m % 8 < 4 ? '#ef3550' : chalk
      const pad = round(m / padSpacing) * padSpacing
      const boost = pad > 0 && pad < course.length && Math.abs(m - pad) < 5
      const ice = boost ? (m % 2 ? lime : '#056876') : '#b5e3fc'
      const colors = [
        stripe,
        '#5086ae',
        '#86b7d8',
        '#a6d8f6',
        ice,
        Math.abs(m - course.length) < 1 ? blue : chalk,
        ice,
        '#a6d8f6',
        '#86b7d8',
        '#5086ae',
        stripe,
      ]
      for (let i = 0; i < colors.length; i++) {
        c.fillStyle = c.strokeStyle = colors[i]
        c.beginPath()
        c.moveTo(row[i].x, row[i].y)
        c.lineTo(row[i + 1].x, row[i + 1].y)
        c.lineTo(far[i + 1].x, far[i + 1].y)
        c.lineTo(far[i].x, far[i].y)
        c.closePath()
        c.fill()
        c.stroke()
      }
    }
    far = row
  }
  return project(position(centre, s.u, s.lift))
}

function spray(c, x, meters, boost, scrape, side) {
  for (let i = 0; i < 18; i++) {
    const age = (meters * 0.13 + i * 0.37) % 1
    const px = x + side * (11 + age * (8 + (i % 5) * 4))
    const py = 336 + age * (boost ? 85 : 46) - (i % 7) * 4
    block(
      c,
      scrape ? (i % 2 ? '#fff4bd' : '#ffae45') : boost ? lime : chalk,
      px,
      py,
      (i % 3) + 1,
      2 + age * (boost ? 9 : 2),
    )
  }
}

function helmet(c, x, y, color, body) {
  c.save()
  c.translate(round(x), round(y))
  // Rear of the helmet, individual racing stripe and shoulder pads.
  block(c, blue, -12, -1, 24, 10)
  block(c, body, -10, -1, 20, 7)
  block(c, blue, -7, -15, 14, 17)
  block(c, blue, -9, -12, 18, 12)
  block(c, '#527091', -7, -11, 14, 9)
  block(c, chalk, -5, -14, 10, 4)
  block(c, '#d7f3ff', -7, -11, 14, 4)
  block(c, color, -7, -7, 14, 4)
  block(c, color, -2, -14, 4, 8)
  block(c, chalk, -6, -11, 3, 3)
  block(c, blue, -3, -5, 6, 2)
  c.restore()
}

function sled(c, team, members, contact) {
  c.save()
  c.translate(contact.x, contact.y)
  c.rotate(-team.sled.roll)
  c.translate(0, -328)
  const x = 0
  const [light, mid, dark] = palettes[team.name]
  const lean = team.lean
  const nose = 294 - members.length * 11
  for (const side of [-1, 1]) {
    const sparks = side === Math.sign(team.x) && team.scrape
    spray(c, x, team.metres, team.boost, sparks, side)
  }
  block(c, '#5081ac', x - 18, 335, 40, 11)
  block(c, '#79a7ca', x - 12, 346, 26, 3)
  // The hull tapers toward the nose. Trim and runners stay on the ice as
  // each helmet shifts its weight with the team.
  for (let y = nose; y <= 338; y += 3) {
    const t = (y - nose) / (338 - nose)
    const w = 12 + round(t * 10)
    const centre = x + round((1 - t) * lean * 8)
    block(c, blue, centre - w, y, w * 2, 3)
    block(c, mid, centre - w + 2, y, w * 2 - 4, 3)
    block(c, dark, centre + w - 6, y, 4, 3)
    block(c, light, centre - w + 3, y, 3, 3)
    block(c, blue, centre - w + 7, y, (w - 7) * 2, 3)
  }
  members.forEach((player, index) => {
    const row = members.length - 1 - index
    const y = 309 - row * 17
    helmet(c, x + lean * (7 + row * 2), y, player.online ? player.color : '#636879', mid)
  })
  block(c, dark, x - 20, 319, 40, 18)
  block(c, mid, x - 20, 317, 40, 14)
  block(c, light, x - 19, 317, 38, 3)
  for (const side of [-1, 1]) {
    block(c, chalk, x + side * 14 - 3, 322, 6, 5)
    block(c, blue, x + side * 14 - 3, 337, 6, 8)
    block(c, '#c7edff', x + side * 14 - 3, 339, 4, 4)
  }
  block(c, blue, x - 7, 323, 14, 9)
  block(c, team.boost ? lime : '#ff5960', x - 5, 325, 10, 5)
  c.restore()
}

function hud(c, team, members, width, length) {
  const color = palettes[team.name][0]
  const mid = width / 2
  block(c, '#051a30', 0, 0, width, 51)
  label(c, team.name.toUpperCase(), 9, 13, color, 17, 'left')
  label(c, '#' + team.rank, width - 10, 13, chalk, 19, 'right')
  const pitch = members.length === 4 ? 61 : 66
  let x = mid - ((members.length - 1) * pitch) / 2
  for (const player of members) {
    head(c, player.avatar, x - 16, 35, 20)
    label(c, player.id, x + 11, 35, player.online ? player.color : '#8498af', 16)
    x += pitch
  }
  block(c, '#193d5e', 0, 51, width, 5)
  block(c, color, 0, 51, (width * team.metres) / length, 5)
  label(c, round(team.metres) + ' m', mid, 13, chalk, 16)
  if (team.finish !== null) {
    block(c, '#041931eb', mid - 114, 154, 228, 86)
    block(c, color, mid - 114, 154, 228, 4)
    label(c, '#' + team.rank + '  MAALI', mid, 180, color, 24)
    label(c, team.finish.toFixed(2).replace('.', ',') + ' s', mid, 212, chalk, 25)
  }
  block(c, '#051a30', 0, 388, width, 54)
  block(c, color, 0, 439, width, 3)
  if (team.finish !== null) {
    label(c, team.hits + ' / 9 NUOLTA', mid, 414, lime, 19)
    return
  }
  const cue = team.cue < 0 ? '<<  VASEN' : team.cue > 0 ? 'OIKEA  >>' : 'SUORAAN'
  label(c, cue, mid, 404, team.cue ? '#ffe669' : chalk, 22)
  label(c, team.speed + ' km/h', mid - 12, 426, chalk, 16, 'right')
  const status = team.recovering
    ? 'TASAUS'
    : team.scrape
      ? 'SEINÄ!'
      : team.boost
        ? 'VAUHTIA!'
        : Math.round(team.balance * 100) + '% vakaa'
  label(c, status, mid + 12, 426, team.scrape ? '#ff737b' : lime, 16, 'left')
}

export function drawOverlay(c, data, players) {
  const width = 880 / data.teams.length
  data.teams.forEach((team, i) => {
    const x = round(width * i)
    const w = round(width * (i + 1)) - x
    c.save()
    c.translate(x, 0)
    hud(
      c,
      team,
      team.ids.map((id) => players.find((p) => p.id === id)),
      w,
      data.length,
    )
    if (i) block(c, '#010c16', 0, 0, 4, floor)
    c.restore()
  })
}

export function draw(c, data, players) {
  const width = 880 / data.teams.length
  c.imageSmoothingEnabled = false
  block(c, blue, 0, 0, 880, floor)
  data.teams.forEach((team, idx) => {
    const x = round(idx * width)
    const w = round((idx + 1) * width) - x
    c.save()
    c.translate(x, 0)
    c.beginPath()
    c.rect(0, 0, w, floor)
    c.clip()
    const members = team.ids.map((id) => players.find((p) => p.id === id))
    if (team.sled) {
      const contact = track(c, team.sled, w)
      sled(c, team, members, contact)
    } else label(c, 'Käynnistä palvelin uudelleen', w / 2, 220, chalk, 17)
    c.restore()
  })
  drawOverlay(c, data, players)
}
