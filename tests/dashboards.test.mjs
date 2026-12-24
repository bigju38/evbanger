import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboards, findDashboard, render, telemetry } from '../dist/ui/dashboards/index.mjs'
import { fraction, paletteKeys } from '../dist/ui/dashboards/draw.mjs'
import { languages } from '../dist/ui/i18n.mjs'

const sample = { speed: 25, rpm: 5400, gear: 3, accel: 2.4, trip: 1809, valid: true }

test('Stable dashboard IDs have translations and an unknown choice restores Original', () => {
  assert.deepEqual(dashboards.map(item => item.id), ['original', 'twin', 'pulse', 'apex', 'vector'])
  for (const item of dashboards) {
    assert.equal(findDashboard(item.id), item)
    for (const dictionary of Object.values(languages)) assert.ok(dictionary['dashboard.' + item.id])
  }
  for (const id of [null, 'missing', 'constructor']) assert.equal(findDashboard(id).id, 'original')
})

test('Meters clamp to scale, preserve unavailable GPS and use distance for reduced-motion-aware animation', () => {
  assert.deepEqual([-10, 4000, 9000].map(rpm => fraction(rpm, 8000)), [0, .5, 1])
  const data = telemetry(sample, false)
  assert.equal(data.speed, 90)
  assert.equal(data.phase, .5)
  assert.equal(telemetry(sample, true).phase, 0)
  const lost = telemetry({ ...sample, valid: false }, false)
  assert.equal(lost.speed, '–')
  assert.equal(lost.force, 0)
  assert.match(lost.accel, /^– /)
  assert.equal(lost.trip, data.trip)
})

test('Every custom instrument draws finite coordinates and uses the theme on wide and compact layouts', () => {
  for (const item of dashboards.slice(1)) {
    for (const [width, height] of [[1000,400],[600,540],[600,1000]]) {
      const colors = new Set()
      const draw = (...args) => assert.ok(args.every(Number.isFinite), item.id)
      const gradient = () => ({ addColorStop() {} })
      const ctx = {
        createLinearGradient: gradient, createRadialGradient: gradient,
        translate: draw, scale: draw, rotate: draw, transform: draw, setTransform: draw,
        save() {}, restore() {}, clearRect: draw, fillRect: draw, lineTo: draw,
        beginPath() {}, arc: draw, stroke() {}, fill() {}, fillText: (_, ...args) => draw(...args),
        set fillStyle(value) { assert.ok(value && typeof value !== 'function'); colors.add(value) },
        set strokeStyle(value) { assert.ok(value && typeof value !== 'function'); colors.add(value) }
      }
      const canvas = { width, height, getContext: () => ctx }
      const theme = Object.fromEntries(paletteKeys.map(key => [key, key]))
      for (const valid of [false, true]) {
        render(canvas, item, telemetry({ ...sample, valid }, false), theme, width === 600)
      }
      assert.ok(colors.has('accent'))
      assert.ok(colors.has('text'))
    }
  }
})
