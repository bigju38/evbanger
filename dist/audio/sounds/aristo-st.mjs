import { tau } from '../resonator.mjs?v=44'

export default { id: 'aristo-st', family: 'inline-six', createEffect }

const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)))

function createEffect(rate) {
  let previous = 0, gear = 0, frame = Infinity, strength = 0, engagement = 0
  let seed = 47, body = 0
  const filter = 1 - 0.79 ** (48000 / rate)
  let selected = false
  return {
    update(control, enabled) {
      selected = enabled
      // The throttle request survives the torque cut even when engine load is zero.
      const next = selected ? control.gear : 0
      const load = control.shiftLoad ?? control.load
      // Ignore initial gear acquisition and joining a moving car.
      if (previous && next && Math.abs(next - previous) === 1) {
        const up = next > previous
        gear = next
        strength = up ? Math.min(1, load / 0.8) : 0.19
        engagement = up ? 0.102 : 0.054
        frame = 0
      }
      previous = next
      return frame < rate * 0.31
    },
    sample(engine) {
      if (frame >= rate * 0.31) return engine
      if (!selected) strength *= 1 - 200 / rate
      const t = frame++ / rate
      const u = t - engagement
      const gap = ease(t / 0.022) * ease(-u / 0.032)
      const rebound = ease(u / 0.024) * ease((0.16 - u) / 0.11)
      // A short, damped impact as the drivetrain takes up the load.
      const age = Math.max(0, u)
      const hit = ease(u / 0.004) * Math.exp(-age / 0.035) * ease((0.31 - t) / 0.03)
      const phase = tau * ((78 + gear * 3) * u + 1.23 * (1 - Math.exp(-age / 0.014)))
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      body += filter * (seed / 2147483648 - body)
      const impact = 0.21412 * Math.sin(phase) + 0.10706 * Math.sin(2.12 * phase) +
        0.05412 * Math.sin(3.35 * phase) + 0.32941 * body
      return engine + strength * ((-0.67 * gap + 0.11 * rebound) * engine + hit * impact)
    }
  }
}
