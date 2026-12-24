import { inrun, landing } from '../jump-hill.js'
import { panorama } from '../panorama.js'

// Software projection for browsers where WebGL cannot be initialized.
export function fallbackView(canvas) {
  canvas.width = 880
  canvas.height = 442
  const ctx = canvas.getContext('2d')
  const sky = panorama()
  function quad(a, b, c, d, fill) {
    ctx.fillStyle = fill
    ctx.beginPath()
    for (const p of [a, b, c, d]) ctx.lineTo(...p)
    ctx.closePath()
    ctx.fill()
  }
  function update({ athlete: a }) {
    ctx.drawImage(sky, 80, 40, 460, 203, 0, 0, 880, 442)
    const pitch = (a.x < 0 ? inrun : landing)(a.x).angle * 0.78
    ctx.save()
    ctx.translate(440, 206)
    ctx.rotate(-a.roll * 0.27)
    for (let i = 180; i >= 0; i--) {
      const x = Math.floor(a.x) + i
      const ramp = x < 0
      const surface = ramp ? inrun : landing
      const half = ramp ? 1.65 : 17
      const project = (m, z, h = 0) => {
        const dy = surface(m).y - a.y - 1 + h,
          dx = m - a.x
        const scale = 345 / Math.max(0.15, dx * Math.cos(pitch) + dy * Math.sin(pitch))
        return [(z - a.z) * scale, (dx * Math.sin(pitch) - dy * Math.cos(pitch)) * scale]
      }
      const strip = (l, r, c, height = 0) =>
        quad(project(x, l), project(x, r, height), project(x + 1, r, height), project(x + 1, l), c)
      strip(-half, half, x % 5 ? '#d9efff' : '#cce8ff')
      for (const side of [-1, 1]) {
        strip(side * half, side * half, x < 0 && x >= -12 ? '#9afa46' : x % 4 ? '#164979' : '#ff5164', 0.8)
        if (ramp) strip(side * 0.15, side * 0.3, '#87b6d2')
      }
    }
    for (const side of [-1, 1]) {
      const x = (56 + 93 * a.spread) * side
      quad([side * 47, 242], [side * 102, 242], [x + side * 35, 128], [x, 128], '#ef4049')
      quad([x, 128], [x + side * 35, 128], [x + side * 31, 103], [x + side * 6, 103], '#a5ff37')
    }
    ctx.restore()
  }
  return { update, dispose() {} }
}
