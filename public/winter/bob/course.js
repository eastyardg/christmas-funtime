import { generateTrack } from './track.js'

export const padSpacing = 140,
  padRadius = 1.26

export const course = generateTrack({
  length: 1400,
  // Entry, exit, signed turn radius and transition length in metres.
  corners: [
    [74, 173, 104, 34],
    [173, 266, -76, 34],
    [274, 346, 66, 30],
    [346, 425, -71, 31],
    [450, 598, 46, 34],
    [613, 760, -46, 35],
    [764, 827, -94, 30],
    [827, 906, 75, 30],
    [924, 1007, 62, 34],
    [1007, 1098, -60, 34],
    [1100, 1170, 98, 30],
    [1170, 1247, -88, 30],
    [1250, 1344, 113, 36],
  ],
  grades: [
    [0, 0.205],
    [105, 0.19],
    [215, 0.15],
    [345, 0.1],
    [420, 0.17],
    [495, 0.09],
    [560, 0.14],
    [670, 0.08],
    [810, 0.155],
    [950, 0.11],
    [1040, 0.15],
    [1160, 0.075],
    [1280, 0.13],
    [1375, 0.08],
    [1410, 0],
    [1475, -0.06],
  ],
  surface(m, k) {
    const bend = Math.min(1, Math.abs(k) * 46)
    const designSpeed = 17 + 13 * Math.min(1, m / 550)
    return {
      width: 3.2 + bend * 0.5,
      bank: Math.atan((k * designSpeed ** 2) / 9.81) * 0.68,
      profile: 0.14 + bend * 0.11,
      left: 1.65 + Math.max(0, k) * 41,
      right: 1.65 - Math.min(0, k) * 41,
      friction: 0.0065 + 0.002 * Math.cos(m / 94),
      environment: m > 430 && m < 760 ? 'viaduct' : 'forest',
    }
  },
})
