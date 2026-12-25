import { tau } from './resonator.mjs?v=44'

// Constant peak gain keeps the exhaust and intake balanced across sample rates.
function band(rate, hz, quality) {
  const angle = tau * hz / rate
  const gain = 1 / (1 + Math.tan(angle / (2 * quality)))
  const feedback = 2 * gain * Math.cos(angle)
  let first = 0, second = 0
  return input => {
    const excitation = (1 - gain) * input
    const output = excitation + first
    first = feedback * output + second
    second = (1 - 2 * gain) * output - excitation
    return output
  }
}

export function rallye(rate, { exhaust, intake, bite, width, flutter, gain }) {
  const low = band(rate, exhaust[0], 1.35)
  const mid = band(rate, exhaust[1], 1.8)
  const high = band(rate, 516, 2.1)
  const throat = band(rate, intake[0], 2.8)
  const horn = band(rate, intake[1], 3)
  const edge = band(rate, intake[2], 2)
  const valves = band(rate, 2360, 3)
  const cylinders = [1, 0.83, 1.08, 0.91]
  const runners = [1, 0.63, 0.79, 1.09]
  const pipe = new Float32Array(Math.round(rate * 0.0039))
  const reflection = Math.round(rate * 0.0016)
  const decay = Math.exp(-tau / (rate * 0.053))
  const smooth = 1 - Math.exp(-tau * width / rate)
  let phase = 0, cylinder = 0, position = 0
  let pulse = 0, filtered = 0, wobble = 0
  let lastGear = 0, lastBrake = 0, pop = 0, age = 0

  return (speed, load, brake, air, rpm, gear) => {
    // Two firings per revolution, with small cycle-to-cycle differences at idle.
    phase += (rpm + wobble) / (30 * rate)
    let strike = 0
    if (phase >= 1) {
      phase -= 1
      cylinder = (cylinder + 1) % 4
      wobble = flutter * air * (1 - 0.8 * load)
      strike = 1 + (0.8 - 0.5 * load) * air
    }
    pulse += smooth * (strike * cylinders[cylinder] * rate / width - pulse)
    filtered += smooth * (pulse - filtered)
    const echo = pipe[(position + pipe.length - reflection) % pipe.length]
    const header = filtered - 0.44 * echo + 0.31 * pipe[position]
    pipe[position] = filtered
    position = (position + 1) % pipe.length
    const angle = tau * (phase + cylinder)
    const tail = 1.32 * low(header) + mid(header) + 0.82 * high(header) +
      0.24 * header + 0.14 * Math.sin(angle) + 0.085 * Math.sin(angle / 2)
    const induction = strike * runners[cylinder] * rate / 1650 + air * (0.4 + 0.3 * Math.cos(angle))
    const bark = throat(induction) + 0.94 * horn(induction) + (0.3 + 0.72 * bite) * edge(induction)
    const rev = rpm / 7000
    const metal = 0.11 * valves(strike * rate / 2600) + 0.021 * rev * Math.sin(5.5 * angle)

    // One short exhaust puff per shift or hard lift, independent of frame rate.
    if ((gear && lastGear && gear !== lastGear) || (brake > 0.45 && lastBrake <= 0.45 && rpm > 2600)) {
      age = 0
      pop = bite * (gear !== lastGear ? 0.48 : 0.72)
    }
    lastGear = gear
    lastBrake = brake
    let puff = 0
    if (pop > 0.001) {
      age += 1 / rate
      pop *= decay
      puff = pop * Math.min(1, age * 800) * (Math.sin(tau * (105 * age + 2 * (1 - Math.exp(-63 * age)))) + air)
    }
    return gain * (tail * (0.64 + 0.1 * load + 0.12 * rev) +
      bite * load * (0.28 + 0.7 * rev) * bark + metal + puff)
  }
}
