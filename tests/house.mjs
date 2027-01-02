import assert from 'node:assert/strict'
import { houseGame, distance, floors } from '../src/house-rules.js'
import { chromium } from 'playwright-core'
const legs = []
for (let i = 0; i < floors.length; i++) {
  const g = houseGame(i)
  const moves = []
  assert.equal(g.use(), false)
  for (const obj of [...g.items, g.bell]) {
    const path = g.path(g.player, obj)
    assert.ok(path.length > 1)
    const route = []
    for (const to of path.slice(1)) {
      const dx = to.x - g.player.x,
        dz = to.z - g.player.z
      const key = dx > 0.5 ? 'd' : dx < -0.5 ? 'a' : dz > 0.5 ? 's' : 'w'
      if (route.at(-1)?.key === key) route.at(-1).steps++
      else route.push({ key, steps: 1 })
      for (let f = 0; f < 40; f++) {
        if (distance(g.player, g.ghost) < 2) g.flash()
        g.tick(1 / 60.4, -Math.round(dz), Math.round(dx))
      }
    }
    assert.equal(g.reach(), obj)
    assert.equal(g.use(), true)
    moves.push(route)
  }
  assert.equal(g.phase, 'clear')
  legs.push(moves)
  const danger = houseGame(i)
  danger.tick(0.02, 1, 0)
  assert.equal(danger.flash(), true)
  assert.equal(danger.flash(), false)
  for (let j = 0; j < 800; j++) danger.tick(0.1, 0, 0)
  assert.equal(danger.phase, 'caught')
  console.log('Escaped and tested capture', g.level.name)
}
if (!process.env.BROWSER) process.exit(0)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  p.setDefaultTimeout(90000)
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
      await p.waitForTimeout(500)
      await p.screenshot({ path: process.env.SHOTS + '/' + s + '.jpg', quality: 95 })
    }
  }
  if (!process.env.GAME_URL)
    await p.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({ contentType: 'text/html', path: 'offline/Monsoon-Drive.html' })
        : r.abort(),
    )
  await p.addInitScript(() => {
    const orig = AudioBufferSourceNode.prototype.start
    window.clips = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer) window.clips.push(this.buffer.duration)
      return orig.apply(this, args)
    }
  })
  if (process.env.CLOCK) {
    // Advance the input handlers on a deterministic clock. The separate
    // real-time browser test covers the WebGL output and music.
    await p.addInitScript(() => {
      let callbacks = [],
        time = 0
      window.requestAnimationFrame = (fn) => callbacks.push(fn)
      window.advanceHall = () => {
        time += 1000 / (4 * 1.51)
        const pending = callbacks
        callbacks = []
        pending.forEach((fn) => fn(time))
      }
      performance.now = () => time
      for (const k of ['drawElements', 'drawArrays']) WebGL2RenderingContext.prototype[k] = () => {}
    })
  }
  await p.goto((process.env.GAME_URL || 'http://localhost:4173/') + '#escape')
  await wait('#hallPlay')
  await snap('hallTitle')
  await click('#hallPlay')
  if (process.env.CLOCK) {
    for (const [i, routes] of legs.entries()) {
      const phase = await p.evaluate((routes) => {
        const send = (type, key) => window.dispatchEvent(new KeyboardEvent(type, { key }))
        const tap = (key) => {
          send('keydown', key)
          send('keyup', key)
        }
        window.advanceHall()
        for (const route of routes) {
          for (const { key, steps } of route) {
            send('keydown', key)
            for (let t = 0; t < steps * 4; t++) {
              if (Number(document.querySelector('#house').style.getPropertyValue('--danger')) > 0.45) tap(' ')
              window.advanceHall()
            }
            send('keyup', key)
          }
          tap('e')
          window.advanceHall()
        }
        return document.querySelector('#house').dataset.phase
      }, routes)
      assert.equal(phase, i === 3 ? 'win' : 'next')
      assert.equal(await p.evaluate(() => localStorage.getItem('fourth-bell-v1')), String((i + 1) % 4))
      console.log('Keyboard escape level', i + 1, 'OK')
      if (i !== 3) await click('#hallPlay')
    }
    assert.deepEqual(errors, [])
    process.exitCode = 0
  } else {
    await wait('#hallStick')
    await p.waitForFunction(() => window.clips.some((t) => t > 47 && t < 49))
    await snap('foyer')
    await p.keyboard.down('w')
    await p.waitForFunction(() => document.querySelector('#house').style.getPropertyValue('--danger') > 0)
    await p.keyboard.up('w')
    await snap('hallGhost')
    await click('#ward')
    await p.waitForFunction(() => document.getElementById('ward').disabled)
    await click('#hallPause')
    await wait('#houseMenu')
    await click('#hallPlay')
    await wait('#houseHUD')
    await p.waitForSelector('[data-phase=caught]')
    assert.ok(await p.evaluate(() => window.clips.some((d) => Math.abs(d - 2.73) < 0.04)), 'door knocks')
    assert.ok(await p.evaluate(() => window.clips.some((d) => Math.abs(d - 4.05) < 0.04)), 'keeper sound')
    await snap('caught')
    await click('#hallPlay')
    await wait('#houseHUD')
    await click('#hallPause')
    await click('#hallQuit')
    await wait('#home')
    await snap('home5')
    await click('#haunt')
    await wait('#hallPlay')
    await click('#hallPlay')
    await wait('#houseHUD')
    assert.deepEqual(errors, [])
    console.log('Escape audio, movement, flash, ghost, pause, retry and relaunch OK')
  }
} finally {
  await browser.close()
}
