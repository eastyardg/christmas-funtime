import * as T from './three.module.js'

// Static ribbons and faceted scenery are batched by track sector, allowing
// whole sectors behind the viewer or beyond the fog to be skipped.
export function batch(scene) {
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

export function fir(b, p, h) {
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
