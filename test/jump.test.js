import test from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../games/winter/jump.js'
import { physics, timing } from '../games/winter/jump/config.js'
import { athlete, release, step } from '../games/winter/jump/physics.js'
import { clearance } from '../games/winter/jump/landing.js'
import { score } from '../games/winter/jump/scoring.js'
import { hill, inrun, landing, marker } from '../public/winter/jump-hill.js'

const roster = (n) => Array.from({ length: n }, (_, i) => ({ id: 'P' + (i + 1), online: true }))
const event = (action, at, x = 0, y = 0, seq = at) => ({ type: 'act', action, seq, at, x, y })
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`)

test('jump hill has continuous normal and arc length independent of rendering', () => {
  for (const [surface, stations] of [
    [inrun, hill.inrun],
    [landing, hill.landing],
  ]) {
    const from = stations[0][0],
      to = stations.at(-1)[0]
    for (let i = from + 1; i < to; i++) {
      const left = surface(i - 0.00001),
        right = surface(i + 0.00001)
      near(left.angle, right.angle, 0.00001)
      near((right.y - left.y) / 0.00002, Math.tan(surface(i).angle), 0.00001)
      assert.ok(left.distance < right.distance)
    }
  }
  assert.ok(inrun(hill.start).y > 35)
  near(inrun(0).y, 0, 0.001)
  assert.ok(inrun(0).angle < 0)
  assert.ok(landing(0).y < inrun(0).y)
  for (const m of [hill.k, hill.size]) {
    near(landing(marker(m)).distance, m, 0.001)
    assert.ok(marker(m) < m)
  }
  near(landing(230).angle, 0, 0.001)
})

function launch(lead) {
  const s = athlete()
  s.phase = 'Inrun'
  for (let i = 0; i < 1200; i++) {
    if (s.timeToEdge <= lead) release(s)
    step(s)
    if (!s.ground) return s
    near(s.y, inrun(s.x).y, 0.00001)
  }
  assert.fail('skis never left the table')
}

function attempt(lead, roll = 0, pitch = 0) {
  const s = launch(lead)
  s.inputRoll = roll
  s.inputPitch = pitch
  for (let i = 0; i < 2000; i++) {
    step(s)
    if (s.phase === 'Results') return s
  }
  assert.fail('jumper did not stop')
}

test('gravity accelerates on the inrun, only supported extension creates impulse', () => {
  const s = athlete()
  s.phase = 'Inrun'
  step(s)
  assert.ok(s.speed > 0 && s.speed / physics.dt < -physics.gravity * Math.sin(inrun(s.x).angle))
  for (let i = 0; i < 1200 && !s.green; i++) step(s)
  assert.ok(s.green)
  assert.equal(s.charge, 1)
  assert.ok(s.speed > 23 && s.speed < 27)
  assert.equal(s.impulse, 0)
  release(s)
  step(s)
  assert.ok(s.extension > 0 && s.extension < 0.1 && s.impulse > 0)
  const early = launch(1),
    good = launch(0.26),
    late = launch(0.07),
    missed = launch(0)
  assert.ok(early.speed < good.speed)
  assert.ok(good.impulse > early.impulse * 5 && good.impulse > late.impulse * 3)
  assert.equal(missed.impulse, 0)
  const edge = inrun(0).angle
  near(good.vy * Math.cos(edge) - good.vx * Math.sin(edge), good.impulse / physics.mass, 0.001)
  near(good.vx * Math.cos(edge) + good.vy * Math.sin(edge), good.speed, 0.001)
  const before = { ...missed }
  release(missed)
  assert.deepEqual(missed, before)
})

test('neutral flight glides to the K region, loses air-relative energy to drag and lands on the slope', () => {
  const s = launch(0.24)
  const [wx, wy, wz] = physics.air.wind
  const energy = () =>
    0.5 * ((s.vx - wx) ** 2 + (s.vy - wy) ** 2 + (s.vz - wz) ** 2) + physics.gravity * (s.y - wy * s.flight)
  let glide = false,
    prepare = false
  while (!s.ground) {
    const previous = energy()
    step(s)
    assert.ok(s.flight < 6)
    if (!s.ground) assert.ok(energy() < previous)
    if (s.spread > 0.95 && s.lift > s.drag * 3) glide = true
    if (s.phase === 'LandingPreparation' && s.prepare > 0.2 && s.timeToContact < 1) prepare = true
  }
  assert.ok(glide && prepare)
  assert.equal(s.phase, 'GroundContact')
  near(clearance(s), 0, 0.0001)
  const metres = s.distance
  const touchdownSpeed = s.speed
  near(metres, landing(s.x).distance, 0.001)
  assert.ok(metres >= hill.k && metres < hill.size)
  assert.ok(s.impact > 2 && s.impact < 6)
  step(s)
  assert.ok(s.compression > 0)
  while (s.phase === 'GroundContact') step(s)
  assert.equal(s.phase, 'Outrun')
  const result = score('P1', s)
  while (s.contactTime < 1 && s.phase === 'Outrun') step(s)
  assert.ok(s.speed > 0.88 * touchdownSpeed && s.speed < touchdownSpeed)
  for (let i = 0; i < 1200 && s.phase === 'Outrun'; i++) step(s)
  assert.equal(s.speed, 0)
  assert.ok(s.contactTime > 5 && s.contactTime < 6)
  const runout = landing(s.x).distance - metres
  assert.ok(runout > 100 && runout < 120)
  assert.equal(s.distance, metres)
  assert.deepEqual(score('P1', s), result)
  assert.ok(s.x > marker(hill.size) && s.x < hill.end)
})

test('a slight nose-up glide beats neutral flight, levelling for contact improves the landing', () => {
  const s = launch(0.24)
  s.inputPitch = 0.12
  for (let i = 0; i < 2000 && s.phase !== 'Results'; i++) {
    if (s.phase === 'LandingPreparation') s.inputPitch = 0
    step(s)
  }
  const skilled = score('P1', s)
  const neutral = score('P1', attempt(0.24))
  const held = score('P1', attempt(0.24, 0, 0.12))
  assert.ok(skilled.metres >= hill.size && skilled.points > neutral.points)
  assert.ok(skilled.landing > held.landing)
})

test('posture uses limited torques, changes range and preserves actual crash distance', () => {
  const s = launch(0.24)
  const initial = s.roll
  s.inputRoll = 1
  step(s)
  assert.ok(s.roll > initial && s.roll < s.targetRoll)
  for (let i = 0; i < 100; i++) step(s)
  s.inputRoll = -1
  for (let i = 0; i < 12; i++) step(s)
  assert.ok(s.roll > 0 && s.targetRoll < 0 && s.rollRate < 0)
  const best = score('P1', attempt(0.24))
  for (const [x, y] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const other = attempt(0.24, x, y)
    const result = score('P1', other)
    assert.ok(result.metres > 0 && result.metres < best.metres)
    assert.equal(result.takeoff, best.takeoff)
    assert.ok(result.stability < best.stability)
    assert.ok(result.landing < best.landing)
    assert.ok(result.crash && result.points < best.points)
    near(result.metres, other.distance, 0.051)
    assert.ok(Math.abs(other.z) < physics.contact.halfWidth)
    if (x) assert.equal(Math.sign(other.z), x)
  }
  for (const lead of [1, 0.06, 0]) {
    const poor = score('P1', attempt(lead))
    assert.ok(poor.takeoff < best.takeoff && poor.metres < best.metres)
  }
})

test('only active, fresh sequenced controls count, pose alone cannot start, stale posture recentres', () => {
  const players = roster(2)
  const g = create(players, 0)
  const state = () => g.view(null)
  assert.equal(state().phase, 'WaitingForPlayer')
  g.tick(300)
  assert.equal(state().phase, 'ControllerCalibration')
  g.tick(1000)
  g.input('P2', event('press', 1000))
  g.input('P1', event('pose', 1000))
  g.input('P1', event('press', 1001, NaN))
  g.input('P1', event('press', 1002), 1500)
  g.input('P1', event('press', 1003, 0, 0, 999))
  players[0].online = false
  g.input('P1', event('press', 1004))
  assert.equal(state().phase, 'ReadyAtGate')
  players[0].online = true
  g.input('P1', event('press', 1100), 1100)
  assert.equal(state().phase, 'Inrun')
  g.input('P1', event('release', 1101, 0, 0, 1100), 1101)
  assert.equal(state().phase, 'Inrun')
  g.input('P1', event('press', 3100), 3100)
  g.tick(7430)
  assert.ok(state().athlete.green)
  g.input('P1', event('release', 7430))
  assert.equal(state().phase, 'TakeoffExtension')
  g.input('P1', event('pose', 8000, 1), 8000)
  g.tick(8250)
  assert.ok(state().athlete.targetRoll > 0.4)
  g.tick(9300)
  assert.ok(state().athlete.targetRoll < 0.01)
})

test('latency replay and fixed substeps keep takeoff and scoring independent of packet and tick cadence', () => {
  const play = (cadence, latency) => {
    const g = create(roster(1), 0)
    g.input('P1', event('press', 0))
    for (let t = 0; t < 6330 + latency; t += cadence) g.tick(t)
    g.input('P1', event('release', 6330), 6330 + latency)
    for (let t = 6600; t < 17000; t += cadence) g.tick(t)
    g.tick(17000)
    return g.view('P1').ownResult
  }
  const baseline = play(8, 0)
  assert.ok(baseline.points > 300)
  assert.deepEqual(play(111, 0), baseline)
  assert.deepEqual(play(23, 75), baseline)
  const g = create(roster(1), 0)
  g.input('P1', event('press', 0))
  g.input('P1', event('release', 6550), 6620)
  assert.equal(g.view(null).athlete.impulse, 0)
})

test('one jump per player, ranked leaderboard, automatic advance, gate timeout and host skips', () => {
  const players = roster(4)
  const g = create(players, 0)
  const state = () => g.view(null)
  assert.equal(state().id, 'P1')
  assert.equal(state().next, 'P2')
  assert.equal(g.view('P2').waiting, true)
  assert.equal(state().until, 30_000)
  const startFirst = 25_000
  g.tick(startFirst)
  assert.equal(state().phase, 'ReadyAtGate')
  g.input('P1', event('press', startFirst), startFirst)
  g.input('P1', event('release', startFirst + 6200), startFirst + 6200)
  g.tick(startFirst + 17000)
  const first = g.view('P1').ownResult
  assert.ok(first.points > 0)
  assert.equal(state().phase, 'Results')
  g.tick(state().until)
  assert.equal(state().phase, 'NextPlayer')
  const startSecond = state().until
  g.tick(startSecond)
  assert.equal(state().turn, 2)
  assert.equal(state().until, startSecond + 30_000)
  players[1].online = false
  g.tick(state().until)
  assert.ok(g.view('P2').ownResult.skipped)
  g.advance()
  assert.equal(state().id, 'P3')
  g.advance()
  assert.equal(state().id, 'P4')
  const start = state().until - timing.gate
  g.input('P4', event('press', start))
  g.input('P4', event('release', start + 6330), start + 6330)
  g.tick(start + 17000)
  assert.equal(state().turn, 4)
  assert.equal(state().next, null)
  assert.deepEqual(
    state().results.map((r) => r.id),
    ['P4', 'P1', 'P2', 'P3'],
  )
  const last = state().results[0]
  assert.ok(last.points > first.points)
  assert.equal(g.result, null)
  g.tick(state().until)
  assert.deepEqual(g.result, { P1: first.points, P2: 0, P3: 0, P4: last.points })
  g.advance()
  assert.equal(state().results.length, 4)
})

test('waiting phones keep a stable view during the inrun and receive their own turn', () => {
  const g = create(roster(12), 0)
  g.input('P1', event('press', 0))
  g.tick(300)
  const waiting = g.view('P2')
  assert.equal(waiting.athlete, undefined)
  const speed = g.view(null).athlete.speed
  g.tick(5000)
  assert.deepEqual(g.view('P2'), waiting)
  assert.ok(g.view('P1').athlete.speed > speed)
  assert.deepEqual(g.view('P1').athlete, g.view(null).athlete)
  g.advance()
  assert.equal(g.view('P2').waiting, false)
  assert.ok(g.view('P2').athlete)
  assert.ok(g.view('P1').ownResult)
})
