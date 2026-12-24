import * as T from './three.module.js'

// Bake each assembly into a single faceted mesh. Local -Z is forward.
function assembly(paint) {
  const positions = [],
    colors = []
  function primitive(geometry, position, scale, color, rotation) {
    geometry.scale(...scale)
    if (rotation) geometry.applyQuaternion(rotation)
    geometry.translate(...position)
    const vertices = geometry.attributes.position
    const tint = new T.Color(color)
    const index = geometry.index
    for (let i = 0; i < (index?.count ?? vertices.count); i++) {
      const j = index ? index.getX(i) : i
      positions.push(vertices.getX(j), vertices.getY(j), vertices.getZ(j))
      colors.push(tint.r, tint.g, tint.b)
    }
    geometry.dispose()
  }
  function box(center, size, color) {
    primitive(new T.BoxGeometry(), center, size, color)
  }
  function oval(center, size, color) {
    primitive(new T.SphereGeometry(1, 10, 7), center, size, color)
  }
  function rod(a, b, radius, color, topRadius = radius) {
    const direction = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a))
    const center = a.map((value, i) => (value + b[i]) / 2)
    const length = direction.length()
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize())
    primitive(new T.CylinderGeometry(topRadius, radius, length, 8), center, [1, 1, 1], color, rotation)
  }

  // Stations describe the nose, seat, track or skis from front to back.
  // Each station holds [z, bottom, top, half width, top half width].
  function shell(stations, color, x = 0) {
    const tint = new T.Color(color)
    function face(a, b, c, d) {
      for (const point of [a, b, c, c, d, a]) {
        positions.push(...point)
        colors.push(tint.r, tint.g, tint.b)
      }
    }
    let previous
    for (const [z, b, t, w, h = w * 0.84] of stations) {
      const ring = [
        [x - w, b, z],
        [x + w, b, z],
        [x + h, t, z],
        [x - h, t, z],
      ]
      if (previous) {
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4
          face(previous[i], previous[j], ring[j], ring[i])
        }
      } else face(...ring.slice().reverse())
      previous = ring
    }
    face(...previous)
  }
  paint({ box, oval, rod, shell })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }))
}

const rubber = 0x12182a,
  charcoal = 0x283449,
  metal = 0x99aebf,
  frost = 0xf3faff

function chassis({ box, rod, shell }) {
  // Endless belt and exposed idlers below the rear tunnel.
  shell(
    [
      [-2, 0.8, 2.1, 1.52],
      [-0.3, 0.04, 2.2, 1.52],
      [6.7, 0.04, 2.2, 1.52],
      [7.8, 0.65, 2.1, 1.52],
    ],
    rubber,
  )
  for (let i = 0; i < 13; i++) box([0, 0.14, i * 0.55], [3.32, 0.24, 0.22], charcoal)
  for (let i = 0; i < 4; i++) box([0, 0.78 + i * 0.33, 7.77], [3.06, 0.16, 0.23], charcoal)
  for (const s of [-1, 1]) {
    for (const z of [0.2, 2, 3.8, 5.6, 6.85]) {
      rod([s * 1.48, 1, z], [s * 1.63, 1, z], 0.66, metal)
      rod([s * 1.6, 1, z], [s * 1.7, 1, z], 0.38, charcoal)
    }
    rod([s * 1.75, 1, 0], [s * 1.75, 1, 6.85], 0.13, metal)
    // Twin skis with raised tips, grab loops and A-arms.
    const x = s * 3.65
    rod([x, 0.32, -5.7], [x, 1.5, -5.35], 0.29, metal)
    for (const z of [-6.9, -3.3]) rod([s * 1.6, 1.78, z], [x, 1.25, -5.4], 0.15, charcoal)
    rod([s * 2.35, 3.1, -4.8], [x, 1.2, -5.3], 0.24, 0xff9a27)
    box([s * 2.53, 2.05, 1.15], [1.24, 0.35, 6.9], charcoal)
    for (let i = 0; i < 8; i++) box([s * 2.92, 2.26, -1.7 + i * 0.79], [0.5, 0.1, 0.36], metal)
  }
  shell(
    [
      [-8.75, 2.9, 3.19, 1.56],
      [-7.4, 1.57, 3.31, 2.63],
      [-4.3, 1.32, 3.41, 3.02],
      [-1.25, 1.5, 3.5, 2.8],
      [1, 1.87, 3.24, 2.18],
      [8.2, 2.1, 3.12, 2.05],
    ],
    charcoal,
  )
  // Ceramic white cowl, stepped vents, amber corner lights and tinted shield.
  shell(
    [
      [-8.65, 3.15, 3.48, 1.57],
      [-7.33, 3.24, 4.16, 2.66],
      [-4, 3.29, 5.62, 3.07, 2.34],
      [-2, 3.37, 5.86, 2.7, 1.93],
      [-1.18, 3.38, 4.4, 2.63],
    ],
    frost,
  )
  for (const s of [-1, 1]) {
    rod([s * 1.54, 3.06, -8.7], [s * 2.68, 3.06, -7.41], 0.15, rubber)
    for (let i = 0; i < 3; i++) {
      const z = -7.55 + i * 0.69
      rod([s * 0.22, 4.08 + i * 0.31, z], [s * 1.67, 4.08 + i * 0.31, z + 0.19], 0.105, metal)
    }
    rod([s * 0.12, 5.25, -5.01], [s * 1.84, 5.25, -4.91], 0.32, 0xffffda)
    rod([s * 1.86, 5.25, -4.92], [s * 2.24, 5.25, -4.7], 0.28, 0xffaa34)
    rod([s * 1.57, 5.62, -2.16], [s * 2.87, 7.22, -2.9], 0.12, charcoal)
    box([s * 2.87, 7.24, -2.9], [0.74, 0.5, 0.38], rubber)
  }
  rod([-1.57, 3.06, -8.7], [1.57, 3.06, -8.7], 0.15, rubber)
  shell(
    [
      [-4.94, 5.35, 5.57, 1.86],
      [-4.33, 5.4, 6.63, 2.13],
      [-3.14, 5.46, 8.52, 2.16, 1.89],
      [-2.17, 5.56, 6.43, 2.04],
    ],
    0x55758e,
  )
  rod([-1.91, 8.5, -3.14], [1.91, 8.5, -3.14], 0.09, 0xb6d5e5)
  rod([0, 5, -2], [0, 6.63, -1.44], 0.26, charcoal)
  rod([-2.58, 6.63, -1.44], [2.58, 6.63, -1.44], 0.21, rubber)

  // Two-level seat, padded backrest, rear cargo rack and tail light.
  shell(
    [
      [-1.65, 3.25, 4.71, 1.94],
      [1, 3.1, 4.37, 1.86],
      [3.27, 3.07, 4.47, 1.92],
      [4.2, 3.07, 4.93, 1.98],
      [6.3, 3.08, 4.95, 1.93],
      [6.67, 3.08, 4.38, 1.75],
    ],
    rubber,
  )
  for (const s of [-1, 1]) {
    rod([s * 1.22, 3.21, 6.4], [s * 1.22, 6.07, 6.68], 0.15, metal)
    rod([s * 2.07, 3.12, 5.6], [s * 2.07, 4.03, 6.9], 0.13, metal)
    rod([s * 2.07, 4.03, 6.9], [s * 2.07, 4.03, 8.33], 0.13, metal)
    rod([s * 2.07, 3.13, 8.15], [s * 2.07, 4.03, 8.33], 0.13, metal)
    box([s * 1.63, 2.68, 8.26], [0.46, 0.46, 0.2], 0xff881a)
  }
  shell(
    [
      [6.1, 5.08, 6.39, 1.55],
      [6.53, 4.91, 6.54, 1.72],
      [6.99, 5.11, 6.32, 1.64],
    ],
    charcoal,
  )
  rod([-2.07, 4.03, 8.33], [2.07, 4.03, 8.33], 0.13, metal)
  box([0, 2.72, 8.24], [2.68, 0.64, 0.29], 0xff1431)
  box([0, 2.78, 8.41], [2.28, 0.19, 0.09], 0xffb794)
}

function rider(color) {
  return assembly(({ rod, oval, box }) => {
    const piping = new T.Color(color).multiplyScalar(0.46)
    for (const s of [-1, 1]) {
      rod([s * 1.12, 4.94, 2.22], [s * 2.21, 4.47, 0.36], 0.76, charcoal, 0.67)
      rod([s * 2.21, 4.5, 0.36], [s * 2.32, 2.81, 1.04], 0.64, rubber, 0.47)
      box([s * 2.35, 2.73, 0.54], [1.05, 0.84, 2.14], rubber)
      rod([s * 1.62, 7.81, 1.16], [s * 2.6, 6.49, 0.89], 0.77, color, 0.64)
      rod([s * 2.6, 6.49, 0.89], [s * 2.26, 6.68, -1.24], 0.63, piping, 0.48)
      oval([s * 2.26, 6.68, -1.39], [0.57, 0.58, 0.67], rubber)
    }
    oval([0, 4.99, 2.18], [1.84, 1.05, 1.45], charcoal)
    rod([0, 5.19, 2.13], [0, 7.95, 1.09], 1.66, color, 2.02)
    rod([0, 5.59, 2.01], [0, 5.86, 1.91], 1.76, frost, 1.79)
    oval([0, 7.88, 1.04], [2.11, 0.94, 1.93], color)
    oval([0, 8.39, 0.9], [1.71, 0.68, 1.64], 0xffb323)
    oval([0, 9.78, 0.44], [1.78, 1.84, 1.75], frost)
    oval([0, 9.81, -0.14], [1.82, 1.13, 1.64], rubber)
    oval([0, 9.86, -0.35], [1.77, 0.87, 1.56], 0x277591)
    oval([0, 10.43, 0.45], [1.79, 1.33, 1.77], color)
    oval([0, 11.86, 0.97], [0.58, 0.59, 0.58], frost)
  })
}

function ski() {
  const mesh = assembly(({ shell, rod }) => {
    shell(
      [
        [-10.6, 1.28, 1.53, 0.39],
        [-10, 0.64, 0.92, 0.72],
        [-8, 0.05, 0.38, 0.78],
        [-2.25, 0.04, 0.37, 0.76],
        [-1.85, 0.22, 0.46, 0.54],
      ],
      rubber,
      0,
    )
    rod([0, 1.4, -10.5], [0, 1.9, -9.6], 0.11, charcoal)
    rod([0, 1.9, -9.6], [0, 0.32, -8], 0.11, charcoal)
  })
  mesh.position.z = 5.5
  return mesh
}

export function snowmobile(color) {
  const sled = new T.Group()
  const pilot = rider(color)
  const skis = [-1, 1].map((side) => {
    const pivot = new T.Group()
    pivot.position.set(side * 3.65, 0, -5.5)
    pivot.add(ski())
    return pivot
  })
  sled.add(assembly(chassis), pilot, ...skis)
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({
      color: 0x19314e,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  )
  shadow.scale.set(4.5, 9.7, 1)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.08
  sled.add(shadow)
  return { sled, pilot, skis }
}
