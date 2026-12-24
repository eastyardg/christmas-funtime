import { chromium } from 'playwright'
import { fork } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import jsQR from 'jsqr'
import { questions } from '../games/questions.js'

const port = process.env.TEST_PORT || 12412
const url = 'http://127.0.0.1:' + port
const app = fork('tools/browser-server.js', [], {
  silent: true,
  env: { ...process.env, BIND: '127.0.0.1', PORT: port, HOST_KEY: '', PUBLIC_URL: '' },
})
const errors = []
app.stderr.on('data', (data) => console.error(data.toString()))
let browser
try {
  const [info] = await Promise.race([
    once(app.stdout, 'data'),
    once(app, 'exit').then(() => {
      throw Error('Server failed')
    }),
  ])
  console.log(String(info))
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const page = async (width, height, touch = false) => {
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (err) => {
      errors.push(err.message)
      console.error(err)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    return p
  }
  const tv = await page(1670, 942)
  const phone = await page(390, 844, true)
  const second = await page(320, 568, true)
  // Exercise an older phone with no WebGL alongside a 3D controller.
  await second.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args)
    }
  })
  const shot = async (p, id) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(140)
    return p.screenshot({ path: 'screenshots/' + id + '.png' })
  }
  await mkdir('screenshots', { recursive: true })
  await tv.goto(url + '/tv')
  await tv.waitForSelector('.qr')
  assert.equal(await tv.locator('.wifi-details').count(), 0)
  assert.equal((await fetch(url + '/.env.wifi')).status, 404)
  const engine = await fetch(url + '/winter/three.module.js', { headers: { 'Accept-Encoding': 'gzip' } })
  assert.equal(engine.headers.get('content-encoding'), 'gzip')
  assert.ok((await engine.text()).includes('./three.core.min.js'))
  const cached = await fetch(engine.url, { headers: { 'If-None-Match': engine.headers.get('etag') } })
  assert.equal(cached.status, 304)
  assert.match(
    await tv.locator('[data-mode=quiz] small').innerText(),
    new RegExp('^' + questions.length + ' kysymystä'),
  )
  assert.deepEqual(await tv.locator('.main-options .mode-menu b').allTextContents(), [
    'Jouluhaaste',
    'Talviolympialaiset',
    'Lumivisa',
    'Yksittäispeli',
    'Tulostaulu',
  ])
  await tv.click('[data-board]')
  await tv.waitForSelector('.no-scores')
  await tv.keyboard.press('Escape')
  await tv.waitForSelector('.qr')
  await phone.goto(url + '/play')
  await phone.waitForSelector('#entry')
  await shot(phone, 'phone')
  await second.goto(url + '/play')
  await second.waitForSelector('#entry')
  await shot(second, 'compact')
  await phone.setViewportSize({ width: 941, height: 1672 })
  await shot(phone, 'portrait')
  const formWidth = await phone.locator('#entry form').boundingBox()
  assert.ok(Math.abs(formWidth.width - 855) < 10)
  await phone.setViewportSize({ width: 430, height: 932 })
  await shot(phone, 'large')
  await phone.setViewportSize({ width: 390, height: 844 })
  await shot(tv, 'empty')
  for (const [p, name] of [
    [phone, 'Pip'],
    [second, 'Holly'],
  ]) {
    await p.tap('input')
    await p.fill('input', name)
    await p.tap('#entry button')
    await p.waitForSelector('.personal')
  }
  await phone.reload()
  await phone.waitForSelector('.personal')
  assert.equal(await tv.locator('.seat').count(), 2)
  // Loopback is a secure context. Exercise the permission prompt and
  // require a real orientation sample before showing that tilt is ready.
  await phone.evaluate(() => {
    let attempts = 0
    DeviceOrientationEvent.requestPermission = async () => (++attempts === 1 ? 'denied' : 'granted')
  })
  await phone.tap('#lobby-tilt button')
  await phone.getByText('Liiketunnistus estetty', { exact: false }).waitFor()
  await phone.tap('#lobby-tilt button')
  await phone.evaluate(() =>
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 10, gamma: 0 })),
  )
  await phone.waitForSelector('.tilt-track')
  await phone.tap('#lobby-tilt button')
  await phone.evaluate(() => delete DeviceOrientationEvent.requestPermission)
  assert.equal(await phone.textContent('#lobby-tilt button'), 'Ota kallistus käyttöön')
  const bots = []
  for (const name of [
    'Frost',
    'Säde',
    'Moss',
    'Snow',
    'Åke',
    'Moss',
    'Gingerbread',
    'Pip',
    'Jää',
    'WWWWWWWWWWWWWWWW',
  ]) {
    const ws = new WebSocket(url.replace('http', 'ws') + '/ws')
    await once(ws, 'open')
    ws.on('message', (raw) => {
      const { s } = JSON.parse(raw)
      if (s?.game === 'cards' && s.data?.round === 1 && s.data.hand)
        ws.send(
          JSON.stringify({ type: 'act', round: s.round, action: 'play', until: s.data.until, value: '0' }),
        )
    })
    ws.send(JSON.stringify({ type: 'hello', name }))
    bots.push(ws)
    await tv
      .locator('.seat')
      .nth(bots.length + 1)
      .waitFor()
    if (bots.length === 1) await shot(tv, 'lobby')
    if (bots.length === 7) await shot(tv, 'nine')
  }
  await shot(tv, 'full')
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
  ]) {
    await tv.setViewportSize({ width, height })
    const png = await shot(tv, 'tv-' + width)
    const raw = await sharp(png).ensureAlpha().raw().toBuffer()
    const result = jsQR(new Uint8ClampedArray(raw), width, height)
    assert.equal(result?.data.replace('http://', ''), await tv.locator('.join-text strong').textContent())
  }
  await tv.setViewportSize({ width: 1280, height: 720 })
  tv.on('dialog', (d) => d.accept())
  const next = () => tv.click('[data-host="next"]')
  const startDraw = async (skip = false) => {
    await tv.click('[data-mode=challenge]')
    await tv.waitForSelector('.game-draw')
    await second.waitForSelector('.game-draw')
    assert.equal(await tv.locator('.draw-reel').count(), 4)
    if (skip) await tv.keyboard.press('Enter')
    else {
      await tv.waitForSelector('.game-draw.complete')
      assert.equal(await tv.locator('.draw-reel.settled').count(), 4)
      await shot(tv, 'game-draw')
      await shot(second, 'game-draw-phone')
    }
    await tv.waitForSelector('.brief')
    assert.equal(await tv.locator('.brief aside div').count(), 4)
  }
  const launch = async () => {
    if (await tv.locator('.results').count()) await next()
    await tv.waitForSelector('.brief')
    const game = await tv.locator('.brief h1').textContent()
    console.log('Playing', game)
    assert.equal(await tv.locator('.guide-steps li').count(), 2)
    for (const p of [phone, second]) {
      await p.waitForSelector('.phone-brief, .winter-brief, .jump-pad[data-step=brief]')
      await p.evaluate(() => document.fonts.ready)
      assert.ok(
        await p
          .locator('#device')
          .evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1),
        'Briefing overflow in ' + game + ' at width ' + p.viewportSize().width,
      )
    }
    if (game === 'Kukkulan kuningas') await shot(tv, 'brief')
    await next()
    await tv.waitForSelector('#world', { state: 'attached', timeout: 30000 })
  }
  const podium = async () => {
    await next()
    await tv.waitForSelector('.confetti')
    await shot(tv, 'final')
    await tv.click('[data-host=reset]')
    await tv.waitForSelector('.roster')
    assert.equal(await tv.locator('.seat').count(), 12)
  }
  const finishSport = async () => {
    for (let i = 0; i < 13 && (await tv.locator('.skip').count()); i++) {
      await next()
      await tv.waitForTimeout(220)
    }
    await tv.waitForSelector('.results')
  }
  const race = async () => {
    await launch()
    await phone.waitForSelector('.winter-device.riding')
    await shot(tv, 'snowmobile')
    await finishSport()
  }
  await tv.click('[data-single]')
  await tv.waitForSelector('.game-picker')
  assert.equal(await tv.locator('[data-game]').count(), 7)
  await shot(tv, 'single-games')
  await tv.keyboard.press('ArrowDown')
  await tv.keyboard.press('Enter')
  await tv.waitForSelector('.brief')
  assert.equal(await tv.locator('.brief h1').textContent(), 'Lumivisa')
  await tv.click('.brief [data-host=reset]')
  await tv.waitForSelector('.game-picker')
  await tv.click('[data-game=raid]')
  await launch()
  await phone.waitForSelector('.stick')
  await second.reload()
  await second.waitForSelector('.stick')
  assert.equal(await second.locator('.identity b').innerText(), 'P2')
  await next()
  await tv.waitForSelector('.results')
  await tv.getByRole('button', { name: 'UUDESTAAN' }).click()
  await tv.waitForSelector('.brief')
  assert.equal(await tv.locator('.brief h1').textContent(), 'Kukkulan kuningas')
  await tv.keyboard.press('Escape')
  await tv.waitForSelector('.game-picker')
  await tv.keyboard.press('Escape')
  await tv.waitForSelector('[data-single]')
  await startDraw()
  await launch()
  await phone.waitForSelector('.mail-hand')
  await shot(phone, 'hand')
  await phone.tap('[data-act=play]')
  await second.tap('[data-act=play]')
  await tv.locator('.mail-top').nth(11).waitFor()
  assert.equal(await second.locator('[data-act=vote]').count(), 12)
  await phone.tap('[data-act=vote]:enabled')
  await shot(tv, 'vote')
  await shot(second, 'vote-compact')
  for (let i = 0; i < 15 && (await tv.locator('.skip').count()); i++) {
    await next()
    await tv.waitForTimeout(120)
  }
  await tv.waitForSelector('.results')
  await launch()
  await phone.waitForSelector('.choir-write')
  await shot(tv, 'chorus')
  for (const p of [phone, second]) {
    await p.fill('.choir-write input', p === phone ? 'Glögi' : 'Glögg')
    await p.tap('.choir-write button')
  }
  await next()
  await phone.getByText('Pelinvetäjä arvioi vastauksia').waitFor()
  const group = async () => {
    await tv.locator('.judge-tile').first().click()
    await tv.locator('.judge-tile').last().click()
    await tv.getByRole('button', { name: 'YHDISTÄ', exact: true }).click()
    await tv.locator('.judge-tile').filter({ hasText: 'Ryhmä A' }).last().waitFor()
  }
  await group()
  await tv.reload()
  await tv.locator('.judge-tile').first().waitFor()
  assert.equal(await tv.locator('.judge-tile').filter({ hasText: 'Ryhmä A' }).count(), 2)
  await shot(tv, 'judge')
  await tv.getByRole('button', { name: 'KUMOA' }).click()
  await tv.locator('.judge-tile').filter({ hasText: 'Ryhmä A' }).first().waitFor({ state: 'detached' })
  await group()
  await tv.getByRole('button', { name: 'PISTEYTÄ' }).click()
  await tv.waitForSelector('.choir-tile')
  assert.equal(await tv.locator('.choir-tile').count(), 1)
  await second.getByText('+100', { exact: true }).waitFor()
  await shot(tv, 'chorus-match')
  for (let i = 0; i < 10 && (await tv.locator('.skip').count()); i++) {
    await next()
    await tv.waitForTimeout(125)
  }
  await tv.waitForSelector('.results')
  await launch()
  await tv.waitForSelector('.bob-broadcast[data-camera="bob-3d"]', { timeout: 15000 })
  await phone.waitForSelector('.riding [data-camera="bob-3d"]')
  await shot(tv, 'bobsleigh')
  await next()
  await tv.waitForSelector('.results')
  await race()
  await podium()
  await tv.click('[data-board]')
  await tv.waitForSelector('.high-scores tbody tr')
  assert.equal(await tv.locator('.high-scores tbody tr').count(), 12)
  await shot(tv, 'scoreboard')
  await tv.keyboard.press('ArrowRight')
  await tv.waitForSelector('.no-scores')
  await tv.click('[data-back]')
  await tv.click('[data-mode=olympics]')
  await tv.waitForSelector('.brief')
  assert.equal(await tv.locator('.brief aside div').count(), 3)
  assert.equal(await tv.locator('.brief h1').textContent(), 'Kelkkaralli')
  await tv.keyboard.press('Escape')
  await tv.waitForSelector('[data-single]')
  await tv.keyboard.press('ArrowDown')
  await tv.keyboard.press('ArrowDown')
  await tv.keyboard.press('Enter')
  await tv.waitForSelector('.brief')
  assert.equal(await tv.locator('.brief aside div').count(), 1)
  assert.equal(await tv.locator('.brief h1').textContent(), 'Lumivisa')
  await tv.keyboard.press('Escape')
  await tv.waitForSelector('[data-single]')
  await startDraw(true)
  await launch()
  await phone.waitForSelector('.stick')
  await shot(tv, 'raid')
  await shot(phone, 'controller')
  await shot(second, 'controller-compact')
  await phone.tap('.swap')
  const flipped = await phone.locator('.stick').boundingBox()
  assert.ok(flipped.x > 160)
  await phone.tap('.swap')
  assert.equal(await phone.locator('.alt-pad').textContent(), 'POTKI')
  const session = await phone.context().newCDPSession(phone)
  const stick = await phone.locator('.stick').boundingBox()
  const btn = await phone.locator('.alt-pad').boundingBox()
  const touch = (positions) =>
    session.send('Input.dispatchTouchEvent', {
      type: positions.length ? 'touchStart' : 'touchEnd',
      touchPoints: positions,
    })
  const point = { x: stick.x + stick.width * 0.85, y: stick.y + stick.height * 0.5, id: 1 }
  await touch([point])
  await touch([point, { x: btn.x + btn.width * 0.5, y: btn.y + btn.height * 0.5, id: 2 }])
  await phone.waitForSelector('.alt-pad.held')
  await phone.waitForTimeout(400)
  await touch([])
  await phone.setViewportSize({ width: 844, height: 390 })
  await shot(phone, 'landscape')
  await phone.setViewportSize({ width: 390, height: 844 })
  await next()
  await phone.tap('[data-act=ready]')
  await tv.getByText('1 / 12 valmiina', { exact: false }).first().waitFor()
  await launch()
  await phone.tap('[data-act=pick]')
  await shot(tv, 'quiz')
  await shot(phone, 'answers')
  for (let i = 0; i < questions.length * 2; i++) {
    const q = questions[Math.floor(i / 2)]
    if (q.picture && i % 2 === 0) {
      for (const page of [tv, phone]) {
        const picture = page.getByRole('img', { name: q.picture.alt, exact: true })
        await picture.waitFor()
        if (q.picture.file) await picture.evaluate((img) => img.decode())
        assert.equal(await page.getByText(q.explanation).count(), 0)
      }
    }
    if (i === 4) {
      await phone.waitForSelector('.stick')
      await shot(tv, 'arena')
    }
    await next()
    if (q.picture && i % 2 === 0) {
      for (const page of [tv, phone]) await page.getByText(q.explanation).first().waitFor()
    }
    await tv.waitForTimeout(105)
  }
  await tv.waitForSelector('.results')
  await race()
  await launch()
  await phone.waitForSelector('.jump-pad[data-step=gate] .jump-hold')
  await second.waitForSelector('.jump-pad[data-step=watch]')
  await tv.waitForSelector('canvas[data-camera=jump-3d]', { timeout: 10000 })
  const hold = await phone.locator('.jump-hold').boundingBox()
  await touch([{ x: hold.x + hold.width / 2, y: hold.y + hold.height / 2, id: 1 }])
  await phone.waitForSelector('.jump-pad[data-step=run]')
  await shot(tv, 'jump-inrun')
  await phone.waitForFunction(() => document.querySelector('.jump-hold.green'), null, { timeout: 9000 })
  await touch([])
  await phone.waitForSelector('.jump-stick')
  await shot(phone, 'jump-flight-phone')
  await shot(tv, 'jump-flight')
  await phone.waitForSelector('.jump-breakdown', { timeout: 12000 })
  await tv.waitForSelector('.jump-results .jump-breakdown')
  await shot(tv, 'jump-score')
  await second.waitForSelector('.jump-pad[data-step=gate]', { timeout: 8000 })
  await finishSport()
  await podium()
  assert.deepEqual(errors, [])
  console.log('Full game passed with two touchscreen browsers and ten socket players')
} finally {
  await browser?.close()
  app.kill()
}
