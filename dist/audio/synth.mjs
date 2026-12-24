import { createShift } from './sounds/aristo-st.mjs?v=39'
import { createNitrous } from './sounds/nitrous.mjs?v=39'
import { tau } from './resonator.mjs?v=39'
import { V8Voice } from './v8-voice.mjs?v=39'
import { InlineSix } from './inline-six.mjs?v=39'
import { sounds, defaultSound, soundById } from './sounds.mjs?v=39'
import { defaultExhaust, exhaustById } from './exhaust.mjs?v=39'

export class EngineSynth {
  constructor(rate) {
    this.rate = rate
    this.voices = sounds.filter(sound => sound.create).map(sound => ({
      id: sound.id, sample: sound.create(rate), mix: 0
    }))
    this.voiceMix = null
    this.banked = new V8Voice(rate)
    this.inline = new InlineSix(rate)
    this.intake = createNitrous(rate)
    this.shift = createShift(rate)
    this.nitrousMix = 0
    this.inlineMix = this.turboMix = 0
    this.weight = 0
    this.boost = 0
    this.rpm = 780
    this.wheel = 0
    this.airFilter = 1 - Math.exp(-tau * 540 / rate)
    this.cabinet = 1 - Math.exp(-tau * 2200 / rate)
    this.stage = this.filtered = 0
    this.valve = this.muffled = 0
    this.valveRate = 1 - Math.exp(-1 / (rate * 0.045))
    this.silencer = 1 - Math.exp(-tau * 310 / rate)
    this.load = this.brake = this.speed = this.brightness = 0
    this.volume = this.hiss = this.low = 0
    this.smooth = 1 - Math.exp(-1 / (rate * 0.012))
    this.seed = 1234567
    this.control = { rpm: 780, load: 0, brake: 0, speed: 0, volume: 0, sound: defaultSound.id, valve: defaultExhaust.id }
  }

  render(output) {
    const c = this.control
    const k = this.smooth
    const sound = soundById.get(c.sound) ?? defaultSound
    // The throttle request survives the torque cut even when engine load is zero.
    this.shift.update(sound.shift ? c.gear : 0, c.shiftLoad ?? c.load)
    const { brightness = 0, weight = 0, boost = 0, turboMix = 0 } = sound
    const voiceMix = Number(Boolean(sound.create))
    // Start directly on the selected voice. Only crossfade during playback.
    if (this.voiceMix === null) {
      this.voiceMix = voiceMix
      for (const voice of this.voices) voice.mix = Number(voice.id === sound.id)
    }
    const inlineMix = Number(sound.family === 'inline-six')
    const { opening } = exhaustById.get(c.valve) ?? defaultExhaust
    for (let i = 0; i < output.length; i++) {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0
      const noise = this.seed / 2147483648
      this.rpm += k * (c.rpm - this.rpm)
      this.load += k * (c.load - this.load)
      this.brake += k * (c.brake - this.brake)
      this.speed += k * (c.speed - this.speed)
      this.volume += k * (c.volume - this.volume)
      this.brightness += k * (brightness - this.brightness)
      this.weight += k * (weight - this.weight)
      this.boost += k * (boost - this.boost)
      this.inlineMix += k * (inlineMix - this.inlineMix)
      this.turboMix += k * (turboMix - this.turboMix)
      const rpm = this.rpm
      const load = this.load
      const brake = this.brake
      const speed = this.speed
      this.low += 0.014 * (noise - this.low)
      this.hiss += this.airFilter * (noise - this.hiss)
      const air = this.hiss - this.low
      const rolling = Math.min(1, speed / 38)
      this.wheel = (this.wheel + (42 + speed * 2.4) / this.rate) % 1
      const resistance = rolling * rolling
      const road = rolling * (0.026 * Math.sin(tau * this.wheel) + 0.19 * this.low) +
        resistance * 0.09 * air
      this.voiceMix += k * (voiceMix - this.voiceMix)
      let engine = 0
      if (this.voiceMix < 0.9999 && this.inlineMix < 0.9999) {
        engine = this.banked.sample(rpm, load, brake, noise, air, rolling, this.brightness, this.weight, this.boost)
      }
      if (this.voiceMix < 0.9999 && this.inlineMix > 0.0001) {
        const six = this.inline.sample(rpm, load, brake, air, this.turboMix, sound) + brake * 0.07 * air
        engine += this.inlineMix * (six - engine)
      }
      if (this.voiceMix > 0.0001) {
        engine *= 1 - this.voiceMix
        for (const voice of this.voices) {
          voice.mix += k * (Number(voice.id === sound.id) - voice.mix)
          if (voice.mix > 0.0001) engine += voice.mix * voice.sample(speed, load, brake, air, rpm, voice.id === sound.id ? c.gear : 0)
        }
      }
      // Shape level after saturation so peaks do not flatten the throttle response.
      // Keep acoustic road load separate from the gearbox and the turbo.
      const demand = load * (2 - load)
      const target = opening(demand, resistance, sound.family === 'ambient' ? 780 + 100 * speed : rpm)
      this.valve += this.valveRate * (target - this.valve)
      const dry = engine / (1 + Math.abs(engine))
      this.muffled += this.silencer * (dry - this.muffled)
      const tone = this.muffled + (0.28 + 0.72 * this.valve) * (dry - this.muffled)
      const cruise = (0.26 + 0.12 * rolling + 0.31 * resistance) *
        (1 - 0.27 * this.weight) * (1 - 0.48 * brake)
      const gain = cruise + (0.95 - cruise) * demand + 0.11 * brake * (1 - demand)
      // Leave headroom under hard throttle, especially on the heavy V8s before an upshift.
      const highRev = Math.max(0, Math.min(1, (rpm - 4400) / 1600))
      const pull = Math.max(0, (load - 0.5) * 2)
      const trim = 1 - (1 - this.voiceMix) * (1 - this.inlineMix) * pull * (0.14 + this.weight * highRev * 0.16 + this.boost * 0.08)
      const signal = tone * gain * trim * (0.63 + 0.37 * this.valve) + road
      // Soften the harmonics introduced by saturation, including across blocks.
      this.stage += this.cabinet * (signal - this.stage)
      this.filtered += this.cabinet * (this.stage - this.filtered)
      if (!sound.nitrous && this.nitrousMix < 0.0001 && this.nitrousMix > 0) {
        this.intake.reset()
        this.nitrousMix = 0
      }
      this.nitrousMix += k * ((sound.nitrous || 0) - this.nitrousMix)
      const intake = this.nitrousMix > 0.0001
        ? this.nitrousMix * this.intake(rpm, load, c.gear || 1, noise, air) : 0
      // Round off combined peaks when a burst coincides with a combustion pulse.
      const mix = this.shift.sample(this.filtered, sound.shift) + intake / (1 + Math.abs(intake))
      const excess = Math.abs(mix) - 0.8
      output[i] = this.volume * (intake && excess > 0
        ? Math.sign(mix) * (0.8 + excess / (1 + 5 * excess)) : mix)
    }
  }
}
