export class GpsFeed {
  constructor(geo, tracker, onDenied, permissions) {
    this.permissions = permissions
    this.geo = geo
    this.tracker = tracker
    this.onDenied = onDenied
    this.message = ''
    this.nextPoll = 0
    this.generation = 0
    this.request = 0
  }

  start(now) {
    this.watchBlocked = false
    this.pollBlocked = false
    this.lastWatch ??= now
    this.restartAt = now + 30
    const generation = ++this.generation
    if (this.watch !== undefined) this.geo.clearWatch(this.watch)
    this.watch = undefined
    try {
      const id = this.geo.watchPosition(position => {
        if (generation === this.generation) this.accept(position, true)
      }, error => {
        if (generation === this.generation) this.fail(error, true)
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 })
      if (this.stopped) this.geo.clearWatch(id)
      else this.watch = id
    } catch (error) {
      this.fail(error, true)
    }
  }

  accept(position, continuous) {
    if (this.stopped) return
    if (continuous) {
      this.watchBlocked = false
      this.pollBlocked = false
    }
    const now = Date.now() / 1000
    const last = this.tracker.lastTime
    this.tracker.fix(position, now)
    if (last === this.tracker.lastTime) return
    this.message = ''
    this.polling = !continuous
    if (continuous) {
      this.request++
      this.nextPoll = 0
      this.lastWatch = now
      this.restartAt = now + 30
    }
  }

  async fail(error, continuous) {
    if (this.stopped) return
    if (error.code === 1 || error.name === 'SecurityError') {
      // One API can fail while the other still supplies positions.
      if (continuous) this.watchBlocked = true
      else this.pollBlocked = true
      this.message = 'gpsChecking'
      const generation = this.generation
      let state
      try {
        state = (await this.permissions?.query({ name: 'geolocation' }))?.state
      } catch { /* Older WebKit has no geolocation permission query. */ }
      if (this.stopped || generation !== this.generation ||
          !(continuous ? this.watchBlocked : this.pollBlocked)) return
      if (state === 'denied' || (this.watchBlocked && this.pollBlocked)) {
        this.stop()
        this.onDenied(state)
      } else if (continuous) {
        this.message = 'gpsTrySingle'
        this.lastWatch = -Infinity
      } else {
        this.message = 'gpsWaiting'
      }
      return
    }
    this.message = error.code === 3 ? 'gpsTimeout' :
      'gpsRetry'
  }

  tick(now) {
    if (this.stopped) return
    if (now >= this.restartAt) {
      this.start(now)
      return
    }
    if (this.pollBlocked || now - this.lastWatch < 3 || now < this.nextPoll) return
    if (!this.message) this.message = 'gpsSilent'
    const request = ++this.request
    // Also recover if getCurrentPosition fails to call either callback.
    this.nextPoll = now + 6
    const done = callback => value => {
      if (request !== this.request) return
      this.nextPoll = Math.max(now + 1, Date.now() / 1000 + 0.1)
      callback(value)
    }
    const failure = done(error => this.fail(error))
    try {
      this.geo.getCurrentPosition(done(position => this.accept(position, false)), failure,
        { enableHighAccuracy: false, maximumAge: 0, timeout: 4500 })
    } catch (error) {
      failure(error)
    }
  }

  stop() {
    this.stopped = true
    this.request++
    if (this.watch !== undefined) this.geo.clearWatch(this.watch)
    this.watch = undefined
  }
}
