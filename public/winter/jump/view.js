import * as T from '../three.module.js'
import { batch } from '../terrain.js'
import { inrun, landing } from '../jump-hill.js'
import { buildHill } from './venue.js'

const snow = 0xf7ffff
const tuning = {
  fov: 70,
  speedFov: 10,
  pitchDamping: 10,
  heightDamping: 15,
  rollInheritance: 0.34,
  tuckHeight: 0.86,
  tallHeight: 1.35,
  flightHeight: 1.06,
  maxShake: 0.036,
}

function ski(scene, side) {
  const group = new T.Group()
  scene.add(group)
  const b = batch(group)
  const dark = 0x10213e
  const stations = [
    [-1.04, 0.065, 0],
    [0.85, 0.074, 0],
    [1.16, 0.08, 0.008],
    [1.38, 0.081, 0.05],
    [1.51, 0.07, 0.117],
    [1.595, 0.047, 0.18],
    [1.63, 0.02, 0.205],
  ]
  for (let i = 1; i < stations.length; i++) {
    const p = (j, u, y = 0) => {
      const [x, width, rise] = stations[j]
      return { x: u * width, y: y + rise, z: -x }
    }
    const band = (l, r, color) => b.quad(p(i - 1, l), p(i - 1, r), p(i, r), p(i, l), color)
    const cap = i >= 4
    band(-1, -0.82, dark)
    band(0.82, 1, dark)
    band(-0.82, 0.82, cap ? 0xa9ff47 : 0xf83e51)
    for (const dir of [-1, 1])
      b.quad(p(i - 1, dir), p(i, dir), p(i, dir, -0.031), p(i - 1, dir, -0.031), 0x071832)
  }
  for (const d of [0.55, 0.72, 0.89, 1.06]) {
    const p = (u, x) => ({ x: u * 0.063, y: 0.012 + Math.max(0, x - 0.88) * 0.03, z: -x })
    for (const side of [-1, 1]) b.quad(p(0, d + 0.1), p(side, d), p(side, d + 0.062), p(0, d + 0.162), snow)
  }
  b.finish()
  group.position.x = 0.21 * side
  return group
}

function snowfall(scene) {
  const mesh = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: snow, transparent: true, opacity: 0.75 }),
    164,
  )
  const flake = new T.Object3D()
  // The particles follow the camera. The initial bounds would leave the
  // snow and landing spray culled once the skier moved past the gate.
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return (a, now) => {
    const t = now / 1000
    const impact = a.ground && a.flight > 0 ? Math.min(1, a.compression * 4) : 0
    for (let i = 0; i < mesh.count; i++) {
      const depth = (((i * 0.618034 + 10 - (a.x % 18) / 18 - t * 0.02) % 1) + 1) % 1
      const x = Math.sin(i * 17.84) * 9 + Math.sin(i + t * 0.45)
      const y = ((((i * 3.13 - t * 1.38) % 14) + 14) % 14) - 5
      const size = 0.009 + (i % 7) * 0.0011
      if (impact && i < 58) {
        const age = (i * 0.382 + t * 2) % 1
        flake.position.set(a.z + Math.sin(i) * age * 2, a.y + age * 1.89 * impact, -a.x - 1 - age)
        flake.scale.setScalar(0.04 * impact)
      } else {
        flake.position.set(a.z + x, a.y + y, -a.x - 1 - depth * 18)
        flake.scale.set(size, size, size * (1 + a.speed * 0.042))
      }
      flake.updateMatrix()
      mesh.setMatrixAt(i, flake.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

function firstPerson(camera, skis) {
  let pitch,
    roll = 0,
    height,
    impact = 0,
    lastGround = true
  return (a, dt, now, reset) => {
    const airborne = !a.ground
    const landingRun = a.ground && a.flight > 0
    const path = Math.atan2(a.vy, Math.max(0.1, a.vx))
    const slope = a.x < 0 ? inrun(a.x).angle : landing(a.x).angle
    let look = airborne ? 0.46 * a.pitch + 0.54 * path - 0.22 : slope * 0.86 - 0.043
    if (landingRun) look -= 0.068
    const head = airborne
      ? tuning.flightHeight + 0.19 * a.prepare
      : tuning.tallHeight - (tuning.tallHeight - tuning.tuckHeight) * a.tuck - 0.72 * a.compression
    if (reset || pitch == null) {
      pitch = look
      height = head
      roll = 0
      impact = 0
    }
    if (!lastGround && a.ground) impact = Math.min(1, a.impact / 6)
    impact *= Math.exp(-dt * 6.5)
    lastGround = a.ground
    const fall = a.crash ? 1 : 0
    roll = T.MathUtils.damp(roll, -a.roll * tuning.rollInheritance + fall * 0.53, 9, dt)
    pitch = T.MathUtils.damp(pitch, look, tuning.pitchDamping, dt)
    height = T.MathUtils.damp(height, Math.max(0.44, head - 0.7 * fall), tuning.heightDamping, dt)
    const shake = impact * Math.sin(now * 0.051) * tuning.maxShake
    // Offset along the surface normal in the tuck so the athlete can still
    // see their ski tips on a steep descent. Ease to a flatter posture in air.
    const normal = airborne ? a.pitch * 0.55 : slope
    const shift = -Math.sin(normal) * height - 0.14 * a.spread
    camera.position.set(a.z + Math.sin(a.roll) * 0.18, a.y + Math.cos(normal) * height + shake, -a.x - shift)
    camera.rotation.set(pitch, -a.yaw * 0.4, roll, 'YXZ')
    camera.fov = tuning.fov + Math.min(1, a.speed / 30) * tuning.speedFov
    camera.updateProjectionMatrix()
    skis.position.set(a.z, a.y + 0.047, -a.x)
    skis.rotation.set(a.pitch, -a.yaw, -a.roll, 'YXZ')
    for (const child of skis.children) {
      const sign = Math.sign(child.position.x)
      child.rotation.y = -sign * a.spread * 0.41
      child.position.x = sign * (0.21 - 0.085 * a.spread)
    }
  }
}

export function start(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(tuning.fov, 1760 / 884, 0.03, 720)
  renderer.setSize(1408, 707, false)
  const sky = buildHill(scene)
  const skis = new T.Group()
  scene.add(skis)
  ski(skis, -1)
  ski(skis, 1)
  const view = firstPerson(camera, skis)
  const snowUpdate = snowfall(scene)
  let latest,
    frame,
    last = 0,
    received = 0,
    current,
    turn,
    slowFrames = 0
  canvas.dataset.camera = 'jump-3d'
  function render(now) {
    if (!canvas.isConnected || document.hidden || now - received > 650) {
      frame = null
      return
    }
    frame = requestAnimationFrame(render)
    const dt = Math.min(0.09, (now - last) / 1000)
    if (dt < 0.012) return
    // Reduce fill cost on integrated graphics if several consecutive frames
    // miss 30 fps. Keep the HUD and timing cue at full DOM resolution.
    slowFrames = dt > 0.038 ? slowFrames + 1 : 0
    if (slowFrames >= 6 && canvas.width > 880) {
      renderer.setSize(880, 442, false)
      slowFrames = 0
    }
    last = now
    const target = latest.athlete
    const lead = Math.max(0, Math.min(0.045, (now - received) / 1000))
    const reset = !current || turn !== latest.turn || Math.abs(target.x - current.x) > 4
    turn = latest.turn
    const a = { ...target }
    if (!reset) {
      for (const field of ['x', 'y', 'z']) {
        const next = target[field] + target['v' + field] * lead
        a[field] = T.MathUtils.damp(current[field], next, 48, dt)
      }
      for (const field of ['pitch', 'roll', 'yaw', 'spread', 'compression']) {
        a[field] = T.MathUtils.damp(current[field], target[field], 36, dt)
      }
    }
    if (target.ground) {
      // A predicted coordinate must never put a supported ski over the lip.
      if (target.x < 0) a.x = Math.min(0, a.x)
      a.y = (target.x < 0 ? inrun : landing)(a.x).y
    }
    current = a
    view(a, dt, now, reset)
    sky(camera)
    snowUpdate(a, now)
    renderer.render(scene, camera)
  }
  return {
    update(data) {
      latest = data
      received = performance.now()
      if (!frame) frame = requestAnimationFrame(render)
    },
    dispose() {
      cancelAnimationFrame(frame)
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
