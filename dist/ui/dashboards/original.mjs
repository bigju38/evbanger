import { glow, neon } from './draw.mjs?v=43'
import { t } from '../i18n.mjs?v=43'

const angle = rpm => (143 + rpm * 0.03175) * Math.PI / 180

function arc(c, radius, width, color, from = 0, to = 8000) {
  c.beginPath()
  c.arc(0, 0, radius, angle(from), angle(to))
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

export function mountOriginal() {
  const dial = document.getElementById('gauge')
  const face = document.createElement('canvas')
  face.setAttribute('aria-hidden', 'true')
  face.width = face.height = 1400
  dial.before(face)
  let resolution = Math.min(1400, Math.ceil(dial.clientWidth * devicePixelRatio))
  dial.width = dial.height = resolution
  const ctx = face.getContext('2d')
  ctx.translate(700, 700)
  ctx.scale(2, 2)
  // Cache moving parts when repainting the face, outside the animation loop.
  let grid, accent, needleShadow, glowStart, glowEnd, needle

  function refresh(style) {
    const color = name => style.getPropertyValue('--' + name).trim()
    grid = color('grid')
    accent = color('accent')
    needleShadow = color('needle-shadow')
    glowStart = color('glow-start')
    glowEnd = color('glow-end')
    needle = color('needle')
    ctx.save()
    ctx.clearRect(-350, -350, 700, 700)
    const shade = ctx.createRadialGradient(0, 0, 135, 0, 0, 333)
    shade.addColorStop(0, color('dial-center'))
    shade.addColorStop(0.7, color('dial-middle'))
    shade.addColorStop(0.96, color('dial-edge'))
    shade.addColorStop(1, color('dial-rim'))
    ctx.fillStyle = shade
    ctx.beginPath()
    ctx.arc(0, 0, 333, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = neon * .45
    for (let i = 0; i < 100; i++) arc(ctx, 344, 7, accent, i * 80, i * 80 + 51)
    ctx.globalAlpha = 1
    arc(ctx, 334, 2, color('outer-ring'))
    arc(ctx, 327, 1, color('inner-ring'))
    arc(ctx, 316, 6, color('scale'))
    arc(ctx, 316, 6, accent, 6500)
    arc(ctx, 239, 1, '#ffffff1a')
    arc(ctx, 196, 1, '#ffffff12', 500, 7500)
    for (let i = 0; i <= 160; i++) {
      const rpm = i * 50
      const major = i % 20 === 0
      const medium = i % 10 === 0
      ctx.save()
      ctx.rotate(angle(rpm))
      ctx.fillStyle = rpm >= 6500 ? accent : major ? color('contrast') : medium ? color('ticks') : color('minor-ticks')
      const width = major ? 5 : medium ? 3 : 1.6
      ctx.fillRect(306, -width / 2, major ? -25 : medium ? -18 : -10, width)
      ctx.restore()
      if (major) {
        ctx.font = 'italic 700 34px ' + color('font')
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = rpm >= 6500 ? accent : color('digits')
        ctx.fillText(i / 20, 260 * Math.cos(angle(rpm)), 260 * Math.sin(angle(rpm)))
      }
    }
    ctx.fillStyle = color('unit')
    ctx.font = 'bold 16px ' + color('font')
    ctx.fillText(t('scale'), 0, -160)
    // Fade the bottom of the housing where the dial opens.
    ctx.globalCompositeOperation = 'destination-in'
    const fade = ctx.createLinearGradient(0, 190, 0, 315)
    fade.addColorStop(0, '#000')
    fade.addColorStop(1, 'transparent')
    ctx.fillStyle = fade
    ctx.fillRect(-350, -350, 700, 700)
    ctx.restore()
  }

  const screen = dial.getContext('2d')
  function resize() {
    const size = Math.min(1400, Math.ceil(dial.clientWidth * devicePixelRatio))
    if (size && size !== resolution) dial.width = dial.height = resolution = size
  }

  function draw({ rpm }) {
    screen.clearRect(0, 0, dial.width, dial.height)
    screen.save()
    screen.scale(resolution / 700, resolution / 700)
    screen.translate(350, 350)
    screen.save()
    screen.globalAlpha = neon
    screen.shadowColor = accent
    screen.shadowBlur = resolution / 38
    arc(screen, 334, 8, accent, 0, rpm)
    screen.shadowBlur = 0
    arc(screen, 200, 2, accent, 0, rpm)
    for (let i = 0; i < 20 && rpm > i * 54; i++) {
      screen.globalAlpha = neon * .5 * (1 - i / 20) ** 2
      arc(screen, 220, 32, accent, Math.max(0, rpm - (i + 1) * 54), rpm - i * 54)
    }
    screen.rotate(angle(rpm))
    glow(screen, 315, 0, 95, 98, accent, .85)
    glow(screen, 325, 0, 12, 72, accent, 1)
    screen.restore()
    screen.shadowBlur = resolution / 65 * neon / .7
    screen.shadowColor = needleShadow
    arc(screen, 316, 7, accent, 0, rpm)
    screen.rotate(angle(rpm))
    const needleGradient = screen.createLinearGradient(135, 0, 320, 0)
    needleGradient.addColorStop(0, glowStart)
    needleGradient.addColorStop(1, glowEnd)
    screen.fillStyle = needleGradient
    screen.beginPath()
    screen.moveTo(132, 0)
    screen.lineTo(308, -37)
    screen.lineTo(308, 0)
    screen.fill()
    screen.beginPath()
    screen.moveTo(146, 0)
    screen.lineTo(325, -6)
    screen.lineTo(330, 0)
    screen.lineTo(325, 6)
    screen.fillStyle = needle
    screen.fill()
    screen.restore()
  }

  const graph = document.getElementById('graph').getContext('2d')
  const history = new Float32Array(100)
  function plot(accel, reset = false) {
    if (reset) history.fill(0)
    history.copyWithin(0, 1)
    history[99] = accel
    graph.clearRect(0, 0, 600, 128)
    graph.fillStyle = grid
    for (let x = 0; x < 600; x += 30) graph.fillRect(x, 0, 1, 128)
    for (let y = 0; y < 128; y += 32) graph.fillRect(0, y, 600, 1)
    graph.beginPath()
    for (let i = 0; i < history.length; i++) graph.lineTo(i * 6, 64 - history[i] * 8)
    graph.strokeStyle = graph.fillStyle = accent
    graph.lineWidth = 4
    graph.stroke()
    graph.beginPath()
    graph.arc(593, 64 - accel * 8, 7, 0, 2 * Math.PI)
    graph.fill()
  }

  function preview(canvas, data, palette) {
    const ctx = canvas.getContext('2d')
    ctx.drawImage(face, 140, 0, 220, 220)
    ctx.fillStyle = palette.text
    ctx.textAlign = 'center'
    ctx.font = 'italic bold 52px ' + palette.font
    ctx.fillText(data.speed, 250, 116)
    ctx.font = 'bold 19px ' + palette.font
    ctx.fillText(data.accel, 65, 110)
    ctx.fillText(data.trip, 435, 110)
    ctx.fillStyle = palette.accent
    ctx.fillText(data.gear, 250, 160)
  }

  return { resize, draw, refresh, plot, preview }
}
