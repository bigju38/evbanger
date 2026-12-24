import test from 'node:test'
import assert from 'node:assert/strict'

// Stand in only for browser APIs used by the controls. Restore Node's own globals.
function replaceGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original)
    else delete globalThis[name]
  })
}

function controls(t, initial = {}) {
  const saved = new Map(Object.entries(initial))
  replaceGlobal(t, 'localStorage', {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, String(value))
  })
  const language = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pt', 'ja'].map(value => ({
    value, nextElementSibling: { lastElementChild: {} }
  }))
  const themes = ['carbon', 'ion', 'pulse', 'eclipse', 'solar', 'pink', 'orange', 'midnight',
    'carbon-light', 'ion-light', 'pulse-light', 'eclipse-light', 'solar-light', 'snow'].map(value => ({ value }))
  const units = ['kmh', 'mph'].map(value => ({ value }))
  const panel = {
    querySelectorAll: selector => selector === 'input[name=units]' ? units :
      selector === 'input[name=language]' ? language : themes,
  }
  const attributes = { setAttribute(key, value) { this[key] = String(value) } }
  const stepper = () => ({
    buttons: [{}, {}], output: { dataset: {} },
    querySelectorAll() { return this.buttons },
    querySelector() { return this.output }
  })
  const style = () => ({ setProperty(key, value) { this[key] = value } })
  const ui = {
    neon: { style: style() }, 'neon-percent': {}, animations: {},
    preferences: panel, settings: { ...attributes, id: 'settings' }, dashboard: {},
    real: { ...attributes, id: 'real' }, demo: { ...attributes, id: 'demo' }, 'storage-note': {},
    language, profile: stepper(), driveMode: stepper(), valve: stepper(),
    mute: { ...attributes }, percent: {}, volume: {
      get value() { return this.level ?? '35' },
      set value(level) { this.level = String(level) },
      style: { setProperty(key, value) { this[key] = value } }
    }
  }
  const root = { dataset: {}, style: style() }
  const title = { dataset: { i18n: 'settings' } }
  const button = { ...attributes, dataset: { aria: 'close' } }
  replaceGlobal(t, 'document', {
    documentElement: root,
    getElementById: id => ui[id],
    querySelectorAll: selector => ({ '[data-i18n]': [title], '[data-aria]': [button] })[selector]
  })
  return { ui, root, title, button, saved, themes, units, panel }
}

test('Themes restore, refresh immediately and persist by stable ID', async t => {
  const { root, themes, saved } = controls(t, { 'evbanger.theme': 'pulse' })
  const { initSettings } = await import('../dist/ui/settings.mjs')
  const paints = []
  initSettings(() => paints.push(root.dataset.theme))
  assert.equal(themes.find(item => item.checked).value, 'pulse')
  assert.deepEqual(paints, ['pulse'])
  for (const theme of themes) {
    theme.onchange()
    assert.equal(paints.at(-1), theme.value)
    assert.equal(saved.get('evbanger.theme'), theme.value)
  }
})

test('An obsolete theme falls back to Carbon without rewriting storage', async t => {
  const { root, saved } = controls(t, { 'evbanger.theme': 'obsolete' })
  const { initSettings } = await import('../dist/ui/settings.mjs')
  initSettings(() => {})
  assert.equal(root.dataset.theme, 'carbon')
  assert.equal(saved.get('evbanger.theme'), 'obsolete')
})

test('Language selection updates labels, accessible names and the document language', async t => {
  const { ui, root, title, button, saved } = controls(t)
  const { initSettings } = await import('../dist/ui/settings.mjs')
  initSettings(() => {})
  assert.deepEqual(ui.language.map(radio => radio.nextElementSibling.lastElementChild.textContent),
    ['Deutsch', 'English', 'Español', 'Français', 'Italiano', 'Nederlands', 'Português', '日本語'])
  for (const radio of ui.language) {
    const { value } = radio
    radio.onchange()
    assert.equal(saved.get('evbanger.language'), value)
    assert.equal(root.lang, value)
    const { default: dictionary } = await import('../dist/locales/' + value + '.mjs')
    assert.equal(title.textContent, dictionary.settings)
    assert.equal(button['aria-label'], dictionary.close)
  }
})

test('Language changes invalidate cached decimals and interpolate delayed GPS readings', async t => {
  controls(t)
  const { translate, number, t: message } = await import('../dist/ui/i18n.mjs')
  translate('fr')
  assert.equal(number(12.5, 2), '12,50')
  assert.equal(message('gpsDelay', { seconds: 4 }), 'Retard GPS de 4 s')
  translate('en')
  assert.equal(number(12.5, 2), '12.50')
  assert.equal(message('gpsDelay', { seconds: 0 }), 'GPS delay 0 s')
  assert.equal(message('unknownKey'), 'unknownKey')
})

test('Settings replaces the dashboard without switching the running mode', async t => {
  const { ui, panel } = controls(t)
  const { initNavigation } = await import('../dist/ui/settings.mjs')
  const modes = []
  initNavigation(demo => modes.push(demo), () => {})
  ui.settings.onclick()
  assert.equal(panel.hidden, false)
  assert.equal(ui.dashboard.hidden, true)
  assert.equal(ui.settings['aria-pressed'], 'true')
  assert.deepEqual(modes, [])
  ui.demo.onclick()
  assert.equal(panel.hidden, true)
  assert.equal(ui.dashboard.hidden, false)
  assert.equal(ui.demo['aria-pressed'], 'true')
  ui.settings.onclick()
  ui.real.onclick()
  assert.equal(ui.settings['aria-pressed'], 'false')
  assert.deepEqual(modes, [true, false])
})

test('New listeners start on Aristo without saving an explicit choice', async t => {
  const { saved } = controls(t)
  const { profile } = await import('../dist/ui/sound-controls.mjs?first')
  assert.equal(profile.value, 'aristo')
  assert.equal(saved.has('evbanger.profile'), false)
})

test('Audio controls restore saved choices and persist changes including mute', async t => {
  const { ui, saved } = controls(t, {
    'evbanger.profile': 'supra', 'evbanger.valve': 'open', 'evbanger.volume': '72'
  })
  const { volume, profile, valve } = await import('../dist/ui/sound-controls.mjs')
  assert.deepEqual([profile.value, valve.value, volume.value], ['supra', 'open', '72'])
  ui.profile.buttons[0].onclick()
  ui.valve.buttons[1].onclick()
  assert.equal(saved.get('evbanger.profile'), 'classic')
  assert.equal(saved.get('evbanger.valve'), 'closed')
  volume.value = '47'
  volume.oninput()
  assert.equal(ui.percent.textContent, '47 %')
  assert.equal(volume.style['--level'], '47%')
  volume.onchange()
  assert.equal(saved.get('evbanger.volume'), '47')
  ui.mute.onclick()
  assert.equal(ui.mute['aria-pressed'], 'true')
  assert.equal(saved.get('evbanger.volume'), '0')
  ui.mute.onclick()
  assert.equal(ui.mute['aria-pressed'], 'false')
  assert.equal(saved.get('evbanger.volume'), '47')
})

test('Only integer percentages in range restore and unknown audio IDs use defaults', async t => {
  for (const [i, raw] of ['0', '100', '-1', '101', '1.5', '', 'NaN'].entries()) {
    controls(t, { 'evbanger.volume': raw, 'evbanger.profile': 'human', 'evbanger.valve': 'missing' })
    // Each import initializes the controls as a fresh page would.
    const { profile, valve, volume } = await import('../dist/ui/sound-controls.mjs?case=' + i)
    assert.equal(profile.value, 'aristo')
    assert.equal(valve.value, 'auto')
    assert.equal(volume.value, i < 2 ? raw : '35')
  }
})

test('Storage read and write failures signal session-only mode without throwing', async t => {
  controls(t)
  for (const failure of ['read', 'write']) {
    const store = await import('../dist/ui/preferences.mjs?' + failure)
    assert.equal(store.sessionOnly, false)
    if (failure === 'read') {
      localStorage.getItem = () => { throw new Error('Blocked') }
      assert.equal(store.readPreference('theme'), null)
    } else {
      localStorage.setItem = () => { throw new Error('Full') }
      store.savePreference('theme', 'ion')
    }
    assert.equal(store.sessionOnly, true)
  }
})

test('Redrawing the gauge refreshes needle and graph colors outside the frame loop', async t => {
  const gradient = { addColorStop() {} }
  const context = () => ({
    createRadialGradient: () => gradient, createLinearGradient: () => gradient,
    translate() {}, scale() {}, rotate() {}, save() {}, restore() {}, clearRect() {},
    beginPath() {}, arc() {}, stroke() {}, fill() {}, fillRect() {}, fillText() {}, lineTo() {}, moveTo() {}
  })
  const needle = context()
  const graph = context()
  const meta = {}
  replaceGlobal(t, 'devicePixelRatio', 1)
  replaceGlobal(t, 'document', {
    getElementById: id => id === 'gauge'
      ? { clientWidth: 360, before() {}, getContext: () => needle }
      : { getContext: () => graph },
    createElement: () => ({ setAttribute() {}, getContext: context }),
    querySelector: () => meta
  })
  let reads = 0
  const colors = {}
  replaceGlobal(t, 'getComputedStyle', () => ({
    getPropertyValue(key) { reads++; return colors[key] ?? '#ffffff' }
  }))
  const { drawFace, drawGauge, plot } = await import('../dist/ui/gauge.mjs')
  for (const [accent, pointer] of [['#ff492e', '#ff4a2d'], ['#42ccff', '#42ccff']]) {
    Object.assign(colors, { '--accent': accent, '--needle': pointer, '--header': '#060f20' })
    drawFace()
    const before = reads
    drawGauge(3000)
    plot(1)
    assert.equal(needle.fillStyle, pointer)
    assert.equal(needle.strokeStyle, accent)
    assert.equal(graph.strokeStyle, accent)
    assert.equal(meta.content, colors['--header'])
    assert.equal(reads, before)
  }
})

test('Engine and exhaust arrows wrap independently in both directions', async t => {
  const { ui, saved } = controls(t, { 'evbanger.valve': 'closed', 'evbanger.profile': 'aristo' })
  const { profile, valve } = await import('../dist/ui/sound-controls.mjs?cycle')
  for (const [id, state, first, last, key] of [
    ['profile', profile, 'aristo', 'reactor', 'sound.reactor'],
    ['valve', valve, 'closed', 'open', 'exhaust.open']
  ]) {
    const [back, forward] = ui[id].buttons
    back.onclick()
    assert.equal(state.value, last)
    assert.equal(ui[id].output.dataset.i18n, key)
    assert.equal(saved.get('evbanger.' + id), last)
    forward.onclick()
    assert.equal(state.value, first)
    assert.equal(saved.get('evbanger.' + id), first)
  }
  assert.equal(profile.value, 'aristo')
  assert.equal(valve.value, 'closed')
})

test('Speed and trip default to metric even with an invalid preference', async t => {
  const settings = await import('../dist/ui/settings.mjs')
  for (const stored of [{}, { 'evbanger.units': 'invalid' }]) {
    const { units } = controls(t, stored)
    settings.initSettings(() => {})
    assert.equal(units.find(radio => radio.checked).value, 'kmh')
    assert.equal(settings.displaySpeed(10), 36)
    assert.equal(settings.displayDistance(1250), 1.25)
  }
})

test('Miles restore and round-trip without converting a previously rounded value', async t => {
  const { units, saved } = controls(t, { 'evbanger.units': 'mph' })
  const settings = await import('../dist/ui/settings.mjs')
  const speeds = []
  settings.initSettings(() => speeds.push(settings.displaySpeed(26.8224)))
  assert.equal(units[1].checked, true)
  assert.equal(settings.displayDistance(1609.344), 1)
  assert.equal(settings.displaySpeed(0), 0)
  assert.equal(settings.displaySpeed(10), 22)
  units[0].onchange()
  assert.equal(saved.get('evbanger.units'), 'kmh')
  assert.equal(settings.displayDistance(1609.344), 1.609344)
  units[1].onchange()
  assert.equal(saved.get('evbanger.units'), 'mph')
  assert.deepEqual(speeds, [60, 97, 60])
})

test('GPS totals survive checkpoints and restarts without duplicating distance', async t => {
  const { saved } = controls(t)
  const { TripTotals, formatDuration } = await import('../dist/ui/trip-totals.mjs')
  const totals = new TripTotals()
  totals.begin()
  totals.update(10, 48)
  assert.deepEqual(JSON.parse(saved.get('evbanger.totals')), { seconds: 10, meters: 48 })
  totals.update(10, 48)
  totals.update(12, 50, true)
  const restored = new TripTotals()
  restored.begin()
  restored.update(5, 0)
  restored.update(8, 20, true)
  assert.deepEqual(JSON.parse(saved.get('evbanger.totals')), { seconds: 20, meters: 70 })
  assert.equal(formatDuration(90060, 'en'), '25 hr 1 min')
  assert.match(formatDuration(59.9, 'fr'), /^59/)
  assert.match(formatDuration(60, 'fr'), /^1\D/)
})

test('Corrupt totals and denied writes leave session counters usable', async t => {
  const { saved } = controls(t)
  const { TripTotals } = await import('../dist/ui/trip-totals.mjs')
  for (const raw of ['{', '{"seconds":-1,"meters":9}', '{"seconds":0,"meters":"NaN"}']) {
    saved.set('evbanger.totals', raw)
    const totals = new TripTotals()
    totals.begin()
    localStorage.setItem = () => { throw new Error('Full') }
    totals.update(2, 10, true)
    assert.equal(totals.seconds, 2)
    assert.equal(totals.meters, 10)
  }
})

test('Dashboard mode restores preferences, wraps both ways and saves the selection', async t => {
  for (const value of ['invalid', 'constructor', 'race', 'comfort']) {
    const { ui, saved } = controls(t, { 'evbanger.driveMode': value })
    const { driveMode } = await import('../dist/ui/sound-controls.mjs?mode=' + value)
    const choices = ['comfort', 'sport', 'race']
    const initial = choices.includes(value) ? value : 'sport'
    assert.equal(driveMode.value, initial)
    const [prev, next] = ui.driveMode.buttons
    next.onclick()
    const expected = choices[(choices.indexOf(initial) + 1) % choices.length]
    assert.equal(driveMode.value, expected)
    assert.equal(ui.driveMode.output.dataset.i18n, 'drive.' + expected)
    assert.equal(saved.get('evbanger.driveMode'), expected)
    prev.onclick()
    assert.equal(driveMode.value, initial)
    assert.equal(saved.has('evbanger.valve'), false)
  }
})

test('Neon previews independently of volume, restores zero and rejects bad settings', async t => {
  const { root, ui, saved } = controls(t, { 'evbanger.neon': '101' })
  const { initSettings } = await import('../dist/ui/settings.mjs')
  initSettings(() => {})
  assert.equal(ui.neon.value, '70')
  for (const value of ['100', '36', '0']) {
    ui.neon.value = value
    ui.neon.oninput()
    assert.equal(ui['neon-percent'].textContent, value + ' %')
    assert.equal(root.style['--neon'], value / 100)
    assert.equal(ui.neon.style['--level'], value + '%')
    ui.neon.onchange()
    assert.equal(saved.get('evbanger.neon'), value)
  }
  initSettings(() => {})
  assert.equal(ui.neon.value, '0')
  assert.equal(ui.volume.value, '35')
})

test('Animations follow device motion settings until the user chooses a persistent override', async t => {
  const { ui, saved } = controls(t)
  const media = { matches: true, addEventListener(_, listener) { this.change = listener } }
  replaceGlobal(t, 'matchMedia', () => media)
  const settings = await import('../dist/ui/settings.mjs')
  settings.initSettings(() => {})
  assert.equal(ui.animations.checked, false)
  media.matches = false
  media.change()
  assert.equal(settings.animationsEnabled, true)
  ui.animations.checked = false
  ui.animations.onchange()
  media.change()
  assert.equal(saved.get('evbanger.animations'), 'false')
  assert.equal(settings.animationsEnabled, false)
  settings.initSettings(() => {})
  assert.equal(ui.animations.checked, false)
  ui.animations.checked = true
  ui.animations.onchange()
  assert.equal(settings.animationsEnabled, true)
  assert.equal(saved.get('evbanger.animations'), 'true')
})
