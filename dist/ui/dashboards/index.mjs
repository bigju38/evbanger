import { mountOriginal } from './original.mjs?v=44'
import { twin } from './twin.mjs?v=44'
import { pulse } from './pulse.mjs?v=44'
import { apex } from './apex.mjs?v=44'
import { vector } from './vector.mjs?v=44'
import { brushes } from './draw.mjs?v=44'
import { number, t } from '../i18n.mjs?v=44'
import { units, displaySpeed, displayDistance } from '../settings.mjs?v=44'

function canvasLayout(id, draw) {
  return {
    id,
    surface: 'canvas',
    mount(canvas, stage) {
      let compact
      return {
        resize() {
          const { clientWidth: w, clientHeight: h } = stage
          if (!w || !h) return
          compact = w / h < 1.65
          const ratio = w / h < .8 ? .6 : compact ? 600 / 540 : 2.5
          const width = Math.min(w, h * ratio)
          canvas.style.width = width + 'px'
          canvas.style.height = width / ratio + 'px'
          canvas.width = Math.round(Math.min(width * devicePixelRatio, 2000))
          canvas.height = Math.round(canvas.width / ratio)
        },
        draw: (data, palette) => render(canvas, draw, data, palette, compact),
        preview: (thumbnail, data, palette) => render(thumbnail, draw, data, palette, false)
      }
    }
  }
}

export const dashboards = [
  canvasLayout('vector', vector),
  { id: 'original', surface: 'html', mount: mountOriginal },
  canvasLayout('twin', twin),
  canvasLayout('pulse', pulse),
  canvasLayout('apex', apex)
]
export const findDashboard = id => dashboards.find(item => item.id === id) ?? dashboards[0]

export function shiftFlash(elapsed) {
  return Math.max(0, 1 - elapsed / 280) ** 2
}

export function telemetry({ speed, rpm, gear, accel, trip, valid, flash = 0 }, reduceMotion) {
  const rpmUnit = t('rpm')
  const accelText = valid ? number(Math.round(accel * 10) / 10 || 0, 1) : '–'
  const distanceText = number(displayDistance(trip), 2)
  return {
    speed: valid ? displaySpeed(speed) : '–', speedUnit: t(units.speed), imperial: units.speed === 'mph',
    rpm, rpmUnit, revs: rpm + ' ' + rpmUnit, gear,
    force: valid ? accel : 0, accelLabel: t('acceleration'), tripLabel: t('trip'),
    accelValue: accelText, accel: accelText + ' ' + t('accelUnit'),
    distanceProgress: displayDistance(trip) % 1,
    tripValue: distanceText, trip: distanceText + ' ' + t(units.distance),
    flash: reduceMotion || !valid ? 0 : flash,
    phase: reduceMotion ? 0 : (trip / 18) % 1,
    drift: reduceMotion ? 0 : (trip / 72) % 1
  }
}

function render(canvas, draw, data, palette, compact) {
  const ctx = canvas.getContext('2d')
  const tall = compact && canvas.height > canvas.width
  const height = tall ? 1000 : compact ? 540 : 400
  ctx.setTransform(canvas.width / (compact ? 600 : 1000), 0, 0, canvas.height / height, 0, 0)
  ctx.clearRect(0, 0, 1000, height)
  draw(brushes(ctx, palette, data.flash), data, compact, tall)
}
