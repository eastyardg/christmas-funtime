import { esc } from '../ui.js'
import { pending, board, screen, question, locked, reveal } from './social.js'

const label = (i) => String(i + 1).padStart(2, '0')
const votes = (n) => (n === 1 ? '1 vote' : n + ' votes')

export function tv(root, s) {
  const { data, players } = s
  if (data.phase === 'play') return pending(root, s)
  const showing = data.phase === 'reveal'
  const best = showing ? Math.max(0, ...data.entries.map((e) => e.points)) : 0
  const tiles = data.entries.map((entry, i) => {
    const winner = best && best === entry.points
    const player = players.find((p) => p.id === entry.id)
    return `<div class="post-tile ${winner ? 'post-win' : ''}">
      <div class="mail-top">
        <b>${label(i)}</b>
        ${
          showing
            ? `<span>${votes(entry.votes)}${entry.mutual ? ' · Pair!' : ''}</span>
          <strong>+${entry.points}</strong>`
            : ''
        }
      </div>
      <p>${esc(showing ? entry.text : entry)}</p>
      ${
        showing
          ? `<div class="mail-author" style="color:${player?.color ?? 'var(--gold)'}">
        ${player ? esc(player.id + ' ' + player.name) : 'Post Elf'}</div>`
          : ''
      }
    </div>`
  })
  const title = showing ? 'MAIL OPENED' : 'VOTE FOR THE FUNNIEST REPLY'
  const hint = showing
    ? '80 per vote  ·  40 extra for voting for each other'
    : votes(data.count) + ' in  ·  Pick a number on your phone'
  board(root, data, title, tiles, hint)
}

export function phone(root, { data }) {
  let body
  if (data.phase === 'reveal') {
    body = reveal(data, votes(data.votes) + (data.mutual ? ' · Pair bonus +40' : ''))
  } else if (data.phase === 'play') {
    body = data.reply
      ? locked('Reply delivered', data.reply)
      : `
      ${question(data)}
      <p>Tap one reply to send it</p>
      <div class="mail-hand">
        ${data.hand?.map((text, i) => `<button data-act="play" data-value="${i}">${esc(text)}</button>`).join('') ?? ''}
      </div>`
  } else if (data.voted >= 0) {
    body = locked('Vote sent · ' + label(data.voted), data.entries[data.voted])
  } else if (data.entries?.length === 1 && data.mine === 0) {
    body = locked('Yours is the only reply')
  } else {
    body = `${question(data)}<p>Vote for a number on the TV</p>
      <div class="mail-votes">
        ${
          data.entries
            ?.map(
              (text, i) => `<button class="action" data-act="vote" data-value="${i}"
          aria-label="${esc(label(i) + ' ' + text)}" ${i === data.mine ? 'disabled' : ''}>
          ${label(i)}${i === data.mine ? '<small>Yours</small>' : ''}
        </button>`,
            )
            .join('') ?? ''
        }
      </div>`
  }
  screen(root, data, 'cards', body)
}
