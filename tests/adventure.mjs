import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  if (process.env.LOGIC_ONLY)
    await p.addInitScript(() => {
      for (const key of ['drawArrays', 'drawElements']) WebGL2RenderingContext.prototype[key] = () => {}
    })
  p.setDefaultTimeout(100000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack?.slice(0, 420))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 180))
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
      JSON.stringify({ audio: false, weather: 0, quality: 1, look: 50 }),
    ),
  )
  if (!process.env.GAME_URL)
    await p.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({ contentType: 'text/html', path: 'offline/Monsoon-Drive.html' })
        : r.abort(),
    )
  await p.goto((process.env.GAME_URL || 'http://localhost:4173/') + '#journey')
  await wait('#language')
  await snap('language2')
  await click('[data-lang=en]')
  await wait('#waypoint')
  await snap('journey')
  await click('#mapList')
  await click('button:has-text("Kayal · Lake ride")')
  await wait('#rideUI')
  await click('#ridePause')
  await click('#rideStory')
  await wait('#waypoint')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage['again-map-v1']).leg), 0)
  await click('#fleet')
  await click('[data-vehicle=car]')
  await wait('#valleyPedals button')
  await snap('missionCar')
  await p.keyboard.down('w')
  await p.waitForFunction(
    () => parseInt(document.querySelector('#location').textContent.split('·').at(-1)) < 40,
  )
  await p.keyboard.up('w')
  await click('#drive')
  await wait('#fleet')
  await click('#fleet')
  await click('[data-vehicle=auto]')
  await wait('#valleyPedals button')
  await snap('missionAuto')
  await click('#drive')
  await wait('#fleet')
  await click('#fleet')
  await click('[data-vehicle=train]')
  await wait('#railStatus')
  await p.keyboard.down('w')
  await p.waitForFunction(() => parseInt(document.querySelector('#railStatus').textContent) > 3)
  await p.keyboard.up('w')
  await snap('train')
  await click('#drive')
  await wait('#fleet')
  for (let i = 0; i < 17; i++) {
    if ([7, 13].includes(i)) {
      await wait('#rideUI')
      await click('#ridePause')
      await click('#rideStory')
    } else {
      await wait('#walkUI')
      await click('#mapList')
      await wait('#goMarker')
      if (i === 0) await snap('navmap')
      await click('#goMarker')
      await wait('#arrived')
      await click('#arrived')
    }
    await wait('#filmBottom')
    const chap = await p.evaluate(() => JSON.parse(localStorage['again-map-v1']).chapter)
    assert.equal(chap, i)
    console.log('Chapter', i + 1)
    await click('#actionScene')
    if (i === 10) {
      await wait('#battle')
      await click('#standDown')
      await click('#actionScene')
    }
  }
  await wait('#ending')
  assert.equal(await p.evaluate(() => Number(localStorage['missions-map'])), (1 << 17) - 1)
  await click('#exitFilm')
  await click('#free')
  await wait('#freeRide')
  await snap('newCity')
  await click('#metro')
  await wait('#cityPedals button')
  await p.keyboard.down('w')
  await p.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 5)
  await p.keyboard.up('w')
  await snap('metro')
  await click('#action')
  await click('#cityBike')
  await wait('#cityPedals button')
  await p.keyboard.down('w')
  await p.waitForFunction(() => document.querySelector('#speed').textContent.match(/Bike · [1-9]/))
  await p.keyboard.up('w')
  await snap('cityMotorcycle')
  await click('#action')
  await wait('#freeRide')
  await click('#freeRide')
  await click('[data-route="1"]')
  await click('[data-lang=ta]')
  await wait('#rideUI')
  await click('#ridePause')
  await click('#rideLeave')
  await wait('#hud')
  assert.equal(await p.locator('.goal small').textContent(), 'Free roam')
  assert.deepEqual(errors, [])
  console.log('All chapters, car, bike, auto, Free Roam ride and return OK')
} finally {
  await browser.close()
}
