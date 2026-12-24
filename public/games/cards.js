import { esc } from '../ui.js'
import { pending, board, screen, question, locked, reveal } from './social.js'

const label = (i) => String(i + 1).padStart(2, '0')
const votes = (n) => (n === 1 ? '1 ääni' : n + ' ääntä')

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
            ? `<span>${votes(entry.votes)}${entry.mutual ? ' · Pari!' : ''}</span>
          <strong>+${entry.points}</strong>`
            : ''
        }
      </div>
      <p>${esc(showing ? entry.text : entry)}</p>
      ${
        showing
          ? `<div class="mail-author" style="color:${player?.color ?? 'var(--gold)'}">
        ${player ? esc(player.id + ' ' + player.name) : 'Postitonttu'}</div>`
          : ''
      }
    </div>`
  })
  const title = showing ? 'POSTI AVATTU' : 'ÄÄNESTÄ HAUSKINTA'
  const hint = showing
    ? 'Jokainen ääni tuo 80 p · Jos äänestitte toisianne, saatte kumpikin 40 lisäpistettä.'
    : votes(data.count) + ' · Valitse numero puhelimella'
  board(root, data, title, tiles, hint)
}

export function phone(root, { data }) {
  let body
  if (data.phase === 'reveal') {
    body = reveal(data, votes(data.votes) + (data.mutual ? ' · Paribonus +40' : ''))
  } else if (data.phase === 'play') {
    body = data.reply
      ? locked('Vastaus lähetetty', data.reply)
      : `
      ${question(data)}
      <p>Napauta hauskinta korttia</p>
      <div class="mail-hand">
        ${data.hand?.map((text, i) => `<button data-act="play" data-value="${i}">${esc(text)}</button>`).join('') ?? ''}
      </div>`
  } else if (data.voted >= 0) {
    body = locked('Ääni annettu · ' + label(data.voted), data.entries[data.voted])
  } else if (data.entries?.length === 1 && data.mine === 0) {
    body = locked('Vain sinä vastasit')
  } else {
    body = `${question(data)}<p>Katso kortit TV:stä ja napauta suosikkisi numeroa.</p>
      <div class="mail-votes">
        ${
          data.entries
            ?.map(
              (text, i) => `<button class="action" data-act="vote" data-value="${i}"
          aria-label="${esc(label(i) + ' ' + text)}" ${i === data.mine ? 'disabled' : ''}>
          ${label(i)}${i === data.mine ? '<small>Oma</small>' : ''}
        </button>`,
            )
            .join('') ?? ''
        }
      </div>`
  }
  screen(root, data, 'cards', body)
}
