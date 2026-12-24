import { match } from './social.js'

const prompts = [
  'Name a food you’d steal from the Christmas table at midnight.',
  'Name something people forget to pack for the cabin.',
  'What animal would be the worst substitute for a reindeer?',
  'Name something that should never go in the sauna.',
  'What is the first thing you buy after winning the lottery?',
  'Name the worst Christmas gift to get from your partner.',
  'What drink should the host never run out of?',
  'Which country would Santa visit on holiday?',
  'Name a food that tastes better the morning after.',
  'Name something you wish your phone could do for you.',
  'Name the first thing you’d save from a melting snowman.',
  'What colour should Santa wear if red is banned?',
  'What’s a bad place to bump into your ex?',
  'Name a gift that’s impossible to wrap neatly.',
  'What would be a terrible flavour for glögi?',
  'Name the first sign that a party is over.',
  'What sport would the elves win at the Olympics?',
  'Name a good excuse for arriving two hours late.',
  'What’s the hardest thing to do wearing mittens?',
  'What would you bring to a deserted island?',
  'Name a sound that ruins a romantic moment.',
  'What do you pretend to understand at family dinners?',
  'Name the worst thing to find in your stocking.',
  'Name something people always take from a hotel room.',
  'What is the most overrated Christmas tradition?',
  'What is the best thing about winter in Finland?',
  'Name a city famous for its nightlife.',
  'Name a song everyone knows the chorus to.',
  'What’s the first thing you’d teach a pet reindeer?',
  'Name something that breaks just before the guests arrive.',
]

function normalise(text) {
  return text.toLocaleLowerCase('fi-FI').replace(/[^\p{L}\p{M}\p{N}]/gu, '')
}

// Keep the original variants intact so the judge can undo a merge, even
// after reloading the TV. Only reveal player identities once scoring is final.
function ballot(answers) {
  const byText = new Map()
  for (const [id, text] of answers) {
    const key = normalise(text)
    if (!byText.has(key)) byText.set(key, { text, ids: [] })
    byText.get(key).ids.push(id)
  }
  const variants = [...byText.values()].sort((a, b) => a.text.localeCompare(b.text, 'fi'))
  const history = []
  let labels = variants.map((_, i) => i)
  let revision = 0
  return {
    review: variants.length > 1,
    view() {
      return {
        choices: variants.map(({ text, ids }, i) => ({ text, count: ids.length, group: labels[i] })),
        undo: history.length > 0,
        revision,
      }
    },
    edit(msg) {
      if (msg.revision !== revision) return
      if (msg.op === 'undo' && history.length) {
        labels = history.pop()
      } else if (msg.op === 'merge' && Array.isArray(msg.groups)) {
        const selected = new Set(msg.groups)
        if (selected.size < 2 || msg.groups.some((g) => !labels.includes(g))) return
        history.push(labels)
        const first = Math.min(...selected)
        labels = labels.map((g) => (selected.has(g) ? first : g))
      } else return
      revision++
    },
    results() {
      // Use the most popular spelling as the group's title.
      return [...new Set(labels)]
        .map((label) => {
          const members = variants
            .filter((_, i) => labels[i] === label)
            .sort((a, b) => b.ids.length - a.ids.length)
          return { text: members[0].text, ids: members.flatMap((m) => m.ids) }
        })
        .sort((a, b) => b.ids.length - a.ids.length)
    },
  }
}

export function create(players, now) {
  return match(players, now, {
    rounds: 5,
    prompts,
    begin(time) {
      const answers = new Map()
      let votes, groups
      const turn = {
        phase: 'write',
        until: time + 30_000,
        points: {},
        submit(id, value) {
          if (answers.has(id) || value.length > 24) return
          const text = value
            .normalize('NFC')
            .replace(/[\p{Cc}\p{Cf}]/gu, '')
            .trim()
            .replace(/\s+/gu, ' ')
          if (/[\p{L}\p{N}]/u.test(text)) answers.set(id, text)
        },
        complete(active) {
          return turn.phase === 'write' && active.every((p) => answers.has(p.id))
        },
        judge(msg) {
          votes.edit(msg)
        },
        advance(t) {
          if (turn.phase === 'write') {
            votes = ballot(answers)
            if (votes.review) {
              turn.phase = 'judge'
              turn.until = null
              return
            }
          }
          turn.phase = 'reveal'
          turn.until = t + (answers.size ? 11_000 : 4_000)
          groups = votes.results()
          for (const group of groups) {
            const size = group.ids.length
            group.points =
              size < 2 ? 0 : size === players.length ? 150 : size === groups[0].ids.length ? 100 : 40
            for (const id of group.ids) turn.points[id] = group.points
          }
        },
        view(id) {
          if (turn.phase === 'reveal') return { groups }
          if (id !== null) return { reply: answers.get(id) }
          if (turn.phase === 'judge') return votes.view()
          return { count: answers.size, seats: players.map((p) => p.id) }
        },
        personal(id) {
          return {
            reply: answers.get(id),
            matches: groups.find((g) => g.ids.includes(id))?.ids.length ?? 0,
          }
        },
      }
      return turn
    },
  })
}
