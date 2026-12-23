import { esc, actor, controller, clock } from '../ui.js'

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
  if (data.reveal) return `<strong>${data.counts[data.correct]} CORRECT</strong>`
  return `${data.ready} / ${data.online} ${data.arena ? 'IN ZONE' : 'LOCKED'}`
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
    const mode = data.arena ? 'MOVE TO A CORNER' : 'TAP YOUR ANSWER'
    const prompt = data.arena
      ? 'Stay in your corner until time runs out'
      : 'Choose once on your phone to lock in'
    const reveal = data.reveal && `${letters[data.correct]} · ${esc(data.choices[data.correct])}`
    root.innerHTML = `<div class="q-tv" data-quiz="${key}">
      <div class="q-info">
        ${progress(data)}
        <strong>${data.reveal ? 'ANSWER REVEAL' : mode}</strong>
        <div class="q-status"></div>
      </div>
      <h2>${esc(data.prompt)}</h2>
      <div class="q-board ${data.arena ? 'q-arena' : 'q-tap'}">
        ${answers(data)}
        ${data.arena ? data.actors.map(() => '<div class="q-runner"></div>').join('') : ''}
      </div>
      <div class="q-hint">
        ${data.reveal ? `<strong>${reveal}</strong> &nbsp; +${data.points} points` : prompt}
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
      cue: 'Steer into a corner',
      feedback: selected || 'Outside the answer zones',
      html: `<div class="q-steer">${clock(data.until)}s · Stay until time runs out</div>`,
    })
    return
  }
  let body
  if (reveal) {
    const right = choice === correct
    body = `<div class="q-verdict">
      <strong class="${right ? 'q-success' : ''}">${right ? '+' + data.points : '+0'}</strong>
      <h2>${right ? 'Correct!' : choice === null ? 'No answer' : 'Missed it!'}</h2>
      <p>Correct answer</p>
      <b class="q-${correct}">${letters[correct]} · ${esc(choices[correct])}</b>
      ${!right && selected ? `<p>You chose ${esc(selected)}</p>` : ''}
    </div>`
  } else {
    body = `<h2>${esc(data.prompt)}</h2>
      <div class="q-options">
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
      <p aria-live="polite">${choice !== null ? 'Locked in · Look at the TV' : 'Tap once to lock in'}</p>`
  }
  root.innerHTML = `<div class="q-phone">
    <div class="q-info">${progress(data)}<strong>${clock(data.until)}s</strong></div>
    ${body}
  </div>`
}
