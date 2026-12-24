import { esc } from '../../ui.js'

export const atGate = (phase) => ['WaitingForPlayer', 'ControllerCalibration', 'ReadyAtGate'].includes(phase)
export const flying = (phase) => phase === 'Airborne' || phase === 'LandingPreparation'
export const descending = (phase) => phase === 'Inrun' || phase === 'TakeoffExtension'
export const playerName = (players, id) => players.find((player) => player.id === id)?.name ?? id
export function resultsHTML(result) {
  return `<section class="jump-breakdown">
    <strong>${result.metres.toFixed(1)} m</strong>
    <div><span>Takeoff<b>${Math.round(result.takeoff)}%</b></span>
    <span>Flight<b>${Math.round(result.stability)}%</b></span>
    <span>Landing<b>${result.crash ? 'Fall' : Math.round(result.landing) + '%'}</b></span></div>
    <em>+${result.points} pts</em></section>`
}
export function readyBar(el, a) {
  // Seconds to the lip give both screens a shared final timing cue.
  const fraction = Math.min(1, Math.max(0, 1 - (a.timeToEdge ?? 2) / 2))
  el.style.setProperty('--position', fraction * 100 + '%')
  el.classList.toggle('green', !!a.green)
}
export function resultMessage(result, players) {
  return '<h3>' + esc(playerName(players, result.id)) + '</h3>' + resultsHTML(result)
}
