import { fraction, glow, neon } from './draw.mjs?v=40'

export function apex(p, d, compact, tall) {
  const { ctx, text, gear, line, accent } = p
  const width = compact ? 600 : 1000
  const step = (width - 100) / 48
  const lit = Math.round(fraction(d.rpm, 8000) * 48)
  const shift = d.rpm >= 6500
  ctx.save()
  ctx.globalAlpha = neon
  ctx.shadowColor = accent
  ctx.shadowBlur = 8
  for (let i = 0; i < 24; i++) {
    const x = 50 + i * step * 2
    line([x,9,x+step*1.72,9], i * 2 < lit ? accent : p.scale, 5)
  }
  ctx.restore()
  for (let i = 0; i <= 8; i++) {
    const x = 70 + i * step * 6
    text(i, x, 45, 33, 40, shift || i >= 7 ? accent : p.ink)
    line([x,68,x-5,79], p.ticks, 3)
  }
  ctx.save()
  ctx.translate(65, 85)
  ctx.transform(1, 0, -.55, 1, 0, 0)
  if (shift) {
    ctx.shadowColor = accent
    ctx.shadowBlur = 10 * neon / .7
  }
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i < lit ? accent : p.scale
    ctx.fillRect(i * step, 0, step - 2, 52)
  }
  if (lit) {
    ctx.globalAlpha = neon
    ctx.fillStyle = p.ink
    ctx.fillRect((lit - 1) * step, 0, step - 2, 52)
  }
  ctx.restore()
  if (lit) glow(ctx, 65 + lit * step, 85, 88, 8, p.ink, .96)
  const gearX = tall ? 300 : compact ? 113 : 131
  const bottom = tall ? 445 : compact ? 350 : 367
  for (let i = 0; i < 10; i++) {
    const x = gearX + (i - 4.5) * 15
    line([x-3,bottom+6,x+3,bottom-6], i < Math.round(lit / 4.8) ? accent : p.scale, 8)
  }
  if (tall) {
    text(d.revs, 300, 200, 46, 400)
    gear(d.gear, 300, 354, 150)
    text(d.speed, 300, 600, 278, 540)
    text(d.speedUnit, 300, 748, 42, 220, p.ticks)
    line([24,810,576,810], p.scale)
    p.stat(d.accelLabel, d.accel, 150, 904, 260)
    p.stat(d.tripLabel, d.trip, 450, 904, 260)
    return
  }
  gear(d.gear, compact ? 113 : 131, 269, compact ? 132 : 168)
  text(d.speed, compact ? 390 : 453, 256, compact ? 168 : 202, compact ? 334 : 368)
  text(d.speedUnit, compact ? 390 : 453, 358, 30, 180, p.ticks)
  if (compact) {
    line([20,398,580,398], p.scale)
    for (const [i, value] of [d.revs, d.accel, d.trip].entries()) text(value, 100 + i*200, 465, 33, 183)
  } else {
    line([680,186,680,360], p.scale)
    const levels = [lit / 48, fraction(Math.abs(d.force), 5), d.distanceProgress]
    for (const [i, value] of [d.revs, d.accel, d.trip].entries()) {
      const y = 213 + i * 62
      text(value, 837, y, 42, 278)
      line([708,y+27,966,y+27], p.scale)
      line([708,y+27,708+258*levels[i],y+27], accent, 3)
    }
  }
}
