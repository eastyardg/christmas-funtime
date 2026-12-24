const radians = Math.PI / 180
const sensitivity = { roll: 23, pitch: 19, dead: 1.75, response: 0.068 }
const screenAngle = () => window.screen.orientation?.angle ?? window.orientation ?? 0

// DeviceOrientation uses intrinsic Z-X'-Y'' rotations. Drop heading before
// composing, so a change in compass yaw cannot steer the athlete.
export function attitude(beta, gamma) {
  const b = (beta * radians) / 2,
    g = (gamma * radians) / 2
  return {
    w: Math.cos(b) * Math.cos(g),
    x: Math.sin(b) * Math.cos(g),
    y: Math.cos(b) * Math.sin(g),
    z: Math.sin(b) * Math.sin(g),
  }
}

export function relativePose(a, b, rotation) {
  // Conjugate of the neutral quaternion times the current attitude.
  const x = a.w * b.x - a.x * b.w - a.y * b.z + a.z * b.y
  const y = a.w * b.y - a.y * b.w - a.z * b.x + a.x * b.z
  const z = a.w * b.z - a.z * b.w - a.x * b.y + a.y * b.x
  const w = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z
  const sin = Math.sin(rotation * radians),
    cos = Math.cos(rotation * radians)
  const length = Math.hypot(x, y, z)
  const scale = length ? (Math.sign(w) * 2 * Math.atan2(length, Math.abs(w))) / length / radians : 0
  function map(value, range) {
    return (
      Math.sign(value) *
      Math.min(1, Math.max(0, Math.abs(value) - sensitivity.dead) / (range - sensitivity.dead))
    )
  }
  return {
    x: map(scale * (y * cos + x * sin), sensitivity.roll),
    y: map(scale * (x * cos - y * sin), sensitivity.pitch),
  }
}

export function orientation(onMode) {
  let neutral,
    current,
    rotation,
    last,
    deadline,
    request = 0,
    mode = 'touch'
  const value = { x: 0, y: 0 }
  function centre() {
    neutral = current
    rotation = screenAngle()
    last = performance.now()
    value.x = value.y = 0
  }
  function change(status) {
    mode = status
    onMode(mode)
  }
  function update(event) {
    if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return
    current = attitude(event.beta, event.gamma)
    if (!neutral || rotation !== screenAngle()) {
      clearTimeout(deadline)
      centre()
      change('active')
      return
    }
    const now = performance.now()
    const amount = 1 - Math.exp(-(now - last) / 1000 / sensitivity.response)
    const pose = relativePose(neutral, current, rotation)
    value.x += (pose.x - value.x) * amount
    value.y += (pose.y - value.y) * amount
    last = now
  }
  function stop(status = 'touch') {
    request++
    clearTimeout(deadline)
    window.removeEventListener('deviceorientation', update)
    current = null
    centre()
    change(status)
  }
  async function enable() {
    if (mode === 'active') return stop()
    if (!window.isSecureContext || !window.DeviceOrientationEvent) return stop('unavailable')
    const generation = ++request
    change('waiting')
    try {
      const permission = await window.DeviceOrientationEvent.requestPermission?.()
      if (request !== generation) return
      if (permission && permission !== 'granted') return stop('denied')
      window.addEventListener('deviceorientation', update)
      deadline = setTimeout(() => stop('unavailable'), 2200)
    } catch {
      if (request === generation) stop('denied')
    }
  }
  return {
    value,
    centre,
    enable,
    stop,
    get mode() {
      return mode
    },
  }
}
