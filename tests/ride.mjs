import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  p.setDefaultTimeout(100000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('Page error', e.message.slice(0, 250))
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('unavailable'))
      (console.log('Console', m.text().slice(0, 360)), errors.push(m.text().slice(0, 220)))
  })
  await p.addInitScript(() => {
    const fn = AudioBufferSourceNode.prototype.start
    window.sounds = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.onended) {
        // Capture at the actual audio start, before a slow renderer can advance another cue.
        window.sounds.push(document.querySelector('#rideTalk div').textContent)
      }
      return fn.apply(this, args)
    }
  })
  if (!process.env.GAME_URL)
    await p.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({ contentType: 'text/html', path: 'offline/Monsoon-Drive.html' })
        : r.abort(),
    )
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/') + '#ride')
  const click = (s) => p.locator(s).evaluate((el) => el.click())

  const shot = async (name) => {
    if (process.env.SHOTS) {
      await p.waitForTimeout(590)
      await p.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg' })
    }
  }
  await p.waitForSelector('#language:visible')
  await shot('chooser')
  await click('[data-route="1"]')
  await click('[data-lang="ta"]')
  await p.waitForSelector('#rideUI:visible')
  await shot('intro')
  assert.deepEqual(errors, [])
  const session = await p.context().newCDPSession(p)
  async function at(sel, id, frac = 0.5) {
    const { x, y, width, height } = await p.locator(sel).boundingBox()
    return { id, x: x + width * frac, y: y + height / 2 }
  }
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const gas = '#rideUI [data-pedal=gas]',
    brake = '#rideUI [data-pedal=brake]'
  await touch('touchStart', await at(gas, 1), await at('#rideStick', 2, 0.28))
  await p.waitForFunction(() => Number(document.querySelector('#dial b').textContent) > 8)
  assert.ok(await p.locator('#rideStick b').evaluate((e) => e.style.transform.includes('-')))
  await touch('touchEnd')
  await click('#cruise')
  await p.waitForFunction(() => window.sounds.length > 0)
  console.log('Heard', await p.evaluate(() => window.sounds[0]))
  await shot('ride')
  assert.match(await p.evaluate(() => window.sounds[0]), /[஀-௿]/)
  await click('#ridePause')
  await p.waitForSelector('#rideMenu:visible')
  await shot('ridePause')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForFunction(() => document.querySelector('#rideUI').offsetWidth === 844)
  await click('#ridePlay')
  await touch('touchStart', await at(brake, 1))
  await p.waitForFunction(() => document.querySelector('#dial b').textContent === '0')
  await touch('touchEnd')
  await shot('portrait')
  await touch('touchStart', await at(gas, 1))
  await p.waitForFunction(() => Number(document.querySelector('#dial b').textContent) > 5)
  await touch('touchEnd')
  await click('#ridePause')
  await click('#rideStory')
  await p.waitForSelector('#filmBottom:visible')
  assert.ok(!(await p.locator('html').evaluate((el) => el.classList.contains('wide-game'))))
  await click('#exitFilm')
  await p.setViewportSize({ width: 844, height: 390 })
  await shot('return')
  await click('#rideNow')
  await click('[data-route="0"]')
  await click('[data-lang="mix"]')
  await p.waitForSelector('#rideUI:visible')
  await click('#cruise')
  await p.waitForSelector('#rideTalk:visible')
  await shot('lakestart')
  await click('#ridePause')
  await click('#rideLeave')
  assert.ok(await p.isVisible('#home'))
  if (process.env.CITY) {
    await click('#free')
    await p.waitForSelector('#stick:visible')
    await p.waitForFunction(() => document.querySelector('#action').innerText.includes('CAR'))
    await click('#action')
    await p.waitForSelector('#cityPedals button:visible')
    await touch('touchStart', await at('#cityPedals [data-pedal=gas]', 1))
    await p.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 3)
    await shot('cityDrive')
    await touch('touchEnd')
    await click('#action')
    await p.waitForSelector('#cityPedals button', { state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  console.log('Mobile steering, gas, brakes, rotation, voice, both routes and transitions OK')
} finally {
  await browser.close()
}
