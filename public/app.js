import { esc, portrait, actor, connect, clock, clocks, sync, stopStick } from './ui.js'
import { frame, title, tree, chevrons } from './art.js'
import { cue, unlock, toggle } from './sound.js'
import { silenceJump } from './winter/jump-audio.js'
import * as raid from './games/raid.js'
import * as quiz from './games/quiz.js'
import * as cards from './games/cards.js'
import * as chorus from './games/chorus.js'

import * as draw from './draw.js'
import * as winter from './winter/index.js'
const games = { raid, quiz, cards, chorus, scooter: winter, jump: winter, bob: winter }
const scenes = {
  ...winter.scenes,
  raid: [
    'Summit Showdown',
    'Be the last one standing. Find the hidden key and unlock the cabin.',
    'Run over gifts for health or weapons. Attack the nearest rival or kick them downhill. Stay inside the storm ring.',
    '5 pts/sec alone on top · 40 per KO · 350 for the cabin',
    'parcel-tall',
  ],
  quiz: [
    'Polar Quiz',
    'Ten questions. Tap an answer on your phone to lock it in.',
    'When the arena appears, steer into the right corner. Stay there until time runs out.',
    'Each correct answer earns 100 points.',
    'star',
  ],
  cards: [
    'Sleigh Mail',
    'Pick the funniest way to finish each sentence.',
    'Vote for someone else’s punchline. You have four chances to win the room.',
    '80 per vote. Vote for each other for an extra 40.',
    'parcel-wide',
  ],
  chorus: [
    'Snow Chorus',
    'What will everyone else say? Type a short answer.',
    'Five prompts. The host can group similar answers before scoring.',
    'Largest groups +100 · Other matches +40 · Everyone agrees +150',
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
  n.innerHTML = text ? text + (canRetry ? ' <button>Retry</button>' : '') : ''
  if (n.querySelector('button')) n.querySelector('button').onclick = open
}
function open() {
  clearTimeout(retry)
  clearInterval(heartbeat)
  if (socket) {
    socket.onclose = socket.onmessage = null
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
    stopStick()
    winter.pause()
    silenceJump()
    clearInterval(heartbeat)
    if (e.code === 4001) return network('Playing in another tab.')
    if (e.code === 4002) {
      localStorage.removeItem(tokenKey)
      state = null
      showJoin()
    } else network('Reconnecting…')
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
      <form><label class="field"><input aria-label="Enter your name" required autocomplete="nickname" enterkeyhint="go" maxlength="16" placeholder="Enter your name"></label>
      <button class="action">${chevrons} JOIN GAME ${chevrons}</button>
      <div role="alert"></div></form></div>`
    $('#entry form').onsubmit = (e) => {
      e.preventDefault()
      const name = $('#entry input').value.trim()
      if (!name) return showJoin('Enter your name')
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
function lobby(s, changed) {
  if (changed) {
    const address = esc(joinURL.replace(/^https?:\/\//, ''))
    stage.innerHTML =
      frame +
      `<div class="lobby">${title}${tree()}
      <img class="qr" src="/qr.svg" alt="Scan to join">
      <div class="join-text">Join on your phone<strong style="font-size:${Math.min(106, 1130 / address.length)}px">${address}</strong></div>
      <div class="divider"></div><div class="roster"></div><footer></footer></div>`
  }
  const roster = $('.roster')
  roster.className = 'roster ' + (s.players.length > 6 ? 'many' : s.players.length > 3 ? 'several' : '')
  roster.style.setProperty('--cols', Math.max(3, Math.ceil(s.players.length / 2)))
  roster.innerHTML =
    s.players
      .map(
        (
          p,
        ) => `<button class="seat ${p.online ? '' : 'offline'}" ${host ? 'data-kick="' + p.id + '" title="Remove player"' : 'disabled'}>
    ${portrait(p)}<span><small>${badge(p)}${p.online ? '' : ' OFF'}</small><span>${esc(p.name)}</span></span></button>`,
      )
      .join('') || '<div class="waiting"><i></i> Waiting for players</div>'
  $('.lobby footer').innerHTML = s.players.length
    ? `<span>${count(s)} / 12 connected</span>` + (count(s) ? command('next', 'START GAME ' + chevrons) : '')
    : ''
}
function briefing(s) {
  const [name, goal, how, reward, img] = scenes[s.game]
  return `<div class="brief"><aside>${s.order
    .map(
      (g, i) => `<div class="${s.game === g ? 'current' : ''}"><small>0${i + 1}</small> ${nameOf(g)}</div>`,
    )
    .join('')}</aside>
    <section><img src="/assets/lobby/${img}.png"><h1>${name}</h1>
    <p>${goal}</p><p>${how}</p><b>${reward}</b>
    ${count(s) ? command('next', 'LET’S PLAY ' + chevrons) : 'Waiting for players'}</section></div>`
}
function scores(s) {
  const final = s.phase === 'final',
    list = sorted(s)
  const podium = list.slice(0, 3)
  if (podium.length > 1) [podium[0], podium[1]] = [podium[1], podium[0]]
  const blocks = podium
    .map(
      (p) => `<section class="block" style="--height:${[0, 240, 172, 118][rank(s, p)]}px">
    ${rank(s, p) === 1 ? '<img class="crown" src="/assets/lobby/star.png">' : ''}
    <span>${badge(p)} ${esc(p.name)}</span>${actor(p, true)}
    <div><strong>#${rank(s, p)}</strong>${p.score} pts</div></section>`,
    )
    .join('')
  const rows = list
    .map(
      (p) => `<div class="rank-row">${portrait(p)}${badge(p)}<span>${esc(p.name)}</span>
    <small>${final ? '#' + rank(s, p) : '+' + (s.points[p.id] || 0)}</small><b>${p.score}</b></div>`,
    )
    .join('')
  const next = final
    ? command('reset', 'PLAY AGAIN')
    : command(
        'next',
        s.game === s.order.at(-1)
          ? 'WINNER CEREMONY'
          : 'NEXT · ' + nameOf(s.order[s.order.indexOf(s.game) + 1]).toUpperCase(),
      )
  const confetti = Array.from(
    { length: 60 },
    (_, i) =>
      `<i style="left:${(i * 73) % 100}%;animation-delay:-${i * 0.27}s;background:${['#fff', 'var(--gold)', 'var(--lime)'][i % 3]}"></i>`,
  ).join('')
  return `<div class="results">${final ? '<div class="confetti">' + confetti + '</div>' : ''}
    <div><small>${final ? 'CHRISTMAS FUNTIME' : nameOf(s.game).toUpperCase()}</small>
    <h1>${final ? (list[0].score === list[1]?.score ? 'Shared victory!' : 'Champion!') : 'Standings'}</h1>
    <div class="podium">${blocks}</div></div><div class="rank-list">${rows}</div>
    <footer>${final ? '' : s.ready.length + ' / ' + count(s) + ' ready'}${next}</footer></div>`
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
  if (s.phase === 'lobby') return lobby(s, changed)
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
      ${command('next', s.game === 'raid' ? 'END FIGHT' : 'SKIP TIMER', 'skip')}</header>
      <div id="world"></div><div class="scoreline"></div>`
    const timer = $('.hud span')
    timer.hidden = s.data.until == null
    if (host) $('.hud .skip').hidden = s.data.phase === 'judge'
    if (timer.dataset.time !== String(s.data.until)) timer.dataset.time = s.data.until
    const strip = $('.scoreline')
    const scores = s.players.map((p) => {
      if (!p.online) return 'OFF'
      if (s.game !== 'raid') return p.score
      const runner = s.data.runners.find((q) => p.id === q.id)
      return runner?.hp ? runner.points : 'OUT'
    })
    const key = scores.join()
    if (strip.dataset.online !== key) {
      strip.dataset.online = key
      strip.innerHTML = s.players
        .map(
          (p, i) =>
            `<div class="${p.online ? '' : 'offline'}">${badge(p)}<span>${esc(p.name)}</span>${scores[i]}</div>`,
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
    stopStick()
    screenKey = s.round
    stage.innerHTML =
      frame +
      `<header class="identity">${portrait(p)}${badge(p)}
      <span>${esc(p.name)}</span><small>Online</small></header><div id="device"></div>`
  }
  const root = $('#device')
  if (games[s.game] === winter && !s.watching && ['brief', 'countdown', 'playing'].includes(s.phase))
    return winter.phone(root, s, transmit)
  winter.stop()
  if (s.phase === 'draw') return draw.phone(root, s, nameOf)
  if (s.phase === 'playing' && !s.watching) return games[s.game].phone(root, s)
  let body
  if (s.phase === 'lobby')
    body = `${actor(p, true)}<h1>You're in!</h1><p>Look at the TV</p><button id="leave">Leave game</button>`
  else if (s.phase === 'countdown') body = '<div class="countdown">' + clock(s.until) + '</div>'
  else if (s.phase === 'brief')
    body = `<h1>${nameOf(s.game)}</h1><p>${scenes[s.game][1]}</p>${['raid', 'quiz'].includes(s.game) ? '<img class="pad-demo" src="/assets/ui/stick-base.png" alt="Joystick">' : ''}<small>Get ready · Watch the TV</small>`
  else if (s.watching) body = '<h2>Look at the TV</h2><p>You’ll join the next round.</p>'
  else
    body = `${portrait(p)}<h1>${s.phase === 'final' ? 'Rank #' + rank(s, p) : '+' + (s.points[p.id] || 0)}</h1>
    <p>${p.score} points total</p>${s.phase === 'final' ? (rank(s, p) === 1 ? 'You won!' : 'Merry Christmas!') : s.ready.includes(p.id) ? '<b>Ready · Watch the TV</b>' : '<button class="action" data-act="ready">READY</button>'}`
  root.innerHTML = '<div class="personal">' + body + '</div>'
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.id === 'leave') transmit({ type: 'leave' })
  if (!host) return
  const { kick, host: action } = b.dataset
  if (kick && confirm('Remove ' + kick + ' from this lobby?'))
    transmit({ type: 'host', action: 'remove', id: kick })
  if (action) {
    if (
      state.phase === 'playing' &&
      state.game === 'raid' &&
      !confirm('End the fight and keep points earned so far?')
    )
      return
    transmit({ type: 'host', action })
  }
})
document.addEventListener('keydown', (e) => {
  if (!host || !state || e.repeat || e.target.closest('button')) return
  unlock()
  if (e.key === 'Enter' && ['lobby', 'draw', 'brief', 'results'].includes(state.phase))
    transmit({ type: 'host', action: 'next' })
  if (e.key === 'Escape' && state.phase !== 'lobby' && confirm('Reset scores and return to the lobby?'))
    transmit({ type: 'host', action: 'reset' })
})
if (tv) {
  document.addEventListener('pointerdown', unlock, { once: true })
  let mutedNotice
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'm' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    clearTimeout(mutedNotice)
    if (!$('#sound')) stage.insertAdjacentHTML('beforeend', '<div id="sound" role="status"></div>')
    $('#sound').textContent = toggle() ? 'Sound off' : 'Sound on'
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
