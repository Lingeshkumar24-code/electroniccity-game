import { chromium } from 'playwright-core'
import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
const story = JSON.parse(await readFile('src/days.json', 'utf8'))
assert.equal(story.length, 17)
const lines = story.flatMap((s) => s.lines)
assert.equal(lines.length, 67)
for (const [index, [id, no, ...translations]] of lines.entries()) {
  assert.equal(no, index)
  assert.ok(['you', 'ar', 'b', 'k'].includes(id))
  for (const [j, lang] of ['en', 'ta', 'kn', 'hi'].entries()) {
    assert.match(translations[j], [/[A-Za-z]/, /[஀-௿]/, /[ಀ-೿]/, /[ऀ-ॿ]/][j])
    assert.ok((await stat('public/' + lang + 'd' + index + '.mp3')).size > 2300)
  }
}
console.log('67 lines × 4 languages and 17 chapters')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: process.env.CONTINUOUS ? { width: 480, height: 270 } : { width: 1040, height: 616 },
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
        window.sounds.push(document.querySelector('#words').textContent)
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
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/') + '#again')
  const click = (s) => p.locator(s).evaluate((el) => el.click())
  const read = (s) => p.locator(s).textContent()
  const shot = async (name) => {
    if (process.env.SHOTS) {
      await p.waitForTimeout(590)
      await p.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg' })
    }
  }
  const jump = async (n) => {
    await click('#chapterList')
    await click('[data-chapter="' + n + '"]')
  }
  await shot('title')
  await click('#tamil')
  assert.equal(await p.locator('#editions button').count(), 5)
  assert.ok(await p.isVisible('#language'))
  await shot('languages')
  assert.equal(await p.isChecked('#interactive'), false)
  await click('[data-lang="ta"]')
  await p.waitForSelector('#words:visible')
  await p.waitForFunction(() => window.sounds.length > 0)
  await shot('leo')
  if (process.env.CONTINUOUS) {
    for (const [i, [who, id]] of lines.entries()) {
      await p.waitForFunction((i) => window.sounds.length >= i + 1, i)
      const caption = await p.evaluate((i) => window.sounds[i], i)
      assert.equal(caption, lines[i][3])
      if (i % 5 === 0) console.log('Playing', i)
      if ([3, 11, 23, 32, 37, 52, 57, 58, 60, 65].includes(i)) await shot('scene' + i)
    }
    await p.waitForSelector('#ending:visible')
    assert.equal(await p.evaluate(() => window.sounds.length), lines.length)
    assert.deepEqual(errors, [])
    console.log('Continuous Tamil playback reached ending')
  } else {
    if (process.env.UHD) {
      await p.setViewportSize({ width: 960, height: 540 })
      await click('#edition')
      await p.getByText('Adaptive resolution', { exact: true }).evaluate((el) => el.click())
      await p.waitForFunction(
        () =>
          document.querySelector('#cinema canvas').width === 3840 &&
          document.querySelector('#cinema canvas').height === 2160,
      )
      await p.getByText('4K · On', { exact: true }).evaluate((el) => el.click())
      await click('#dismiss')
      console.log('3840 x 2160 buffer OK')
    }
    await click('#previous')
    await jump(4)
    await shot('future')
    await click('#hold')
    assert.equal(await read('#hold'), 'Play')
    await click('#hold')
    await click('#replayLine')
    // Select and inspect the same cue in one turn. Autoplay can progress
    // between separate protocol calls on a software-rendered 4K frame.
    for (const [j, k] of ['en', 'ta', 'kn', 'hi', 'mix'].entries()) {
      const captions = await p.evaluate((lang) => {
        const press = (s) => document.querySelector(s).click()
        press('#chapterList')
        press('[data-chapter="4"]')
        press('#edition')
        press('[data-language="' + lang + '"]')
        const first = document.querySelector('#words').textContent
        press('#advance')
        return [first, document.querySelector('#words').textContent]
      }, k)
      assert.equal(captions[0], story[4].lines[0][2 + (j === 4 ? 1 : j)])
      assert.equal(captions[1], story[4].lines[1][2 + (j === 4 ? 2 : j)])
    }
    await click('#filmSound')
    console.log('Audio, language switch, replay, pause OK')
    await jump(6)
    await click('#actionScene')
    await p.waitForFunction(() => document.querySelector('#drive').textContent === 'Get off')
    await shot('bike')
    await p.keyboard.down('w')
    await p.waitForTimeout(850)
    await p.keyboard.up('w')
    await click('#drive')
    await p.waitForFunction(() => document.querySelector('#drive').textContent === 'Ride bike')
    await click('#resume')
    if (process.env.SHOTS) {
      await jump(8)
      await shot('call')
      await jump(12)
      await click('#advance')
      await shot('nightRide')
    }
    await jump(10)
    await click('#actionScene')
    await p.waitForSelector('#battle:visible')
    await shot('drone')
    await click('#standDown')
    assert.equal(await read('#speaker'), 'Arjun')
    await jump(14)
    await click('#actionScene')
    assert.match(await read('#location'), /2027/)
    await shot('bus')
    await p.setViewportSize({ width: 390, height: 844 })
    await jump(7)
    await shot('love')
    await jump(16)
    for (let i = 0; i < 4; i++) await click('#advance')
    assert.ok(await p.isVisible('#ending'))
    await click('#wander')
    await p.waitForSelector('#walkUI:visible')
    await shot('roam')
    await click('#exitFilm')
    assert.equal(await p.isVisible('#cinema'), false)
    assert.deepEqual(errors, [])
    console.log('Bike, dismount, encounter, reset, ending and free roam OK')
  }
} finally {
  await browser.close()
}
