import { controller, clock } from '../ui.js'
import { gifts, caches, door, foot, halfWidth, maxHP, summit } from './raid-map.js'
import { sky, pine } from '../winter/art.js'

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
function present(c, x, y, gold, health) {
  oval(c, '#04182c80', x, y, 14, 4)
  const main = gold ? '#ffbd18' : health ? '#79f136' : '#ed1936'
  const band = gold ? '#fffbd0' : '#ffd650'
  const dark = gold ? '#b96714' : health ? '#24803a' : '#990a2c'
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
}

function label(c, text, x, y, color, size = 21) {
  c.textAlign = 'center'
  c.font = 'bold ' + size + 'px Arial, Helvetica, sans-serif'
  c.lineJoin = 'round'
  c.lineWidth = 6
  c.strokeStyle = '#060e20'
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
function lodge(c) {
  c.save()
  c.translate(door.x, door.y)
  oval(c, '#57689488', 0, -2, 92, 12)
  box(c, '#472237', -70, -50, 140, 50)
  for (let i = 0; i < 7; i++) {
    box(c, '#9b4935', -68, -49 + i * 7, 136, 6)
    box(c, '#c77345', -68, -49 + i * 7, 136, 2)
    for (const x of [-70, 64]) box(c, '#eaa267', x, -49 + i * 7, 6, 6)
  }
  for (const x of [-42, 42]) {
    glow(c, x, -25, 43, '#ffb300db')
    box(c, '#52253b', x - 15, -37, 30, 27)
    for (let i = 0; i < 4; i++)
      box(c, i > 1 ? '#ffc34a' : '#fff79a', x - 12 + 13 * (i % 2), -35 + 12 * Math.floor(i / 2), 11, 10)
    box(c, '#eafaff', x - 17, -12, 34, 4)
  }
  box(c, '#372137', -16, -39, 32, 39)
  for (let i = 0; i < 5; i++) box(c, '#703240', -13 + i * 5, -36, 4, 36)
  box(c, '#bf5b40', 41, -95, 16, 31)
  box(c, '#fff', 38, -97, 22, 6)
  for (let j = 16; j >= 0; j--) {
    const w = 83 - j * 2
    if (!j) box(c, '#382442', -w, -48, w * 2, 8)
    box(c, '#7ba3ce', -w, -53 - j * 2, w * 2, 8)
    box(c, '#e1faff', -w, -54 - j * 2, w * 2, 5)
    box(c, '#fff', -w, -54 - j * 2, w + 18, 3)
  }
  for (let x = -72; x <= 72; x += 9) {
    glow(c, x, -43, 10, '#ffc844c0')
    box(c, ['#ff5757', '#fffab5', '#83ffce'][((x + 72) / 9) % 3], x, -45, 4, 5)
  }
  for (const x of [-78, 78]) lantern(c, x, 4)
  c.restore()
}

function scenery() {
  const layer = document.createElement('canvas')
  layer.width = 880
  layer.height = 412
  const c = layer.getContext('2d')
  let seed = 407
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  box(c, '#425482', 0, 0, 880, 412)
  sky(c, 880, 166)
  for (let row = 0; row < 14; row++) {
    for (let x = -20; x < 920; x += 13 + row) {
      const y = 151 + row * 20 + rand() * 22
      pine(c, x, y, 18 + row * 4 + rand() * 18)
    }
    if (row < 4) box(c, '#4567a344', 0, 111, 880, 330)
  }
  // The snow lip and cliff edges use the same outline as movement.
  const snow = c.createLinearGradient(0, 100, 0, 390)
  snow.addColorStop(0, '#e6faff')
  snow.addColorStop(0.58, '#b9e3fa')
  snow.addColorStop(1, '#94bfeb')
  for (let y = 91; y <= foot; y += 3) {
    const w = Math.round(halfWidth(y))
    box(c, '#293654', 440 - w - 21, y, w * 2 + 42, 30)
    for (const side of [-1, 1]) {
      const edge = 440 + side * w
      box(c, '#50709b', edge - 12, y, 24, 16)
      box(c, '#84add2', edge - 7, y, 14, 10)
      box(c, '#f3fdff', edge - 5, y, 10, 5)
    }
    box(c, snow, 440 - w, y, 2 * w, 4)
    for (const side of [-1, 1]) {
      const offset = side * (w - 8)
      for (let j = 0; j < 3; j++) {
        const span = rand() * w * 0.36
        box(c, '#719ace20', 440 + offset, y, -side * span, 3)
      }
    }
  }
  for (let i = 0; i < 1700; i++) {
    const y = 100 + rand() * 285
    const x = 440 + (rand() * 2 - 1) * halfWidth(y)
    box(c, i % 3 ? '#ffffff65' : '#5686c144', x, y, i % 5 ? 2 : 11, 1)
  }
  for (const side of [-1, 1]) {
    for (let y = 111; y < 390; y += 46) {
      const x = 440 + side * (halfWidth(y) + 9)
      box(c, '#483451', x - 2, y - 20, 4, 22)
      box(c, '#fff', x - 2, y - 20, 4, 7)
      box(c, '#ed3558', x - 2, y - 14, 4, 7)
      box(c, '#e5284c', x, y - 22, side * 16, 9)
      boulder(c, x + side * 12, y + 15)
      fir(c, x + side * 30, y + 1, 1.3)
    }
    fir(c, 440 + side * 139, 105, 1.85, true)
    fir(c, 440 + side * 105, 103, 1.35)
  }
  for (let x = 14; x < 880; x += 16) fir(c, x, 437 + rand() * 13, 1.1)
  lodge(c)
  return layer
}

function icon(c, kind, x, y) {
  c.save()
  c.translate(x, y)
  if (kind === 'hp') {
    box(c, '#ff475f', -6, -2, 12, 5)
    box(c, '#ff475f', -2, -6, 5, 12)
  } else if (kind === 'axe') {
    c.rotate(0.64)
    box(c, '#ffc16b', -2, -7, 4, 16)
    box(c, '#9dbdda', -5, -6, 11, 6)
    box(c, '#fff', 4, -8, 4, 10)
  } else if (kind === 'kick') {
    box(c, '#311e32', -7, -7, 14, 9)
    box(c, '#b94432', -6, -6, 10, 6)
    box(c, '#fff', -7, -8, 14, 3)
    box(c, '#311e32', -7, 0, 18, 6)
    box(c, '#ffb152', -7, 5, 18, 2)
  } else if (kind === 'gun') {
    box(c, '#ffc175', -6, 0, 5, 7)
    box(c, '#c4deff', -8, -4, 16, 6)
    box(c, '#fff', -6, -5, 13, 2)
  } else if (kind === 'snow') {
    for (const [x, y] of [
      [-4, 3],
      [4, 3],
      [0, -3],
    ]) {
      oval(c, '#82c4ff', x, y, 4, 4)
      oval(c, 'white', x - 1, y - 1, 3, 3)
    }
  } else if (kind === 'key') {
    oval(c, '#ffdc51', -4, -3, 5, 5)
    oval(c, '#3b2a46', -4, -3, 2, 2)
    box(c, '#ffdc51', 0, -4, 9, 3)
    box(c, '#ffdc51', 6, -1, 3, 4)
  } else {
    box(c, '#ffcc42', -6, -2, 12, 10)
    box(c, '#ffcc42', -4, -8, 8, 7)
    box(c, '#3d283a', -2, -6, 4, 4)
    box(c, '#3d283a', -1, 1, 2, 4)
  }
  c.restore()
}

function ring(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.lineWidth = 3
  c.strokeStyle = color
  c.stroke()
}

function arena(c, d, time) {
  if (!d.survivor) {
    const occupants = d.runners.filter((p) => p.holding)
    const color = occupants.length === 1 ? '#83ff36' : '#ffb22e'
    oval(c, color + '3b', summit.x, summit.y, summit.radius, summit.radius)
    c.setLineDash([11, 5])
    c.lineDashOffset = -time / 90
    ring(c, summit.x, summit.y, summit.radius, color)
    c.setLineDash([])
    const crown = occupants.length === 1 ? occupants[0] : null
    label(
      c,
      crown ? crown.id + ' +' + crown.hold * 5 : occupants.length ? 'TAISTELU' : 'HUIPPU',
      440,
      161,
      color,
      17,
    )
    if (d.radius < 480) {
      c.beginPath()
      c.rect(0, 0, 880, 412)
      c.arc(summit.x, summit.y, d.radius, 0, Math.PI * 2)
      c.fillStyle = '#484a9d8c'
      c.fill('evenodd')
      ring(c, summit.x, summit.y, d.radius, '#b4fcff')
    }
    gifts.forEach(({ x, y }, i) => {
      const item = d.boxes[i]
      if (!item) return
      if (d.runners.some((p) => p.hp && Math.abs(p.x - x) < 25 && Math.abs(p.y - y - 8) < 46))
        c.globalAlpha = 0.38
      present(c, x, y, false, item === 'hp')
      oval(c, '#101e38', x, y - 29, 11, 10)
      icon(c, item, x, y - 29)
      c.globalAlpha = 1
    })
  } else if (!d.hasKey) {
    caches.forEach(({ x, y }, i) => {
      if (!d.searched.includes(i)) {
        present(c, x, y, true)
        label(c, '?', x, y - 23 + Math.sin(time / 180) * 2, '#ffed86', 19)
      }
    })
  } else {
    glow(c, 440, 92, 56, '#ffcc38fa')
    label(c, 'SISÄÄN', 440, 64, '#acff4b', 17)
  }
  icon(c, d.hasKey ? 'key' : 'lock', 440, 83)
  for (const s of d.shots) {
    c.save()
    c.translate(s.x, s.y - 11)
    c.rotate(s.angle)
    if (s.kind === 'gun') {
      box(c, '#ff773e', -18, -3, 21, 6)
      box(c, '#fffa94', -11, -2, 15, 4)
    } else {
      oval(c, '#5486c2', 0, 0, 7, 7)
      oval(c, 'white', 0, -1, 6, 5)
    }
    c.restore()
  }
}
function render(root) {
  const { ctx: c, background, sprites, state: s } = root.raid
  const d = s.data
  const time = performance.now()
  c.imageSmoothingEnabled = false
  c.drawImage(background, 0, 0, 1760, 824)
  c.save()
  c.scale(2, 2)
  arena(c, d, time)
  const sorted = d.runners.filter((p) => p.hp).sort((a, b) => a.y - b.y)
  const occupied = []
  for (const p of sorted) {
    const owner = p.bot || s.players.find((q) => q.id === p.id)
    const color = owner.online ? owner.color : '#abaeb9'
    const { x, y } = p
    oval(c, '#082554aa', x, y, 16, 6)
    c.strokeStyle = p.cold ? '#54faff' : color
    c.lineWidth = 2
    c.stroke()
    c.save()
    c.translate(x, y)
    if (p.safe) c.rotate(Math.sin(time / 40) * 0.42)
    if (!owner.online) c.globalAlpha = 0.6
    const pose = p.moving && Math.floor(time / 135) % 2 ? '-step' : '-idle'
    const img = sprites[owner.avatar + pose]
    if (img.naturalWidth) c.drawImage(img, -13, -33, 26, 33)
    if (!d.survivor) {
      if (p.swing) {
        c.rotate(p.swing.angle)
        c.beginPath()
        c.arc(0, 0, 31, -0.94, 0.94)
        c.strokeStyle = p.swing.kind === 'kick' ? '#ff643f' : '#fff'
        c.lineWidth = 5
        c.stroke()
      }
      icon(c, p.swing?.kind || p.weapon, p.swing ? 24 : 13, -10)
    } else if (d.hasKey) icon(c, 'key', 15, -11)
    c.restore()
  }
  for (const p of sorted) {
    const owner = p.bot || s.players.find((q) => q.id === p.id)
    const color = owner.online ? owner.color : '#abaeb9'
    const { x, y } = p
    let top = y - 44
    while (top > 25 && occupied.some(([u, v]) => Math.abs(u - x) < 38 && Math.abs(v - top) < 21)) top -= 21
    occupied.push([x, top])
    label(c, p.id, x, top, p.cold ? '#91faff' : color, 15)
    if (!d.survivor) {
      box(c, '#13223c', x - 16, top + 3, 32, 6)
      for (let i = 0; i < maxHP; i++) box(c, i < p.hp ? '#ff526a' : '#455572', x - 14 + i * 5, top + 4, 4, 4)
    }
  }
  for (const e of d.events) {
    c.globalAlpha = Math.min(1, Math.max(0, (950 - e.age) / 350))
    if (e.age < 380 && e.text.startsWith('−')) {
      const t = e.age / 380
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6
        const reach = (i % 2 ? 34 : 49) * t
        const size = Math.ceil((1 - t) * 6)
        box(
          c,
          i % 3 ? '#fff' : '#ffb83d',
          e.x + Math.cos(angle) * reach,
          e.y - 16 + Math.sin(angle) * reach + 16 * t * t,
          size,
          size,
        )
      }
    }
    label(c, e.text, e.x, e.y - 25 - e.age * 0.05, e.text.startsWith('−') ? '#ff7562' : '#ffeb79', 16)
  }
  c.restore()
}

export function tv(root, s) {
  if (!root.raid) {
    root.innerHTML =
      '<canvas class="raid-field" width="1760" height="824" aria-label="Taistelu lumisella mökkirinteellä"></canvas><div class="raid-ribbon"><span></span><b></b></div>'
    const sprites = {}
    root.raid = {
      ctx: root.querySelector('canvas').getContext('2d', { alpha: false }),
      background: scenery(),
      sprites,
    }
    for (const avatar of ['santa', 'elf', 'deer']) {
      for (const pose of ['idle', 'step']) {
        const key = avatar + '-' + pose
        const image = (sprites[key] = new Image())
        image.onload = () => {
          if (root.isConnected) render(root)
        }
        image.src = '/assets/actors/' + key + '.png'
      }
    }
  }
  root.raid.state = s
  const d = s.data
  const ribbon = root.querySelector('.raid-ribbon')
  const count = d.runners.filter((p) => p.hp).length
  ribbon.firstChild.textContent = d.survivor
    ? d.hasKey
      ? 'Avain löytyi! Palaa mökin ovelle ja paina SISÄÄN.'
      : 'Avain on kultaisessa lahjassa. Mene viereen ja paina AVAA.'
    : d.radius < 448
      ? 'Pysy sinisen kehän sisällä. Potkaise muut myrskyyn!'
      : 'Kerää lahjoja juoksemalla niiden yli. Yksin huipulla saat 5 p/s.'
  ribbon.lastChild.textContent = d.survivor ? d.survivor + ' · Viimeinen jäljellä' : count + ' jäljellä'
  render(root)
}

export function phone(root, { data: d }) {
  if (d.out) {
    root.innerHTML =
      '<div class="raid-done"><h2>Putosit!</h2><p>' +
      d.points +
      ' p · Katso telkkaria</p>' +
      clock(d.until) +
      '</div>'
    return
  }
  const equipment = { snow: 'Lumipallot', gun: 'Ase', axe: 'Kirves' }[d.weapon]
  const item = equipment ? equipment + (d.ammo ? ' × ' + d.ammo : '') : d.hasKey ? 'Mökin avain' : 'Avaimen etsintä'
  const health = '♥'.repeat(d.hp) + '♡'.repeat(maxHP - d.hp)
  controller(root, {
    cue: d.cue,
    feedback: d.feedback,
    primary: d.primary,
    secondary: d.secondary,
    html:
      '<div class="raid-summary"><span class="raid-vitals">' +
      health +
      '</span><div>' +
      item +
      ' · ' +
      d.points +
      ' p</div></div>',
  })
  root.querySelector('.main-pad').classList.toggle('cooling', !!d.cooling)
  root.querySelector('.alt-pad').classList.toggle('cooling', !!d.kicking)
}
