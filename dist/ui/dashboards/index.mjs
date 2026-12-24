import { twin } from './twin.mjs?v=40'
import { pulse } from './pulse.mjs?v=40'
import { apex } from './apex.mjs?v=40'
import { vector } from './vector.mjs?v=40'
import { brushes } from './draw.mjs?v=40'
import { number, t } from '../i18n.mjs?v=40'
import { units, displaySpeed, displayDistance } from '../settings.mjs?v=40'

export const dashboards = [
  { id: 'original' }, { id: 'twin', draw: twin }, { id: 'pulse', draw: pulse },
  { id: 'apex', draw: apex }, { id: 'vector', draw: vector }
]
export const findDashboard = id => dashboards.find(item => item.id === id) ?? dashboards[0]

export function shiftFlash(elapsed) {
  return Math.max(0, 1 - elapsed / 280) ** 2
}

export function telemetry({ speed, rpm, gear, accel, trip, valid, flash = 0 }, reduceMotion) {
  const rpmUnit = t('rpm')
  return {
    speed: valid ? displaySpeed(speed) : '–', speedUnit: t(units.speed), imperial: units.speed === 'mph',
    rpm, rpmUnit, revs: rpm + ' ' + rpmUnit, gear,
    force: valid ? accel : 0, accelLabel: t('acceleration'), tripLabel: t('trip'),
    accel: (valid ? number(Math.round(accel * 10) / 10 || 0, 1) : '–') + ' ' + t('accelUnit'),
    distanceProgress: displayDistance(trip) % 1,
    trip: number(displayDistance(trip), 2) + ' ' + t(units.distance),
    flash: reduceMotion || !valid ? 0 : flash,
    phase: reduceMotion ? 0 : (trip / 18) % 1,
    drift: reduceMotion ? 0 : (trip / 72) % 1
  }
}

export function render(canvas, item, data, palette, compact) {
  const ctx = canvas.getContext('2d')
  const tall = compact && canvas.height > canvas.width
  const height = tall ? 1000 : compact ? 540 : 400
  ctx.setTransform(canvas.width / (compact ? 600 : 1000), 0, 0, canvas.height / height, 0, 0)
  ctx.clearRect(0, 0, 1000, height)
  item.draw(brushes(ctx, palette, data.flash), data, compact, tall)
}
