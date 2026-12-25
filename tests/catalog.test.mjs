import test from 'node:test'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import en from '../dist/locales/en.mjs'
import { sounds, soundById, defaultSound } from '../dist/audio/sounds.mjs'
import { exhaustModes, exhaustById, defaultExhaust } from '../dist/audio/exhaust.mjs'
import { EngineSynth } from '../dist/audio/synth.mjs'
import { themes } from '../dist/ui/themes/index.mjs'
import { languages } from '../dist/ui/i18n.mjs'
import { connect } from '../dist/audio/output.mjs'

test('Dashboard and every reachable module use one release version', () => {
  const root = new URL('../dist/', import.meta.url)
  const visited = new Set()
  let version
  function visit(url) {
    if (visited.has(url.pathname)) return
    visited.add(url.pathname)
    const source = readFileSync(url, 'utf8')
    if (url.pathname.endsWith('.html')) {
      const settings = source.match(/<section id="preferences"[^]*?class="version">v(\d+)<\/span>[^]*?<\/section>/)
      assert.ok(settings, url.pathname)
      assert.equal(source.match(/class="version"/g).length, 1)
      version = settings[1]
    }
    for (const [, path] of source.matchAll(/['"]([^'"\s]+\.(?:css|m?js|png|svg)(?:\?[^'"\s]*)?)['"]/g)) {
      const asset = new URL(path, url)
      assert.ok(asset.href.startsWith(root.href), path)
      assert.deepEqual(asset.searchParams.getAll('v'), [version], path)
      if (asset.pathname.endsWith('.png')) assert.ok(readFileSync(asset).length)
      else visit(asset)
    }
  }
  visit(new URL('index.html', root))
  for (const path of ['audio/worklet.mjs', 'audio/synth.mjs', 'ui/dashboards/original.mjs', 'locales/fr.mjs', 'locales/en.mjs']) {
    assert.ok(visited.has(new URL(path, root).pathname), path)
  }
})

test('Plugins have unique IDs, labels, valid defaults and bounded parameters', () => {
  for (const [entries, index, initial] of [[sounds, soundById, defaultSound], [exhaustModes, exhaustById, defaultExhaust]]) {
    assert.equal(entries.length, index.size)
    assert.ok(entries.includes(initial))
    for (const entry of entries) {
      assert.match(entry.id, /^[a-z][a-z0-9-]*$/)
      assert.ok(en[(entries === sounds ? 'sound.' : 'exhaust.') + entry.id]?.trim())
      assert.equal(index.get(entry.id), entry)
    }
  }
  for (const { id, family, createEffect, ...parameters } of sounds) {
    if (createEffect) {
      const effect = createEffect(48000)
      assert.equal(typeof effect.update, 'function', id)
      assert.equal(typeof effect.sample, 'function', id)
      assert.equal(effect.update({ gear: 2, load: 1 }, false), false, id)
      assert.equal(effect.sample(0.25, 4900, 1, 0.1, 0.1), 0.25, id)
    }
    if (family === 'ambient' || family === 'engine') {
      assert.equal(typeof parameters.create, 'function')
      continue
    }
    assert.ok(['v8', 'inline-six'].includes(family), id)
    for (const [key, value] of Object.entries(parameters)) {
      assert.ok((family === 'v8' ? ['brightness', 'weight', 'boost'] : ['turboMix', 'orbit']).includes(key), key)
      assert.ok(Number.isFinite(value) && value >= 0 && value <= 1, id)
    }
  }
  for (const mode of exhaustModes) {
    for (const x of [0, 0.5, 1]) {
      const opening = mode.opening(x, x, 780 + 6200 * x)
      assert.ok(opening >= 0 && opening <= 1, mode.id)
    }
  }
})

test('Invalid saved IDs fall back to default sound and exhaust', () => {
  const synth = new EngineSynth(48000), reference = new EngineSynth(48000)
  Object.assign(synth.control, { sound: 'missing', valve: 'missing', volume: 1 })
  reference.control.volume = 1
  const actual = new Float32Array(4096), expected = new Float32Array(4096)
  synth.render(actual)
  reference.render(expected)
  assert.deepEqual(actual, expected)
})

test('Failed worklet loading uses the same signal on the fallback path', async () => {
  const node = { connect() {} }
  const send = await connect({
    sampleRate: 48000,
    audioWorklet: { async addModule() { throw new Error('Unsupported worklet') } },
    createScriptProcessor(size, inputs, outputs) {
      assert.deepEqual([size, inputs, outputs], [1024, 0, 1])
      return node
    }
  })
  const synth = new EngineSynth(48000)
  for (const { id: sound } of sounds) {
    for (const { id: valve } of exhaustModes) {
      const actual = new Float32Array(1024), expected = new Float32Array(1024)
      Object.assign(synth.control, { sound, valve, rpm: 3800, load: 0.7, volume: 1 })
      send(synth.control)
      node.onaudioprocess({ outputBuffer: { getChannelData: () => actual } })
      for (let i = 0; i < expected.length; i += 128) synth.render(expected.subarray(i, i + 128))
      assert.deepEqual(actual, expected)
    }
  }
})

test('The sound selector starts with Aristo and groups engines before effects', () => {
  assert.deepEqual(sounds.map(sound => sound.id), [
    'aristo', 'aristo-st', 'sport', 'classic', 'supra', 'nitrous', 'boost',
    'boxer', 'quattro', 'v10', 'mazda', 'v12', 'rallye2', 'rallye3', 'vtec', 'orbit', 'reactor'
  ])
})

test('Existing sound and exhaust IDs keep their names and defaults', () => {
  const labels = [
    ['classic', 'V8 Classic'], ['sport', 'V8 Sport'],
    ['aristo-st', 'Aristo TOM’S ST'], ['nitrous', 'Nitrous Overdrive'], ['boost', '426 Boost'], ['aristo', 'Aristo TOM’S'], ['supra', 'Supra 2JZ Turbo']
  ]
  for (const [id, label] of labels) assert.equal(en['sound.' + soundById.get(id)?.id], label)
  for (const [id, label] of [['closed', 'Closed'], ['auto', 'Auto'], ['open', 'Open']]) {
    assert.equal(en['exhaust.' + exhaustById.get(id)?.id], label)
  }
  assert.equal(defaultSound.id, 'aristo')
  assert.equal(defaultExhaust.id, 'auto')
})

test('All themes define the CSS and canvas colors used by the dashboard', () => {
  const ui = new URL('../dist/ui/', import.meta.url)
  const read = path => readFileSync(new URL(path, ui), 'utf8')
  const css = [...read('layout.css').matchAll(/var\(--([\w-]+)\)/g)].map(m => m[1])
  const canvas = [...read('dashboards/original.mjs').matchAll(/color\('([\w-]+)'\)/g)].map(m => m[1])
  const base = read('themes/base.css') + read('themes/palettes.css')
  for (const key of new Set([...css, ...canvas])) {
    if (!['dial', 'level', 'neon', 'graph-height'].includes(key)) assert.ok(base.includes('--' + key + ':'), key)
  }
})

test('Each theme has a matching preview, distinct accent and complete gauge palette', () => {
  const read = path => readFileSync(new URL('../dist/' + path, import.meta.url), 'utf8')
  const styles = read('ui/themes/palettes.css')
  const template = read('index.html').split('<template id="theme-option">')[1].split('</template>')[0]
  assert.match(template, /type="radio" name="theme"/)
  assert.match(template, /href="#preview"/)
  assert.deepEqual(themes, ['carbon', 'ion', 'pulse', 'eclipse', 'solar', 'pink', 'orange', 'midnight',
    'carbon-light', 'ion-light', 'pulse-light', 'eclipse-light', 'solar-light', 'snow'])
  const accents = new Set()
  for (const id of themes) {
    for (const dictionary of Object.values(languages)) assert.ok(dictionary[id], id)
    const palette = styles.split('[data-theme="' + id + '"]').at(-1)?.split('}')[0]
    assert.ok(palette, id)
    const colors = Object.fromEntries([...palette.matchAll(/--([\w-]+):\s*([^;]+);/g)]
      .map(([, key, value]) => [key, value.toLowerCase()]))
    for (const key of ['accent', 'needle', 'needle-shadow', 'glow-start', 'glow-end', 'dial-center']) {
      const color = colors[key] === 'var(--accent)' ? colors.accent : colors[key]
      assert.match(color, /^#[a-f0-9]{6}([a-f0-9]{2})?$/, id + ' ' + key)
    }
    accents.add(colors.accent)
  }
  assert.equal(accents.size, themes.length)
})

test('Audio controls have localized previous and next buttons and live values', () => {
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
  for (const id of ['profile', 'driveMode', 'valve']) {
    const group = html.split('id="' + id + '"')[1].split('</output>')[0]
    assert.ok(group.includes('role="group"'))
    assert.ok(group.includes('<output aria-live="polite">'))
    for (const direction of ['Prev', 'Next']) {
      assert.ok(html.includes('data-aria="' + id + direction + '"'))
      assert.ok(en[id + direction])
    }
  }
})

test('Settings credit and repository link stay inside the settings page', () => {
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
  const footer = html.split('<section')[1].split('</section>')[0].split('<footer>')[1]
  assert.match(footer, /data-i18n="credit"/)
  assert.match(footer, /<a id="source" [^>]*rel="noopener noreferrer"/)
  const repo = 'https://github.com/bigju38/evbanger'
  assert.ok(footer.includes('href="' + repo + '"'))
  const intro = readFileSync(new URL('../README.md', import.meta.url), 'utf8').split('##')[0]
  for (const link of ['https://evbanger.pages.dev', 'https://ko-fi.com/evbanger', 'LICENSE']) {
    assert.ok(intro.includes('](' + link + ')'))
  }
  assert.equal(en.credit, 'Made with ❤️')
  assert.equal(en.supportHint, 'Buy me a coffee')
})

test('Settings, README and GitHub Sponsors point to the same Ko-fi profile', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
  const url = 'https://ko-fi.com/evbanger'
  const html = read('dist/index.html')
  const settingsPage = html.split('<section')[1].split('</section>')[0]
  assert.equal(html.split(url).length, 2)
  assert.ok(settingsPage.includes('href="' + url + '" target="_blank" rel="noopener noreferrer"'))
  assert.match(settingsPage, /data-i18n="supportHint"/)
  assert.ok(read('README.md').includes('](' + url + ')'))
  assert.equal(read('.github/FUNDING.yml').trim(), 'ko_fi: evbanger')
})

test('The local QR image matches the independently decoded Ko-fi code', () => {
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
  const src = html.match(/<img src="(ui\/ko-fi\.png\?v=\d+)"/)[1]
  const image = readFileSync(new URL('../dist/' + src, import.meta.url))
  // Decode the new image and verify its destination before updating this fixture.
  assert.equal(createHash('sha256').update(image).digest('hex'),
    '958467ba1d08c35410c72289552a9f0381b06d6be2c30cf78d53600984f2cefe')
})

test('Trip shows distance and its unit without a session clock', () => {
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
  assert.match(html, /id="trip"/)
  assert.match(html, /id="distance-unit"/)
  assert.doesNotMatch(html, /id="(?:timer|clock)"|00:00:00/)
})

test('The dashboard links a scalable favicon and correctly sized browser and Apple icons', () => {
  const root = new URL('../dist/', import.meta.url)
  const html = readFileSync(new URL('index.html', root), 'utf8')
  assert.match(html, /rel="icon" type="image\/svg\+xml" sizes="any" href="favicon\.svg\?v=\d+"/)
  for (const [file, size, rel] of [['favicon.png', 32, 'icon'], ['apple-touch-icon.png', 180, 'apple-touch-icon']]) {
    const link = html.split('\n').find(line => line.includes('href="' + file + '?'))
    assert.ok(link?.includes('rel="' + rel + '"') && link.includes('sizes="' + size + 'x' + size + '"'))
    const png = readFileSync(new URL(file, root))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size])
  }
})

test('Normal and full-screen backgrounds share a subtle theme accent halo', () => {
  const layout = readFileSync(new URL('../dist/ui/layout.css', import.meta.url), 'utf8')
  assert.match(layout, /--halo: color-mix\(in srgb, var\(--accent\) 8%, transparent\)/)
  assert.match(layout, /body, #stage\.immersive\s*\{[^}]*radial-gradient\([^}]*var\(--halo\)/)
})
