// Access itself can throw in restricted browser profiles. Keep using the live controls.
export let sessionOnly = false

export function readPreference(key) {
  try {
    return localStorage.getItem('evbanger.' + key)
  } catch {
    sessionOnly = true
    return null
  }
}

export function savePreference(key, value) {
  try {
    localStorage.setItem('evbanger.' + key, value)
  } catch {
    sessionOnly = true
  }
}
