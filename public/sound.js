import { jumpAudio, silenceJump } from './winter/jump-audio.js'

// Short original arcade bell cues. Unlock only on a host gesture.
let audio,
  previous,
  muted = localStorage.muted === 'yes'
export function unlock() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}
function chime(notes, beat = 0.11) {
  if (!audio || muted) return
  notes.forEach((note, i) => {
    const at = audio.currentTime + beat * i
    const osc = audio.createOscillator(),
      vol = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
    vol.gain.setValueAtTime(0.001, at)
    vol.gain.linearRampToValueAtTime(0.11, at + 0.008)
    vol.gain.exponentialRampToValueAtTime(0.001, at + 0.36)
    osc.connect(vol).connect(audio.destination)
    osc.start(at)
    osc.stop(at + 0.38)
  })
}
export function toggle() {
  unlock()
  muted = !muted
  if (muted) silenceJump()
  localStorage.muted = muted ? 'yes' : 'no'
  chime([76, 79])
  return muted
}
export function cue(s) {
  jumpAudio(s, muted ? null : audio)
  const was = previous
  previous = s
  if (s.phase === 'lobby' && was?.phase === 'lobby' && s.players.length > was.players.length) chime([76, 84])
  if (s.phase === 'playing' && was?.phase === 'playing') {
    if ((s.data.phase === 'reveal' || s.data.reveal) && was.data.until !== s.data.until) chime([72, 76, 79])
    if (s.data.boarding && !was.data.boarding) chime([79, 76, 79, 84])
    if (s.data.opened?.length > was.data.opened?.length) chime([86, 91], 0.05)
  }
  if (s.phase === was?.phase) return
  if (s.phase === 'countdown') chime([67, 67, 67], 1)
  if (s.phase === 'playing') chime([79, 84])
  if (s.phase === 'results') chime([72, 76, 74, 79])
  if (s.phase === 'final') chime([60, 67, 72, 76, 79, 76, 79, 84, 88], 0.15)
}
