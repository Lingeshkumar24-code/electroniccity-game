// Every floor has a single way out (B). Numbers are objects in the house.
// The keeper is asleep until you start moving. A lantern flash buys time.
export const floors = [
  {
    name: 'The foyer',
    goal: 'Find the brass key',
    item: 'brass key',
    message: 'A single bell wakes her. The next one brings her closer.',
    color: 0x526567,
    layout: [
      '###########',
      '#....B....#',
      '#.##...##.#',
      '#.1#...#..#',
      '#....G....#',
      '#..#...#..#',
      '##.#...#.##',
      '#.........#',
      '#.##...##.#',
      '#....P....#',
      '###########',
    ],
  },
  {
    name: 'The library',
    goal: 'Recover both torn pages',
    item: 'page',
    message: 'Two pages from the guest book. Your name is on the second.',
    color: 0x635145,
    layout: [
      '#############',
      '#1....#....B#',
      '#.###.#.###.#',
      '#...#...#...#',
      '###.#.G.#.#.#',
      '#...##.##.#.#',
      '#.#.......#2#',
      '#.####.####.#',
      '#...........#',
      '###.##.##.###',
      '#....P......#',
      '#############',
    ],
  },
  {
    name: 'The cellar',
    goal: 'Restore three breakers',
    item: 'breaker',
    message: 'The lights are back. Her shadow is facing the wrong way.',
    color: 0x425563,
    layout: [
      '###############',
      '#...1...#....2#',
      '#.#####.#.###.#',
      '#.#...#...#...#',
      '#.#.#.###.#.###',
      '#...#..G..#...#',
      '###.###.###.#.#',
      '#...#.......#.#',
      '#.###.#####.#.#',
      '#3..#...#...#B#',
      '#.#.###.#.###.#',
      '#......P......#',
      '###############',
    ],
  },
  {
    name: 'The west wing',
    goal: 'Light the candles in order',
    item: 'candle',
    ordered: true,
    message: 'You hear your own footsteps outside. Ring the last bell.',
    color: 0x76464a,
    layout: [
      '###############',
      '#.....#B#....2#',
      '#.###.#.#.###.#',
      '#...#.....#...#',
      '###.#.###.#.#.#',
      '#1..#..G..#.#.#',
      '#.######..#.#.#',
      '#..#.....##.#.#',
      '##.#.###....#.#',
      '#..#...####.#.#',
      '#.####.#....#3#',
      '#......P......#',
      '###############',
    ],
  },
]
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function houseGame(index) {
  const level = floors[index],
    grid = level.layout
  const find = (ch) => {
    const z = grid.findIndex((row) => row.includes(ch))
    return z < 0 ? null : { x: grid[z].indexOf(ch), z }
  }
  const items = ['1', '2', '3'].map(find).filter(Boolean)
  const player = find('P'),
    ghost = find('G'),
    bell = find('B')
  const open = (x, z) => {
    const cell = grid[Math.round(z)]?.[Math.round(x)]
    return cell && cell !== '#'
  }
  function clear(a, b) {
    const n = Math.ceil(distance(a, b) * 6)
    for (let i = 1; i < n; i++)
      if (!open(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false
    return true
  }
  function path(a, b) {
    const first = { x: Math.round(a.x), z: Math.round(a.z) },
      queue = [first],
      visited = new Set([first.z * 100 + first.x])
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i]
      if (cell.x === Math.round(b.x) && cell.z === Math.round(b.z)) {
        const route = []
        for (let c = cell; c; c = c.parent) route.unshift({ x: c.x, z: c.z })
        return route
      }
      for (const [dx, dz] of [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
      ]) {
        const x = cell.x + dx,
          z = cell.z + dz,
          k = z * 100 + x
        if (open(x, z) && !visited.has(k)) {
          visited.add(k)
          queue.push({ x, z, parent: cell })
        }
      }
    }
    return []
  }
  const g = {
    level,
    index,
    player,
    ghost,
    bell,
    items,
    grid,
    path,
    clear,
    yaw: 0,
    pitch: 0,
    walk: 0,
    elapsed: 0,
    active: false,
    stun: 0,
    cool: 0,
    phase: 'play',
    count: 0,
  }
  g.targets = () =>
    g.count === items.length ? [bell] : level.ordered ? [items[g.count]] : items.filter((o) => !o.done)
  g.closest = () => g.targets().reduce((a, b) => (distance(player, a) < distance(player, b) ? a : b))
  g.reach = () => {
    const obj = g.closest()
    return distance(player, obj) <= 0.95 && clear(player, obj) ? obj : null
  }
  g.use = () => {
    const obj = g.reach()
    if (!obj || g.phase !== 'play') return false
    if (obj === bell) {
      g.phase = 'clear'
      return true
    }
    obj.done = true
    g.count++
    g.active = true
    g.stun = Math.max(g.stun, 1.15)
    return true
  }
  g.flash = () => {
    if (g.phase !== 'play' || g.cool > 0) return false
    g.active = true
    g.cool = 9
    g.stun = 4
    return true
  }
  let refresh = 0,
    track = []
  g.tick = (dt, forward, side) => {
    if (g.phase !== 'play') return
    if (forward || side) g.active = true
    if (!g.active) return
    g.elapsed += dt
    g.cool = Math.max(0, g.cool - dt)
    g.stun = Math.max(0, g.stun - dt)
    const step = (dt * 1.51) / Math.max(1, Math.hypot(forward, side))
    const dx = step * (Math.sin(g.yaw) * forward + Math.cos(g.yaw) * side),
      dz = step * (-Math.cos(g.yaw) * forward + Math.sin(g.yaw) * side)
    const free = (x, z) => [-0.15, 0.15].every((i) => [-0.15, 0.15].every((j) => open(x + i, z + j)))
    if (free(player.x + dx, player.z)) player.x += dx
    if (free(player.x, player.z + dz)) player.z += dz
    g.walk += Math.hypot(dx, dz)
    if (g.stun || g.elapsed < Math.max(2.5, 6 - index)) return
    refresh -= dt
    if (refresh <= 0) {
      track = path(ghost, player)
      refresh = 0.24
    }
    const aim = clear(ghost, player) ? player : track[1] || player
    const d = distance(ghost, aim),
      ratio = Math.min(1, (dt * (0.44 + 0.12 * index + 0.045 * g.count)) / Math.max(0.001, d))
    ghost.x += (aim.x - ghost.x) * ratio
    ghost.z += (aim.z - ghost.z) * ratio
    if (distance(ghost, player) < 0.43) g.phase = 'caught'
  }
  return g
}
