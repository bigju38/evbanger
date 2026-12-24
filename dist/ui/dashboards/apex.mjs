import { fraction } from './draw.mjs?v=38'

export function apex(p, d, compact, tall) {
  const { ctx, text, gear, line, accent } = p
  const width = compact ? 600 : 1000
  const step = (width - 100) / 48
  const lit = Math.round(fraction(d.rpm, 8000) * 48)
  const shift = d.rpm >= 6500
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
    ctx.shadowBlur = 10
  }
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i < lit ? accent : p.scale
    ctx.fillRect(i * step, 0, step - 2, 52)
  }
  ctx.restore()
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
    for (const [i, value] of [d.revs, d.accel, d.trip].entries()) text(value, 837, 213 + i*62, 42, 278)
  }
}
