import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
const root = process.env.GAME_URL || 'http://127.0.0.1:4173/'
const errors = []
async function open() {
  const p = await browser.newPage({ viewport: { width: 704, height: 396 } })
  if (process.env.LOGIC_ONLY)
    await p.addInitScript(() => {
      for (const key of ['drawArrays', 'drawElements']) WebGL2RenderingContext.prototype[key] = () => {}
    })
  p.setDefaultTimeout(90000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await p.addInitScript(() =>
    localStorage.setItem(
      'drive-settings',
      JSON.stringify({ quality: 0, volume: 80, weather: 0, look: 50, audio: false }),
    ),
  )
  await p.goto(root)
  await p.waitForSelector('#prefs')
  return p
}
const click = (p, s) => p.locator(s).evaluate((el) => el.click())
const press = (p, k) => p.keyboard.press(k)
const counts = (p) => p.locator('#localProgress .row b').allTextContents()
const fresh = ['0 / 6', '0 / 17', '0 / 2', '0 / 4', '0 / 3', '0 / 3']
try {
  const p = await open()
  await click(p, '#prefs')
  assert.deepEqual(await counts(p), fresh)
  for (let n = 0; n < 10; n++) {
    await p.selectOption('#player', String(n))
    assert.deepEqual(await counts(p), fresh)
  }
  await click(p, '#close')
  await click(p, '#tamil')
  await click(p, '[data-lang=en]')
  await p.waitForSelector('#waypoint:visible')
  assert.equal(await p.isVisible('#walkKeys'), false)
  await p.keyboard.down('ArrowUp')
  await p.waitForFunction(
    () => parseInt(document.querySelector('#location').textContent.split('·').at(-1)) < 40,
  )
  await p.keyboard.up('ArrowUp')
  await press(p, 'f')
  await p.waitForSelector('#walkUI.motor')
  assert.equal(await p.isVisible('#valleyPedals button'), false)
  await p.keyboard.down('w')
  await p.waitForFunction(
    () => parseInt(document.querySelector('#location').textContent.split('·').at(-1)) < 36,
  )
  await p.keyboard.up('w')
  await press(p, 'Space')
  await press(p, 'f')
  await press(p, 'm')
  await click(p, '#goMarker')
  await p.waitForSelector('#arrived:visible')
  await press(p, 'e')
  await p.waitForSelector('#filmBottom:visible')
  await click(p, '#actionScene')
  await p.waitForSelector('#waypoint:visible')
  await click(p, '#exitFilm')
  await p.reload()
  await click(p, '#prefs')
  assert.equal(await p.inputValue('#player'), '9')
  assert.equal((await counts(p))[1], '1 / 17')
  console.log('Player 10 completed scene 1 via keyboard. Save survived reload.')
  await p.selectOption('#player', '0')
  assert.deepEqual(await counts(p), fresh)
  await click(p, '#close')
  await click(p, '#tamil')
  assert.equal(await p.isVisible('#saveChoice'), false)
  await click(p, '#langBack')
  await click(p, '#prefs')
  await p.selectOption('#player', '9')
  await click(p, '#close')
  await click(p, '#tamil')
  assert.match(await p.innerText('#saveChoice'), /scene 2/)
  await click(p, '#langBack')
  console.log('Slot isolation and resume OK')
  await click(p, '#haunt')
  await p.waitForSelector('#hallPlay:visible')
  await click(p, '#hallPlay')
  await p.waitForSelector('#houseHUD:visible')
  assert.equal(await p.isVisible('#hallStick'), false)
  await press(p, 'Space')
  assert.ok(await p.isDisabled('#ward'))
  await press(p, 'Escape')
  await click(p, '#hallQuit')
  console.log('Desktop ward and pause OK')
  for (let i = 0; i < 9; i++) {
    const other = await open()
    await click(other, '#prefs')
    assert.deepEqual(await counts(other), fresh)
    assert.equal(await other.inputValue('#player'), '0')
    await other.close()
  }
  assert.deepEqual(errors, [])
  console.log('10 independent browsers, 10 slots, desktop controls and save isolation OK')
} finally {
  await browser.close()
}
