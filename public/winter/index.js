import { draw as scooter, drawPhone } from './scooter.js'
import { draw as jump } from './jump.js'
import { draw as bob, drawOverlay } from './bob.js'
import { sky, cabin, pine, lamp } from './art.js'
import { instrumentView, sledDisplay } from './bob/display.js'
import { runnerAudio } from './bob/audio.js'
import { createTilt } from './tilt.js'
import { send, clock } from '../ui.js'

export const scenes = {
  scooter: [
    'Snowmobile Rally',
    'Race two laps. Steer between the green flags to boost.',
    'Watch your own course on the phone. Lower the left or right edge to steer, or hold the arrows. The TV shows the race from above.',
    '30 per gate · 50 to finish',
    'parcel-wide',
  ],
  jump: [
    'Ski Jumping',
    'Tap JUMP in the green zone at the end of the ramp.',
    'Tilt right to lean forward in flight. Match the green guide, then tap LAND just before you touch the snow.',
    'Distance and style both earn points.',
    'star',
  ],
  bob: [
    'Team Bobsleigh',
    'Find your crew on the TV. Lean together through the turns.',
    'Your sled follows the average tilt of its crew. Stay off the walls and ride the lime arrows for extra speed.',
    'Each crew member earns the team’s points.',
    'parcel-tall',
  ],
}
let bobRenderer, pendingBob
export function loadBobsleigh() {
  pendingBob ??= import('./bob/ride.js')
    .then((module) => {
      bobRenderer = module
    })
    .catch((error) => {
      console.warn('Bobsleigh graphics unavailable', error)
    })
}

function broadcast(root, s) {
  loadBobsleigh()
  if (!bobRenderer || root.useCanvas || !s.data.teams.every((team) => team.sled)) return false
  const crews = s.data.teams.map((team) => team.sled)
  if (!root.broadcast) {
    const canvas = document.createElement('canvas')
    canvas.className = 'bob-broadcast'
    try {
      root.broadcast = bobRenderer.rideCamera(canvas, crews)
      root.prepend(canvas)
    } catch (error) {
      console.warn('Using bobsleigh fallback', error)
      root.useCanvas = true
      return false
    }
  }
  root.broadcast.update(crews)
  return true
}

const renderers = { scooter, jump, bob }
export function tv(root, s) {
  if (!root.canvas) {
    const c = (root.canvas = document.createElement('canvas'))
    c.width = 880
    c.height = 442
    c.className = 'winter-tv'
    c.setAttribute('aria-label', scenes[s.game][0])
    root.replaceChildren(c)
  }
  const ctx = root.canvas.getContext('2d', { alpha: s.game === 'bob' })
  ctx.save()
  ctx.imageSmoothingEnabled = false
  if (s.game === 'bob' && broadcast(root, s)) {
    ctx.clearRect(0, 0, 880, 442)
    drawOverlay(ctx, s.data, s.players)
  } else renderers[s.game](ctx, s.data, s.players)
  ctx.restore()
}

export function menu() {
  const dialog = document.createElement('dialog')
  dialog.className = 'winter-menu'
  dialog.innerHTML = `<canvas width="720" height="160"></canvas>
    <h2>Winter Cup</h2><button class="action" data-host="winter">RACE ALL THREE</button>
    <div>${Object.entries(scenes)
      .map(([key, [name]]) => `<button data-host="${key}">${name}</button>`)
      .join('')}</div>
    <button class="winter-back">Back</button>`
  document.body.append(dialog)
  const c = dialog.querySelector('canvas').getContext('2d')
  sky(c, 720, 135)
  c.fillStyle = '#badff7'
  c.fillRect(0, 132, 720, 28)
  for (let i = 0; i < 40; i++) pine(c, i * 19, 138, 20 + ((i * 43) % 35))
  cabin(c, 366, 147, 108)
  for (const x of [25, 75, 165, 575, 660, 708]) pine(c, x, 162, 52 + (x % 64))
  for (const x of [244, 472]) lamp(c, x, 151, 64)
  dialog.onclose = () => dialog.remove()
  dialog.querySelector('.winter-back').onclick = () => dialog.close()
  dialog.showModal()
}

let state,
  transmit,
  interval,
  module3D,
  pending3D,
  ride,
  touch = 0,
  lean = 0,
  status = 'touch',
  ui
const tilt = createTilt(
  (value) => {
    lean = value
    gauge()
  },
  (next) => {
    status = next
    updateMode()
  },
)
function gauge() {
  if (ui) ui.needle.style.left = 50 + (touch || lean) * 47 + '%'
}
function updateMode() {
  if (!ui) return
  ui.enable.textContent = {
    active: 'Use touch',
    waiting: 'Connecting…',
    touch: 'Enable tilt',
    unavailable: 'Retry tilt',
    denied: 'Retry tilt',
  }[status]
  ui.enable.disabled = status === 'waiting'
  ui.cal.hidden = status !== 'active'
  ui.note.textContent = {
    active: 'Tilt to steer',
    touch: 'Hold the arrows to steer',
    waiting: 'Hold steady',
    denied: 'Tilt permission denied · use arrows',
    unavailable: window.isSecureContext ? 'No motion data · use arrows' : 'Tilt needs HTTPS · use arrows',
  }[status]
  ui.box.classList.toggle('tilting', status === 'active')
  gauge()
}
function steer() {
  if (state?.phase === 'playing' && !state.data.waiting && !document.hidden)
    transmit({ type: 'move', x: touch || lean, y: 0 })
}
function release() {
  touch = 0
  ui?.box.querySelectorAll('.pressed').forEach((el) => el.classList.remove('pressed'))
  gauge()
}
export function pause() {
  release()
  lean = 0
  steer()
  if (ride) ride.suspend()
  ui?.audio?.suspend()
}
function keyboard(e) {
  if (state?.game !== 'bob' || e.repeat) return
  const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.code]
  if (!dir) return
  e.preventDefault()
  touch = e.type === 'keydown' ? dir : 0
  steer()
  gauge()
}
window.addEventListener('keydown', keyboard)
window.addEventListener('keyup', keyboard)
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
export function stop() {
  if (!ui) return
  pause()
  clearInterval(interval)
  tilt.stop()
  status = 'touch'
  releaseRide()
  ui = state = null
}
function setup(root) {
  release()
  root.innerHTML = `<div class="winter-device">
    <div class="winter-status"><h2></h2><p></p></div>
    <div class="winter-view"></div>
    <div class="winter-gauge"><i></i></div>
    <div class="winter-pads">
      <button aria-label="Lean left">◀</button>
      <button class="winter-act action"></button>
      <button aria-label="Lean right">▶</button>
    </div>
    <div class="winter-mode"><button></button><button>Centre</button><small></small></div>
  </div>`
  const find = (s) => root.querySelector(s)
  ui = {
    box: root.firstElementChild,
    enable: find('.winter-mode button'),
    cal: find('.winter-mode button+button'),
    note: find('small'),
    needle: find('i'),
    view: find('.winter-view'),
    act: find('.winter-act'),
    cue: find('h2'),
    feedback: find('p'),
  }
  ui.enable.onclick = () => {
    if (status === 'active') {
      tilt.stop()
      status = 'touch'
      lean = 0
      updateMode()
    } else tilt.enable()
  }
  ui.cal.onclick = () => tilt.calibrate()
  root.querySelectorAll('.winter-pads button[aria-label]').forEach((btn, i) => {
    const dir = i ? 1 : -1
    btn.onpointerdown = (e) => {
      btn.setPointerCapture(e.pointerId)
      btn.classList.add('pressed')
      touch = dir
      gauge()
      steer()
    }
    btn.onpointermove = (e) => {
      if (state?.game !== 'bob' || !btn.hasPointerCapture(e.pointerId)) return
      const rect = btn.getBoundingClientRect()
      const distance = dir < 0 ? rect.right - e.clientX : e.clientX - rect.left
      touch = dir * Math.max(0, Math.min(1, distance / (rect.width * 0.5)))
      gauge()
    }
    btn.onlostpointercapture =
      btn.onpointercancel =
      btn.onpointerup =
        () => {
          btn.classList.remove('pressed')
          if (Math.sign(touch) === dir) {
            touch = 0
            gauge()
            steer()
          }
        }
  })
  ui.act.onpointerdown = () => send('primary')
  ui.act.onclick = (e) => {
    if (!e.detail) send('primary')
  }
  updateMode()
  clearInterval(interval)
  interval = setInterval(steer, 50)
}
function updateText(el, text) {
  if (el.textContent !== text) el.textContent = text
}

function showBobsleigh(data) {
  if (ui.instruments && bobRenderer) {
    // Rejoining in progress can deliver telemetry before Three.js has loaded.
    ride.dispose()
    ride = null
    ui.canvas = null
    ui.instruments = false
  }
  if (!ui.canvas) {
    const canvas = (ui.canvas = document.createElement('canvas'))
    canvas.width = 400
    canvas.height = 320
    ui.view.replaceChildren(canvas)
    if (bobRenderer) {
      try {
        ride = bobRenderer.rideCamera(canvas, data.sled)
      } catch (error) {
        console.warn('Using sled instruments', error)
        ui.canvas = canvas.cloneNode()
        ui.view.replaceChildren(ui.canvas)
      }
    }
    ui.instruments = !bobRenderer
    ride ??= instrumentView(ui.canvas)
    const modes = ui.box.querySelector('.winter-mode')
    if (ride.nextView) {
      const button = document.createElement('button')
      button.textContent = 'Chase'
      button.setAttribute('aria-label', 'Switch camera')
      button.onclick = () => (button.textContent = ride.nextView())
      modes.append(button)
    }
    if (data.audio) ui.audio ??= runnerAudio(modes)
    ui.display ??= sledDisplay(ui.box)
  }
  ride.update(data.sled)
  ui.display.update(data.sled)
  ui.audio?.update(data.sled)
}
function releaseRide() {
  ride?.dispose()
  ui?.display?.dispose()
  ui?.audio?.dispose()
  ride = null
}
function raceCanvas() {
  // A mid-heat reconnect can receive the course before Three.js finishes loading.
  if (ui.pixelPreview && module3D) ui.canvas = null
  if (!ui.canvas) {
    const canvas = (ui.canvas = document.createElement('canvas'))
    canvas.width = 400
    canvas.height = 320
    ui.view.replaceChildren(canvas)
    ui.pixelPreview = !module3D
    if (module3D) {
      try {
        ride = module3D.start(canvas, state.me)
      } catch (error) {
        console.warn('Using pixel camera', error)
        ui.canvas = canvas.cloneNode()
        ui.view.replaceChildren(ui.canvas)
      }
    }
  }
}
function previewRace() {
  if (state?.game !== 'scooter' || state.phase !== 'countdown' || !module3D || ui.canvas) return
  raceCanvas()
  if (!ride) {
    ui.view.innerHTML = clock(state.until)
    return
  }
  ui.box.classList.add('riding')
  ui.view.insertAdjacentHTML('beforeend', clock(state.until))
  ride.preview()
}
export function phone(root, s, post) {
  if (s.game === 'bob') loadBobsleigh()
  if (s.game === 'scooter' && !pending3D)
    pending3D = import('./chase.js')
      .then((m) => {
        module3D = m
        previewRace()
      })
      .catch(() => {})
  if (ui?.box.parentNode !== root) {
    const preview = ride && state?.phase === 'countdown' && s.data?.course && ui.canvas
    if (!preview) releaseRide()
    setup(root)
    if (preview) {
      ui.canvas = preview
      ui.view.replaceChildren(preview)
    }
  }
  state = s
  transmit = post
  const playing = s.phase === 'playing'
  const d = playing
    ? s.data
    : {
        cue: scenes[s.game][0],
        feedback: s.phase === 'countdown' ? 'Get ready' : 'Try steering before the countdown',
        action: '',
      }
  updateText(ui.cue, d.cue)
  updateText(ui.feedback, d.feedback)
  updateText(ui.act, d.action)
  ui.act.hidden = !d.action
  ui.box.classList.toggle('spectating', !!d.waiting)
  ui.box.classList.toggle('riding', !!d.course || !!d.sled || (s.phase === 'countdown' && !!ride))
  if (d.sled) showBobsleigh(d)
  else if (d.course) {
    raceCanvas()
    if (ride) ride.update(d.course)
    else drawPhone(ui.canvas.getContext('2d'), d.course, s.me)
  } else if (s.phase === 'countdown') {
    if (!ui.view.firstChild) ui.view.innerHTML = clock(s.until)
    previewRace()
  } else if (!ui.view.firstChild || ui.canvas) {
    ride?.dispose()
    ride = ui.canvas = null
    ui.view.innerHTML = '<img alt="" src="/assets/lobby/' + scenes[s.game][4] + '.png">'
  }
}
