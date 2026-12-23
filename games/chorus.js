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

export function create(players, now) {
  return match(players, now, {
    rounds: 5,
    prompts,
    begin(time) {
      const answers = new Map()
      let groups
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
        advance(t) {
          turn.phase = 'reveal'
          turn.until = t + (answers.size ? 11_000 : 4_000)
          const byText = new Map()
          for (const [id, text] of answers) {
            const key = normalise(text)
            if (!byText.has(key)) byText.set(key, { text, ids: [] })
            byText.get(key).ids.push(id)
          }
          groups = [...byText.values()].sort((a, b) => b.ids.length - a.ids.length)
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
