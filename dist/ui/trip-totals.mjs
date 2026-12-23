import { readPreference, savePreference } from './preferences.mjs?v=32'

function valid(value) {
  return Number.isFinite(value) && value >= 0
}

export class TripTotals {
  seconds = 0
  meters = 0

  constructor() {
    try {
      const saved = JSON.parse(readPreference('totals'))
      if (valid(saved?.seconds) && valid(saved?.meters)) {
        this.seconds = saved.seconds
        this.meters = saved.meters
      }
    } catch { /* Ignore malformed storage. */ }
  }

  begin() {
    this.previousTime = this.previousDistance = this.lastSave = 0
  }

  update(elapsed, trip, flush = false) {
    if (!valid(elapsed) || !valid(trip)) return
    this.seconds += Math.max(0, elapsed - this.previousTime)
    this.meters += Math.max(0, trip - this.previousDistance)
    this.previousTime = Math.max(elapsed, this.previousTime)
    this.previousDistance = Math.max(trip, this.previousDistance)
    if (flush || elapsed - this.lastSave >= 10) {
      savePreference('totals', JSON.stringify({ seconds: this.seconds, meters: this.meters }))
      this.lastSave = elapsed
    }
  }
}

export function formatDuration(seconds, locale) {
  const part = (value, unit) => new Intl.NumberFormat(locale, { style: 'unit', unit }).format(value)
  if (seconds < 60) return part(Math.floor(seconds), 'second')
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  if (!hours) return part(minutes, 'minute')
  return part(hours, 'hour') + (minutes ? ' ' + part(minutes, 'minute') : '')
}
