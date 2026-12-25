// Optional integration suite. Serve only local assets and use synthetic positions.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { languages } from '../dist/ui/i18n.mjs'
const { en } = languages
import { sounds } from '../dist/audio/sounds.mjs'
import { exhaustModes } from '../dist/audio/exhaust.mjs'
import { themes } from '../dist/ui/themes/index.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const root = new URL('../dist/', import.meta.url)
// A real loopback origin lets Chromium fetch worklet modules on its audio thread.
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost')
  const file = new URL('.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''), root)
  try {
    assert.ok(file.href.startsWith(root.href))
    const body = await readFile(file)
    const type = file.pathname.endsWith('.html') ? 'text/html' :
      file.pathname.endsWith('.css') ? 'text/css' :
      file.pathname.endsWith('.svg') ? 'image/svg+xml' :
      file.pathname.endsWith('.png') ? 'image/png' : 'text/javascript'
    response.writeHead(200, { 'Content-Type': type }).end(body)
  } catch {
    response.writeHead(404).end()
  }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const site = 'http://127.0.0.1:' + server.address().port
const errors = []
try {
  const french = await browser.newPage({ locale: 'fr-CA' })
  await french.goto(site)
  assert.equal(await french.getAttribute('html', 'lang'), 'fr')
  await french.click('#settings')
  assert.equal(await french.inputValue('#neon'), '70')
  await french.getByRole('slider', { name: 'Néon' }).press('End')
  assert.equal(await french.textContent('#neon-percent'), '100 %')
  await french.locator('#neon').press('Home')
  await french.getByRole('switch', { name: 'Animations' }).uncheck()
  await french.reload()
  await french.click('#settings')
  assert.equal(await french.inputValue('#neon'), '0')
  assert.equal(await french.isChecked('#animations'), false)
  assert.equal(await french.inputValue('#volume'), '35')
  await french.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  })
  await french.click('#settings')
  await french.check('[name=language][value=en]')
  assert.match(await french.innerText('#storage-note'), /Storage unavailable/)
  await french.close()

  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    window.watches = []
    navigator.geolocation.getCurrentPosition = fix => fix({ timestamp: Date.now(), coords: { speed: 10 } })
    navigator.geolocation.watchPosition = (fix, fail) => watches.push({ fix, fail }) - 1
    navigator.geolocation.clearWatch = id => { watches[id].stopped = true }
    navigator.permissions.query = async () => ({ state: 'denied' })
    window.AudioWorkletNode = class extends AudioWorkletNode {
      constructor(...args) {
        super(...args)
        window.processor = args[1]
        this.onprocessorerror = () => { window.audioFailed = true }
      }
    }
  })
  await page.goto(site)
  assert.equal(await page.textContent('#choose span'), 'Vector')
  await page.click('#choose')
  await page.locator('#designs button').nth(1).click()
  await page.evaluate(async () => {
    for (const link of document.querySelectorAll('link[rel=icon], link[rel=apple-touch-icon]')) {
      const image = new Image()
      image.src = link.href
      await image.decode()
    }
  })
  assert.equal(await page.textContent("#profile output"), en["sound.aristo"])
  for (const [id, entries, prefix] of [['profile', sounds, 'sound'], ['valve', exhaustModes, 'exhaust']]) {
    const labels = []
    for (const entry of entries) {
      labels.push(await page.textContent('#' + id + ' output'))
      await page.click('#' + id + ' button:last-child')
    }
    const expected = entries.map(e => en[prefix + '.' + e.id])
    if (id === 'profile') assert.deepEqual(labels, expected)
    else assert.deepEqual(labels.sort(), expected.sort())
  }
  await page.click('#start')
  await page.click('#profile button:last-child')
  assert.equal(await page.textContent('#profile output'), en['sound.aristo-st'])
  await page.evaluate(() => watches[0].fail({ code: 1 }))
  await page.getByText(/GPS blocked/).waitFor()
  await page.click('#settings')
  await page.check('[name=language][value=fr]')
  assert.equal(await page.locator('header .version').count(), 0)
  assert.match(await page.innerText('#preferences .version'), /^v\d+$/)
  const halos = new Set()
  const accents = new Set()
  const needles = new Set()
  assert.deepEqual(await page.locator('[name=theme]').evaluateAll(inputs => inputs.map(input => input.value)), themes)
  assert.deepEqual(await page.locator('#language use').evaluateAll(uses => uses.map(use => use.getAttribute('href'))),
    Object.keys(languages).map(code => '#flag-' + code))
  for (const id of [...themes.slice(1), themes[0]]) {
    await page.check('[name=theme][value=' + id + ']')
    const [theme, accent, preview, needle] = await page.evaluate(() => {
      const root = document.documentElement
      const color = el => getComputedStyle(el).getPropertyValue('--accent').trim()
      return [root.dataset.theme, color(root), color(document.querySelector('[name=theme]:checked + .tile')),
        document.querySelector('#gauge').toDataURL()]
    })
    assert.equal(theme, id)
    halos.add(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--halo')))
    const light = id.endsWith('-light') || id === 'snow'
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), light ? 'light' : 'dark')
    assert.ok(await page.locator('.tile').evaluateAll(tiles => tiles.every(tile => {
      const style = getComputedStyle(tile)
      return style.color === (style.colorScheme === 'light' ? 'rgb(23, 28, 36)' : 'rgb(247, 248, 250)')
    })))
    assert.equal(preview, accent)
    accents.add(accent)
    needles.add(needle)
  }
  assert.equal(halos.size, themes.length)
  assert.equal(accents.size, themes.length)
  assert.equal(needles.size, themes.length)
  assert.equal(await page.evaluate(() => localStorage.getItem('evbanger.theme')), 'carbon')
  assert.equal(await page.innerText('#settings-title'), 'Réglages')
  assert.match(await page.textContent('#status'), /GPS bloqué/)
  await page.click('#real')
  await page.click('#start')
  await page.evaluate(() => watches[1].fix({ timestamp: Date.now(), coords: { speed: 10 } }))
  await page.waitForFunction(() => document.querySelector('#speed').textContent === '36')
  await page.waitForFunction(() => window.processor === 'evbanger-engine')
  await page.getByText('GPS natif').waitFor()
  await page.click('#full')
  await page.waitForSelector('#stage.immersive')
  assert.ok(await page.locator('header').isHidden())
  assert.ok(await page.locator('.console').isHidden())
  await page.click('#exit')
  assert.ok(await page.locator('#full').isVisible())
  assert.ok(await page.evaluate(() => !watches[1].stopped))
  await page.waitForTimeout(1100)
  await page.evaluate(() => watches[1].fix({ timestamp: Date.now(), coords: { speed: 10 } }))
  assert.equal(await page.textContent('#speed-unit'), 'km/h')
  assert.equal(await page.textContent('#distance-unit'), 'km')
  assert.equal(await page.textContent('#driveMode output'), languages.fr['drive.sport'])
  await page.click('#driveMode button:last-child')
  assert.equal(await page.textContent('#driveMode output'), languages.fr['drive.race'])
  await page.click('#settings')
  assert.equal(await page.locator('#preferences #driveMode, [name=driveMode]').count(), 0)
  await page.check('[name=units][value=mph]')
  await page.waitForFunction(() => document.querySelector('#speed').textContent === '22')
  assert.equal(await page.textContent('#speed-unit'), 'mph')
  assert.equal(await page.textContent('#distance-unit'), 'mi')
  assert.ok(await page.evaluate(() => !watches[1].stopped))
  await page.click('#real')
  await page.click('#demo')
  const totals = await page.evaluate(() => JSON.parse(localStorage.getItem('evbanger.totals')))
  assert.ok(totals.seconds >= 1 && totals.meters > 0)
  assert.ok(await page.evaluate(() => watches.every(w => w.stopped)))
  await page.setViewportSize({ width: 1280, height: 800 })
  assert.equal(await page.textContent('#profile output'), languages.fr['sound.aristo-st'])
  await page.click('#valve button:last-child')
  await page.click('#start')
  await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 0)
  await page.waitForFunction(() => Number(document.querySelector('#trip').textContent.replace(',', '.')) > 0)
  assert.equal(await page.locator('#timer, .duration').count(), 0)
  await page.click('#profile button:last-child')
  await page.focus('#profile button:last-child')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#profile output'), languages.fr['sound.classic'])
  await page.click('#profile button:first-child')
  assert.equal(await page.textContent('#start span'), languages.fr.stop)
  await page.click('#mute')
  assert.equal(await page.inputValue('#volume'), '0')
  await page.click('#mute')
  assert.equal(await page.inputValue('#volume'), '35')
  assert.ok(!await page.evaluate(() => window.audioFailed))
  await page.click('#settings')
  await page.check('[name=theme][value=pulse]')
  await page.check('[name=language][value=en]')
  assert.equal(await page.textContent('#start span'), 'Stop')
  await page.check('[name=language][value=fr]')
  await page.click('#demo')
  assert.equal(await page.textContent('#start span'), 'Arrêter')
  await page.focus('#volume')
  await page.keyboard.press('ArrowRight')
  await page.reload()
  assert.equal(await page.textContent('#driveMode output'), languages.fr['drive.race'])
  assert.equal(await page.textContent('#speed-unit'), 'mph')
  assert.equal(await page.textContent('#distance-unit'), 'mi')
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('evbanger.totals'))), totals)
  assert.equal(await page.inputValue('#volume'), '36')
  assert.equal(await page.textContent('#profile output'), languages.fr['sound.sport'])
  assert.equal(await page.textContent('#valve output'), languages.fr['exhaust.open'])
  assert.equal(await page.textContent('#start span'), 'Démarrer')
  assert.equal(await page.textContent('#trip'), '0,00')
  assert.equal(await page.evaluate(() => watches.length), 0)
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'pulse')
  for (const [width, height] of [[1280, 800], [1024, 600], [844, 390], [390, 844], [320, 680], [320, 568]]) {
    await page.setViewportSize({ width, height })
    const fits = await page.evaluate(() => {
      const brand = document.querySelector('.identity').getBoundingClientRect()
      const nav = document.querySelector('nav').getBoundingClientRect()
      return brand.right <= nav.left && document.body.scrollWidth <= innerWidth
    })
    assert.ok(fits, 'Header width ' + width)
    const buttons = await page.locator('.stepper button').evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().toJSON()))
    assert.equal(buttons.length, 6)
    assert.ok(buttons.every(b => b.width >= 44 && b.height >= 44 && b.x >= 0 && b.right <= width))
    assert.deepEqual(await page.locator('.stepper').evaluateAll(nodes => nodes.map(n => n.id)),
      ['profile', 'driveMode', 'valve'])
    for (const i of [2, 4]) {
      if (width < height) {
        assert.equal(buttons[0].x, buttons[i].x)
        assert.equal(buttons[1].x, buttons[i + 1].x)
        assert.ok(buttons[i - 1].bottom <= buttons[i].top)
      } else {
        assert.equal(buttons[0].top, buttons[i].top)
        assert.ok(buttons[i - 1].right <= buttons[i].left)
      }
    }
    assert.ok(buttons.every(b => b.bottom <= height), 'Controls fit at ' + width)
    await page.click('#settings')
    const flags = page.locator('#language svg')
    assert.equal(await flags.count(), Object.keys(languages).length)
    assert.ok(await flags.evaluateAll(items => items.every(svg => svg.getBoundingClientRect().width >= 20)))
    const support = page.locator('#support')
    assert.ok(await support.isVisible())
    assert.equal(await support.getAttribute('href'), 'https://ko-fi.com/evbanger')
    assert.equal(await support.locator('img').isVisible(), width >= 760)
    assert.ok(await support.locator('img').evaluate(img => img.naturalWidth > 0))
    const bounds = await page.locator('#preferences').boundingBox()
    assert.ok(bounds.width <= width)
    assert.ok(await page.locator('#dashboard').isHidden())
    await page.locator('#source').scrollIntoViewIfNeeded()
    assert.ok(await page.locator('#source').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
    assert.ok(await page.locator('#real').evaluate(el => el.getBoundingClientRect().top >= 0))
    for (const [code, dictionary] of Object.entries(languages)) {
      await page.check('[name=language][value=' + code + ']')
      assert.equal(await page.getAttribute('html', 'lang'), code)
      assert.equal(await page.textContent('#settings-title'), dictionary.settings)
      assert.equal(await page.title(), 'EV Banger')
      assert.equal(await page.textContent('#language input:checked + span'), dictionary.nativeName)
      assert.equal(await page.textContent('#start span'), dictionary.start)
      assert.equal(await page.getAttribute('#profile', 'aria-label'), dictionary.sound)
      assert.equal(await page.textContent('#driveMode output'), dictionary['drive.race'])
      assert.equal(await page.textContent('#valve output'), dictionary['exhaust.open'])
      assert.equal(await page.textContent('footer > span'), dictionary.credit)
      assert.equal(await page.innerText('#source'), dictionary.source)
      assert.equal(await support.locator('strong').textContent(), dictionary.enjoyed)
      assert.ok((await page.textContent('#journey')).includes('mi'))
      assert.ok((await support.textContent()).includes(dictionary.supportHint))
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth &&
        document.querySelector('#preferences').scrollWidth <= document.querySelector('#preferences').clientWidth), code + ' at ' + width)
    }
    await page.click('#real')
  }
  await page.evaluate(() => {
    localStorage.setItem('evbanger.units', 'unknown')
    localStorage.setItem('evbanger.theme', 'unknown')
    localStorage.setItem('evbanger.volume', '9999')
    localStorage.setItem('evbanger.profile', 'unknown')
    localStorage.setItem('evbanger.language', 'unknown')
  })
  await page.reload()
  assert.equal(await page.textContent('#speed-unit'), 'km/h')
  assert.equal(await page.inputValue('#volume'), '35')
  assert.equal(await page.textContent('#profile output'), en['sound.aristo'])
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'carbon')
  assert.equal(await page.textContent('#start span'), 'Start')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.click('#demo')
  await page.click('#start')
  await page.evaluate(() => {
    HTMLElement.prototype.requestFullscreen = async () => { throw new Error('Unsupported') }
  })
  for (const [i, name] of ['Twin GT', 'Pulse', 'Apex', 'Vector'].entries()) {
    await page.click('#choose')
    assert.equal(await page.locator('#designs canvas').count(), 5)
    await page.locator('#designs').getByRole('button', { name, exact: true }).click()
    assert.equal(await page.textContent('#choose span'), name)
    assert.equal(await page.textContent('#start span'), 'Stop')
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#cluster')
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
      return pixels.data.some(value => value > 0)
    })
    for (const [width, height] of [[1280,800],[1024,600],[844,390],[390,844],[320,568]]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(() => {
        const rect = document.querySelector('#cluster').getBoundingClientRect()
        const stage = document.querySelector('#stage').getBoundingClientRect()
        return rect.width > 0 && rect.width <= stage.width + 1 && rect.height <= stage.height + 1
      })
      const start = await page.locator('#start').boundingBox()
      assert.ok(start.y + start.height <= height + 1, name + ' at ' + width)
    }
    await page.click('#full')
    assert.ok(await page.locator('#pedals').isHidden())
    assert.ok(await page.locator('#choose').isHidden())
    const stage = await page.locator('#stage').boundingBox()
    await page.waitForFunction(() => document.querySelector("#cluster").height > document.querySelector("#cluster").width)
    assert.deepEqual(stage, { x: 0, y: 0, width: 320, height: 568 })
    if (i % 2) await page.keyboard.press('Escape')
    else await page.mouse.click(100, 200)
    assert.ok(await page.locator('#pedals').isVisible())
    await page.setViewportSize({ width: 1280, height: 800 })
  }
  await page.click('#settings')
  await page.check('[name=theme][value=snow]')
  await page.reload()
  assert.equal(await page.textContent('#choose span'), 'Vector')
  assert.equal(await page.getAttribute('html', 'data-theme'), 'snow')
  await page.click('#choose')
  await page.locator('#designs button').nth(1).click()
  assert.ok(await page.locator('#cluster').isHidden())
  await page.click('#demo')
  await page.click('#start')
  await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 0)
  await page.waitForFunction(() => Number(document.querySelector('#trip').textContent) > 0)
  const gauge = page.locator('#gauge')
  assert.ok(await gauge.isVisible())
  const liveGauge = await gauge.evaluate(canvas => canvas.toDataURL())
  await page.click('#full')
  assert.ok(await gauge.isVisible())
  await page.click('#exit')
  await page.click('#start')
  assert.equal(await page.textContent('#speed'), '0')
  assert.notEqual(await gauge.evaluate(canvas => canvas.toDataURL()), liveGauge)
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Unavailable', 'SecurityError') }
  }))
  await page.reload()
  await page.click('#settings')
  await page.check('[name=language][value=fr]')
  assert.match(await page.innerText('#storage-note'), /indisponible/)
  await page.click('#real')
  assert.equal(await page.textContent('#start span'), 'Démarrer')
  assert.deepEqual(errors, [])
  console.log('GPS, worklet, demo, dashboards, full screen, responsive controls, languages and storage passed')
} finally {
  server.close()
  await browser.close()
}
