import { fraction, glow, neon } from './draw.mjs?v=44'

const segments = ['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
function digit(line, color, value) {
  const active = segments[value] ?? 'g'
  for (const [id,x,y,vertical] of [
    ['a',0,0],['b',72,0,true],['c',72,76,true],['d',0,152],
    ['e',0,76,true],['f',0,0,true],['g',0,76]
  ]) {
    if (!active.includes(id)) continue
    const points = [3,0,11,-7,61,-7,69,0,61,7,11,7]
    line(points.map((_, i) => points[vertical ? (i ^ 1) : i] + (i % 2 ? y : x)), color, 1, true)
  }
}

function landscape(p, d, mid, horizon, tall) {
  const { ctx, line, accent } = p
  glow(ctx, mid, horizon, mid * 1.2, 62, accent, .42)
  for (const direction of [-1, 1]) {
    ctx.save()
    ctx.translate(mid, horizon)
    ctx.scale(direction * mid / 500, mid === 500 ? 1 : .65)
    let previous
    for (let j = 0; j < 6; j++) {
      const row = []
      for (let i = 0; i <= 25; i++) {
        const x = i * 20
        const height = .5 + .28 * Math.sin(i * .55) + .21 * Math.cos(i * 1.34 + j * .5 + d.drift * 2 * Math.PI)
        const y = -height * Math.min(x * .24, 58) * (1 - j / 6) ** 1.5
        row.push(x, y)
        if (previous && i) {
          ctx.globalAlpha = neon * .4
          line([x,y,x,previous[2*i+1],x-20,previous[2*i-1]], accent, .9)
        }
      }
      ctx.globalAlpha = neon * (j ? .48 : 1)
      line(row, accent, j ? 1 : 2)
      previous = row
    }
    ctx.globalAlpha = neon
    for (let i = 0; i < 4; i++) {
      const f = (i + d.phase) / 4
      const depth = tall ? 472 : mid === 500 ? 132 : 210
      line([90+f*f*370,f*f*depth,90+(f+.07)**2*370,(f+.07)**2*depth], p.ink, 1 + f * 3)
    }
    ctx.restore()
  }
  ctx.save()
  ctx.fillStyle = accent
  ctx.globalAlpha = neon * .6
  for (let i = 0; i < 88; i++) {
    const x = ((i * .731 + d.drift) % 1) * mid * 2
    if (Math.abs(x - mid) > 168) ctx.fillRect(x, 6 + i * 157 % (horizon - 48), 1.7, 1.7)
  }
  ctx.restore()
}

export function vector(p, d, compact, tall) {
  const { ctx, text, line, gear, accent } = p
  const mid = compact ? 300 : 500
  const horizon = tall ? 678 : compact ? 410 : 273
  ctx.save()
  landscape(p, d, mid, horizon, tall)
  ctx.globalAlpha = .65
  for (let i = -16; i <= 16; i++) line([mid+i*35,horizon,mid+i*170,horizon+(tall ? 330 : 150)], accent, 1.5)
  for (let i = 0; i < 8; i++) {
    const y = horizon + 4 * Math.pow(1.8, i + d.phase)
    line([0,y,mid*2,y], accent, 1.5)
  }
  ctx.shadowColor = accent
  ctx.shadowBlur = 12 * neon / .7
  line([0,horizon,mid*2,horizon], accent, 3)
  ctx.restore()
  const speed = String(d.speed)
  ctx.save()
  ctx.translate(mid, tall ? 95 : 38)
  if (tall) ctx.scale(1.55, 1.55)
  ctx.translate(27 - speed.length*51, 0)
  ctx.transform(1,0,-.15,1,0,0)
  for (const value of speed) {
    digit(line, p.ink, value)
    ctx.translate(102,0)
  }
  ctx.restore()
  text(d.speedUnit, mid, tall ? 398 : 225, tall ? 46 : 28, 148, p.ticks)
  const y = tall ? 540 : compact ? 302 : 143
  for (const x of [150, mid*2-150]) {
    const frame = [x-134,y+63,x-107,y-64,x+134,y-64,x+107,y+63,x-134,y+63]
    p.glass(frame, true)
    line(frame, accent)
  }
  text(d.revs, 150, y-20, 34, 214)
  for (let i = 0; i < 12; i++) {
    const x = 43+i*16
    line([x,y+40,x+10,y+10,x+23,y+10,x+13,y+40], i < Math.round(12*fraction(d.rpm,8000)) ? accent : p.scale, 1, true)
  }
  text(d.accel, mid*2-136, y-26, 30, 210)
  line([mid*2-251,y,mid*2-46,y], p.scale)
  text(d.trip, mid*2-156, y+30, 32, 194)
  gear(d.gear, mid, horizon+26, tall ? 145 : 89, true)
}
