import { oscillator, tau } from '../resonator.mjs?v=29'

// Two double-acting cylinders give four exhaust beats per wheel revolution.
export default {
  id: 'steam', family: 'ambient',
  create(rate) {
    const boiler = oscillator(rate)
    let wheel = 0
    return (speed, load, brake, air) => {
      wheel = (wheel + speed / (5.6 * rate)) % 1
      const beat = 0.5 - 0.5 * Math.cos(tau * wheel * 4)
      const puff = beat ** 3 * (0.85 + 0.15 * Math.cos(tau * wheel)) * Math.min(1, speed)
      const rumble = boiler(68 + 0.75 * speed)
      return (0.32 + 0.55 * load + puff * (0.62 + load)) * rumble +
        (0.36 + puff * (2.1 + 4 * load) + 1.25 * brake) * air
    }
  }
}
