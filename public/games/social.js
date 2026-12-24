import { esc, clock } from '../ui.js'

const envelope = `<path fill="#991b27" d="M4 10h4V8h3V6h3V4h4v2h3v2h3v2h4v16H4z"/>
<path fill="#dbc28d" d="M8 8h16v13H8z"/>
<path fill="#fff3ca" d="M8 7h15v12H8z"/>
<path fill="#008947" d="M15 8h2v2h2v2h-1v1h3v2H11v-2h3v-1h-1v-2h2z"/>
<path fill="#ff5360" d="M4 10h3v2h3v2h3v2h6v-2h3v-2h3v-2h3v15H4z"/>
<path fill="#c21328" d="M4 24h3v-2h3v-2h3v-2h6v2h3v2h3v2h3v2H4z"/>
<path fill="#ef1426" d="M4 23h3v-2h3v-2h3v-2h6v2h3v2h3v2h3v2H4z"/>
<path fill="#ffc047" d="M14 15h4v1h1v4h-1v1h-4v-1h-1v-4h1z"/>
<path fill="#fff3b5" d="M14 16h2v2h-2z"/> `

const notes = `<path fill="#287dca" d="M10 9h6V7h5V5h5v17h-2v2h-5v-2h-2v-4h2v-1h4v-6h-3v1h-5v1h-2v13h-2v2H6v-2H4v-4h2v-1h4z"/>
<path fill="#8adfff" d="M10 7h5V6h5V5h5v15h-2v2h-5v-2h-2v-3h2v-1h5v-6h-3v1h-5v1h-3v12h-2v2H5v-2H3v-3h2v-1h5z"/>
<path fill="#eaffff" d="M10 7h5V6h5V5h5v1h-5v1h-5v1h-5zM5 20h3v1H5zM18 16h3v1h-3z"/>`

function stamp(game) {
  return `<svg class="post-stamp" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">
    ${game === 'cards' ? envelope : notes}
    <path fill="#ffd460" d="M4 3h1v2h2v1H5v2H4V6H2V5h2zM28 22h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/>
  </svg>`
}

function trail(data) {
  const steps = Array.from({ length: data.rounds }, (_, i) => {
    const active = i + 1 === data.round
    const marker = active
      ? stamp('chorus')
      : i < data.round
        ? '<i></i>'
        : '<img src="/assets/lobby/star.png" alt="">'
    return `<div class="${active ? 'current' : ''}">${marker}</div>`
  })
  return `<div class="post-trail" aria-hidden="true">${steps.join('')}</div>`
}

function prompt(text) {
  return esc(text).replace('___', '<span class="post-blank">_____</span>')
}

const number = (i) => String(i).padStart(2, '0')

export function pending(root, { data, game }) {
  const { count, seats } = data
  const mail = game === 'cards'
  const label = mail ? 'VALITSE LOPETUS' : 'AJATTELE KUTEN MUUT'
  const hint = mail
    ? 'Valitse kortti puhelimella. Vastaukset näytetään nimettöminä.'
    : 'Arvaa, mitä muut vastaavat. Vastaa lyhyesti.'
  const key = game + data.until
  if (root.firstElementChild?.dataset.post !== key) {
    root.innerHTML = `<div class="post-wait" data-post="${key}">
      ${mail ? stamp(game) : trail(data)}
      <div class="post-rule">${number(data.round)} / ${number(data.rounds)} · ${label}</div>
      <h2>${prompt(data.prompt)}</h2>
      <p>${hint}</p>
      <div class="post-meter">${seats.map(() => '<i></i>').join('')}</div>
      <strong></strong>
    </div>`
  }
  root.querySelectorAll('.post-meter i').forEach((el, i) => el.classList.toggle('filled', i < count))
  root.querySelector('strong').textContent = count + ' / ' + seats.length + (mail ? ' lähetetty' : ' vastannut')
}

export function board(root, data, heading, tiles, hint) {
  const n = tiles.length
  const cols = n <= 3 ? n : n <= 4 ? 2 : n <= 6 || n === 9 ? 3 : 4
  const rows = Math.ceil(n / cols)
  root.innerHTML = `<div class="post-board">
    <div class="post-rule">${number(data.round)} / ${number(data.rounds)} · ${esc(heading)}</div>
    <h2>${prompt(data.prompt)}</h2>
    ${
      n
        ? `<div class="post-grid" style="--cols:${cols};--rows:${rows}"
      data-cols="${cols}" data-rows="${rows}">${tiles.join('')}</div>`
        : '<p class="post-empty">Ei vastauksia tällä kertaa</p>'
    }
    <div class="post-hint">${esc(hint)}</div>
  </div>`
}

export function screen(root, data, game, body) {
  const next = `${game}/${data.until}/${data.phase}`
  if (root.firstElementChild?.dataset.post !== next) root.scrollTop = 0
  root.innerHTML = `<div class="post-phone" data-post="${next}">
    <div class="post-time">${stamp(game)} ${number(data.round)} / ${number(data.rounds)}
      ${data.until === null ? '' : `<b>${clock(data.until)}s</b>`}</div>
    ${data.spectator ? '<h2>Katso telkkaria</h2>' : body}
  </div>`
}

export function question(data) {
  return `<h2>${prompt(data.prompt)}</h2>`
}

export function locked(message, answer) {
  return `<div class="post-locked" role="status">
    <strong>${esc(message)}</strong>
    ${answer ? `<h2>${esc(answer)}</h2>` : ''}
    <p>Katso telkkaria</p>
  </div>`
}

export function reveal(data, summary) {
  return `<div class="post-locked" role="status">
    <strong class="post-points">+${data.points}</strong>
    <h2>${esc(data.reply ?? 'Ei vastausta')}</h2>
    ${data.reply ? `<p>${esc(summary)}</p>` : ''}
    <small>${data.total} p tässä pelissä</small>
  </div>`
}
