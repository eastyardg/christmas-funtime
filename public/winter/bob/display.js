const radians = 180 / Math.PI

function details(s) {
  const one = (value) => value.toFixed(1)
  return [
    Math.round(1 / s.step) + ' Hz   ' + one(s.speed * 3.6) + ' km/h    ' + Math.round(s.metres) + ' m',
    'Jyrkkyys ' + one(100 * Math.tan(s.grade)) + '%   Kallistus ' + one(s.bank * radians) + '°',
    'Kaarevuus ' + s.curvature.toFixed(4) + ' /m',
    'Edessä V/O ' + s.loads[0] + ' / ' + s.loads[1] + ' N',
    'Takana V/O ' + s.loads[2] + ' / ' + s.loads[3] + ' N',
    'Luisto ' + one(s.slip) + ' m/s   CG ' + one(s.cg * 100) + ' cm',
    'Kierto ' + one(s.roll * radians) + '°   Sivu ' + one(s.lateral) + ' m/s²',
    'ω R/P/Y ' + s.angular.map(one).join(' ') + ' rad/s',
    'Isku ' + s.impact + ' N·s   Nousu ' + one(s.lift) + ' m',
  ].join('\n')
}

export function sledDisplay(root) {
  const balance = document.createElement('span')
  balance.className = 'bob-balance'
  const debug = document.createElement('pre')
  debug.className = 'bob-debug'
  debug.hidden = !new URLSearchParams(location.search).has('debug')
  function key(e) {
    if (!e.repeat && e.code === 'KeyD') debug.hidden = !debug.hidden
  }
  window.addEventListener('keydown', key)
  root.append(balance, debug)
  return {
    update(s) {
      const percent = Math.round(s.balance * 100)
      balance.style.color = percent > 55 ? '#aafdd9' : percent > 30 ? '#ffde69' : '#ff8480'
      balance.textContent = (s.boost ? 'VAUHTI · ' : '') + 'Tasapaino ' + percent + ' %'
      if (!debug.hidden) debug.textContent = details(s)
    },
    dispose() {
      window.removeEventListener('keydown', key)
      balance.remove()
      debug.remove()
    },
  }
}

// A no-WebGL device can still see its runner position, team lean and balance.
export function instrumentView(canvas) {
  const ctx = canvas.getContext('2d')
  return {
    update(s) {
      ctx.fillStyle = '#061d39'
      ctx.fillRect(0, 0, 400, 320)
      ctx.save()
      ctx.translate(200, 143)
      ctx.rotate(s.bank * 0.52)
      ctx.strokeStyle = '#abe6ff'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.arc(0, -94, 147, 0.14, Math.PI - 0.14)
      ctx.stroke()
      const a = s.u * 0.34
      ctx.translate(Math.sin(a) * 130, Math.cos(a) * 130 - 94)
      ctx.rotate(-a)
      ctx.fillStyle = s.scrape ? '#ff6649' : '#b0ff3e'
      ctx.fillRect(-21, -16, 42, 28)
      ctx.fillStyle = '#f9ffff'
      ctx.beginPath()
      ctx.arc(s.lean * 12, -21, 14, 0, 2 * Math.PI)
      ctx.fill()
      ctx.restore()
    },
    suspend() {},
    dispose() {},
  }
}
