import * as T from '../three.module.js'
import { course } from './course.js'
import { frame, position, section } from './track.js'
import { venue } from './venue.js'
import { sledModel, spray } from './model.js'
import { cameraController, modes } from './camera.js'
import { renderScale } from '../resolution.js'

// Each split-screen camera keeps its own motion history. All crews share
// one WebGL context, one copy of the venue, and one animation loop.
function crewView(scene, initial) {
  const camera = new T.PerspectiveCamera(54, 1, 0.045, 290)
  const cameraUpdate = cameraController(camera)
  const { hull, riders, shadow } = sledModel(scene, initial)
  const sprayUpdate = spray(hull)
  let distance = initial.metres,
    u = initial.u
  hull.visible = false
  return (renderer, background, latest, aspect, mode, lead, dt) => {
    camera.aspect = aspect
    const target = latest.metres + lead * latest.speed
    distance = Math.abs(target - distance) > 3 ? target : T.MathUtils.damp(distance, target, 41, dt)
    u = T.MathUtils.damp(u, latest.u + lead * latest.cross, 32, dt)
    const f = frame(course, distance)
    const ice = section(f, u)
    const rotation = latest.recovering ? latest.direction * 2 * Math.PI * (1 - latest.recovering) : 0
    hull.position.copy(position(f, u, latest.lift + 0.022 + 0.55 * Math.abs(Math.sin(rotation * 0.5))))
    hull.rotation.set(-latest.pitch, -f.heading - latest.yaw, latest.roll + rotation, 'YXZ')
    shadow.visible = !latest.recovering && latest.lift < 0.1
    shadow.rotation.y = ice.angle - latest.roll
    riders.forEach((r) => (r.rotation.z = -latest.lean * 0.38))
    hull.visible = mode !== 1
    cameraUpdate(modes[mode], latest, distance, u, dt)
    background(camera, distance)
    sprayUpdate(latest, distance)
    renderer.render(scene, camera)
    hull.visible = false
  }
}

export function rideCamera(canvas, initial) {
  const tv = Array.isArray(initial)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: tv ? 'default' : 'low-power',
  })
  const scene = new T.Scene()
  const background = venue(scene)
  let latest = tv ? initial : [initial]
  const views = latest.map((s) => crewView(scene, s))
  const resolution = renderScale()
  renderer.setScissorTest(true)
  let mode = 0,
    received = 0,
    tick,
    previous = 0
  canvas.dataset.camera = 'bob-3d'
  function render(now) {
    if (!canvas.isConnected || document.hidden || now - received > 500) {
      suspend()
      return
    }
    tick = requestAnimationFrame(render)
    const dt = Math.min(0.09, (now - previous) / 1000)
    if (dt < 0.012) return
    previous = now
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    if (!aspect) return
    const scale = resolution(dt)
    const width = Math.round(scale * (tv ? 1320 : Math.min(960, 540 * aspect)))
    const height = Math.round(scale * (tv ? 498 : Math.min(540, 960 / aspect)))
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
    const lead = Math.min(0.07, Math.max(0, now - received) / 1000)
    const span = width / views.length
    views.forEach((draw, i) => {
      renderer.setViewport(i * span, 0, span, height)
      renderer.setScissor(i * span, 0, span, height)
      draw(renderer, background, latest[i], aspect / views.length, mode, lead, dt)
    })
  }
  function suspend() {
    cancelAnimationFrame(tick)
    tick = null
  }
  return {
    nextView() {
      mode = (mode + 1) % modes.length
      return modes[mode]
    },
    update(s) {
      latest = tv ? s : [s]
      received = performance.now()
      if (!tick) tick = requestAnimationFrame(render)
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
