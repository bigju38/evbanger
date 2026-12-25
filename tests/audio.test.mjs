import test from 'node:test'
import assert from 'node:assert/strict'
import { Demo } from '../dist/driving/demo.mjs'
import { Transmission } from '../dist/driving/transmission.mjs'
import { EngineSynth } from '../dist/audio/synth.mjs'
import { sounds, soundById, soundLoad } from '../dist/audio/sounds.mjs'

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
    render({ rpm: 7050, speed: 78, load: 1, sound: 'boost' }, rate)
    render({ rpm: 7050, speed: 78, load: 1, sound: 'nitrous', valve: 'open' }, rate)
    assert.equal(rms(render({ volume: 0, sound: 'boost' }, rate)), 0)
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
    box.gearbox = soundById.get(sound).gearbox
    Object.assign(synth.control, { sound, volume: 1 })
    demo.advance(0, 10, 0, box)
    const frame = new Float32Array(800)
    let prev = 0, delta = 0, energy = 0, peak = 0
    for (let i = 600; i < 1140; i++) {
      demo.advance(i / 60, (i + 1) / 60, 0, box)
      Object.assign(synth.control, { rpm: box.rpm, gear: box.gear, shiftLoad: box.load, speed: demo.speed, brake: box.brake, load: soundLoad(synth.control.sound, box) })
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

test('426 Boost adds a supercharger while preserving bass', () => {
  const drive = { rpm: 3000, load: 1, sound: 'boost' }
  const classic = render({ ...drive, sound: 'classic' })
  const boost = render({ ...drive, sound: 'boost' })
  assert.ok(amplitude(boost, 725) > 3 * amplitude(classic, 725))
  assert.ok(amplitude(boost, 50) > amplitude(classic, 50))
})

test('Profile changes avoid abrupt signal jumps', () => {
  const synth = new EngineSynth(48000)
  const buffer = new Float32Array(4800)
  Object.assign(synth.control, { volume: 1, rpm: 3000, load: 0.9 })
  for (const sound of [...sounds.map(entry => entry.id), 'aristo']) {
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
    box.gearbox = soundById.get(sound).gearbox
    const frame = new Float32Array(800)
    const powers = [], shifts = []
    for (let i = 0; i < 360; i++) {
      const gear = box.gear
      demo.advance(i / 60, (i + 1) / 60, 0, box)
      if (gear !== box.gear) shifts.push(Math.sqrt(powers.slice(-6).reduce((a, b) => a + b) / 6))
      Object.assign(synth.control, { sound, volume: 1, speed: demo.speed, rpm: box.rpm, gear: box.gear, shiftLoad: box.load, load: soundLoad(sound, box) })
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

test('Orbit adds a fifth to the Aristo base', () => {
  const options = { rpm: 3000, load: 1 }
  const base = render({ ...options, sound: 'aristo' })
  const orbit = render({ ...options, sound: 'orbit' })
  assert.ok(amplitude(orbit, 225) > 2 * amplitude(base, 225))
  assert.ok(amplitude(orbit, 150) > 0.4 * amplitude(base, 150))
})

test('New engines follow firing frequency and cut power during shifts', () => {
  for (const [sound, order, stretch] of [
    ['boxer', 2, 0], ['quattro', 2.5, 0], ['v10', 5, 0.45],
    ['mazda', 4, 0.4], ['v12', 6, 0.25], ['vtec', 2, 0.38], ['rallye2', 2, 0], ['rallye3', 2, 0]
  ]) {
    assert.equal(soundLoad(sound, { cut: 0.13, load: 1 }), 0)
    assert.equal(soundLoad(sound, { cut: 0, load: 0.8 }), 0.8)
    for (const rpm of [3000, 6000]) {
      const hz = order * rpm / 60 * (1 + stretch * Math.min(1, (rpm - 780) / (sound === 'mazda' ? 5000 : 4900)))
      const audio = render({ sound, rpm, load: 1 })
      assert.ok(amplitude(audio, hz) > 3 * amplitude(audio, hz + 32), sound + ' ' + rpm)
    }
    for (const rate of [44100, 96000]) {
      checkIdle(render({ sound, rpm: 780, speed: 0 }, rate))
      render({ sound, rpm: 7050, speed: 78, load: 1, valve: 'open' }, rate)
    }
  }
})

test('VTEC opens the high cam progressively at high revs', () => {
  function third(rpm) {
    const hz = rpm / 30 * (1 + 0.38 * Math.min(1, (rpm - 780) / 4900))
    return amplitude(render({ sound: 'vtec', rpm, load: 1 }), 3 * hz)
  }
  assert.ok(third(5000) > 2 * third(4100))
})

test('Non-car voices follow speed without simulated gear interruptions', () => {
  const box = { cut: 0.13, load: 0.8 }
  assert.equal(soundLoad('aristo', box), 0)
  const ids = sounds.filter(sound => sound.family === 'ambient').map(sound => sound.id)
  assert.deepEqual(ids, ['reactor'])
  for (const sound of ids) {
    assert.equal(soundLoad(sound, box), box.load)
    const drive = { sound, speed: 14, load: box.load }
    const low = render({ ...drive, rpm: 780 })
    const high = render({ ...drive, rpm: 6800 })
    assert.ok(low.every((sample, i) => sample === high[i]), sound)
    assert.equal(rms(render({ ...drive, volume: 0 })), 0)
    for (const rate of [44100, 96000]) render({ ...drive, speed: 78, brake: 1 }, rate)
  }
})

test('Reactor beats around the core frequency', () => {
  const reactor = render({ sound: 'reactor', speed: 0, load: 0 })
  for (const hz of [60, 62]) assert.ok(amplitude(reactor, hz) > 5 * amplitude(reactor, 84))
})

test('Nitrous Overdrive keeps the Aristo base and softens its rush in higher gears', () => {
  const intake = options => {
    const base = render({ ...options, sound: 'aristo' })
    return render({ ...options, sound: 'nitrous' }).map((x, i) => x - base[i])
  }
  assert.equal(rms(intake({ rpm: 1600, load: 1 })), 0)
  assert.equal(rms(intake({ rpm: 4000, load: 0.25 })), 0)
  const first = intake({ gear: 1, load: 0.9 })
  const third = intake({ gear: 3, load: 0.9 })
  assert.ok(rms(first) > rms(third) && rms(third) > 0.02)
  assert.ok(rms(first.subarray(4000, 9000)) > 1.5 * rms(third.subarray(4000, 9000)))
  assert.equal(soundLoad('nitrous', { cut: 0.13, load: 1 }), 0)
})

test('Nitrous vents after a sustained lift, fades and clears on a profile switch', () => {
  const pair = ['nitrous', 'aristo'].map(sound => {
    const synth = new EngineSynth(48000)
    Object.assign(synth.control, { sound, volume: 1, speed: 22, rpm: 4100, gear: 3 })
    return synth
  })
  function difference(load, seconds) {
    const [a, b] = pair.map(synth => {
      synth.control.load = load
      const samples = new Float32Array(48000 * seconds)
      synth.render(samples)
      return samples
    })
    return rms(a.map((x, i) => x - b[i]))
  }
  const rush = difference(0.9, 0.6)
  difference(0, 0.13)
  const cut = difference(0, 0.04)
  const release = difference(0, 0.4)
  assert.ok(release > cut && release < rush * 0.25)
  difference(0, 1)
  assert.ok(difference(0, 0.25) < release / 2)
  pair[0].control.sound = 'aristo'
  difference(0, 0.3)
  pair[0].control.sound = 'nitrous'
  assert.equal(difference(0, 0.3), 0)
})

test('Aristo ST matches Aristo between shifts and dips before re-engagement', () => {
  function run(sound, from, gear, shiftLoad, volume = 1) {
    const synth = new EngineSynth(48000)
    Object.assign(synth.control, { sound, gear: from, rpm: 3800, load: 0.8, volume })
    synth.render(new Float32Array(9600))
    Object.assign(synth.control, { gear, load: 0, shiftLoad })
    const samples = new Float32Array(19200)
    synth.render(samples)
    return samples
  }
  const base = run('aristo', 1, 2, 1)
  const st = run('aristo-st', 1, 2, 1)
  const difference = st.map((x, i) => x - base[i])
  assert.ok(rms(st.subarray(1200, 3200)) < 0.4 * rms(base.subarray(1200, 3200)))
  assert.ok(rms(difference.subarray(5100, 6600)) > 0.04)
  assert.equal(rms(difference.subarray(15000)), 0)
  assert.deepEqual(run('aristo-st', 1, 1, 1), base)
  assert.deepEqual(run('aristo-st', 1, 2, 0), base)
  assert.deepEqual(run('aristo-st', 1, 5, 1), base)
  assert.equal(rms(run('aristo-st', 1, 2, 1, 0)), 0)
  const down = run('aristo-st', 2, 1, 0).map((x, i) => x - base[i])
  assert.ok(rms(down) > 0 && rms(down) < rms(difference) / 3)
})

test('Rev matching briefly restores combustion sound during a cut', () => {
  const box = { cut: 0.05, load: 0, blip: 0.35 }
  assert.equal(soundLoad('aristo', box), 0.35)
  assert.equal(soundLoad('reactor', box), 0)
  box.blip = 0
  assert.equal(soundLoad('aristo', box), 0)
})

test('Auto exhaust stays near closed at idle and opens under load', () => {
  const synth = new EngineSynth(48000)
  const block = new Float32Array(48000)
  Object.assign(synth.control, { valve: 'auto', volume: 0.5 })
  synth.render(block)
  assert.ok(synth.valve > 0.15 && synth.valve < 0.22)
  Object.assign(synth.control, { rpm: 6000, load: 1, speed: 30 })
  synth.render(block)
  assert.ok(synth.valve > 0.95)
})

test('Rallye demo keeps four gears, distinct shift timing and warm idle', () => {
  for (const [sound, idle, times] of [
    ['rallye2', 1020, [2.94, 4.87, 7.18]],
    ['rallye3', 1190, [3.39, 4.99, 7.33]]
  ]) {
    const box = new Transmission()
    const demo = new Demo()
    const shifts = []
    const gears = [1]
    for (let frame = 0; frame < 1200; frame++) {
      box.gearbox = soundById.get(sound).gearbox
      const previous = box.gear
      demo.advance(frame / 60, (frame + 1) / 60, 0, box)
      if (previous !== box.gear) gears.push(box.gear)
      if (previous < box.gear) {
        shifts.push(frame / 60)
        assert.equal(soundLoad(sound, box), 0)
      }
    }
    assert.deepEqual(gears, [1, 2, 3, 4, 3, 2, 1])
    shifts.forEach((time, i) => assert.ok(Math.abs(time - times[i]) < 0.03))
    assert.equal(Math.round(box.rpm), idle)
    checkIdle(render({ sound, rpm: idle, speed: 0 }))
  }
})

test('Changing gearbox at motorway speed selects a valid gear immediately', () => {
  const box = new Transmission()
  for (const [id, gear] of [['aristo', 6], ['rallye2', 4], ['rallye3', 4], ['sport', 6]]) {
    box.gearbox = soundById.get(id).gearbox
    box.update(35, 0, 1 / 60)
    assert.equal(box.gear, gear)
    assert.ok(Number.isFinite(box.rpm))
  }
})

test('Rallye 3 has a brighter intake than Rallye 2 under load', () => {
  function brightness(sound) {
    const audio = render({ sound, rpm: 5100, load: 0.9 }).subarray(12000)
    const differences = audio.subarray(1).map((value, i) => value - audio[i])
    return rms(differences) / rms(audio)
  }
  assert.ok(brightness('rallye3') > brightness('rallye2') * 1.1)
})
