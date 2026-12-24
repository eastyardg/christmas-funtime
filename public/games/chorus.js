import { esc, send, portrait } from '../ui.js'
import { pending, board, screen, question, locked, reveal } from './social.js'

const groupColors = ['#ffc957', '#69eaff', '#ff96ce', '#af92ff', '#58f7b4', '#ff8869']

function judge(root, data, post) {
  const key = data.round + '-' + data.revision
  if (root.firstElementChild?.dataset.ballot === key) return
  const merged = [...new Set(data.choices.map((c) => c.group))].filter(
    (g) => data.choices.filter((c) => c.group === g).length > 1,
  )
  const tiles = data.choices.map(({ text, count, group }) => {
    const index = merged.indexOf(group)
    const label = index < 0 ? '' : 'Group ' + String.fromCharCode(65 + index)
    return `<button class="post-tile judge-tile" style="--group:${groupColors[index] ?? 'var(--ice)'}"
        data-group="${group}" aria-pressed="false" ${post ? '' : 'disabled'}>
      <span><i></i>${label}<b>×${count}</b></span>
      <p dir="auto">${esc(text)}</p>
    </button>`
  })
  board(root, data, 'Judge the answers', tiles, 'The host is grouping similar answers')
  root.firstElementChild.dataset.ballot = key
  if (!post) return
  const bar = root.querySelector('.post-hint')
  bar.classList.add('judge-bar')
  bar.innerHTML = `<span>Select answers that mean the same thing</span>
    <button class="outline" disabled>GROUP</button>
    <button class="outline" ${data.undo ? '' : 'disabled'}>UNDO</button>
    <button class="action">SCORE ROUND</button>`
  const [merge, undo, score] = bar.querySelectorAll('button')
  const choices = root.querySelectorAll('.judge-tile')
  const selected = new Set()
  for (const tile of choices) {
    tile.onclick = () => {
      const id = Number(tile.dataset.group)
      if (selected.has(id)) selected.delete(id)
      else selected.add(id)
      for (const option of choices)
        option.setAttribute('aria-pressed', selected.has(Number(option.dataset.group)))
      merge.disabled = selected.size < 2
      score.disabled = selected.size > 0
      bar.firstElementChild.textContent = selected.size
        ? selected.size === 1
          ? 'Pick a match or click again to deselect'
          : 'Group these answers to count them together'
        : 'Select answers that mean the same thing'
    }
  }
  const vote = { type: 'host', action: 'judge', turn: data.round, revision: data.revision }
  merge.onclick = () => post({ ...vote, op: 'merge', groups: [...selected] })
  undo.onclick = () => post({ ...vote, op: 'undo' })
  score.onclick = () => post({ ...vote, action: 'next' })
}

export function tv(root, s, post) {
  const { data, players } = s
  if (data.phase === 'write') return pending(root, s)
  if (data.phase === 'judge') return judge(root, data, post)
  const tiles = data.groups.map(({ text, ids, points }) => {
    const names = ids.length <= 2 || (data.groups.length === 1 && ids.length <= 6)
    const members = ids.map((id) => players.find((p) => p.id === id)).filter(Boolean)
    return `<div class="post-tile choir-tile ${points >= 100 ? 'post-win' : ''}">
      <div class="choir-score">
        <span>${ids.length === 1 ? 'Solo' : ids.length + ' voices'}</span>
        <strong>+${points}</strong>
      </div>
      <p dir="auto">${esc(text)}</p>
      <div class="choir-members ${names ? '' : 'choir-compact'}">
        ${members
          .map(
            (p) => `<div style="color:${p.color}">
          ${names ? portrait(p) : ''}<span>${esc(p.id)}${names ? ' ' + esc(p.name) : ''}</span>
        </div>`,
          )
          .join('')}
      </div>
    </div>`
  })
  const high = data.groups[0]?.points
  const heading = high === 150 ? 'PERFECT UNISON!' : high ? 'IN HARMONY' : 'ALL SOLOS'
  board(root, data, heading, tiles, 'Biggest match +100  ·  Smaller matches +40  ·  All together +150')
}

export function phone(root, { data }) {
  if (data.spectator) return screen(root, data, 'chorus', '')
  if (data.phase === 'judge') return screen(root, data, 'chorus', locked('The host is judging', data.reply))
  if (data.phase === 'reveal') {
    const summary = data.matches > 1 ? data.matches + ' voices together' : 'You sang solo'
    return screen(root, data, 'chorus', reveal(data, summary))
  }
  if (data.reply) return screen(root, data, 'chorus', locked('Answer in', data.reply))
  // Connection and roster changes can arrive while a player is typing.
  if (root.querySelector('form[data-turn="' + data.until + '"]')) return
  screen(
    root,
    data,
    'chorus',
    `
    ${question(data)}
    <p>Guess the most popular answer</p>
    <form class="choir-write" data-turn="${data.until}">
      <input aria-label="Your answer" maxlength="24" placeholder="Your answer"
        enterkeyhint="send" autocomplete="off" required>
      <button class="action" type="submit">LOCK IN</button>
    </form>
    <small>24 characters max. Spaces, punctuation and capital letters don’t affect matches.</small>`,
  )
  const form = root.querySelector('form')
  const input = form.querySelector('input')
  input.oninput = () => input.setCustomValidity('')
  form.onsubmit = (event) => {
    event.preventDefault()
    if (!/[\p{L}\p{N}]/u.test(input.value)) {
      input.setCustomValidity('Include a letter or number.')
      input.reportValidity()
      return
    }
    input.blur()
    send('write', { value: input.value })
  }
}
