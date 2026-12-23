import { clamp, approach } from './math.mjs?v=28'

const ratios = [4.1, 2.67, 1.87, 1.43, 1.15, 0.94]
export class Transmission {
  gear = 1
  rpm = 780
  cooldown = 0
  cut = 0
  load = 0
  brake = 0

  update(speed, accel, dt) {
    const drive = clamp((accel - 0.1) / 4.5, 0, 1)
    this.load = approach(this.load, drive, dt, 0.032)
    this.brake = approach(this.brake, speed > 0.6 ? clamp((-accel - 0.25) / 4, 0, 1) : 0, dt, 0.075)
    this.cooldown -= dt
    this.cut = Math.max(0, this.cut - dt)
    const shaft = speed * 60 * 3.42 / 2.16
    const up = 3250 + this.load * 3300
    let gear = this.gear
    if (speed < 1) gear = 1
    else if (this.rpm === 780 && speed > 8) {
      // Joining a moving vehicle or recovering GPS should skip the launch sequence.
      while (gear < ratios.length && shaft * ratios[gear - 1] > up) gear++
    } else if (this.cooldown <= 0) {
      if (gear < ratios.length && shaft * ratios[gear - 1] > up && this.brake < 0.1) gear++
      else if (gear > 1 && shaft * ratios[gear - 1] < 1450 + 1300 * this.load + this.brake * 500 &&
          shaft * ratios[gear - 2] < up - 400) gear--
    }
    if (gear !== this.gear) {
      this.cut = gear > this.gear ? 0.13 : 0.065
      this.cooldown = 0.52
      this.gear = gear
    }
    const target = Math.max(780 + this.load * 1250, shaft * ratios[gear - 1])
    this.rpm = approach(this.rpm, Math.min(7050, target), dt, this.cut ? 0.06 : 0.095)
  }
}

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
