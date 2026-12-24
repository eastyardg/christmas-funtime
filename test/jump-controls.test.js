import test from 'node:test'
import assert from 'node:assert/strict'
import { attitude, relativePose } from '../public/winter/jump/orientation.js'

test('ski posture is relative to the calibrated hold and filters small motions', () => {
  const centre = attitude(40, 0)
  const pose = (beta, gamma) => relativePose(centre, attitude(beta, gamma), 0)
  assert.equal(Math.hypot(...Object.values(pose(41, 1))), 0)
  const bank = pose(40, 12)
  assert.ok(bank.x > 0 && bank.x < 1 && bank.y === 0)
  const pitch = pose(26, 0)
  assert.ok(pitch.x === 0 && pitch.y < 0 && pitch.y > -1)
  assert.equal(pose(40, -48).x, -1)
  assert.equal(pose(75, 0).y, 1)
})

test('in landscape the orientation controls follow the rotated screen', () => {
  const centre = attitude(0, 0)
  const right = relativePose(centre, attitude(13, 0), 90)
  const left = relativePose(centre, attitude(13, 0), 270)
  assert.equal(right.x, -left.x)
  assert.ok(right.x > 0 && left.y === 0 && right.y === 0)
  const tipped = relativePose(centre, attitude(0, 15), 90)
  assert.ok(tipped.x === 0 && tipped.y < 0)
})
