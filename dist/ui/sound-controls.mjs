import { defaultDriveMode, driveModes } from '../driving/transmission.mjs?v=43'
import { sounds, defaultSound } from '../audio/sounds.mjs?v=43'
import { exhaustModes, defaultExhaust } from '../audio/exhaust.mjs?v=43'
import { readPreference, savePreference } from './preferences.mjs?v=43'
import { t } from './i18n.mjs?v=43'

const $ = id => document.getElementById(id)
export const volume = $('volume')

function stepper(id, entries, initial, prefix) {
  const group = $(id)
  const [previous, next] = group.querySelectorAll('button')
  const output = group.querySelector('output')
  const saved = readPreference(id)
  let index = entries.findIndex(entry => entry.id === saved)
  if (index < 0) index = entries.indexOf(initial)

  function render() {
    output.dataset.i18n = prefix + '.' + entries[index].id
    output.textContent = t(output.dataset.i18n)
  }
  function move(delta) {
    index = (index + delta + entries.length) % entries.length
    render()
    savePreference(id, entries[index].id)
  }
  previous.onclick = () => move(-1)
  next.onclick = () => move(1)
  render()
  return { get value() { return entries[index].id } }
}

export const profile = stepper('profile', sounds, defaultSound, 'sound')
const modes = Object.keys(driveModes).map(id => ({ id }))
export const driveMode = stepper('driveMode', modes, modes.find(mode => mode.id === defaultDriveMode), 'drive')
export const valve = stepper('valve', exhaustModes, defaultExhaust, 'exhaust')

let previousVolume = Number(volume.value)
const saved = readPreference('volume')
if (/^(100|[1-9]?\d)$/.test(saved)) volume.value = saved

export function showVolume() {
  $('percent').textContent = volume.value + ' %'
  volume.style.setProperty('--level', volume.value + '%')
  $('mute').setAttribute('aria-pressed', volume.value === '0')
  $('mute').setAttribute('aria-label', t(+volume.value ? 'mute' : 'unmute'))
}
volume.oninput = showVolume
volume.onchange = () => savePreference('volume', volume.value)
$('mute').onclick = () => {
  if (+volume.value) {
    previousVolume = +volume.value
    volume.value = 0
  } else volume.value = previousVolume
  volume.onchange()
  showVolume()
}
