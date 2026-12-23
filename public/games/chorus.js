import { esc, send, portrait } from '../ui.js'
import { pending, board, screen, question, locked, reveal } from './social.js'

export function tv(root, s) {
  const { data, players } = s
  if (data.phase === 'write') return pending(root, s)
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
