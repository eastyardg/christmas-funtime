import * as T from './three.module.js'
import { cruise } from './trail.js'

// One small, softly feathered sprite for all of the drifting snow.
function powderTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < 20; i++) {
    const angle = i * 2.4
    const radius = (14 * (i % 7)) / 6
    const x = 32 + Math.cos(angle) * radius,
      y = 32 + Math.sin(angle) * radius
    const falloff = ctx.createRadialGradient(x, y, 0, x, y, 14 + (i % 5))
    falloff.addColorStop(0, 'rgba(255,255,255,.52)')
    falloff.addColorStop(0.58, 'rgba(255,255,255,.18)')
    falloff.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = falloff
    ctx.fillRect(0, 0, 64, 64)
  }
  return new T.CanvasTexture(canvas)
}

function plume(scene, count, size, map) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(count * 4), 4)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const material = new T.PointsMaterial({
    size,
    map,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  })
  const points = new T.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  const origin = new T.Vector3(),
    rotation = new T.Quaternion(),
    offset = new T.Vector3()
  const particles = Array.from({ length: count }, (_, i) => ({
    phase: (i * 0.618034) % 1,
    side: i % 2 ? 1 : -1,
    height: (map ? 1.2 : 2.6) + ((i * 1.93) % 2.5),
    spread: 3 + ((i * 1.61) % 5),
    fromSki: i % 5 < 2,
    age: 1 + ((i * 0.618034) % 1),
    position: new T.Vector3(),
    velocity: new T.Vector3(),
  }))
  return function update(sled, dt, course, reset) {
    const { speed, boosting, slip, powder, impact } = course
    const loose = Math.min(1, powder + 0.45 * Math.abs(slip) + impact)
    material.size = size * (map ? 0.7 + 0.45 * loose : 0.65 + 1.6 * loose)
    sled.getWorldPosition(origin)
    sled.getWorldQuaternion(rotation)
    const intensity = 0.48 + loose * 0.8 + impact * 0.85 + (boosting ? 0.15 : 0)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      const lifetime = p.fromSki ? 0.21 : 0.17
      p.age += dt / lifetime
      if (reset || p.age >= 1) {
        p.age = reset ? p.phase : p.age % 1
        const reach = p.fromSki ? 3.7 : 1.35
        p.position
          .set(p.side * reach, 0.39, p.fromSki ? -4.3 : 6.4)
          .applyQuaternion(rotation)
          .add(origin)
        p.velocity
          .set(p.side * p.spread * intensity - slip * 4, p.height * intensity, boosting ? 8 : 5)
          .applyQuaternion(rotation)
        // Backdate births so fast devices and slow devices get the same spacing.
        p.position.add(offset.set(0, 0, p.age * lifetime * speed * cruise).applyQuaternion(rotation))
      }
      const f = p.age
      offset.copy(p.velocity).multiplyScalar(f)
      offset.y -= f * f * p.height * 0.6
      offset.add(p.position)
      positions.setXYZ(i, offset.x, offset.y, offset.z)
      const opacity = (1 - f * f) * (p.fromSki ? 0.49 : 0.57)
      colors.setXYZW(
        i,
        0.86 + 0.14 * f,
        0.95,
        1,
        (map ? opacity : 1 - f) * Math.min(1, speed * 3 + impact) * (0.28 + 0.72 * loose),
      )
    }
    positions.needsUpdate = colors.needsUpdate = true
  }
}

export function powder(scene) {
  const mist = plume(scene, 84, 9.4, powderTexture())
  const crystals = plume(scene, 124, 0.42, null)
  return (...args) => {
    mist(...args)
    crystals(...args)
  }
}
