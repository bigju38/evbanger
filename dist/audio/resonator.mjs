export const tau = 2 * Math.PI

export class Pipe {
  constructor(rate, hz, decay) {
    const radius = Math.exp(-1 / (rate * decay))
    this.a = 2 * radius * Math.cos(tau * hz / rate)
    this.b = -radius * radius
    this.scale = Math.sin(tau * hz / rate)
    this.y = this.last = 0
  }

  pulse(input) {
    const next = this.a * this.y + this.b * this.last + this.scale * input
    this.last = this.y
    this.y = next
    return next
  }
}

export function oscillator(rate) {
  let phase = 0
  return hz => {
    phase = (phase + hz / rate) % 1
    return Math.sin(tau * phase)
  }
}
