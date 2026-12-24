import * as T from '../three.module.js'
import { batch, fir } from '../terrain.js'
import { hill, inrun, landing, marker } from '../jump-hill.js'

const navy = 0x143253,
  coral = 0xf04364,
  snow = 0xf6fcff,
  blue = 0x1689c8
const point = (x, y, z) => ({ x: z, y, z: -x })

// All piste surfaces are swept along the physical profile. Markings sit on
// those same curves instead of cutting through the convex knoll or outrun.
function ribbon(b, surface, x, end, left, right, h1, h2, color) {
  const a = surface(x).y,
    d = surface(end).y
  b.quad(
    point(x, a + h1, left),
    point(x, a + h2, right),
    point(end, d + h2, right),
    point(end, d + h1, left),
    color,
  )
}

function block(b, x, y, z, length, height, width, front, top = front, side = front) {
  const x1 = x - length / 2,
    x2 = x + length / 2,
    l = z - width / 2,
    r = z + width / 2
  const p = (u, v, w) => point(u, y + v, w)
  b.quad(p(x1, 0, l), p(x1, height, l), p(x1, height, r), p(x1, 0, r), front)
  b.quad(p(x1, height, l), p(x2, height, l), p(x2, height, r), p(x1, height, r), top)
  for (const u of [l, r]) b.quad(p(x1, 0, u), p(x1, height, u), p(x2, height, u), p(x2, 0, u), side)
}

function tower(b) {
  for (let x = hill.start; x < 0; x++) {
    const green = x >= -12 && x < -4
    const stripe = x % 6 >= -2
    const paint = (l, r, h1, h2, c) => ribbon(b, inrun, x, x + 1, l, r, h1, h2, c)
    paint(-0.123, 0.123, 0, 0, 0xe6f6ff)
    for (const side of [-1, 1]) {
      const strip = (a, d, h, k, c) => paint(side * a, side * d, h, k, c)
      strip(0.123, 0.14, 0, -0.013, 0x5698c7)
      strip(0.14, 0.28, -0.013, -0.013, 0x9bceea)
      strip(0.28, 0.296, -0.013, 0, 0x4775a8)
      strip(0.296, 0.57, 0, 0, 0xe6f6ff)
      strip(0.57, 0.615, 0, 0, 0xc0e2f5)
      strip(0.615, 1.43, 0, 0, x % 4 === 0 ? 0xd4eafa : 0xd9eefb)
      strip(1.43, 1.65, 0, 0, 0x9ec5e7)
      strip(1.65, 1.65, 0, 0.115, navy)
      strip(1.65, 1.65, 0.115, 0.41, green ? 0x93ff3c : stripe ? coral : snow)
      strip(1.65, 1.65, 0.41, 0.53, green ? 0x128654 : blue)
      strip(1.65, 1.84, 0.53, 0.53, snow)
      strip(1.84, 1.84, 0.53, -0.42, navy)
      strip(1.78, 1.78, 0.93, 0.99, 0x376689)
      strip(1.78, 1.82, 0.99, 0.99, snow)
      if (x % 4 === 0) {
        block(b, x, inrun(x).y + 0.51, side * 1.78, 0.08, 0.51, 0.08, navy, snow)
        block(b, x, inrun(x).y - 0.45, side * 1.54, 0.48, 0.43, 0.6, navy)
      }
      if (green) {
        strip(0.32, 1.43, 0.008, 0.008, 0xb7ec8b)
        const at = (d, z) => point(x + d, inrun(x + d).y + 0.019, side * z)
        b.quad(at(0.07, 1.2), at(0.3, 1.2), at(0.77, 0.46), at(0.54, 0.46), 0x198064)
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let x = hill.start; x < 0; x += 8) {
      const y = inrun(x).y
      block(b, x, y - 19, side * 1.6, 0.47, 18.75, 0.39, 0x40668d, navy, navy)
      const height = x === hill.start ? 3.2 : 1.55
      block(b, x + 0.6, y - 0.6, side * 1.72, 0.13, height, 0.13, navy, snow)
      block(b, x + 0.6, y + height - 0.68, side * 1.72, 0.18, 0.18, 0.18, 0xffe6a3, snow)
    }
    const y = inrun(hill.start).y
    block(b, hill.start + 0.9, y - 0.75, side * 1.68, 0.22, 3.8, 0.24, navy, snow, 0x216696)
    block(b, hill.start + 0.88, y + 0.12, side * 1.53, 0.2, 0.7, 0.14, 0xbaff57, snow, 0x36b98e)
    for (let j = 0; j < 20; j++) {
      const x = hill.start + j * 0.41
      block(b, x, inrun(x).y - 0.4, side * 2.35, 0.41, 0.53, 1.15, navy, snow)
    }
  }
}

function piste(b) {
  for (let x = 0; x < hill.end; x++) {
    const ribbonAt = (l, r, a, d, color) => ribbon(b, landing, x, x + 1, l, r, a, d, color)
    for (const side of [-1, 1]) {
      const paint = (l, r, a, d, color) => ribbonAt(side * l, side * r, a, d, color)
      paint(0, 12, 0, 0, x % 6 === 0 ? 0xe0f3ff : 0xe6f6ff)
      paint(12, 16, 0, 0, 0xd1eafd)
      paint(16, 17, 0, 0.12, 0xb9dbf2)
      paint(17, 17, 0.12, 1.23, x % 12 < 6 ? blue : navy)
      paint(17, 17.35, 1.23, 1.23, snow)
      paint(17, 17, 1.23, 1.52, coral)
      paint(17.35, 27, 0.02, 0.82, 0xd5edff)
    }
  }
  for (let metres = 10; metres <= 180; metres += 5) {
    const x = marker(metres)
    const special = metres === hill.k || metres === hill.size
    const color = metres === hill.k ? coral : metres === hill.size ? blue : 0x5c97b5
    for (const side of [-1, 1]) {
      const width = special ? 0 : metres % 10 === 0 ? 9 : 13
      ribbon(b, landing, x, x + (special ? 0.82 : 0.35), side * width, side * 16, 0.07, 0.07, color)
      if (metres % 10 === 0) {
        for (let i = 1; i <= 8; i++)
          ribbon(b, landing, x, x + 0.26, side * i, side * (i + 0.33), 0.071, 0.071, 0x6896ab)
      }
    }
  }
  for (let x = 195; x < 197; x++)
    for (let i = -16; i < 16; i++)
      ribbon(b, landing, x, x + 1, i, i + 1, 0.05, 0.05, (x + i) % 2 ? snow : navy)
}

function sign(scene, x, y, z, text, tint, width, angle = 0) {
  const panel = document.createElement('canvas')
  panel.width = 384
  panel.height = 142
  const ctx = panel.getContext('2d')
  ctx.fillStyle = '#061d39'
  ctx.fillRect(0, 0, 384, 142)
  ctx.strokeStyle = tint
  ctx.lineWidth = 12
  ctx.strokeRect(6, 6, 372, 130)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.font = '900 83px sans-serif'
  ctx.fillText(text, 192, 101, 352)
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(new T.PlaneGeometry(width, width * 0.37), new T.MeshBasicMaterial({ map }))
  board.position.copy(point(x, y, z))
  board.rotation.x = angle
  scene.add(board)
}

function lights(b, x, y, z, h) {
  block(b, x, y, z, 0.32, h, 0.3, navy, navy, 0x31608c)
  block(b, x, y + h, z, 0.32, 1.65, 3.44, navy, snow)
  for (let i = -2; i <= 2; i++)
    for (let row = 0; row < 2; row++)
      block(b, x - 0.22, y + h + 0.13 + row * 0.76, z + i * 0.65, 0.16, 0.61, 0.54, 0xfff0a8, snow, 0xe2a843)
}

function stands(b, side) {
  const clothes = [0xffbd36, 0xe53a4c, 0x246cc4, 0x069f8b, 0x753e89, navy, coral, snow]
  for (let x = 112; x < 224; x += 2) {
    const y = landing(x).y
    for (let row = 0; row < 4; row++) {
      const z = side * (19 + row * 1.7)
      const base = y + row * 1.25
      block(b, x, base - 0.5, z, 2, 1.3, 1.72, navy, 0x75a1bd, 0x4c79a5)
      for (let i = 0; i < 2; i++) {
        const color = clothes[(x * 13 + row * 7 + side * i + 8) % clothes.length]
        const height = 0.65 + 0.13 * Math.cos(x * row + side + i)
        block(b, x - 0.5 + i, base + 0.8, z, 0.64, height, 0.48, color)
        block(b, x - 0.5 + i, base + 0.8 + height, z, 0.44, 0.33, 0.41, 0xe6a387, color, 0xecbd92)
        block(b, x - 0.5 + i, base + 1.12 + height, z, 0.47, 0.21, 0.46, color)
      }
    }
  }
}

function facilities(scene, b) {
  for (const side of [-1, 1]) {
    for (let n = 0; n < 6; n++) {
      const x = 23 + n * 40
      lights(b, x, landing(x).y, side * (n >= 3 ? 26 : 19), n >= 3 ? 13 : 9)
    }
    for (let m = 50; m <= 170; m += 10) {
      const x = marker(m),
        y = landing(x).y
      const k = m === hill.k,
        hs = m === hill.size
      sign(
        scene,
        x,
        y + 2.55,
        side * 15,
        k ? 'K ' + m : hs ? 'HS ' + m : String(m),
        k ? '#ff4466' : hs ? '#34c5ff' : '#a2dbff',
        k || hs ? 5 : 3.3,
        landing(x).angle * 0.78,
      )
      block(b, x + 0.3, y, side * 15, 0.15, 2.4, 0.15, navy)
    }
    for (let i = 0; i < 4; i++) {
      const x = -60 + i * 15
      sign(scene, x, inrun(x).y + 1.36, side * 1.8, String(-x) + ' m', '#a7deff', 1.22, inrun(x).angle)
    }
    stands(b, side)
    block(b, 232, landing(232).y, side * 8, 0.6, 9, 0.64, navy)
  }
  sign(scene, 232, landing(232).y + 9, 0, 'HS 140', '#ff4166', 17)
}

// A fixed horizon beyond the valley. The distant faces and warm haze provide
// depth while the physically placed trees and stadium carry the parallax.
function alpineSky(scene) {
  const panel = document.createElement('canvas')
  // The visible part of this panorama covers at most 1408 screen pixels.
  // Draw at half scale to stay within an 8 MiB RGBA texture including mipmaps.
  panel.width = 2048
  panel.height = 768
  const ctx = panel.getContext('2d')
  ctx.scale(0.5, 0.5)
  const sky = ctx.createLinearGradient(0, 0, 0, 946)
  for (const [at, color] of [
    [0, '#1e2c70'],
    [0.32, '#637ac5'],
    [0.57, '#ffb1b8'],
    [0.78, '#ffd583'],
    [1, '#ffda96'],
  ])
    sky.addColorStop(at, color)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 4096, 1536)
  let seed = 3412
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const sunX = 2350,
    sunY = 642
  const glow = ctx.createRadialGradient(sunX, sunY, 45, sunX, sunY, 345)
  glow.addColorStop(0, '#fffada')
  glow.addColorStop(0.28, '#ffdb85b0')
  glow.addColorStop(1, '#ffb76100')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 4096, 1536)
  ctx.fillStyle = '#fffee6'
  ctx.beginPath()
  ctx.arc(sunX, sunY, 62, 0, 2 * Math.PI)
  ctx.fill()
  function polygon(color, ...points) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fill()
  }
  for (let i = 0; i < 42; i++) {
    const x = random() * 4096,
      y = 295 + random() * 306
    const width = 70 + random() * 395
    polygon('#ffdad58f', [x, y], [x + width * 0.29, y - 9], [x + width, y], [x + width * 0.52, y + 6])
  }
  for (let layer = 0; layer < 3; layer++) {
    const base = 1050 + layer * 115
    const gap = 227 + layer * 38
    for (let i = -1; i < 4096 / gap + 2; i++) {
      const x = gap * i + random() * 105 - 100
      const peak = 485 + layer * 122 + random() * 174 + 190 * Math.exp(-((x - 2220) ** 2) / 150000)
      const width = gap * (1.55 + random() * 0.72),
        slope = base - peak
      const face = ['#bc8ba4', '#746fa4', '#344d83'][layer]
      const shadow = ['#a0809e', '#515689', '#253766'][layer]
      const rim = x > sunX ? -1 : 1
      polygon(face, [x - width, base], [x, peak], [x + width, base])
      polygon(shadow, [x, peak], [x - rim * width, base], [x + rim * width * 0.14, base])
      polygon(
        '#b5c4eb',
        [x, peak],
        [x - rim * width * 0.36, peak + 0.36 * slope],
        [x - rim * width * 0.12, peak + 0.21 * slope],
        [x - rim * width * 0.08, peak + 0.31 * slope],
        [x + rim * width * 0.03, peak + 0.2 * slope],
      )
      polygon(
        '#ffe3da',
        [x, peak],
        [x + rim * width * 0.42, peak + slope * 0.42],
        [x + rim * width * 0.21, peak + slope * 0.29],
        [x + rim * width * 0.23, peak + slope * 0.44],
        [x + rim * width * 0.09, peak + slope * 0.27],
        [x + rim * width * 0.12, peak + slope * 0.53],
        [x - rim * width * 0.015, peak + slope * 0.24],
      )
    }
    ctx.fillStyle = ['#a0809e', '#515689', '#253766'][layer]
    ctx.fillRect(0, base - 1, 4096, 1536)
  }
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  const skyMesh = new T.Mesh(new T.PlaneGeometry(1792, 672), new T.MeshBasicMaterial({ map, fog: false }))
  scene.add(skyMesh)
  return (camera) => skyMesh.position.set(camera.position.x, camera.position.y - 61, camera.position.z - 440)
}

function valley(b) {
  let seed = 193
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ground = (x) => (x < 0 ? inrun(x).y - 7 + x * 0.085 : landing(x).y)
  const contour = (x, d) =>
    ground(x) +
    d * 0.09 +
    Math.sin(d * 0.08 + x * 0.049) * Math.max(0, d - 22) * 0.21 -
    Math.max(0, x - 285) * 0.4
  for (const side of [-1, 1]) {
    const first = -96
    for (let x = first; x < 376; x += 8) {
      for (let d = 0; d < 144; d += 12) {
        const p = (u, v) => point(u, contour(u, v) - (v < 25 ? 1.8 : 0), v * side)
        const tint = d < 35 ? 0xc1dbf1 : d < 60 ? 0x9cbde4 : 0x7d95c2
        if (d > 12 || x < 0 || x >= hill.end) {
          b.triangle(p(x, d), p(x + 8, d), p(x + 8, d + 12), tint)
          b.triangle(p(x, d), p(x + 8, d + 12), p(x, d + 12), tint + 0x040505)
        }
        if ((d >= 24 && d < 92) || (x < -8 && d < 24) || x >= hill.end) {
          const at = x + random() * 8
          const lateral = d + 5 + random() * 6
          const size = 8 + random() * 10
          fir(b, point(at, contour(at, lateral) - 2, lateral * side), size)
        }
      }
    }
  }
}

export function buildHill(scene) {
  scene.background = new T.Color(0x7793c1)
  scene.fog = new T.Fog(0x9cadd2, 97, 420)
  const b = batch(scene)
  valley(b)
  tower(b)
  piste(b)
  facilities(scene, b)
  b.finish()
  return alpineSky(scene)
}
