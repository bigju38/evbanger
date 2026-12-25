import test from 'node:test'
import assert from 'node:assert/strict'
import { Demo } from '../dist/driving/demo.mjs'
import { Transmission, driveModes } from '../dist/driving/transmission.mjs'
import { Tracker } from '../dist/driving/tracker.mjs'

function gps(tracker, t, speed, meters = 0, accuracy = 4) {
  const coords = { speed, longitude: 0, latitude: meters / 111195, accuracy }
  tracker.fix({ coords, timestamp: t * 1000 }, t)
  tracker.update(t, 1 / 60)
}

test('GPS speed conversion, signed acceleration and distance integration', () => {
  const car = new Tracker()
  gps(car, 0, 10)
  assert.equal(car.speed * 3.6, 36)
  gps(car, 1, 13)
  assert.ok(car.accel > 0)
  gps(car, 2, 10)
  assert.ok(car.accel < 0)
  assert.equal(car.trip, 23)
  gps(car, 2, 16)
  gps(car, 1, 12)
  assert.equal(car.trip, 23)
})

test('Missing speed, stationary noise and inaccurate positions', () => {
  const car = new Tracker()
  gps(car, 1, null)
  assert.equal(car.valid, false)
  gps(car, 2, null, 1)
  assert.equal(car.speed, 0)
  gps(car, 3, null, 11)
  assert.ok(Math.abs(car.lastSpeed - 10) < 0.01)
  gps(car, 4, null, 18, 200)
  assert.equal(car.lastTime, 3)
})

test('Signal recovery excludes distance across gaps', () => {
  const car = new Tracker()
  gps(car, 0, 5)
  gps(car, 1, 80)
  car.update(4, 0.1)
  assert.equal(car.valid, false)
  assert.equal(car.speed, 0)
  gps(car, 5, 28)
  assert.equal(car.trip, 0)
  assert.equal(car.accel, 0)
})

test('Motion learns a reversed axis and responds between GPS fixes', () => {
  const car = new Tracker()
  gps(car, 0, 0)
  for (let t = 1; t <= 3; t++) {
    for (let i = 1; i <= 50; i++) car.motion.add({ x: 0, y: -2, z: 0 }, t - 1 + i / 50)
    gps(car, t, t * 2)
  }
  assert.equal(car.fused, true)
  for (let i = 1; i <= 4; i++) {
    car.motion.add({ x: 0, y: 4, z: 0 }, 3 + i / 60)
    car.update(3 + i / 60, 1 / 60)
  }
  assert.ok(car.accel < -1)
  car.update(3.5, 0.1)
  assert.equal(car.fused, false)
})

test('A full driving cycle limits RPM, shifts, cuts power, brakes and returns to idle', () => {
  const demo = new Demo()
  const box = new Transmission()
  let shifts = 0, brakes = 0
  for (let frame = 0; frame < 1200; frame++) {
    const dt = frame === 0 ? 0 : 1 / 60
    demo.update(frame / 60, dt, 0)
    const previous = { ...box }
    box.update(demo.speed, demo.accel, dt)
    if (box.gear > previous.gear) {
      assert.ok(box.rpm < previous.rpm && box.cut > 0)
      shifts++
    }
    if (box.brake > 0.8) brakes++
    assert.ok(box.rpm >= 780 && box.rpm <= 7050)
  }
  assert.ok(shifts >= 2 && brakes > 200)
  assert.equal(box.gear, 1)
  assert.ok(box.rpm < 781)
  assert.ok(demo.trip > 350 && demo.trip < 370)
})

test('Steady speed keeps the transmission stable', () => {
  const box = new Transmission()
  for (let i = 0; i < 300; i++) box.update(30, 0, 1 / 60)
  const gear = box.gear
  for (let i = 0; i < 600; i++) {
    box.update(30 + Math.sin(i) / 10, 0, 1 / 60)
    assert.equal(box.gear, gear)
  }
})

test('Starting at 108 km/h avoids the redline', () => {
  const box = new Transmission()
  for (let i = 0; i < 120; i++) {
    box.update(30, 0, 1 / 60)
    assert.ok(box.rpm < 3500)
  }
  assert.equal(box.gear, 6)
})

test('Inconsistent lateral motion cannot drive the engine', () => {
  const car = new Tracker()
  gps(car, 0, 0)
  for (let t = 1; t <= 6; t++) {
    for (let i = 1; i <= 20; i++) car.motion.add({ x: 2 * (-1) ** t, y: 0, z: 0 }, t - 1 + i / 20)
    gps(car, t, t * 2)
  }
  assert.equal(car.fused, false)
})

test('Demo distance and RPM stay accurate at two frames per second', () => {
  const box = new Transmission()
  const demo = new Demo()
  for (let i = 0; i < 16; i++) demo.advance(i / 2, (i + 1) / 2, 0, box)
  assert.ok(Math.abs(demo.speed - 33.2) < 0.01)
  assert.ok(Math.abs(demo.trip - 132.8) < 0.1)
  assert.equal(box.gear, 3)
  demo.advance(8, 20, 0, box)
  assert.equal(demo.speed, 0)
  assert.ok(demo.trip > 360 && demo.trip < 365)
  assert.equal(box.gear, 1)
})

test('Positions override stuck zero speed until the vehicle stops', () => {
  const car = new Tracker()
  for (let i = 0; i <= 30; i++) gps(car, i / 10, 0, i * 1.2)
  assert.equal(car.source, 'gpsDerived')
  assert.equal(Math.round(car.speed * 3.6), 43)
  assert.ok(Math.abs(car.trip - 24) < 0.1)
  gps(car, 3.5, 0, 36)
  assert.equal(car.speed, 0)
  assert.equal(car.source, 'gpsNative')
})

test('A single position jump cannot start the car', () => {
  const car = new Tracker()
  gps(car, 0, 0)
  gps(car, 1, 0, 18)
  gps(car, 2, 0, 0)
  assert.equal(car.speed, 0)
  assert.equal(car.trip, 0)
})

test('Consistent movement remains measurable despite reported uncertainty', () => {
  for (const accuracy of [25, 65, null]) {
    const car = new Tracker()
    for (let i = 0; i <= 4; i++) gps(car, i, null, i * 12, accuracy)
    assert.equal(car.valid, true)
    assert.equal(Math.round(car.speed * 3.6), 43)
  }
})

test('Delayed GPS readings expire when updates stop', () => {
  const car = new Tracker()
  for (const t of [0, 5]) {
    car.fix({ timestamp: t * 1000, coords: { speed: 12 } }, t + 4)
    car.update(t + 4, 0.1)
    assert.equal(car.valid, true)
    assert.equal(car.speed, 12)
  }
  car.update(13, 0.1)
  assert.equal(car.valid, true)
  car.update(18, 0.1)
  assert.equal(car.valid, false)
  assert.equal(car.trip, 0)
})

test('Driving modes change shifts, braking and rev matching without changing distance', () => {
  const runs = Object.values(driveModes).map(mode => {
    const box = new Transmission(), demo = new Demo()
    box.mode = mode
    let first, hold, blips = 0, cruise
    for (let frame = 0; frame < 1200; frame++) {
      const previous = box.gear, blip = box.blip
      demo.advance(frame / 60, (frame + 1) / 60, 0, box)
      if (box.gear > previous) first ??= demo.speed
      if (frame === 495) hold = box.hold
      if (frame === 650) cruise = box.gear
      if (box.blip > blip) {
        assert.ok(box.gear < previous && box.brake > 0)
        blips++
      }
      assert.ok(box.rpm >= 780 && box.rpm <= 7050)
    }
    assert.ok(box.rpm < 781 && box.blip === 0)
    box.update(20, -2, 0.3)
    return { first, hold, blips, cruise, brake: box.brake, trip: demo.trip }
  })
  const [comfort, sport, race] = runs
  for (const key of ['first', 'hold', 'brake']) {
    assert.ok(comfort[key] < sport[key] && sport[key] < race[key], key)
  }
  assert.ok(race.cruise < sport.cruise)
  assert.ok(comfort.blips === 0 && sport.blips === 0 && race.blips > 0)
  assert.ok(runs.every(run => run.trip === sport.trip))
})

test('Changing modes at cruising speed settles without hunting between gears', () => {
  const box = new Transmission()
  for (const mode of [driveModes.comfort, driveModes.race, driveModes.sport]) {
    box.mode = mode
    for (let i = 0; i < 300; i++) box.update(20, 0, 1 / 60)
    const gear = box.gear
    for (let i = 0; i < 180; i++) {
      box.update(20 + 0.1 * Math.sin(i), 0, 1 / 60)
      assert.equal(box.gear, gear)
      assert.equal(box.blip, 0)
    }
  }
})
