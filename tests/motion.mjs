import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { motorcycle, routes } from '../src/motion.js'
const lines = JSON.parse(await readFile('src/ride-lines.json', 'utf8'))
assert.equal(lines.length, 16)
for (const [i, [who, id, ...words]] of lines.entries()) {
  assert.equal(id, i)
  assert.ok(['k', 'you'].includes(who))
  for (const [j, language] of ['en', 'ta', 'kn', 'hi'].entries()) {
    assert.match(words[j], [/[A-Za-z]/, /[஀-௿]/, /[ಀ-೿]/, /[ऀ-ॿ]/][j])
    assert.ok((await stat('public/' + language + 'r' + i + '.mp3')).size > 2200)
  }
}
for (const [i, route] of routes.entries()) {
  for (const cruise of [true, false]) {
    const q = motorcycle()
    q.reset(i)
    q.cruise = cruise
    q.pedals.gas = !cruise
    while (!q.arrived && q.elapsed < 300) {
      q.update(1 / 30)
      assert.ok(Math.abs(q.lane) <= 7.32 && q.speed >= 0 && q.speed <= 23.5)
    }
    assert.equal(q.travel, route.length)
    assert.equal(q.speed, 0)
    assert.equal(q.hits, 0)
    assert.ok(q.arrivedAt >= 75)
    console.log(route.end, cruise ? 'Cruise' : 'Throttle', Math.round(q.elapsed), 'seconds')
  }
}
const q = motorcycle()
q.reset(0)
q.cruise = true
for (let i = 0; i < 80; i++) q.update(0.04)
const lane = q.lane
q.axis.x = -1
q.update(0.15)
assert.ok(q.lane < lane && !q.cruise)
q.pedals.brake = true
for (let i = 0; i < 40; i++) q.update(0.04)
assert.equal(q.speed, 0)
console.log('Steering, Cruise takeover, braking and 64 dubbed lines OK')
