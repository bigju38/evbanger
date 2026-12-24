// Coordinates are in design units. The host scales once for the viewport and pixel ratio.
export const paletteKeys = 'font text peak ticks muted accent scale digits gear-bg minor-ticks dial-middle dial-edge dial-center needle needle-shadow'.split(' ')

// Scale decorative light only. Text, tick marks and needles keep full contrast.
export let neon = .7
export function setNeon(percent) {
  neon = percent / 100
}

export function glow(ctx, x, y, width, height, color, strength) {
  if (!neon) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(width, height)
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color + '00')
  ctx.globalAlpha = neon * strength
  ctx.fillStyle = gradient
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

export function brushes(ctx, palette, flash = 0) {
  function text(value, x, y, size, width, color = palette.text, weight = 800) {
    ctx.fillStyle = color
    ctx.font = 'italic ' + weight + ' ' + size + 'px ' + palette.font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(value, x, y, width)
  }
  function line(points, color, width = 2, fill = false) {
    ctx.beginPath()
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.lineWidth = width
    ctx.strokeStyle = ctx.fillStyle = color
    if (fill) ctx.fill()
    else ctx.stroke()
  }
  function glass(frame, backdrop = false) {
    ctx.save()
    // Only Vector has moving graphics behind its panels. Blur the bounded crop,
    // keeping the border and digits outside the filter on every browser.
    if (backdrop && 'filter' in ctx) {
      const { a, d, e, f } = ctx.getTransform()
      const xs = frame.filter((_, i) => i % 2 === 0)
      const ys = frame.filter((_, i) => i % 2 === 1)
      const x = Math.min(...xs), y = Math.min(...ys)
      const w = Math.max(...xs) - x, h = Math.max(...ys) - y
      ctx.save()
      ctx.beginPath()
      for (let i = 0; i < frame.length; i += 2) ctx.lineTo(frame[i], frame[i + 1])
      ctx.clip()
      ctx.filter = 'blur(3px)'
      ctx.drawImage(ctx.canvas, x*a+e, y*d+f, w*a, h*d, x, y, w, h)
      ctx.restore()
    }
    ctx.globalAlpha = .84
    ctx.shadowColor = palette['dial-center']
    ctx.shadowBlur = 6
    line(frame, palette['dial-center'], 1, true)
    ctx.restore()
  }
  function gear(value, x, y, size, backdrop = false) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size / 100, size / 100)
    const frame = [-58,-24,-36,-46,48,-46,58,-34,58,24,36,46,-48,46,-58,34,-58,-24]
    glow(ctx, 0, 0, 110, 82, palette.accent, .28 + flash * .6)
    glass(frame, backdrop)
    line(frame, palette['gear-bg'], 1, true)
    ctx.shadowColor = palette.accent
    ctx.shadowBlur = neon * (7 + flash * 12)
    line(frame, palette.accent, 3)
    ctx.shadowBlur = 0
    text(value, 0, 5, 80, 85, palette.accent)
    ctx.restore()
  }
  function stat(label, value, x, y, width) {
    text(label.toUpperCase(), x, y - 25, 20, width, palette.muted, 700)
    text(value, x, y + 18, 38, width)
  }
  return { ctx, ...palette, ink: palette.text, text, line, gear, stat, glass }
}

export const fraction = (value, limit) => Math.max(0, Math.min(1, value / limit))
