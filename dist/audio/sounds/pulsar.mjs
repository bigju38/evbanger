import { oscillator, tau } from '../resonator.mjs?v=27'

export default {
  id: 'pulsar', family: 'ambient',
  create(rate) {
    const core = oscillator(rate), halo = oscillator(rate), chirp = oscillator(rate)
    let phase = 0
    return (speed, load, brake, air) => {
      phase = (phase + (0.65 + 0.065 * speed + load) / rate) % 1
      const hz = 58 + 2.2 * speed
      const sweep = brake > 0.1 ? 1 - phase : phase
      const wave = chirp(220 + 4 * speed + 560 * sweep ** 2)
      const envelope = 0.5 - 0.5 * Math.cos(tau * phase)
      return (0.31 + 0.78 * load) * core(hz) + (0.18 + 0.48 * load) * halo(1.502 * hz) +
        envelope * (0.09 + 0.54 * load + 0.32 * brake) * wave + (0.16 + load) * air
    }
  }
}
