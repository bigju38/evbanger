import { TripTotals, formatDuration } from './ui/trip-totals.mjs?v=40'
import { Tracker } from './driving/tracker.mjs?v=40'
import { Demo, Transmission, driveModes } from './driving/transmission.mjs?v=40'
import { GpsFeed } from './driving/gps.mjs?v=40'
import { soundLoad } from './audio/sounds.mjs?v=40'
import { connect } from './audio/output.mjs?v=40'
import { profile, driveMode, volume, valve, showVolume } from './ui/sound-controls.mjs?v=40'
import { t, number, language } from './ui/i18n.mjs?v=40'
import { initNavigation, initSettings, units, displaySpeed, displayDistance } from './ui/settings.mjs?v=40'
import { drawFace, plot } from './ui/gauge.mjs?v=40'
import { showDashboard, refreshDashboard, exitDashboard } from './ui/dashboard.mjs?v=40'

const $ = id => document.getElementById(id)
let demo = false
let active = null
let pedal = 0
let tripMeters = 0
const totals = new TripTotals()

function showTotals() {
  const { seconds, meters } = totals
  const label = $('journey')
  label.hidden = seconds < 1
  $('support').querySelector('strong').textContent = t(label.hidden ? 'support' : 'enjoyed')
  if (!label.hidden) label.textContent = t('journey', {
    duration: formatDuration(seconds, language),
    distance: number(displayDistance(meters), 2) + ' ' + t(units.distance)
  })
}

function recordTrip(session, flush = false) {
  if (!session.recording) return
  const elapsed = (performance.now() - session.start) / 1000
  totals.update(elapsed, session.data.trip, flush)
  if (!$('preferences').hidden) showTotals()
}

let idleStatus = 'gpsStandby'
function standby(key, kind = '') {
  idleStatus = key
  status(t(key), kind)
}

function status(message, kind = '') {
  if ($('status').textContent !== message) $('status').textContent = message
  $('status').className = kind
}

function listen(session) {
  const tracker = session.data
  session.motion = event => tracker.motion.add(event.acceleration, Date.now() / 1000)
  window.addEventListener('devicemotion', session.motion)
  session.gps = new GpsFeed(navigator.geolocation, tracker, state => {
    if (active !== session) return
    stop()
    standby(state === 'denied' ? 'gpsBlocked' : 'gpsDevice', 'warn')
  }, navigator.permissions)
  session.gps.start(Date.now() / 1000)
}

function display(data, box, valid) {
  const speed = valid ? displaySpeed(data.speed) : '–'
  $('speed').textContent = speed
  const gear = data.speed > 0.4 ? box.gear : t('neutral')
  $('gear').textContent = gear
  const rpm = Math.round(box.rpm / 10) * 10
  $('rpm').textContent = rpm
  $('accel').textContent = valid ? number(Math.round(data.accel * 10) / 10 || 0, 1) : '–'
  tripMeters = data.trip
  $('trip').textContent = number(displayDistance(tripMeters), 2)
  showDashboard(data.speed, rpm, gear, data.accel, tripMeters, valid)
}

function update(session) {
  if (session !== active) return
  const now = performance.now()
  const { data, box } = session
  box.mode = driveModes[driveMode.value]
  const elapsed = (now - session.start) / 1000
  if (demo) {
    data.advance(session.elapsed, elapsed, pedal, box)
  } else {
    const dt = Math.min(0.5, elapsed - session.elapsed)
    const time = Date.now() / 1000
    session.gps.tick(time)
    data.update(time, dt)
    if (data.valid) session.recording = true
    if (Math.floor(elapsed) > Math.floor(session.elapsed)) recordTrip(session)
    box.update(data.speed, data.accel, dt)
  }
  session.elapsed = elapsed
  session.send?.({
    rpm: box.rpm, gear: box.gear, shiftLoad: box.load, load: soundLoad(profile.value, box), speed: data.speed,
    brake: box.brake, volume: +volume.value / 100,
    sound: profile.value, valve: valve.value
  })
}

function paint(session, now) {
  if (session !== active) return
  const { data, box } = session
  if (now - session.draw >= 32) {
    const sound = session.audioError ? ' · ' + t('audioError') : ''
    if (demo) status(t(pedal ? 'demoManual' : 'demoAuto') + sound, 'live')
    else if (data.valid) {
      if (window.DeviceMotionEvent?.requestPermission && !session.motionRequested) $('motion').hidden = false
      const delay = data.receiptClock ? ' · ' + t('gpsClock') :
        data.delay > 3 ? ' · ' + t('gpsDelay', { seconds: Math.round(data.delay) }) : ''
      const method = session.gps.polling ? ' · ' + t('gpsSingle') : ''
      status(t(data.source) + (data.fused ? ' + ' + t('gpsMotion') : '') + method + delay + sound, data.delay > 3 ? 'warn' : 'live')
    } else {
      const message = data.reason || session.gps.message || (data.source ? 'gpsLost' : 'gpsSearch')
      status(t(message) + sound, 'warn')
    }
    display(data, box, demo || data.valid)
    session.draw = now
  }
  if (now - session.plot >= 100) {
    plot(data.accel)
    session.plot = now
  }
  session.frame = requestAnimationFrame(t => paint(session, t))
}

function stop() {
  exitDashboard()
  const session = active
  active = null
  if (session) {
    recordTrip(session, true)
    clearInterval(session.interval)
    cancelAnimationFrame(session.frame)
    session.gps?.stop()
    if (session.motion) window.removeEventListener('devicemotion', session.motion)
    session.ctx?.close()
  }
  pedal = 0
  $('motion').hidden = true
  $('pedals').hidden = true
  $('start').classList.remove('active')
  $('start').querySelector('span').textContent = t('start')
  $('gear').textContent = t('neutral')
  $('speed').textContent = $('rpm').textContent = '0'
  $('accel').textContent = number(0, 1)
  showDashboard(0, 0, t('neutral'), 0, tripMeters, true)
  plot(0, true)
  standby(demo ? 'demoStopped' : 'gpsStandby')
}

async function startAudio(session) {
  try {
    const ctx = new AudioContext({ latencyHint: 'interactive' })
    session.ctx = ctx
    const [send] = await Promise.all([connect(ctx), ctx.resume()])
    if (active === session) session.send = send
  } catch {
    session.audioError = true
  }
}

function start() {
  if (!demo && !navigator.geolocation) {
    standby('gpsMissing', 'warn')
    return
  }
  const session = { data: demo ? new Demo() : new Tracker(), box: new Transmission(), draw: 0, plot: 0 }
  active = session
  $('start').classList.add('active')
  $('start').querySelector('span').textContent = t('stop')
  try {
    if (!demo) listen(session)
  } catch {
    stop()
    standby('gpsAccess', 'warn')
    return
  }
  if (active !== session) return
  startAudio(session)
  $('pedals').hidden = !demo
  if (!demo) totals.begin()
  session.start = performance.now()
  session.elapsed = 0
  update(session)
  session.interval = setInterval(() => update(session), 16)
  paint(session, session.start)
}

// iOS needs a separate user gesture for motion. GPS works without it.
$('motion').onclick = async () => {
  if (!active || demo) return
  active.motionRequested = true
  $('motion').hidden = true
  try { await DeviceMotionEvent.requestPermission() } catch { /* GPS only */ }
}

function mode(next) {
  if (demo === next) return
  demo = next
  stop()
  tripMeters = 0
  showDashboard(0, 0, t('neutral'), 0, 0, true)
  $('trip').textContent = number(displayDistance(tripMeters), 2)
}

$('start').onclick = () => active ? stop() : start()
for (const [id, rate] of [['gas', 5.8], ['brake', -6]]) {
  const button = $(id)
  button.onpointerdown = event => {
    button.setPointerCapture(event.pointerId)
    pedal = rate
  }
  button.onkeydown = event => {
    if (event.key === ' ' || event.key === 'Enter') pedal = rate
  }
  button.onkeyup = button.onblur = button.onlostpointercapture = () => { pedal = 0 }
}
window.addEventListener('pagehide', stop)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && active) stop()
})
const updateNote = initSettings(() => {
  $('speed-unit').textContent = t(units.speed)
  $('distance-unit').textContent = t(units.distance)
  showTotals()
  drawFace()
  refreshDashboard()
  showVolume()
  $('start').querySelector('span').textContent = t(active ? 'stop' : 'start')
  if (active) {
    active.draw = -Infinity
  } else {
    showDashboard(0, 0, t('neutral'), 0, tripMeters, true)
    plot(0, true)
    $('gear').textContent = t('neutral')
    $('accel').textContent = number(0, 1)
    $('trip').textContent = number(displayDistance(tripMeters), 2)
    status(t(idleStatus), $('status').className)
  }
})
initNavigation(mode, () => {
  showTotals()
  updateNote()
})
stop()
