import test from 'node:test'
import assert from 'node:assert/strict'
import { Demo, Transmission } from '../dist/driving/transmission.mjs'
import { EngineSynth } from '../dist/audio/synth.mjs'
import { sounds } from '../dist/audio/sounds.mjs'

function render(options, rate = 48000) {
  const synth = new EngineSynth(rate)
  Object.assign(synth.control, { rpm: 2800, volume: 1, speed: 20 }, options)
  const audio = new Float32Array(rate / 2)
  synth.render(audio)
  assert.ok(audio.every(x => Number.isFinite(x) && Math.abs(x) < 1))
  return audio
}

const rms = samples => Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
test('Audio stays bounded with audible idle and silent mute', () => {
  for (const rate of [44100, 48000, 96000]) {
    checkIdle(render({ rpm: 780, speed: 0 }, rate))
    assert.equal(rms(render({ volume: 0 }, rate)), 0)
    render({ rpm: 7050, speed: 78, load: 1, sound: 'sport' }, rate)
    render({ rpm: 7050, speed: 78, load: 1, sound: 'thunder' }, rate)
    assert.equal(rms(render({ volume: 0, sound: 'thunder' }, rate)), 0)
  }
})

test('Load, Sport mode and braking change the signal', () => {
  const base = render({ sound: 'classic' })
  assert.ok(rms(render({ sound: 'classic', load: 1 })) > 1.3 * rms(base))
  for (const change of [{ brake: 1 }, { sound: 'sport' }, { speed: 30 }]) {
    const diff = render({ sound: 'classic', ...change }).map((value, i) => value - base[i])
    assert.ok(rms(diff) > 0.01)
  }
})

test('All profiles brake and downshift without clicks or excess noise', () => {
  for (const { id: sound } of sounds) {
    const synth = new EngineSynth(48000), demo = new Demo(), box = new Transmission()
    Object.assign(synth.control, { sound, volume: 1 })
    demo.advance(0, 10, 0, box)
    const frame = new Float32Array(800)
    let prev = 0, delta = 0, energy = 0, peak = 0
    for (let i = 600; i < 1140; i++) {
      demo.advance(i / 60, (i + 1) / 60, 0, box)
      Object.assign(synth.control, { rpm: box.rpm, speed: demo.speed, brake: box.brake, load: box.cut > 0 ? 0 : box.load })
      synth.render(frame)
      for (const sample of frame) {
        const step = sample - prev
        if (i >= 660) {
          // Second differences emphasize broadband noise. Include frame boundaries.
          energy += (step - delta) ** 2
          peak = Math.max(peak, Math.abs(step))
        }
        prev = sample
        delta = step
      }
    }
    assert.ok(Math.sqrt(energy / (8 * 48000)) < 0.002, sound)
    assert.ok(peak < 0.06, sound)
  }
})

// Analyse the last 250 ms at 48 kHz, after the controls have settled.
function amplitude(audio, hz) {
  let a = 0, b = 0
  for (let i = 12000; i < audio.length; i++) {
    const angle = 2 * Math.PI * hz * i / 48000
    a += audio[i] * Math.sin(angle)
    b += audio[i] * Math.cos(angle)
  }
  return Math.hypot(a, b)
}

test('V8 combustion produces four pulses per revolution', () => {
  const audio = render({ rpm: 3000, sound: 'classic' })
  assert.ok(amplitude(audio, 200) > 5 * amplitude(audio, 210))
})

test('Thunder increases 36–108 Hz energy at idle and under load', () => {
  function bassEnergy(audio) {
    let energy = 0
    for (let hz = 36; hz <= 108; hz += 4) energy += amplitude(audio, hz) ** 2
    return energy
  }
  for (const rpm of [780, 3000, 6000]) {
    const drive = rpm === 780 ? { rpm, speed: 0 } : { rpm, speed: 25, load: 0.9 }
    const sport = render({ ...drive, sound: 'sport' })
    const thunder = render({ ...drive, sound: 'thunder' })
    const gain = bassEnergy(thunder) / bassEnergy(sport)
    assert.ok(gain > 2, 'Gain below 3 dB at ' + rpm + ' rpm')
    assert.ok(gain > (rms(thunder.subarray(12000)) / rms(sport.subarray(12000))) ** 2)
  }
})

test('426 Boost adds a supercharger while preserving bass', () => {
  const drive = { rpm: 3000, load: 1, sound: 'thunder' }
  const thunder = render(drive)
  const boost = render({ ...drive, sound: 'boost' })
  assert.ok(amplitude(boost, 725) > 3 * amplitude(thunder, 725))
  assert.ok(amplitude(boost, 50) > 0.6 * amplitude(thunder, 50))
})

test('Profile changes avoid abrupt signal jumps', () => {
  const synth = new EngineSynth(48000)
  const buffer = new Float32Array(4800)
  Object.assign(synth.control, { volume: 1, rpm: 3000, load: 0.9 })
  for (const sound of ['classic', 'thunder', 'steel', 'orbit', 'rotor', 'aristo', 'classic']) {
    const previous = buffer.at(-1)
    synth.control.sound = sound
    synth.render(buffer)
    assert.ok(Math.abs(buffer[0] - previous) < 0.2)
    assert.ok(buffer.every(Number.isFinite))
  }
})

test('Both inline six engines produce three pulses per revolution', () => {
  for (const sound of ['aristo', 'supra']) {
    for (const rpm of [2400, 3600, 6000]) {
      const audio = render({ sound, rpm, speed: 0, load: 0.8 })
      assert.ok(amplitude(audio, rpm / 20) > 10 * amplitude(audio, rpm / 15))
    }
    for (const rate of [44100, 96000]) {
      checkIdle(render({ sound, rpm: 780, speed: 0 }, rate))
    }
  }
})

test('Supra emphasizes turbo whine and pressure release on lift', () => {
  function run(sound) {
    const synth = new EngineSynth(48000)
    Object.assign(synth.control, { sound, volume: 1, rpm: 4000, load: 1 })
    synth.render(new Float32Array(96000))
    const full = new Float32Array(24000)
    synth.render(full)
    synth.control.load = 0
    const lift = new Float32Array(24000)
    synth.render(lift)
    const roughness = x => rms(x.slice(2).map((v, i) => v - 2 * x[i + 1] + x[i]))
    return [amplitude(full, 1750), roughness(lift.subarray(1200, 4800)), roughness(lift.subarray(18000))]
  }
  const aristo = run('aristo'), supra = run('supra')
  assert.ok(supra[0] > aristo[0] * 2)
  assert.ok(supra[1] > aristo[1] * 1.5 && supra[1] > supra[2] * 1.5)
})

function checkIdle(audio) {
  const level = rms(audio)
  assert.ok(level > 0.023 && level < 0.06, 'Idle level out of range ' + level)
}

test('Auto preserves speed and load dynamics across all engines', () => {
  for (const { id: sound } of sounds) {
    const db = (kmh, load = 0, valve = 'auto') =>
      20 * Math.log10(rms(render({ sound, speed: kmh / 3.6, load, valve }).subarray(12000)))
    checkIdle(render({ sound, rpm: 780, speed: 0 }))
    const steady = db(90)
    assert.ok(steady > db(50) + 1.5 && db(130) > steady + 1.5)
    assert.ok(db(90, 0.2) > steady + 4)
    assert.ok(db(90, 1) > steady + 10)
    assert.ok(db(90, 0, 'closed') < steady && db(90, 0, 'open') > steady)
    render({ sound, valve: 'open', speed: 78, rpm: 7050, load: 1 })
  }
})

test('The exhaust valve changes tone gradually during playback', () => {
  const drive = { rpm: 3000, load: 0.5 }
  const brightness = valve => {
    const audio = render({ ...drive, valve })
    return amplitude(audio, 600) / amplitude(audio, 200)
  }
  assert.ok(brightness('open') > 1.2 * brightness('closed'))
  const synth = new EngineSynth(48000), block = new Float32Array(24000)
  Object.assign(synth.control, drive, { volume: 1, valve: 'closed' })
  synth.render(block)
  const last = block.at(-1)
  synth.control.valve = 'open'
  synth.render(block)
  assert.ok(Math.abs(block[0] - last) < 0.06)
  assert.ok(rms(block.subarray(18000)) > 1.25 * rms(block.subarray(0, 960)))
})

test('Reference mix levels stay within 0.1% of the v13 render', () => {
  // First 500 ms at 48 kHz, including startup ramps, with deterministic noise.
  const reference = {
    classic: [0.161256, 0.246566, 0.270360],
    sport: [0.164969, 0.255457, 0.281254],
    thunder: [0.193052, 0.285093, 0.309267],
    boost: [0.211503, 0.316456, 0.344967],
    aristo: [0.140656, 0.219136, 0.241832],
    supra: [0.133616, 0.217351, 0.242954]
  }
  for (const [sound, levels] of Object.entries(reference)) {
    for (const [i, valve] of ['closed', 'auto', 'open'].entries()) {
      const actual = rms(render({ sound, valve, rpm: 3200, speed: 22, load: 0.45 }))
      assert.ok(Math.abs(actual / levels[i] - 1) < 0.001, sound + ' ' + valve)
    }
  }
})

test('Profile levels before the first two upshifts stay within 2 dB of Aristo', () => {
  const levels = sounds.map(({ id: sound }) => {
    const synth = new EngineSynth(48000), demo = new Demo(), box = new Transmission()
    const frame = new Float32Array(800)
    const powers = [], shifts = []
    for (let i = 0; i < 360; i++) {
      const gear = box.gear
      demo.advance(i / 60, (i + 1) / 60, 0, box)
      if (gear !== box.gear) shifts.push(Math.sqrt(powers.slice(-6).reduce((a, b) => a + b) / 6))
      Object.assign(synth.control, { sound, volume: 1, speed: demo.speed, rpm: box.rpm, load: box.cut ? 0 : box.load })
      synth.render(frame)
      powers.push(rms(frame) ** 2)
    }
    assert.equal(shifts.length, 2)
    return { sound, shifts }
  })
  const reference = levels.find(item => item.sound === 'aristo').shifts
  for (const { sound, shifts } of levels) {
    shifts.forEach((value, i) => assert.ok(Math.abs(20 * Math.log10(value / reference[i])) < 2, sound))
  }
})

test('Steel, Orbit and Rotor add distinct overtones to the Aristo base', () => {
  assert.deepEqual(sounds.slice(-3).map(sound => sound.id), ['steel', 'orbit', 'rotor'])
  const options = { rpm: 3000, load: 1 }
  const base = render({ ...options, sound: 'aristo' })
  for (const [sound, hz] of [['steel', 900], ['orbit', 225], ['rotor', 200]]) {
    const audio = render({ ...options, sound })
    assert.ok(amplitude(audio, hz) > 2 * amplitude(base, hz), sound)
    assert.ok(amplitude(audio, 150) > 0.4 * amplitude(base, 150), sound)
  }
})
