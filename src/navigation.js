import { sites } from './heart'
// Walk the same collision grid as the characters. A reverse flood field is
// reusable as the player moves, including when they miss a turn.
export function routeField(site, blocked) {
  const [, gx, gz] = site
  const scale = 2
  const cells = new Map(),
    queue = []
  function push(x, z, next) {
    const key = x + z * 1000
    if (x < -62 || x > 99 || z < -96 || z > 98 || cells.has(key) || blocked(x, z, 1.22)) return
    const node = { x, z, next }
    cells.set(key, node)
    queue.push(node)
  }
  push(gx, gz, null)
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i],
      { x, z } = cell
    push(x + scale, z, cell)
    push(x - scale, z, cell)
    push(x, z + scale, cell)
    push(x, z - scale, cell)
  }
  let previous, cached
  return (pos) => {
    const key = Math.round(pos.x / scale) * scale + Math.round(pos.z / scale) * scale * 1000
    if (key === previous) return cached
    let first = cells.get(key)
    if (!first) {
      let best = Infinity
      for (const cell of queue) {
        const d = (cell.x - pos.x) ** 2 + (cell.z - pos.z) ** 2
        if (d < best) {
          best = d
          first = cell
        }
      }
    }
    const points = []
    for (let a = first; a; a = a.next) {
      const p = points.at(-2),
        b = points.at(-1)
      if (p && ((p.x === b.x && b.x === a.x) || (p.z === b.z && b.z === a.z))) points.pop()
      points.push(a)
    }
    if (points.length > 1) points.shift()
    previous = key
    cached = points
    return points
  }
}
const mapLabels = [
  'Tea shop',
  '2033 Café',
  'Market',
  'Lake',
  'Cave',
  'Cinema',
  'Bus stop',
  'Bijili',
  'Railway',
  'Beach',
  'Kayal',
  'Alliance',
  'Tirupati',
  'Temple',
  'E-City',
  'Trail',
]
export function plotMap(parent, position, site, points) {
  const dest = sites[site]
  const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  map.setAttribute('viewBox', '-76 -104 205 210')
  map.setAttribute('class', 'routeMap')
  map.setAttribute('aria-label', 'Bengaluru map')
  map.innerHTML =
    '<rect x="-76" y="-104" width="205" height="210" fill="#102327"/>' +
    [0, 1, 2, 3, 4]
      .map(
        (i) =>
          '<path stroke="#385056" stroke-width="5" d="M-76 ' +
          (i * 40 - 80) +
          'h205 ' +
          (i < 4 ? 'M' + (i * 40 - 40) + ' -104v210' : '') +
          '"/>',
      )
      .join('') +
    (dest
      ? '<polyline fill="none" stroke="#ffc868" stroke-linejoin="round" stroke-width="1.6" points="' +
        [position, ...points].map((a) => a.x + ',' + a.z).join(' ') +
        '"/>'
      : '') +
    sites
      .map(
        ([name, x, z], i) =>
          '<g fill="' +
          (i === site ? '#ffbf51' : '#eff7f6') +
          '"><circle cx="' +
          x +
          '" cy="' +
          z +
          '" r="' +
          (i === site ? 3.7 : 1.7) +
          '"/><text x="' +
          x +
          '" y="' +
          (z - 6) +
          '" text-anchor="middle" font-size="6.6" stroke="#071317" stroke-width="1.8" paint-order="stroke">' +
          (mapLabels[i] ?? name) +
          '</text></g>',
      )
      .join('') +
    '<circle cx="' +
    position.x +
    '" cy="' +
    position.z +
    '" fill="#43d9ff" r="3" stroke="white" stroke-width=".85"/>'
  parent.append(map)
}
