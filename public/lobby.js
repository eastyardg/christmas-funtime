import { esc, portrait } from './ui.js'
import { frame, title, tree } from './art.js'
import { gameIcon } from './draw.js'

export const modeNames = {
  challenge: 'Jouluhaaste',
  olympics: 'Talviolympialaiset',
  quiz: 'Lumivisa',
}
const descriptions = {
  challenge: '2 seurapeliä ja 2 talvilajia',
  olympics: 'Kelkkaralli, mäkihyppy ja rattikelkkailu',
  quiz: 'Valitse vastaus tai liiku kulmaan',
}
const modes = Object.keys(modeNames)
const gamepad = `<svg class="gamepad" viewBox="0 0 32 24" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="#3275b5" d="M5 4h22v2h2v4h2v12h-2v2h-5v-2h-2v-3H10v3H8v2H3v-2H1V10h2V6h2z"/>
  <path fill="#8adfff" d="M5 2h22v2h2v4h2v11h-2v2h-5v-2h-2v-3H10v3H8v2H3v-2H1V8h2V4h2z"/>
  <path fill="#eaffff" d="M5 2h22v2H5zM3 4h2v4H3z"/>
  <path fill="#102442" d="M7 6h3v3h3v3h-3v3H7v-3H4V9h3zM15 13h3v2h-3z"/>
  <path fill="#ff325d" d="M24 6h4v4h-4z"/><path fill="#724cec" d="M20 10h4v4h-4z"/>
</svg>`
const trophy = `<svg class="cup" viewBox="0 0 24 24" fill="none" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="#9d4615" d="M5 3h14v1h4v6h-1v2h-2v1h-4v2h-2v3h3v2h2v4H5v-4h2v-2h3v-3H8v-2H4v-1H2v-2H1V4h4zm0 3H3v3h1v2h2V8H5zm14 0v2h-1v3h2V9h1V6z" fill-rule="evenodd"/>
  <path stroke="#ffbf27" stroke-width="2" d="M7 4H2v4h1v2h2v1h3m9-7h5v4h-1v2h-2v1h-3"/>
  <path fill="#ffb31f" d="M5 2h14v6h-1v3h-2v2h-2v1h-1v4h4v2H7v-2h4v-4h-1v-1H8v-2H6V8H5z"/>
  <path fill="#ffdf41" d="M5 2h12v6h-1v3h-2v2h-4v-1H8v-2H7V7H5z"/>
  <path fill="#fff5a2" d="M4 1h16v2H4zm3 3h2v4H7zm1 14h5v1H8z"/>
  <path fill="#fff" d="M11 5h2v2h2v1h-2v2h-2V8H9V7h2z"/>
  <path fill="#254064" d="M5 20h14v3H5z"/><path fill="#ffc030" d="M9 20h6v2H9z"/>
</svg>`

function modeButtons(quizCount) {
  return modes
    .map(
      (key) => `<button data-mode="${key}">
    ${key === 'challenge' ? '<img src="/assets/lobby/parcel-tall.png" alt="">' : gameIcon(key === 'olympics' ? 'jump' : 'quiz')}
    <span><b>${modeNames[key]}</b><small>${key === 'quiz' && quizCount ? quizCount + ' kysymystä • Valitse tai liiku' : descriptions[key]}</small></span><i></i>
  </button>`,
    )
    .join('')
}

function standings(rows) {
  if (!rows.length)
    return `<div class="no-scores">${trophy}<h2>Ei vielä tuloksia</h2><p>Pelaa peli loppuun, niin tulos näkyy täällä.</p></div>`
  return `<table><thead><tr><th>Sija</th><th>Pelaaja</th><th>Pelejä</th><th>Voitot</th><th>Ennätys</th></tr></thead>
  <tbody>${rows
    .map((p) => {
      const rank = rows.findIndex((other) => other.best === p.best) + 1
      return `<tr data-rank="${rank}"><td>#${rank}</td>
      <td><div>${portrait(p)}<small>${p.id}</small><span style="color:${p.color}">${esc(p.name)}</span></div></td>
      <td>${p.runs}</td><td>${p.wins}</td><td>${p.best}</td></tr>`
    })
    .join('')}</tbody></table>`
}

export function createLobby(
  stage,
  { joinURL, secureURL, wifiDetails, quizCount, host, transmit, singleGames, lastSingle },
) {
  const secure = secureURL && !new URLSearchParams(location.search).has('http')
  const address = secureURL ? (secure ? secureURL : joinURL) : joinURL.replace(/^https?:\/\//, '')
  stage.innerHTML =
    frame +
    `<div class="lobby">
    <section class="lobby-main">
      <div class="main-options">
        ${title}
        <nav class="mode-menu" aria-label="Pelimuodot">
          ${modeButtons(quizCount)}
          <button data-single>${gamepad}<b>Yksittäispeli</b><i></i></button>
          <button data-board>${trophy}<b>Tulostaulu</b><i></i></button>
        </nav>
      </div>
      <div class="game-picker" hidden>
        <header>${gamepad}<h1>Yksittäispeli</h1><button class="outline" data-close>Takaisin</button></header>
        <p>Harjoittelua • Pisteitä ei tallenneta</p>
        <nav class="mode-menu" aria-label="Yksittäispelit">
          ${Object.entries(singleGames)
            .map(
              ([id, name]) =>
                `<button data-mode="single" data-game="${id}">${gameIcon(id)}<b>${esc(name)}</b><i></i></button>`,
            )
            .join('')}
        </nav>
      </div>
      <div class="join-area${wifiDetails ? ' with-wifi' : ''}">${tree()}
        <img class="qr" src="${secure ? '/qr-https.svg' : '/qr.svg'}" alt="Skannaa ja liity">
        <div class="join-text"><span><b>Skannaa ja liity</b>
        ${secureURL ? `<a href="${secure ? '?http' : '?https'}">Näytä ${secure ? 'HTTP' : 'HTTPS'}</a>` : ''}</span>
        <strong style="font-size:${Math.min(35, 1060 / address.length)}px">${esc(address)}</strong></div>
        ${
          wifiDetails
            ? `<div class="wifi-details">
          <div>Wi-Fi <b>${esc(wifiDetails.name)}</b></div>
          <div>Salasana <b>${esc(wifiDetails.password)}</b></div>
        </div>`
            : ''
        }
      </div>
      <div class="players-bar"><b></b><i></i><span></span></div>
      <div class="roster"></div>
    </section>
    <section class="high-scores" hidden>
      <header>${trophy}<h1>Tulostaulu</h1><button class="outline" data-back>Takaisin aulaan</button></header>
      <nav aria-label="Tulostaulun pelimuoto">${modes.map((key) => `<button data-tab="${key}">${modeNames[key]}</button>`).join('')}</nav>
      <div class="scores-body"></div>
      <p>Istunnon 12 parasta • Oma ennätys • Voitot lasketaan moninpelissä</p>
    </section>
  </div>`
  const find = (selector) => stage.querySelector(selector)
  const menu = find('.lobby-main')
  const board = find('.high-scores')
  const main = find('.main-options')
  const picker = find('.game-picker')
  const options = Array.from(main.querySelectorAll('.mode-menu button'))
  const games = Array.from(picker.querySelectorAll('[data-game]'))
  let buttons = options
  const tabs = Array.from(stage.querySelectorAll('[data-tab]'))
  let state,
    selected = 0,
    tab,
    online
  function select(index, focus = false) {
    selected = (index + buttons.length) % buttons.length
    buttons.forEach((b, i) => b.classList.toggle('selected', i === selected))
    if (focus) buttons[selected].focus()
  }
  function showScores(index) {
    tab = (index + modes.length) % modes.length
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === tab))
    const key = modes[tab]
    find('.scores-body').innerHTML = standings(state.scoreboard[key])
  }
  function back() {
    board.hidden = true
    menu.hidden = false
    if (!picker.hidden) {
      picker.hidden = true
      main.hidden = false
      buttons = options
      selected = options.indexOf(find('[data-single]'))
    }
    select(selected, true)
  }
  function chooseGame() {
    main.hidden = true
    picker.hidden = false
    buttons = games
    select(
      Math.max(
        0,
        games.findIndex((b) => b.dataset.game === lastSingle),
      ),
      true,
    )
  }
  find('[data-close]').onclick = back
  find('[data-back]').onclick = back
  tabs.forEach((b, i) => (b.onclick = () => showScores(i)))
  for (const list of [options, games])
    list.forEach((b, i) => {
      const mode = b.dataset.mode
      b.disabled = !!mode && !host
      // A stationary pointer can be over a different item when a screen
      // closes. Only a deliberate movement should change the keyboard choice.
      b.onpointermove = b.onfocus = () => {
        if (selected !== i) select(i)
      }
      b.onclick = () => {
        select(i)
        if (b.hasAttribute('data-single')) return chooseGame()
        if (b.hasAttribute('data-board')) {
          menu.hidden = true
          board.hidden = false
          showScores(modes.indexOf(state.lastMode || 'challenge'))
          tabs[tab].focus()
        } else if (online) transmit({ type: 'host', action: 'next', mode, id: b.dataset.game })
        else {
          find('.join-area').animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }],
            400,
          )
          find('.join-text b').textContent = 'Liity ensin peliin'
        }
      }
    })
  if (lastSingle && host) chooseGame()
  else select(0)
  return {
    key(e) {
      if (!board.hidden) {
        if (e.key === 'Escape') back()
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          showScores(tab + (e.key === 'ArrowLeft' ? -1 : 1))
          tabs[tab].focus()
        }
      } else if (!picker.hidden && e.key === 'Escape') back()
      else if (host) {
        if (['ArrowDown', 'ArrowUp'].includes(e.key))
          select(selected + (e.key === 'ArrowDown' ? 1 : -1), true)
        if (e.key === 'Enter' && !e.target.closest('a, .seat, [data-close]')) {
          e.preventDefault()
          buttons[selected].click()
        }
      }
    },
    update(s) {
      state = s
      online = s.players.filter((p) => p.online).length
      find('.players-bar b').textContent = 'Pelaajia  ' + online + ' / 12'
      find('.players-bar span').textContent = !online
        ? 'Odotetaan pelaajia…'
        : host
          ? '↑ ↓  Valitse     Enter  Aloita'
          : 'Odotetaan pelinvetäjää…'
      find('.join-text b').textContent = 'Skannaa ja liity'
      for (const button of menu.querySelectorAll('[data-mode]'))
        button.setAttribute('aria-disabled', !host || !online)
      find('.roster').innerHTML = Array.from({ length: 12 }, (_, i) => {
        const p = s.players.find((p) => p.id === 'P' + (i + 1))
        if (!p) return '<div class="empty-seat" aria-hidden="true"></div>'
        return `<button class="seat ${p.online ? '' : 'offline'}" ${host ? 'data-kick="' + p.id + '" title="Poista pelaaja"' : 'disabled'}>
          ${portrait(p)}<span style="color:${p.color}">${esc(p.name)}</span>
          <small>${p.id}${p.online ? '' : ' POIS'}</small></button>`
      }).join('')
    },
  }
}
