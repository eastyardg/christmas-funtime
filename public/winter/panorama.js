// One complete turn around the course. All motifs wrap in texture space.
const width = 1024
const height = 256
const tau = Math.PI * 2
const sin = Math.sin
let canvas

export function panorama() {
  if (canvas) return canvas
  canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { alpha: false })
  let seed = 1931
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function box(x, y, w, h, color) {
    x = (Math.round(x) + width) % width
    w = Math.round(w)
    y = Math.round(y)
    c.fillStyle = color
    c.fillRect(x, y, w, h)
    if (x + w > width) c.fillRect(0, y, x + w - width, h)
  }
  function span(x1, x2, y, color) {
    if (x2 > x1) box(x1, y, Math.ceil(x2 - x1), 1, color)
  }
  const sky = c.createLinearGradient(0, 0, 0, 215)
  for (const [stop, tone] of [
    [0, '#060e2c'],
    [0.34, '#101e46'],
    [0.56, '#213669'],
    [0.68, '#5d518c'],
    [0.75, '#b5719d'],
    [0.84, '#ffab92'],
    [0.93, '#ffda9d'],
    [1, '#f79585'],
  ])
    sky.addColorStop(stop, tone)
  box(0, 0, width, height, sky)

  // A folded light curtain has a bright scalloped hem, a faint glow below
  // and much taller, individually striated rays feathering into the sky.
  c.globalCompositeOperation = 'screen'
  function aurora(y, cycles, phase, tint, highlight) {
    for (let x = 0; x < width; x++) {
      const t = (tau * x) / width
      const fold = cycles * t + phase + 0.6 * sin(t * 3 + phase) + 0.25 * sin(t * 13)
      const wave = sin(fold + 0.62 * sin(fold - 0.25))
      const hem = Math.round(y + 17 * wave + 7 * sin(2 * fold + 1) + 6 * sin(t * 7))
      const rise = 55 + 21 * sin(t * 11 + phase) + 15 * random()
      const power = 0.52 + 0.31 * sin(fold - 1) + 0.12 * sin(31 * t)
      const curtain = c.createLinearGradient(0, hem - rise, 0, hem + 13)
      curtain.addColorStop(0, tint + '00')
      curtain.addColorStop(0.55, tint + '55')
      curtain.addColorStop(0.76, tint + 'be')
      curtain.addColorStop(0.82, highlight + 'e8')
      curtain.addColorStop(0.88, tint + '42')
      curtain.addColorStop(1, tint + '00')
      c.globalAlpha = power * (0.6 + 0.4 * random())
      box(x, 0, 1, 180, curtain)
    }
  }
  aurora(101, 3, 1, '#8662ff', '#fc6be2')
  aurora(127, 5, 3.5, '#00e9ba', '#6cffc6')
  aurora(122, 4, 0.45, '#9034ce', '#ff64c4')
  c.globalAlpha = 1
  for (let i = 0; i < 1040; i++) {
    const x = random() * width
    const y = random() * 157
    if (i % 43 === 0) {
      box(x - 1, y, 3, 1, '#a3ccff99')
      box(x, y - 2, 1, 5, '#d7eaff77')
    }
    box(x, y, 1, 1, i % 4 ? '#b1c8ff80' : '#fff3d4')
  }
  c.globalCompositeOperation = 'source-over'

  // Frost moon, drawn in integer rows to preserve the stepped edge.
  const mx = 611,
    my = 129
  const halo = c.createRadialGradient(mx, my, 13, mx, my, 50)
  halo.addColorStop(0, '#ffce80b8')
  halo.addColorStop(0.35, '#ffb08651')
  halo.addColorStop(1, '#ffb08000')
  box(mx - 50, my - 50, 100, 100, halo)
  for (let j = -14; j <= 14; j++) {
    const r = Math.round(Math.sqrt(210 - j * j))
    box(mx - r, my + j, 2 * r, 1, '#ffd89c')
    if (j < 12) box(mx - r, my + j, 2 * r - (j > 6 ? 4 : 1), 1, '#fff3c8')
  }
  for (const [x, y, size] of [
    [-8, -8, 3],
    [4, -2, 2],
    [-3, 5, 4],
    [2, 9, 2],
    [6, 3, 3],
  ]) {
    box(mx + x, my + y, size + 1, size, '#ffe4ae')
    box(mx + x + 1, my + y - 1, size - 1, 1, '#ffebba')
  }

  for (let i = 0; i < 42; i++) {
    const x = random() * width,
      y = 154 + random() * 27
    const w = 12 + random() * 35
    box(x, y, w, 1, '#fdb691a0')
    box(x + 5, y - 2, w * 0.62, 2, '#c4729a99')
    box(x - 6, y + 3, w * 0.41, 1, '#ffbc97af')
  }

  // Local ridgelines meander away from each summit. Snow fingers carry
  // the last warm light down one face while the other stays in blue shade.
  function peak(x, top, reach, far) {
    const slant = (random() - 0.5) * 0.68
    const angle = 1 + 0.68 * random()
    const warm = far ? '#b77999' : '#75639c'
    const cold = far ? '#836494' : '#393f76'
    const sun = far ? '#ffc095' : '#ffdbc0'
    const shade = far ? '#df99a0' : '#a9b5ed'
    for (let d = 0; d < reach; d++) {
      const y = top + d
      const f = d / reach
      const ridge = x + d * slant + sin(d * 0.4) * 0.95
      const left = ridge - d * angle - random() * 2
      const right = ridge + d * (2.65 - angle) + random() * 2
      const lip = ridge - d * (0.42 + 0.18 * sin(d * 0.21))
      span(left, ridge, y, warm)
      span(ridge, right, y, cold)
      if (f < 0.22) {
        span(left, ridge, y, sun)
        span(ridge, right, y, shade)
      } else {
        const run = Math.max(0, 1 - (f - 0.22) * 2)
        span(left, left + 9 * run, y, sun)
        span(left + 3 * run, left + 12 * run + sin(0.7 * d), y, '#e99e9a')
        span(left + d * 0.23 - run, left + d * 0.23 + 4 * run, y, sun)
        span(lip - 7 * run, lip + run, y, shade)
        span(ridge - 11 * run ** 2, ridge + 1, y, shade)
        span(ridge + d * 0.48, ridge + d * 0.48 + run * 4, y, shade)
        span(right - run * 6, right, y, shade)
      }
      if (!far) {
        span(ridge, ridge + 1 + d * 0.2, y, f < 0.28 ? '#f5cbdb' : '#555593')
        span(ridge - d * 0.27, ridge, y, f < 0.22 ? '#fff1db' : '#967cb0')
      }
    }
  }
  for (let i = 0; i < 24; i++) {
    const y = Math.floor(160 + random() * 20)
    peak((i * width) / 24, y, 218 - y, true)
  }
  for (const [x, y] of [
    [16, 173],
    [75, 154],
    [112, 165],
    [201, 168],
    [242, 151],
    [318, 175],
    [394, 160],
    [437, 146],
    [477, 163],
    [547, 170],
    [653, 157],
    [694, 167],
    [793, 154],
    [825, 160],
    [879, 171],
    [957, 150],
  ])
    peak(x, y, 224 - y, false)

  // Three offset forests soften the transition into the snowy 3-D track.
  for (let x = 0; x < width; x++) {
    const a = (tau * x) / width
    const y = 194 + 6 * sin(7 * a) + 3 * sin(13 * a) + random() * 3
    box(x, y, 1, 80, '#354a79')
    box(x, y + 7 + 4 * sin(11 * a), 1, 80, '#223967')
  }
  function fir(x, y, size, near) {
    const dark = near ? '#081d37' : '#152d52'
    const light = near ? '#145068' : '#265677'
    const snow = near ? '#638da5' : '#497398'
    box(x - 1, y - size * 0.72, 2, Math.ceil(size * 0.89), dark)
    for (let tier = 0; tier < 4; tier++) {
      const w = Math.round(size * (0.26 - tier * 0.044))
      const base = y - size * tier * 0.2
      const rise = Math.round(w * 1.45)
      for (let j = 0; j <= rise; j++) {
        const d = Math.round(w * (1 - j / rise))
        box(x - d, base - j, d * 2 + 1, 1, dark)
        if (j === 0) continue
        box(x - d, base - j, d + 1, 1, light)
        box(x - d, base - j, 1, 1, snow)
        if (d > 1) box(x + d, base - j, 1, 1, light)
      }
    }
  }
  for (let i = 0; i < 152; i++) fir((i * width) / 152, 227, 12 + random() * 17, false)
  box(0, 223, width, 33, '#102943')
  for (let i = 0; i < 118; i++)
    fir((i * width) / 118 + 4 * random(), 247 + random() * 9, 19 + random() * 30, true)
  return canvas
}
