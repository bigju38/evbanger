import { twin } from './twin.mjs?v=38'
import { pulse } from './pulse.mjs?v=38'
import { apex } from './apex.mjs?v=38'
import { vector } from './vector.mjs?v=38'
import { brushes } from './draw.mjs?v=38'
import { number, t } from '../i18n.mjs?v=38'
import { units, displaySpeed, displayDistance } from '../settings.mjs?v=38'

export const dashboards = [
  { id: 'original' }, { id: 'twin', draw: twin }, { id: 'pulse', draw: pulse },
  { id: 'apex', draw: apex }, { id: 'vector', draw: vector }
]
export const findDashboard = id => dashboards.find(item => item.id === id) ?? dashboards[0]

export function telemetry({ speed, rpm, gear, accel, trip, valid }, reduceMotion) {
  const rpmUnit = t('rpm')
  return {
    speed: valid ? displaySpeed(speed) : '–', speedUnit: t(units.speed), imperial: units.speed === 'mph',
    rpm, rpmUnit, revs: rpm + ' ' + rpmUnit, gear,
    force: valid ? accel : 0, accelLabel: t('acceleration'), tripLabel: t('trip'),
    accel: (valid ? number(Math.round(accel * 10) / 10 || 0, 1) : '–') + ' ' + t('accelUnit'),
    trip: number(displayDistance(trip), 2) + ' ' + t(units.distance),
    phase: reduceMotion ? 0 : (trip / 18) % 1
  }
}

export function render(canvas, item, data, palette, compact) {
  const ctx = canvas.getContext('2d')
  const tall = compact && canvas.height > canvas.width
  const height = tall ? 1000 : compact ? 540 : 400
  ctx.setTransform(canvas.width / (compact ? 600 : 1000), 0, 0, canvas.height / height, 0, 0)
  ctx.clearRect(0, 0, 1000, height)
  item.draw(brushes(ctx, palette), data, compact, tall)
}
