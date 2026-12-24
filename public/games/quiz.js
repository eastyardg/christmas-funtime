import { esc, actor, controller, clock } from '../ui.js'
import { illustration } from './quiz-pictures.js'

const letters = 'ABCD'
const number = (n) => String(n).padStart(2, '0')

function progress(data) {
  const ticks = Array.from(
    { length: data.total },
    (_, i) => `<i class="${i < data.index ? 'done' : i === data.index ? 'current' : ''}"></i>`,
  ).join('')
  return `<div class="q-progress">${number(data.index + 1)} / ${number(data.total)} ${ticks}</div>`
}

function status(data) {
  if (data.reveal) return `<strong>${data.counts[data.correct]} OIKEIN</strong>`
  return `${data.ready} / ${data.online} ${data.arena ? 'ALUEELLA' : 'LUKITTU'}`
}

function answers(data) {
  return data.choices
    .map((choice, i) => {
      const verdict = !data.reveal ? '' : i === data.correct ? 'q-win' : 'q-dim'
      return `<section class="q-answer q-${i} ${verdict}">
      <div class="q-caption">
        <b>${letters[i]}</b>
        <span>${esc(choice)}</span>
        ${data.reveal ? `<small>×${data.counts[i]}</small>` : ''}
      </div>
    </section>`
    })
    .join('')
}

// Separate crowded sprites for display only. Keep the controller's actual
// position authoritative, and never move a label into a different answer.
function displayPositions(actors) {
  const placed = []
  return actors.map(({ x, y, choice }) => {
    let position = { x, y }
    const clear = (cx, cy) => placed.every((p) => Math.abs(cx - p.x) >= 72 || Math.abs(cy - p.y) >= 86)
    if (choice !== null && !clear(x, y)) {
      let best = Infinity
      for (let col = 0; col < 7; col++) {
        const cx = (choice % 2 ? 1160 : 55) + 90 * col
        for (const cy of choice < 2 ? [135, 223] : [387, 475]) {
          const dist = (cx - x) ** 2 + (cy - y) ** 2
          if (dist < best && clear(cx, cy)) {
            best = dist
            position = { x: cx, y: cy }
          }
        }
      }
    }
    placed.push(position)
    return position
  })
}

function updateActors(root, data, players) {
  const positions = displayPositions(data.actors)
  const runners = root.querySelectorAll('.q-runner')
  data.actors.forEach((state, i) => {
    const el = runners[i]
    const player = players.find((p) => p.id === state.id)
    const { x, y } = positions[i]
    el.style.transform = `translate(${x}px,${y}px)`
    el.style.zIndex = y
    el.classList.toggle('q-offline', !player.online)
    el.classList.toggle('q-point', data.reveal && state.choice === data.correct)
    if (el.dataset.walk !== String(state.moving)) {
      el.dataset.walk = String(state.moving)
      el.innerHTML = `<span style="color:${player.color}">${esc(player.id)}</span>${actor(player, state.moving)}`
    }
  })
}

export function tv(root, { data, players }) {
  const key = data.index + '/' + data.reveal
  const screen = root.firstElementChild
  if (screen?.dataset.quiz !== key) {
    const mode = data.arena ? 'SIIRRY KULMAAN' : data.picture ? 'KUVAVIHJE' : 'VALITSE VASTAUS'
    const prompt = data.arena
      ? 'Pysy kulmassa ajan loppuun asti'
      : 'Lukitse vastaus napauttamalla puhelimella'
    const reveal = data.reveal && `${letters[data.correct]} · ${esc(data.choices[data.correct])}`
    root.innerHTML = `<div class="q-tv" data-quiz="${key}">
      <div class="q-info">
        ${progress(data)}
        <strong>${data.reveal ? 'OIKEA VASTAUS' : mode}</strong>
        <div class="q-status"></div>
      </div>
      <h2>${esc(data.prompt)}</h2>
      <div class="q-board ${data.arena ? 'q-arena' : data.picture ? 'q-illustrated' : 'q-tap'}">
        ${data.picture ? illustration(data.picture) : ''}
        ${answers(data)}
        ${data.arena ? data.actors.map(() => '<div class="q-runner"></div>').join('') : ''}
      </div>
      <div class="q-hint">
        ${data.reveal ? `<strong>${reveal}</strong> &nbsp; +${data.points} p ${data.explanation ? ' · ' + esc(data.explanation) : ''}` : prompt}
      </div>
    </div>`
  }
  const label = root.querySelector('.q-status')
  const text = status(data)
  if (label.innerHTML !== text) label.innerHTML = text
  if (data.arena) updateActors(root, data, players)
}

export function phone(root, { data }) {
  const { choice, arena, reveal, correct, choices } = data
  const selected = choice === null ? '' : `${letters[choice]} · ${choices[choice]}`
  if (arena && !reveal) {
    controller(root, {
      cue: selected ? 'Pysy kulmassa' : 'Ohjaa kulmaan',
      feedback: selected || 'Katso vastausvaihtoehdot TV:stä',
      html: `<div class="q-steer">${clock(data.until)} s · ${selected ? 'Vastaus lukittuu ajan lopussa' : 'Et ole vielä vastausalueella'}</div>`,
    })
    return
  }
  let body
  if (reveal) {
    const right = choice === correct
    body = `<div class="q-verdict"><div>
      <strong class="${right ? 'q-success' : ''}">${right ? '+' + data.points : '+0'}</strong>
      <h2>${right ? 'Oikein!' : choice === null ? 'Ei vastausta' : 'Väärin!'}</h2>
      </div><div>
      <p>Oikea vastaus</p>
      <b class="q-${correct}">${letters[correct]} · ${esc(choices[correct])}</b>
      ${data.explanation ? `<p class="q-reason">${esc(data.explanation)}</p>` : ''}
      ${!right && selected ? `<p>Valitsit ${esc(selected)}</p>` : ''}
    </div></div>`
  } else {
    body = `<h2>${esc(data.prompt)}</h2>
      ${data.picture ? illustration(data.picture) : ''}
      <div class="q-options${choices.some((text) => text.length > 10) ? ' q-long' : ''}">
        ${choices
          .map(
            (answer, i) =>
              `<button class="q-${i} ${choice === i ? 'q-picked' : ''}"
            data-act="pick" data-value="${data.index}:${i}" ${choice !== null ? 'disabled' : ''}>
            <b>${letters[i]}</b><span>${esc(answer)}</span>
          </button>`,
          )
          .join('')}
      </div>
      <p aria-live="polite">${choice !== null ? 'Lukittu · Katso telkkaria' : 'Lukitse napauttamalla'}</p>`
  }
  root.innerHTML = `<div class="q-phone${data.picture && !reveal ? ' q-visual' : ''}">
    <div class="q-info">${progress(data)}<strong>${clock(data.until)}s</strong></div>
    ${body}
  </div>`
}
