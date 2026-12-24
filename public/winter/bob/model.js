import * as T from '../three.module.js'

const teams = { Puna: 0xe32a44, Kulta: 0xf9aa14, Minttu: 0x00b59e }
const navy = 0x071831,
  pearl = 0xfaffff

// One draw for the runners and trim, then one per independently leaning
// rider. These local transforms stay fixed for the entire race.
function parts(parent, geometry, count) {
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({ roughness: 0.44, flatShading: true }),
    count,
  )
  parent.add(mesh)
  const matrix = new T.Matrix4()
  let index = 0
  return (x, y, z, w, h, d, tint) => {
    mesh.setMatrixAt(index, matrix.makeScale(w, h, d).setPosition(x, y, z))
    mesh.setColorAt(index++, new T.Color(tint))
  }
}

function shell(body, tint) {
  // Cross sections follow the nose fairing, open cockpit and rounded tail.
  const stations = [
    [-1.88, 0.08, 0.28],
    [-1.75, 0.31, 0.52],
    [-1.37, 0.47, 0.68],
    [-1.09, 0.49, 0.59],
    [-0.3, 0.51, 0.5],
    [1.14, 0.47, 0.52],
    [1.45, 0.42, 0.54],
    [1.58, 0.33, 0.41],
  ]
  const positions = [],
    colors = []
  let last
  function face(points, hex) {
    const color = new T.Color(hex)
    for (const i of [0, 1, 2, 2, 3, 0]) {
      positions.push(...points[i])
      colors.push(...color.toArray())
    }
  }
  for (const [z, w, h] of stations) {
    const row = [
      [0, 0.09],
      [0.7, 0.1],
      [0.96, 0.21],
      [1, 0.29],
      [0.98, 0.33],
      [0.9, h],
      [0.72, h],
      [0.65, 0.23],
      [0, 0.23],
    ].map(([x, y]) => [x * w, y, z])
    if (last) {
      const palette = [navy, navy, tint, pearl, tint, pearl, navy, navy]
      for (let i = 0; i < palette.length; i++) face([last[i], last[i + 1], row[i + 1], row[i]], palette[i])
      if (z <= -1.09 || z >= 1.45) {
        face([last[5], row[5], [0, h, z], [0, last[5][1], last[5][2]]], tint)
      }
    }
    last = row
  }
  face([last[0], last[2], last[5], [0, 0.41, 1.58]], tint)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.37,
    flatShading: true,
  })
  const half = new T.Mesh(geometry, material)
  const other = half.clone()
  other.scale.x = -1
  body.add(half, other)
}

export function sledModel(scene, data) {
  const hull = new T.Group()
  scene.add(hull)
  const color = teams[data.team]
  shell(hull, color)
  const box = parts(hull, new T.BoxGeometry(), 14)
  for (const side of [-1, 1]) {
    for (const z of [-1.12, 1.15]) {
      box(0.34 * side, 0.071, z, 0.083, 0.11, 0.62, 0x263855)
      box(0.34 * side, 0.022, z, 0.068, 0.024, 0.76, 0xb7d7e8)
    }
    box(0.208 * side, 0.31, 1.593, 0.067, 0.2, 0.018, pearl)
    box(0.294 * side, 0.267, 1.593, 0.035, 0.111, 0.018, navy)
  }
  box(0, 0.27, 1.598, 0.24, 0.155, 0.025, navy)
  box(0, 0.27, 1.617, 0.2, 0.061, 0.014, 0xffd69f)
  const geometry = new T.SphereGeometry(1, 12, 8)
  const riders = data.colors.map((tint, i) => {
    const rider = new T.Group()
    hull.add(rider)
    rider.position.set(0, 0.3, 1.02 - i * 0.56)
    const add = parts(rider, geometry, 6)
    const sphere = (c, y, z, w, h, d) => add(0, y, z, w, h, d, c)
    sphere(color, 0.17, -0.08, 0.345, 0.214, 0.23)
    sphere(navy, 0.23, -0.074, 0.304, 0.197, 0.24)
    sphere(pearl, 0.46, -0.13, 0.185, 0.197, 0.213)
    sphere(navy, 0.44, -0.13, 0.192, 0.104, 0.219)
    sphere(tint, 0.51, -0.133, 0.191, 0.102, 0.22)
    sphere(pearl, 0.536, -0.13, 0.034, 0.135, 0.221)
    return rider
  })
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 20),
    new T.MeshBasicMaterial({ color: 0x0d4174, transparent: true, opacity: 0.38 }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.scale.set(0.55, 1.7, 1)
  shadow.position.y = 0.044
  hull.add(shadow)
  return { hull, riders, shadow }
}

export function spray(parent) {
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0xf6ffff }),
    60,
  )
  parent.add(dust)
  const particle = new T.Object3D()
  return (s, m) => {
    const power = Math.min(1, 0.15 + Math.abs(s.slip) * 0.24 + (s.scrape ? 0.8 : s.boost ? 0.47 : 0))
    dust.material.color.setHex(s.scrape ? 0xffba57 : 0xf6ffff)
    for (let i = 0; i < dust.count; i++) {
      const age = (i * 0.618 + m * 0.23) % 1
      const side = i % 2 === 0 ? -1 : 1
      const height = Math.sin(age * Math.PI)
      particle.position.set(
        side * (0.33 + age * (0.2 + (i % 8) * 0.11)),
        0.04 + height * power * (0.09 + (i % 7) * 0.1),
        1.25 + age * 2.35,
      )
      const size = (0.018 + 0.046 * power) * (1 - age)
      particle.scale.set(size, size, size * (s.boost ? 5 : 1.55))
      particle.updateMatrix()
      dust.setMatrixAt(i, particle.matrix)
    }
    dust.instanceMatrix.needsUpdate = true
  }
}
