import { esc, serverTime } from './ui.js'

const palette = {
  k: '#161333',
  b: '#375ba7',
  B: '#153c80',
  i: '#8ad6ff',
  w: '#fffefa',
  p: '#e891ff',
  P: '#9954d5',
  v: '#592c9b',
  g: '#ffd525',
  y: '#fff592',
  o: '#e38326',
  r: '#ee2249',
  R: '#a31642',
  s: '#ff8291',
  f: '#ffbb8e',
  t: '#20d196',
  T: '#13887d',
}

// The seven reel symbols share a square cell, with room for an ink outline and shadow.
const symbols = {
  raid: `
..........gg
.........gygg
gg......gyyygg......gg
ygg......gygg......ggg
gygg.....gygg.....gggg
.gygg...gyyygg...gggo
.gyygg.gyyyyygg.ggggo
.gyyggggyyyyyggggggoo
..gyyygggggggggggggo
..gyggggggooggggggoo
..gyggggorsrogggggoo
...ggggorsrrrogggoo
...oogoogrrrgooogoo
...ogygggorrogggggo
...okkkkkkkkkkkkkko
...gyyyyyyyyyyyyygg
...gyyggggggggggggo
...oooooooooooooooo`,
  quiz: `
....ppppppppppppp
..pppppppppppppppPP
.pppPPPPPPPPPPPPPPPP
.ppPPPPwwwwwwwPPPPPv
ppPPPPwwwwwwwwwPPPPvv
pPPPPwwwvvvvvwwwPPPvv
pPPPPwwwvPPPPwwwvPPvv
pPPPPvvvPPPwwwwvvPPvv
pPPPPPPPPPwwwwvvPPPvv
pPPPPPPPPwwwvvPPPPPvv
pPPPPPPPPwwwvPPPPPPvv
pPPPPPPPPvvvPPPPPPvvv
pPPPPPPPPwwwPPPPPPvvv
.PPPPPPPPwwwPPPPPvvv
.vPPPPPPPvvvPPPPvvvv
..vvvvvvvvvvvvvvvvv
....vvvvvvv.vvvvv
.....PPvvv
.....Pvv
.....vv
.....v`,
  cards: `
......tt.....tt
....ttTtt...ttTtt
....tTtTtt.ttTtTt
.....TTTggggTTTT
.....ttogyygott
...ttt..oggo..ttt
wwwwwwwwwwwwwwwwwwwwww
iiwwwwwwwwwwwwwwwwwwii
wwiiwwwwwwwwwwwwwwiiww
wwwwiiwwwwwwwwwwiiwwww
wwwwwwiiwrrrrwiiwwwwww
wwwwwwwwrsrrrrwwwwwwwi
wwwwwwwrssrrrrRwwwwwwi
wwwwwwwrsrrgrrRwwwwwii
wwwwwwiRrrgggrRiwwwwii
wwwwiiwwRrrrrRwwiiwwii
wwiiwwwwwRRRRwwwwwiiii
iiwwwwwwwwwwwiiiiiiiii
iiiiiiiiiiiiiiiiiiiiii`,
  chorus: `
......kkkkkkk
......krsssrrkkkk
......krrrrrrrrrrk
......kRRrrrRkRRk
......kRRRRRRk.ww
.....wwwwwwwwwiww
.....wwwwwwwwwi
......iwwwwwwi
......wwkwwkwii
......wwwwfooooo
......wwkwwkwii
.......iikkwii
.....tttttttttT
..o..TTTtTttTTT....o
o.o.wwwwktTwwi...o.o
.ooowwwwktTwwii.ooo
...iwwwwwtTwwiii
...iwwwwkwwwwiii
...iwwwwwwwwiiii
....iwwwwwiiiii
.....iiiiiiiii`,
  scooter: `
...........kkk
.............kk.ii
..............kiiib
..kkk.......rrrkkib
..kbbkkkkkkRrssssrrr
..kbbbbbbkRrsrrrrrygg
rrRkkkkkkRrrrrrrrrrygg
.RRRBBBBBRRrrrrrrrrRRR
..kkkkkkkkRRRRRRRRRR
.kiiiiiiibkkkkkkkkk
kBkkBkkBkkk....kk
kibBbiBbibk.....kk.....k
.kbbbbbbbk..kkkkkkkkkkk
..kkkkkkk`,
  jump: `
...............rrr
............rrrssrr
...........rRrrrrrr
..........wwwwwwwwww
.........wwkkkgggggg
.........w.kffkkkggk
..........krffkkfff
........krrrrrRkff
.....krrrrrrRRR
...kbbRRRRrrrrr
.kbbbbbbRrrbbRR
kbbbBBB..bbb..RR
kbbBB..kbbb....kff
kBBk..kbb.......ff
kBBk.kk..............yy
kBBkk..............yygo
kkk.............yyggo
kkkk..........yyggo
..kk.......yyggo
..kkk....yyggo
..kkkk.yyggo
...yyyggo
yyyggo
ggo`,
  bob: `
.....kkkkk.....kkkk
....kkwwiik...kwwiik
....kkbbbkg...kbbbkg
....kkkkygy...kkkygy
.yyykBBkffkyyykBBkffk
wggggkkkkygggggkkkkyyy
wiiiiiyyggggggggggggggg
ibbbbbbiiiiiiiiiiiiiiii
ibbbBBBBbbbbbbbbbBBBBBb
.BBBBBBBBBBBBBBBBBBBBB
..kkkkkkkkkkkkkkkkkkk
...kk..kk.....kk..kk
..iiiiiiii...iiiiiiii
..bbbbbbbb...bbbbbbbb`,
}

const cell = 30
const resolution = 4 * cell
function sprite(grid) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = cell
  const c = tile.getContext('2d')
  const rows = grid.trim().split('\n')
  const left = Math.round((cell - Math.max(...rows.map((r) => r.length))) / 2)
  const top = Math.floor((cell - 1 - rows.length) / 2)
  for (const layer of ['shadow', 'outline', 'fill']) {
    rows.forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (pixel === '.') return
        c.fillStyle = layer === 'fill' ? palette[pixel] : layer === 'outline' ? palette.k : '#8db7d0'
        if (layer === 'fill') c.fillRect(left + x, top + y, 1, 1)
        else c.fillRect(left + x - 1, top + y + (layer === 'shadow' ? 0 : -1), 3, 3)
      }),
    )
  }
  return tile
}

const games = Object.keys(symbols)
const tiles = Object.values(symbols).map(sprite)
export function gameIcon(game) {
  return `<img alt="" src="${tiles[games.indexOf(game)].toDataURL()}">`
}

function draw(root, s, nameOf) {
  if (root.firstElementChild?.dataset.draw === String(s.until)) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  root.innerHTML = `<section class="game-draw" data-draw="${s.until}">
    <div class="draw-machine">
      <h1><i></i>Peliarvonta<i></i></h1>
      <div class="draw-case">
        <div class="draw-lever" aria-hidden="true"></div>
        <div class="draw-slots">${s.order
          .map(
            (g, i) => `
          <div class="draw-reel">
            <div class="draw-window"><canvas width="${resolution}" height="${resolution}" aria-hidden="true"></canvas></div>
            <span>0${i + 1}</span><strong>${esc(nameOf(g)).replace(' ', '<br>')}</strong>
          </div>`,
          )
          .join('')}
        </div>
      </div>
      <div class="draw-message" aria-live="polite">Arvotaan pelejä…</div>
    </div>
  </section>`
  const machine = root.firstElementChild
  const reels = Array.from(machine.querySelectorAll('.draw-reel'), (el, i) => {
    const c = el.querySelector('canvas').getContext('2d')
    c.imageSmoothingEnabled = false
    return { el, c, target: games.indexOf(s.order[i]), stop: 1750 + 920 * i }
  })

  // Derive every reel's position from the shared deadline, including on reconnect.
  function frame() {
    if (!machine.isConnected) return
    const elapsed = Math.max(0, serverTime() - s.until + 7000)
    let rolling = false
    for (const { el, c, stop, target } of reels) {
      if (el.classList.contains('settled')) continue
      const t = reduced ? 1 : Math.min(1, elapsed / stop)
      const position = target + (stop / 155) * (1 - t) ** 2
      const index = Math.floor(position)
      const y = Math.round((index - position) * resolution)
      c.clearRect(0, 0, resolution, resolution)
      c.drawImage(tiles[index % tiles.length], 0, y, resolution, resolution)
      if (t < 1) {
        c.drawImage(tiles[(index + 1) % tiles.length], 0, y + resolution, resolution, resolution)
        rolling = true
      } else el.classList.add('settled')
    }
    if (rolling) requestAnimationFrame(frame)
    else {
      machine.classList.add('complete')
      machine.querySelector('.draw-message').textContent = 'Ensimmäisenä · ' + nameOf(s.order[0])
    }
  }
  frame()
}

export { draw as tv, draw as phone }
