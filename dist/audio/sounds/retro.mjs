import { oscillator, tau } from '../resonator.mjs?v=33'

const notes = [2, 3, 4, 4.75, 6, 4.75, 4, 3]

export default {
  id: 'retro', family: 'ambient',
  create(rate) {
    const bass = oscillator(rate), lead = oscillator(rate), chorus = oscillator(rate)
    let step = 0
    return (speed, load, brake) => {
      // Keep the bass continuous and taper each arpeggio note at its edges.
      step = (step + (2 + 0.14 * speed) / rate) % notes.length
      const hz = 82.4 + speed * 1.6
      const root = bass(hz)
      const note = hz * notes[Math.floor(step)]
      const gate = 0.5 - 0.5 * Math.cos(tau * step)
      const synth = lead(note) + 0.52 * chorus(note * 1.006)
      return (0.35 + 0.66 * load) * root + (0.11 + 0.28 * load) * (2 * root * root - 1) +
        gate * (0.13 + 0.85 * load + 0.26 * brake) * synth
    }
  }
}
