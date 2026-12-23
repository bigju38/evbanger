import { oscillator } from '../resonator.mjs?v=27'

export default {
  id: 'metro', family: 'ambient',
  create(rate) {
    const traction = oscillator(rate), inverter = oscillator(rate)
    let pitch = 196
    return (speed, load, brake, air) => {
      // Glide between three traction tones at launch, then follow wheel speed.
      const target = speed < 2 ? 196 : speed < 4 ? 247 : speed < 6 ? 294 : 294 + 11 * (speed - 6)
      pitch += (target - pitch) / (rate * 0.037)
      const line = inverter(pitch)
      const motor = traction(63 + 4.6 * speed)
      return (0.33 + 0.82 * load) * motor + (0.14 + 0.53 * load + 0.25 * brake) * line +
        0.32 * load * (2 * line * line - 1) + (0.14 + brake) * air
    }
  }
}
