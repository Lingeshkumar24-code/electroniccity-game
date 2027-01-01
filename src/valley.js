import * as T from 'three'
import { sites, placeAt, cast } from './heart'
import { box, cyl, mesh, paint, group, batch } from './models'
import { footfall, ambience, festival } from './audio'

export function createValley(people, renderer, lettering) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.035, 270)
  const ground = group(scene),
    sky = new T.Color(),
    sun = new T.DirectionalLight(0xffdbab, 2),
    fill = new T.HemisphereLight(0xdaf3ff, 0xc89a87, 1.2)
  scene.add(fill, sun)
  scene.background = sky
  scene.fog = new T.FogExp2(0xabc2ca, 0.015)
  const light = paint(0xffcf86, false),
    metal = 0x28333b
  const glow = mesh(
    scene,
    new T.SphereGeometry(6, 20, 12),
    new T.MeshBasicMaterial({ color: 0xffdb97, fog: false }),
  )
  let seed = 311
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  box(ground, 0x52714c, 10, -0.21, 0, 320, 0.3, 280)
  for (let i = 0; i < 42; i++) {
    const a = (i * Math.PI) / 21
    const hill = mesh(
      ground,
      new T.SphereGeometry(1, 13, 10),
      i % 2 ? 0x385548 : 0x45576a,
      160 * Math.cos(a),
      -10,
      160 * Math.sin(a),
    )
    hill.scale.set(33 + random() * 47, 25 + random() * 63, 32 + random() * 22)
  }
  const lanes = [0, 1].map(() => new T.MeshStandardMaterial({ color: 0x41474a }))
  function surfaces(road, clouds) {
    for (const [i, material] of lanes.entries()) {
      const texture = road.clone()
      texture.colorSpace = T.SRGBColorSpace
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.repeat.set(i ? 1 : 24, i ? 24 : 1)
      texture.anisotropy = 4
      texture.needsUpdate = true
      material.map = texture
      material.color.set(0xc9d0d1)
      material.needsUpdate = true
    }
    clouds.colorSpace = T.SRGBColorSpace
    clouds.mapping = T.EquirectangularReflectionMapping
    clouds.needsUpdate = true
    scene.background = clouds
  }
  for (let i = -2; i <= 2; i++) {
    box(ground, lanes[0], 20, -0.029, 40 * i, 180, 0.05, 7)
    if (i !== -2) box(ground, lanes[1], 40 * i, -0.032, 0, 7, 0.05, 204)
    for (let j = -25; j < 26; j++) {
      if (Math.abs(j) % 10 < 2 || Math.abs(j) % 10 === 9) continue
      if (j >= -17) box(ground, 0xeadeaf, j * 4, 0.003, i * 40, 1.8, 0.01, 0.09)
      if (i !== -2) box(ground, 0xeadeaf, i * 40, 0.004, j * 4, 0.09, 0.01, 1.8)
    }
  }
  const blocks = []
  const water = new T.MeshStandardMaterial({ color: 0x297887, roughness: 0.21 })
  const wheel = group(scene, 45, 8, -53)
  mesh(wheel, new T.TorusGeometry(7, 0.126, 6, 60), light)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    box(wheel, 0xc63b28, 0, 0, 0, 0.08, 14, 0.08).rotation.z = a
    box(wheel, i % 2 ? light : 0xf25334, 7 * Math.sin(a), 7 * Math.cos(a), 0, 1, 0.92, 1)
  }
  batch(wheel)
  for (const [i, [name, x, z]] of sites.entries()) {
    const m = [0x85402c, 0x204f60, 0xb85026, 0x5b3331][i % 4]
    const stall = [0, 2, 5, 6, 8].includes(i)
    const open = [3, 4, 9, 15].includes(i)
    const h = [1, 11, 14].includes(i) ? 10 : 3.55
    const w = i === 8 ? 22 : stall ? 8 : 11
    if (!open) {
      blocks.push([x, z - 8, w / 2 + 0.25, 3.2])
      if (!stall) {
        box(ground, i % 2 ? 0xdeb886 : 0xe5c89d, x, h / 2, z - 8, w, h, 5.8)
        for (let j = 0; j < h - 2; j += 3)
          for (let k = -2; k <= 2; k++) {
            box(ground, metal, x + k * 2, 1.63 + j, z - 5, 1.63, 1.85, 0.23)
            box(ground, random() < 0.43 ? light : 0x35515b, x + k * 2, 1.63 + j, z - 4.86, 1.41, 1.65, 0.06)
            box(ground, metal, x + k * 2, 1.63 + j, z - 4.81, 0.075, 1.65, 0.03)
          }
        box(ground, m, x, 1.2, z - 4.76, 1.7, 2.5, 0.22)
      } else {
        box(ground, 0x845142, x, 0.47, z - 5.3, w, 0.96, 1.1)
        for (let j = -1; j <= 1; j++) box(ground, metal, x + (w / 2 - 0.1) * j, 1.7, z - 5, 0.12, 3.4, 0.12)
        box(ground, 0xa8724d, x, 1.54, z - 9.9, w, 3.1, 0.22)
        for (let j = -6; j <= 6; j++)
          mesh(
            ground,
            new T.SphereGeometry(i === 2 ? 0.33 : 0.125, 10, 7),
            i === 2 ? [0xf76f32, 0xf4cc50, 0xf97895][(j + 6) % 3] : light,
            x + j * 0.53,
            i === 2 ? 1.19 : 2.52,
            z - 5.12,
          )
      }
      for (const side of [-1, 1])
        box(ground, m, x, h + 0.28, z - 8 + side * 1.76, w + 0.62, 0.3, 4.14).rotation.x = side * 0.29
      if (i === 12)
        for (let j = 0; j < 9; j++)
          box(
            ground,
            j % 2 ? 0xe5a353 : 0x9e4622,
            x,
            4.55 + j * 0.79,
            z - 8,
            6 - j * 0.58,
            0.76,
            5 - j * 0.47,
          )
      if (i === 1) {
        cyl(ground, metal, x, 15, z - 8, 0.12, 10)
        mesh(ground, new T.SphereGeometry(0.45), light, x, 20, z - 8)
      }
      if (i === 14)
        for (let j = 0; j < 5; j++) box(ground, 0x657080, x + j * 6, 8 + j * 2, z - 19, 5, 16 + j * 4, 7)
    } else if (i === 3 || i === 9) {
      box(ground, water, x, -0.055, z - 16, 29, 0.09, 21)
      blocks.push([x, z - 16, 14.5, 10.5])
      for (let j = 0; j < 65; j++)
        box(
          ground,
          0x74acaa,
          x + random() * 26 - 13,
          0.002,
          z - 6 - random() * 20,
          random() * 2,
          0.016,
          0.041,
        )
    }
    const sx = open ? x - 3.8 : x,
      sy = open ? 2.1 : 2.81
    box(ground, metal, sx, sy, z - 3.74, 4.96, 1.06, 0.17)
    if (open) cyl(ground, metal, sx, 1, z - 3.79, 0.07, 2)
    mesh(
      ground,
      new T.PlaneGeometry(4.8, 0.95),
      lettering(name.toUpperCase(), '#ffdd99', '#192f36'),
      sx,
      sy,
      z - 3.64,
    )
    cyl(ground, metal, x + 4.2, 2.3, z + 4.23, 0.063, 4.7)
    mesh(ground, new T.SphereGeometry(0.26), light, x + 4.2, 4.69, z + 4.23)
  }
  for (let i = 0; i < 300; i++) {
    const x = random() * 190 - 75,
      z = random() * 206 - 103
    if (
      Math.abs(x - Math.round(x / 40) * 40) < 8 ||
      Math.abs(z - Math.round(z / 40) * 40) < 6 ||
      blocks.some(([a, b, w, d]) => Math.abs(a - x) < w + 1 && Math.abs(b - z) < d + 1)
    )
      continue
    const h = 3 + random() * 5
    cyl(ground, 0x55382a, x, h * 0.4, z, 0.19, h * 0.86, 7, 0.09)
    for (let j = 0; j < 3; j++)
      mesh(
        ground,
        new T.IcosahedronGeometry(h * 0.26, 1),
        [0x2b5131, 0x436736, 0x5b7635][j],
        x + Math.sin(j * 3) * 1.3,
        h * 0.76 + j * 0.62,
        z + Math.cos(j * 3),
      )
  }
  // Warm bulbs and pennants on the approach to the village fair.
  for (let j = -1; j <= 1; j++) {
    const z = -39 + j * 5
    for (let i = 0; i <= 24; i++) {
      const y = 5.2 + 0.8 * Math.cos(i / 3.82)
      mesh(ground, new T.SphereGeometry(0.109, 8, 6), light, 31 + i * 0.75, y, z)
      if (i % 2 === 0)
        cyl(ground, [0xbc2540, 0xefb448, 0x247579][i % 3], 31 + i * 0.75, y - 0.32, z, 0.015, 0.52, 3, 0.25)
    }
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) cyl(ground, metal, 40 + 9 * i, 3, -39 + 5 * j, 0.073, 6)
  // Train coaches beyond the platform.
  for (let j = -1; j <= 1; j++) {
    const x = 40 + j * 11.6
    box(ground, 0x28537a, x, 1.8, 25, 11.3, 3.1, 3.7)
    box(ground, 0x9fbbc6, x, 3.44, 25, 11.32, 0.26, 3.7)
    box(ground, 0xfdf0b1, x, 1.25, 26.9, 11.3, 0.16, 0.12)
    for (let i = -4; i <= 4; i++) box(ground, light, x + i * 1.15, 2.3, 26.9, 0.81, 0.88, 0.12)
    blocks.push([x, 25, 5.85, 2.05])
  }
  for (let j = 0; j < 3; j++) box(ground, metal, 40, 0.07, 25 + j - 1, 60, 0.15, 0.15)
  batch(ground)
  const coords = new Float32Array(2400 * 6)
  for (let i = 0; i < coords.length; i += 6) {
    coords[i + 3] = coords[i] = random() * 32 - 16
    coords[i + 4] = (coords[i + 1] = random() * 14) + 0.23
    coords[i + 5] = coords[i + 2] = random() * 32 - 16
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(coords, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xb4d5e8, transparent: true, opacity: 0.38 }),
  )
  scene.add(rain)
  const stool = group(scene)
  cyl(stool, 0x845334, 0, 0.4, 0, 0.29, 0.11, 18)
  for (const k of [-1, 1]) for (const j of [-1, 1]) cyl(stool, metal, k * 0.145, 0.18, j * 0.145, 0.036, 0.36)
  batch(stool)
  const lantern = new T.PointLight(0xffbe73, 0, 12, 1.5)
  scene.add(lantern)
  const keys = new Set(),
    hero = people.you
  const shadows = {}
  for (const id in people) {
    const shadow = mesh(
      scene,
      new T.CircleGeometry(0.47, 18),
      new T.MeshBasicMaterial({ color: 0x151011, transparent: true, opacity: 0.35 }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadows[id] = shadow
  }
  let state,
    notify,
    yaw = 0,
    stride = 0,
    amount = 0,
    first = false,
    place,
    wet,
    stamp = '',
    sit = false
  function start(i, s, update) {
    state = s
    notify = update
    keys.clear()
    yaw = 0
    place = -1
    stamp = ''
    sit = false
    amount = 0
    for (const actor of Object.values(people)) {
      scene.add(actor)
      actor.visible = true
    }
    hero.position.set(sites[i][1], 0, sites[i][2] + 2)
    hero.rotation.y = Math.PI
  }
  function frame(dt, t, aspect) {
    const pos = hero.position
    state.hour += dt / 22
    if (state.hour >= 24) {
      state.hour -= 24
      state.day++
    }
    const hour = state.hour
    const a = ((hour - 6) * Math.PI) / 12,
      day = T.MathUtils.clamp(Math.sin(a) * 1.6 + 0.34, 0, 1)
    const run = keys.has('shift'),
      turn = Number(keys.has('d')) - Number(keys.has('a'))
    yaw += turn * dt * 1.85
    const walk = Number(keys.has('w')) - Number(keys.has('s'))
    if (walk) sit = false
    amount = T.MathUtils.lerp(amount, Math.abs(walk), 1 - Math.exp(-dt * 12))
    const step = dt * (run ? 6 : 2.85) * walk
    const x = T.MathUtils.clamp(pos.x + step * Math.sin(yaw), -62, 99),
      z = T.MathUtils.clamp(pos.z - step * Math.cos(yaw), -96, 98)
    if (!blocks.some(([a, b, w, d]) => Math.abs(a - x) < w && Math.abs(b - z) < d)) pos.set(x, 0, z)
    const prev = stride
    stride += amount * dt * (run ? 12 : 8)
    if (Math.floor(prev / Math.PI) !== Math.floor(stride / Math.PI)) footfall(run)
    hero.rotation.y = Math.PI - yaw
    hero.visible = !first
    stool.visible = sit
    stool.position.copy(pos)
    hero.userData.pose(t, stride, amount, run, 0, sit)
    let best = Infinity,
      near = '',
      dist = 5,
      idx = 0
    sites.forEach(([, x, z], i) => {
      const d = Math.hypot(pos.x - x, pos.z - z)
      if (d < best) {
        best = d
        idx = i
      }
    })
    const storm = idx === 15 || Math.floor(hour + state.day * 3) % 5 === 1
    if (idx !== place || storm !== wet) {
      for (const lane of lanes) lane.roughness = storm ? 0.29 : 0.84
      wet = storm
      place = idx
      ambience(wet ? 1 : 0, null)
      festival(idx === 5)
    }
    let n = 0
    for (const [id, actor] of Object.entries(people)) {
      if (actor !== hero) {
        const site = placeAt(id, hour),
          [, x, z] = sites[site]
        const phase = t * 0.63 + n++ * 2.39,
          vel = Math.cos(phase)
        actor.position.set(x + Math.sin(phase) * 1.55 + (n % 2 ? 0.65 : -0.65), 0, z - 1.8 + n * 0.16)
        const d = pos.distanceTo(actor.position)
        if (d < dist) {
          near = id
          dist = d
        }
        actor.visible = d < 42
        if (actor.visible) {
          actor.rotation.y =
            d < 4 ? Math.atan2(pos.x - actor.position.x, pos.z - actor.position.z) : Math.atan(vel * 6)
          actor.userData.pose(t + n, t * 5, d < 4 ? 0 : Math.abs(vel) * 0.65, false)
        }
      }
      shadows[id].position.copy(actor.position)
      shadows[id].position.y = 0.018
      shadows[id].visible = actor.visible
    }
    const key = [place, wet, Math.floor(hour * 12), near, first, sit, best < 6].join()
    if (key !== stamp) {
      stamp = key
      notify(place, near, wet, first, sit, best)
    }
    lantern.position.set(sites[place][1] + 1, 3, sites[place][2] - 2)
    lantern.intensity = 18 * (1 - day) + 2
    wheel.rotation.z = t * 0.17
    rain.visible = wet
    rain.position.set(pos.x, (-t * 7) % 5, pos.z)
    const lightLevel = day * (wet ? 0.6 : 1)
    sky
      .set(0x17243f)
      .lerp(new T.Color(0xffba85), Math.max(0, 1 - Math.abs(day - 0.38) * 2.5))
      .lerp(new T.Color(wet ? 0x869496 : 0xaed8ed), lightLevel)
    scene.backgroundIntensity = 0.065 + lightLevel * 0.91
    scene.backgroundRotation.y = t * 0.004
    scene.fog.color.copy(sky)
    scene.fog.density = wet ? 0.026 : 0.012
    fill.intensity = 1.18 + lightLevel * 0.78
    sun.intensity = 0.52 + lightLevel * 1.6
    sun.position.set(-Math.cos(a), Math.abs(Math.sin(a)), day > 0 ? -0.4 : 0.5)
    glow.position.copy(sun.position).multiplyScalar(118).add(pos)
    glow.visible = !wet && day > 0
    // Pull the following camera forward when a facade is between it and Lingesh.
    let distance = 0
    if (!first)
      for (let q = 0.1; q <= 4.11; q += 0.1) {
        const cx = pos.x - Math.sin(yaw) * q,
          cz = pos.z + Math.cos(yaw) * q
        if (blocks.some(([a, b, w, d]) => Math.abs(cx - a) < w + 0.22 && Math.abs(cz - b) < d + 0.22)) break
        distance = q
      }
    const close = distance < 0.68
    if (close) {
      hero.visible = false
      shadows.you.visible = false
    }
    const h = sit ? 1.2 : 1.65
    camera.position.set(
      pos.x - Math.sin(yaw) * distance,
      h + (close ? 0 : 0.8),
      pos.z + Math.cos(yaw) * distance,
    )
    camera.lookAt(pos.x + Math.sin(yaw) * 3, h - (close ? 0.08 : 0.64), pos.z - Math.cos(yaw) * 3)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  return {
    surfaces,
    start,
    frame,
    keys,
    turn: (dx) => (yaw += dx * 0.006),
    view: () => (first = !first),
    sit: () => (sit = !sit),
  }
}
