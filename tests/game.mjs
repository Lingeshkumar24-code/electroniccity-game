import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { places, chapters } from '../src/story.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 810, height: 505 } })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('Audio unavailable')) errors.push(msg.text())
  })
  await page.addInitScript(() => {
    window.playback = { loops: 0, effects: 0, decoded: 0 }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.playback[this.loop ? 'loops' : 'effects']++
      return start.apply(this, args)
    }
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (...args) {
      const data = await decode.apply(this, args)
      window.playback.decoded++
      return data
    }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination) {
        window.meter = this.context.createAnalyser()
        connect.call(this, window.meter)
      }
      return connect.call(this, node, ...args)
    }
  })
  // Synthetic origin supports storage. Block every subrequest to check offline use.
  if (!process.env.GAME_URL)
    await page.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({ contentType: 'text/html', path: 'offline/Monsoon-Drive.html' })
        : r.abort(),
    )
  await page.goto(process.env.GAME_URL || 'http://localhost:5173/')
  const press = (k) => page.keyboard.press(k)
  const click = (s) => page.locator(s).evaluate((el) => el.click())
  await page.click('#story')
  await page.locator('#hud').waitFor({ state: 'visible' })
  await page.waitForFunction(() => document.querySelector('#action').innerText.includes('CAR'))
  await page.waitForFunction(() => {
    if (window.playback.decoded !== 15 || window.playback.loops !== 7 || !window.meter) return false
    const data = new Float32Array(2048)
    window.meter.getFloatTimeDomainData(data)
    return data.some((value) => Math.abs(value) > 0.001)
  })
  await press('e')
  await press('h')
  assert.ok(await page.evaluate(() => window.playback.effects >= 2))
  console.log('15 effects decoded, stereo mix, door and horn passed')
  await page.keyboard.down('w')
  await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 3)
  await page.keyboard.up('w')
  await press('e')
  await press('r')
  await page.waitForFunction(() => document.querySelector('#sky').innerText.includes('Clear'))
  console.log('Driving and weather passed')
  for (let i = 0; i < places.length; i++) {
    await press('m')
    await page
      .locator('.atlas .list button')
      .nth(i)
      .evaluate((el) => el.click())
    await press('e')
    assert.ok((await page.locator('.talk small').textContent()).includes(places[i].name))
    for (let line = 1; line < chapters[i][2].length; line++) await press('e')
    await press(i === 5 ? '2' : '1')
    await press('e')
    const slot = await page.evaluate(() => JSON.parse(localStorage['drive-story']))
    assert.equal(slot.index, i + 1)
    if (i === 5) assert.equal(slot.end, 'A second first date')
    console.log(places[i].name, 'passed')
  }
  await press('Escape')
  await click('#return')
  await click('#free')
  assert.equal(await page.locator('.goal small').textContent(), 'Free roam')
  assert.deepEqual(errors, [])
  console.log('Free roam passed')
} finally {
  await browser.close()
}
