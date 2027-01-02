import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  p.setDefaultTimeout(100000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack?.slice(0, 420))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 1700))
      errors.push(m.text())
    }
  })
  const click = (s) => p.locator(s).evaluate((e) => e.click())
  const wait = (s) => p.waitForSelector(s + ':visible')
  const snap = async (s) => {
    if (process.env.SHOTS) {
      await p.waitForTimeout(410)
      await p.screenshot({ path: process.env.SHOTS + '/' + s + '.jpg' })
    }
  }
  await p.addInitScript(() =>
    localStorage.setItem(
      'drive-settings',
      JSON.stringify({ audio: false, weather: 0, quality: 2, look: 50 }),
    ),
  )
  if (!process.env.GAME_URL)
    await p.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({ contentType: 'text/html', path: 'offline/Monsoon-Drive.html' })
        : r.abort(),
    )

  const assets = new Set()
  p.on('response', (r) => {
    if (r.ok()) assets.add(r.url().split('/').at(-1))
  })
  const frame = async (name) => {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        ),
    )
    await snap(name)
    assert.deepEqual(errors, [])
    console.log(name, 'rendered')
  }
  const root = process.env.GAME_URL || 'http://localhost:4173/'
  await p.goto(root + '#journey')
  await wait('#language')
  await click('[data-lang=en]')
  await wait('#waypoint')
  await frame('highStory')
  await click('#mapList')
  await click('#goMarker')
  await wait('#arrived')
  await click('#arrived')
  await wait('#filmBottom')
  await frame('highCinema')
  await click('#exitFilm')
  await click('#rideNow')
  await click('[data-route="1"]')
  await click('[data-lang=ta]')
  await wait('#rideUI')
  await click('#cruise')
  await p.waitForFunction(() => Number(document.querySelector('#dial b').textContent) > 8)
  await frame('highRide')
  await click('#ridePause')
  await click('#rideLeave')
  await click('#free')
  await wait('#freeRide')
  await frame('highFree')
  await click('#metro')
  await wait('#cityPedals button')
  await frame('highMetro')
  if (process.env.GAME_URL)
    for (const asset of ['asphalt-arm.jpg', 'asphalt-disp.jpg', 'fairway.hdr'])
      assert.ok(assets.has(asset), asset)
  await p.goto(root + '?house#escape')
  await wait('#hallPlay')
  await click('#hallPlay')
  await wait('#houseHUD')
  await frame('highHouse')
} finally {
  await browser.close()
}
