import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// Keep the grain, drawing and coastline identical after context recovery.
export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function paint(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), randomSequence(509))
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.anisotropy = 4
  return map
}

export function grain(wood = false) {
  return paint(512, 512, (ctx, random) => {
    ctx.fillStyle = '#eae6df'
    ctx.fillRect(0, 0, 512, 512)
    for (let size = 4; size <= 512; size *= 2) {
      const field = document.createElement('canvas')
      field.width = wood ? Math.max(2, size / 32) : size
      field.height = size
      const layer = field.getContext('2d')
      const noise = layer.createImageData(field.width, size)
      for (let i = 0; i < noise.data.length; i += 4) {
        const value = random() * 255
        noise.data.set([value, value, value, 255], i)
      }
      layer.putImageData(noise, 0, 0)
      ctx.globalAlpha = wood ? .14 : (size < 512 ? .032 : .092)
      ctx.drawImage(field, 0, 0, 512, 512)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = '#35251233'
    for (let i = 0; i < 2500; i++) {
      ctx.fillRect(random() * 512, random() * 512, wood ? random() * 60 : random() * 2, random() * 1.5)
    }
  })
}

export function plan() {
  return paint(1024, 720, ctx => {
    ctx.fillStyle = '#fffdf5'
    ctx.fillRect(0, 0, 1024, 720)
    ctx.strokeStyle = ctx.fillStyle = '#4d504a'
    ctx.strokeRect(32, 32, 960, 656)
    for (let x = 70; x < 930; x += 74) ctx.fillRect(x, 68, 1, 566)
    for (let y = 100; y < 630; y += 86) ctx.fillRect(54, y, 856, 1)
    ctx.lineWidth = 9
    for (const rect of [[142, 184, 518, 344], [660, 270, 147, 258], [216, 270, 225, 175], [512, 354, 148, 174]]) {
      ctx.strokeRect(...rect)
    }
    ctx.lineWidth = 2
    for (let i = 0; i < 15; i++) ctx.strokeRect(141 + i * 11, 445, 11, 80)
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.arc(734, 160, 37 + i * 9, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.font = '22px serif'
    ctx.fillText('TIDE COURT     /     PLAN     01', 656, 665)
  })
}

// A painted distant horizon behind the window. All nearby geometry has real depth.
export function seascape(dusk = false) {
  return paint(3072, 1024, (ctx, random) => {
    const horizon = 520
    const sky = ctx.createLinearGradient(0, 0, 0, 1024)
    const daylight = [[0, '#77adca'], [.3, '#b8d7e3'], [.506, '#fff2d6'], [.508, '#719aa7'], [.64, '#80b1b8'], [1, '#376d7f']]
    const twilight = [[0, '#142851'], [.42, '#35558a'], [.484, '#7478a1'], [.506, '#d5a28a'], [.508, '#344562'], [.64, '#293e62'], [1, '#1d2c49']]
    for (const [stop, color] of dusk ? twilight : daylight) {
      sky.addColorStop(stop, color)
    }
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 3072, 1024)
    if (dusk) {
      ctx.save()
      ctx.translate(1554, 516)
      ctx.scale(3.1, 1)
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 42)
      glow.addColorStop(0, '#ffb779ba')
      glow.addColorStop(1, '#ffb77900')
      ctx.fillStyle = glow
      ctx.fillRect(-42, -42, 84, 46)
      ctx.restore()
    }
    for (let i = 0; i < 38000; i++) {
      const y = random() ** 2 * 504, x = random() * 3072
      ctx.fillStyle = random() > .5 ? (dusk ? '#d5cbf41a' : '#f5ffff29') : '#08637520'
      ctx.fillRect(x, horizon + y, random() * (5 + y * .095), .6 + y * .004)
      if (Math.abs(x - 1830) < random() ** 4 * (230 + y)) {
        ctx.fillStyle = dusk ? '#f6bc923a' : '#fffae5be'
        ctx.fillRect(x, horizon + y, 1 + random() * 9, 1.25)
      }
    }
    function cape(edge, base, scale, direction, color) {
      ctx.beginPath()
      ctx.moveTo(edge, base)
      let rough = 0
      for (let i = 0; i < 2300; i++) {
        const x = edge + i * direction
        rough = .968 * rough + (random() - .5) * 4
        const rise = Math.min(1, i / 300)
        const height = i * .235 + rise * (43 * Math.sin(i / 96) + 20 * Math.sin(i / 35) + 7 * Math.cos(i / 13) + rough)
        ctx.lineTo(x, base - height * scale)
      }
      ctx.lineTo(edge + direction * 2300, base + 14)
      ctx.fillStyle = dusk ? ({ '#adbec1': '#727491', '#819ba3': '#565a79', '#546f71': '#353d54', '#8a9d9a': '#535671', '#516e6e': '#363c55' })[color] : color
      ctx.fill()
    }
    cape(1890, 522, .68, -1, '#adbec1')
    cape(1705, 526, 1.02, -1, '#819ba3')
    cape(1300, 551, 1.7, -1, '#546f71')
    cape(1850, 538, 1.25, 1, '#8a9d9a')
    cape(2090, 572, 1.5, 1, '#516e6e')
  })
}
