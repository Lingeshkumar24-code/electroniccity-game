import { chromium } from 'playwright-core'
import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
const story = JSON.parse(await readFile('src/days.json', 'utf8'))
assert.equal(story.length, 17)
const lines = story.flatMap((s) => s.lines)
assert.equal(lines.length, 82)
for (const [id, no, ...translations] of lines) {
  assert.equal(lines.filter((l) => l[1] === no).length, 1)
  assert.ok(['you', 'ar', 'b', 'k'].includes(id))
  for (const [j, lang] of ['en', 'ta', 'kn', 'hi'].entries()) {
    assert.match(translations[j], [/[A-Za-z]/, /[஀-௿]/, /[ಀ-೿]/, /[ऀ-ॿ]/][j])
    assert.ok((await stat('public/' + lang + 'd' + no + '.mp3')).size > 2300)
  }
}
console.log('82 lines × 4 languages and 17 chapters')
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
  await click('[data-play=film]')
  assert.equal(await p.locator('#editions button').count(), 5)
  assert.ok(await p.isVisible('#language'))
  await shot('languages')
  assert.equal(await p.isChecked('#interactive'), false)
  await click('[data-lang="ta"]')
  await p.waitForSelector('#words:visible')
  await p.waitForFunction(() => window.sounds.length > 0)
  await shot('leo')
  if (process.env.CONTINUOUS) {
    for (const [i, [, id]] of lines.entries()) {
      await p.waitForFunction((i) => window.sounds.length >= i + 1, i)
      const caption = await p.evaluate((i) => window.sounds[i], i)
      assert.equal(caption, lines[i][3])
      if (i % 5 === 0) console.log('Playing', i)
      if ([3, 11, 23, 32, 37, 52, 57, 58, 60, 65, 67, 71, 76, 80].includes(id)) await shot('scene' + id)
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
    // Walk through each cue synchronously with audio muted, including
    // newly inserted clips whose stable file IDs differ from their order.
    const cues = await p.evaluate((count) => {
      const click = (s) => document.querySelector(s).click()
      click('#chapterList')
      click('[data-chapter="0"]')
      const sequence = []
      for (let n = 0; n < count; n++) {
        sequence.push([
          JSON.parse(localStorage['again-v1']).clip,
          document.querySelector('#words').textContent,
        ])
        if (n < count - 1) click('#advance')
      }
      return sequence
    }, lines.length)
    assert.deepEqual(
      cues,
      lines.map(([id, no, en, ta, kn]) => [no, id === 'k' || id === 'b' ? ta : kn]),
    )
    console.log('Full mixed-language caption sequence and checkpoints OK')
    await jump(6)
    await click('#actionScene')
    await p.waitForSelector('#rideUI:visible')
    await shot('bike')
    await p.keyboard.down('w')
    await p.waitForFunction(() => Number(document.querySelector('#dial b').textContent) > 4)
    await p.keyboard.up('w')
    await click('#ridePause')
    await click('#rideLeave')
    await p.waitForSelector('#filmBottom:visible')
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
    if (process.env.RESCUE) {
      // Fire through the canvas, using the visible formation. The drones
      // approach the camera, so sweep slightly outward if a shot misses.
      await p.evaluate(async () => {
        const canvas = document.querySelector('#cinema canvas')
        const { width, height } = canvas.getBoundingClientRect()
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const shields = () => Number(document.querySelector('#shield').textContent[0])
        for (const side of [0, -1, 1]) {
          const before = shields()
          for (const offset of [1, 1.09, 1.18, 1.23, 1.36, 1.4]) {
            if (before !== shields()) break
            const clientX =
              width / 2 + (side * offset * height * 1.635 * Math.min(2.42, (width / height) * 1.02)) / 7.4
            canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX, clientY: height * 0.51 }))
            await new Promise((resolve) => setTimeout(resolve, 205))
            await frame()
          }
        }
        if (shields() !== 0) throw new Error('Failed to protect the shelter')
      })
      await p.waitForSelector('#battle', { state: 'hidden' })
      assert.equal(await read('#words'), story[10].lines[2][4])
      console.log('Drone hits, shelter secured and rescue sequence OK')
    } else await click('#standDown')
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
    await click('#drive')
    await p.waitForSelector('#valleyPedals button:visible')
    assert.equal(await p.locator('#cinema').evaluate((el) => el.offsetWidth), 844)
    await shot('valleyBike')
    assert.doesNotMatch(await p.locator('#streets').getAttribute('transform'), /NaN/)
    await click('#drive')
    await p.waitForSelector('#valleyPedals button', { state: 'hidden' })
    await click('#exitFilm')
    assert.equal(await p.isVisible('#cinema'), false)
    if (process.env.RESCUE) {
      await p.evaluate(() => {
        localStorage.setItem('again-v1', JSON.stringify({ chapter: 14, line: 3, done: [] }))
      })
      await click('#tamil')
      await click('[data-play=film]')
      assert.ok(await p.isChecked('#resumeSave'))
      await click('[data-lang="en"]')
      await p.waitForSelector('#words:visible')
      assert.equal(await read('#words'), lines.find((l) => l[1] === 56)[2])
      await click('#exitFilm')
      console.log('Original saved position resumed at correct dialogue')
    }
    assert.deepEqual(errors, [])
    console.log('Bike, dismount, encounter, reset, ending and free roam OK')
  }
} finally {
  await browser.close()
}
