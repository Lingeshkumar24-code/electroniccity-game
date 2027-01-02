import assert from 'node:assert/strict'
const data = new Map()
const storage = {
  getItem: (k) => data.get(k) ?? null,
  setItem: (k, v) => data.set(k, v),
  removeItem: (k) => data.delete(k),
}
globalThis.window = { localStorage: storage }
data.set('drive-story', JSON.stringify({ index: 4, trust: 2 }))
data.set('fourth-bell-v1', '2')
data.set('again-map-v1', JSON.stringify({ finished: true }))
const game = await import('../src/progress.js')
assert.equal(game.currentPlayer(), 1)
const counts = (g) => g.progress().map((row) => row[1])
assert.deepEqual(counts(game), [4, 17, 0, 2, 0, 0])
game.save('drive-story', { index: 0, trust: 0 })
game.save('fourth-bell-v1', 0)
game.save('again-map-v1', { finished: false })
assert.deepEqual(counts(game), [4, 17, 0, 2, 0, 0])
for (let i = 2; i <= 10; i++) {
  game.selectPlayer(i)
  assert.deepEqual(counts(game), [0, 0, 0, 0, 0, 0])
  for (let j = 0; j < i; j++) game.award('map', j)
  game.award('rides', 1)
  game.award('rides', 1)
  game.save('completed-1', 2)
  game.save('completed-5', 3)
  game.save('again-v1', { chapter: i })
}
const reload = await import('../src/progress.js?reload')
assert.equal(reload.currentPlayer(), 10)
for (let i = 10; i >= 2; i--) {
  reload.selectPlayer(i)
  assert.deepEqual(counts(reload), [0, i, 1, 0, 2, 3])
  assert.equal(reload.load('again-v1').chapter, i)
}
assert.equal(game.currentPlayer(), 10)
Object.defineProperty(window, 'localStorage', {
  get() {
    throw Error('Storage blocked')
  },
})
const session = await import('../src/progress.js?private')
assert.equal(session.persistent(), false)
session.save('drive-story', { index: 3 })
assert.equal(session.load('drive-story').index, 3)
console.log('Legacy saves, 10 slots, reload, replay, duplicate awards and blocked storage OK')
