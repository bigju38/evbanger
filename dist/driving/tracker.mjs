import { clamp, approach } from './math.mjs?v=41'

function distance(a, b) {
  const rad = Math.PI / 180
  const h = Math.sin((b.latitude - a.latitude) * rad / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) *
    Math.sin((b.longitude - a.longitude) * rad / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)))
}

// Learn the forward axis only from intervals where motion agrees with GPS.
// Use linear acceleration (gravity excluded), with the device fixed in place.
class Motion {
  constructor() {
    this.samples = []
    this.correlation = [0, 0, 0]
    this.energy = 0
    this.intervals = 0
  }

  add(vector, t) {
    if (!vector) return
    const values = [vector.x, vector.y, vector.z]
    if (!values.every(Number.isFinite) || Math.hypot(...values) > 15) return
    this.samples.push({ values, t })
    while (this.samples[0].t < t - 4 || this.samples.length > 500) this.samples.shift()
  }

  learn(from, to, acceleration) {
    const interval = this.samples.filter(s => s.t > from && s.t <= to)
    if (interval.length < 4 || interval.at(-1).t - interval[0].t < (to - from) * 0.6) return
    const mean = this.correlation.map((_, i) =>
      interval.reduce((sum, s) => sum + s.values[i], 0) / interval.length)
    const length = Math.hypot(...mean)
    if (Math.abs(acceleration) < 0.7 || length < 0.4) return
    this.energy = 0.85 * this.energy + (length ** 2 + acceleration ** 2) / 2
    this.correlation = this.correlation.map((x, i) => 0.85 * x + mean[i] * acceleration)
    this.intervals++
  }

  read(t) {
    const latest = this.samples.at(-1)
    const strength = Math.hypot(...this.correlation)
    if (!latest || t - latest.t > 0.15 || this.intervals < 3 || strength < 0.8 * this.energy) return null
    return this.correlation.reduce((sum, v, i) => sum + v * latest.values[i], 0) / strength
  }
}

// Keep a position track even when the browser reports a numeric speed of zero.
class PositionSpeed {
  sample(coords, t) {
    if (![coords.latitude, coords.longitude].every(Number.isFinite)) return null
    const previous = this.anchor
    if (previous && t - previous.t < 0.5) return null
    this.anchor = { coords, t }
    if (!previous || t - previous.t > 10) return null
    const meters = distance(previous.coords, coords)
    const speed = meters / (t - previous.t)
    if (speed > 100) return null
    this.anchor.speed = speed
    this.anchor.previousCoords = previous.coords

    // Two consistent displacements distinguish a moving car from a single GPS jump.
    const accuracy = coords.accuracy ?? Infinity
    const consistent = previous.speed > 0.8 && speed > 0.8 &&
      Math.max(speed, previous.speed) < 3 * Math.min(speed, previous.speed) &&
      distance(previous.previousCoords, coords) >
        0.8 * (meters + distance(previous.previousCoords, previous.coords))
    const lostPrecision = (previous.coords.accuracy ?? Infinity) <= 35 && accuracy > 35
    if (accuracy > 35 && meters > 1 && (!consistent || lostPrecision)) return null
    const noise = Math.max(1, Math.min(7, accuracy * 0.7))
    return { speed: consistent || meters >= noise ? speed : 0, consistent }
  }
}

export class Tracker {
  constructor() {
    this.motion = new Motion()
    this.positions = new PositionSpeed()
    this.trip = 0
    this.speed = 0
    this.accel = 0
    this.source = ''
    this.gpsAccel = 0
  }

  fix({ coords, timestamp }, now) {
    // A car browser can report fixes on a different clock. Use receipt intervals
    // for the whole session once that happens, never mix the two time bases.
    const delay = now - timestamp / 1000
    const clockMismatch = !Number.isFinite(timestamp) || delay > 10 || delay < -1
    if (Number.isFinite(timestamp) && timestamp === this.lastStamp) {
      const last = this.lastCoords
      if (coords.speed === last.speed && coords.latitude === last.latitude &&
          coords.longitude === last.longitude) return
      if (!clockMismatch && !this.receiptClock) return
    }
    if (clockMismatch && !this.receiptClock) {
      this.receiptClock = true
      this.positions = new PositionSpeed()
      this.lastTime = this.received
      this.seenTime = this.received
    }
    const t = this.receiptClock ? now : timestamp / 1000
    if (t <= this.seenTime) return
    this.lastStamp = timestamp
    this.lastCoords = coords
    this.delay = this.receiptClock ? 0 : delay
    this.reason = 'gpsPositions'
    this.seenTime = t
    const derived = this.positions.sample(coords, t)
    const reported = Number.isFinite(coords.speed) && coords.speed >= 0 && coords.speed <= 100
    const native = reported && (coords.speed > 0 || !derived?.consistent)
    if (!derived && (!reported || (coords.speed === 0 && this.source === 'gpsDerived'))) return
    let speed = native ? coords.speed : derived.speed
    if (!Number.isFinite(speed) || speed > 100) return
    if (speed < 0.55) speed = 0
    const dt = t - this.lastTime
    const source = native ? 'gpsNative' : 'gpsDerived'
    if (dt <= 3 && source === this.source && now - this.received <= 3) {
      const rate = (speed - this.lastSpeed) / dt
      if (Math.abs(speed - this.lastSpeed) > Math.max(3, 14 * dt) && dt < 2) return
      this.trip += (speed + this.lastSpeed) * dt / 2
      this.gpsAccel = approach(this.gpsAccel, clamp(rate, -10, 9), dt, native ? 0.24 : 0.85)
      if (native) this.motion.learn(this.received, now, rate)
    } else {
      this.speed = speed
      this.gpsAccel = this.accel = 0
    }
    this.timeout = dt <= 10 ? clamp(1.6 * dt, 3, 10) : 3
    this.received = now
    this.lastTime = t
    this.lastSpeed = speed
    this.source = source
    this.reason = ''
  }

  update(now, dt) {
    const age = now - this.received
    this.valid = age >= 0 && age <= this.timeout
    if (!this.valid) {
      this.accel = this.speed = 0
      return
    }
    const motion = this.motion.read(now)
    this.fused = motion !== null
    const gps = this.gpsAccel * Math.exp(-Math.max(0, age - 1) * 3)
    const rate = this.fused ? 0.85 * motion + 0.15 * gps : gps
    const target = this.lastSpeed + this.gpsAccel * clamp(age, 0, 0.65)
    const prediction = this.fused ? this.speed + rate * dt : this.speed
    this.speed = Math.max(0, approach(prediction, target, dt, this.fused ? 0.35 : 0.095))
    this.accel = approach(this.accel, this.speed < 0.25 && rate < 0 ? 0 :
      clamp(rate, -10, 9), dt, 0.055)
  }
}
