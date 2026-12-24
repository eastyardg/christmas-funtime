// Feed the TV's existing audio context from the authoritative jump state.
// Looping sources stay phase-continuous while speed and posture change.
const clips = {}
const loops = new Map()
const playing = new Set()
let loading, lastTurn, wasFlying

function load(context) {
  loading ??= Promise.all(
    ['wind', 'ski', 'takeoff', 'impact'].map(async (name) => {
      try {
        const file = await fetch('/winter/jump-' + name + '.mp3')
        if (file.ok) clips[name] = await context.decodeAudioData(await file.arrayBuffer())
      } catch {
        // A missing audio file shouldn't interrupt the jump.
      }
    }),
  )
}

function play(context, name, volume, rate, repeat = false) {
  if (!clips[name]) return
  const source = context.createBufferSource()
  source.buffer = clips[name]
  source.loop = repeat
  const gain = context.createGain()
  gain.gain.value = volume
  source.playbackRate.value = rate
  source.connect(gain).connect(context.destination)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
    playing.delete(source)
  }
  playing.add(source)
  if (repeat) loops.set(name, { source, gain })
  source.start()
}

function loop(context, name, volume, rate) {
  const track = loops.get(name)
  if (!track) return play(context, name, volume, rate, true)
  track.gain.gain.setTargetAtTime(volume, context.currentTime, 0.045)
  track.source.playbackRate.setTargetAtTime(rate, context.currentTime, 0.08)
}

export function silenceJump() {
  for (const source of playing) source.stop()
  playing.clear()
  loops.clear()
  lastTurn = undefined
  wasFlying = false
}

export function jumpAudio(s, context) {
  if (!context || s.game !== 'jump' || document.hidden) return silenceJump()
  load(context)
  const d = s.data
  const a = d?.athlete
  if (
    !a ||
    ![
      'Inrun',
      'TakeoffExtension',
      'Airborne',
      'LandingPreparation',
      'GroundContact',
      'Outrun',
      'Crash',
    ].includes(d.phase)
  )
    return silenceJump()
  const flying = d.phase === 'Airborne' || d.phase === 'LandingPreparation'
  if (lastTurn === d.turn) {
    if (!wasFlying && flying) play(context, 'takeoff', 0.84, 1)
    if (wasFlying && !flying)
      play(context, 'impact', Math.min(1, 0.52 + Math.abs(a.impact) / 10), d.phase === 'Crash' ? 0.7 : 1)
  }
  lastTurn = d.turn
  wasFlying = flying
  const speed = Math.min(1, a.speed / 35)
  const turbulence = flying ? 1 - a.stability : 0
  loop(
    context,
    'wind',
    speed * (flying ? 0.74 + 0.25 * turbulence : 0.42),
    0.7 + speed * 0.68 + turbulence * 0.3,
  )
  loop(context, 'ski', flying ? 0 : speed * (d.phase === 'Crash' ? 0.85 : 0.44), 0.66 + speed * 0.98)
}
