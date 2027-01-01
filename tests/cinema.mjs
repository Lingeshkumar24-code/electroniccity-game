import { chromium } from 'playwright-core'
import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
const script = JSON.parse(await readFile('src/tamil.json', 'utf8'))
assert.equal(script.length, 45)
for (const [index, [speaker, text, translation]] of script.entries()) {
  assert.ok([0, 1, 3].includes(speaker))
  assert.match(text, /[\u0B80-\u0BFF]/)
  assert.ok(translation.length)
  assert.ok((await stat('public/ta' + index + '.mp3')).size > 3000)
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 820, height: 444 }, hasTouch: true })
  p.setDefaultTimeout(90000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' || /unavailable/.test(m.text())) errors.push(m.text())
  })
  await p.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.voices = []
    AudioBufferSourceNode.prototype.start = function (...params) {
      if (this.onended) window.voices.push(this)
      return start.apply(this, params)
    }
  })
  if (!process.env.GAME_URL)
    await p.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({ contentType: 'text/html', path: 'offline/Monsoon-Drive.html' })
        : r.abort(),
    )
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/') + '#tamil')
  await p.evaluate(() => {
    localStorage['drive-story'] = '{"index":2,"trust":1}'
  })
  const click = (s) => p.locator(s).evaluate((el) => el.click())
  const line = async (n) => {
    await p.waitForFunction((i) => document.querySelector('#cinema').dataset.line === String(i), n)
    assert.equal(await p.textContent('#words'), script[n][1])
    assert.equal(await p.textContent('#translation'), script[n][2])
  }
  await p.tap('#tamil')
  await line(0)
  await p.waitForFunction(() => window.voices.length > 0)
  await click('#hold')
  assert.equal(await p.evaluate(() => window.voices[0].playbackRate.value), 0)
  await click('#hold')
  await line(1)
  await click('#previous')
  await line(0)
  await click('#replayLine')
  await p.waitForFunction(() => window.voices.length >= 2)
  console.log('Tamil voice, pause, replay, automatic advance and captions passed')
  await p.selectOption('#chooseScene', '8')
  await line(8)
  assert.equal(await p.textContent('#speaker'), 'Revathi')
  await p.setViewportSize({ width: 390, height: 844 })
  for (const n of [13, 22, 27, 33]) {
    await p.selectOption('#chooseScene', String(n))
    await line(n)
  }
  await p.evaluate(() => {
    for (let i = 0; i < 4; i++) document.querySelector('#next').click()
  })
  await p.waitForSelector('#walk')
  await p.tap('#walk')
  await line(37)
  const finish = () =>
    p.evaluate(() => {
      for (let i = 0; i < 4; i++) document.querySelector('#next').click()
    })
  await finish()
  await p.waitForSelector('#filmEnd')
  assert.equal(await p.textContent('#lastEn'), 'A slow walk home')
  await click('#other')
  await line(41)
  await finish()
  assert.equal(await p.textContent('#lastEn'), 'A sound of your own')
  await click('#again')
  await line(0)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#home')
  assert.equal(await p.evaluate(() => localStorage['drive-story']), '{"index":2,"trust":1}')
  assert.deepEqual(errors, [])
  console.log('All six scene starts, both outcomes and return with saved game intact passed')
} finally {
  await browser.close()
}
