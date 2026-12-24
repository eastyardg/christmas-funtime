import { execFileSync } from 'node:child_process'
import { X509Certificate } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { isIPv4 } from 'node:net'
import { fileURLToPath } from 'node:url'

// Issue one short-lived server certificate. Only its key and the two public
// certificates survive setup. Never serve the trust anchor over plain HTTP.
export function wifiTLS(ip, base = fileURLToPath(new URL('../.wifi-tls', import.meta.url))) {
  if (!isIPv4(ip)) throw new Error('Expected a Wi-Fi IPv4 address')
  const dir = base + '/' + ip
  if (!existsSync(dir)) {
    mkdirSync(base, { recursive: true, mode: 0o700 })
    const cwd = mkdtempSync(base + '/setup-')
    const openssl = (...args) => execFileSync('openssl', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    const key = ['-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes']
    try {
      openssl(
        'req',
        '-new',
        '-x509',
        ...key,
        '-days',
        '7',
        '-subj',
        '/CN=Christmas Funtime Wi-Fi ' + ip,
        '-addext',
        'basicConstraints=critical,CA:TRUE,pathlen:0',
        '-addext',
        'keyUsage=critical,keyCertSign',
        '-keyout',
        'issuer.key',
        '-out',
        'Christmas-WiFi.crt',
      )
      openssl('req', '-new', ...key, '-subj', '/CN=' + ip, '-keyout', 'server.key', '-out', 'server.csr')
      writeFileSync(
        cwd + '/extensions',
        [
          'basicConstraints=critical,CA:FALSE',
          'keyUsage=critical,digitalSignature',
          'extendedKeyUsage=serverAuth',
          'subjectAltName=IP:' + ip,
        ].join('\n'),
      )
      openssl(
        'x509',
        '-req',
        '-in',
        'server.csr',
        '-CA',
        'Christmas-WiFi.crt',
        '-CAkey',
        'issuer.key',
        '-days',
        '7',
        '-extfile',
        'extensions',
        '-out',
        'server.pem',
      )
      for (const file of ['issuer.key', 'server.csr', 'extensions']) unlinkSync(cwd + '/' + file)
      renameSync(cwd, dir)
    } finally {
      if (existsSync(cwd)) rmSync(cwd, { recursive: true, force: true })
    }
  }
  const ca = dir + '/Christmas-WiFi.crt'
  const root = new X509Certificate(readFileSync(ca))
  const cert = readFileSync(dir + '/server.pem')
  const leaf = new X509Certificate(cert)
  if (!leaf.checkIP(ip) || !leaf.verify(root.publicKey) || Date.parse(root.validTo) <= Date.now()) {
    throw new Error('Move the expired or invalid certificate folder ' + dir + ' aside and restart.')
  }
  console.log('Phone trust certificate', ca)
  console.log('SHA-256', root.fingerprint256)
  return { cert, key: readFileSync(dir + '/server.key') }
}
