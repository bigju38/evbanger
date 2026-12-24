import { setNeon } from './dashboards/draw.mjs?v=42'
import { language, languages, t, translate } from './i18n.mjs?v=42'
import { readPreference, savePreference, sessionOnly } from './preferences.mjs?v=42'

// Keep sensor, transmission and audio inputs in SI units. Convert only for display.
const metric = { meters: 1000, speed: 'speedUnit', distance: 'distanceUnit' }
const imperial = { meters: 1609.344, speed: 'mph', distance: 'miles' }
export let units = metric
export let animationsEnabled = true

export function displaySpeed(metersPerSecond) {
  return Math.round(metersPerSecond * 3600 / units.meters)
}

export function displayDistance(meters) {
  return meters / units.meters
}

export function initSettings(refresh) {
  const panel = document.getElementById('preferences')
  const note = document.getElementById('storage-note')
  const updateNote = () => { note.textContent = t(sessionOnly ? 'temporary' : 'saved') }
  function applyLanguage(code) {
    translate(code)
    refresh()
    updateNote()
  }

  const slider = document.getElementById('neon')
  const savedNeon = readPreference('neon')
  slider.value = /^(100|[1-9]?\d)$/.test(savedNeon) ? savedNeon : '70'
  function previewNeon() {
    setNeon(slider.value)
    slider.style.setProperty('--level', slider.value + '%')
    document.documentElement.style.setProperty('--neon', slider.value / 100)
    document.getElementById('neon-percent').textContent = slider.value + ' %'
  }
  previewNeon()
  slider.oninput = previewNeon
  slider.onchange = () => {
    savePreference('neon', slider.value)
    refresh()
    updateNote()
  }

  const motion = document.getElementById('animations')
  const savedMotion = readPreference('animations')
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let followSystem = savedMotion !== 'true' && savedMotion !== 'false'
  motion.checked = animationsEnabled = followSystem ? !reduced?.matches : savedMotion === 'true'
  reduced?.addEventListener?.('change', () => {
    if (!followSystem) return
    motion.checked = animationsEnabled = !reduced.matches
    refresh()
  })
  motion.onchange = () => {
    followSystem = false
    animationsEnabled = motion.checked
    savePreference('animations', String(motion.checked))
    refresh()
    updateNote()
  }

  const themes = [...panel.querySelectorAll('input[name=theme]')]
  const savedTheme = readPreference('theme')
  const current = themes.find(radio => radio.value === savedTheme) ?? themes[0]
  current.checked = true
  document.documentElement.dataset.theme = current.value
  for (const radio of themes) {
    radio.onchange = () => {
      document.documentElement.dataset.theme = radio.value
      refresh()
      savePreference('theme', radio.value)
      updateNote()
    }
  }

  const savedUnits = readPreference('units') === 'mph' ? 'mph' : 'kmh'
  units = savedUnits === 'mph' ? imperial : metric
  for (const radio of panel.querySelectorAll('input[name=units]')) {
    radio.checked = radio.value === savedUnits
    radio.onchange = () => {
      units = radio.value === 'mph' ? imperial : metric
      savePreference('units', radio.value)
      refresh()
      updateNote()
    }
  }

  for (const radio of panel.querySelectorAll('input[name=language]')) {
    const code = radio.value
    radio.nextElementSibling.lastElementChild.textContent = languages[code].nativeName
    radio.checked = code === language
    radio.onchange = () => {
      savePreference('language', code)
      applyLanguage(code)
    }
  }
  applyLanguage(language)
  return updateNote
}

export function initNavigation(mode, updateNote) {
  const panel = document.getElementById('preferences')
  const dashboard = document.getElementById('dashboard')
  const tabs = ['real', 'demo', 'settings'].map(id => document.getElementById(id))
  for (const tab of tabs) {
    tab.onclick = () => {
      const settings = tab.id === 'settings'
      panel.hidden = !settings
      dashboard.hidden = settings
      for (const item of tabs) item.setAttribute('aria-pressed', item === tab)
      if (settings) updateNote()
      else mode(tab.id === 'demo')
      document.documentElement.scrollTop = 0
    }
  }
}
