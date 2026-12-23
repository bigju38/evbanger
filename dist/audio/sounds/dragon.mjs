import { oscillator } from '../resonator.mjs?v=29'

export default {
  id: 'dragon', family: 'ambient',
  create(rate) {
    const throat = oscillator(rate), growl = oscillator(rate), flutter = oscillator(rate)
    let breath = 0
    return (speed, load, brake, air) => {
      breath += (load - breath) / (rate * 0.18)
      const hz = 61 + speed * 1.4 + 39 * breath - 13 * brake
      const rasp = flutter(19 + 8 * breath)
      const pitch = hz * (1 + 0.12 * rasp + 0.24 * air)
      const voice = throat(pitch)
      const snarl = growl(2.5 * pitch + 75 * breath * voice)
      return (0.35 + 0.81 * load) * voice + (0.09 + 0.52 * load) * snarl +
        (0.14 + 1.6 * breath + 0.92 * brake) * air * (1 + 0.56 * rasp)
    }
  }
}
