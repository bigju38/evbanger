import { language, languages, t, translate } from './i18n.mjs?v=22'
import { readPreference, savePreference, sessionOnly } from './preferences.mjs?v=22'

// Keep sensor, transmission and audio inputs in SI units. Convert only for display.
const metric = { meters: 1000, speed: 'speedUnit', distance: 'distanceUnit' }
const imperial = { meters: 1609.344, speed: 'mph', distance: 'miles' }
export let units = metric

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

  const picker = document.getElementById('language')
  for (const [code, dictionary] of Object.entries(languages)) {
    const option = new Option(dictionary.nativeName, code)
    option.lang = code
    picker.add(option)
  }
  picker.value = language
  picker.onchange = () => {
    savePreference('language', picker.value)
    applyLanguage(picker.value)
  }
  applyLanguage(language)
  document.getElementById('settings').onclick = () => {
    updateNote()
    panel.showModal()
  }
  document.getElementById('close').onclick = () => panel.close()
  panel.onclick = event => {
    if (event.target !== panel) return
    const box = panel.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) panel.close()
  }
}
