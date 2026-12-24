import { fraction, glow, neon } from './draw.mjs?v=42'

export function pulse(p, d, compact, tall) {
  const { ctx, line, text, stat, gear, accent } = p
  const mid = compact ? 300 : 500
  const base = tall ? 600 : compact ? 302 : 266
  const revs = fraction(d.rpm, 8000)
  const columns = compact ? 8 : 16
  const peak = p.peak || accent
  const width = (mid - (compact ? 154 : 192)) / columns
  for (const direction of [-1, 1]) {
    ctx.save()
    ctx.translate(mid, base)
    ctx.scale(direction, tall ? 2 : 1)
    ctx.transform(1, -.065, 0, 1, 0, 0)
    for (let i = 0; i < columns; i++) {
      const rows = 22 - Math.floor(16 * i / columns)
      const lit = Math.round(rows * revs)
      const x = mid - 12 - (i + 1) * width
      for (let j = 0; j < rows; j++) {
        ctx.fillStyle = j < lit ? accent : p.scale
        ctx.globalAlpha = j < lit ? .68 + .32 * fraction(d.force, 4) : .55
        ctx.fillRect(x, -10 * (j + 1), width - 3, 8)
      }
      if (!lit) continue
      const top = -10 * lit
      const crest = top - 12 - 7 * Math.sin(i * .67 - d.drift * 2 * Math.PI)
      glow(ctx, x + width / 2, top, width * 1.6, 54, peak, .95)
      ctx.globalAlpha = neon
      ctx.fillStyle = p.ink
      ctx.fillRect(x, top, width - 3, 3)
      ctx.fillStyle = peak
      ctx.fillRect(x, crest, width - 3, 3)
      for (let j = 0; j < 3; j++) {
        const rise = (i * .382 + j / 3 + d.drift) % 1
        ctx.globalAlpha = neon * (1 - rise) ** 2
        ctx.fillRect(x + width / 2, crest - 56 * rise, 2, 3)
      }
    }
    ctx.restore()
    glow(ctx, mid + direction * 165, base + 9, 111, 16, peak, .85)
    line([mid+direction*(mid-12),base+9,mid+direction*164,base+9,mid+direction*138,base+66,mid,base+66], accent)
  }
  gear(d.gear, mid, tall ? 148 : compact ? 66 : 52, tall ? 124 : 74)
  text(d.speed, mid, tall ? 375 : base-104, compact ? 140 : 154, compact ? 260 : 332)
  text(d.speedUnit, mid, tall ? 495 : base-22, 32, 170, p.ticks)
  text(d.revs, mid, base+39, 38, 250)
  stat(d.accelLabel, d.accel, mid*.5, tall ? 810 : compact ? 462 : 344, mid*.86)
  stat(d.tripLabel, d.trip, mid*1.5, tall ? 810 : compact ? 462 : 344, mid*.86)
}
