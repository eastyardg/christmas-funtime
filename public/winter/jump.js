import { pine, cabin, lamp, sky, label, head } from './art.js'

const navy = '#10203b',
  blue = '#47739a',
  ice = '#85bddd',
  snow = '#c7edff'
const white = '#fff',
  gold = '#ffd460',
  lime = '#85fa34',
  red = '#ff575e'
const lip = 237,
  rampStart = 48
const clamp = (x) => Math.min(1, Math.max(0, x))
const ramp = (x) => 180 - 74 * Math.pow(clamp((lip - x) / (lip - rampStart)), 1.55)
const hill = (d) => 211 + 46 * (1 - Math.cos(Math.PI * clamp(d / 510)))
function approach(t) {
  const f = clamp(t / 3.3)
  return rampStart + (lip - rampStart) * (0.45 * f + 0.55 * f * f)
}

function rect(c, x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

// Use square-ended steps, even for the short moving limbs.
function line(c, x, y, x2, y2, w, color) {
  const count = Math.ceil(Math.max(1, Math.abs(x - x2), Math.abs(y - y2)))
  const pad = Math.floor(w / 2)
  c.fillStyle = color
  for (let i = 0; i <= count; i++) {
    c.fillRect(
      Math.round(x + ((x2 - x) * i) / count) - pad,
      Math.round(y + ((y2 - y) * i) / count) - pad,
      w,
      w,
    )
  }
}

function floodlight(c, x, y, h) {
  rect(c, x - 4, y - h, 8, h, navy)
  rect(c, x + 1, y - h, 2, h, blue)
  rect(c, x - 25, y - h - 9, 50, 25, navy)
  rect(c, x - 26, y - h - 12, 52, 4, white)
  const glow = c.createRadialGradient(x, y - h, 0, x, y - h, 62)
  glow.addColorStop(0, '#ffef92a0')
  glow.addColorStop(1, '#ffc24a00')
  rect(c, x - 62, y - h - 62, 124, 124, glow)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++) {
      rect(c, x - 22 + i * 9, y - h - 6 + j * 10, 7, 8, gold)
      rect(c, x - 22 + i * 9, y - h - 6 + j * 10, 6, 6, white)
    }
}

function gallery(c) {
  // A timber grandstand and scarf-clad spectators along the finishing hill.
  rect(c, 618, 235, 262, 100, '#244669')
  for (let row = 0; row < 3; row++) {
    const y = 234 + 17 * row
    rect(c, 618, y, 262, 6, snow)
    for (let i = 0; i < 17; i++) {
      const x = 619 + 16 * i + (row % 2) * 7
      const color = [red, gold, '#22c3b1', white, '#ac86ff'][((i + 1) * (row + 2)) % 5]
      const h = (3 * i + row) % 4
      rect(c, x, y - 9 - h, 12, 11 + h, color)
      rect(c, x + 2, y - 16 - h, 8, 8, '#fec694')
      rect(c, x + 1, y - 18 - h, 10, 4, navy)
      rect(c, x + 4, y - 21 - h, 4, 3, color)
      if (i % 3 === 1) line(c, x + 10, y - 7, x + 15, y - 16, 3, color)
    }
  }
  rect(c, 610, 270, 270, 24, navy)
  rect(c, 610, 270, 270, 4, snow)
  for (let i = 0; i < 12; i++) {
    const x = 620 + i * 22
    line(c, x, 279, x + 6, 284, 3, gold)
    line(c, x + 6, 284, x, 289, 3, gold)
  }
}

function village(c) {
  rect(c, 0, 0, 880, 442, blue)
  rect(c, 0, 0, 880, 34, '#13234b')
  c.save()
  c.translate(0, 34)
  sky(c, 880, 223)
  c.restore()
  for (let i = 0; i < 56; i++) {
    const x = i * 16
    pine(c, x, hill(x - lip) - 6, 41 + ((i * 43) % 32))
  }
  floodlight(c, 563, 221, 121)
  cabin(c, 393, 234, 68)
  cabin(c, 548, 260, 100)
  cabin(c, 482, 257, 58)
  lamp(c, 435, 247, 47)
  lamp(c, 596, 271, 57)
  pine(c, 343, 229, 83)
  pine(c, 459, 255, 65)
  floodlight(c, 828, 250, 147)
  gallery(c)
}

function rampTower(c) {
  for (let x = 15; x < lip - 26; x += 44) {
    for (let y = ramp(x + 44); y < 460; y += 52) {
      line(c, x, y, x + 44, y + 52, 6, '#294865')
      line(c, x + 44, y, x, y + 52, 5, blue)
      rect(c, x, y + 48, 44, 5, navy)
    }
    const y = ramp(x)
    rect(c, x - 4, y, 10, 344, navy)
    rect(c, x + 2, y, 3, 344, blue)
  }
  const green = approach(2.25)
  for (let x = -44; x <= lip; x++) {
    const y = ramp(x)
    rect(c, x, y + 8, 1, 16, navy)
    rect(c, x, y + 9, 1, 5, blue)
    rect(c, x, y - 8, 1, 17, ice)
    rect(c, x, y - 7, 1, 12, x >= green ? lime : snow)
    rect(c, x, y - 9, 1, 3, white)
    rect(c, x, y + 5, 1, 2, white)
    if (x % 18 === 0) rect(c, x, y + 15, 5, 3, x >= green ? lime : gold)
  }
  for (let x = green + 7; x < lip - 4; x += 15) {
    const y = ramp(x)
    line(c, x, y - 4, x + 4, y, 2, '#006329')
    line(c, x + 4, y, x, y + 3, 2, '#006329')
  }
  rect(c, lip - 4, 171, 5, 33, lime)
  rect(c, lip - 4, 174, 5, 6, white)
  rect(c, lip - 4, 186, 5, 6, white)
  rect(c, 15, 72, 8, 35, navy)
  rect(c, 16, 73, 5, 18, gold)
  rect(c, 4, 66, 34, 8, '#774343')
  rect(c, 3, 62, 36, 5, white)
}

function piste(c) {
  for (let x = lip - 12; x < 880; x += 2) {
    const y = hill(x - lip)
    rect(c, x, y - 14, 2, 240, ice)
    rect(c, x, y - 17, 2, 2, white)
    rect(c, x, y - 15, 2, 6, blue)
    rect(c, x, y - 10, 2, 25, snow)
    rect(c, x, y - 6, 2, 3, white)
    rect(c, x, y + 4, 2, 2, white)
    rect(c, x, y + 15, 2, 4, blue)
    rect(c, x, y + 19, 2, 21, '#26517c')
    rect(c, x, y + 39, 2, 4, navy)
    if (x % 14 === 1) rect(c, x, y + 20, 2, 4, ice)
    if (x % 26 === 1) rect(c, x, y - 14, 4, 4, gold)
  }
  for (let m = 10; m <= 170; m += 10) {
    const x = lip + m * 3.5,
      y = hill(x - lip)
    const color = m >= 120 ? red : blue
    line(c, x - 4, y - 10, x + 4, y + 14, 2, color)
    if (m % 30 === 0) {
      rect(c, x - 18, y + 17, 42, 19, navy)
      label(c, m + 'm', x + 3, y + 27, m >= 120 ? gold : white, 15)
    }
  }
}

let backdrop
function world(c) {
  if (!backdrop) {
    backdrop = document.createElement('canvas')
    backdrop.width = 880
    backdrop.height = 442
    const bg = backdrop.getContext('2d')
    bg.imageSmoothingEnabled = false
    village(bg)
    rampTower(bg)
    piste(bg)
    for (let i = 0; i < 18; i++) {
      const x = 229 + i * 42
      pine(bg, x, hill(x - lip) + 99, 38 + ((i * 7) % 19))
    }
    bg.translate(38, 101)
    rampTower(bg)
    piste(bg)
    cabin(bg, 305, 347, 80)
    cabin(bg, 390, 357, 101)
    for (let i = 0; i < 21; i++) {
      if (i < 10 || i > 16) pine(bg, i * 31 - 43, 348, i > 16 ? 27 + ((i * 13) % 15) : 52 + ((i * 23) % 39))
    }
  }
  c.drawImage(backdrop, 0, 0)
}

function skier(c, p, player, t) {
  const running = t < 3.3
  const landed = !running && p.landing >= 0
  const crash = p.style === 0
  const roll = clamp(p.landing / 1.45)
  const drift = (crash ? 26 : 44) * (1 - (1 - roll) ** 2)
  const x = running ? approach(t) : lip + p.distance + drift
  const ground = running ? ramp(x) : hill(x - lip)
  const y = ground - (running || landed ? 0 : p.altitude)
  const tilt = running
    ? (ramp(x + 2) - ramp(x - 2)) / 4
    : landed
      ? (hill(x - lip + 2) - hill(x - lip - 2)) / 4
      : clamp((t - 3.3) / 3) * 0.34 - 0.16 + 0.1 * p.lean
  const color = player.color

  // Shadow and telltale landing ring on the snow directly under this skier.
  rect(c, x - 19, ground + 1, 38, 4, '#24456573')
  if (!running && !landed) {
    const glow = c.createRadialGradient(x + 8, y - 18, 8, x + 8, y - 18, 49)
    glow.addColorStop(0, '#0f173a9c')
    glow.addColorStop(1, '#0f173a00')
    rect(c, x - 41, y - 67, 98, 98, glow)
    for (let i = 0; i < 9; i++) {
      const age = (i / 9 + t * 1.8) % 1
      const dx = 22 + age * 67
      rect(c, x - dx, y - dx * (tilt + 0.14) - (i % 4) * 3, 5 + (i % 3), 2, i % 2 ? white : color)
    }
  }
  if (!running && !landed && p.landing >= -0.88) {
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8 + t * 3
      rect(c, x + Math.cos(angle) * 32, ground + Math.sin(angle) * 7, 5, 3, '#008846')
      rect(c, x + Math.cos(angle) * 32, ground + Math.sin(angle) * 7 - 2, 5, 3, lime)
    }
  }

  c.save()
  c.translate(Math.round(x), Math.round(y))
  function ski(offset, dy, slope, tone) {
    const back = offset - 26,
      tip = offset + 27
    line(c, back, dy - 26 * slope, tip, dy + 27 * slope, 4, navy)
    line(c, back, dy - 26 * slope - 1, tip, dy + 27 * slope - 1, 2, tone)
    line(c, tip, dy + 27 * slope, tip + 4, dy + 27 * slope - 4, 3, navy)
  }
  function limb(a, b, w, tone) {
    line(c, ...a, ...b, w + 2, navy)
    line(c, ...a, ...b, w, tone)
  }
  let hip,
    shoulder,
    knee,
    hand,
    farHand,
    backFoot = [-4, -5],
    foot = [3, -3]
  if (running) {
    const push = p.jumped ? clamp((t - 3.02) / 0.28) : 0
    hip = [-6, -11 - push * 10]
    shoulder = [9, -18 - push * 13]
    knee = [8, -8 - push * 5]
    hand = [-10, -20]
    farHand = [-6, -15]
  } else if (crash) {
    hip = [-13, -7]
    shoulder = [-26, -6]
    knee = [2, -15]
    hand = [-40, -7]
    farHand = [-28, -16]
  } else if (landed && roll > 0.5) {
    hip = [0, -17]
    shoulder = [0, -32]
    knee = [4, -12]
    hand = [-15, -45]
    farHand = [15, -45]
  } else if (p.prepare || landed) {
    // Drop one knee and split the skis for a telemark landing.
    const dip = landed ? 5 * Math.sin(2 * Math.PI * roll) : 0
    hip = [-2, -17 + dip]
    shoulder = [3, -32 + dip]
    knee = [13, -12]
    hand = [-17, -29 + dip]
    farHand = [23, -25 + dip]
    foot = [12, -3 + 12 * tilt]
    backFoot = [-13, -5 - 13 * tilt]
  } else {
    const reach = 0.5 + 0.5 * p.lean
    hip = [3 + 10 * reach, -18 + reach * 7]
    shoulder = [6 + 23 * reach, -33 + reach * 18]
    knee = [3 + 4 * reach, -11 + reach * 4]
    hand = [shoulder[0] - 18, shoulder[1] - 1]
    farHand = [shoulder[0] - 14, shoulder[1] + 6]
  }
  const spread = running || landed || p.prepare ? 0 : 0.16
  ski(backFoot[0], backFoot[1] + 1, tilt - spread, white)
  ski(foot[0], foot[1] + 2, crash ? -0.8 : tilt + spread, color)
  limb(backFoot, hip, 6, '#2e5292')
  limb(foot, knee, 6, '#345d9b')
  limb(knee, hip, 6, color)
  limb(shoulder, farHand, 5, white)
  limb(hip, shoulder, 10, color)
  limb(shoulder, hand, 5, color)
  rect(c, hand[0] - 3, hand[1] - 3, 6, 6, white)
  rect(c, farHand[0] - 3, farHand[1] - 3, 6, 6, white)
  const hx = shoulder[0] + (crash ? -9 : 4),
    hy = shoulder[1] - (crash ? 3 : 10)
  const flap = Math.sin(t * 17) * 3
  line(c, ...shoulder, shoulder[0] - 18, shoulder[1] - 5 + flap, 5, red)
  line(c, shoulder[0] - 18, shoulder[1] - 5 + flap, shoulder[0] - 26, shoulder[1] - 4 - flap, 4, gold)
  head(c, player.avatar, Math.round(hx), Math.round(hy), 25)
  label(c, p.id, Math.min(880 - x - 61, hx + (running ? 32 : 0)), running ? hy - 4 : hy - 22, color, 17)
  c.restore()

  if (running || (landed && roll < 1)) {
    const count = landed && p.landing < 0.46 ? 28 : 10
    for (let i = 0; i < count; i++) {
      const age = (i * 0.53 + t * 2.4) % 1
      const dx = age * (crash ? 82 : 50)
      const bounce = Math.sin(age * Math.PI) * ((i % 7) + 1) * (count === 28 ? 4 : 1.5)
      const groundY = running ? ramp(x - dx) : hill(x - lip - dx)
      rect(c, x - dx - 10, groundY - bounce - 2, 2 + (i % 3), 2 + (i % 3), i % 3 ? white : ice)
    }
  }
  if (landed && p.style === 50 && roll < 1) {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4
      const size = 2 + (i % 3)
      rect(
        c,
        x + Math.cos(a) * roll * 76,
        y - 22 + Math.sin(a) * 22 - Math.sin(Math.PI * roll) * 65,
        size,
        size,
        i % 2 ? gold : lime,
      )
    }
  }
}

function panel(c, x, p, player, t) {
  const hot = p.cue.endsWith('now!')
  const done = p.points !== undefined
  const accent = hot ? lime : player.color
  rect(c, x, 6, 327, 56, '#071326ee')
  rect(c, x, 6, 5, 56, accent)
  head(c, player.avatar, x + 24, 21, 25)
  label(c, p.id + ' ' + player.name.slice(0, 10), x + 44, 21, player.color, 16, 'left')
  label(c, p.metres + ' m', x + 315, 21, white, 17, 'right')
  label(c, player.online ? p.cue : 'Offline', x + 12, 46, hot ? lime : white, 16, 'left')
  if (done) {
    label(c, '+' + p.points + ' pts', x + 315, 46, gold, 18, 'right')
    return
  }
  const run = t < 3.3
  const leaning = !run && p.landing < -1.35
  const progress = run ? t / 3.3 : leaning ? (p.lean + 1) / 2 : clamp(1 + p.landing / 1.35)
  const target = run ? 2.25 / 3.3 : leaning ? 0.9 : 1 - 0.88 / 1.35
  const offset = x + 204
  rect(c, offset, 42, 110, 9, blue)
  rect(c, offset + 110 * target, 42, Math.round(110 * (1 - target)), 9, lime)
  rect(c, offset + 110 * progress - 3, 38, 6, 17, navy)
  rect(c, offset + 110 * progress - 1, 38, 3, 17, white)
  if (leaning) label(c, '>>', offset - 5, 46, lime, 15, 'right')
}

function flag(c, t) {
  rect(c, 726, 126, 4, 94, navy)
  rect(c, 725, 122, 6, 6, gold)
  for (let i = 0; i < 22; i++) {
    const y = 131 + 3 * Math.sin(t * 5 - i * 0.35)
    rect(c, 730 + 2 * i, y, 2, 26, i >= 6 && i <= 9 ? '#175cab' : white)
    rect(c, 730 + 2 * i, y + 9, 2, 7, '#175cab')
  }
}

export function draw(c, data, players) {
  world(c)
  flag(c, data.t)
  for (let i = 0; i < 50; i++) {
    const x = (113 * i + data.t * 12) % 880
    const y = (73 * i + data.t * (18 + (i % 8))) % 442
    rect(c, x, y, 2, 2, '#ffffffae')
  }
  data.skiers.forEach((p, index) => {
    const player = players.find((candidate) => candidate.id === p.id)
    c.save()
    if (index) c.translate(38, 101)
    skier(c, p, player, data.t)
    c.restore()
    panel(c, index ? 545 : 8, p, player, data.t)
  })
  label(c, 'HEAT ' + data.heat + ' / ' + data.heats, 440, 21, white, 19)
  label(c, data.next.length ? 'NEXT  ' + data.next.join(' + ') : 'FINAL FLIGHT', 440, 45, gold, 15)
}
