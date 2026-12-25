import assert from 'node:assert/strict'
import { soundById, soundLoad } from '../dist/audio/sounds.mjs'
import { EngineSynth } from '../dist/audio/synth.mjs'
import { Demo } from '../dist/driving/demo.mjs'
import { Transmission } from '../dist/driving/transmission.mjs'

const profile = process.argv[2] ?? 'boost'
const rate = 48000
const block = new Float32Array(128)
const budget = 1000 * block.length / rate
const synth = new EngineSynth(rate)
const box = new Transmission()
box.gearbox = soundById.get(profile).gearbox
const demo = new Demo()
const durations = []
synth.control.volume = 1
synth.control.sound = profile
for (let i = 0; i < 500; i++) synth.render(block)
const start = performance.now()
for (let i = 0; i < 20 * rate / block.length; i++) {
  const t = performance.now()
  const dt = block.length / rate
  demo.update(i * dt, dt, 0)
  box.update(demo.speed, demo.accel, dt)
  Object.assign(synth.control, { rpm: box.rpm, gear: box.gear, shiftLoad: box.load, load: soundLoad(synth.control.sound, box), brake: box.brake, speed: demo.speed })
  synth.render(block)
  durations.push(performance.now() - t)
}
const elapsed = performance.now() - start
durations.sort((a, b) => a - b)
const p99 = durations[Math.floor(durations.length * 0.99)]
console.log('20 s simulated in %s ms, p99 %s ms per block, budget %s ms',
  elapsed.toFixed(1), p99.toFixed(3), budget.toFixed(3))
assert.ok(p99 < budget && elapsed < 20000, 'Real-time rendering budget exceeded')

// Compare two engines starting at exactly the same phase.
const quiet = new EngineSynth(rate)
const loaded = new EngineSynth(rate)
const reference = new Float32Array(rate / 10)
const output = new Float32Array(reference.length)
for (const synth of [quiet, loaded]) {
  synth.control.volume = 1
  synth.control.sound = profile
  synth.render(block)
}
loaded.control.load = 1
quiet.render(reference)
loaded.render(output)
const first = output.findIndex((sample, i) => Math.abs(sample - reference[i]) > 0.01)
assert.ok(first >= 0 && first / rate < 0.02)
console.log('Load response in %s ms excluding sensors, browser and audio output',
  (first * 1000 / rate).toFixed(2))
