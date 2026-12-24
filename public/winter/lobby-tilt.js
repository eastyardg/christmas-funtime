import { createTilt } from './tilt.js'
import { setTilt, tiltEnabled } from './motion.js'

export function lobbyTilt(panel) {
  panel.innerHTML = `<button type="button">Ota kallistus käyttöön</button>
    <div class="tilt-track" hidden><i></i></div>
    <small role="status">Valinnainen ohjaustapa talvilajeihin</small>`
  const button = panel.querySelector('button')
  const track = panel.querySelector('.tilt-track')
  const dot = track.firstElementChild
  const note = panel.querySelector('small')
  const sensor = createTilt(
    (value) => (dot.style.left = 50 + 46 * value + '%'),
    (status) => {
      if (status !== 'waiting') setTilt(status === 'active')
      button.disabled = status === 'waiting'
      track.hidden = status !== 'active'
      button.textContent = {
        active: 'Kosketusohjaus',
        waiting: 'Pidä vakaana…',
        denied: 'Yritä uudelleen',
        unavailable: 'Yritä uudelleen',
      }[status]
      note.textContent = {
        active: 'Valmis · Kallista puolelta toiselle',
        waiting: 'Salli liikkeentunnistus pyydettäessä',
        denied: 'Liiketunnistus estetty · Tarkista sivuston luvat',
        unavailable: 'Ei liiketietoja · Kosketusohjaus toimii',
      }[status]
    },
  )
  button.onclick = () => {
    if (!tiltEnabled) return sensor.enable()
    sensor.stop()
    setTilt(false)
    button.textContent = 'Ota kallistus käyttöön'
    note.textContent = 'Kosketusohjaus käytössä'
    track.hidden = true
  }
  if (tiltEnabled) sensor.enable()
  return sensor.stop
}
