import { Pipe, tau } from './resonator.mjs?v=37'

// Each preset shapes the same firing clock with its own exhaust and intake.
export function combustion(rate, { cylinders, pipes, body, edge, stretch = 0, boost = 0, unequal = false }) {
  const [tail, throat, head, collector] = pipes.map((hz, i) =>
    new Pipe(rate, hz, [0.012, 0.005, 0.003, 0.008][i]))
  // Two longer headers delay the arrival of half the boxer's exhaust pulses.
  const delay = unequal ? new Float32Array(Math.round(rate * 0.00427)) : null
  let index = 0, phase = 0, drift = 0, pressure = 0, whistle = 0
  return (speed, load, brake, air, rpm) => {
    const rev = rpm * (1 + stretch * Math.min(1, (rpm - 780) / 4900))
    const previous = Math.floor(phase)
    drift += 28.8 / rate
    const wobble = 1 + 0.003 * Math.sin(drift) + 0.002 * air
    phase = (phase + rev * cylinders * wobble / (120 * rate)) % cylinders
    const hit = previous !== Math.floor(phase) ? 1 + 0.072 * Math.sin(previous * 2.7) + 0.09 * air : 0
    let pulse = hit
    if (delay) {
      const late = previous === 1 || previous === 2 ? hit : 0
      pulse += delay[index] - late
      delay[index] = late
      index = (index + 1) % delay.length
    }
    const a = tau * phase
    const low = tail.pulse(pulse)
    const odd = collector.pulse(previous % 2 ? -hit : hit)
    const base = body(a, low, odd)
    const bite = 0.61 * throat.pulse(pulse) + 0.32 * head.pulse(pulse) +
      0.24 * Math.sin(2 * a) + 0.11 * Math.sin(3 * a)
    let voice = base * (0.59 + 0.87 * load + 0.22 * brake) + edge(a, bite, load, rev)
    if (boost) {
      const power = load * Math.min(1, Math.max(0, (rpm - 1500) / 2600))
      pressure += (power - pressure) / (rate * (power > pressure ? 0.23 : 0.09))
      whistle = (whistle + (410 + pressure * 1080 + 0.024 * rpm) / rate) % 1
      voice += boost * (0.12 * Math.sin(tau * whistle) * pressure ** 2 +
        air * (0.22 * pressure + 3.1 * Math.max(0, pressure - power)))
    }
    return voice + air * (0.18 * load + 0.07 * brake)
  }
}
