import { readFile, stat } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { places, chapters } from '../src/story.js'
const script = JSON.parse(await readFile('src/kannada.json', 'utf8'))
assert.equal(Object.keys(script).length, 74)
for (const clip of Object.keys(script)) {
  assert.ok((await stat('public/kn' + clip + '.mp3')).size > 3000)
}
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
    if (msg.type() === 'error' || /(Audio|Dialogue) unavailable/.test(msg.text())) errors.push(msg.text())
  })
  await page.addInitScript(() => {
    window.playback = { loops: 0, effects: 0, decoded: 0, speaking: 0, measured: false }
    const sample = AnalyserNode.prototype.getFloatTimeDomainData
    AnalyserNode.prototype.getFloatTimeDomainData = function (samples) {
      sample.call(this, samples)
      if (this.fftSize === 512 && samples.some((v) => Math.abs(v) > 0.01)) window.playback.measured = true
    }
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (this.onended === null && this.isLine) window.playback.speaking--
      return stop.apply(this, args)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.playback[this.loop ? 'loops' : 'effects']++
      if (this.onended) {
        this.isLine = true
        window.playback.speaking++
        this.addEventListener('ended', () => {
          if (this.onended) window.playback.speaking--
        })
      }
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
    if (window.playback.decoded !== 16 || window.playback.loops !== 8 || !window.meter) return false
    const data = new Float32Array(2048)
    window.meter.getFloatTimeDomainData(data)
    return data.some((value) => Math.abs(value) > 0.001)
  })
  await press('e')
  await press('h')
  assert.ok(await page.evaluate(() => window.playback.effects >= 2))
  console.log('16 effects decoded, stereo mix, door and horn passed')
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
    if (i === 0) {
      await page.waitForFunction(() => window.playback.measured)
      assert.equal(await page.locator('.talk [lang=kn]').textContent(), script['0a0'])
      const before = await page.evaluate(() => window.playback.effects)
      await click('#repeat')
      await page.waitForFunction((n) => window.playback.effects > n, before)
      assert.equal(await page.evaluate(() => window.playback.speaking), 1)
      console.log('Kannada speech, lip sync signal and replay passed')
    }
    assert.ok((await page.locator('.talk small').textContent()).includes(places[i].name))
    for (let line = 1; line < chapters[i][2].length; line++) await press('e')
    await press(i === 5 ? '2' : '1')
    if (i === 0)
      await page.waitForFunction(() => document.querySelector('.talk .list button')?.textContent === 'Finish')
    if ((await page.locator('.talk .list button').textContent()) === 'Continue') await press('e')
    await press('e')
    assert.equal(await page.evaluate(() => window.playback.speaking), 0)
    const slot = await page.evaluate(() => JSON.parse(localStorage['drive-story']))
    assert.equal(slot.index, i + 1)
    if (i === 5) assert.equal(slot.end, 'A second first date')
    console.log(places[i].name, 'passed')
  }
  await press('Escape')
  await click('#return')
  await click('#free')
  assert.equal(await page.locator('.goal small').textContent(), 'Free roam')
  console.log('Free roam passed')
  await press('v')
  assert.ok(await page.locator('body.filming').count())
  await press('Escape')
  await press('f')
  await page.waitForFunction(() => /exit auto/i.test(document.querySelector('#action').innerText))
  await page.keyboard.down('w')
  await page.waitForFunction(
    () =>
      /auto/i.test(document.querySelector('#speed').textContent) &&
      +document.querySelector('#speed').textContent.match(/[0-9]+/)[0] > 4,
  )
  await page.keyboard.up('w')
  await press('e')
  console.log('3D character view and auto driving passed')
  for (const [id, index, answers] of [
    ['office', 1, [0, 1, 0]],
    ['college', 5, [1, 0, 0]],
  ]) {
    await press('m')
    await click('#' + id)
    await page.locator('#roomGoal').waitFor({ state: 'visible' })
    await press('e')
    await page.waitForFunction(() => window.playback.speaking === 1)
    assert.equal(await page.locator('.lesson [lang=kn]').textContent(), script['t' + index + 'q0'])
    for (const answer of answers) {
      await page
        .locator('.lesson .list button')
        .nth(answer)
        .evaluate((el) => el.click())
      await click('.lesson .list button')
    }
    assert.equal(await page.evaluate((i) => localStorage.getItem('completed-' + i), index), '3')
    await press('b')
    await page.locator('#roomGoal').waitFor({ state: 'hidden' })
    await press('b')
    await page.locator('#roomGoal').waitFor({ state: 'visible' })
    await press('b')
    console.log(id, 'questions, best score, exit and re-entry passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
