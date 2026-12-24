import { Pipe, tau } from './resonator.mjs?v=42'

// A four-stroke cycle occupies two revolutions. Each bank feeds its own pipe.
const banks = [1, -1, -1, 1, -1, 1, 1, -1]
const strength = [1, 0.94, 0.85, 1, 0.98, 0.91, 0.82, 0.93]
// Crossfade adjacent engine orders so the bass follows the firing rhythm
// through the rev range without an abrupt octave jump at a shift.
function bassWeight(hz) {
  return Math.max(0, Math.min(1, (hz - 30) / 17, (112 - hz) / 32))
}

class Thunder {
  constructor(rate) {
    this.left = new Pipe(rate, 54, 0.024)
    this.right = new Pipe(rate, 68, 0.021)
    this.collector = new Pipe(rate, 152, 0.009)
    this.release = Math.exp(-1 / (0.085 * rate))
    this.charge = this.flutter = this.breath = 0
    this.dc = 0
    this.highPass = 1 - Math.exp(-tau * 22 / rate)
  }

  sample(rpm, cycle, pulse, bank, load, noise, rasp, air, boost) {
    const idle = Math.max(0, 1 - (rpm - 780) / 800)
    const lope = Math.sin(cycle / 8) * idle
    if (pulse) {
      this.flutter = 0.64 * this.flutter + 0.36 * noise
      pulse *= 1 + this.flutter * 0.66 + lope * 0.46
    }
    // A rapid lift or torque cut releases a short, low exhaust bark.
    this.charge = Math.max(load, this.charge * this.release)
    const burst = this.charge - load
    const hit = pulse * (1 + burst * 2.4)
    const pipes = this.left.pulse(bank > 0 ? hit : 0) + this.right.pulse(bank < 0 ? hit : 0)
    const growl = this.collector.pulse(hit * bank)
    const hz = rpm / 15
    const bass = bassWeight(hz) * Math.sin(cycle) + bassWeight(hz / 2) * Math.sin(cycle / 2) +
      bassWeight(hz / 4) * Math.sin(cycle / 4) + bassWeight(hz / 8) * Math.sin(cycle / 8)
    const throb = 1 + 0.24 * Math.sin(cycle / 8) + 0.38 * lope
    const pressure = 0.86 * pipes + 0.82 * throb * bass + (0.48 + 0.42 * boost) * growl
    this.dc += this.highPass * (pressure - this.dc)
    this.breath = Math.max(hit, this.breath * (1 - this.highPass * 2))
    const exhaustAir = air * this.breath * (0.25 + 0.65 * load + 1.3 * burst)
    // Compressor harmonics repeat over the eight firings of a complete cycle.
    const blower = boost * (0.04 + 0.32 * load * load) *
      (Math.sin(3.625 * cycle) + 0.34 * Math.sin(7.25 * cycle))
    const bypass = boost * burst * air * 1.8
    return (pressure - this.dc) * (0.68 + 1.12 * load + 0.8 * burst) +
      rasp * (0.24 + load * (0.54 + 0.33 * boost) + burst * 0.67) + blower + bypass + exhaustAir
  }
}

export class V8Voice {
  constructor(rate) {
    this.rate = rate
    this.left = new Pipe(rate, 88, 0.013)
    this.right = new Pipe(rate, 106, 0.012)
    this.header = new Pipe(rate, 298, 0.004)
    this.intake = new Pipe(rate, 535, 0.0025)
    this.thunder = new Thunder(rate)
    this.phase = this.exhaust = 0
  }

  sample(rpm, load, brake, noise, air, rolling, brightness, weight, boost) {
    const beat = Math.floor(this.phase)
    const idleFlutter = weight * this.thunder.flutter * ((110 - 80 * boost) / rpm)
    const wobble = 1 + idleFlutter + (0.008 + 9 / rpm) * Math.sin(this.phase * tau / 8)
    this.phase += rpm * wobble / (15 * this.rate)
    const fire = Math.floor(this.phase) !== beat
    if (this.phase >= 8) this.phase -= 8
    const pulse = fire ? strength[beat] * (1 + 0.09 * noise) : 0
    const body = this.left.pulse(banks[beat] > 0 ? pulse : 0) +
      this.right.pulse(banks[beat] < 0 ? pulse : 0)
    const rasp = this.header.pulse(pulse) + this.intake.pulse(pulse * banks[beat]) * 0.62
    const cycle = this.phase * tau
    const rumble = 0.28 * Math.sin(cycle / 2) + 0.15 * Math.sin(cycle / 4) + 0.4 * Math.sin(cycle)
    const tone = 0.15 + brightness * 0.34 + 0.48 * load + rpm / 18000
    const pressure = body * 0.78 + rumble + rasp * tone
    this.exhaust += (0.08 + tone * 0.23) * (pressure - this.exhaust)
    // Follow the downshift with engine orders and keep pad friction quiet.
    const drag = brake * (0.42 * rumble + 0.09 * body + 0.07 * air)
    let engine = this.exhaust * (0.48 + 1.18 * load + rolling * 0.22) + air * load * 0.19
    if (weight > 0.0001) {
      const thunder = this.thunder.sample(rpm, cycle, pulse, banks[beat], load, noise, rasp, air, boost)
      engine += weight * (thunder - engine)
    }
    return engine + drag
  }
}
