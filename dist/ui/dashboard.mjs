import { animationsEnabled, units } from './settings.mjs?v=44'
import { paletteKeys } from './dashboards/draw.mjs?v=44'
import { dashboards, findDashboard, shiftFlash, telemetry } from './dashboards/index.mjs?v=44'
import { readPreference, savePreference } from './preferences.mjs?v=44'
import { t } from './i18n.mjs?v=44'

const $ = id => document.getElementById(id)
const stage = $('stage')
const canvas = $('cluster')
const gallery = $('gallery')
const views = new Map(dashboards.map(item => [item.id, item.mount(canvas, stage)]))
const original = views.get('original')
let current = findDashboard(readPreference('dashboard'))
let palette
let lastShift = -Infinity
let sample = { speed: 0, rpm: 0, accel: 0, trip: 0, valid: true }

function resize() {
  views.get(current.id).resize()
  paint()
}

function paint() {
  if (!palette) return
  const data = telemetry(sample, !animationsEnabled)
  $('speed').textContent = data.speed
  $('gear').textContent = data.gear
  $('rpm').textContent = data.rpm
  $('accel').textContent = data.accelValue
  $('trip').textContent = data.tripValue
  views.get(current.id).draw(data, palette)
}

export function plotAcceleration(accel, reset = false) {
  original.plot(accel, reset)
}

export function showDashboard(speed, rpm, gear, accel, trip, valid) {
  const now = performance.now()
  if (!valid || !animationsEnabled || !Number.isInteger(gear)) lastShift = -Infinity
  else if (sample.valid && Number.isInteger(sample.gear) && gear !== sample.gear) lastShift = now
  const flash = shiftFlash(now - lastShift)
  if (current.surface === 'html' && flash !== sample.flash) $('gear').style.setProperty('--shift', flash)
  sample = { speed, rpm, gear, accel, trip, valid, flash }
  paint()
}

export function refreshDashboard() {
  const style = getComputedStyle(document.documentElement)
  palette = Object.fromEntries(paletteKeys.map(key => [key, style.getPropertyValue('--' + key).trim()]))
  original.refresh(style)
  document.querySelector('meta[name=theme-color]').content = style.getPropertyValue('--header').trim()
  $('speed-unit').textContent = t(units.speed)
  $('distance-unit').textContent = t(units.distance)
  if (!sample.rpm) sample.gear = t('neutral')
  $('choose').querySelector('span').textContent = t(`dashboard.${current.id}`)
  $('choose').setAttribute('aria-label', t('dashboards') + ' · ' + t(`dashboard.${current.id}`))
  const custom = current.surface === 'canvas'
  canvas.hidden = !custom
  stage.classList.toggle('custom', custom)
  $('gear').style.removeProperty('--shift')
  resize()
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
    views.get(item.id).preview(thumbnail, preview, palette)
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
