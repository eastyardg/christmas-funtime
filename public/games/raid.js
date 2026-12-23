import { controller, clock } from '../ui.js'
import { gifts, pines, rocks, walls, ice, sleigh } from './raid-map.js'

// Paint scenery only once. The live layer draws at TV resolution for sharp labels.
function box(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function oval(c, color, x, y, w, h) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fill()
}
function glow(c, x, y, r, color) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, '#00000000')
  box(c, gradient, x - r, y - r, 2 * r, 2 * r)
}
function fir(c, x, y, scale = 1, festive = false) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  oval(c, '#02102872', 2, 0, 15, 4)
  box(c, '#261e33', -3, -13, 6, 14)
  box(c, '#915442', -3, -13, 2, 12)
  for (let i = 0; i < 3; i++) {
    const radius = 16 - i * 3
    const down = -5 - i * 10
    for (let j = 0; j < radius; j += 3) {
      const w = radius - j
      const top = down - j - 3
      box(c, '#031d28', -w, top, w * 2, 4)
      box(c, '#064438', -w + 1, top, w + 2, 3)
      box(c, '#087354', -w, top, w - 1, 2)
      box(c, '#1ea76a', -w, top, 3, 2)
      box(c, '#033438', w - 5, top, 3, 2)
      if (!festive) {
        box(c, '#6399bf', -w + 2, top - 2, w * 2 - 4, 2)
        box(c, '#d0f9ff', -w + 1, top - 2, w, 2)
        box(c, '#9bdef0', -w + 1, top, 3, 2)
      }
    }
    if (festive) {
      for (let k = 0; k < 5; k++) {
        const a = -radius + 2 + Math.floor((k * (radius - 3)) / 2)
        const b = down - 2 - k
        glow(c, a, b, 5, '#ffb829b0')
        box(c, k % 2 ? '#ff3340' : '#fff3a7', a, b, 2, 2)
      }
    }
  }
  if (festive) {
    glow(c, 0, -38, 17, '#ffaa11ac')
    box(c, '#ffb12e', -4, -40, 9, 4)
    box(c, '#ffe45a', -2, -42, 5, 9)
    box(c, '#fffcdd', -1, -40, 3, 4)
  }
  c.restore()
}
function boulder(c, x, y) {
  oval(c, '#04122275', x, y, 15, 5)
  box(c, '#142d4b', x - 11, y - 8, 23, 9)
  box(c, '#355576', x - 9, y - 12, 18, 9)
  box(c, '#5080a1', x - 10, y - 10, 9, 7)
  box(c, '#8dc6df', x - 10, y - 13, 18, 5)
  box(c, '#d8fbff', x - 6, y - 15, 12, 4)
  box(c, '#9ad6e8', x - 11, y - 10, 5, 4)
}
function lantern(c, x, y) {
  oval(c, '#04132660', x, y, 6, 2)
  box(c, '#281927', x - 2, y - 20, 4, 20)
  box(c, '#7c4837', x - 2, y - 18, 2, 17)
  box(c, '#231528', x - 4, y - 22, 8, 11)
  glow(c, x, y - 17, 34, '#f7881ab5')
  box(c, '#ffaf3d', x - 3, y - 20, 6, 7)
  box(c, '#fffee2', x - 2, y - 19, 4, 5)
  box(c, '#c4f6ff', x - 5, y - 23, 10, 3)
}
function cabin(c) {
  // Open roof. Collisions and log footprints use the same coordinates.
  box(c, '#382130', 350, 36, 180, 102)
  for (let j = 0; j < 11; j++) {
    box(c, j % 2 ? '#8a513b' : '#995d40', 361, 55 + j * 8, 158, 7)
    box(c, '#c58454', 361, 55 + j * 8, 158, 1)
    box(c, '#60352e', 373 + ((j * 39) % 116), 55 + j * 8, 1, 7)
  }
  box(c, '#402036', 407, 70, 66, 47)
  box(c, '#cb3b36', 409, 71, 62, 44)
  box(c, '#ffc056', 411, 73, 58, 40)
  box(c, '#a3192d', 413, 75, 54, 36)
  for (let i = 0; i < 6; i++) box(c, '#f4af48', 416 + 9 * i, 107, 4, 2)
  for (const [l, t, r, b] of walls) {
    box(c, '#221526', l, t - 13, r - l, b - t + 13)
    for (let j = b; j > t - 12; j -= 6) {
      box(c, '#683228', l, j - 5, r - l, 5)
      box(c, '#a55936', l, j - 5, r - l, 2)
      box(c, '#e89550', l + 2, j - 5, 6, 3)
    }
    box(c, '#4884aa', l - 2, t - 13, r - l + 4, 10)
    box(c, '#a5e0eb', l - 2, t - 15, r - l + 4, 9)
    box(c, '#edfdff', l, t - 15, r - l, 4)
    for (let k = l + 2; k < r - 6; k += 17) box(c, '#b9ecf4', k, t - 8, 5, 6)
  }
  for (const x of [387, 493]) {
    box(c, '#331425', x - 14, 28, 28, 22)
    glow(c, x, 41, 46, '#ff9113d8')
    for (let i = 0; i < 4; i++) box(c, '#ffdc69', x - 11 + (i % 2) * 12, 30 + Math.floor(i / 2) * 10, 10, 8)
    box(c, '#def7ff', x - 16, 25, 32, 4)
    box(c, '#e98d47', x - 14, 50, 28, 3)
  }
  box(c, '#1d4c35', 427, 33, 26, 10)
  box(c, '#1d4c35', 433, 26, 14, 24)
  box(c, '#dd3042', 435, 42, 10, 7)
  for (let x = 360; x < 524; x += 10) {
    glow(c, x, 24, 7, '#ffc754d6')
    box(c, x % 3 ? '#fff7b2' : '#ff4641', x, 23, 3, 3)
  }
  lantern(c, 408, 140)
  lantern(c, 472, 140)
}
function lake(c, x, y, w, h, rand) {
  for (let j = -h; j < h; j += 3) {
    const r = Math.round(Math.sqrt(1 - (j / h) ** 2) * w)
    const wobble = Math.floor(Math.sin(j / 9) * 3)
    const left = x - r + wobble
    box(c, '#6fb9d7', left - 3, y + j, 2 * r + 6, 3)
    box(c, '#0e5781', left, y + j, 2 * r, 3)
    box(c, '#197ba3', left + 2, y + j, Math.floor(r * 0.68), 3)
    if (r > 20) box(c, '#17698c', left + Math.floor(r * 0.83), y + j, Math.floor(r * 0.86), 3)
    if (rand() < 0.5) box(c, '#7fd8e9', left + 3, y + j, 7, 2)
  }
  for (let i = 0; i < 36; i++) {
    const a = rand() * 6.28,
      r = rand() * 0.8
    const u = x + w * r * Math.cos(a),
      v = y + h * r * Math.sin(a)
    for (let j = 0; j < 3; j++) box(c, '#b3f9ff45', u - j * 3, v + j * 2, 6, 2)
  }
}
function trail(c, x, y, toX, toY) {
  c.lineCap = 'round'
  c.lineWidth = 28
  c.strokeStyle = '#78bdce36'
  c.beginPath()
  c.moveTo(x, y)
  c.bezierCurveTo(x, y - 48, toX, toY + 42, toX, toY)
  c.stroke()
}
function sled(c) {
  const { x, y } = sleigh
  oval(c, '#042224ba', x, y, 66, 34)
  c.strokeStyle = '#87ff33'
  c.lineWidth = 2
  c.beginPath()
  c.setLineDash([24, 6])
  c.ellipse(x, y, 66, 34, 0, 0, Math.PI * 2)
  c.stroke()
  c.setLineDash([])
  c.save()
  c.translate(x, y + 3)
  oval(c, '#00121d94', 0, 0, 33, 7)
  box(c, '#ffbd42', -27, -2, 54, 3)
  box(c, '#ffed86', 26, -6, 5, 5)
  box(c, '#ffed86', -19, -7, 4, 6)
  box(c, '#ffed86', 14, -7, 4, 6)
  box(c, '#72142a', -23, -17, 46, 12)
  box(c, '#c72432', -26, -20, 52, 10)
  box(c, '#ee342f', -27, -26, 13, 11)
  box(c, '#ea3932', 17, -24, 10, 8)
  box(c, '#ffc039', -27, -27, 13, 4)
  box(c, '#ffc039', -14, -21, 31, 3)
  box(c, '#ffc039', 17, -25, 12, 4)
  box(c, '#fffdde', -29, -28, 15, 2)
  box(c, '#ff6944', -22, -18, 8, 5)
  box(c, '#ffcb41', -4, -15, 8, 4)
  c.restore()
  lantern(c, 365, 366)
  lantern(c, 515, 366)
}
function scenery() {
  const layer = document.createElement('canvas')
  layer.width = 880
  layer.height = 412
  const c = layer.getContext('2d')
  let seed = 407
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  box(c, '#245175', 0, 0, 880, 412)
  for (let i = 0; i < 940; i++) {
    const x = rand() * 880,
      y = rand() * 412
    box(c, i % 2 ? '#86e6f80b' : '#082d4f16', x, y, 22, 10)
    box(c, '#7eb3d01f', x + 5, y - 3, 12, 3)
  }
  trail(c, 440, 341, 440, 119)
  for (const side of [-1, 1]) {
    trail(c, 440, 337, 440 + side * 320, 126)
    trail(c, 440, 174, 440 + side * 320, 126)
    trail(c, 440 + side * 288, 367, 440 + side * 342, 208)
  }
  for (let i = 0; i < 3400; i++) {
    const x = rand() * 880,
      y = rand() * 412
    box(c, i % 3 ? '#92eff939' : '#ceeef877', x, y, (i % 2) + 1, 1)
    if (i % 24 === 0) {
      box(c, '#1b3853', x, y, 5, 2)
      box(c, '#336c78', x, y - 4, 1, 4)
      box(c, '#84bcc0', x + 3, y - 3, 1, 4)
    }
  }
  for (const zone of ice) lake(c, ...zone, rand)
  for (let row = 0; row < 2; row++) {
    for (let x = 0; x < 906; x += 19)
      fir(c, x + Math.floor(rand() * 10), 15 + row * 19 + Math.floor(rand() * 7))
  }
  for (let y = 42; y < 412; y += 19) {
    fir(c, Math.floor(rand() * 14), y)
    fir(c, 865 + Math.floor(rand() * 14), y)
  }
  for (let x = 0; x < 895; x += 16) fir(c, x, 423 + Math.floor(rand() * 14))
  for (const [x, y] of rocks) boulder(c, x, y)
  for (const [x, y, s] of pines) fir(c, x, y, s, s === 2)
  cabin(c)
  sled(c)
  for (const [x, y] of [
    [152, 166],
    [728, 166],
    [178, 298],
    [701, 298],
    [397, 287],
    [483, 287],
    [296, 73],
    [591, 73],
  ])
    lantern(c, x, y)
  return layer
}

function present(c, x, y, gold, empty, drop = false) {
  oval(c, '#04182c80', x, y, 14, 4)
  if (empty) {
    box(c, '#243348', x - 8, y - 7, 16, 8)
    box(c, '#9b6752', x - 7, y - 4, 14, 4)
    box(c, '#bf935b', x - 9, y - 7, 18, 2)
    return
  }
  const main = gold ? '#ffbd18' : drop ? '#79f136' : '#ed1936'
  const band = gold ? '#fffbd0' : '#ffd650'
  const dark = gold ? '#b96714' : drop ? '#24803a' : '#990a2c'
  glow(c, x, y - 8, gold ? 31 : 17, gold ? '#ffad1fc2' : '#ffe24462')
  box(c, '#1b1524', x - 11, y - 17, 22, 18)
  box(c, main, x - 9, y - 14, 18, 14)
  box(c, dark, x + 5, y - 14, 4, 14)
  box(c, dark, x - 9, y - 12, 18, 2)
  box(c, main, x - 11, y - 17, 22, 5)
  box(c, band, x - 10, y - 17, 12, 1)
  box(c, band, x - 3, y - 17, 5, 17)
  box(c, band, x - 7, y - 21, 4, 4)
  box(c, band, x + 2, y - 21, 4, 4)
  if (gold) {
    box(c, '#ffcb38', x - 4, y - 30, 8, 2)
    box(c, '#fffed2', x - 1, y - 33, 2, 8)
  }
}

function label(c, text, x, y, color, size = 21) {
  c.textAlign = 'center'
  c.font = 'bold ' + size + 'px "Pixelify Sans", monospace'
  c.lineJoin = 'round'
  c.lineWidth = 6
  c.strokeStyle = '#060e20'
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
function render(root) {
  const { ctx: c, background, sprites, state: s } = root.raid
  const { runners, opened, drops, boarding } = s.data
  const time = performance.now()
  c.imageSmoothingEnabled = false
  c.drawImage(background, 0, 0, 1760, 824)
  c.save()
  c.scale(2, 2)
  if (sprites['santa-idle'].naturalWidth) c.drawImage(sprites['santa-idle'], 383, 55, 24, 30)
  gifts.forEach(([x, y], i) => present(c, x, y, i < 3, opened.includes(i)))
  for (const [x, y] of drops) present(c, x, y, false, false, true)
  // Match the phone’s contextual OPEN / TAKE prompt without revealing contents.
  for (const { focus } of runners) {
    if (!focus) continue
    const [x, y] = focus
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        box(c, '#83ff34', x + dx * 16, y - 10 + dy * 15, -dx * 7, -dy * 2)
        box(c, '#83ff34', x + dx * 16, y - 10 + dy * 15, -dx * 2, -dy * 7)
      }
  }
  c.restore()
  label(c, boarding ? 'BOARD' : 'SLEIGH', 880, 742, '#88ff39', 25)
  const sorted = runners.filter((p) => p.hp && !p.boarded).sort((a, b) => a.y - b.y)
  for (const p of sorted) {
    const owner = s.players.find((player) => player.id === p.id)
    if (!owner) continue
    const color = owner.online ? owner.color : '#acb7bd'
    const x = p.x * 2,
      y = p.y * 2
    oval(c, '#051228ba', x, y, 25, 9)
    c.strokeStyle = p.safe ? '#fff' : color
    c.lineWidth = 4
    c.stroke()
    if (p.swing) {
      c.beginPath()
      c.arc(x, y - 12, 55, -0.6, Math.PI * 1.35)
      c.strokeStyle = '#ff5345'
      c.lineWidth = 7
      c.stroke()
    }
    const image = sprites[owner.avatar + (p.moving && Math.floor(time / 135) % 2 ? '-step' : '-idle')]
    if ((p.safe && Math.round(time / 130) % 2) || !owner.online) c.globalAlpha = 0.56
    if (image?.naturalWidth) c.drawImage(image, x - 22, y - 55, 44, 55)
    else oval(c, color, x, y - 18, 15, 17)
    c.globalAlpha = 1
  }
  // Draw badges last, nudging them up when several players stand together.
  const occupied = []
  for (const p of sorted) {
    const owner = s.players.find((q) => q.id === p.id)
    if (!owner) continue
    const x = p.x * 2
    let y = p.y * 2 - 64
    while (y > 35 && occupied.some(([u, v]) => Math.abs(u - x) < 54 && Math.abs(v - y) < 28)) y -= 28
    occupied.push([x, y])
    label(c, p.id + (owner.online ? '' : ' ×'), x, y, owner.online ? owner.color : '#b0babe')
    for (let i = 0; i < 2; i++) box(c, i < p.hp ? '#ff6676' : '#112235', x - 15 + i * 16, y + 3, 14, 4)
  }
}

export function tv(root, s) {
  if (!root.raid) {
    root.innerHTML =
      '<canvas class="raid-field" width="1760" height="824" aria-label="Santa’s cabin and the frozen lakes"></canvas><div class="raid-ribbon"><span></span><b></b></div>'
    const sprites = {}
    root.raid = {
      ctx: root.querySelector('canvas').getContext('2d', { alpha: false }),
      background: scenery(),
      sprites,
    }
    for (const avatar of ['santa', 'elf', 'deer'])
      for (const pose of ['idle', 'step']) {
        const key = avatar + '-' + pose
        const image = (sprites[key] = new Image())
        image.onload = () => {
          if (root.isConnected && root.raid) render(root)
        }
        image.src = '/assets/actors/' + key + '.png'
      }
    document.fonts.ready.then(() => {
      if (root.isConnected && root.raid) render(root)
    })
  }
  root.raid.state = s
  const { boarding, found, runners, bank, drops } = s.data
  const ribbon = root.querySelector('.raid-ribbon')
  ribbon.firstChild.textContent = boarding
    ? 'Last call! Stand in the green ring and tap BOARD.'
    : found
      ? 'Star found! Bring it to the sleigh.' + (drops.length ? ' Check green packs for dropped loot.' : '')
      : 'Open gold gifts to find the star. Red gifts hide coins and axes.'
  ribbon.lastChild.textContent = boarding
    ? bank + ' pts  ·  ' + runners.filter((p) => p.boarded).length + ' aboard'
    : runners.filter((p) => p.hp > 0).length + ' in play'
  render(root)
}

export function phone(root, { data: d }) {
  if (d.boarded || d.out || d.spectating) {
    const title = d.boarded ? 'On the sleigh!' : d.out ? 'Knocked out!' : 'Watching the raid'
    const detail = d.boarded
      ? d.bank + ' pts split between ' + d.count + ' aboard'
      : d.dropped
        ? 'Your loot dropped in a green pack.'
        : 'Watch the TV'
    root.innerHTML =
      '<div class="raid-done"><h2>' + title + '</h2><p>' + detail + '</p>' + clock(d.until) + '</div>'
    return
  }
  const summary =
    '<span class="raid-vitals">' +
    (d.hp === 2 ? '♥ ♥' : '♥ ♡') +
    '</span> · ' +
    d.coins +
    ' pts' +
    (d.star ? ' ★' : '') +
    (d.armed ? ' · Armed' : '')
  const bag = d.bag
    ? '<div class="raid-bag">' +
      (d.axe
        ? '<button class="action" data-act="arm">' + (d.armed ? 'STOW AXE' : 'ARM AXE') + '</button>'
        : 'No axe · Search red gifts') +
      '</div>'
    : ''
  controller(root, {
    cue: d.cue,
    feedback: d.feedback,
    primary: d.primary,
    secondary: d.bag ? 'BACK' : 'BAG',
    html: '<div class="raid-summary">' + summary + bag + '</div>',
  })
}
