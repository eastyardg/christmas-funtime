import { match, shuffle } from './social.js'
import { cardPrompts as prompts, cardReplies as replies } from './wordlists.js'

export function create(players, now) {
  const posted = new Set()
  return match(players, now, {
    rounds: 4,
    prompts,
    begin(time) {
      const deck = shuffle(replies.filter((text) => !posted.has(text)))
      const hands = new Map(players.map((p) => [p.id, deck.splice(0, 4)]))
      const plays = new Map()
      const votes = new Map()
      let entries
      const turn = {
        phase: 'play',
        until: time + 28_000,
        points: {},
        submit(id, value) {
          if (!/^([0-9]|1[01])$/.test(value)) return
          const i = Number(value)
          if (turn.phase === 'play') {
            if (!plays.has(id) && hands.get(id)[i]) plays.set(id, hands.get(id)[i])
          } else if (!votes.has(id) && entries[i] && entries[i].id !== id) {
            votes.set(id, entries[i].id)
          }
        },
        complete(active) {
          if (turn.phase === 'play') return active.every((p) => plays.has(p.id))
          return (
            turn.phase === 'vote' &&
            active.every((p) => votes.has(p.id) || !entries.some((e) => e.id !== p.id))
          )
        },
        advance(t) {
          if (turn.phase === 'play') {
            if (players.length === 1 && plays.size) {
              plays.set('elf', deck.pop())
              votes.set('elf', players[0].id)
            }
            entries = shuffle([...plays].map(([id, text]) => ({ id, text })))
            entries.forEach((e) => posted.add(e.text))
            if (entries.length) {
              turn.phase = 'vote'
              turn.until = t + 26_000
              return
            }
          }
          turn.phase = 'reveal'
          turn.until = t + (entries.length ? 11_000 : 4_000)
          for (const entry of entries) {
            entry.votes = [...votes.values()].filter((id) => id === entry.id).length
            entry.mutual = votes.has(entry.id) && votes.get(votes.get(entry.id)) === entry.id
            entry.points = turn.points[entry.id] = 80 * entry.votes + (entry.mutual ? 40 : 0)
          }
        },
        view(id) {
          if (turn.phase === 'play') {
            if (id === null) return { count: plays.size, seats: players.map((p) => p.id) }
            return plays.has(id) ? { reply: plays.get(id) } : { hand: hands.get(id) }
          }
          if (turn.phase === 'vote') {
            const texts = entries.map((e) => e.text)
            if (id === null) {
              return { entries: texts, count: votes.size - Number(votes.has('elf')) }
            }
            return {
              entries: texts,
              mine: entries.findIndex((e) => e.id === id),
              voted: entries.findIndex((e) => e.id === votes.get(id)),
            }
          }
          return { entries }
        },
        personal(id) {
          const entry = entries.find((e) => e.id === id)
          return { reply: entry?.text, votes: entry?.votes ?? 0, mutual: !!entry?.mutual }
        },
      }
      return turn
    },
  })
}
