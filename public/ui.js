const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = (str) => String(str).replace(/[&<>"']/g, (c) => entities[c])
export const portrait = (p) => `<img class="portrait" alt="" src="/assets/portraits/${p.avatar}.png">`
export const actor = (p, moving = false) =>
  `<img class="actor ${moving ? 'walking' : ''}" style="--step:url(/assets/actors/${p.avatar}-step.png)" alt="" src="/assets/actors/${p.avatar}-idle.png">`
export const clock = (until) => `<span data-time="${Number(until)}"></span>`
let offset = 0
export const serverTime = () => Date.now() + offset
export function sync(now) {
  offset = now - Date.now()
}
export function clocks() {
  const now = serverTime()
  for (const span of document.querySelectorAll('[data-time]')) {
    const time = String(Math.max(0, Math.ceil((Number(span.dataset.time) - now) / 1000)))
    if (span.textContent !== time) span.textContent = time
  }
}
setInterval(clocks, 100)
let transmit = () => {}
export function connect(fn) {
  transmit = fn
}
export function send(action, extra = {}) {
  transmit({ type: 'act', action, ...extra })
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]')
  if (btn) send(btn.dataset.act, btn.dataset.value === undefined ? {} : { value: btn.dataset.value })
})
let stop = () => {}
export function stopStick() {
  stop()
}
window.addEventListener('blur', stopStick)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopStick()
})
function stick(base) {
  const cap = base.firstElementChild
  let finger = null,
    repeat,
    x = 0,
    y = 0
  function move() {
    transmit({ type: 'move', x, y })
  }
  function drag(e) {
    if (finger !== e.pointerId) return
    const r = base.getBoundingClientRect()
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2
    const distance = Math.hypot(dx, dy),
      travel = r.width * 0.31
    const length = Math.min(distance, travel)
    const power = Math.max(0, (length / travel - 0.12) / 0.88)
    const nx = dx / (distance || 1),
      ny = dy / (distance || 1)
    x = nx * power
    y = ny * power
    cap.style.transform = `translate(${nx * length}px,${ny * length}px)`
  }
  stop = (e) => {
    if (finger === null || (e && finger !== e.pointerId)) return
    clearInterval(repeat)
    finger = null
    cap.style.transform = ''
    x = y = 0
    move()
  }
  base.onpointerdown = (e) => {
    if (finger !== null) return
    finger = e.pointerId
    base.setPointerCapture(finger)
    drag(e)
    move()
    repeat = setInterval(() => (base.isConnected ? move() : stop()), 50)
  }
  base.onpointermove = drag
  base.onlostpointercapture = base.onpointerup = base.onpointercancel = stop
}
function bindPad(btn, action) {
  btn.onpointerdown = (e) => {
    if (btn.classList.contains('held')) return
    btn.setPointerCapture(e.pointerId)
    btn.classList.add('held')
    send(action)
    navigator.vibrate?.(12)
  }
  btn.onlostpointercapture = btn.onpointerup = btn.onpointercancel = () => btn.classList.remove('held')
  btn.onclick = (e) => {
    if (!e.detail) send(action)
  }
}
export function controller(root, { cue, feedback, primary, secondary, html = '' }) {
  if (!root.querySelector('.controls')) {
    stopStick()
    root.innerHTML = `<section class="controls">
      <div class="ctrl-copy"><h2></h2><p></p><div class="ctrl-extra"></div></div>
      <div class="pads"><div class="stick" aria-label="Ohjaussauva"><i></i></div>
      <button class="main-pad"></button><button class="alt-pad"></button></div>
      <button class="swap">⇄ Vaihda puolta</button></section>`
    stick(root.querySelector('.stick'))
    bindPad(root.querySelector('.main-pad'), 'primary')
    bindPad(root.querySelector('.alt-pad'), 'secondary')
    const pads = root.querySelector('.pads')
    pads.classList.toggle('flipped', localStorage.lefty === '1')
    root.querySelector('.swap').onclick = () =>
      (localStorage.lefty = pads.classList.toggle('flipped') ? '1' : '0')
  }
  for (const [selector, text] of [
    ['.ctrl-copy h2', cue],
    ['.ctrl-copy p', feedback],
    ['.main-pad', primary],
    ['.alt-pad', secondary],
  ]) {
    const el = root.querySelector(selector)
    el.hidden = !text
    if (el.textContent !== (text || '')) el.textContent = text || ''
  }
  const extra = root.querySelector('.ctrl-extra')
  if (extra.lastHTML !== html) {
    extra.lastHTML = html
    extra.innerHTML = html
  }
}
