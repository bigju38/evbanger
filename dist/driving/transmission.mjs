import { clamp, approach } from './math.mjs?v=44'

const standardRatios = [4.1, 2.67, 1.87, 1.43, 1.15, 0.94]
// Hold the loaded shift threshold briefly on lift-off, without delaying audio.
export const driveModes = {
  comfort: { low: 2400, high: 4850, down: 1150, hold: 0.1, response: 0.14, braking: 0.55 },
  sport:   { low: 3250, high: 6550, down: 1450, hold: 0.45, response: 0.095, braking: 1 },
  race:    { low: 4550, high: 7000, down: 2300, hold: 1.6, response: 0.055, braking: 1.35, blip: 0.42 }
}

export const defaultDriveMode = 'sport'

export class Transmission {
  mode = driveModes[defaultDriveMode]
  hold = 0
  blip = 0
  gear = 1
  rpm = 780
  cooldown = 0
  cut = 0
  load = 0
  brake = 0

  set gearbox(preset) {
    if (this.preset === preset) return
    this.preset = preset
    this.gear = 1
    this.rpm = preset?.idle ?? 780
    this.cooldown = this.cut = this.blip = 0
  }

  update(speed, accel, dt) {
    const mode = this.mode
    const drive = clamp((accel - 0.1) / 4.5, 0, 1)
    this.load = approach(this.load, drive, dt, 0.032)
    this.brake = approach(this.brake, speed > 0.6 ? clamp((-accel - 0.25) * mode.braking / 4, 0, 1) : 0, dt, 0.075)
    this.cooldown -= dt
    this.cut = Math.max(0, this.cut - dt)
    const preset = this.preset
    const idle = preset?.idle ?? 780
    const ratios = preset?.rpmPerKmh ?? standardRatios
    const shaft = preset ? speed * 3.6 : speed * 60 * 3.42 / 2.16
    this.hold = speed < 1 ? 0 : Math.max(this.load, this.hold - dt / mode.hold)
    // The automatic demo reaches 90% load. Tune Sport there and retain mode offsets.
    const sportShift = driveModes.sport.low * 0.1 + driveModes.sport.high * 0.9
    const correction = preset ? (preset.shift - sportShift) * this.hold / 0.9 : 0
    const up = Math.min(7050, mode.low + this.hold * (mode.high - mode.low) + correction)
    this.blip = Math.max(0, this.blip - dt * 3)
    let gear = this.gear
    if (speed < 1) gear = 1
    else if (this.rpm === idle && speed > 8) {
      // Joining a moving vehicle or recovering GPS should skip the launch sequence.
      while (gear < ratios.length && shaft * ratios[gear - 1] > up) gear++
    } else if (this.cooldown <= 0) {
      // Under sustained braking, match the lower gear to the upper rev range.
      const engineBraking = preset && gear > 2 && this.brake > 0.65 &&
        shaft * ratios[gear - 2] < preset.shift * 0.94
      if (gear < ratios.length && shaft * ratios[gear - 1] > up && this.brake < 0.1) gear++
      else if (engineBraking || (gear > 1 && shaft * ratios[gear - 1] < mode.down + 1300 * this.load + this.brake * 500 &&
          shaft * ratios[gear - 2] < up - 400)) gear--
    }
    if (gear !== this.gear) {
      if (gear < this.gear && mode.blip && speed > 3 && this.brake > 0.1) {
        this.blip = mode.blip
      } else this.blip = 0
      this.cut = gear > this.gear ? (preset?.cut ?? 0.13) : 0.065
      this.cooldown = 0.52
      this.gear = gear
    }
    const target = Math.max(idle + this.load * (preset ? 1610 : 1250), shaft * ratios[gear - 1] + 950 * this.blip)
    this.rpm = approach(this.rpm, Math.min(7050, target), dt, this.cut ? 0.06 : mode.response)
  }
}
