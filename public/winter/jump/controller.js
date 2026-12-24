import { clock, serverTime } from '../../ui.js'
import { orientation } from './orientation.js'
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
    enable.disabled = status === 'waiting'
    enable.textContent = {
      touch: 'Enable tilt',
      active: 'Use touch',
      waiting: 'Hold steady…',
      unavailable: 'Retry tilt',
      denied: 'Retry tilt',
    }[status]
    device.querySelector('.jump-centre').hidden = status !== 'active'
    device.querySelector('.jump-note').textContent = {
      active: 'Hold steady as you start. Tilt to balance in flight.',
      waiting: 'Keep your phone at a comfortable angle.',
      touch: 'In flight, drag to balance or enable tilt.',
      unavailable: window.isSecureContext
        ? 'No motion data. Drag to balance.'
        : 'Tilt needs HTTPS. Drag to balance.',
      denied: 'Tilt denied. Drag to balance.',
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
      <section class="jump-context"><small></small><h2></h2><p></p></section>
      <section class="jump-action">
        <button class="jump-hold"><b>HOLD TO START</b><span></span></button>
        <div class="jump-rail"><i></i></div>
      </section>
      <div class="jump-stick"><i></i><b></b></div>
      <div class="jump-report"></div>
      <footer><button class="jump-enable">Enable tilt</button><button class="jump-centre">Centre</button><small class="jump-note"></small></footer>
    </div>`
    device = root.firstElementChild
    const find = (selector) => device.querySelector(selector)
    const hold = find('.jump-hold'),
      stick = find('.jump-stick')
    find('.jump-enable').onclick = motion.enable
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
      tag = find('.jump-context small')
    const report = find('.jump-report'),
      hold = find('.jump-hold')
    if (changed) {
      device.dataset.step = mode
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
        ? 'Final standings'
        : d
          ? 'Jump ' + d.turn + ' / ' + d.total
          : 'Ski jumping'
    tag.textContent = turn.toUpperCase()
    if (mode === 'brief' || mode === 'countdown') {
      title.textContent = 'Hold, then release on green'
      hint.textContent = 'Watch the TV. Keep your phone steady in flight.'
    } else if (mode === 'watch') {
      const name = playerName(s.players, d.id)
      title.textContent = d.next === s.me.id ? 'You’re next' : name + ' is jumping'
      hint.textContent = d.next === s.me.id ? 'Watch ' + name + ' on the TV.' : 'Watch the TV for your turn.'
    } else if (mode === 'result') {
      title.textContent = result.skipped ? 'Jump skipped' : 'Your jump'
      const rank = d.results.findIndex((r) => r.points === result.points) + 1
      hint.textContent =
        'Rank #' + rank + (d.id === s.me.id ? '' : ' · ' + playerName(s.players, d.id) + ' is up')
    } else if (mode === 'gate' || mode === 'run') {
      const ready = mode === 'gate'
      title.textContent = ready
        ? 'Your turn'
        : a.green
          ? 'Release now!'
          : d.phase === 'TakeoffExtension'
            ? 'Takeoff'
            : 'Release on green'
      hint.textContent = ready
        ? 'Hold your phone at a comfortable angle.'
        : Math.round(a.speed * 3.6) + ' km/h'
      hold.querySelector('b').textContent = ready
        ? 'HOLD TO START'
        : a.green
          ? 'RELEASE'
          : d.phase === 'TakeoffExtension'
            ? 'LIFT'
            : 'HOLD'
      hold.querySelector('span').textContent = ready
        ? 'Stay tucked until the green zone'
        : Math.round(a.charge * 100) + '% prepared'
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
          ? 'Centre for landing'
          : motion.mode === 'active'
            ? 'Tilt to balance'
            : 'Drag to balance'
      hint.textContent =
        'Stability ' + Math.round(a.stability * 100) + '% · Glide ' + Math.round(a.efficiency * 100) + '%'
      stick.querySelector('b').style.cssText =
        'left:' + (50 + pose.x * 41) + '%;top:' + (50 - pose.y * 41) + '%'
      stick.querySelector('i').style.rotate = a.roll + 'rad'
      if (a.stability < 0.4 && performance.now() - warning > 800) {
        warning = performance.now()
        navigator.vibrate?.([26, 44, 26])
      }
    } else {
      title.textContent = d.phase === 'Crash' ? 'Fall' : 'Touchdown'
      hint.textContent = a.distance.toFixed(1) + ' m'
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
