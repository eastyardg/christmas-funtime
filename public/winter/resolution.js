// Reduce only the 3D buffer, keeping text, touch controls and physics intact.
// Wait for sustained frame drops and keep the new size for the rest of the
// race to avoid repeatedly reallocating GPU buffers around the threshold.
export function renderScale() {
  let slowFrames = 0
  return (dt) => {
    if (slowFrames < 8) slowFrames = dt > 0.038 ? slowFrames + 1 : 0
    return slowFrames === 8 ? 0.75 : 1
  }
}
