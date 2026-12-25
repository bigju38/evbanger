import { oscillator, Pipe, tau } from '../resonator.mjs?v=44'

export default { id: 'nitrous', family: 'inline-six', createEffect }

// Intake pressure is independent of the exhaust valve. Keep the release quiet
// and wait out the transmission's brief torque cut before venting.
function createEffect(rate) {
  const whistle = oscillator(rate)
  const throat = new Pipe(rate, 1180, 0.0007)
  const filter = hz => 1 - Math.exp(-tau * hz / rate)
  const low = filter(530), high = filter(7600), mid = filter(2450)
  const smooth = 1 - Math.exp(-1 / (rate * 0.025))
  const scale = 1 / Math.sqrt(rate * 0.0007)
  const hold = 0.17
  let bass = 0, body = 0, top = 0, pressure = 0, charge = 0
  let lastGear = 0, age = Infinity, coast = Infinity, vent = 0, flutter = 0
  function sample(rpm, load, gear, noise, air) {
    const demand = Math.max(0, (load - 0.32) / 0.68)
    const target = demand * Math.min(1, Math.max(0, (rpm - 1960) / 260))
    if (gear > lastGear || (target > 0.05 && coast > hold)) age = 0
    if (gear < lastGear && coast < 10) flutter = 1
    lastGear = gear
    if (target > 0.05) {
      coast = 0
      charge = Math.max(pressure, charge * (1 - 1 / rate))
    } else {
      coast += 1 / rate
    }
    age += 1 / rate
    pressure += smooth * (target - pressure)
    bass += low * (noise - bass)
    body += mid * (noise - body)
    top += high * (noise - top)
    const hiss = top - bass
    const resonance = throat.pulse(noise) * scale
    const shift = Math.min(1, Math.max(0, (gear - 1) / 2))
    const rise = Math.min(1, age / (0.18 + 0.24 * shift))
    const surge = rise * Math.exp(-Math.max(0, age - 0.23 - 0.24 * shift) / 0.36)
    const jet = (1 - shift * 0.71) * hiss + shift * (body - bass) + 0.92 * resonance
    const rush = pressure * (0.105 + (0.36 - 0.12 * shift) * surge) * jet
    const elapsed = Math.max(0, coast - hold)
    vent += smooth * ((coast > hold && coast < 10 ? charge : 0) - vent)
    flutter *= 1 - 6 / rate
    if (vent < 0.0001) return rush
    const spin = Math.exp(-elapsed / 1.94)
    const tone = whistle(540 + 1370 * spin + 95 * flutter)
    const release = hiss * (0.035 * Math.exp(-elapsed / 0.26) + 0.004 * spin)
    return rush + vent * (release + (0.005 * spin + 0.0009 * flutter) * (tone + 3 * air))
  }
  function reset() {
    lastGear = pressure = charge = vent = flutter = 0
    coast = Infinity
  }
  let mix = 0
  let selected = false
  let gear = 1
  const fade = 1 - Math.exp(-1 / (rate * 0.012))
  return {
    update(control, enabled) {
      selected = enabled
      gear = control.gear || 1
      return selected || mix > 0
    },
    sample(engine, rpm, load, noise, air) {
      if (!selected && mix < 0.0001 && mix > 0) {
        reset()
        mix = 0
      }
      mix += fade * (Number(selected) - mix)
      if (mix <= 0.0001) return engine
      const intake = mix * sample(rpm, load, gear, noise, air)
      const combined = engine + intake / (1 + Math.abs(intake))
      // Round off combined peaks when a burst coincides with a combustion pulse.
      const excess = Math.abs(combined) - 0.8
      return intake && excess > 0
        ? Math.sign(combined) * (0.8 + excess / (1 + 5 * excess)) : combined
    }
  }
}
