import { Pipe, tau } from './resonator.mjs?v=24'

// Six evenly spaced exhaust pulses over two crank revolutions.
export class InlineSix {
  constructor(rate) {
    this.rate = rate
    this.tail = new Pipe(rate, 96, 0.011)
    this.manifold = new Pipe(rate, 382, 0.0035)
    this.phase = this.turbine = this.pressure = 0
    this.rise = 1 - Math.exp(-1 / (rate * 0.24))
    this.fall = 1 - Math.exp(-1 / (rate * 0.105))
  }

  sample(rpm, load, brake, air, turboMix) {
    const beat = Math.floor(this.phase)
    this.phase += rpm / (20 * this.rate)
    const pulse = Math.floor(this.phase) !== beat ? (beat % 2 ? 0.96 : 1) : 0
    if (this.phase >= 6) this.phase -= 6
    const a = tau * this.phase
    const bass = this.tail.pulse(pulse) + 0.3 * Math.sin(a / 2)
    const edge = this.manifold.pulse(pulse)
    const target = load * Math.max(0, Math.min(1, (rpm - 1350) / 2650))
    this.pressure += (target - this.pressure) * (target > this.pressure ? this.rise : this.fall)
    const vent = Math.max(0, this.pressure - target)
    this.turbine += (420 + 1150 * this.pressure + 0.045 * rpm) / this.rate
    if (this.turbine >= 1) this.turbine--
    const turbo = (0.32 + turboMix) * (0.115 * this.pressure ** 2 * Math.sin(tau * this.turbine) +
      air * (0.17 * this.pressure + 2.6 * vent))
    const body = (0.74 - 0.32 * turboMix) * bass + 0.62 * Math.sin(a)
    const bite = 0.36 * Math.sin(2 * a) + 0.18 * Math.sin(3 * a) + 0.55 * edge
    return body * (0.54 + 0.82 * load + 0.22 * brake) +
      bite * (0.19 + 0.36 * turboMix + load * (0.38 + 0.55 * turboMix)) + turbo
  }
}
