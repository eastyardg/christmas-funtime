import { createServer } from 'node:http'
import { createServer as createSecureServer } from 'node:https'
import { wifiTLS } from './tools/wifi-tls.js'
import { readFile, stat } from 'node:fs/promises'
import { parseEnv, promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { networkInterfaces } from 'node:os'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { WebSocketServer, WebSocket } from 'ws'
import QRCode from 'qrcode'
import { Room } from './room.js'
import { questions } from './games/questions.js'

const winterTest = process.argv.includes('--winter')
const privateTest = winterTest || process.argv.includes('--tailscale')
const wifiOnly = process.argv.includes('--wifi')
const https = process.argv.includes('--https')
if (https && !wifiOnly) throw new Error('Use npm run wifi:https for local Wi-Fi HTTPS.')
const localHostOnly = privateTest || wifiOnly
if (wifiOnly && privateTest) throw new Error('Choose either Wi-Fi or Tailscale hosting.')
if (localHostOnly && (process.env.BIND || process.env.PUBLIC_URL || process.env.HOST_KEY)) {
  throw new Error('Unset BIND, PUBLIC_URL and HOST_KEY for local TV hosting.')
}
export const room = new Room()
const port = Number(process.env.PORT || (winterTest ? 2413 : 2412))
const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
const adapters = Object.entries(process.env.PUBLIC_URL ? {} : networkInterfaces()).flatMap(([name, addrs]) =>
  addrs.filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ name, ip: a.address })),
)
function tailnetAddress() {
  const status = JSON.parse(
    execFileSync('tailscale', ['status', '--json', '--peers=false'], {
      encoding: 'utf8',
      timeout: 5000,
    }),
  )
  const active = adapters.find((a) => status.TailscaleIPs?.includes(a.ip))
  if (status.BackendState !== 'Running' || !active) {
    throw new Error('Connect Tailscale on this laptop first. No game port was opened.')
  }
  return active
}
function privateOrigin() {
  const config = JSON.parse(execFileSync('tailscale', ['serve','status','--json'], {encoding:'utf8',timeout:5000}))
  for (const route of [config,...Object.values(config.Foreground || {})]) {
    for (const [host, web] of Object.entries(route.Web || {})) {
      if (web.Handlers?.['/']?.Proxy === 'http://127.0.0.1:' + port &&
          route.TCP?.[host.split(':').at(-1)]?.HTTPS && !route.AllowFunnel?.[host]) {
        return 'https://' + host
      }
    }
  }
  throw new Error('Start private Tailscale Serve for 127.0.0.1:' + port + ' first.')
}
const wifi = adapters.find((a) => /^wl/.test(a.name))
if (wifiOnly && !wifi) throw new Error('No Wi-Fi IPv4 address found on a wl* interface. Connect to Wi-Fi first.')
const address = privateTest
  ? tailnetAddress()
  : wifi || adapters.find((a) => /^en|^eth/.test(a.name)) || adapters[0]
const origin = winterTest ? privateOrigin() : process.env.PUBLIC_URL
  ? new URL(process.env.PUBLIC_URL).origin
  : 'http://' + (address?.ip || 'localhost') + ':' + port
const joinURL = origin + '/play'
const httpsPort = Number(process.env.HTTPS_PORT || 2414)
const secureURL = https ? 'https://' + address.ip + ':' + httpsPort + '/play' : undefined
// Never put the network password in public assets or a shared room snapshot.
async function localWifiDetails() {
  try {
    const config = parseEnv(await readFile(new URL('./.env.wifi', import.meta.url), 'utf8'))
    if (config.WIFI_NAME && config.WIFI_PASSWORD)
      return { name: config.WIFI_NAME, password: config.WIFI_PASSWORD }
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Could not read local Wi-Fi display settings.')
  }
}
const wifiDetails = wifiOnly ? await localWifiDetails() : undefined
const key = process.env.HOST_KEY || randomUUID()
const makeQR = (url) => QRCode.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'M' })
const codes = new Map([['/qr.svg', await makeQR(joinURL)]])
if (secureURL) codes.set('/qr-https.svg', await makeQR(secureURL))
const types = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  png: 'image/png',
  jpg: 'image/jpeg',
  mp3: 'audio/mpeg',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
}

// Three's minified entry imports three.core.min.js relative to its URL.
const threeFiles = new Map([
  ['/winter/three.module.js', 'three.module.min.js'],
  ['/winter/three.core.min.js', 'three.core.min.js'],
])
const compress = promisify(gzip)
const compressed = new Map()
async function serve(req, res) {
  try {
    let path = new URL(req.url, 'http://localhost').pathname
    if (['/', '/tv', '/play'].includes(path)) path = '/index.html'
    const type = types[path.split('.').pop()]
    if (!type || !/^\/[\w./-]+$/.test(path) || path.includes('..')) throw Error()
    const headers = {
      'Content-Type': type,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    }
    if (codes.has(path)) return res.writeHead(200, headers).end(codes.get(path))
    const module = threeFiles.get(path)
    const file = new URL(module ? './node_modules/three/build/' + module : './public' + path, import.meta.url)
    const { size, mtimeMs } = await stat(file)
    const tag = `W/"${size}-${mtimeMs}"`
    headers.ETag = tag
    headers.Vary = 'Accept-Encoding'
    if (req.headers['if-none-match'] === tag) return res.writeHead(304, headers).end()
    let content
    if (size >= 1024 && type.startsWith('text/') && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'])) {
      headers['Content-Encoding'] = 'gzip'
      // Share a single compression job when a whole room loads the same course.
      if (compressed.get(file.href)?.tag !== tag) {
        const body = readFile(file).then((bytes) => compress(bytes))
        compressed.set(file.href, { tag, body })
        body.catch(() => compressed.delete(file.href))
      }
      content = await compressed.get(file.href).body
    } else content = await readFile(file)
    res.writeHead(200, headers)
    res.end(content)
  } catch {
    res.writeHead(404).end()
  }
}

const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 })
function upgrade(req, socket, head) {
  const allowed = [
    origin,
    'http://' + req.headers.host,
    'https://' + req.headers.host,
  ]
  if (req.url !== '/ws' || (req.headers.origin && !allowed.includes(req.headers.origin)))
    return socket.destroy()
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
}

const owners = new Map()
function send(ws, msg) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg))
}
wss.on('connection', (ws, req) => {
  ws.alive = true
  ws.on('error', () => ws.terminate())
  ws.on('pong', () => (ws.alive = true))
  let frames = 0,
    start = Date.now()
  ws.on('message', (raw) => {
    const now = Date.now()
    if (now - start > 1000) {
      start = now
      frames = 0
    }
    if (++frames > 90) return
    let m
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    if (!m || typeof m !== 'object') return
    if (m.type === 'hello' && !ws.joined) {
      if (m.tv) {
        ws.host =
          (!localHostOnly && key === m.key) ||
          (!process.env.PUBLIC_URL &&
            !process.env.HOST_KEY &&
            (!localHostOnly || local.includes(req.socket.localAddress)) &&
            local.includes(req.socket.remoteAddress) &&
            !req.headers['x-forwarded-for'] &&
            !req.headers['tailscale-user-login'] &&
            /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host))
        send(ws, {
          type: 'welcome', joinURL, secureURL, host: ws.host, quizCount: questions.length,
          wifiDetails: ws.host ? wifiDetails : undefined,
        })
      } else {
        const { player, token, error } = room.join(m.name, m.token)
        if (error) return send(ws, { type: 'error', error })
        const prev = owners.get(player)
        owners.set(player, ws)
        if (prev) {
          room.stop(player.id, now)
          prev.close(4001, 'Opened elsewhere')
        }
        ws.player = player
        send(ws, { type: 'welcome', token })
      }
      ws.joined = true
      return
    }
    if (!ws.joined || m.round !== room.round) return
    if (ws.host && m.type === 'host') {
      if (m.action === 'judge') return room.engine?.judge?.(m)
      if (m.action === 'next' && room.engine) {
        const current = room.engine.view(null, now)
        if (m.until !== current.until) return
        if (current.phase === 'judge' && (m.turn !== current.round || m.revision !== current.revision)) return
      }
      const target = room.players.find((p) => p.id === m.id)
      room.host(m.action, now, m.id, m.mode)
      if (target && !room.players.includes(target)) owners.get(target)?.close(4002)
    }
    if (ws.player && owners.get(ws.player) === ws) {
      if (m.type === 'leave' && room.phase === 'lobby') {
        room.remove(ws.player)
        ws.close(4002)
      } else room.input(ws.player, m, now)
    }
  })
  ws.on('close', () => {
    if (ws.player && owners.get(ws.player) === ws) {
      owners.delete(ws.player)
      room.disconnect(ws.player, Date.now())
    }
  })
})

let last = Date.now()
setInterval(() => {
  const now = Date.now()
  room.tick(now, Math.max(0, Math.min(0.1, (now - last) / 1000)))
  last = now
  for (const ws of wss.clients) {
    if (!ws.joined || ws.readyState !== WebSocket.OPEN || ws.bufferedAmount > 64000) continue
    const state = JSON.stringify(room.view(ws.player || null, now))
    if (state === ws.last) continue
    ws.last = state
    ws.send('{"type":"state","now":' + now + ',"s":' + state + '}')
  }
}, 1000 / 30)
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) ws.terminate()
    else {
      ws.alive = false
      ws.ping()
      send(ws, { type: 'sync', now: Date.now() })
    }
  }
}, 5000)
// All listeners share one room. Explicit network modes never use a wildcard bind.
const bindings = winterTest
  ? ['127.0.0.1']
  : localHostOnly
    ? ['127.0.0.1', address.ip]
    : [process.env.BIND || '0.0.0.0']
function listen(server, host, port) {
  return new Promise((resolve, reject) => {
    server.on('upgrade', upgrade).once('error', reject).listen(port, host, resolve)
  })
}
const tls = https && wifiTLS(address.ip)
await Promise.all([
  ...bindings.map((host) => listen(createServer(serve), host, port)),
  ...(tls ? [listen(createSecureServer(tls, serve), address.ip, httpsPort)] : []),
])
console.log('TV      http://localhost:' + port + '/tv')
console.log('Phones  ' + joinURL)
if (secureURL) console.log('HTTPS   ' + secureURL)
if (process.env.PUBLIC_URL || process.env.HOST_KEY) console.log('Host    ' + origin + '/tv#' + key)
if (!address && !process.env.PUBLIC_URL) console.warn('No LAN found. Set PUBLIC_URL for phone play.')
