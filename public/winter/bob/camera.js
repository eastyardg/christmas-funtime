import * as T from '../three.module.js'
import { course } from './course.js'
import { frame, position, clamp } from './track.js'

export const modes = ['Takaa', 'Ohjaamo', 'Radanvarsi']

export function cameraController(camera) {
  let roll = 0
  const look = new T.Vector3()
  return (mode, s, distance, u, dt) => {
    const first = mode === 'Ohjaamo',
      trackside = mode === 'Radanvarsi'
    const f = frame(course, distance)
    const aim = frame(course, distance + (first ? 14 : trackside ? 1 : 6))
    const speed = clamp(s.speed / 40, 0, 1)
    const shake = Math.min(0.042, s.impact * 0.00003)
    const t = performance.now() / 36
    let eye
    if (trackside) {
      // Fixed roadside shot, cut to the next camera as the crew passes.
      const tripod = frame(course, Math.floor(distance / 38) * 38 + 36)
      const offset = tripod.curvature > 0 ? 6.2 : -6.2
      eye = { x: tripod.x + tripod.cos * offset, y: tripod.y + 5, z: tripod.z + tripod.sin * offset }
    } else if (first) {
      eye = position(f, u, 1.11 + s.lift)
      eye.z -= f.cos * 1.21
      eye.x += f.sin * 1.21
      eye.y -= f.drop * 1.21
    } else {
      const behind = frame(course, distance - 5.22)
      eye = position(behind, u * 0.68)
      eye.y += 2.09
      if (distance < 5.22) {
        eye.z += 5.22 - distance
        eye.y += (5.22 - distance) * f.drop
      }
    }
    camera.position.set(eye.x + shake * Math.sin(t), eye.y + shake * Math.cos(t * 1.5), eye.z)
    const target = position(aim, u * (trackside ? 1 : 0.6))
    look.set(target.x, target.y + (first ? 0.66 : trackside ? 0.42 : 0.12), target.z)
    camera.lookAt(look)
    roll = T.MathUtils.damp(roll, trackside ? 0 : clamp(s.roll * (first ? 0.52 : 0.26), -0.46, 0.46), 6, dt)
    camera.rotateZ(roll)
    const zoom = trackside
      ? (2 * Math.atan(5.1 / camera.position.distanceTo(look)) * 180) / Math.PI
      : 49 + speed * 14 + (s.boost ? 6 : 0)
    camera.fov = T.MathUtils.damp(camera.fov, zoom + (camera.aspect < 1 ? 14 : 0), 8, dt)
    camera.updateProjectionMatrix()
  }
}
