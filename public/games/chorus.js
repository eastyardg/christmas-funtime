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
    const label = index < 0 ? '' : 'Ryhmä ' + String.fromCharCode(65 + index)
    return `<button class="post-tile judge-tile" style="--group:${groupColors[index] ?? 'var(--ice)'}"
        data-group="${group}" aria-pressed="false" ${post ? '' : 'disabled'}>
      <span><i></i>${label}<b>×${count}</b></span>
      <p dir="auto">${esc(text)}</p>
    </button>`
  })
  board(root, data, 'Vastausten arviointi', tiles, 'Pelinvetäjä yhdistelee vastauksia')
  root.firstElementChild.dataset.ballot = key
  if (!post) return
  const bar = root.querySelector('.post-hint')
  bar.classList.add('judge-bar')
  const prompt = 'Yhdistä samat vastaukset tai pisteytä heti'
  bar.innerHTML = `<span>${prompt}</span>
    <button class="outline" disabled>YHDISTÄ</button>
    <button class="outline" ${data.undo ? '' : 'disabled'}>KUMOA</button>
    <button class="action">PISTEYTÄ</button>`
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
          ? 'Valitse toinen vastaus tai poista valinta'
          : 'Yhdistä valitut vastaukset ryhmäksi'
        : prompt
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
        <span>${ids.length === 1 ? 'Yksin' : ids.length + ' vastausta'}</span>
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
  const heading = high === 150 ? 'KAIKKI SAMAA MIELTÄ!' : high ? 'SAMA SÄVEL' : 'KAIKKI ERI MIELTÄ'
  board(
    root,
    data,
    heading,
    tiles,
    'Yksin 0 p · Suurin ryhmä 100 p · Muut ryhmät 40 p · Kaikki yhdessä 150 p',
  )
}

export function phone(root, { data }) {
  if (data.spectator) return screen(root, data, 'chorus', '')
  if (data.phase === 'judge')
    return screen(root, data, 'chorus', locked('Pelinvetäjä arvioi vastauksia', data.reply))
  if (data.phase === 'reveal') {
    const summary = data.matches > 1 ? data.matches + ' samaa vastausta' : 'Vain sinä vastasit näin'
    return screen(root, data, 'chorus', reveal(data, summary))
  }
  if (data.reply) return screen(root, data, 'chorus', locked('Vastaus lähetetty', data.reply))
  // Connection and roster changes can arrive while a player is typing.
  if (root.querySelector('form[data-turn="' + data.until + '"]')) return
  screen(
    root,
    data,
    'chorus',
    `
    ${question(data)}
    <p>Arvaa suosituin vastaus</p>
    <form class="choir-write" data-turn="${data.until}">
      <input aria-label="Vastauksesi" maxlength="24" placeholder="Vastauksesi"
        enterkeyhint="send" autocomplete="off" required>
      <button class="action" type="submit">LUKITSE</button>
    </form>
    <small>Enintään 24 merkkiä. Välilyöntejä, välimerkkejä ja kirjainkokoa ei huomioida.</small>`,
  )
  const form = root.querySelector('form')
  const input = form.querySelector('input')
  input.oninput = () => input.setCustomValidity('')
  form.onsubmit = (event) => {
    event.preventDefault()
    if (!/[\p{L}\p{N}]/u.test(input.value)) {
      input.setCustomValidity('Kirjoita vähintään yksi kirjain tai numero.')
      input.reportValidity()
      return
    }
    input.blur()
    send('write', { value: input.value })
  }
}
