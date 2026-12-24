import * as T from './three.module.js'
import {
  coursePoint,
  bank,
  cruise,
  halfWidth,
  gateHalf,
  lapLength,
  scale as worldScale,
  surfaceHeight,
} from './trail.js'
import { panorama } from './panorama.js'
import { snowmobile } from './snowmobile.js'
import { powder } from './powder.js'
import { renderScale } from './resolution.js'

// The TV map and the rider's camera use the same centreline and right vector.
// Map pixels become horizontal world units. Height repeats at the lap boundary.
function point(t, x = 0) {
  const p = coursePoint(t, x)
  return {
    x: p.x * worldScale,
    z: p.y * worldScale,
    y: surfaceHeight(t, x),
    yaw: -p.angle - Math.PI / 2,
  }
}

// Keep gates in one batch each. Group the static scenery into small world
// cells so Three can cull whole forests outside the rider's view.
function blocks(parent, paint, cellSize = 0) {
  const block = new T.Object3D(),
    cells = new Map()
  function add(x, y, z, w, h, d, color, yaw = 0, roll = 0) {
    block.position.set(x, y, z)
    block.scale.set(w, h, d)
    block.rotation.set(0, yaw, roll, 'YXZ')
    block.updateMatrix()
    const key = cellSize ? Math.floor(x / cellSize) + ',' + Math.floor(z / cellSize) : ''
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push([block.matrix.clone(), new T.Color(color)])
  }
  paint(add)
  const geometry = new T.BoxGeometry()
  const material = new T.MeshLambertMaterial()
  for (const items of cells.values()) {
    const mesh = new T.InstancedMesh(geometry, material, items.length)
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    parent.add(mesh)
  }
}

function landscape(scene) {
  const verts = [],
    colors = []
  // Offset the samples longitudinally so that facets don't line up
  // across the packed snow. The outside edge follows the collision query.
  const rowsPerSector = 28
  const rows = lapLength * rowsPerSector
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const row = (i) => {
    const t = (i * lapLength) / rows
    const points = []
    for (const side of [-1, 1]) {
      const foot = bank(t, side)
      const offsets = [
        0.25,
        0.51,
        0.77,
        foot * 0.87,
        foot * 0.95,
        foot,
        foot + 0.055,
        foot + 0.115,
        foot + 0.18,
      ]
      // The tightest inside radius is 81 units. Fold the distant snow
      // down behind the bank before the inside normals can intersect.
      const far = side > 0 ? 79 : 150
      offsets.push(far / halfWidth)
      const strip = offsets.map((u, j) => {
        const at = j < 4 ? t + 0.013 * Math.sin((2 * Math.PI * 13 * i) / rows + j * 3 + side) : t
        const v = point(at, side * u)
        const light = 0.5 + 0.5 * Math.sin((37 * at * Math.PI * 2) / lapLength + 3 * j + side)
        const tint = new T.Color(
          j < 3 ? 0xabcde9 : j < 5 ? 0xe0f3ff : j === 5 ? 0x95b1d6 : j < 8 ? 0xf6fbff : 0x94afd8,
        )
        tint.lerp(new T.Color(j === 7 ? 0xffe6d9 : 0xe4f6ff), light * (j < 3 ? 0.19 : 0.45))
        return { ...v, tint }
      })
      const last = strip.at(-1)
      strip.push({ ...last, y: -32 })
      if (side < 0) points.push(...strip.reverse(), { ...point(t), tint: new T.Color(0xb2d4ed) })
      else points.push(...strip)
    }
    return points
  }
  let prev = row(0)
  for (let i = 1; i <= rows; i++) {
    const next = row(i)
    for (let j = 1; j < next.length; j++) {
      const left = prev[j - 1],
        right = prev[j],
        front = next[j],
        back = next[j - 1]
      const shade = 0.985 + 0.045 * Math.sin(i * 17 + j * 43)
      for (const v of [left, right, front, front, back, left]) {
        verts.push(v.x, v.y, v.z)
        colors.push(v.tint.r * shade, v.tint.g * shade, v.tint.b * shade)
      }
    }
    prev = next
    // Keep identical shared edges, but submit only the visible stretch of trail.
    if (i % rowsPerSector === 0 || i === rows) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      scene.add(new T.Mesh(geo, material))
      verts.length = colors.length = 0
    }
  }
  let seed = 939
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const samples = Array.from({ length: 360 }, (_, i) => point((i * lapLength) / 360))
  const clear = (p, r) => samples.every((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > r * r)
  const lights = []
  blocks(scene, (add) => add(660, -40, 330, 2600, 22, 2600, 0x88aace))
  const scenery = (add) => {
    for (let i = 0; i < 42; i++) {
      const side = i % 2 ? 1 : -1
      const p = point((i * lapLength) / 42, side * 1.22)
      if (clear(p, halfWidth + 6)) {
        add(p.x, p.y + 9, p.z, 1.2, 18, 1.2, 0x342842)
        add(p.x, p.y + 17, p.z, 3, 4, 3, 0xffd264)
        add(p.x, p.y + 19.5, p.z, 4, 1, 4, 0xffffff)
        lights.push([p.x, p.y + 17, p.z])
      }
    }
    for (let i = 0; i < 380; i++) {
      const p = point((i * lapLength) / 380, (i % 2 ? 1 : -1) * (1.3 + rand() * 1.35))
      if (!clear(p, halfWidth + 17)) continue
      const h = 21 + rand() * 38
      add(p.x, p.y - 17, p.z, 3, 68, 3, 0x513846)
      add(p.x, p.y - 24, p.z, h * 0.62, 48, h * 0.6, 0xa9ccee, 0.55)
      add(p.x, p.y - 1, p.z, h * 0.46, 4, h * 0.45, 0xd7eaff, 0.27)
      for (let j = 0; j < 4; j++) {
        const w = h * (0.51 - j * 0.11)
        add(p.x, p.y + h * (0.25 + 0.19 * j), p.z, w, h * 0.19, w, j % 2 ? 0x15605a : 0x154457, 0.25)
        add(p.x, p.y + h * (0.36 + 0.19 * j), p.z, w * 0.92, h * 0.085, w * 0.92, 0xc0e5ff, 0.25)
      }
    }
    for (let i = 0; i < lapLength; i++) {
      const p = point(i + 0.32, -1.92)
      if (!clear(p, halfWidth + 31)) continue
      add(p.x, p.y - 24, p.z, 55, 48, 53, 0xb6d6ef)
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
      const q = point(0, side * 1.16)
      add(q.x, q.y + 15, q.z, 3, 32, 3, 0xf33d4b, p.yaw)
    }
    for (let i = 0; i < 20; i++) {
      const q = point(0, (i - 9.5) * 0.116)
      for (let j = 0; j < 2; j++)
        add(
          q.x,
          p.y + 29 + j * 4.6,
          q.z,
          halfWidth * 0.116 + 0.04,
          4.62,
          2,
          (i + j) % 2 ? 0xffffff : 0x1d2540,
          p.yaw,
        )
    }
  }
  blocks(scene, scenery, 200)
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

// Three impressions share one geometry. Each distance sample joins the
// last pair of edges, including through a yaw change or a long frame.
function tracks(scene) {
  const count = 96,
    stride = 18
  const positions = new T.BufferAttribute(new Float32Array(count * stride * 3), 3)
  const tint = new T.BufferAttribute(new Float32Array(count * stride * 4), 4)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', tint)
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      side: T.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  )
  mesh.frustumCulled = false
  scene.add(mesh)
  const ages = new Float32Array(count).fill(2)
  let last,
    edges,
    index = 0
  function contacts(t, x, yaw) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const station = (forward, right) =>
      point(t + (forward * c - right * s) / cruise, x + (right * c + forward * s) / halfWidth)
    return [
      station(-6.6, -1.6),
      station(-6.6, 1.6),
      station(4, -4.05),
      station(4, -3.25),
      station(4, 3.25),
      station(4, 4.05),
    ]
  }
  return (t, x, yaw, reset, dt) => {
    if (!last || reset || t < last.t) {
      ages.fill(2)
      last = { t, x, yaw }
      edges = contacts(t, x, yaw)
    }
    const distance = Math.hypot((t - last.t) * cruise, (x - last.x) * halfWidth)
    const steps = Math.floor(distance / 1.25)
    for (let i = 1; i <= steps; i++) {
      const u = i / steps
      const next = contacts(
        last.t + u * (t - last.t),
        last.x + u * (x - last.x),
        last.yaw + u * (yaw - last.yaw),
      )
      ages[index] = 0
      let k = index * stride
      for (let j = 0; j < 6; j += 2) {
        for (const v of [edges[j], edges[j + 1], next[j + 1], next[j + 1], next[j], edges[j]])
          positions.setXYZ(k++, v.x, v.y + 0.105, v.z)
      }
      edges = next
      index = (index + 1) % count
    }
    if (steps) {
      last = { t, x, yaw }
      positions.needsUpdate = true
    }
    for (let i = 0; i < count; i++) {
      ages[i] += dt
      const fade = Math.max(0, 1 - ages[i] / 1.3)
      for (let j = 0; j < stride; j++)
        tint.setXYZW(i * stride + j, 0.14, 0.32, 0.54, fade * (j < 6 && i % 2 ? 0.32 : 0.17))
    }
    tint.needsUpdate = true
  }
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
  const { sled, pilot, skis } = snowmobile(player.color)
  scene.add(sled)
  const snow = new T.Group()
  scene.add(snow)
  const spray = powder(snow)
  const stamp = tracks(scene)
  const cameraTarget = new T.Vector3()
  const previewPoint = new T.Vector3()
  let previewStart = null
  const gates = Array.from({ length: 4 }, () => {
    const gate = new T.Group()
    scene.add(gate)
    blocks(gate, (add) => {
      for (const side of [-1, 1]) {
        add(side * gateHalf, 6, 0, 0.9, 12, 1, 0x123b36)
        add(side * gateHalf, 11, 0, 1.65, 7, 1.8, 0xacff29)
        add(side * (gateHalf + 3), 12, 0, 6, 4, 0.8, 0x58ff26)
        add(side * gateHalf, 3, 0, 1.3, 4, 1.3, 0xefffff)
      }
      add(0, 0.46, 0, gateHalf * 2, 0.32, 2, 0x9dff23)
    })
    return gate
  })
  const resolution = renderScale()
  let latest,
    frame,
    last = 0,
    received = 0,
    t = 0,
    x = 0,
    aspect = 0,
    scale = 1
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
    const nextScale = resolution(dt)
    if ((a !== aspect || nextScale !== scale) && a > 0) {
      scale = nextScale
      aspect = a
      camera.aspect = a
      renderer.setSize(
        Math.round(scale * Math.min(800, 430 * a)),
        Math.round(scale * Math.min(430, 800 / a)),
        false,
      )
    }
    const lead = previewStart === null ? Math.min(0.06, (now - received) / 1000) : 0
    const predicted = latest.t + lead * latest.speed
    const reset = Math.abs(predicted - t) > 0.25
    t = reset ? predicted : T.MathUtils.damp(t, predicted, 35, dt)
    x = reset ? latest.x : T.MathUtils.damp(x, latest.x + lead * latest.v, 32, dt)
    const p = point(t, x)
    const front = point(t + 0.045, x),
      rear = point(t - 0.045, x)
    const pitch = Math.atan2(front.y - rear.y, Math.hypot(front.x - rear.x, front.z - rear.z))
    sled.position.set(p.x, p.y + 0.12 - latest.impact * 0.14, p.z)
    sled.rotation.set(pitch - latest.impact * 0.065, p.yaw - latest.yaw, -latest.v * 0.025, 'YXZ')
    for (const ski of skis)
      ski.rotation.y = T.MathUtils.damp(ski.rotation.y, -0.24 * (latest.steer || 0), 13, dt)
    pilot.rotation.z = -latest.v * 0.08
    pilot.position.x = -latest.v * 0.4
    const behind = point(t - 0.24, x * 0.8),
      ahead = point(t + 0.19, x * 0.78)
    camera.position.set(behind.x, behind.y + 21 + latest.impact * 0.7 * Math.sin(now * 0.04), behind.z)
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
    if (snow.visible) {
      stamp(t, x, latest.yaw, reset, dt)
      spray(sled, dt, latest, reset)
    }
    renderer.render(scene, camera)
  }
  function suspend() {
    cancelAnimationFrame(frame)
    frame = null
  }
  canvas.dataset.camera = '3d'
  return {
    preview() {
      latest = { x: 0, v: 0, t: 0, gates: [], speed: 0, impact: 0, yaw: 0 }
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
