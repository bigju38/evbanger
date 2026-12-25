import { fraction, glow, neon } from './draw.mjs?v=43'

export function twin(p, d, compact, tall) {
  const { ctx, text, line, gear, stat, accent } = p
  function dial(x, value, step, unit, tach) {
    ctx.save()
    ctx.translate(tall ? 300 : x, tall ? (tach ? 204 : 796) : compact ? 172 : 204)
    if (compact && !tall) ctx.scale(.77, .77)
    const metal = ctx.createLinearGradient(0, -190, 0, 190)
    for (const [stop, color] of [[0,p.digits],[.35,p['minor-ticks']],[.7,p.scale],[1,p.ticks]]) metal.addColorStop(stop, color)
    const shade = ctx.createRadialGradient(0, 0, 10, 0, 0, 188)
    shade.addColorStop(0, p['dial-middle'])
    shade.addColorStop(1, p['dial-edge'])
    function circle(radius, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, 2 * Math.PI)
      ctx.fill()
    }
    circle(191, metal)
    circle(187, shade)
    const angle = f => Math.PI * (.75 + 1.5 * f)
    for (let i = 0; i <= 80; i++) {
      const a = angle(i / 80)
      const major = i % 10 === 0
      const inner = major ? 154 : i % 5 ? 172 : 165
      const color = tach && i >= 65 ? accent : major ? p.digits : p.ticks
      const x = Math.cos(a), y = Math.sin(a)
      line([inner*x,inner*y,179*x,179*y], color, major ? 4 : 1.5)
      if (major) text(i / 10 * (tach ? 1 : step), 131*x, 131*y, 25, 54, color)
    }
    if (Number.isFinite(value)) {
      const a = angle(fraction(value, step * 8))
      ctx.save()
      ctx.globalAlpha = neon
      ctx.shadowColor = accent
      ctx.shadowBlur = 12
      ctx.strokeStyle = accent
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.arc(0, 0, 184, angle(0), a)
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.lineWidth = 5
      ctx.beginPath()
      for (let i = 0; i < 96 && angle(i / 96) < a; i++) {
        const start = angle(i / 96)
        ctx.moveTo(109 * Math.cos(start), 109 * Math.sin(start))
        ctx.arc(0, 0, 109, start, Math.min(start + .031, a))
      }
      ctx.stroke()
      ctx.globalAlpha = 1
      ctx.rotate(a)
      glow(ctx, 178, 0, 74, 73, accent, .95)
      glow(ctx, 178, 0, 8, 39, p.ink, .75)
      ctx.shadowColor = p['needle-shadow']
      ctx.shadowBlur = 10 * neon
      line([-22,-5,176,0,-22,5], p.needle, 1, true)
      ctx.restore()
    }
    glow(ctx, 0, 0, 74, 74, accent, .54)
    ctx.beginPath()
    ctx.arc(0, 0, 22, 0, 2 * Math.PI)
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    ctx.stroke()
    circle(14, metal)
    circle(8, p['dial-center'])
    text(value, 0, 88, tach ? 45 : 56, 117)
    text(unit, 0, 128, 22, 126, p.ticks)
    ctx.restore()
  }
  dial(compact ? 150 : 200, d.rpm, 1000, d.rpmUnit, true)
  dial(compact ? 450 : 800, d.speed, d.imperial ? 20 : 30, d.speedUnit, false)
  if (!tall) {
    ctx.save()
    const y = compact ? 350 : 108
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = (compact ? 300 : 500) + sign * (61 + i * 9)
        ctx.globalAlpha = neon * (.2 + .8 * ((i / 5 - d.phase + 1) % 1) ** 3)
        line([x,y-19,x+sign*7,y,x,y+19], accent, 3)
      }
    }
    ctx.restore()
  }
  if (tall) {
    gear(d.gear, 300, 500, 94)
    stat(d.accelLabel, d.accel, 117, 500, 203)
    stat(d.tripLabel, d.trip, 483, 500, 203)
    return
  }
  gear(d.gear, compact ? 300 : 500, compact ? 350 : 108, 86)
  stat(d.accelLabel, d.accel, compact ? 150 : 500, compact ? 465 : 226, compact ? 265 : 201)
  stat(d.tripLabel, d.trip, compact ? 450 : 500, compact ? 465 : 324, compact ? 265 : 201)
}
