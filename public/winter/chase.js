import * as T from './three.module.js'
import { coursePoint } from './scooter.js'
import { panorama } from './panorama.js'
import { snowmobile } from './snowmobile.js'
import { powder } from './powder.js'

// The TV map and the rider's camera use the same centreline and right vector.
// Map pixels become horizontal world units. Height repeats at the lap boundary.
function point(t, x = 0) {
  const p = coursePoint(t, x)
  const h = (t * Math.PI) / 6
  return {
    x: p.x,
    z: p.y,
    y: 8 * Math.sin(h * 2) + 5 * Math.sin(3 * h + 0.8) + 3 * Math.sin(h * 5),
    yaw: -p.angle - Math.PI / 2,
  }
}

// A batch of coloured blocks costs one draw call regardless of how many
// trees, lamps and buildings the phone can see.
function blocks(parent, paint) {
  const block = new T.Object3D(),
    items = []
  function add(x, y, z, w, h, d, color, yaw = 0, roll = 0) {
    block.position.set(x, y, z)
    block.scale.set(w, h, d)
    block.rotation.set(0, yaw, roll, 'YXZ')
    block.updateMatrix()
    items.push([block.matrix.clone(), new T.Color(color)])
  }
  paint(add)
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), items.length)
  items.forEach(([matrix, color], i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color)
  })
  parent.add(mesh)
  return mesh
}

function landscape(scene) {
  const verts = [],
    colors = []
  function drift(t, side) {
    const angle = (t * Math.PI) / 6
    const depth = 1.6 + 0.53 * Math.cos(23 * angle + side) + 0.3 * Math.sin(71 * angle)
    const edge = point(t, side * (0.95 - 0.011 * depth))
    const crest = point(t, side * 0.991)
    const bank = point(t, side * 1.03)
    edge.y += 0.16
    crest.y += depth * 0.68
    bank.y += depth * 0.75
    return [edge, crest, bank]
  }
  function face(corners, color) {
    const tint = new T.Color(color)
    for (const i of [0, 1, 2, 2, 3, 0]) {
      const p = corners[i]
      verts.push(p.x, p.y, p.z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  function strip(a, b, left, right, height, color) {
    const corners = [point(a, left), point(a, right), point(b, right), point(b, left)]
    for (const p of corners) p.y += height
    face(corners, color)
  }
  for (let i = 0; i < 240; i++) {
    const a = i / 20,
      b = (i + 1) / 20
    strip(a, b, -1.05, 1.05, 0, i % 4 < 2 ? 0xaacde4 : 0xb0d2e7)
    for (const side of [-1, 1]) {
      strip(a, b, side * 1.04, side * 2.35, -0.1, 0x88aed2)
      const left = drift(a, side),
        right = drift(b, side)
      face([left[0], left[1], right[1], right[0]], i % 3 === 0 ? 0xd4eafb : 0xd9f0ff)
      face([left[1], left[2], right[2], right[1]], 0xf8fdff)
      strip(a, b, side * 0.89, side * 0.922, 0.15, i % 6 < 3 ? 0xff4558 : 0xfff6d2)
      strip(a, b, side * 0.86, side * 0.89, 0.13, 0xeafcff)
      if (i % 4 < 3) strip(a, b, side * 0.36, side * 0.37, 0.12, 0x93bad6)
    }
    if (i % 3 === 0) strip(a, b, -0.012, 0.012, 0.12, 0xffffff)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })))
  let seed = 939
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const samples = Array.from({ length: 120 }, (_, i) => point(i / 10))
  const clear = (p, r) => samples.every((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > r * r)
  const lights = []
  blocks(scene, (add) => {
    add(440, -40, 220, 2000, 22, 2000, 0x88aace)
    for (let i = 0; i < 120; i++) {
      const side = i % 2 ? 1 : -1
      const p = point(i / 10, side * 1.07)
      if (!clear(p, 45)) continue
      add(p.x, p.y + 1, p.z, 2.2, 4, 15, 0x52789d, p.yaw)
      add(p.x, p.y + 3, p.z, 2.6, 0.85, 15, 0xeefbff, p.yaw)
      if (i % 5 === 0) {
        add(p.x, p.y + 9, p.z, 1.2, 18, 1.2, 0x342842)
        add(p.x, p.y + 17, p.z, 3, 4, 3, 0xffd264)
        add(p.x, p.y + 19.5, p.z, 4, 1, 4, 0xffffff)
        lights.push([p.x, p.y + 17, p.z])
      }
    }
    for (let i = 0; i < 260; i++) {
      const p = point((i * 12) / 260, (i % 2 ? 1 : -1) * (1.26 + rand() * 1.44))
      if (!clear(p, 56)) continue
      const h = 21 + rand() * 38
      add(p.x, p.y - 4, p.z, 3, 26, 3, 0x513846)
      for (let j = 0; j < 4; j++) {
        const w = h * (0.51 - j * 0.11)
        add(p.x, p.y + h * (0.25 + 0.19 * j), p.z, w, h * 0.19, w, j % 2 ? 0x15605a : 0x154457, 0.25)
        add(p.x, p.y + h * (0.36 + 0.19 * j), p.z, w * 0.92, h * 0.085, w * 0.92, 0xc0e5ff, 0.25)
      }
    }
    for (let i = 0; i < 12; i++) {
      const p = point(i + 0.32, -1.92)
      if (!clear(p, 75)) continue
      add(p.x, p.y, p.z, 34, 36, 29, 0x863e36)
      for (let k = 0; k < 6; k++) add(p.x, p.y + 18 + k * 2, p.z, 39 - k * 6, 2.5, 35, 0xfff2db)
      for (const side of [-1, 1])
        for (const offset of [-9, 9]) {
          add(p.x + offset, p.y + 10, p.z + side * 14.6, 6, 6, 0.5, 0xffca53)
          add(p.x + side * 17.1, p.y + 10, p.z + offset, 0.5, 6, 6, 0xffca53)
        }
    }
    const p = point(0)
    for (const side of [-1, 1]) {
      const q = point(0, side)
      add(q.x, q.y + 15, q.z, 3, 32, 3, 0xf33d4b, p.yaw)
    }
    for (let i = 0; i < 20; i++) {
      const q = point(0, (i - 9.5) / 10)
      for (let j = 0; j < 2; j++)
        add(q.x, q.y + 29 + j * 4.6, q.z, 4.63, 4.62, 2, (i + j) % 2 ? 0xffffff : 0x1d2540, p.yaw)
    }
  })
  const halo = document.createElement('canvas')
  halo.width = halo.height = 32
  const c = halo.getContext('2d')
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16)
  g.addColorStop(0, '#fffaaf')
  g.addColorStop(0.28, '#ffb53799')
  g.addColorStop(1, '#ff741400')
  c.fillStyle = g
  c.fillRect(0, 0, 32, 32)
  const bulbs = new T.BufferGeometry()
  bulbs.setAttribute('position', new T.Float32BufferAttribute(lights.flat(), 3))
  scene.add(
    new T.Points(
      bulbs,
      new T.PointsMaterial({
        size: 21,
        map: new T.CanvasTexture(halo),
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
}

export function start(canvas, player) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(67, 1, 0.6, 530)
  const skyTexture = new T.CanvasTexture(panorama())
  skyTexture.colorSpace = T.SRGBColorSpace
  skyTexture.magFilter = skyTexture.minFilter = T.NearestFilter
  const sky = new T.Mesh(
    new T.CylinderGeometry(370, 370, 580, 80, 1, true),
    new T.MeshBasicMaterial({ map: skyTexture, side: T.BackSide, fog: false }),
  )
  scene.add(sky)
  scene.fog = new T.FogExp2(0x9daccf, 0.0062)
  scene.add(new T.HemisphereLight(0xfff6ec, 0x97afff, 1.94))
  const sun = new T.DirectionalLight(0xffdeb4, 2.12)
  sun.position.set(-80, 120, 40)
  scene.add(sun)
  landscape(scene)
  const { sled, pilot } = snowmobile(player.color)
  scene.add(sled)
  const snow = new T.Group()
  scene.add(snow)
  const spray = powder(snow)
  const cameraTarget = new T.Vector3()
  const previewPoint = new T.Vector3()
  let previewStart = null
  const gates = Array.from({ length: 4 }, () => {
    const gate = new T.Group()
    scene.add(gate)
    blocks(gate, (add) => {
      for (const side of [-1, 1]) {
        add(side * 16, 6, 0, 0.9, 12, 1, 0x123b36)
        add(side * 16, 11, 0, 1.65, 7, 1.8, 0xacff29)
        add(side * 19, 12, 0, 6, 4, 0.8, 0x58ff26)
        add(side * 16, 3, 0, 1.3, 4, 1.3, 0xefffff)
      }
      add(0, 0.3, 0, 32, 0.32, 2, 0x9dff23)
    })
    return gate
  })
  let latest,
    frame,
    last = 0,
    received = 0,
    t = 0,
    x = 0,
    aspect = 0
  function render(now) {
    if (!canvas.isConnected || document.hidden || (previewStart === null && now - received > 500)) {
      suspend()
      return
    }
    frame = requestAnimationFrame(render)
    const dt = Math.min(0.09, (now - last) / 1000)
    if (dt < 0.014) return
    last = now
    const a = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    if (a !== aspect && a > 0) {
      aspect = a
      camera.aspect = a
      renderer.setSize(Math.min(800, Math.round(430 * a)), Math.min(430, Math.round(800 / a)), false)
    }
    const lead = previewStart === null ? Math.min(0.06, (now - received) / 1000) : 0
    const predicted = latest.t + lead * (latest.boosting ? 1.25 : 1)
    const reset = Math.abs(predicted - t) > 0.25 || dt >= 0.09
    t = reset ? predicted : T.MathUtils.damp(t, predicted, 35, dt)
    x = T.MathUtils.damp(x, latest.x + lead * latest.v, 32, dt)
    const p = point(t, x)
    const front = point(t + 0.045, x),
      rear = point(t - 0.045, x)
    const pitch = Math.atan2(front.y - rear.y, Math.hypot(front.x - rear.x, front.z - rear.z))
    sled.position.set(p.x, p.y + 0.18, p.z)
    sled.rotation.set(pitch, p.yaw - latest.v * 0.17, -latest.v * 0.025, 'YXZ')
    pilot.rotation.z = -latest.v * 0.08
    pilot.position.x = -latest.v * 0.4
    const behind = point(t - 0.24, x * 0.8),
      ahead = point(t + 0.19, x * 0.78)
    camera.position.set(behind.x, behind.y + 21, behind.z)
    cameraTarget.set(ahead.x, ahead.y + 4, ahead.z)
    if (previewStart !== null) {
      const blend = T.MathUtils.smoothstep(now - previewStart, 300, 2770)
      const azimuth = p.yaw + 2.42 * (1 - blend)
      const radius = aspect < 1 ? 25 : 21
      previewPoint.set(p.x + radius * Math.sin(azimuth), p.y + 13, p.z + radius * Math.cos(azimuth))
      camera.position.lerp(previewPoint, 1 - blend)
      cameraTarget.lerp(previewPoint.set(p.x, p.y + 6.6, p.z), 1 - blend)
    }
    camera.lookAt(cameraTarget)
    camera.rotateZ(-latest.v * 0.023)
    camera.fov = T.MathUtils.damp(camera.fov, (aspect < 1 ? 77 : 62) + (latest.boosting ? 10 : 0), 8, dt)
    camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    sky.position.y += 177
    gates.forEach((g, i) => {
      const entry = latest.gates[i]
      g.visible = !!entry
      if (entry) {
        const q = point(entry.at, entry.x)
        g.position.set(q.x, q.y, q.z)
        g.rotation.y = q.yaw
      }
    })
    snow.visible = previewStart === null
    if (snow.visible) spray(sled, dt, latest.v, latest.boosting, reset)
    renderer.render(scene, camera)
  }
  function suspend() {
    cancelAnimationFrame(frame)
    frame = null
  }
  canvas.dataset.camera = '3d'
  return {
    preview() {
      latest = { x: 0, v: 0, t: 0, gates: [] }
      previewStart = performance.now()
      frame = requestAnimationFrame(render)
    },
    update(data) {
      previewStart = null
      latest = data
      received = performance.now()
      if (!frame) frame = requestAnimationFrame(render)
    },
    suspend,
    dispose() {
      suspend()
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.map?.dispose()
        obj.material?.dispose()
        if (obj.isInstancedMesh) obj.dispose()
      })
      renderer.dispose()
    },
  }
}
