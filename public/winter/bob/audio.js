export function runnerAudio(root) {
  const running = new Audio('/winter/bob-run.mp3')
  const scrape = new Audio('/winter/bob-scrape.mp3')
  running.loop = true
  running.preservesPitch = false
  const toggle = document.createElement('button')
  root.append(toggle)
  toggle.textContent = 'Äänet pois'
  let active = false,
    rubbing = false
  function suspend() {
    active = false
    running.pause()
    scrape.pause()
    toggle.textContent = 'Äänet pois'
  }
  toggle.onclick = () => {
    if (active) return suspend()
    active = true
    running.play().catch(suspend)
    toggle.textContent = 'Äänet päällä'
  }
  return {
    update(s) {
      if (!active) return
      running.playbackRate = 0.72 + Math.min(0.74, s.speed / 51)
      running.volume = Math.min(0.65, s.speed / 60)
      if (s.scrape && !rubbing) {
        scrape.currentTime = 0
        scrape.play().catch(() => {})
      }
      rubbing = s.scrape
    },
    suspend,
    dispose() {
      suspend()
      toggle.remove()
    },
  }
}
