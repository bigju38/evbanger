import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboards, findDashboard, shiftFlash, telemetry } from '../dist/ui/dashboards/index.mjs'
import { brushes, fraction, glow, neon, paletteKeys } from '../dist/ui/dashboards/draw.mjs'
import { languages } from '../dist/ui/i18n.mjs'

const sample = { speed: 25, rpm: 5400, gear: 3, accel: 2.4, trip: 1809, valid: true }

test('Stable dashboard IDs have translations and an unknown choice restores Vector', () => {
  assert.deepEqual(dashboards.map(item => item.id), ['vector', 'original', 'twin', 'pulse', 'apex'])
  for (const item of dashboards) {
    assert.equal(findDashboard(item.id), item)
    for (const dictionary of Object.values(languages)) assert.ok(dictionary['dashboard.' + item.id])
  }
  for (const id of [null, 'missing', 'constructor']) assert.equal(findDashboard(id).id, 'vector')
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

test('Every canvas instrument draws finite coordinates and uses the theme on wide and compact layouts', t => {
  globalThis.devicePixelRatio = 1
  t.after(() => { delete globalThis.devicePixelRatio })
  for (const item of dashboards.filter(item => item.surface === 'canvas')) {
    for (const [width, height] of [[1000,400],[600,540],[600,1000]]) {
      const colors = new Set()
      const draw = (...args) => assert.ok(args.every(Number.isFinite), item.id)
      const gradient = () => ({ addColorStop() {} })
      const ctx = {
        createLinearGradient: gradient, createRadialGradient: gradient,
        translate: draw, scale: draw, rotate: draw, transform: draw, setTransform: draw,
        save() {}, restore() {}, clearRect: draw, fillRect: draw, lineTo: draw, moveTo: draw,
        beginPath() {}, arc: draw, stroke() {}, fill() {}, fillText: (_, ...args) => draw(...args),
        set fillStyle(value) { assert.ok(value && typeof value !== 'function'); colors.add(value) },
        set strokeStyle(value) { assert.ok(value && typeof value !== 'function'); colors.add(value) }
      }
      const canvas = { width, height, getContext: () => ctx }
      const theme = Object.fromEntries(paletteKeys.map(key => [key, key]))
      canvas.style = {}
      const view = item.mount(canvas, { clientWidth: width, clientHeight: height })
      view.resize()
      for (const valid of [false, true]) {
        view.draw(telemetry({ ...sample, valid }, false), theme)
      }
      view.preview(canvas, telemetry(sample, true), theme)
      assert.ok(colors.has('accent'))
      assert.ok(colors.has('text'))
    }
  }
})

test('Shift highlights fade out, and reduced motion preserves readings without decorative movement', () => {
  assert.deepEqual([0, 140, 280, 1000].map(shiftFlash), [1, .25, 0, 0])
  const moving = { ...sample, flash: .7 }
  const live = telemetry(moving, false)
  assert.equal(live.flash, .7)
  assert.ok(live.drift > 0)
  assert.deepEqual(telemetry(moving, true), { ...live, phase: 0, drift: 0, flash: 0 })
  assert.equal(telemetry({ ...moving, valid: false }, false).flash, 0)
  assert.equal(telemetry({ ...sample, trip: 2000 }, false).distanceProgress, 0)
  assert.equal(telemetry({ ...sample, trip: 2250 }, false).distanceProgress, .25)
})

test('Neon intensity is local to the glow and glass blurs only the framed background', () => {
  const events = []
  const stack = []
  const ctx = {
    globalAlpha: 1, filter: 'none',
    save() { stack.push([this.globalAlpha, this.filter]) },
    restore() { [this.globalAlpha, this.filter] = stack.pop() },
    translate() {}, scale() {}, beginPath() {}, lineTo() {}, clip() {},
    getTransform: () => ({ a: 2, d: 2, e: 20, f: 40 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() { events.push(this.globalAlpha) },
    drawImage(_, ...args) { events.push([this.filter, ...args]) },
    fill() { events.push([this.filter, this.globalAlpha]) }
  }
  assert.equal(neon, .7)
  glow(ctx, 10, 10, 40, 30, '#ff492e', .5)
  const p = brushes(ctx, { 'dial-center': '#111317' })
  p.glass([0,0,50,0,50,30,0,30], true)
  assert.deepEqual(events, [.35, ['blur(3px)', 20,40,100,60,0,0,50,30], ['none', .84]])
  assert.equal(ctx.globalAlpha, 1)
  assert.equal(ctx.filter, 'none')
  assert.equal(stack.length, 0)
})
