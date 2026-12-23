// Editable sprite masters. Coordinates are in local pixel units, with the
// title paths in the original lobby's coordinate system.
import sharp from 'sharp'
import { mkdir, readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
const { assets } = JSON.parse(await readFile(new URL('sprites.json', import.meta.url)))
const lime = '#85fa34',
  gold = '#ffd460',
  white = '#fff',
  black = '#000'
const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
const path = (d, c = 'none', s = 'none', n = 1) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${n}" fill-rule="evenodd"/>`
async function draw(id, art, view, pixel = false) {
  const row = assets.find((r) => r.id === id),
    [w, h] = row.size
  const out = 'public/' + row.file
  await mkdir(dirname(out), { recursive: true })
  const src = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view || '0 0 ' + w + ' ' + h}" preserveAspectRatio="none" shape-rendering="${pixel ? 'crispEdges' : 'geometricPrecision'}">${art}</svg>`
  let img = sharp(Buffer.from(src))
  if (!row.alpha) img = img.removeAlpha()
  await img.png().toFile(out)
}
await draw(
  'title-top',
  path(
    'M105 122L122 104H185L171 125H133L126 132V158L132 164H185L171 186H122L105 168Z M190 104H210V133H239V104H259V186H239V154H210V186H190Z M268 104H324L339 119V140L324 155L343 186H319L300 156H289V186H268Z M289 124V135H316L318 133V126L316 124Z M347 104H368V186H347Z M377 118L391 104H452L436 124H399V133H436L450 148V170L435 186H371L386 164H428V154H390L377 140Z M455 104H527V124H502V186H481V124H455Z M534 104H553L574 130L595 104H613V186H592V146L574 169L554 146V186H534Z M616 186L648 104H670L702 186H680L674 172H644L638 186Z M651 152H667L659 132Z M705 118L719 104H780L764 124H726V133H764L779 149V170L763 186H699L715 164H756V154H718L705 140Z',
    white,
  ),
  '104 103 677 84',
)
await draw(
  'title-bottom',
  path(
    'M108 297V215H183V234H129V247H173V265H129V297Z M195 215H215V271L222 278H247L254 271V215H274V279L257 297H211L195 280Z M286 297V215H306L348 262V215H368V297H349L306 249V297Z M379 215H456V234H427V297H406V234H379Z M468 215H490V297H468Z M503 297V215H524L552 245L580 215H600V297H579V249L552 278L524 249V297Z M614 215H694V234H635V247H682V265H635V278H694V297H614Z',
    'none',
    '#82f702',
    4.5,
  ) +
    path(
      'M750 213H759V230H777V239H759V256H750V239H733V230H750Z M726 250H732V257H739V263H732V270H726V263H719V257H726Z',
      '#82f702',
    ),
  '104 212 677 88',
)
await draw('corner', box(0, 0, 10, 10, lime) + box(22, 0, 106, 4, lime) + box(0, 22, 4, 106, lime))
await draw(
  'field',
  path(
    'M35 143L3 111V37L37 3H374M407 3H715M729 3H811M818 4L853 38V111L819 145H729M714 145H683M670 145H614M600 145H43',
    'none',
    lime,
    6,
  ),
)
await draw('action', path('M43 0H835L856 21V117L813 160H22L0 138V43Z', lime))
await draw(
  'chevron',
  path(
    'M0 0H10V5H16V10H22V15H27V20H32V36H27V41H22V46H16V51H10V56H0V46H5V41H10V36H15V31H20V25H15V20H10V15H5V10H0Z',
    black,
  ),
)
const oct = 'M30 1H70L99 30V70L70 99H30L1 70V30Z'
for (const id of ['stick-base', 'stick-cap', 'action-pad', 'secondary-pad']) {
  const ring = id === 'stick-base' || id === 'secondary-pad'
  let a = path(oct, ring ? '#061107' : lime, lime, 1.3)
  if (id === 'stick-cap') a += box(44, 30, 12, 40, black) + box(30, 44, 40, 12, black)
  if (id === 'stick-base')
    for (let i = 0; i < 4; i++)
      a +=
        '<g transform="rotate(' +
        i * 90 +
        ' 50 50)">' +
        box(48, 0, 4, 10, white) +
        box(25, 0, 4, 8, black) +
        '</g>'
  await draw(id, a, '0 0 100 100')
}
await draw('signal', box(2, 32, 12, 15, white) + box(18, 16, 12, 31, white) + box(34, 1, 12, 46, white))
const sprites = {
  santa: [
    '......rrrrrr....',
    '....rrRRRRRrr...',
    '...rRRRRRRRRrr..',
    '..rRRRrrrrrrrrr.',
    '..rRrwwwwwwwwww.',
    '..rrwWWWWWWWWWWw',
    'wwr.wddddddddddw',
    'WWw.bsssssssssb.',
    'ww..bsBBssBBssb.',
    '....bsBBssBBssb.',
    '....WppsoonpppW.',
    '...wWWWWnnWWWWWw',
    '...wWWWwrrwWWWWw',
    '....wWWWWWWWWWw.',
    '.....wwWWWWWww..',
    '.......wwwww....',
  ],
  elf: [
    '.......gggggg...',
    '.....gGGGggggg..',
    '....gGGGggg.ayy.',
    '...gGGggggg.yyY.',
    '...gGGggggg..yy.',
    '..ggrrrrrrrr....',
    '..rRRRRRrrrRr...',
    '..rrbbbbbbbrrr..',
    'ssbbsddssssbbbss',
    'dssbsBBssBBsbsdd',
    '.dsbsBBssBBsbsd.',
    '..bbsppssppsbb..',
    '..bbssrrrrssbb..',
    '..b.dssrrssd.b..',
    '.....dssssd.....',
    '......dddd......',
  ],
  deer: [
    '..a.a......a.a..',
    '..a.a......a.a..',
    '..aaaa....aaaa..',
    '....aa....aa....',
    '.....abbbba.....',
    'bbbbbbbbbbbbbbbb',
    'bdaabbbbbbbbaadb',
    '.bbbsbbbbbbbsbb.',
    '...bsBBbbBBbs...',
    '...bsBBbbBBbs...',
    '...baarrRraab...',
    '...bWWrrrrWWb...',
    '...bWWwBBwWWb...',
    '....bwwwwwwb....',
    '....rrrrrrRrr...',
    '.....rrr..rrr...',
  ],
}
const palette = {
  r: '#d40f1b',
  R: '#ff3731',
  w: '#c7c4c0',
  W: '#fff9ef',
  d: '#d17f52',
  s: '#ffcb98',
  B: '#160e10',
  o: '#ff9664',
  n: '#ee7243',
  b: '#955630',
  p: '#fa8063',
  g: '#008e40',
  G: '#1ad850',
  a: '#edbb80',
  y: '#ffb913',
  Y: '#fff5af',
}
function pixels(rows, x, y) {
  return rows
    .flatMap((r, i) => [...r].map((c, j) => (c === '.' ? '' : box(x + j, y + i, 1, 1, palette[c]))))
    .join('')
}
for (const [id, rows] of Object.entries(sprites)) {
  await draw(id, pixels(rows, 0, 0), '0 0 16 16', true)
  const c = { santa: '#cb1523', elf: '#00833b', deer: '#92552c' }[id],
    hi = { santa: '#ff4034', elf: '#25bf52', deer: '#bf7c42' }[id]
  for (const step of [false, true]) {
    let body =
      box(6, 14, 8, 8, c) + box(7, 14, 4, 7, hi) + box(6, 19, 8, 1, '#29151e') + box(9, 19, 2, 1, gold)
    for (const side of [0, 1]) {
      const x = side ? 14 : 4,
        y = step ? (side ? 14 : 17) : 16
      body += box(x, y, 2, 4, c) + box(x, y + 3, 2, 1, white) + box(x, y + 4, 2, 1, '#ffc386')
      body += box(side ? 11 : 6, 22, 3, 2, c) + box(side ? 11 : 5, step && side ? 23 : 24, 4, 1, '#130d13')
    }
    await draw(id + '-' + (step ? 'step' : 'idle'), body + pixels(rows, 2, 1), '0 0 20 25', true)
  }
}
let seed = 31
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function fir(snow) {
  const green = [
    '#00190b',
    '#002710',
    '#003516',
    '#00451d',
    '#005c22',
    '#007728',
    '#149629',
    '#32c432',
    '#69ed39',
    '#a6ff70',
    '#e9ffb8',
  ]
  let a = box(19, 45, 7, 13, '#281307') + box(19, 46, 2, 12, '#44220e') + box(24, 46, 2, 12, '#130d07')
  for (const [top, h, r] of [
    [26, 25, 22],
    [16, 21, 17],
    [8, 16, 13],
    [0, 14, 9],
  ]) {
    for (let i = 0; i < h; i++) {
      const radius = Math.min(r, Math.round((i / (h - 3)) ** 1.3 * r))
      for (let x = -radius; x <= radius; x++) {
        const d = Math.abs(x)
        const bottom = h - 1 - Math.floor((d / r) * 2) - Math.floor((Math.sin(x * 0.55) + 1) * 0.96)
        if (i > bottom) continue
        const edge = d >= radius - 1,
          ridge = (d - i * 0.65 + 55) % 6
        let v = (edge ? (x < 0 ? 8 : 6) : ridge < 1.9 ? (x < 0 ? 6 : 4) : 3) + Math.floor(rnd() * 3) - 1
        if (i > bottom - 2 && !edge) v -= 2
        if (i === bottom - 2 && d > 2) v += x < 0 ? 3 : 2
        if (i === bottom - 3 && x < 0) v += 1
        if (i < 3 && top > 0) v -= 2
        const col = green[Math.min(10, Math.max(0, v))]
        const bright = snow && edge && i < bottom
        a += box(22 + x, top + i, 1, 1, bright ? '#defaff' : col)
        a += box(22 + x, top + i, 0.1, 1, bright ? '#fff' : green[Math.min(10, Math.max(0, v + 2))])
        if (edge || rnd() < 0.17)
          a += box(22 + x, top + i, 1, 0.13, bright ? '#fff' : green[Math.min(10, Math.max(0, v + 2))])
      }
    }
  }
  return a
}
await draw('fir', fir(false), '0 0 45 58', true)
await draw('pine', fir(true), '0 0 45 58', true)
await draw(
  'halo',
  '<defs><radialGradient id="a"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient></defs>' +
    box(1, 1, 126, 126, 'url(#a)'),
)
let star = ''
for (let i = 0; i < 5; i++) {
  star +=
    '<g transform="rotate(' +
    i * 72 +
    ' 12 13)">' +
    path('M12 13L9 9V6H10V3H11V0H12Z', '#fffce4') +
    path('M12 0H13V3H14V6H15V9L12 13Z', i === 2 || i === 3 ? '#ffa315' : '#ffce58') +
    '</g>'
}
await draw(
  'star',
  path('M12 7L18 11L16 18H8L6 11Z', gold) + star + box(11, 11, 2, 3, white),
  '0 0 24 24',
  true,
)
await draw(
  'bauble',
  box(4, 0, 4, 4, gold) +
    box(2, 3, 8, 11, '#810010') +
    box(0, 5, 12, 7, '#b90911') +
    box(1, 5, 10, 5, '#ee0d16') +
    box(3, 10, 5, 2, '#de040a') +
    box(6, 4, 3, 2, '#ff7651') +
    box(2, 3, 7, 5, '#ff3821') +
    box(3, 4, 2, 2, white) +
    box(2, 6, 1, 1, white),
  '0 0 12 14',
  true,
)
for (const id of ['parcel-small', 'parcel-wide', 'parcel-tall', 'beacon']) {
  const ribbon = id === 'parcel-small' ? '#ffebaa' : '#ffc333'
  const wrap =
    box(1, 7, 19, 12, '#a3000e') +
    box(1, 7, 13, 12, '#df0010') +
    box(0, 5, 21, 4, '#83000d') +
    box(0, 5, 14, 3, '#ff1920') +
    box(6, 5, 2, 14, ribbon) +
    box(16, 5, 1.5, 14, '#dc921d')
  const bow =
    path('M0 5L6 3H21L14 5Z', '#f74622') +
    path('M6 5L11 3H13L8 5Z M6 3H8L15 5H13Z', ribbon) +
    path('M4 1H5V0H8V1H9V2H10V3H11V2H12V1H13V0H16V1H17V3H13V4H7V3H4Z', '#b5000a') +
    path('M4 1H5V0H8V1H9V2H10V3H8V2H7V1H5V2H4Z M11 3V2H12V1H13V0H16V1H14V2H13V3Z', '#ff392c') +
    box(9, 3, 3, 1, '#ff2310')
  await draw(
    id,
    wrap +
      (id === 'beacon' ? box(0, 1, 21, 5, gold) + box(2, 2, 17, 3, '#290d09') + box(1, 0, 7, 2, white) : bow),
    '0 0 21 19',
    true,
  )
}
for (const ice of [true, false]) {
  let tile = box(0, 0, 256, 256, ice ? '#175364' : '#163546')
  for (let i = 0; i < 56; i++) {
    const x = Math.floor(rnd() * 58) * 4,
      y = Math.floor(rnd() * 59) * 4
    if (ice) tile += path('M' + x + ' ' + y + 'h8l14 12h-4Z', '#226676')
    else tile += box(x, y, 4, 4, '#214659')
  }
  await draw(ice ? 'ice-tile' : 'snow-tile', tile)
  await draw(
    ice ? 'floe' : 'rock',
    path('M0 11V6H2V3H5V2H15V4H18V6H20V12H3V11Z', ice ? '#408daa' : '#293d53') +
      box(2, 4, 9, 6, ice ? '#94ddfb' : '#456588') +
      box(4, 1, 12, 4, '#abdfea') +
      box(6, 0, 8, 3, white) +
      box(2, 3, 6, 3, white),
    '0 0 20 12',
  )
}
await draw(
  'podium',
  path('M0 4L3 1H29L32 4V17H0Z', '#003d23') +
    path('M0 4L3 1H29L32 4V5H0Z', lime) +
    box(1, 6, 30, 1, '#0e6732') +
    box(29, 7, 3, 10, '#002616'),
  '0 0 32 18',
)
