import { oscillator } from '../resonator.mjs?v=30'

export default {
  id: 'reactor', family: 'ambient',
  create(rate) {
    const core = oscillator(rate), field = oscillator(rate), coolant = oscillator(rate)
    let charge = 0
    return (speed, load, brake, air) => {
      // A detuned field beats against the core. Stored energy vents on lift.
      charge += (load - charge) / (rate * 0.28)
      const hz = 60 + speed * 0.8
      const hum = core(hz)
      const pulse = field(hz + 2 + 5 * charge)
      const ring = coolant(4 * hz + charge * 360)
      const vent = Math.max(0, charge - load)
      return (0.34 + 0.66 * load) * hum + (0.12 + 0.31 * load) * pulse +
        (0.09 + 0.27 * load) * ring + air * (0.12 + 1.6 * vent + brake)
    }
  }
}
