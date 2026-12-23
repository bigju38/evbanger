import { oscillator } from '../resonator.mjs?v=28'

export default {
  id: 'chopper', family: 'ambient',
  create(rate) {
    const blades = oscillator(rate), hub = oscillator(rate), turbine = oscillator(rate)
    let power = 0
    return (speed, load, brake, air) => {
      // The rotor spools more slowly than the blade slap responds to load.
      power += (load - power) / (rate * 0.4)
      const beat = 13 + 0.13 * speed + 3 * power
      const slap = (0.5 + 0.5 * blades(beat)) ** 3
      const body = hub(5 * beat)
      const whine = turbine(390 + 6 * speed + 150 * power)
      return (0.17 + 0.35 * load + (0.55 + 1.7 * load) * slap) * body +
        (0.08 + 0.24 * load) * whine + (0.25 + 2.4 * slap + brake) * air
    }
  }
}
