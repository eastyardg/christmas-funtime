import { draw as scooter, drawPhone } from './scooter.js'
import { jumpTV } from './jump.js'
import { jumpController } from './jump/controller.js'
export { loadJump } from './jump.js'
import { draw as bob, drawOverlay } from './bob.js'
import { instrumentView, sledDisplay } from './bob/display.js'
import { runnerAudio } from './bob/audio.js'
import { createTilt } from './tilt.js'
import { setTilt, tiltEnabled } from './motion.js'
import { clock } from '../ui.js'

export const scenes = {
  scooter: [
    'Kelkkaralli',
    'Aja kolme kierrosta. Pidä KAASU pohjassa ja hellitä ennen tiukkaa mutkaa.',
    'Ohjaa nuolilla tai kallistamalla. Aja vihreistä porteista saadaksesi lisävauhtia. Varo penkkoja!',
    'Erässä enintään 4 kuskia · Portti 30 p · Maali 50 p',
    'parcel-wide',
  ],
  jump: [
    'Mäkihyppy',
    'Hyppää vuorollasi. Lähde liikkeelle pitämällä painiketta pohjassa. Irrota sormi vihreällä!',
    'Ohjaa lentoa vetämällä tai kallistamalla puhelinta. Suorista ennen alastuloa.',
    'Pisteitä tuovat pituus, ponnistus, vakaa lento ja alastulo.',
    'star',
  ],
  bob: [
    'Rattikelkkailu',
    'Kelkka lähtee itsestään. Ohjaa nuolilla tai kallistamalla. Seuraa puhelimen ohjeita.',
    'Kaikki samassa kelkassa ohjaavat yhdessä. Vältä seiniä ja kerää vauhtinuolia radan keskeltä.',
    'Koko joukkue saa samat pisteet matkasta, vauhtinuolista ja sijoituksesta.',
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

const renderers = { scooter, bob }
export function tv(root, s) {
  if (s.game === 'jump') return jumpTV(root, s)
  if (!root.canvas) {
    const c = (root.canvas = document.createElement('canvas'))
    // Keep pixel art on its original grid, but rasterize names and telemetry
    // at stage resolution so adjacent strokes survive scaling to a TV.
    c.width = 1760
    c.height = 884
    c.className = 'winter-tv'
    c.setAttribute('aria-label', scenes[s.game][0])
    root.replaceChildren(c)
  }
  const ctx = root.canvas.getContext('2d', { alpha: s.game === 'bob' })
  ctx.save()
  ctx.scale(2, 2)
  ctx.imageSmoothingEnabled = false
  if (s.game === 'bob' && broadcast(root, s)) {
    ctx.clearRect(0, 0, 880, 442)
    drawOverlay(ctx, s.data, s.players)
  } else renderers[s.game](ctx, s.data, s.players)
  ctx.restore()
}

let jumper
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
const directions = new Map()
const throttle = new Set()
const tilt = createTilt(
  (value) => {
    lean = value
    gauge()
  },
  (next) => {
    if (state?.data?.course) {
      release()
      steer()
    }
    status = next
    if (next !== 'waiting') setTilt(next === 'active')
    updateMode()
  },
)
function gauge() {
  if (ui) ui.needle.style.left = 50 + (touch || lean) * 47 + '%'
}
function updateMode() {
  if (!ui) return
  ui.enable.textContent = {
    active: 'Käytä nuolia',
    waiting: 'Yhdistetään…',
    touch: 'Käytä kallistusta',
    unavailable: 'Yritä uudelleen',
    denied: 'Yritä uudelleen',
  }[status]
  ui.enable.disabled = status === 'waiting'
  ui.cal.hidden = status !== 'active'
  ui.note.textContent = {
    active: 'Ohjaa kallistamalla',
    touch: 'Ohjaa nuolilla',
    waiting: 'Pidä vakaana',
    denied: 'Liiketunnistus estetty · käytä nuolia',
    unavailable: window.isSecureContext
      ? 'Ei liiketietoja · käytä nuolia'
      : 'Kallistus vaatii HTTPS:n · käytä nuolia',
  }[status]
  ui.box.classList.toggle('tilting', status === 'active')
  gauge()
}
function steer() {
  if (state?.phase !== 'playing' || state.data.waiting) return
  const gas = state.data.course && throttle.size ? 1 : 0
  transmit({ type: 'move', x: document.hidden ? 0 : touch || lean, y: 0, gas: document.hidden ? 0 : gas })
}
function refreshInput() {
  touch = Array.from(directions.values()).at(-1) ?? 0
  ui.act.classList.toggle('pressed', throttle.size > 0)
  for (const [i, button] of ui.arrows.entries())
    button.classList.toggle('pressed', Math.sign(touch) === (i ? 1 : -1))
  gauge()
  steer()
}
function release() {
  directions.clear()
  throttle.clear()
  touch = 0
  ui?.box.querySelectorAll('.pressed').forEach((el) => el.classList.remove('pressed'))
  gauge()
}
export function pause() {
  jumper?.pause()
  release()
  lean = 0
  steer()
  if (ride) ride.suspend()
  ui?.audio?.suspend()
}
function keyboard(e) {
  if (!ui || e.repeat || (!state?.data?.course && state?.game !== 'bob')) return
  const dir = { ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyD: 1 }[e.code]
  if (dir) {
    if (e.type === 'keydown') directions.set(e.code, dir)
    else directions.delete(e.code)
  } else if (state.data?.course && ['KeyW', 'ArrowUp'].includes(e.code)) {
    if (e.type === 'keydown') throttle.add(e.code)
    else throttle.delete(e.code)
  } else return
  e.preventDefault()
  refreshInput()
}
window.addEventListener('keydown', keyboard)
window.addEventListener('keyup', keyboard)
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
export function stop() {
  jumper?.dispose()
  jumper = null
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
    <div class="winter-status"><h2></h2><p></p><div class="race-speed" hidden></div></div>
    <div class="winter-view"></div>
    <div class="winter-gauge"><i></i></div>
    <div class="winter-pads">
      <button aria-label="Kallista vasemmalle">◀</button>
      <button class="winter-act action"></button>
      <button aria-label="Kallista oikealle">▶</button>
    </div>
    <div class="winter-mode"><button></button><button>Keskitä</button><small></small></div>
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
    arrows: [...root.querySelectorAll('.winter-pads button[aria-label]')],
    cue: find('h2'),
    feedback: find('p'),
    speed: find('.race-speed'),
  }
  ui.enable.onclick = () => {
    release()
    steer()
    if (status === 'active') {
      tilt.stop()
      setTilt(false)
      status = 'touch'
      lean = 0
      updateMode()
    } else tilt.enable()
  }
  ui.cal.onclick = () => tilt.calibrate()
  for (const [i, btn] of [...ui.arrows, ui.act].entries()) {
    const gas = btn === ui.act
    const dir = i ? 1 : -1
    btn.onpointerdown = (e) => {
      if (gas && !state?.data?.course) return
      btn.setPointerCapture(e.pointerId)
      if (gas) throttle.add(e.pointerId)
      else directions.set(e.pointerId, dir)
      refreshInput()
    }
    btn.onpointermove = (e) => {
      if (state?.game !== 'bob' || !directions.has(e.pointerId)) return
      const rect = btn.getBoundingClientRect()
      const distance = dir < 0 ? rect.right - e.clientX : e.clientX - rect.left
      directions.set(e.pointerId, dir * Math.max(0, Math.min(1, distance / (rect.width * 0.5))))
      touch = directions.get(e.pointerId)
      gauge()
    }
    btn.onlostpointercapture =
      btn.onpointercancel =
      btn.onpointerup =
        (e) => {
          if ((gas ? throttle : directions).delete(e.pointerId)) refreshInput()
        }
  }
  if (tiltEnabled && status === 'touch') tilt.enable()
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
      button.textContent = 'Takaa'
      button.setAttribute('aria-label', 'Vaihda kameraa')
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
  if (s.game === 'jump') {
    if (ui) stop()
    jumper ??= jumpController(post)
    return jumper.update(root, s)
  }
  if (jumper) stop()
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
  if (s.game === 'scooter' && !s.data?.course && state?.data?.course) release()
  state = s
  transmit = post
  const playing = s.phase === 'playing'
  ui.box.classList.toggle('winter-brief', s.phase === 'brief')
  const d = playing
    ? s.data
    : {
        cue: scenes[s.game][0],
        feedback: s.phase === 'countdown' ? 'Valmistaudu' : 'Kokeile ohjausta ennen lähtöä',
        action: '',
      }
  updateText(ui.cue, d.cue)
  updateText(ui.feedback, d.feedback)
  if (d.course) {
    ui.speed.hidden = false
    ui.speed.style.setProperty('--speed', Math.min(100, d.course.speed * 100) + '%')
  } else ui.speed.hidden = true
  updateText(ui.act, d.action)
  ui.act.hidden = !d.action
  ui.box.classList.toggle('racing', !!d.course)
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
  } else if (s.phase === 'brief') {
    updateText(ui.view, scenes[s.game][1])
  } else if (!ui.view.firstChild || ui.canvas) {
    ride?.dispose()
    ride = ui.canvas = null
    ui.view.innerHTML = '<img alt="" src="/assets/lobby/' + scenes[s.game][4] + '.png">'
  }
}
