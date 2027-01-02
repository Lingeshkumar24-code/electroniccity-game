// Keep the original keys for player 1, including saves from older releases.
// The selected player stays fixed in this tab while another tab can switch.
let storage
const memory = new Map()
try {
  storage = window.localStorage
  storage.setItem('drive-probe', '1')
  storage.removeItem('drive-probe')
} catch {
  storage = null
}
function read(key) {
  try {
    return JSON.parse(storage?.getItem(key) ?? memory.get(key) ?? 'null')
  } catch {
    return null
  }
}
let player = read('drive-player')
if (!Number.isInteger(player) || player < 1 || player > 10) player = 1
export const currentPlayer = () => player
export const persistent = () => Boolean(storage)
// Backfill completed chapters on the original slot before a replay can
// overwrite an older release's only checkpoint.
const scoped = (key) =>
  player === 1 || key === 'drive-settings' || key === 'drive-player' ? key : 'p' + player + ':' + key
export function load(key, fallback = null) {
  return read(scoped(key)) ?? fallback
}
export function save(key, value) {
  const name = scoped(key),
    data = JSON.stringify(value)
  try {
    if (storage) {
      storage.setItem(name, data)
      return
    }
  } catch {
    // Keep readable earlier saves even when the storage quota is exhausted.
    try {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i)
        if (/^(p\d+:)?(drive-|again-|completed-|fourth-bell-|missions-)/.test(k))
          memory.set(k, storage.getItem(k))
      }
    } catch {}
    storage = null
  }
  memory.set(name, data)
}
export function selectPlayer(next) {
  if (!Number.isInteger(next) || next < 1 || next > 10) return
  player = next
  save('drive-player', next)
  importLegacy()
}
export function award(group, index) {
  const key = 'missions-' + group
  const previous = load(key, 0)
  const mask = previous | (1 << index)
  if (mask !== previous) save(key, mask)
}
export function progress() {
  const count = (group, max, minimum = 0) => {
    const flags = load('missions-' + group, 0)
    let n = 0
    for (let i = 0; i < max; i++) if (flags & (1 << i)) n++
    return Math.max(minimum, n)
  }
  const city = load('drive-story')?.index || 0
  const story = load('again-map-v1')
  return [
    ['Electronic City', count('city', 6, city), 6],
    ['Meendum Mudhal Murai', count('map', 17, story?.finished ? 17 : 0), 17],
    ['Kayal rides', count('rides', 2), 2],
    ['The Fourth Bell', count('bells', 4, load('fourth-bell-v1', 0)), 4],
    ['Office best', load('completed-1', 0), 3],
    ['College best', load('completed-5', 0), 3],
  ]
}

function importLegacy() {
  const city = load('drive-story')?.index || 0
  const bells = load('fourth-bell-v1', 0)
  const story = load('again-map-v1')
  for (const [group, count] of [
    ['city', city],
    ['bells', bells],
    ['map', story?.finished ? 17 : 0],
  ]) {
    const key = 'missions-' + group
    if (count > 0 && count <= 17 && load(key) === null) save(key, (1 << count) - 1)
  }
}
importLegacy()
