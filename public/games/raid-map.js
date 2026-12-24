// Coordinates are ground contacts on the 880 × 412 half-resolution playfield.
export const door = { x: 440, y: 101 }
export const summit = { x: 440, y: 159, radius: 61 }
export const foot = 390
export const halfWidth = (y) => 179 + (y - door.y) * 0.79
export const maxHP = 6

// Each row gets its own shuffled set of pickups, with axes on every level.
export const gifts = [
  [304, 134],
  [378, 125],
  [502, 125],
  [576, 134],
  [253, 196],
  [340, 188],
  [438, 208],
  [540, 188],
  [627, 196],
  [193, 254],
  [291, 263],
  [386, 253],
  [494, 253],
  [589, 263],
  [687, 254],
  [136, 317],
  [234, 323],
  [337, 311],
  [440, 329],
  [543, 311],
  [646, 323],
  [744, 317],
  [78, 378],
  [276, 374],
  [604, 374],
  [802, 378],
].map(([x, y]) => ({ x, y }))

export const caches = [
  { x: 306, y: 161 },
  { x: 574, y: 161 },
  { x: 440, y: 244 },
  { x: 213, y: 319 },
  { x: 667, y: 319 },
]
