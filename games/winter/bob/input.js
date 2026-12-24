import { tuning } from './config.js'

export function playerInput(value) {
  const magnitude = Math.min(1, Math.abs(value))
  const dead = tuning.inputDeadZone
  return magnitude <= dead ? 0 : Math.sign(value) * ((magnitude - dead) / (1 - dead)) ** tuning.inputExponent
}

export function crewInput(crew) {
  let total = 0,
    count = 0
  for (const rider of crew) {
    if (!rider.player.online) continue
    total += playerInput(rider.x)
    count++
  }
  return count ? total / count : 0
}
