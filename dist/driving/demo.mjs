import { clamp } from './math.mjs?v=44'

export class Demo {
  speed = 0
  accel = 0
  trip = 0
  advance(from, to, pedal, box) {
    // Keep shifts and distance on the same clock even on a slow display.
    while (from < to) {
      const step = Math.min(1 / 60, to - from)
      this.update(from + step / 2, step, pedal)
      box.update(this.speed, this.accel, step)
      from += step
    }
  }

  update(time, dt, pedal) {
    if (dt <= 0) return
    const phase = time % 20
    const auto = phase < 8 ? 4.15 : phase < 11 ? 0 : phase < 19 ? -4.25 : 0
    const previous = this.speed
    this.speed = clamp(previous + (pedal || auto) * dt, 0, 78)
    this.accel = (this.speed - previous) / dt
    this.trip += (this.speed + previous) * dt / 2
  }
}
