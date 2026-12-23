import test from 'node:test'
import assert from 'node:assert/strict'
import { GpsFeed } from '../dist/driving/gps.mjs'
import { Tracker } from '../dist/driving/tracker.mjs'

function setup(t, permissions) {
  let time = 100
  t.mock.method(Date, 'now', () => time * 1000)
  const tracker = new Tracker()
  const watches = []
  const polls = []
  const cleared = []
  const denied = t.mock.fn()
  const feed = new GpsFeed({
    watchPosition(success, error) {
      watches.push({ success, error })
      return watches.length - 1
    },
    clearWatch(id) { cleared.push(id) },
    getCurrentPosition(success, error, options) {
      assert.equal(options.maximumAge, 0)
      polls.push({ success, error })
    }
  }, tracker, denied, permissions)
  feed.start(time)
  function tick(seconds) {
    time = 100 + seconds
    feed.tick(time)
    tracker.update(time, 0.1)
  }
  function position(speed) {
    return { timestamp: time * 1000, coords: { speed } }
  }
  return { feed, tracker, watches, polls, cleared, denied, tick, position }
}

test('Single readings bridge a silent watch until continuous updates resume', t => {
  const { feed, watches, polls, tracker, tick, position } = setup(t)
  tick(2)
  assert.equal(polls.length, 0)
  tick(3)
  tick(3.2)
  assert.equal(polls.length, 1)
  polls[0].success(position(10))
  tick(3.4)
  assert.equal(tracker.valid, true)
  assert.equal(tracker.speed, 10)
  assert.equal(feed.polling, true)
  tick(4)
  assert.equal(polls.length, 2)
  watches[0].success(position(11))
  polls[1].success(position(0))
  tick(6)
  assert.equal(tracker.lastSpeed, 11)
  assert.equal(feed.polling, false)
  assert.equal(polls.length, 2)
})

test('A slow watch gets a 20-second timeout and restarts after 30 seconds', t => {
  const { feed, watches, polls, cleared, tracker, tick, position } = setup(t)
  for (let second = 1; second <= 20; second++) tick(second)
  assert.equal(watches.length, 1)
  assert.deepEqual(cleared, [])
  for (let second = 21; second <= 30; second++) tick(second)
  assert.equal(watches.length, 2)
  assert.deepEqual(cleared, [0])
  assert.equal(feed.message, 'gpsSilent')
  assert.equal(tracker.valid, false)
  watches[0].success(position(90))
  assert.equal(tracker.lastTime, undefined)
  polls.at(-1).success(position(5))
  tick(30.1)
  assert.equal(tracker.speed, 5)
})

test('GPS clock skew preserves native speed, acceleration and distance', t => {
  const { tracker, watches, tick } = setup(t)
  const send = (timestamp, speed) => watches[0].success({ timestamp, coords: { speed } })
  send(3700000, 10)
  tick(0.1)
  assert.equal(tracker.receiptClock, true)
  assert.equal(tracker.valid, true)
  assert.equal(tracker.speed, 10)
  tick(1)
  send(3701000, 12)
  tick(1.05)
  assert.ok(tracker.accel > 0)
  assert.equal(tracker.trip, 11)
  tick(2)
  send(3701000, 12)
  assert.equal(tracker.trip, 11)
  tick(5)
  assert.equal(tracker.valid, false)
})

test('Frozen timestamps still allow speed estimates from positions', t => {
  const { tracker, watches, tick } = setup(t)
  for (let i = 0; i <= 4; i++) {
    tick(i)
    watches[0].success({ timestamp: 1000, coords: {
      speed: 0, latitude: i * 12 / 111195, longitude: 0, accuracy: 5
    } })
  }
  tick(4.05)
  assert.equal(tracker.source, 'gpsDerived')
  assert.equal(Math.round(tracker.speed * 3.6), 43)
})

test('Denied access and manual stops invalidate stale callbacks', async t => {
  const { feed, watches, polls, cleared, denied, tick, position, tracker } = setup(t, { query: () => ({ state: 'denied' }) })
  tick(3)
  polls[0].error({ code: 1 })
  await Promise.resolve()
  assert.equal(denied.mock.callCount(), 1)
  feed.stop()
  watches[0].success(position(10))
  tick(20)
  assert.deepEqual(cleared, [0])
  assert.equal(polls.length, 1)
  assert.equal(tracker.valid, false)
})

test('Missing timestamps fall back to receipt time', t => {
  const { tracker, watches, tick } = setup(t)
  watches[0].success({ coords: { speed: 8 } })
  tick(0.1)
  assert.equal(tracker.speed, 8)
  assert.equal(tracker.valid, true)
})

test('A failed single reading preserves an authorized watch', async t => {
  const { watches, polls, denied, tick, tracker, position } = setup(t, { query: () => ({ state: 'granted' }) })
  tick(3)
  polls[0].error({ code: 1 })
  await Promise.resolve()
  tick(5)
  assert.equal(polls.length, 1)
  watches[0].success(position(12))
  tick(5.1)
  assert.equal(tracker.speed, 12)
  assert.equal(denied.mock.callCount(), 0)
})

test('A blocked watch falls back to single readings with permission', async t => {
  const { watches, polls, denied, tick, tracker, position } = setup(t, { query: () => ({ state: 'granted' }) })
  watches[0].error({ code: 1 })
  await Promise.resolve()
  tick(0.1)
  polls[0].success(position(8))
  tick(0.2)
  assert.equal(tracker.speed, 8)
  assert.equal(denied.mock.callCount(), 0)
})

test('Two failures stop requests when the Permissions API is unavailable', async t => {
  const { watches, polls, denied, tick } = setup(t)
  watches[0].error({ name: 'SecurityError' })
  await Promise.resolve()
  tick(0.1)
  polls[0].error({ code: 1 })
  await Promise.resolve()
  tick(60)
  assert.equal(denied.mock.callCount(), 1)
  assert.equal(polls.length, 1)
  assert.equal(watches.length, 1)
})

test('Late permission responses after stop have no effect', async t => {
  const { watches, feed, denied } = setup(t, { query: () => ({ state: 'denied' }) })
  watches[0].error({ code: 1 })
  feed.stop()
  await Promise.resolve()
  assert.equal(denied.mock.callCount(), 0)
})
