import { esc, portrait, actor, connect, clock, clocks, sync, stopStick } from './ui.js'
import { frame, title, tree, chevrons } from './art.js'
import { cue, unlock, toggle } from './sound.js'
import { silenceJump } from './winter/jump-audio.js'
import * as raid from './games/raid.js'
import * as quiz from './games/quiz.js'
import * as cards from './games/cards.js'
import * as chorus from './games/chorus.js'

import { createLobby, modeNames } from './lobby.js'
import * as draw from './draw.js'
import * as winter from './winter/index.js'
import { lobbyTilt } from './winter/lobby-tilt.js'
import { setTilt } from './winter/motion.js'
const games = { raid, quiz, cards, chorus, scooter: winter, jump: winter, bob: winter }
const scenes = {
  ...winter.scenes,
  raid: [
    'Kukkulan kuningas',
    'Ohjaa sauvalla lahjojen yli. Ase tähtää lähimpään vastustajaan. Potkaise muut ulos kehästä!',
    'Kun muut ovat pudonneet, etsi avain kultaisista lahjoista ja avaa mökin ovi.',
    'Yksin huipulla 5 p/s · Pudotus 40 p · Mökki 350 p',
    'parcel-tall',
  ],
  quiz: [
    modeNames.quiz,
    'Seuraa kelloa! Napauta vastausta puhelimella. Valinta lukittuu heti.',
    'Kun näet ohjaussauvan, ohjaa hahmosi TV:ssä oikeaan kulmaan. Pysy siellä ajan loppuun asti.',
    'Oikea vastaus 100 p',
    'star',
  ],
  cards: [
    'Rekiposti',
    'Täydennä lause napauttamalla hauskinta korttia. Saat neljä korttia joka kierroksella.',
    'Lue vastaukset TV:stä. Äänestä toisen pelaajan korttia napauttamalla sen numeroa.',
    '4 kierrosta · Ääni 80 p · Jos äänestätte toisianne, kumpikin saa 40 lisäpistettä.',
    'parcel-wide',
  ],
  chorus: [
    'Tonttukuoro',
    'Arvaa porukan suosituin vastaus. Kirjoita enintään 24 merkkiä ja paina LUKITSE.',
    'Saat pisteitä, jos joku vastaa samoin. Pelinvetäjä voi yhdistää samaa tarkoittavat vastaukset.',
    '5 kysymystä · Suurin ryhmä 100 p · Muut ryhmät 40 p · Kaikki samaa mieltä 150 p',
    'bauble',
  ],
}
const $ = (s) => document.querySelector(s)
const stage = $('#stage')
const tv =
  location.pathname !== '/play' &&
  (location.pathname === '/tv' || !matchMedia('(pointer:coarse) and (max-width:1000px)').matches)
document.body.className = tv ? 'tv' : 'phone'
let socket,
  host = false,
  joinURL = '',
  secureURL,
  wifiDetails,
  quizCount,
  state,
  screenKey,
  retry,
  lastSync,
  heartbeat,
  sentName
const tokenKey = 'christmas.player'
function transmit(m) {
  if (socket?.readyState !== WebSocket.OPEN) return
  // A fast release may be sent before the gate deadline switches to the
  // inrun deadline. Jump inputs have their own sequence and timestamp.
  const until = state?.game === 'jump' && m.type === 'act' ? undefined : state?.data?.until
  socket.send(JSON.stringify({ ...m, round: state?.round, until }))
}
connect(transmit)
function network(text, canRetry = true) {
  const n = $('#network')
  n.hidden = !text
  n.innerHTML = text ? text + (canRetry ? ' <button>Yritä uudelleen</button>' : '') : ''
  if (n.querySelector('button')) n.querySelector('button').onclick = open
}
function open() {
  clearTimeout(retry)
  clearInterval(heartbeat)
  if (socket) {
    socket.onopen = socket.onclose = socket.onmessage = null
    socket.close()
  }
  socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws')
  socket.onopen = () => {
    network('')
    lastSync = Date.now()
    heartbeat = setInterval(() => {
      if (Date.now() - lastSync > 13000) socket.close()
    }, 3000)
    if (tv) transmit({ type: 'hello', tv: true, key: location.hash.slice(1) })
    else if (localStorage[tokenKey]) transmit({ type: 'hello', token: localStorage[tokenKey] })
    else if (sentName) transmit({ type: 'hello', name: sentName })
    else showJoin()
  }
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    lastSync = Date.now()
    if (m.now) sync(m.now)
    if (m.type === 'error') {
      localStorage.removeItem(tokenKey)
      sentName = ''
      showJoin(m.error)
    } else if (m.type === 'welcome') {
      screenKey = null
      host = m.host
      joinURL = m.joinURL
      secureURL = m.secureURL
      wifiDetails = m.wifiDetails
      quizCount = m.quizCount
      if (m.token) localStorage[tokenKey] = m.token
      sentName = ''
    } else if (m.type === 'state') {
      state = m.s
      if (tv) {
        cue(state)
        display(state)
      } else mobile(state)
      clocks()
    }
  }
  socket.onclose = (e) => {
    stopPreview?.()
    stopStick()
    // Drop timers, sensor listeners and the 3D view even if the server has
    // restarted and the next connection will need a fresh player name.
    winter.stop()
    silenceJump()
    clearInterval(heartbeat)
    if (e.code === 4001) return network('Peli on auki toisessa välilehdessä.')
    if (e.code === 4002) {
      setTilt(false)
      localStorage.removeItem(tokenKey)
      state = null
      showJoin()
    } else network('Yhdistetään uudelleen…')
    retry = setTimeout(open, 900)
  }
}
function resize() {
  if (!tv) return
  const lobby = state?.phase === 'lobby' || !state
  const w = lobby ? 1670 : 1920,
    h = lobby ? 942 : 1080
  stage.style.cssText = `width:${w}px;height:${h}px;transform:translate(-50%,-50%) scale(${Math.min(innerWidth / w, innerHeight / h)})`
}
window.addEventListener('resize', resize)
function showJoin(error = '') {
  if (!$('#entry')) {
    stage.innerHTML =
      frame +
      `<div id="entry">${title}${tree()}
      <form><label class="field"><input aria-label="Kirjoita nimesi" required autocomplete="nickname" enterkeyhint="go" maxlength="16" placeholder="Kirjoita nimesi"></label>
      <button class="action">${chevrons} LIITY PELIIN ${chevrons}</button>
      <div role="alert"></div></form></div>`
    $('#entry form').onsubmit = (e) => {
      e.preventDefault()
      const name = $('#entry input').value.trim()
      if (!name) return showJoin('Kirjoita nimesi')
      if (sentName) return
      sentName = name
      $('#entry button').disabled = true
      transmit({ type: 'hello', name })
    }
  }
  $('#entry button').disabled = false
  $('#entry [role=alert]').textContent = error
}
const badge = (p) => `<b style="color:${p.color}">${p.id}</b>`
const command = (action, label, cls = 'action') =>
  host ? `<button class="${cls}" data-host="${action}">${label}</button>` : ''
const nameOf = (g) => scenes[g][0]
const sorted = (s) => [...s.players].sort((a, b) => b.score - a.score)
const rank = (s, p) => 1 + s.players.filter((q) => q.score > p.score).length
const count = (s) => s.players.filter((p) => p.online).length
let lobby, lastSingle, stopPreview
const singleGames = Object.fromEntries(Object.keys(games).map((id) => [id, nameOf(id)]))
const guideSteps = (first, second) => `<ol class="guide-steps"><li>${first}</li><li>${second}</li></ol>`
function briefing(s) {
  const [name, goal, how, reward, img] = scenes[s.game]
  const practice = s.mode === 'single'
  return `<div class="brief"><aside>${practice ? '<small>Yksittäispeli · Harjoitus</small>' : ''}${s.order
    .map(
      (g, i) => `<div class="${s.game === g ? 'current' : ''}"><small>0${i + 1}</small> ${nameOf(g)}</div>`,
    )
    .join('')}${practice ? command('reset', 'VALITSE PELI', 'outline') : ''}</aside>
    <section><img src="/assets/lobby/${img}.png" alt=""><h1>${name}</h1>
    ${guideSteps(goal, how)}<b>${reward}</b>
    ${count(s) ? command('next', 'PELAAMAAN ' + chevrons) : 'Odotetaan pelaajia'}</section></div>`
}
function scores(s) {
  const final = s.phase === 'final',
    list = sorted(s)
  const podium = list.slice(0, 3)
  if (podium.length > 1) [podium[0], podium[1]] = [podium[1], podium[0]]
  const blocks = podium
    .map(
      (p) => `<section class="block" style="--height:${[0, 240, 186, 144][rank(s, p)]}px">
    ${rank(s, p) === 1 ? '<img class="crown" src="/assets/lobby/star.png">' : ''}
    <span>${badge(p)} ${esc(p.name)}</span>${actor(p, true)}
    <div><strong>#${rank(s, p)}</strong>${p.score} p</div></section>`,
    )
    .join('')
  const rows = list
    .map(
      (p) => `<div class="rank-row">${portrait(p)}${badge(p)}<span>${esc(p.name)}</span>
    <small>${final ? '#' + rank(s, p) : '+' + (s.points[p.id] || 0)}</small><b>${p.score}</b></div>`,
    )
    .join('')
  const next = final
    ? command('reset', 'PALAA AULAAN')
    : s.mode === 'single'
      ? command('next', 'UUDESTAAN') + command('reset', 'VALITSE PELI', 'outline')
      : command(
          'next',
          s.game === s.order.at(-1)
            ? 'PALKINTOJENJAKO'
            : 'SEURAAVANA · ' + nameOf(s.order[s.order.indexOf(s.game) + 1]).toUpperCase(),
        )
  const confetti = Array.from(
    { length: 60 },
    (_, i) =>
      `<i style="left:${(i * 73) % 100}%;animation-delay:-${i * 0.27}s;background:${['#fff', 'var(--gold)', 'var(--lime)'][i % 3]}"></i>`,
  ).join('')
  return `<div class="results">${final ? '<div class="confetti">' + confetti + '</div>' : ''}
    <div><small>${final ? modeNames[s.mode].toUpperCase() : nameOf(s.game).toUpperCase()}</small>
    <h1>${final ? (list[0].score === list[1]?.score ? 'Jaettu voitto!' : 'Voittaja!') : 'Tilanne'}</h1>
    <div class="podium">${blocks}</div></div><div class="rank-list">${rows}</div>
    <footer>${final ? '' : s.ready.length + ' / ' + count(s) + ' valmiina'}${next}</footer></div>`
}
function display(s) {
  const changed = screenKey !== s.round
  screenKey = s.round
  if (changed) {
    $('#world')?.broadcast?.dispose()
    if (s.game === 'bob') winter.loadBobsleigh()
    if (s.game === 'jump') winter.loadJump()
    resize()
  }
  if (s.phase === 'lobby') {
    if (changed)
      lobby = createLobby(stage, {
        joinURL,
        secureURL,
        wifiDetails,
        quizCount,
        host,
        transmit,
        singleGames,
        lastSingle,
      })
    lastSingle = null
    return lobby.update(s)
  }
  lobby = null
  if (s.mode === 'single') lastSingle = s.game
  if (s.phase === 'draw') {
    if (changed) {
      stage.innerHTML = frame + '<div id="world"></div>'
      draw.tv($('#world'), s, nameOf)
    }
    return
  }
  if (s.phase === 'playing') {
    if (changed)
      stage.innerHTML =
        frame +
        `<header class="hud"><b>${nameOf(s.game)}</b><span></span>
      ${command('next', s.game === 'raid' ? 'LOPETA OTTELU' : 'OHITA', 'skip')}</header>
      <div id="world"></div><div class="scoreline"></div>`
    const timer = $('.hud span')
    timer.hidden = s.data.until == null
    if (host) $('.hud .skip').hidden = s.data.phase === 'judge'
    if (timer.hidden) delete timer.dataset.time
    else if (timer.dataset.time !== String(s.data.until)) timer.dataset.time = s.data.until
    const strip = $('.scoreline')
    const scores = s.players.map((p) => {
      if (!p.online) return 'POIS'
      if (s.game !== 'raid') return p.score
      const runner = s.data.runners.find((q) => p.id === q.id)
      return runner?.hp ? runner.points : 'ULOS'
    })
    const key = scores.join()
    if (strip.dataset.online !== key) {
      strip.dataset.online = key
      strip.innerHTML = s.players
        .map(
          (p, i) =>
            `<div class="${p.online ? '' : 'offline'}">${badge(p)}<span>${esc(p.name)}</span><strong>${scores[i]}</strong></div>`,
        )
        .join('')
    }
    games[s.game].tv($('#world'), s, host ? transmit : null)
    return
  }
  stage.innerHTML =
    frame +
    (s.phase === 'brief'
      ? briefing(s)
      : s.phase === 'countdown'
        ? '<div class="countdown">' + clock(s.until) + '</div>'
        : scores(s))
}
function mobile(s) {
  const p = s.me
  const changed = screenKey !== s.round
  if (changed) {
    stopPreview?.()
    stopPreview = null
    stopStick()
    screenKey = s.round
    stage.innerHTML =
      frame +
      `<header class="identity">${portrait(p)}${badge(p)}
      <span>${esc(p.name)}</span><small>${location.protocol === 'https:' ? 'HTTPS' : 'Paikalla'}</small></header><div id="device"></div>`
  }
  const root = $('#device')
  if (games[s.game] === winter && !s.watching && ['brief', 'countdown', 'playing'].includes(s.phase))
    return winter.phone(root, s, transmit)
  winter.stop()
  if (s.phase === 'draw') return draw.phone(root, s, nameOf)
  if (s.phase === 'playing' && !s.watching) return games[s.game].phone(root, s)
  let body
  if (s.phase === 'lobby') {
    // Roster changes must not interrupt a pending permission prompt or calibration.
    if (!changed) return
    const preview = window.isSecureContext ? '<div id="lobby-tilt"></div>' : ''
    body = `${actor(p, true)}<h1>Olet mukana!</h1><p>Katso telkkaria</p>${preview}<button id="leave">Poistu pelistä</button>`
  } else if (s.phase === 'countdown') body = '<div class="countdown">' + clock(s.until) + '</div>'
  else if (s.phase === 'brief') {
    const [name, first, second, reward] = scenes[s.game]
    body = `<section class="phone-brief"><h1>${name}</h1>${guideSteps(first, second)}
      <strong>${reward}</strong><small>Odota lähtölaskentaa</small></section>`
  } else if (s.watching) body = '<h2>Katso telkkaria</h2><p>Pääset mukaan seuraavalla kierroksella.</p>'
  else
    body = `${portrait(p)}<h1>${s.phase === 'final' ? 'Sija ' + rank(s, p) : '+' + (s.points[p.id] || 0)}</h1>
    <p>${p.score} pistettä yhteensä</p>${s.phase === 'final' ? (rank(s, p) === 1 ? 'Voitit!' : 'Hyvää joulua!') : s.ready.includes(p.id) ? '<b>Valmis · Katso telkkaria</b>' : '<button class="action" data-act="ready">VALMIS</button>'}`
  root.innerHTML = '<div class="personal">' + body + '</div>'
  if ($('#lobby-tilt')) stopPreview = lobbyTilt($('#lobby-tilt'))
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.id === 'leave') transmit({ type: 'leave' })
  if (!host) return
  const { kick, host: action } = b.dataset
  if (kick && confirm('Poistetaanko pelaaja ' + kick + ' aulasta?'))
    transmit({ type: 'host', action: 'remove', id: kick })
  if (action) {
    if (
      state.phase === 'playing' &&
      state.game === 'raid' &&
      !confirm('Lopetetaanko ottelu ja pidetään tähän asti saadut pisteet?')
    )
      return
    transmit({ type: 'host', action })
  }
})
document.addEventListener('keydown', (e) => {
  if (!state || e.repeat) return
  if (host) unlock()
  if (lobby) return lobby.key(e)
  if (!host) return
  if (e.key === 'Escape' && state.mode === 'single') {
    if (
      ['brief', 'results'].includes(state.phase) ||
      confirm('Lopetetaanko harjoitus ja valitaan toinen peli?')
    )
      transmit({ type: 'host', action: 'reset' })
    return
  }
  if (e.target.closest('button')) return
  if (e.key === 'Enter' && ['draw', 'brief', 'results'].includes(state.phase))
    transmit({ type: 'host', action: 'next' })
  if (e.key === 'Escape' && state.phase !== 'lobby' && confirm('Nollataanko pisteet ja palataan aulaan?'))
    transmit({ type: 'host', action: 'reset' })
})
if (tv) {
  document.addEventListener('pointerdown', unlock, { once: true })
  let mutedNotice
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'm' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    clearTimeout(mutedNotice)
    if (!$('#sound')) stage.insertAdjacentHTML('beforeend', '<div id="sound" role="status"></div>')
    $('#sound').textContent = toggle() ? 'Äänet pois' : 'Äänet päällä'
    mutedNotice = setTimeout(() => $('#sound')?.remove(), 1500)
  })
}
// Reacquire after a phone returns from the lock screen where supported.
async function keepAwake() {
  if (!document.hidden && navigator.wakeLock) {
    try {
      await navigator.wakeLock.request('screen')
    } catch {
      /* Power saving mode */
    }
  }
}
document.addEventListener('visibilitychange', keepAwake)
document.addEventListener('pointerdown', keepAwake, { once: true })
resize()
open()
