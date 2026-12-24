import { Pipe, tau } from '../resonator.mjs?v=42'

export default {
  id: 'mazda', family: 'engine',
  create(rate) {
    const exhaust = new Pipe(rate, 154, 0.009)
    const intake = new Pipe(rate, 830, 0.004)
    let shaft = 0
    return (speed, load, brake, air, rpm) => {
      // Four rotors each fire once per eccentric shaft revolution.
      const port = Math.floor(shaft * 4)
      const rev = rpm * (1 + 0.4 * Math.min(1, (rpm - 780) / 5000))
      shaft = (shaft + rev / (60 * rate)) % 1
      const pulse = port === Math.floor(shaft * 4) ? 0 : 1 + 0.08 * air
      const a = tau * shaft
      const idle = Math.max(0, (2000 - rpm) / 1220)
      const body = 0.87 * exhaust.pulse(pulse) + 0.54 * Math.sin(4 * a) + 0.29 * Math.sin(2 * a)
      const howl = 0.55 * intake.pulse(pulse) + 0.52 * Math.sin(8 * a) + 0.23 * Math.sin(12 * a)
      return body * (0.64 + load + 0.21 * brake) * (1 + idle * 0.35 * Math.sin(a)) +
        howl * (0.14 + 0.94 * load) + air * (0.2 * load + 0.06 * brake)
    }
  }
}
