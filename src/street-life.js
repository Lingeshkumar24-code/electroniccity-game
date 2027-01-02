import * as T from 'three'
import { batch, box, cyl, group, mesh, paint, vehicle } from './models'
import { sites } from './heart'

// Surface detail is shared across blocks. All dimensions here are in metres.
export function neighbourhood(scene, blocks, random, lettering, software) {
  const buildings = group(scene),
    steel = 0x283338,
    cream = 0xc3b092,
    amber = paint(0xffd394, false)
  const materials = [0x708695, 0xcead91, 0xaa7258, 0x835e47].map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.77, emissive: 0x525252 }),
  )
  const shops = [
    'MALAI TEA',
    'STUDIO 91.7',
    'POO KADAI',
    'IDLI • DOSA',
    'MEENA STORES',
    'BUS TICKETS',
    'CHAI & BUN',
    'MALAR BAKERY',
  ]
  const boards = shops.map((s, i) =>
    lettering(s, '#fff2d1', ['#713f2b', '#183440', '#793344', '#115650'][i % 4]),
  )
  const bulb = new T.SphereGeometry(0.074, 7, 6)
  const cables = new T.LineBasicMaterial({ color: 0x1d2527 })
  const wires = []
  function wire(x, z, x2, z2, h, dip) {
    const points = new T.QuadraticBezierCurve3(
      new T.Vector3(x, h, z),
      new T.Vector3((x + x2) / 2, h - dip, (z + z2) / 2),
      new T.Vector3(x2, h, z2),
    ).getPoints(12)
    for (let n = 1; n < points.length; n++) wires.push(points[n - 1], points[n])
  }
  const awning = [0x853732, 0x48655a, 0x725a45]
  const shopLight = new T.MeshBasicMaterial({ color: 0xffc179 })
  for (let r = -2; r <= 2; r++) {
    const z = r * 40
    for (let c = -1; c <= 2; c++) {
      const x = c * 40
      for (const side of [-1, 1]) {
        for (let j = 0; j < 10; j++) {
          const offset = x - 18 + j * 4
          if (Math.abs(offset - x) < 5) continue
          box(buildings, j % 2 ? 0xe2d6b8 : 0x363936, offset, 0.043, z + side * 3.62, 3.995, 0.14, 0.22)
          box(buildings, 0x908679, offset, 0.033, z + side * 4.64, 3.988, 0.126, 1.84)
        }
      }
      cyl(buildings, steel, x - 6, 3.46, z + 4.2, 0.1, 6.94, 9, 0.073)
      box(buildings, steel, x - 6, 6.37, z + 4.2, 0.16, 0.15, 1.56)
      if (c < 2)
        for (const k of [-1, 0, 1])
          wire(x - 6, z + 4.2 + k * 0.6, x + 34, z + 4.2 + k * 0.6, 6.45, 1.2 + random() * 0.9)
      if (c === 2 || r === -2 || (c === -1 && r === -1) || (c === 0 && r === 2)) continue
      for (const side of [-1, 1]) {
        const bx = x + side * 13,
          bz = z - 10,
          w = 8.4
        if (blocks.some(([a, b, W, D]) => Math.abs(a - bx) < W + 4.45 && Math.abs(b - bz) < D + 4.5)) continue
        const town = r > 0 || c === 1,
          stories = town ? 2 + Math.floor(random() * 3) : 1 + Math.floor(random() * 2)
        const h = stories * 3.1,
          kind = town ? Math.floor(random() * 4) : random() > 0.6 ? 3 : 1
        blocks.push([bx, bz, w / 2 + 0.32, 4.6])
        box(buildings, materials[kind], bx, h * 0.5, bz, w, h, 8.4)
        box(buildings, cream, bx, h + 0.11, bz, w + 0.5, 0.18, 8.74)
        box(buildings, steel, bx, h + 0.29, bz, w + 0.32, 0.18, 8.61)
        cyl(buildings, steel, bx + 2, h + 1.2, bz, 0.92, 1.86, 12)
        for (let n = 0; n < stories; n++) box(buildings, cream, bx, 0.2 + n * 3.1, bz + 4.23, w, 0.16, 0.34)
        for (const k of [-1, 1]) box(buildings, steel, bx + k * 3.96, h / 2, bz + 4.26, 0.14, h, 0.22)
        const idx = Math.floor(random() * 8)
        mesh(buildings, new T.PlaneGeometry(4.48, 0.68), boards[idx], bx, 2.94, bz + 4.43)
        for (let i = 0; i < 14; i++) {
          const xx = bx + (i - 6.5) * 0.6
          box(buildings, i % 3 ? awning[idx % 3] : cream, xx, 2.48, bz + 4.86, 0.6, 0.095, 1.42).rotation.x =
            0.19
          box(buildings, i % 3 ? awning[idx % 3] : cream, xx, 2.24, bz + 5.52, 0.6, 0.24, 0.05)
          if (i % 2 === 0) mesh(buildings, bulb, shopLight, xx, 2.2, bz + 5.42)
        }
      }
    }
  }
  // Handrails, lanterns and a jetty at both waterfronts.
  for (const i of [3, 9]) {
    const [, x, z] = sites[i]
    for (let n = 0; n < 23; n++)
      box(buildings, n % 3 ? 0x714635 : 0x8e6249, x, 0.17, z - 4 - n * 0.26, 2.85, 0.19, 0.249)
    for (const k of [-1, 1]) {
      for (let n = 0; n < 6; n++) {
        const xx = x + k * (2 + n * 2)
        cyl(buildings, 0x62412e, xx, 0.56, z - 5, 0.078, 1.14)
        mesh(buildings, bulb, amber, xx, 1.16, z - 5)
      }
      box(buildings, 0x765640, x + k * 7, 1.04, z - 5, 10, 0.12, 0.12)
    }
  }
  // A working counter with tea tins, shelf rails and glasses.
  for (const i of [0, 2, 5, 6, 8]) {
    const [, x, z] = sites[i]
    for (const y of [1.05, 1.77, 2.39]) {
      box(buildings, 0x4b3128, x, y, z - 9.5, 7.9, 0.08, 0.68)
      for (let n = 0; n < 21; n++) {
        const xx = x - 3.65 + n * 0.36
        cyl(
          buildings,
          [0x8e4330, 0xd7b886, 0x468087, 0x76512e][n % 4],
          xx,
          y + 0.21,
          z - 9.34,
          0.137,
          0.36,
          9,
        )
        cyl(buildings, cream, xx, y + 0.41, z - 9.34, 0.143, 0.05, 9)
      }
    }
    if (i === 0) {
      for (let n = 0; n < 9; n++)
        cyl(buildings, 0xf8d099, x - 2 + n * 0.24, 1.075, z - 5, 0.071, 0.23, 10, 0.089)
      for (let n = 0; n < 3; n++) cyl(buildings, 0xc4b3a0, x + 1.38 + n * 0.51, 1.24, z - 5.3, 0.22, 0.58, 20)
    }
    for (let n = -4; n <= 4; n++) {
      const y = 2.37 + n * n * 0.018
      mesh(buildings, bulb, amber, x + n * 0.79, y, z - 4.22)
      cyl(buildings, steel, x + n * 0.79, (3.4 + y) / 2, z - 4.22, 0.014, 3.4 - y, 5)
    }
  }
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wires), cables))
  batch(buildings, true)
  buildings.traverse((a) => {
    if (a.isMesh) a.receiveShadow = a.castShadow = true
  })
  // Coconut palms with tapered, arching fronds and divided leaf margins.
  const palms = group(scene)
  for (let k = 0; k < 40; k++) {
    const x = (k % 5) * 40 - 48,
      z = Math.floor(k / 5) * 24 - 92
    if (
      blocks.some(([a, b, w, d]) => Math.abs(x - a) < w + 0.4 && Math.abs(z - b) < d + 0.4) ||
      Math.abs(z - Math.round(z / 40) * 40) < 5
    )
      continue
    const h = 5 + random() * 3.2
    cyl(palms, 0x72563b, x, h / 2, z, 0.18, h, 9, 0.094)
    for (let j = 0; j < 13; j++) {
      const a = j * 2.399,
        dy = random() * 2,
        vertices = []
      const point = (u, v) => [
        x + Math.cos(a) * 3.2 * u + Math.sin(a) * v,
        h + u * (dy + 1.4) - 3.2 * u * u - Math.abs(v) * 0.9,
        z + Math.sin(a) * 3.2 * u - Math.cos(a) * v,
      ]
      for (let n = 0; n < 15; n++) {
        const u = n / 15,
          v = u + 0.065,
          f = 0.39 * Math.sin(0.1 + u * 2.96)
        for (const s of [-1, 1])
          vertices.push(
            ...point(u, 0),
            ...point(v, 0),
            ...point(v + 0.02, s * f),
            ...point(v + 0.02, s * f),
            ...point(u + 0.04, s * f),
            ...point(u, 0),
          )
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      geo.computeVertexNormals()
      const leaf = mesh(palms, geo, [0x385532, 0x53693a, 0x425a2d][j % 3])
      leaf.material.side = T.DoubleSide
    }
  }
  batch(palms, true)
  const traffic = []
  for (let i = 0; i < 9; i++) {
    const auto = i % 3 === 0,
      dir = i % 2 ? 1 : -1
    const obj = vehicle(scene, auto ? 0x08754f : [0xd4d4ce, 0x414e62, 0xa13f2c, 0x7e868a][i % 4], auto, true)
    const start = ((i * 61 + 36) % 184) - 72
    obj.position.set(start, 0, ((i % 5) - 2) * 40 - dir * 1.78)
    obj.rotation.y = (dir * Math.PI) / 2
    traffic.push({ obj, dir, onX: true, speed: 0, max: 4.8 + random() * 3 })
  }
  function update(dt, t, pos, partner, day, wet) {
    for (const car of traffic) {
      if (car.parked) continue
      const p = car.obj.position
      const yielding = [pos, partner].some(
        (q) => q && Math.abs(q.z - p.z) < 1.85 && (q.x - p.x) * car.dir >= 0 && (q.x - p.x) * car.dir < 7,
      )
      car.speed = T.MathUtils.damp(car.speed, yielding ? 0 : car.max, 5, dt)
      p.x += dt * car.speed * car.dir
      if (p.x > 113) p.x = -78
      if (p.x < -78) p.x = 113
      car.obj.visible = p.distanceTo(pos) < (software ? 36 : 68)
    }
    for (const mat of materials) mat.emissiveIntensity = 0.72 - day * 0.54
    shopLight.color.set(day > 0.6 ? 0xffefd2 : 0xffc179)
    palms.rotation.z = 0.0018 * Math.sin(t * 1.1) * (wet ? 2 : 1)
  }
  async function walls(load) {
    await Promise.all(
      materials.map(async (mat, i) => {
        const map = await load('wall' + i + '.webp')
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 4
        mat.map = mat.emissiveMap = map
        mat.color.set(0xffffff)
        mat.needsUpdate = true
      }),
    )
  }
  return { traffic, update, walls }
}

export function createRadar() {
  const group = document.querySelector('#streets')
  const road = Array.from(
    { length: 5 },
    (_, i) => 'M-70 ' + (i * 40 - 80) + 'h180 ' + (i < 4 ? 'M' + (i * 40 - 40) + ' -102v204' : ''),
  ).join(' ')
  group.innerHTML =
    '<path stroke="#88978e" stroke-width="5" opacity=".72" d="' +
    road +
    '"/>' +
    sites.map(([, x, z]) => '<circle cx="' + x + '" cy="' + z + '" r="1.8" fill="#ffefcf"/>').join('') +
    '<path id="route" fill="none" stroke="#fdbe61" stroke-width="1.7" stroke-dasharray="4 2"/><circle id="destination" fill="#ffbd43" stroke="white" stroke-width="1" r="3"/>'
  const mark = group.querySelector('#destination'),
    route = group.querySelector('#route')
  let lastX, lastZ, lastYaw, previousSite
  return (pos, yaw, site, points = []) => {
    const distance = site ? Math.ceil(Math.hypot(site[1] - pos.x, site[2] - pos.z)) : 0
    if (
      previousSite === site &&
      Math.abs(lastX - pos.x) < 0.07 &&
      Math.abs(lastZ - pos.z) < 0.07 &&
      Math.abs(lastYaw - yaw) < 0.004
    )
      return distance
    lastX = pos.x
    lastZ = pos.z
    lastYaw = yaw
    previousSite = site
    group.setAttribute(
      'transform',
      'rotate(' + (-yaw * 180) / Math.PI + ') translate(' + -pos.x + ' ' + -pos.z + ')',
    )
    if (!site) {
      mark.style.display = 'none'
      route.setAttribute('d', '')
      return 0
    }
    mark.style.display = ''
    const [, x, z] = site,
      dx = x - pos.x,
      dz = z - pos.z,
      d = Math.hypot(dx, dz),
      f = Math.min(1, 45 / Math.max(0.01, d))
    mark.setAttribute('cx', pos.x + dx * f)
    mark.setAttribute('cy', pos.z + dz * f)
    route.setAttribute('d', 'M' + pos.x + ' ' + pos.z + points.map((p) => 'L' + p.x + ' ' + p.z).join(''))
    return Math.ceil(d)
  }
}
