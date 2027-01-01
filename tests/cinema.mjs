import { chromium } from 'playwright-core'
import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
import {
  cast,
  chapters,
  fresh,
  reply,
  sequence,
  mutual,
  decide,
  direction,
  sites,
  placeAt,
} from '../src/heart.js'
const script = JSON.parse(await readFile('src/dialogue.json', 'utf8'))
assert.equal(chapters.length, 15)
for (const [clip, [speaker, text, translation]] of Object.entries(script)) {
  assert.ok(cast[speaker])
  assert.match(text, /[஀-௿]/)
  assert.ok(translation.length)
  assert.ok((await stat('public/iru' + clip + '.mp3')).size > 3000)
}
for (const id in cast) {
  const s = fresh()
  for (let i = 0; i < 24; i++) assert.ok(sites[placeAt(id, i)])
  for (s.chapter = 0; s.chapter < 15; s.chapter++) {
    for (const clip of sequence(s)) assert.ok(script[clip])
    for (const t of [
      '',
      'love you',
      'நன்றி',
      'நண்பன்',
      'sorry',
      'what?',
      'சூப்பர்',
      'joke',
      'I promise',
      'no',
      'sad',
      'like',
      'hi',
      'idiot',
      'remember',
    ]) {
      const { clip, refs } = reply(s, id, t)
      assert.ok(script[clip], clip)
      assert.equal(direction(s, clip, script, refs).character, id)
    }
  }
}
const state = fresh()
state.chapter = 5
reply(state, 'k', 'I want to fly planes')
assert.equal(state.people.k.memories[0].type, 'dream')
assert.equal(reply(state, 'b', 'remember?').refs.length, 0)
assert.equal(reply(state, 'k', 'remember?').clip, 'kRecall')
state.chapter = 8
reply(state, 'k', 'sorry')
assert.equal(state.conflict, 'open')
reply(state, 'k', 'I missed the train because of rain')
assert.equal(state.conflict, 'resolved')
for (const id of ['b', 'k']) {
  for (let i = 0; i < 5; i++) reply(state, id, 'I support you ' + i)
  assert.ok(mutual(state, id))
  assert.equal(decide(state, id), id)
  reply(state, id, 'just friends')
  assert.equal(decide(state, id), 'time')
}
for (const option of ['solo', 'friends', 'time']) assert.equal(decide(state, option), option)
console.log('Story, audio inventory, trust, memory isolation, explanation and routes OK')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 600 }, hasTouch: true })
  p.setDefaultTimeout(90000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.stack))
  p.on('console', (m) => {
    if (m.type() === 'error' || /unavailable/.test(m.text())) errors.push(m.text())
  })
  await p.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    // Exercise interim ta-IN transcription UI without sending microphone audio.
    window.SpeechRecognition = class {
      start() {
        if (!this.interimResults || this.lang !== 'ta-IN') throw Error('Need Tamil streaming recognition')
        this.onresult({ results: [[{ transcript: 'நன்றி' }]] })
        this.onend()
      }
      abort() {}
    }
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
  const text = (s) => p.locator(s).textContent()
  const shot = async (name) => {
    if (process.env.SHOTS) {
      await p.waitForTimeout(620)
      await p.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg' })
    }
  }
  const jump = async (i) => {
    await click('#chapterList')
    await click('[data-chapter="' + i + '"]')
  }
  const send = async (t) => {
    await p.fill('#speech', t)
    await click('#send')
  }
  const get = () => p.evaluate(() => JSON.parse(localStorage['iru-v1']))
  await shot('start')
  await click('#tamil')
  await p.waitForSelector('#words:visible', { timeout: 30000 }).catch((e) => {
    throw Error(errors.join(' ') || e)
  })
  await p.waitForFunction(() => window.voices.length > 0)
  await shot('opening')
  await click('#replayLine')
  await p.waitForFunction(() => window.voices.length > 1)
  assert.ok(await p.evaluate(() => !voices[0].onended))
  await click('#record')
  assert.equal(await p.inputValue('#speech'), 'நன்றி')
  await click('#send')
  await shot('bijili')
  assert.equal((await get()).people.b.memories.length, 1)
  await jump(5)
  await click('#advance')
  await shot('kayal')
  await send('எனக்கு பறக்க ஆசை')
  assert.equal((await get()).people.k.memories[0].type, 'dream')
  await click('#exitFilm')
  await click('#tamil')
  assert.equal((await get()).chapter, 5)
  await click('#journal')
  assert.match(await text('#entries'), /பறக்க/)
  await click('#dismiss')
  await click('#mapList')
  await click('[data-person="r"]')
  assert.equal(await text('#speaker'), 'Ravi')
  await send('hello')
  assert.equal((await get()).errand.place, 3)
  await click('#advance')
  await p.waitForSelector('#walkUI:visible')
  await shot('outdoor')
  await p.keyboard.down('w')
  await p.waitForTimeout(840)
  await p.keyboard.up('w')
  await click('#view')
  await p.waitForFunction(() => document.querySelector('#view').innerText === 'Third person')
  await click('#mapList')
  await click('[data-site="3"]')
  await p.waitForFunction(() => !JSON.parse(localStorage['iru-v1']).errand)
  await jump(7)
  await shot('festival')
  await click('#advance')
  await send('I promise')
  await click('#advance')
  await click('#advance')
  await click('#advance')
  assert.match(await text('#translation'), /waited for you/)
  assert.equal((await get()).chapter, 8)
  await send('மன்னிச்சிடு')
  assert.equal((await get()).conflict, 'open')
  await send('என்னால வேலை முடிஞ்சு வர முடியல')
  assert.equal((await get()).conflict, 'resolved')
  await jump(13)
  await click('#advance')
  await click('#paths button:nth-child(3)')
  assert.equal((await get()).route, 'friends')
  await click('#advance')
  await click('#advance')
  assert.match(await text('#translation'), /tea/)
  await click('#advance')
  await p.waitForSelector('#walkUI:visible')
  assert.ok((await get()).done)
  await p.setViewportSize({ width: 390, height: 844 })
  await jump(3)
  await shot('mobile')
  await click('#exitFilm')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage['drive-story']).index), 2)
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
