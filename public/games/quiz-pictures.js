// The same small vector scenes are rendered locally on the TV and phones.
// Only the server knows which answer goes with a scene.
import { esc } from '../ui.js'

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

function kitchen() {
  return `<defs>
    <pattern id="cloth" width="32" height="32" patternUnits="userSpaceOnUse">
      <rect width="32" height="32" fill="#961f38"/>
      <path d="M0 8H32M8 0V32" stroke="#fd6970" stroke-opacity=".38" stroke-width="14"/>
      <path d="M0 23H32M23 0V32" stroke="#ffcc96" stroke-width="2"/>
    </pattern>
    <pattern id="wood" width="280" height="42" patternUnits="userSpaceOnUse">
      <rect width="280" height="42" fill="#f3bd76"/>
      <path d="M0 2H280M18 10H124M174 31H250M80 21h82" stroke="#e5a564" stroke-width="3"/>
      <path d="M12 30H52M182 11h65" stroke="#ffda91" stroke-width="4"/>
    </pattern>
  </defs>
  <rect width="480" height="288" fill="url(#cloth)"/>
  <rect x="28" y="33" width="424" height="239" rx="27" fill="#692c2f"/>
  <rect x="28" y="21" width="424" height="239" rx="27" fill="url(#wood)" stroke="#ffdc99" stroke-width="5"/>
  <rect x="40" y="33" width="400" height="215" rx="19" fill="none" stroke="#c67042" stroke-width="4"/>
  <g stroke="#452239" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <g transform="translate(126 160) rotate(-17)">
      <path fill="#69853a" d="M-9-24L-21-84L-15-111L-1-83L5-29M6-36L20-73L16-97L39-106L51-95L42-72L23-65Z"/>
      <path fill="#65ae4a" d="M-17-44L-34-72L-53-81L-52-102L-37-107L-23-97L-20-77L-1-44Z"/>
      <path d="M-10-38L-32-82M12-44L32-87M2-46L-9-95" stroke="#98244a" stroke-width="8"/>
      <path fill="#a91851" d="M-59-8Q-55-53 0-46Q51-53 59-10Q65 26 15 48L4 57L1 71L-7 52Q-60 34-59-8Z"/>
      <path fill="#df3366" stroke="none" d="M-55-10Q-49-51 0-42Q44-49 51-16Q48 12 0 16Q-42 17-55-10"/>
      <path d="M-40-18Q-32-32-16-30" stroke="#ff9e9a" stroke-width="8"/>
      <path d="M-33 10h13M10 26h15M-3-39h12" stroke="#791444"/>
    </g>
    <g transform="translate(262 112) rotate(24)">
      <path fill="#42984e" d="M-11 0L-8-28L-41-47L-34-63L-16-61L-7-45L-10-81L10-83L16-53L10-40L38-68L55-51L50-39L17-27L13 0Z"/>
      <path fill="#e85720" d="M-32 4Q-35-16 0-16T32 4L14 119L4 143Q0 153-5 143L-19 90Z"/>
      <path d="M-27 4Q-23-14 8-12L15-1L-2 129Z" fill="#ff9932" stroke="none"/>
      <path d="M-24 13H-8M13 31H26M-20 62H-6M5 88H16M-10 110H-5" stroke="#9e3b26" stroke-width="4"/>
      <path d="M-11-3H0M-13 30V42" stroke="#ffdc69" stroke-width="7"/>
    </g>
    <g transform="translate(367 103)">
      <path fill="#e68739" d="M-17 42L0 56L14 41M-50 7Q-50-19-20-32L-4-46L-8-61L5-51L18-57L13-39L26-28Q54-16 50 12Q46 48 0 47Q-47 48-50 7Z"/>
      <path d="M-42 7Q-41-18-8-35L6-38Q37-17 33 9Q29 36 0 36Q-39 36-42 7" fill="#ffd46a" stroke="none"/>
      <path d="M-4-35Q-35-6-15 28M6-33Q28-4 12 31" fill="none" stroke="#c77032" stroke-width="4"/>
      <path d="M-31-5L-34 6" stroke="#fffacc" stroke-width="7"/>
    </g>
    <g transform="translate(344 200) rotate(-13)">
      <path d="M-52-26Q-12-10 43-25Q76-37 79-6Q82 20 40 27Q-14 38-64 18Q-85 10-78-11Q-74-29-52-26Z" fill="#416928"/>
      <path d="M-55-20Q-11-3 45-19Q74-26 72-7Q56 11 4 13Q-54 15-74-7Z" stroke="none" fill="#8db335"/>
      <path d="M-59-10L-32-3M35-6L53-10" stroke="#d7ed6d" stroke-width="6"/>
      <path d="M-55 6h2M-18 17h2M7-5h2M33 15h2M59 3h2" stroke="#2b5128" stroke-width="6"/>
    </g>
  </g>`
}

function town() {
  return `<defs>
    <pattern id="bricks" width="90" height="50" patternUnits="userSpaceOnUse">
      <rect width="90" height="50" fill="#ffd19e"/>
      <path d="M0 2H90V21H0ZM2 27H43V46H2ZM48 27H88V46H48Z" fill="#a94432"/>
      <path d="M0 2H90V17H0ZM2 27H43V42H2ZM48 27H88V42H48Z" fill="#e66941"/>
      <path d="M43 0V23" stroke="#ffd19e" stroke-width="5"/>
      <path d="M5 6H33M54 31H76" stroke="#ff9460" stroke-width="4"/>
    </pattern>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#487ecd"/><stop offset=".43" stop-color="#ffcf8e"/><stop offset="1" stop-color="#b9e8ff"/>
    </linearGradient>
    <clipPath id="banks"><rect x="266" y="28" width="200" height="232" rx="14"/></clipPath>
  </defs>
  <rect width="480" height="288" fill="#0c2036"/>
  <rect x="14" y="28" width="200" height="232" rx="14" fill="#bce9fc"/>
  <path d="M14 207H214V244Q214 260 198 260H30Q14 260 14 244" fill="#eefaff"/>
  <path d="M27 67H200V220H27Z" fill="url(#bricks)" stroke="#5d3544" stroke-width="5"/>
  <path d="M25 67L36 54H93L107 59H180L193 54L203 62V74H184V81H154V73H68V79H48V73H25Z" fill="#fff" stroke="#5d3544" stroke-width="4"/>
  <path d="M24 223H204" stroke="#748eb7" stroke-width="5"/>
  <path d="M221 144H259M240 125V163" stroke="#ffda61" stroke-width="11"/>
  <g clip-path="url(#banks)">
    <rect x="266" y="28" width="200" height="232" fill="url(#sky)"/>
    <circle cx="392" cy="85" r="22" fill="#fff9cd"/>
    <path d="M266 126L316 76L336 90L350 87L391 125L440 85L471 108V149H266Z" fill="#777eb6"/>
    <path d="M295 97L316 76L336 90L350 87L368 105L339 96L325 102L318 95Z" fill="#fff"/>
    <path d="M266 107L354 130L466 116V260H266Z" fill="#f1fbff"/>
    <path d="M367 131Q430 139 355 153C249 173 471 179 363 207L254 250V279H385Q534 209 412 179Q322 158 386 149Q427 135 367 131Z" fill="#1672b9"/>
    <path d="M373 132Q427 139 349 157C294 173 469 178 359 213L270 250M421 226Q469 198 393 184" stroke="#52dce7" stroke-width="8" fill="none"/>
    <path d="M311 248h34M382 222h22M356 170h15M357 159h12" stroke="#ebffff" stroke-width="4"/>
    ${[278, 298, 321, 426, 454, 465, 284, 446]
      .map(
        (
          x,
          i,
        ) => `<g transform="translate(${x} ${[138, 147, 133, 145, 126, 150, 214, 178][i]}) scale(${[1, 0.64, 0.48, 0.7, 0.85, 1.1, 1.65, 0.95][i]})">
      <path d="M0 0V-26" stroke="#544060" stroke-width="6"/>
      <path d="M0-70L-16-42H-10L-22-23H-15L-27-6H27L15-23H22L10-42H16Z" fill="#11615f"/>
      <path d="M0-71L-11-50H9ZM-12-39L-18-30L4-34Z" fill="#effaff"/>
    </g>`,
      )
      .join('')}
  </g>`
}

function laundry() {
  const motifs = [
    '<path d="M0 16L4 25L14 26L6 33L9 43L0 37L-9 43L-6 33L-14 26L-4 25Z"/>',
    '<path d="M-20 18H20V25H-20ZM-20 35H20V42H-20Z"/>',
    '<path d="M0 14L14 29L0 45L-14 29Z"/>',
    '<circle cx="-9" cy="22" r="5"/><circle cx="8" cy="22" r="5"/><circle cy="36" r="5"/>',
    '<path d="M0 43L-15 28V21L-9 16H-4L0 21L4 16H9L15 21V28Z"/>',
  ]
  const colors = ['#e9364b', '#068268', '#3769d4', '#ffa61d', '#e9364b']
  return `<defs>
    <pattern id="plank" width="180" height="48" patternUnits="userSpaceOnUse">
      <rect width="180" height="48" fill="#582c3b"/>
      <path d="M0 2H180M40 11H140M12 38H68" stroke="#723748" stroke-width="4"/>
      <path d="M0 46H180" stroke="#341f35" stroke-width="5"/>
    </pattern>
  </defs>
  <rect width="480" height="288" fill="url(#plank)"/>
  ${repeat(2, (row) => `<path d="M-5 ${22 + row * 134}q245 34 490 0" fill="none" stroke="#efb66b" stroke-width="5"/>`)}
  ${[0, 1, 2, 3, 1, 4, 3, 0]
    .map(
      (
        type,
        i,
      ) => `<g transform="translate(${84 + (i % 4) * 112} ${(i < 4 ? 34 : 168) + ([1, 2].includes(i % 4) ? 6 : 0)})">
    <path d="M-20 6H20V66Q20 88 0 88H-42Q-62 88-62 72T-42 56H-20Z" fill="${colors[type]}" stroke="#1b172c" stroke-width="6" stroke-linejoin="round"/>
    <path d="M-19 15H-11V57Q-11 64-20 64H-37V59H-17Z" fill="white" opacity=".23"/>
    <g fill="#fff7d1">
      ${motifs[type]}
      <path d="M-43 59V85Q-59 85-59 72T-43 59M17 59V68Q17 85-2 85V77Q-2 59 17 59"/>
      <rect x="-24" y="-3" width="48" height="17" rx="4" stroke="#1b172c" stroke-width="4"/>
    </g>
    <rect x="-5" y="-19" width="11" height="26" rx="2" fill="#ffc773" stroke="#613328" stroke-width="3"/>
  </g>`,
    )
    .join('')}`
}

const scenes = { kitchen, town, laundry }

export function illustration({ id, alt, file }) {
  if (file) return `<img class="q-picture q-photo" src="/assets/quiz/${esc(file)}" alt="${esc(alt)}">`
  return `<svg class="q-picture" role="img" aria-label="${esc(alt)}" viewBox="0 0 480 288">${scenes[id]()}</svg>`
}
