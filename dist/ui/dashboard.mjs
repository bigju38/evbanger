import { paletteKeys } from './dashboards/draw.mjs?v=39'
import { dashboards, findDashboard, shiftFlash, telemetry, render } from './dashboards/index.mjs?v=39'
import { readPreference, savePreference } from './preferences.mjs?v=39'
import { t } from './i18n.mjs?v=39'
import { drawGauge, resizeGauge } from './gauge.mjs?v=39'

const $ = id => document.getElementById(id)
const stage = $('stage')
const canvas = $('cluster')
const gallery = $('gallery')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let current = findDashboard(readPreference('dashboard'))
let palette, compact
let lastShift = -Infinity
let sample = { speed: 0, rpm: 0, accel: 0, trip: 0, valid: true }

function resize() {
  if (!current.draw) {
    resizeGauge()
    if (palette) paint()
    return
  }
  const { clientWidth: w, clientHeight: h } = stage
  if (!w || !h) return
  compact = w / h < 1.65
  const ratio = w / h < .8 ? .6 : compact ? 600 / 540 : 2.5
  const width = Math.min(w, h * ratio)
  canvas.style.width = width + 'px'
  canvas.style.height = width / ratio + 'px'
  canvas.width = Math.round(Math.min(width * devicePixelRatio, 2000))
  canvas.height = Math.round(canvas.width / ratio)
  paint()
}

function paint() {
  if (!current.draw) drawGauge(sample.rpm)
  else if (palette) render(canvas, current, telemetry(sample, reduced.matches), palette, compact)
}

export function showDashboard(speed, rpm, gear, accel, trip, valid) {
  const now = performance.now()
  if (!valid || reduced.matches || !Number.isInteger(gear)) lastShift = -Infinity
  else if (sample.valid && Number.isInteger(sample.gear) && gear !== sample.gear) lastShift = now
  const flash = shiftFlash(now - lastShift)
  if (!current.draw && flash !== sample.flash) $('gear').style.setProperty('--shift', flash)
  sample = { speed, rpm, gear, accel, trip, valid, flash }
  paint()
}

export function refreshDashboard() {
  const style = getComputedStyle(document.documentElement)
  palette = Object.fromEntries(paletteKeys.map(key => [key, style.getPropertyValue('--' + key).trim()]))
  if (!sample.rpm) sample.gear = t('neutral')
  $('choose').querySelector('span').textContent = t(`dashboard.${current.id}`)
  $('choose').setAttribute('aria-label', t('dashboards') + ' · ' + t(`dashboard.${current.id}`))
  canvas.hidden = !current.draw
  stage.classList.toggle('custom', !!current.draw)
  $('gear').style.removeProperty('--shift')
  if (current.draw) resize()
  else paint()
}

function openGallery() {
  const preview = telemetry({ speed: 31, rpm: 5400, gear: 3, accel: 2.4, trip: 18600, valid: true }, true)
  const options = $('designs')
  options.replaceChildren()
  for (const item of dashboards) {
    const button = document.createElement('button')
    button.setAttribute('aria-pressed', item === current)
    const thumbnail = document.createElement('canvas')
    thumbnail.width = 500
    thumbnail.height = 200
    thumbnail.setAttribute('aria-hidden', 'true')
    if (item.draw) render(thumbnail, item, preview, palette, false)
    else {
      const ctx = thumbnail.getContext('2d')
      ctx.drawImage($('gauge').previousElementSibling, 140, 0, 220, 220)
      ctx.fillStyle = palette.text
      ctx.textAlign = 'center'
      ctx.font = 'italic bold 52px ' + palette.font
      ctx.fillText(preview.speed, 250, 116)
      ctx.font = 'bold 19px ' + palette.font
      ctx.fillText(preview.accel, 65, 110)
      ctx.fillText(preview.trip, 435, 110)
      ctx.fillStyle = palette.accent
      ctx.fillText(preview.gear, 250, 160)
    }
    button.append(thumbnail, t(`dashboard.${item.id}`))
    button.onclick = () => {
      current = item
      savePreference('dashboard', item.id)
      gallery.close()
      refreshDashboard()
    }
    options.append(button)
  }
  gallery.showModal()
  options.querySelector('[aria-pressed=true]').focus()
}

function leave() {
  if (!stage.classList.contains('immersive')) return
  stage.classList.remove('immersive')
  document.body.classList.remove('focused')
  $('exit').hidden = true
  if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {})
  $('full').focus({ preventScroll: true })
}

$('choose').onclick = openGallery
$('dismiss').onclick = () => gallery.close()
gallery.onclick = event => { if (event.target === gallery) gallery.close() }
$('full').onclick = async () => {
  stage.classList.add('immersive')
  document.body.classList.add('focused')
  $('exit').hidden = false
  $('exit').focus({ preventScroll: true })
  try {
    await stage.requestFullscreen?.()
  } catch { /* The fixed stage also works in embedded browsers. */ }
}
$('exit').onclick = leave
document.addEventListener('keydown', event => { if (event.key === 'Escape') leave() })
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) leave() })
new ResizeObserver(resize).observe(stage)
export { leave as exitDashboard }
