import { oscillator } from '../resonator.mjs?v=30'

export default {
  id: 'abyss', family: 'ambient',
  create(rate) {
    const song = oscillator(rate), tide = oscillator(rate), echo = oscillator(rate)
    let depth = 0
    return (speed, load, brake, air) => {
      // A slow bend and a second drifting voice suggest a distant whale call.
      depth += (load - brake * 0.48 - depth) / (rate * 0.32)
      const drift = tide(0.23 + speed * 0.006)
      const hz = 77 + speed * 1.35 + depth * 44 + 9 * drift
      const call = song(hz)
      return (0.35 + 0.81 * load) * call + (0.13 + 0.42 * load + 0.18 * brake) *
        echo(hz * (2.01 + 0.08 * drift)) + 0.18 * air
    }
  }
}
