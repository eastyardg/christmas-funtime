import * as T from '../three.module.js'
import { panorama } from '../panorama.js'
import { course, padRadius, padSpacing } from './course.js'
import { frame, position } from './track.js'

// Static ribbons and faceted scenery are batched by track sector, allowing
// whole sectors behind the viewer or beyond the fog to be skipped.
function batch(scene) {
  const vertices = [],
    colors = []
  const color = new T.Color()
  function triangle(a, b, c, tint) {
    color.setHex(tint)
    for (const p of [a, b, c]) {
      vertices.push(p.x, p.y, p.z)
      colors.push(color.r, color.g, color.b)
    }
  }
  function quad(a, b, c, d, tint) {
    triangle(a, b, c, tint)
    triangle(c, d, a, tint)
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
    scene.add(mesh)
    return mesh
  }
  return { triangle, quad, finish }
}

function shift(f, p, x, y, z = 0) {
  return { x: p.x + x * f.cos + z * f.sin, y: p.y + y, z: p.z + x * f.sin - z * f.cos }
}

function fir(b, p, h) {
  const ring = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)])
  for (let tier = 0; tier < 3; tier++) {
    const width = h * (0.233 - tier * 0.047)
    for (const snow of [false, true]) {
      const r = width * (snow ? 0.92 : 1)
      const y = p.y + h * (tier * 0.22 + (snow ? 0.065 : 0))
      const top = { x: p.x, y: y + h * (0.48 - tier * 0.046), z: p.z }
      const points = ring.map(([x, z]) => ({ x: p.x + r * x, y, z: p.z + r * z }))
      for (let i = 0; i < 6; i++)
        b.triangle(
          points[i],
          points[(i + 1) % 6],
          top,
          (snow ? [0xc8e6ff, 0x93badb, 0xf5fcff] : [0x082940, 0x125467, 0x193950])[i % 3],
        )
    }
  }
}

function edge(f, side) {
  return position(f, side * (f.width / 2 + (side < 0 ? f.left : f.right)))
}

function sector(scene, start, end) {
  const b = batch(scene)
  for (let m = start; m < end; m += 2) {
    const f = frame(course, m),
      next = frame(course, m + 2)
    const stripe = m % 8 < 4
    for (const side of [-1, 1]) {
      const row = (v) => {
        const half = v.width / 2
        const wall = side < 0 ? v.left : v.right
        return [
          0,
          0.025,
          0.5,
          0.56,
          0.94,
          padRadius,
          half,
          half + 0.2 * wall,
          half + 0.4 * wall,
          half + 0.61 * wall,
          half + 0.8 * wall,
          half + 0.89 * wall,
          half + 0.98 * wall,
          half + wall,
        ].map((u) => position(v, u * side))
      }
      const a = row(f),
        d = row(next)
      const padCenter = padSpacing * Math.round(m / padSpacing)
      const pad = padCenter > 0 && padCenter < course.length && Math.abs(m - padCenter) <= 5
      const palette = [
        stripe ? 0xe9fdff : 0xb8e0f6,
        0xb8e0f6,
        0xeaffff,
        0xc0e5f8,
        0xb9def7,
        0xaed8f4,
        0x99cced,
        0x90bfe5,
        0xa6d5f3,
        0xdaefff,
        0x2c6292,
        stripe ? 0xf44557 : 0xfffaff,
        0x163955,
      ]
      for (let i = 0; i < palette.length; i++) {
        const color = pad && i < 5 ? 0x096476 : palette[i]
        b.quad(a[i], d[i], d[i + 1], a[i + 1], color)
      }
      if (pad) {
        const point = (s, u) => position(frame(course, s), u * side, 0.045)
        b.quad(point(m, 0.98), point(m + 0.62, 0.98), point(m + 1.62, 0), point(m + 1, 0), 0xc4ff40)
      }
      if (m === course.length) {
        for (let i = 0; i < 5; i++) {
          const point = (s, u) => position(frame(course, s), u * side, 0.045)
          const u = i * 0.31
          b.quad(
            point(m, u),
            point(m + 2, u),
            point(m + 2, u + 0.31),
            point(m, u + 0.31),
            i % 2 ? 0x183a62 : 0xffffff,
          )
        }
      }
      const p = a.at(-1),
        q = d.at(-1)
      const rim = shift(f, p, 0.26 * side, 0),
        rim2 = shift(next, q, 0.26 * side, 0)
      b.quad(p, q, rim2, rim, 0xfafcff)
      b.quad(rim, rim2, shift(next, rim2, 0, -4), shift(f, rim, 0, -4), 0x637b98)
      const outward = (v, x, h) => shift(v, v, x * side, h)
      if (m % 8 === 0) {
        const pole = (x, y) => shift(f, p, x * side, y)
        b.quad(pole(0.06, 0), pole(0.16, 0), pole(0.16, 0.68), pole(0.06, 0.68), 0x15344f)
        if (m % 32 === 0) {
          b.quad(pole(0.12, 0), pole(0.22, 0), pole(0.22, 2.1), pole(0.12, 2.1), 0x152c46)
          b.quad(pole(-0.18, 1.9), pole(0.5, 1.9), pole(0.5, 2.15), pole(-0.18, 2.15), 0xffedb5)
        }
      }
      b.quad(
        shift(f, p, 0.08 * side, 0.51),
        shift(next, q, 0.08 * side, 0.51),
        shift(next, q, 0.08 * side, 0.66),
        shift(f, p, 0.08 * side, 0.66),
        0x254967,
      )
      const base = f.environment === 'viaduct' ? -7 : -0.95
      const far = (v, s) => outward(v, 18, 3 * Math.sin(s * 0.11) + base)
      b.quad(
        outward(f, 0, base),
        outward(next, 0, base),
        far(next, m + 2),
        far(f, m),
        m % 16 < 10 ? 0xb5cdec : 0xbad4ed,
      )
      if (m % 6 === 0)
        fir(b, outward(f, 6.6 + Math.sin(m) * 1.45, base - 0.5), 5.6 + 1.88 * Math.cos(m * side + 0.45))
      if (m % 10 === 0) fir(b, outward(f, 12 + Math.sin(m) * 2, base - 1), 9 + 3 * Math.sin(m + side))
      if (m % 10 === 0 && base < -1) {
        const post = (x, y) => outward(f, x, y)
        b.quad(post(1, -2), post(2, -2), post(2, -9), post(1, -9), 0x5c7691)
      }
    }
  }
  return b.finish()
}

function marker(scene, m, text, side) {
  const f = frame(course, m)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#061d39'
  ctx.fillRect(0, 0, 256, 96)
  ctx.strokeStyle = '#99ffdb'
  ctx.lineWidth = 7
  ctx.strokeRect(4, 4, 248, 88)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.font = 'bold 56px sans-serif'
  ctx.fillText(text, 128, 68)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(
    new T.PlaneGeometry(side ? 2.3 : 5, side ? 0.86 : 1.88),
    new T.MeshBasicMaterial({ map }),
  )
  sign.position.copy(side ? edge(f, side) : f)
  sign.position.y += side ? 1.12 : 4
  sign.rotation.y = -f.heading
  scene.add(sign)
}

export function venue(scene) {
  scene.background = new T.Color(0xabcaeb)
  scene.fog = new T.Fog(0xa6c8e5, 34, 152)
  scene.add(new T.HemisphereLight(0xfff8f6, 0x93b3da, 1.8))
  const sun = new T.DirectionalLight(0xfff8eb, 2.1)
  sun.position.set(-5, 8, 2)
  scene.add(sun)
  const texture = new T.CanvasTexture(panorama())
  texture.colorSpace = T.SRGBColorSpace
  const sky = new T.Mesh(
    new T.CylinderGeometry(180, 180, 270, 72, 1, true),
    new T.MeshBasicMaterial({ map: texture, side: T.BackSide, fog: false }),
  )
  scene.add(sky)
  const sectors = []
  for (let start = 0; start < course.length + course.runout; start += 80) {
    const end = Math.min(start + 80, course.length + course.runout)
    sectors.push({ start, end, mesh: sector(scene, start, end) })
  }
  course.corners.forEach(([start, , radius], i) => {
    const text = String(i + 1).padStart(2, '0')
    marker(scene, start, radius > 0 ? text + '  »' : '«  ' + text, -Math.sign(radius))
  })
  marker(scene, course.length, 'FINISH', 0)
  return (camera, m) => {
    sky.position.copy(camera.position)
    sky.position.y += 72
    for (const { start, end, mesh } of sectors) mesh.visible = m >= start - 180 && m <= end + 50
  }
}
