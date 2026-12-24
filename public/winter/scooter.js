import { coursePoint, lapLength, mapHalf } from './trail.js'
export { coursePoint } from './trail.js'
import { pine, cabin, lamp, sky, label } from './art.js'

const horizon = 110
const lime = '#9bff2c'
const gold = '#ffdb69'
const ink = '#10203b'
function box(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
function oval(c, color, x, y, rx, ry) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
}

// The mountain panorama, far treeline and luminous lakes are static.
let backdrop
function panorama() {
  if (backdrop) return backdrop
  backdrop = document.createElement('canvas')
  backdrop.width = 880
  backdrop.height = 442
  const c = backdrop.getContext('2d')
  sky(c, 880, horizon)
  const lake = c.createLinearGradient(0, horizon, 0, 442)
  lake.addColorStop(0, '#9ccfe6')
  lake.addColorStop(0.35, '#4385ad')
  lake.addColorStop(1, '#1d547e')
  box(c, lake, 0, horizon, 880, 442 - horizon)
  for (let i = 0; i < 350; i++) {
    const x = (137 * i) % 880,
      y = horizon + ((i * 71) % 330)
    box(c, '#e8ffff40', x, y, 4 + (i % 7) * 4, 1 + (i % 2))
  }
  for (let x = 0; x < 900; x += 8) pine(c, x, horizon + 3, 10 + ((x * 3) % 19))
  for (const x of [18, 88, 140, 740, 792, 862]) {
    const w = 34 + (x % 28)
    oval(c, '#e3f7ff', x, horizon + 5, w, 7)
    cabin(c, x, horizon + 4, w)
  }
  return backdrop
}

// Keep distant bends on the small screen even during a hairpin.
function projector(t) {
  const origin = coursePoint(t)
  const rightX = -Math.sin(origin.angle),
    rightY = Math.cos(origin.angle)
  return function section(at) {
    const d = at - t
    const y = Math.round(380 - (99 * d) / (1 + 0.13 * d))
    const depth = (y - horizon) / (380 - horizon)
    const scale = 0.61 + 0.39 * depth
    const p = coursePoint(at)
    const curve = (p.x - origin.x) * rightX + (p.y - origin.y) * rightY
    const x = 440 + 52 * Math.tanh(curve / 145)
    const w = 380 * scale
    return { x, y, scale, w, left: x - w / 2, right: x + w / 2 }
  }
}

function surface(c, t, section) {
  for (let y = horizon; y < 442; y += 2) {
    const h = 380 - y
    const at = t + h / (99 - 0.13 * h)
    const s = section(at)
    // Raised powder shoulders.
    const bank = 27 + 63 * s.scale
    box(c, '#47739a', s.left - bank, y, s.w + 2 * bank, 2)
    box(c, '#97cce5', s.left - bank + 13, y, s.w + 2 * bank - 26, 2)
    box(c, '#e4fbff', s.left - 22, y, s.w + 44, 2)

    box(c, '#afdbee', s.left + 3, y, s.w - 6, 2)
    box(c, '#caedfa', s.left + s.w * 0.12, y, s.w * 0.74, 2)
  }
  // Repeating snow flecks moving with the world, not the camera.
  for (let i = Math.floor(t * 68) - 36; i < (t + 4.25) * 68; i++) {
    const s = section(i / 68)
    const frac = ((i * 397 + 51000) % 509) / 509
    box(c, i % 3 ? '#ffffffbd' : '#77b4d880', s.left + frac * s.w, s.y, 3, i % 2 ? 1 : 4)
  }
}

function shoulders(c, t, section) {
  for (let i = Math.floor((t + 4.18) * 3); i >= (t - 0.56) * 3; i--) {
    const s = section(i / 3)
    for (const side of [-1, 1]) {
      const edge = side === -1 ? s.left : s.right
      const x = Math.round(edge + side * 48 * s.scale)
      const h = Math.round((49 + ((i * 7 + 34) % 22)) * s.scale)
      const n = i + 12 + side
      oval(c, '#5396b6', x + side * 18, s.y, h * 0.8, h / 8)
      if (n % 11 === 0) cabin(c, x + side * 10, s.y, h * 1.38)
      else pine(c, x + (n % 3) * side * 9, s.y, h)
      if (n % 3 === 1) pine(c, x + side * 46, s.y + 8, h * 0.75)
      const postX = edge + side * 15 * s.scale
      if (n % 4 === 0) lamp(c, postX, s.y, s.scale * 46)
      else {
        box(c, ink, postX, s.y - 17 * s.scale, 3, 18 * s.scale)
        box(c, gold, postX, s.y - 16 * s.scale, 3, 5)
      }
    }
  }
}

function gate(c, s, target, radius, mark) {
  const x = s.x + (target * s.w) / 2
  const y = s.y
  const half = Math.round((radius * s.w) / 2)
  const color = mark === '-' ? '#ff4a49' : lime
  const height = Math.round(36 * s.scale)
  // Two flags flank a green threshold. Aim the middle of the sled between them.
  oval(c, '#68ba588f', x, y, half + 3, 6)
  box(c, '#145d46', x - half, y - 2, half * 2, 5)
  box(c, color, x - half, y - 2, half * 2, 3)
  for (const sign of [-1, 1]) {
    const p = x + sign * half
    box(c, ink, p - 2, y - height, 5, height + 1)
    box(c, '#ff782c', p - 1, y - height, 3, height)
    box(c, '#fff', p - 1, y - 8, 3, 5)
    box(c, ink, p - 4, y - 2, 9, 3)
    const pitch = Math.round(5 * s.scale)
    box(c, '#11522f', p - pitch, y - height, 2 * pitch + 1, 3 * pitch + 3)
    box(c, color, p - pitch + 1, y - height + 1, 2 * pitch - 1, 3 * pitch)
    box(c, '#fff', p - pitch + 1, y - height + 1, 2, 2 * pitch)
    box(c, '#fff', p - 1, y - height - 2, 3, 2)
    if (!mark) {
      for (let k = 0; k < 4; k++) {
        const a = x + sign * k * 3
        box(c, '#22864f', a - 2, y + 5 + k * 2, 5, 4)
        box(c, lime, a - 2, y + 5 + k * 2, 5, 2)
      }
    }
  }
}

function finishLine(c, s, text) {
  const cells = Math.round(s.w / 12)
  const w = s.w / cells
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < cells; i++) {
      box(c, (i + j) % 2 ? '#fff' : ink, s.left + i * w, s.y + j * 6 - 9, w + 1, 6)
    }
  }
  label(c, text, s.x, s.y - 24, gold, 21)
}

// Rear-view snowmobile. Each ski moves with the steering, while the rider
// leans into the turn. The plume is longer and gold during a boost.
function sled(c, x, y, color, lean, turbo, time) {
  const tilt = Math.round(lean * 5)
  c.save()
  c.translate(x, y)
  oval(c, '#3266a77a', 0, 2, 24, 8)
  for (let k = 0; k < 20; k++) {
    const z = (time * 3.8 + k * 0.19) % 1
    const side = k % 2 ? 1 : -1
    const d = side * (8 + z * ((7 * k) % 19)) - tilt * z * 2
    box(c, turbo && k % 3 ? gold : '#fff', d, z * (turbo ? 37 : 22), 2 + (k % 3), 3)
  }
  box(c, '#10213b', -9, -9, 18, 19)
  for (let j = 0; j < 4; j++) box(c, '#3a5373', -7, j * 4 - 6, 14, 2)
  for (const sign of [-1, 1]) {
    const sx = sign * 16
    box(c, ink, sx + tilt - 3, -23, 6, 16)
    box(c, color, sx + tilt - 2, -22, 4, 10)
    box(c, ink, sx - 3, -11, 6, 12)
    box(c, '#5d7898', sx - 2, -8, 4, 7)
  }
  box(c, '#162742', tilt - 13, -25, 26, 18)
  box(c, color, tilt - 10, -27, 20, 17)
  box(c, ink, -15, -16, 30, 21)
  box(c, color, -14, -14, 28, 15)
  box(c, '#00000066', -14, -5, 28, 6)
  box(c, '#192946', -11, -9, 22, 5)
  box(c, '#ff2c40', -7, -4, 14, 6)
  box(c, '#ffe6ad', -5, -4, 10, 2)
  if (turbo) {
    for (const dx of [-13, 9]) {
      box(c, '#ffa62b', dx, 3, 5, 19 + (Math.floor(time * 32) % 8))
      box(c, '#fff2a1', dx + 1, 2, 3, 14)
    }
  }
  c.translate(tilt, Math.round(Math.sin(time * 19) * 0.7))
  box(c, ink, -13, -26, 26, 15)
  box(c, color, -11, -24, 22, 10)
  box(c, ink, -7, -22, 14, 9)
  box(c, '#f1faff', -7, -16, 14, 3)
  box(c, '#07182e', -10, -38, 20, 15)
  box(c, '#07182e', -7, -41, 14, 19)
  box(c, color, -8, -37, 16, 11)
  box(c, color, -6, -39, 12, 4)
  box(c, '#fff', -2, -39, 4, 12)
  box(c, '#ffffff94', -7, -36, 3, 4)
  c.restore()
}

// Keep the phone's snowmobile at a fixed depth, with a larger view of the
// next turn. Draw at integer world coordinates before scaling the finished art.
let phoneFrame
export function drawPhone(ctx, course, player) {
  if (!phoneFrame) {
    phoneFrame = document.createElement('canvas')
    phoneFrame.width = 530
    phoneFrame.height = 424
  }
  const c = phoneFrame.getContext('2d')
  const { t, x, v, marks, recent, finish, gates, radius } = course
  c.save()
  c.imageSmoothingEnabled = false
  c.translate(-175, 0)
  c.drawImage(panorama(), 0, 0)
  const section = projector(t)
  surface(c, t, section)
  shoulders(c, t, section)
  const line = course.lap * course.lapLength
  if (line - t < 4.2) finishLine(c, section(line), line === finish ? 'MAALI' : 'KRS ' + (course.lap + 1))
  for (const g of gates.slice().reverse()) {
    gate(c, section(g.at), g.x, radius, g.at <= t ? marks.at(-1) : '')
  }
  const s = section(t)
  const boost = recent && marks.endsWith('+')
  c.translate(Math.round(s.x + (x * s.w) / 2), s.y)
  c.scale(1.3, 1.3)
  sled(c, 0, 0, player.color, v / 1.43, boost, t)
  c.restore()

  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(phoneFrame, 0, 0, 400, 320)
  for (let i = 0; i < course.totalGates; i++) {
    const mark = marks[i]
    box(ctx, mark === '+' ? lime : mark === '-' ? '#ff606e' : '#7188ae', 12 + i * 12, 12, 9, 8)
  }
  label(ctx, 'KRS ' + course.lap + '/' + course.laps, 390, 15, '#fff', 16, 'right')
  if (recent) label(ctx, boost ? 'VAUHTIA!' : 'OHI', 200, 21, boost ? gold : '#ff8583', 18)
  ctx.restore()
}

// TV overhead map. All racers follow the same course; players can spot
// their matching helmet and watch a good gate turn into a visible lead.
function road(c, color, width, offset = 0, dash = []) {
  c.beginPath()
  for (let i = 0; i < 480; i++) {
    const { x, y } = coursePoint((i * lapLength) / 480, offset)
    if (i) c.lineTo(x, y)
    else c.moveTo(x, y)
  }
  c.closePath()
  c.strokeStyle = color
  c.lineWidth = width
  c.setLineDash(dash)
  c.stroke()
  c.setLineDash([])
}

function finishChecks(c) {
  const pos = coursePoint(0)
  c.save()
  c.translate(pos.x, pos.y)
  c.rotate(pos.angle + Math.PI / 2)
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 3; j++) box(c, (i + j) % 2 ? ink : '#fff', i * 6 - 48, j * 6 - 9, 6, 6)
  c.restore()
}

function overheadGate(c, g, radius) {
  const p = coursePoint(g.at, g.x)
  const half = Math.round(mapHalf * radius)
  c.save()
  c.translate(p.x, p.y)
  c.rotate(p.angle + Math.PI / 2)
  box(c, '#14634e', -half, -4, 2 * half, 8)
  box(c, lime, -half, -2, 2 * half, 4)
  for (const sign of [-1, 1]) {
    const x = sign * half
    box(c, ink, x - 4, -6, 9, 13)
    box(c, '#ff5538', x - 3, -4, 7, 9)
    box(c, '#fff', x - 2, -3, 4, 3)
    box(c, '#1c5d3f', x + 3 * sign, 0, sign * 10, 8)
    box(c, lime, x + 3 * sign, -1, sign * 9, 6)
    for (let k = 0; k < 4; k++) {
      box(c, '#236341', sign * k * 3 - 2, 7 + k * 2, 5, 5)
      box(c, lime, sign * k * 3 - 2, 7 + k * 2, 5, 3)
    }
  }
  c.restore()
}

function lake(c, random) {
  // A cutout in the infield opens onto the frozen lake.
  for (let j = -54; j < 54; j += 3) {
    const r = Math.round(157 * Math.sqrt(1 - (j / 54) ** 2))
    const x = 444 + Math.floor(12 * Math.cos(j / 12))
    box(c, '#c8f4ff', x - r - 9, 216 + j, 2 * r + 18, 3)
    box(c, '#4499ba', x - r, 216 + j, 2 * r, 3)
    box(c, '#22648f', x - r + 8, 216 + j, Math.max(1, 2 * r - 18), 3)
    box(c, '#2a779b', x - r * 0.52, 216 + j, r * 0.87, 3)
  }
  for (let i = 0; i < 50; i++) {
    const a = random() * Math.PI * 2,
      r = random()
    const x = 441 + r * 130 * Math.cos(a),
      y = 216 + r * 45 * Math.sin(a)
    for (let j = 0; j < 4; j++) box(c, '#a4eaff63', x + j * 4, y - j * 2, 5, 2)
  }
  for (let i = 0; i < 10; i++) {
    box(c, '#362235', 320 + i * 5, 205, 5, 24)
    box(c, '#bd794f', 320 + i * 5, 205, 4, 21)
    box(c, '#e7ab73', 320 + i * 5, 207, 4, 2)
  }
  lamp(c, 361, 209, 29)
  lamp(c, 361, 229, 29)
}

let circuit
function map(data) {
  if (circuit) return circuit
  circuit = document.createElement('canvas')
  circuit.width = 880
  circuit.height = 442
  const c = circuit.getContext('2d')
  let seed = 1807
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  box(c, '#47739a', 0, 0, 880, 442)
  for (let i = 0; i < 2200; i++) {
    const x = random() * 880,
      y = random() * 411
    box(c, '#a4d6fa24', x, y, 18, 8)
    box(c, '#cef7ff75', x, y, 2, 2)
  }
  for (let row = 0; row < 20; row++) {
    for (let i = 0; i < 39; i++) {
      const x = Math.round(i * 23 + random() * 11)
      const y = Math.round(row * 23 + random() * 13)
      if (y > 145 && y < 270 && x > 240 && x < 663) continue
      pine(c, x, y, 32 + random() * 28)
    }
  }
  lake(c, random)
  for (const [x, y, w] of [
    [230, 227, 75],
    [280, 248, 55],
    [659, 211, 79],
    [611, 243, 54],
  ]) {
    oval(c, '#82bad4', x, y, w * 0.63, 10)
    cabin(c, x, y, w)
  }
  for (const [x, y, h] of [
    [183, 228, 48],
    [255, 185, 44],
    [311, 211, 40],
    [331, 248, 53],
    [574, 196, 50],
    [636, 245, 49],
    [692, 224, 43],
  ])
    pine(c, x, y, h)
  road(c, '#729ac5', 2 * mapHalf + 23)
  road(c, '#eefaff', 2 * mapHalf + 14)
  road(c, '#c2dff4', 2 * mapHalf)
  road(c, '#b0d5ed', 1.62 * mapHalf)
  for (let i = 0; i < 1400; i++) {
    const p = coursePoint(random() * lapLength, random() * 1.9 - 0.95)
    box(c, i % 3 ? '#ffffffa8' : '#6da4c34c', p.x, p.y, (i % 2) + 1, 2)
  }
  finishChecks(c)
  for (const g of data.gates) if (g.at < data.lapLength) overheadGate(c, g, data.radius)
  for (let i = 0; i < 22; i++) {
    const p = coursePoint((lapLength * i) / 22, -1.26)
    lamp(c, p.x, p.y, 25)
  }
  for (const x of [393, 519]) {
    box(c, ink, x, 210, 6, 32)
    box(c, '#e1a15e', x + 1, 210, 3, 32)
  }
  box(c, ink, 380, 195, 156, 38)
  box(c, '#caecfd', 377, 192, 161, 5)
  box(c, '#fff', 380, 191, 148, 3)
  for (let i = 0; i < 11; i++) box(c, i % 2 ? gold : '#ff4256', 385 + 14 * i, 229, 5, 3)
  return circuit
}

export function positions(data, players) {
  const placed = []
  for (const rider of data.riders) {
    const player = players.find((p) => p.id === rider.id)
    const t = Math.min(rider.t, data.finish)
    const p = coursePoint(t, rider.x)
    // Keep tied riders visible. Only the display offsets crowded sprites;
    // the true gate crossing is always evaluated by the race simulation.
    let { x, y } = p
    // Measure separation in map pixels. At the start four riders share
    // exactly one point, and the lateral room changes with track width.
    const gap = 18
    let best = 0
    for (const shift of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const offset = rider.x + (shift * (gap + 1)) / mapHalf
      if (Math.abs(offset) > 0.99) continue
      const q = shift ? coursePoint(t, offset) : p
      const space = Math.min(...placed.map((a) => Math.hypot(a.x - q.x, a.y - q.y)))
      if (space > best) {
        x = q.x
        y = q.y
        best = space
      }
      if (space >= gap) break
    }
    placed.push({ rider, player, x, y, angle: p.angle })
  }
  return placed
}

function raceHud(c, data, racers) {
  box(c, '#06162b', 0, 404, 880, 38)
  label(c, 'ERÄ ' + data.heat + ' / ' + data.heats, 458, 213, gold, 20)
  const w = Math.min(260, 880 / racers.length)
  racers.forEach(({ player, rider }, i) => {
    const x = Math.floor(440 + (i - (racers.length - 1) / 2) * w)
    const caption = !player.online ? 'POIS' : rider.done ? 'MAALI' : 'KRS ' + rider.lap + '/' + data.laps
    label(c, rider.id, x - 102, 423, player.color, 17, 'left')
    label(c, caption, x - 62, 423, '#fff', 15, 'left')
    for (let k = 0; k < data.gates.length; k++) {
      const mark = rider.marks[k]
      const a = x + 6 + k * 6 + Math.floor(k / 5) * 4
      box(c, mark === '+' ? lime : mark === '-' ? '#ff646c' : '#466482', a, 418, 5, 11)
      if (mark === '-') box(c, ink, a + 1, 422, 3, 2)
    }
  })
}

export function draw(c, data, players) {
  c.imageSmoothingEnabled = false
  c.drawImage(map(data), 0, 0)
  const racers = positions(data, players)
  for (const { rider, player, x, y, angle } of racers) {
    const turbo = data.elapsed - rider.lastGate < 0.8 && rider.marks.endsWith('+')
    c.save()
    c.translate(Math.round(x), Math.round(y))
    c.rotate(angle + Math.PI / 2 + rider.v * 0.14)
    c.scale(0.54, 0.54)
    sled(c, 0, 13, player.online ? player.color : '#8899b1', rider.v / 1.43, turbo, data.elapsed)
    c.restore()
  }
  const labels = []
  for (const { rider, player, x, y } of racers) {
    for (const [dx, dy] of [
      [0, -24],
      [0, 24],
      [31, 0],
      [-31, 0],
      [32, -23],
      [-32, -23],
      [32, 23],
      [-32, 23],
    ]) {
      const lx = x + dx,
        ly = y + dy
      if (ly < 10 || ly > 393) continue
      if (labels.some((p) => Math.abs(p.x - lx) < 35 && Math.abs(p.y - ly) < 20)) continue
      if (racers.some((p) => Math.abs(p.x - lx) < 24 && Math.abs(p.y - ly) < 19)) continue
      label(c, rider.id, lx, ly, player.online ? player.color : '#bac9d0', 16)
      labels.push({ x: lx, y: ly })
      break
    }
  }
  raceHud(c, data, racers)
}
