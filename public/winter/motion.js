// This preference lives only until the player leaves or reloads the controller.
// The first permission request must run directly from a tap on Safari.
export let tiltEnabled = false

export function setTilt(enabled) {
  tiltEnabled = enabled
}

export async function motionPermission() {
  if (!window.isSecureContext || !window.DeviceOrientationEvent) return 'unavailable'
  if (tiltEnabled || !window.DeviceOrientationEvent.requestPermission) return 'granted'
  try {
    return await window.DeviceOrientationEvent.requestPermission()
  } catch {
    return 'denied'
  }
}
