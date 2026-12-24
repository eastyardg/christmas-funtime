import { esc } from '../ui.js'
import { atGate, descending, flying, readyBar, playerName, resultMessage } from './jump/hud.js'
import { fallbackView } from './jump/fallback.js'

let graphics
export function loadJump() {
  graphics ??= import('./jump/view.js').catch((error) => {
    console.warn('Using ski hill fallback', error)
    return null
  })
  return graphics
}

function debugText(a, phase) {
  const num = (value) => (Number.isFinite(value) ? value.toFixed(2) : '—')
  const deg = (value) => num((value * 180) / Math.PI) + '°'
  return [
    phase + '   ' + Math.round(1 / a.dt) + ' Hz   ' + num(a.latency) + ' ms viive',
    'Nopeus ' + num(a.speed) + '   Vy ' + num(a.vy) + '   Ilma ' + num(a.airSpeed) + ' m/s',
    (a.ground ? 'Kosketus' : 'Ilmalento') + '    Irrotus ' + num(a.timing) + ' s',
    'Ojennus ' + num(a.extension) + '   Impulssi ' + num(a.impulse) + ' N·s',
    'AoA ' + deg(a.alpha) + '   CL ' + num(a.cl) + '   CD ' + num(a.cd),
    'Noste ' + num(a.lift) + ' N   Vastus ' + num(a.drag) + ' N',
    'L/D ' + num(a.lift / a.drag) + '   Vakaus ' + num(a.stability),
    'Pituuskulma ' + deg(a.pitch) + '   Tavoite ' + deg(a.targetPitch),
    'Kallistus ' + deg(a.roll) + '   Tavoite ' + deg(a.targetRoll),
    'ω P/R/Y ' + [a.pitchRate, a.rollRate, a.yawRate].map(num).join(' ') + ' rad/s',
    'Lentoaika ' + num(a.flight) + ' s   Osuma ' + num(a.impact) + ' m/s',
    'Ennuste X ' + num(a.predicted) + ' m   TTC ' + num(a.timeToContact) + ' s',
    'Pituus ' + num(a.distance) + ' m   Δt ' + (1000 * a.dt).toFixed(3) + ' ms',
  ].join('\n')
}

function showResults(data, players) {
  const current = data.results.find((r) => r.id === data.id)
  if (!current) return ''
  const list = data.results
    .map((r) => {
      const rank = data.results.findIndex((entry) => entry.points === r.points) + 1
      return `<li class="${r === current ? 'highlight' : ''}"><b>${rank}</b><span>${esc(playerName(players, r.id))}</span><small>${r.skipped ? 'Ohitettu' : r.metres.toFixed(1).replace('.', ',') + ' m'}</small><strong>${r.points}</strong></li>`
    })
    .join('')
  return `<div class="jump-card"><section>${resultMessage(current, players)}
    ${data.next ? '<p>Seuraavana · ' + esc(playerName(players, data.next)) + '</p>' : ''}</section>
    <div class="jump-standings"><h3>${data.next ? 'Tilanne' : 'Lopputulokset'}</h3><ol>${list}</ol></div></div>`
}

function television(root) {
  root.innerHTML = `<section class="jump-tv">
    <canvas aria-label="Mäkihyppy" class="winter-tv"></canvas>
    <div class="jump-caption"><small></small><b></b></div>
    <strong class="jump-speed"></strong>
    <div class="jump-timing"><strong></strong><div class="jump-rail"><i></i></div></div>
    <div class="jump-flight"><i></i><span></span></div>
    <div class="jump-results" hidden></div>
    <pre class="jump-debug" hidden></pre>
  </section>`
  const find = (name) => root.querySelector('.jump-' + name)
  const debug = find('debug'),
    caption = find('caption'),
    speed = find('speed'),
    timing = find('timing'),
    rail = find('rail'),
    flight = find('flight'),
    results = find('results')
  debug.hidden = !new URLSearchParams(location.search).has('debug')
  function key(e) {
    if (e.code === 'KeyD' && !e.repeat) debug.hidden = !debug.hidden
  }
  window.addEventListener('keydown', key)
  let view,
    latest,
    disposed = false
  loadJump().then((module) => {
    if (disposed || !root.isConnected) return
    let canvas = root.querySelector('canvas')
    if (module) {
      try {
        view = module.start(canvas)
      } catch (error) {
        console.warn('Using ski hill fallback', error)
        const replacement = canvas.cloneNode()
        canvas.replaceWith(replacement)
        canvas = replacement
      }
    }
    view ??= fallbackView(canvas)
    view.update(latest)
  })
  return {
    update({ data, players }) {
      latest = data
      const a = data.athlete
      view?.update(data)
      const finished = data.phase === 'Results' || data.phase === 'NextPlayer'
      if (finished && results.hidden) results.innerHTML = showResults(data, players)
      results.hidden = !finished
      if (!debug.hidden) debug.textContent = debugText(a, data.cue)
      if (finished) return
      const athlete = players.find((p) => p.id === data.id)
      caption.firstElementChild.textContent = 'HYPPY ' + data.turn + ' / ' + data.total
      caption.lastElementChild.textContent = athlete.name
      caption.style.borderColor = athlete.color
      speed.textContent =
        (a.flight ? a.distance.toFixed(1).replace('.', ',') + ' m  ·  ' : '') +
        Math.round(a.speed * 3.6) +
        ' km/h'
      const run = descending(data.phase)
      rail.hidden = !run
      if (run) readyBar(rail, a)
      timing.classList.toggle('green', !!a.green)
      timing.firstElementChild.textContent = atGate(data.phase) ? 'Aloita painamalla' : data.cue
      flight.hidden = !flying(data.phase)
      if (!flight.hidden) {
        flight.firstElementChild.style.rotate = a.roll + 'rad'
        flight.lastElementChild.textContent = 'Vakaus ' + Math.round(a.stability * 100) + '%'
        flight.classList.toggle('risk', a.stability < 0.5)
      }
    },
    dispose() {
      disposed = true
      view?.dispose()
      window.removeEventListener('keydown', key)
    },
  }
}

export function jumpTV(root, s) {
  root.broadcast ??= television(root)
  root.broadcast.update(s)
}
