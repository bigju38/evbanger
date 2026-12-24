// Coordinates are in design units. The host scales once for the viewport and pixel ratio.
export const paletteKeys = 'font text ticks muted accent scale digits gear-bg minor-ticks dial-middle dial-edge dial-center needle needle-shadow'.split(' ')

export function brushes(ctx, palette) {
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
  function gear(value, x, y, size) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size / 100, size / 100)
    const frame = [-58,-24,-36,-46,48,-46,58,-34,58,24,36,46,-48,46,-58,34,-58,-24]
    line(frame, palette['gear-bg'], 1, true)
    line(frame, palette.accent, 3)
    text(value, 0, 5, 80, 85, palette.accent)
    ctx.restore()
  }
  function stat(label, value, x, y, width) {
    text(label.toUpperCase(), x, y - 25, 20, width, palette.muted, 700)
    text(value, x, y + 18, 38, width)
  }
  return { ctx, ...palette, ink: palette.text, text, line, gear, stat }
}

export const fraction = (value, limit) => Math.max(0, Math.min(1, value / limit))
