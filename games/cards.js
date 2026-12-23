import { match, shuffle } from './social.js'

const prompts = [
  'I knew the office Christmas party had gone too far when I saw ___.',
  'The sauna has a new rule after last year’s incident with ___.',
  'The only thing standing between us and a peaceful Christmas is ___.',
  'The airport found ___ in Santa’s hand luggage.',
  'I would trade my entire inheritance for ___.',
  'Forget mistletoe. Nothing says romance like ___.',
  'Lapland’s worst souvenir shop just sold out of ___.',
  'Please stop bringing ___ to the office Christmas party.',
  'Our neighbour called the police to report ___.',
  'All I remember about New Year’s Eve is ___.',
  'The secret to a happy Finnish marriage is ___.',
  'The note on the fridge says we’re out of ___.',
  'Auntie’s annual Christmas speech took a dark turn at the mention of ___.',
  'Nobody expected the church choir to come out in favour of ___.',
  'After three glasses of glögi I confessed my love for ___.',
  'This year the president’s Christmas message was interrupted by ___.',
]

// Enough for four private options each at twelve seats, with all previously
// posted replies removed before dealing a new round.
const replies = [
  'a sauna towel held together by hope',
  'a very personal snow angel',
  'the last functioning brain cell in Espoo',
  'a reindeer with a gambling problem',
  'handcuffs lined with festive tinsel',
  'three metres of suspiciously warm sausage',
  'the ghost of Nokia’s share price',
  'a tax refund paid entirely in butter',
  'an inflatable date for the company party',
  'a seductive PowerPoint about recycling',
  'someone else’s teeth in the rice pudding',
  'a mother-in-law with admin privileges',
  'a live lobster in a tiny wool jumper',
  'a private audience with the gravy boat',
  'an apology tour of every pub in Turku',
  'a tasteful nude calendar of local mayors',
  'the full contents of Dad’s deleted folder',
  'two Catholics and a leaf blower',
  'a divorce sponsored by IKEA',
  'the emergency salmiakki supply',
  'a suspicious bulge in Santa’s sack',
  'a Viking funeral for a frozen pizza',
  'a Tinder date with a mall Santa',
  'the smell of defeat and boiled potatoes',
  'a ham so dry it qualifies as firewood',
  'a sexy little number on the accordion',
  'a drunken proposal at a petrol station',
  'a lap dance from the tax office',
  'six kilos of weaponised gingerbread',
  'a very loud safe word',
  'a hot tub full of cold fish',
  'a moose in a reflective thong',
  'a 40-minute voice note from Mum',
  'a night of passion in a snowplough',
  'a silent disco at the funeral home',
  'a small but determined fart',
  'a festive little identity crisis',
  'a restrained amount of public nudity',
  'two Finns making sustained eye contact',
  'a loyalty card for the police station',
  'a mullet you could land a helicopter on',
  'a very physical argument over Monopoly',
  'a bicycle seat with a secret past',
  'a letter of complaint from the neighbours',
  'a bachelor party on the Stockholm ferry',
  'a cinnamon bun the size of a toilet seat',
  'an inappropriate amount of whipped cream',
  'the last sober man in Rovaniemi',
  'a five-star review from my ex',
  'a slow striptease in thermal underwear',
  'a seductive whisper from the parking meter',
  'a small fortune in bottle deposits',
  'a wedding ring inside a meatball',
  'a signed photograph of my own backside',
  'someone shouting “harder!” at the snow',
  'a retirement plan based on scratch cards',
  'an HR meeting in the hot tub',
  'a legally binding pinky promise',
  'an extremely flexible yoga instructor',
  'a life-size wax model of the landlord',
  'a midlife crisis on cross-country skis',
  'a can of beer wrapped as a baby',
  'a dangerously attractive dental hygienist',
  'the family group chat on a giant screen',
  'a loud moan from the advent calendar',
  'a romantic weekend in a roundabout',
  'an emotional support potato',
  'a bouncer at the kids’ table',
  'a surprise inspection of my underwear',
  'a karaoke duet with a traffic cone',
  'an unlicensed back massage',
  'a 3 AM kebab with extra regrets',
  'freeze-dried marriage counselling',
  'a ban on bottomless brunch',
  'a love triangle in the ski lift',
  'an elf with a restraining order',
  'a national shortage of common sense',
  'a fluorescent green mankini',
  'a frozen tongue and a warm apology',
  'a one-way ticket to the naughty list',
  'a very firm handshake under the table',
  'an entire weekend without trousers',
  'a suspiciously cheap tattoo',
  'a gingerbread man with a six-pack',
  'a fogged-up car behind the church',
  'a sheep with excellent legal advice',
  'a cinnamon-scented walk of shame',
  'a hand-knitted beer helmet',
  'a proposal written in yellow snow',
  'the village idiot’s podcast',
  'an unholy amount of garlic sauce',
  'a romantic encounter with a hedge',
  'a Christmas miracle in the back seat',
  'a dangerous game of musical laps',
  'a 12-step programme for cheese lovers',
  'my grandmother’s second secret family',
]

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
