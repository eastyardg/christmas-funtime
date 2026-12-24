import { clock, serverTime } from '../../ui.js'
import { orientation } from './orientation.js'
import { setTilt, tiltEnabled } from '../motion.js'
import { atGate, flying, descending, playerName, readyBar, resultsHTML } from './hud.js'

let sequence = 0

export function jumpController(post) {
  let state,
    device,
    root,
    active,
    held = false,
    pointer,
    padPointer,
    mode,
    warning = 0,
    green = false
  const touch = { x: 0, y: 0 }
  const keys = new Set()
  const motion = orientation(showMode)
  function showMode() {
    const enable = device?.querySelector('.jump-enable')
    if (!enable) return
    const status = motion.mode
    if (status !== 'touch' && status !== 'waiting') setTilt(status === 'active')
    enable.disabled = status === 'waiting'
    enable.textContent = {
      touch: 'Kallistus',
      active: 'Kosketusohjaus',
      waiting: 'Pidä vakaana…',
      unavailable: 'Yritä uudelleen',
      denied: 'Yritä uudelleen',
    }[status]
    device.querySelector('.jump-centre').hidden = status !== 'active'
    device.querySelector('.jump-note').textContent = {
      active: 'Pidä puhelin vakaana alussa. Tasapainoile kallistamalla.',
      waiting: 'Pidä puhelinta mukavassa asennossa.',
      touch: 'Ohjaa vetämällä tai ota kallistus käyttöön.',
      unavailable: window.isSecureContext
        ? 'Ei liiketietoja. Ohjaa vetämällä.'
        : 'Kallistus vaatii HTTPS:n. Ohjaa vetämällä.',
      denied: 'Kallistus estetty. Ohjaa vetämällä.',
    }[status]
  }
  function input() {
    if (keys.size)
      return {
        x: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
        y: Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')),
      }
    return padPointer != null ? touch : motion.value
  }
  function send(action, pose = input()) {
    if (!active) return
    const at = serverTime()
    sequence = Math.max(sequence + 1, Math.floor(at * 1000))
    post({ type: 'act', action, seq: sequence, at, x: pose.x, y: pose.y })
  }
  function press() {
    if (!active || held || !atGate(state.data.phase)) return
    held = true
    motion.centre()
    send('press')
    device.querySelector('.jump-hold').classList.add('pressed')
  }
  function release() {
    pointer = null
    if (!held) return
    held = false
    send('release')
    device?.querySelector('.jump-hold')?.classList.remove('pressed')
  }
  function pause() {
    release()
    padPointer = null
    keys.clear()
    motion.centre()
    send('pose', { x: 0, y: 0 })
  }
  function keyboard(e) {
    if (!active || e.repeat) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (e.type === 'keydown') press()
      else release()
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault()
      if (e.type === 'keydown') keys.add(e.code)
      else keys.delete(e.code)
      send('pose')
    }
  }
  window.addEventListener('keydown', keyboard)
  window.addEventListener('keyup', keyboard)
  const interval = setInterval(() => {
    if (active && !document.hidden && (held || flying(state.data.phase) || descending(state.data.phase)))
      send('pose')
  }, 40)
  function setup() {
    root.innerHTML = `<div class="jump-pad">
      <section class="jump-context"><small><span class="jump-turn"></span><span class="jump-start-time" hidden></span></small><h2></h2><p></p></section>
      <section class="jump-action">
        <button class="jump-hold"><b>PIDÄ POHJASSA</b><span></span></button>
        <div class="jump-rail"><i></i></div>
      </section>
      <div class="jump-stick"><i></i><b></b></div>
      <div class="jump-report"></div>
      <footer><button class="jump-enable">Kallistus</button><button class="jump-centre">Keskitä</button><small class="jump-note"></small></footer>
    </div>`
    device = root.firstElementChild
    const find = (selector) => device.querySelector(selector)
    const hold = find('.jump-hold'),
      stick = find('.jump-stick')
    find('.jump-enable').onclick = () => {
      if (motion.mode === 'active') setTilt(false)
      motion.enable()
    }
    find('.jump-centre').onclick = motion.centre
    showMode()
    hold.onpointerdown = (e) => {
      if (!active || held || !atGate(state.data.phase)) return
      e.preventDefault()
      pointer = e.pointerId
      hold.setPointerCapture(pointer)
      press()
    }
    hold.onpointerup =
      hold.onpointercancel =
      hold.onlostpointercapture =
        (e) => {
          if (pointer === e.pointerId) release()
        }
    hold.oncontextmenu = (e) => e.preventDefault()
    function move(e) {
      if (e.pointerId !== padPointer) return
      const rect = stick.getBoundingClientRect()
      const unit = (t) => Math.max(-1, Math.min(1, t))
      touch.x = unit(((e.clientX - rect.left) / rect.width - 0.5) * 2.5)
      touch.y = unit((0.5 - (e.clientY - rect.top) / rect.height) * 2.5)
    }
    stick.onpointerdown = (e) => {
      padPointer = e.pointerId
      stick.setPointerCapture(padPointer)
      move(e)
      send('pose')
    }
    stick.onpointermove = move
    stick.onlostpointercapture =
      stick.onpointercancel =
      stick.onpointerup =
        (e) => {
          if (e.pointerId !== padPointer) return
          padPointer = null
          send('pose')
        }
  }
  function update(container, s) {
    state = s
    const d = s.data
    const current = s.phase === 'playing' && d.id === s.me.id && !d.waiting
    if (current && !active) motion.centre()
    if (!current && active) {
      keys.clear()
      padPointer = null
      motion.stop()
    }
    active = current
    if (root !== container) {
      root = container
      mode = null
      setup()
      if (tiltEnabled && motion.mode === 'touch') motion.enable()
    }
    const a = d?.athlete
    const result = d?.ownResult
    const stage =
      s.phase !== 'playing'
        ? s.phase
        : result
          ? 'result'
          : !current
            ? 'watch'
            : atGate(d.phase)
              ? 'gate'
              : descending(d.phase)
                ? 'run'
                : flying(d.phase)
                  ? 'flight'
                  : 'finish'
    const changed = stage !== mode
    mode = stage
    const find = (selector) => device.querySelector(selector)
    const title = find('h2'),
      hint = find('p'),
      tag = find('.jump-turn')
    const report = find('.jump-report'),
      hold = find('.jump-hold')
    if (changed) {
      device.dataset.step = mode
      const startTime = find('.jump-start-time')
      startTime.hidden = mode !== 'gate'
      startTime.innerHTML = mode === 'gate' ? ' · ' + clock(d.until) + ' s aikaa aloittaa' : ''
      find('.jump-action').hidden = !['gate', 'run'].includes(mode)
      find('.jump-stick').hidden = mode !== 'flight'
      find('footer').hidden = !['brief', 'gate', 'watch'].includes(mode)
      report.hidden = !['countdown', 'result'].includes(mode)
      if (mode === 'countdown') report.innerHTML = clock(s.until)
      if (mode === 'result') report.innerHTML = resultsHTML(result)
      if (mode !== 'run' && mode !== 'gate') {
        held = false
        pointer = null
        hold.classList.remove('pressed')
      }
    }
    const turn =
      d?.results?.length === d?.total && d
        ? 'Lopputulokset'
        : d
          ? 'Hyppy ' + d.turn + ' / ' + d.total
          : 'Mäkihyppy'
    tag.textContent = turn.toUpperCase()
    if (mode === 'brief' || mode === 'countdown') {
      title.textContent = 'Pidä pohjassa, irrota vihreällä!'
      hint.textContent = 'Hyppää omalla vuorollasi. Tasapainoile lennossa ja suorista ennen alastuloa.'
    } else if (mode === 'watch') {
      const name = playerName(s.players, d.id)
      title.textContent = d.next === s.me.id ? 'Olet seuraavana' : name + ' hyppää'
      hint.textContent = d.next === s.me.id ? 'Seuraa hyppyä TV:stä.' : 'Seuraa vuoroasi TV:stä.'
    } else if (mode === 'result') {
      title.textContent = result.skipped ? 'Hyppy ohitettu' : 'Hyppysi'
      const rank = d.results.findIndex((r) => r.points === result.points) + 1
      hint.textContent =
        'Sija ' + rank + (d.id === s.me.id ? '' : ' · ' + playerName(s.players, d.id) + ' vuorossa')
    } else if (mode === 'gate' || mode === 'run') {
      const ready = mode === 'gate'
      title.textContent = ready
        ? 'Sinun vuorosi'
        : a.green
          ? 'Irrota nyt!'
          : d.phase === 'TakeoffExtension'
            ? 'Ponnistus'
            : 'Irrota vihreällä'
      hint.textContent = ready
        ? 'Paina painiketta, niin lähdet liikkeelle.'
        : Math.round(a.speed * 3.6) + ' km/h'
      hold.querySelector('b').textContent = ready
        ? 'PIDÄ POHJASSA'
        : a.green
          ? 'IRROTA'
          : d.phase === 'TakeoffExtension'
            ? 'HYPPÄÄ'
            : 'PIDÄ'
      hold.querySelector('span').textContent = ready
        ? 'Irrota vasta vihreällä'
        : 'Valmius ' + Math.round(a.charge * 100) + ' %'
      find('.jump-rail').hidden = ready
      if (!ready) readyBar(find('.jump-rail'), a)
      hold.classList.toggle('green', !!a.green)
      if (!green && a.green) navigator.vibrate?.(35)
      green = !!a.green
    } else if (mode === 'flight') {
      const pose = input()
      const stick = find('.jump-stick')
      title.textContent =
        d.phase === 'LandingPreparation'
          ? 'Suorista alastuloon'
          : motion.mode === 'active'
            ? 'Ohjaa kallistamalla'
            : 'Ohjaa vetämällä'
      hint.textContent =
        'Vakaus ' + Math.round(a.stability * 100) + '% · Liito ' + Math.round(a.efficiency * 100) + '%'
      stick.querySelector('b').style.cssText =
        'left:' + (50 + pose.x * 41) + '%;top:' + (50 - pose.y * 41) + '%'
      stick.querySelector('i').style.rotate = a.roll + 'rad'
      if (a.stability < 0.4 && performance.now() - warning > 800) {
        warning = performance.now()
        navigator.vibrate?.([26, 44, 26])
      }
    } else {
      title.textContent = d.phase === 'Crash' ? 'Kaatuminen' : 'Alastulo'
      hint.textContent = a.distance.toFixed(1).replace('.', ',') + ' m'
    }
  }
  return {
    update,
    pause,
    dispose() {
      active = false
      motion.stop()
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('keyup', keyboard)
      clearInterval(interval)
    },
  }
}
