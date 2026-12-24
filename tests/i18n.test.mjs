import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chooseLanguage, languages } from '../dist/ui/i18n.mjs'
import { sounds } from '../dist/audio/sounds.mjs'
import { exhaustModes } from '../dist/audio/exhaust.mjs'

test('explicit language takes priority over supported regional preferences', () => {
  assert.equal(chooseLanguage('en', ['fr-CA']), 'en')
  assert.equal(chooseLanguage('invalid', ['fi', 'fr-FR', 'en']), 'fr')
  assert.equal(chooseLanguage('constructor', ['FR-ca']), 'fr')
  assert.equal(chooseLanguage(null, ['fi-FI']), 'en')
  assert.equal(chooseLanguage(null, []), 'en')
  for (const tag of ['en-US', 'en-GB', 'fr-FR', 'de-AT', 'es-MX', 'it-IT', 'ja-JP', 'nl-BE', 'pt-BR', 'pt-PT']) {
    assert.equal(chooseLanguage(null, ['fi', tag, 'en']), tag.split('-')[0])
  }
})

test('translations preserve all labels and named placeholders', () => {
  const placeholders = text => (text.match(/\{\w+\}/g) ?? []).sort()
  for (const dictionary of Object.values(languages)) {
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(languages.en).sort())
    for (const [key, text] of Object.entries(dictionary)) {
      assert.ok(text.trim(), key)
      assert.deepEqual(placeholders(text), placeholders(languages.en[key]), key)
    }
  }
})

test('dashboard, accessibility, GPS and audio menu keys resolve', async () => {
  const source = file => readFile(new URL('../dist/' + file, import.meta.url), 'utf8')
  const check = key => assert.ok(Object.hasOwn(languages.en, key), key)
  for (const [, key] of (await source('index.html')).matchAll(/data-(?:i18n|aria)="([^"]+)"/g)) check(key)
  for (const file of ['app.mjs', 'driving/gps.mjs', 'driving/tracker.mjs', 'ui/gauge.mjs', 'ui/dashboard.mjs', 'ui/dashboards/index.mjs', 'ui/sound-controls.mjs', 'ui/settings.mjs']) {
    const code = await source(file)
    for (const [, key] of code.matchAll(/'(gps[A-Z]\w+)'/g)) check(key)
    for (const [, key] of code.matchAll(/\bt\('([^']+)'/g)) check(key)
  }
  for (const { id } of sounds) check('sound.' + id)
  for (const { id } of exhaustModes) check('exhaust.' + id)
})

test('the browser title is the same before and after localization', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
  assert.match(html, /<title>EV Banger<\/title>/)
})

test('Each language has a matching radio and a distinct decorative flag', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
  const flags = [...html.matchAll(/<label lang="(\w+)">\s*<input type="radio" name="language" value="(\w+)">\s*<span><svg aria-hidden="true" viewBox="0 0 30 20">(.+?)<\/svg>/g)]
  assert.deepEqual(flags.map(([, lang, value]) => [lang, value]), Object.keys(languages).map(code => [code, code]))
  assert.equal(new Set(flags.map(match => match[3])).size, flags.length)
})
