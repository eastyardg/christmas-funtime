export const frame = '<div aria-hidden="true" class="frame"><i></i><i></i><i></i><i></i></div>'
export const title =
  '<div class="logo" role="img" aria-label="Christmas Funtime"><img src="/assets/ui/title-top.png" alt=""><img src="/assets/ui/title-bottom.png" alt=""></div>'
export const chevrons = '<i aria-hidden="true" class="chevrons"></i>'
export function tree() {
  const asset = (name, x, y, w, h) =>
    `<img class="${name}" style="left:${x / 6.6}%;top:${y / 8.04}%;width:${w / 6.6}%;height:${h / 8.04}%" alt="" src="/assets/lobby/${name}.png">`
  let lights = ''
  const strands = [
    [383, 151, 478, 180, 254, 214],
    [406, 249, 570, 311, 192, 372],
    [465, 411, 659, 453, 121, 568],
  ]
  for (const [x, y, a, b, u, v] of strands) {
    // Even distances along the strand, including the curl around the branches.
    let prev = null
    for (let i = 0; i <= 300; i++) {
      const t = i / 300
      const px = x * (1 - t) ** 2 + 2 * a * t * (1 - t) + u * t * t
      const py = y * (1 - t) ** 2 + 2 * b * t * (1 - t) + v * t * t
      if (prev && Math.hypot(px - prev[0], py - prev[1]) < 16) continue
      lights += `<i style="left:${px / 6.6}%;top:${py / 8.04}%;animation-delay:-${(i % 13) * 0.29}s"></i>`
      prev = [px, py]
    }
  }
  for (const [x, y] of [
    [391, 209],
    [247, 367],
    [471, 470],
    [284, 548],
  ]) {
    lights += `<b style="left:${x / 6.6}%;top:${(y - 42) / 8.04}%"></b>` + asset('bauble', x - 24, y, 48, 55)
  }
  const flakes = Array.from(
    { length: 22 },
    (_, i) =>
      `<em style="left:${(i * 67 + 1) % 97}%;top:${(i * i * 11 + 16) % 86}%;animation-delay:-${i * 0.93}s"></em>`,
  ).join('')
  return `<div aria-hidden="true" class="tree">
    <div class="grid"></div>${flakes}
    <svg viewBox="0 0 660 804"><ellipse cx="330" cy="756" rx="325" ry="40" fill="none" stroke="#85fa34" stroke-width="4" stroke-dasharray="160 10 92 16 117 8 230 18"/></svg>
    ${asset('fir', 76, 87, 527, 670)}${lights}${asset('star', 277, 0, 120, 117)}
    ${asset('parcel-tall', 126, 665, 112, 105)}${asset('parcel-small', 230, 721, 68, 54)}${asset('parcel-wide', 416, 693, 104, 79)}
    </div>`
}
