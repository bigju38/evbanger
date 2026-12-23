import { Pipe, tau } from './resonator.mjs?v=32'

// Six evenly spaced exhaust pulses over two crank revolutions.
export class InlineSix {
  constructor(rate) {
    this.rate = rate
    this.tail = new Pipe(rate, 96, 0.011)
    this.manifold = new Pipe(rate, 382, 0.0035)
    this.skirt = new Pipe(rate, 820, 0.0026)
    this.pin = new Pipe(rate, 1430, 0.0014)
    this.steel = this.orbit = this.rotor = this.jet = 0
    this.fade = 1 - Math.exp(-1 / (rate * 0.012))
    this.phase = this.turbine = this.pressure = 0
    this.rise = 1 - Math.exp(-1 / (rate * 0.24))
    this.fall = 1 - Math.exp(-1 / (rate * 0.105))
  }

  sample(rpm, load, brake, air, turboMix, sound) {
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
    let voice = body * (0.54 + 0.82 * load + 0.22 * brake) +
      bite * (0.19 + 0.36 * turboMix + load * (0.38 + 0.55 * turboMix)) + turbo

    // Keep the crank phase continuous when switching timbres.
    this.steel += this.fade * ((sound.steel || 0) - this.steel)
    this.orbit += this.fade * ((sound.orbit || 0) - this.orbit)
    this.rotor += this.fade * ((sound.rotor || 0) - this.rotor)
    if (this.steel > 0.0001) {
      const knock = this.skirt.pulse(pulse) + 0.65 * this.pin.pulse(pulse)
      voice += this.steel * (knock * (0.32 + 0.74 * load) - 0.06 * voice)
    }
    if (this.orbit > 0.0001) {
      // The turbine coasts through a torque cut while the fifth follows shaft speed.
      this.jet = (this.jet + (105 + 480 * this.pressure + 0.024 * rpm) / this.rate) % 1
      const chord = Math.sin(1.5 * a) + 0.65 * Math.sin(0.5 * a) + 0.4 * Math.sin(2 * a)
      const thrust = Math.sin(tau * this.jet) * this.pressure + air * (load + 2 * vent)
      voice += this.orbit * (chord * (0.22 + 0.43 * load) + 0.38 * thrust - 0.32 * voice)
    }
    if (this.rotor > 0.0001) {
      // Four beats per revolution with a higher harmonic that opens under load.
      const shaft = a * 4 / 3
      const whine = Math.sin(shaft) + 0.58 * Math.sin(2 * shaft) + 0.28 * Math.sin(3 * shaft)
      voice += this.rotor * (whine * (0.28 + 0.62 * load) - 0.42 * voice)
    }
    return voice
  }
}
