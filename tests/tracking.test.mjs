import test from 'node:test'
import assert from 'node:assert/strict'
import { Tracker } from '../dist/driving/tracker.mjs'
import { Demo } from '../dist/driving/demo.mjs'
import { Transmission } from '../dist/driving/transmission.mjs'
import { GpsFeed } from '../dist/driving/gps.mjs'

function fix(car, time, speed, longitude, stamp = time) {
  const coords = { speed, longitude, latitude: 0, accuracy: 3 }
  car.fix({ timestamp: stamp * 1000, coords }, time)
  car.update(time, 1 / 60)
}

test('Invalid speeds without coordinates cannot start or extend a trip', () => {
  for (const speed of [null, undefined, -1, NaN, Infinity, 101]) {
    const car = new Tracker()
    fix(car, 0, speed)
    assert.equal(car.valid, false)
  }
  const car = new Tracker()
  fix(car, 1, 0.4)
  assert.equal(car.speed, 0)
  fix(car, 2, 10)
  fix(car, 6, NaN)
  assert.equal(car.valid, false)
  assert.equal(car.trip, 5)
})

test('Position speed follows the short path across the date line', () => {
  const car = new Tracker()
  fix(car, 0, null, 179.9999)
  fix(car, 1, null, -179.9999)
  assert.ok(Math.abs(car.speed - 22.24) < 0.01)
  fix(car, 2, null, -179.9997)
  assert.ok(Math.abs(car.trip - 22.24) < 0.01)
})

test('Switching speed sources does not integrate across incompatible readings', () => {
  const car = new Tracker()
  fix(car, 0, 7, 0)
  fix(car, 1, null, 0.0001)
  assert.equal(car.trip, 0)
  assert.equal(car.accel, 0)
  fix(car, 2, null, 0.0002)
  const distance = car.trip
  assert.ok(Math.abs(distance - 11.12) < 0.01)
  fix(car, 3, 20, 0.0003)
  assert.equal(car.speed, 20)
  assert.equal(car.accel, 0)
  assert.equal(car.trip, distance)
  fix(car, 4, 20, 0.0004)
  assert.equal(car.trip, distance + 20)
})

test('A clock jump mid-trip permanently switches to receipt intervals', () => {
  const car = new Tracker()
  fix(car, 100, 8, undefined, 98)
  fix(car, 101, 10, undefined, 3600)
  fix(car, 102, 12, undefined, 99)
  assert.equal(car.trip, 20)
  assert.equal(car.delay, 0)
  assert.ok(car.accel > 0)
})

test('GPS gaps return the transmission to idle without phantom braking or distance', () => {
  const car = new Tracker()
  const box = new Transmission()
  fix(car, 0, 28)
  fix(car, 1, 30)
  for (let frame = 0; frame < 300; frame++) {
    car.update(1 + frame / 60, 1 / 60)
    box.update(car.speed, car.accel, 1 / 60)
  }
  assert.equal(car.valid, false)
  assert.equal(box.gear, 1)
  assert.ok(box.rpm < 781 && box.load < 0.001 && box.brake < 0.001)
  fix(car, 6, 12)
  assert.equal(car.trip, 29)
  assert.equal(car.accel, 0)
})

test('A missed poll can retry and a superseded denial cannot stop a recovered watch', async t => {
  let time = 0
  t.mock.method(Date, 'now', () => time * 1000)
  const tracker = new Tracker()
  const polls = []
  const denied = t.mock.fn()
  let watch
  const feed = new GpsFeed({
    watchPosition(success, failure) {
      watch = success
      failure({ code: 3 })
      return 0
    },
    getCurrentPosition(success, failure) { polls.push({ success, failure }) },
    clearWatch: t.mock.fn(),
  }, tracker, denied, { query: () => ({ state: 'denied' }) })
  feed.start(time)
  for (time of [3, 4, 8, 9]) feed.tick(time)
  assert.equal(polls.length, 2)
  polls[0].failure({ code: 1 })
  await Promise.resolve()
  assert.equal(denied.mock.callCount(), 0)
  watch({ timestamp: Date.now(), coords: { speed: 12 } })
  polls[1].success({ timestamp: Date.now() + 500, coords: { speed: 0 } })
  tracker.update(time, 0.1)
  assert.equal(tracker.speed, 12)
  assert.equal(feed.message, '')
  assert.equal(feed.polling, false)
  feed.stop()
})

test('Manual demo pedals override automatic phases and release at zero speed', () => {
  const demo = new Demo()
  const box = new Transmission()
  demo.advance(0, 1, -6, box)
  assert.equal(demo.trip, 0)
  demo.advance(1, 3, 5.8, box)
  assert.ok(Math.abs(demo.speed - 11.6) < 0.001)
  assert.ok(Math.abs(demo.trip - 11.6) < 0.001)
  demo.advance(3, 6, -6, box)
  assert.equal(demo.speed, 0)
  assert.equal(box.gear, 1)
  demo.advance(6, 7, 0, box)
  assert.ok(Math.abs(demo.speed - 4.15) < 0.001)
})
