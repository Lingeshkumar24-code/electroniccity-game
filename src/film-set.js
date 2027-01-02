import { expose } from './optics'
import { createRide } from './ride'
import { viewport } from './touch'
import { reach } from './anatomy'
import * as T from 'three'
import { human, group, paint, box, mesh, cyl, batch } from './models'
import { mouth, lipRounding } from './audio'

function art(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map: tex })
}
function panel(parent, mat, x, y, z, w, h) {
  return mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z)
}

import leads from './leads.json'
import { drone, roadBike, createImpacts } from './props'
import { createValley } from './valley'
function lettering(text, color, bg) {
  return art(768, 156, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, 768, 156)
    c.fillStyle = color
    c.font = '600 93px "Barlow Condensed",sans-serif'
    c.textAlign = 'center'
    c.fillText(text, 384, 111, 708)
  })
}
function cable(parent, points, color, r) {
  const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)))
  return mesh(parent, new T.TubeGeometry(path, 40, r, 8), color)
}
function dress(actor, id) {
  const { head, body } = actor.userData
  const gold = new T.MeshStandardMaterial({ color: 0xf6bb69, roughness: 0.29, metalness: 0.25 })

  const strands = group(head)
  actor.userData.strands = strands
  const trim = group(body)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = side * (0.08 + 0.0012 * i)
      cable(
        strands,
        [
          [x * 0.56, 0.231, 0.046],
          [x * 0.97, 0.179, 0.027],
          [x, 0.141, 0.019],
          [x + 0.003 * Math.sin(i), 0.104, 0.005],
          [x * 1.06, 0.045, -0.027],
          [x, 0.023, -0.062],
        ],
        i % 4 ? 0x211818 : 0x342727,
        0.005,
      )
      if (id === 3)
        cable(
          strands,
          [
            [x, 0.158, -0.025],
            [x * 1.12, 0.093, -0.04],
            [x * 1.14, 0.026, -0.014],
            [x * 1.28, -0.039, -0.047],
            [x * 1.25, -0.096, -0.02],
            [x * 1.41, -0.18 - 0.035 * Math.sin(i), -0.073],
          ],
          i % 3 ? 0x211919 : 0x352829,
          0.012,
        )
    }
    cable(
      trim,
      [
        [side * 0.081, 0.573, 0.03],
        [side * 0.07, 0.55, 0.077],
        [side * 0.04, 0.53, 0.116],
        [0, 0.521, 0.125],
      ],
      gold,
      0.0023,
    )
    for (let i = 0; i < 10; i++) {
      const y = 0.493 - i * 0.021
      const z = 0.133 + 0.015 * Math.sin(i * 0.36)
      const x = side * (0.024 + 0.003 * (i % 2))
      mesh(trim, new T.SphereGeometry(0.0045, 7, 6), gold, x, y, z)
    }
  }
  batch(trim)
  batch(strands)
  if (id === 1) {
    const braid = group(head, -0.075, 0.066, -0.05)
    actor.userData.braid = braid
    cable(
      braid,
      [
        [0.02, 0.025, -0.015],
        [-0.024, -0.042, 0.008],
        [-0.055, -0.11, 0.115],
        [-0.056, -0.163, 0.215],
        [-0.039, -0.269, 0.24],
        [0.008, -0.404, 0.22],
      ],
      0x211815,
      0.02,
    )
    for (let i = 0; i < 26; i++) {
      const t = i / 25,
        radius = 0.026 - 0.011 * t
      mesh(
        braid,
        new T.SphereGeometry(radius, 12, 9),
        0x201619,
        -0.054 * Math.sin(t * 3.3) + 0.009 * Math.sin(i * 2),
        -0.016 * i,
        0.24 * Math.min(1, Math.max(0, t - 0.12) * 3.1),
      ).scale.y = 1.42
    }
    batch(braid)
    const shawl = group(body)
    actor.userData.shawl = shawl
    const drape = [
      [0.085, 0.53, -0.113],
      [0.156, 0.557, 0.015],
      [0.159, 0.513, 0.101],
      [0.121, 0.391, 0.152],
      [-0.068, 0.165, 0.126],
      [-0.19, 0.012, 0.038],
      [-0.206, -0.266, 0.058],
    ]
    const weave = new T.MeshStandardMaterial({ color: 0xc57666, roughness: 0.83 })
    for (let k = -5; k <= 5; k++)
      cable(
        shawl,
        drape.map(([x, y, z], i) => [
          x + (i < 4 ? k * 0.009 : 0),
          y + (i >= 4 && i < 6 ? k * 0.01 : 0),
          z + 0.003 * Math.cos(k) + (i === 6 ? k * 0.009 : 0),
        ]),
        Math.abs(k) === 5 ? gold : weave,
        k === 5 || k === -5 ? 0.0023 : 0.007,
      )
    batch(shawl)
    for (const side of [-1, 1]) {
      const ear = group(head, 0.087 * side, 0.078, 0.017)
      cyl(ear, gold, 0, -0.011, 0, 0.002, 0.024)
      cyl(ear, gold, 0, -0.026, 0, 0.012, 0.013, 16, 0.004)
      mesh(ear, new T.SphereGeometry(0.0046, 12, 10), 0xfffae0, 0, -0.036, 0)
    }
  }
  if (id === 3) {
    const cans = group(head)
    actor.userData.cans = cans
    for (const side of [-1, 1]) {
      const ear = group(cans, side * 0.099, 0.112, -0.006)
      cyl(ear, 0x171820, 0, 0, 0, 0.05, 0.034, 26).rotation.z = Math.PI / 2
      cyl(ear, gold, side * 0.018, 0, 0, 0.036, 0.005, 24).rotation.z = Math.PI / 2
    }
    cable(
      cans,
      [
        [-0.108, 0.135, 0],
        [-0.099, 0.236, 0],
        [0, 0.28, 0],
        [0.099, 0.236, 0],
        [0.108, 0.135, 0],
      ],
      0x27202b,
      0.012,
    )
  }
}

export async function createSet(host, prefs) {
  const cast = await new T.TextureLoader().loadAsync(window.gameFiles?.['cast.webp'] || './cast.webp')
  cast.colorSpace = T.SRGBColorSpace
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  host.prepend(renderer.domElement)
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.filmQuality = software && prefs.quality === 1 ? 0 : prefs.quality
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.023, 32)
  scene.background = new T.Color(0x111d2d)

  const load = async (name) => new T.TextureLoader().loadAsync(window.gameFiles?.[name] || './' + name)
  const [portrait, background, years, city] = await Promise.all([
    load('leads.webp'),
    load('valley.webp'),
    load('years.webp'),
    load('bengaluru.webp'),
  ])
  portrait.userData.leads = leads
  portrait.colorSpace = T.SRGBColorSpace
  const people = {}
  for (const [name, id, color] of [
    ['you', 0, 0x484854],
    ['b', 1, 0xf2d8b6],
    ['k', 3, 0x12405a],
    ['ar', 2, 0x7b3840],
    ['v', 2, 0x304b4e],
    ['j', 0, 0x6a4c3a],
    ['d', 1, 0xbb7d52],
    ['n', 3, 0x497967],
    ['m', 2, 0xcd9059],
    ['r', 2, 0x43506f],
    ['s', 1, 0x9b3836],
    ['a', 0, 0x416845],
    ['p', 3, 0x825b76],
    ['me', 3, 0x8d5345],
  ]) {
    const lead = name === 'b' || name === 'k'
    const actor = human(scene, lead ? portrait : cast, id, color, true)
    if (lead) dress(actor, id)
    if (name === 'you') {
      const body = actor.userData.body
      cable(
        body,
        [
          [-0.081, 0.583, 0.006],
          [-0.081, 0.57, 0.06],
          [-0.073, 0.54, 0.122],
          [-0.041, 0.49, 0.15],
          [0, 0.467, 0.155],
          [0.041, 0.49, 0.15],
          [0.073, 0.54, 0.122],
          [0.081, 0.57, 0.06],
          [0.081, 0.583, 0.006],
        ],
        new T.MeshStandardMaterial({ color: 0xf1d995, roughness: 0.23, metalness: 0.36 }),
        0.002,
      )
      const wrist = actor.userData.elbows[0].userData.roll[2]
      cyl(wrist, 0x15191e, 0, -0.237, 0, 0.039, 0.036, 24)
      cyl(wrist, 0xb4ad96, -0.037, -0.237, 0, 0.023, 0.007, 24).rotation.z = Math.PI / 2
      cyl(wrist, 0x12151a, -0.042, -0.237, 0, 0.02, 0.004, 24).rotation.z = Math.PI / 2
    }
    if (name === 'ar' || name === 'b') {
      const phone = group(actor.userData.head, 0.116, 0.059, 0.022)
      box(phone, 0x191b22, 0, 0, 0, 0.014, 0.147, 0.073, 0.005)
      box(phone, 0x777a81, 0.007, 0.034, -0.013, 0.004, 0.045, 0.029)
      for (const dy of [0.024, 0.043])
        cyl(phone, 0x141617, 0.009, dy, -0.013, 0.007, 0.004, 12).rotation.z = Math.PI / 2
      phone.rotation.x = -0.35
      actor.userData.phone = phone
      phone.visible = false
    }
    if (name === 'p') actor.scale.multiplyScalar(0.94)
    if (actor.userData.cans) actor.userData.cans.visible = false
    people[name] = actor
  }
  const outdoor = createValley(people, renderer, lettering, software)
  outdoor.walls(load).catch(() => {})
  Promise.all([load('asphalt.jpg'), load('sky.webp')])
    .then(([road, sky]) => outdoor.surfaces(road, sky))
    .catch(() => {})

  const frames = []
  function backdrop(i) {
    return (frames[i] ??= art(768, 340, (c) => {
      c.filter = i >= 18 ? 'blur(2.5px)' : 'blur(.45px)'
      c.drawImage(
        i % 18 >= 12 ? city.image : i % 18 >= 6 ? years.image : background.image,
        (i % 2) * 768 + 3,
        Math.floor((i % 6) / 2) * 341 + 4,
        762,
        333,
        -6,
        -6,
        780,
        352,
      )
    }).map)
  }
  const umbrella = group(scene, 0.585, 1.84, 0.113)
  mesh(
    umbrella,
    new T.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, 1.36),
    new T.MeshStandardMaterial({ color: 0xa13431, side: T.DoubleSide }),
  ).scale.y = 0.45
  cyl(umbrella, 0x745234, 0, -0.18, 0, 0.009, 1.05)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    cable(
      umbrella,
      [
        [0, 0.34, 0],
        [0.51 * Math.cos(a), 0.25, 0.51 * Math.sin(a)],
        [0.7 * Math.cos(a), 0.07, 0.7 * Math.sin(a)],
      ],
      0xf7c077,
      0.004,
    )
  }
  batch(umbrella)
  const warm = new T.DirectionalLight(0xffdec0, 2.16)
  warm.position.set(-2, 3, 4)
  const rim = new T.DirectionalLight(0xffb96e, 4.65)
  rim.position.set(3, 2, -4)
  const fill = new T.HemisphereLight(0xcadfff, 0xeca195, 1.32)
  scene.add(warm, rim, fill)
  const cafe = group(scene),
    platform = group(scene)
  const iron = 0x213340,
    brass = 0xa47042,
    lit = paint(0xffdd95, false)
  const bulb = new T.SphereGeometry(0.033, 12, 9)
  for (let i = -8; i <= 8; i++) {
    const y = 2.22 - 0.47 * Math.cos(i * 0.55)
    mesh(cafe, bulb, lit, i * 0.372, y, -1.75)
    cyl(cafe, brass, i * 0.372, y + 0.044, -1.75, 0.014, 0.045)
  }
  cable(
    cafe,
    Array.from({ length: 17 }, (_, i) => [(i - 8) * 0.372, 2.29 - 0.47 * Math.cos((i - 8) * 0.55), -1.75]),
    iron,
    0.007,
  )
  for (let i = -2; i <= 2; i++) {
    box(cafe, iron, i * 1.77, 1.5, -2.35, 0.07, 3, 0.07)
    box(platform, iron, i * 1.91 + 0.82, 1.5, -2.1, 0.13, 3, 0.13)
  }
  for (const set of [cafe, platform]) {
    for (let i = 0; i < 4; i++) box(set, iron, 0, 0.49 + i * 0.18, -1.1, 8, 0.025, 0.024)
    box(set, brass, 0, 1.1, -1.1, 8, 0.05, 0.051)
  }
  box(cafe, 0x744028, 0, 0.973, 0.405, 2.86, 0.08, 0.45, 0.033)
  const spoon = group(cafe, -0.25, 1.08, 0.365)
  cyl(spoon, 0xbebdb5, 0, 0.054, 0, 0.003, 0.15, 10)
  mesh(spoon, new T.SphereGeometry(0.011, 14, 12), 0xbebdb5, 0, 0.13, 0).scale.set(1, 1.52, 0.32)
  for (const side of [-1, 1]) {
    const x = side * 0.28
    cyl(cafe, 0xe2cdb6, x, 1.023, 0.36, 0.087, 0.014, 32)
    cyl(cafe, 0xdecdb1, x, 1.088, 0.36, 0.045, 0.116, 32, 0.063)
    cyl(cafe, 0x632f16, x, 1.147, 0.36, 0.057, 0.002, 32)
    mesh(cafe, new T.TorusGeometry(0.025, 0.006, 8, 24), 0xe8d8bb, x + side * 0.062, 1.094, 0.36)
  }
  box(cafe, iron, 0, 1.048, 0.336, 0.095, 0.069, 0.14, 0.016)
  box(cafe, paint(0xff5544, false), 0, 1.068, 0.408, 0.03, 0.007, 0.003)
  box(platform, 0x141f35, 0, 2.38, -2, 7, 0.44, 0.17)
  box(platform, lit, 0, 2.147, -1.92, 7, 0.02, 0.05)
  panel(platform, lettering('ALLIANCE UNIVERSITY', '#ffcf51', '#141f35'), -0.14, 2.375, -1.906, 1.77, 0.36)
  for (const set of [cafe, platform]) batch(set)
  const stone = group(scene)
  const gem = mesh(
    stone,
    new T.OctahedronGeometry(0.095, 0),
    new T.MeshStandardMaterial({
      color: 0x72ecff,
      emissive: 0x1185b4,
      flatShading: true,
      metalness: 0.45,
      roughness: 0.29,
    }),
  )
  gem.scale.y = 1.56
  const aura = new T.PointLight(0x6befff, 1.1, 1.53)
  stone.add(aura)
  const ring = mesh(stone, new T.TorusGeometry(0.145, 0.003, 6, 46), paint(0x83ebff, false))
  const cup = group(scene)
  cyl(cup, 0xf4e1c5, 0, 0, 0, 0.041, 0.106, 24, 0.065)
  mesh(cup, new T.TorusGeometry(0.032, 0.007, 8, 18), 0xf4e1c5, 0.056, 0, 0)
  cyl(cup, 0x572f18, 0, 0.051, 0, 0.059, 0.003, 24)
  const bike = roadBike(scene)
  const bots = [drone(scene), drone(scene), drone(scene)]
  const volley = createImpacts(scene)
  const flash = new T.PointLight(0xff8a30, 0, 9)
  flash.position.set(-1, 2, 1)
  scene.add(flash)
  const lightTrail = group(scene)
  for (let i = 0; i < 26; i++) {
    const b = mesh(
      lightTrail,
      new T.SphereGeometry(0.02 + (i % 4) * 0.013, 8, 8),
      paint(i % 2 ? 0xf6ce93 : 0x8bb9d1, false),
      (i % 2 ? 1 : -1) * (1.5 + (i % 4)),
      1.1 + (i % 6) * 0.31,
      -i * 0.39,
    )
  }
  const tear = []
  for (const id of ['you', 'k']) {
    const drop = mesh(
      people[id].userData.head,
      new T.SphereGeometry(0.0025, 10, 8),
      new T.MeshStandardMaterial({ color: 0xfff6ed, roughness: 0.08, transparent: true, opacity: 0.54 }),
      0.038,
      0.111,
      0.08,
    )
    drop.scale.y = 1.85
    tear.push(drop)
  }
  const rainGeo = new T.BufferGeometry(),
    drops = new Float32Array(600 * 6)
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = Math.random() * 8 - 4
    drops[i + 1] = Math.random() * 4
    drops[i + 2] = -Math.random() * 2 - 0.54
  }
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xaddef9, transparent: true, opacity: 0.23, depthWrite: false }),
  )
  rain.frustumCulled = false
  scene.add(rain)

  let info,
    speaker,
    age = 0,
    time = 0,
    last = 0,
    paused = false,
    width,
    height,
    walking = false
  let ultra = false,
    action = null
  function take(next) {
    walking = false
    action = null
    flash.intensity = 0
    info = next
    volley.clear()
    speaker = info.character
    age = 0
    const { chapter: c, line, clip, wet } = info
    const backgroundIndex =
      c === 8 && speaker === 'ar' ? 17 : [12, 6, 7, 13, 8, 9, 14, 3, 8, 10, 11, 6, 17, 15, 6, 16, 17][c]
    info.embrace = [11, 52, 57].includes(clip)
    info.rescue = clip === 70 || clip === 71
    info.touch = [36, 67, 78, 79, 80].includes(clip)
    info.ride = clip === 23 || clip === 45
    info.prayer = c === 9 && clip <= 34
    info.pair =
      c === 8 || (c === 16 && line < 2)
        ? ['ar', 'b']
        : c < 4 || c === 10 || c === 11 || (c === 14 && line < 2)
          ? ['you', 'ar']
          : ['you', 'k']
    info.wide =
      (line === 0 && c !== 8) ||
      info.touch ||
      info.rescue ||
      info.embrace ||
      info.ride ||
      [4, 21, 27, 36, 38, 43, 54, 62, 65, 66].includes(clip)
    info.shoulder = c !== 15 && !info.wide && [13, 19, 24, 34, 46, 55, 60, 74, 75, 77].includes(clip)
    scene.background = backdrop(backgroundIndex + (info.wide ? 0 : 18))
    cafe.visible = (c === 0 || c === 12 || c === 16) && !info.ride
    platform.visible = c === 15
    umbrella.visible = c === 15
    umbrella.position.set(-0.08, 1.84, 0.16)
    stone.visible = c === 1 || c === 11 || clip === 54
    stone.position.set(0, 1.28, 0.19)
    cup.visible = clip === 11
    rain.visible = wet && c !== 4
    warm.color.set([1, 10, 11, 14].includes(c) ? 0xb1dfff : 0xffe1c4)
    rim.color.set(wet ? 0x71bfee : 0xffb276)
    fill.intensity = info.emotion === 'concern' ? 1.28 : 1.45
    lightTrail.visible = bike.visible = info.ride
    bike.position.set(0, 0.01, 0)
    for (const [id, actor] of Object.entries(people)) {
      if (actor.parent !== scene) scene.add(actor)
      if (actor.userData.phone) actor.userData.phone.visible = c === 8
      actor.visible = info.pair.includes(id) && (id === speaker || info.wide || info.shoulder || c === 15)
      actor.position.set(0, 0, 0)
    }
    for (const b of bots) b.visible = c === 10 && info.wide
    tear[0].visible = clip === 52 || clip === 51
    tear[1].visible = [11, 55, 57, 60, 76, 78, 81].includes(clip)
    if (c === 16 && line >= 2) {
      people.ar.visible = people.b.visible = true
      people.ar.position.set(-1.31, 0, -1.73)
      people.b.position.set(-0.71, 0, -1.66)
    }
    if (c === 0 && line === 0) {
      let n = 0
      for (const id of ['v', 'r', 's', 'a', 'me', 'd', 'n', 'p', 'j']) {
        const actor = people[id]
        actor.visible = true
        actor.position.set((n - 4) * 0.59 + (n < 4 ? -0.32 : 0.32), 0, -1.56 - 0.29 * (n % 2))
        n++
      }
    }
  }
  function combat(onHit) {
    walking = false
    for (const item of [cafe, platform, umbrella, stone, cup, lightTrail, bike]) item.visible = false
    rain.visible = true
    volley.clear()
    action = { onHit, health: 3, remaining: 3, cool: 0, clock: 0 }
    for (const actor of Object.values(people)) actor.visible = false
    for (const b of bots) b.visible = true
    scene.background = backdrop(11)
  }
  function fire(x, y) {
    if (!action || !action.remaining || !action.health || action.cool > 0) return
    const ray = new T.Raycaster()
    const rect = renderer.domElement.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2),
      camera,
    )
    let hit = null,
      min = 1
    for (const bot of bots) {
      if (!bot.visible) continue
      const d = ray.ray.distanceToPoint(bot.position)
      if (d < 0.76 && d < min) {
        min = d
        hit = bot
      }
    }
    action.cool = 0.18
    flash.intensity = 6
    if (hit) {
      volley.burst(hit.position)
      hit.visible = false
      action.remaining--
    }
    action.onHit(action.remaining, action.health, !!hit)
  }
  let journey, driveFrame
  // Adapt only the internal pixel count during sustained load. Keep the
  // current geometry, shading, animations, UI resolution and explicit 4K.
  let scale = 1,
    slow = 0,
    fast = 0
  function adapt(elapsed) {
    if (ultra || paused || document.hidden || elapsed <= 0) return
    slow = elapsed > 1 / 30 ? slow + 1 : Math.max(0, slow - 1)
    fast = elapsed < 1 / 50 ? fast + 1 : 0
    if (slow < 18 && fast < 140) return
    const next = T.MathUtils.clamp(scale + (slow >= 18 ? -0.1 : 0.05), 0.75, 1)
    slow = fast = 0
    if (Math.abs(next - scale) > 0.01) {
      scale = next
      width = 0
    }
  }
  function frame(now) {
    const [vw, vh] = viewport()
    if (paused && width === vw && height === vh) {
      last = now
      return
    }
    if (width === vw && height === vh) adapt((now - last) / 1000)
    if (width !== vw || height !== vh) {
      width = vw
      height = vh
      renderer.setPixelRatio(
        ultra
          ? Math.min(3840 / Math.max(width, height), 2160 / Math.min(width, height))
          : scale * Math.min(devicePixelRatio, 1.85, (software ? 800 : 2048) / Math.max(width, height)),
      )
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const elapsed = Math.max(0, (now - last) / 1000)
    const dt = paused ? 0 : Math.min(0.085, elapsed)
    last = now
    age += paused ? 0 : Math.min(0.45, elapsed)
    time += dt
    if (driveFrame) {
      const tick = paused ? 0 : Math.min(0.18, elapsed)
      const talk = driveFrame(tick)
      if (driveFrame) journey.frame(tick, time, width / height, talk)
      return
    }
    if (walking) {
      outdoor.frame(dt, time, width / height)
      return
    }
    if (!info) return
    const aspect = width / height,
      bg = scene.background
    bg.repeat.set(Math.min(1, aspect / 2.26), Math.min(1, 2.26 / aspect))
    bg.offset.set((1 - bg.repeat.x) / 2, (1 - bg.repeat.y) / 2)
    const narrow = camera.aspect < 0.82
    const wide = info.wide,
      soft = info.intensity > 0.62,
      half = 0.374,
      level = mouth()
    if (rain.visible) {
      for (let i = 0; i < drops.length; i += 6) {
        drops[i + 1] -= dt * 3.5
        if (drops[i + 1] < 0) drops[i + 1] += 4
        drops[i + 3] = drops[i] - 0.013
        drops[i + 4] = drops[i + 1] + 0.117
        drops[i + 5] = drops[i + 2]
      }
      rainGeo.attributes.position.needsUpdate = true
    }
    flash.intensity = Math.max(0, flash.intensity - dt * 16)
    if (!action && info.chapter === 10 && info.rescue && age < 0.46) flash.intensity = 1.12 * (1 - age / 0.46)
    if (info.chapter === 2 && age < 0.45) flash.intensity = 3 * (0.5 + 0.5 * Math.sin(age * 35))
    if (action) {
      camera.position.set(0, 1.56, 5.65)
      camera.lookAt(0, 1.56, 0)
      action.clock += dt
      action.cool = Math.max(0, action.cool - dt)
      if (action.clock > 6.2 && action.remaining > 0 && action.health > 0) {
        action.clock = 0
        action.health--
        flash.intensity = 8
        action.onHit(action.remaining, action.health, false)
      }
    }
    bots.forEach((bot, j) => {
      bot.userData.spin(time)
      bot.position.set(
        (j - 1) * (action ? Math.min(2.42, aspect * 1.02) : 1.5) + 0.21 * Math.sin(time * 2 + j),
        action ? 1.51 + 0.66 * Math.sin(time * 1.7 + j * 2) : 1.89 + 0.36 * Math.cos(time * 2 + j),
        action ? -1.75 + action.clock * 0.23 : -3,
      )
      bot.rotation.z = 0.16 * Math.sin(j + time * 1.9)
      bot.scale.setScalar(action && narrow ? 0.51 : 1)
    })
    if (action || info.chapter === 10) {
      const target = bots.find((bot) => bot.visible)
      if (target && action && action.clock > 5.6 && action.health > 0)
        volley.shot(target.position, new T.Vector3(0, 1.3, 4.9), (action.clock - 5.6) / 0.6)
      if (target && info.rescue && !action) {
        const phase = (age + 0.48) % 1.68
        const end = new T.Vector3(-0.73, 0.81, 0.17)
        if (phase < 0.38) volley.shot(target.position, end, phase / 0.38)
        if (phase >= 0.38 && phase - 0.38 < dt) volley.burst(end)
      }
      volley.frame(dt)
    }
    if (action) {
      renderer.render(scene, camera)
      return
    }
    const [left, rightId] = info.pair
    const smooth = (t) => T.MathUtils.smoothstep(t, 0, 1)
    const embrace = info.embrace ? smooth((age - 0.34) / 1.43) : 0
    const answer = info.clip === 71 ? smooth((age - 0.45) / 1.5) : 0
    const shift = info.clip === 11 ? 0.81 * (1 - smooth(age / 1.35)) : 0
    gem.rotation.y = time * 1.67
    ring.rotation.set(time * 0.72, time * 0.9, 0.31)
    stone.position.y = 1.27 + 0.036 * Math.sin(time * 2)
    cup.position.set(0.85 - 0.23 * Math.min(1, age), 1.31 - 3.9 * age * age, 0.42)
    cup.rotation.z = age * 5
    tear.forEach((d, i) => {
      const f = smooth((age - 0.65) / 2.25)
      d.position.set(i ? 0.042 : 0.048, 0.113 - 0.046 * f, 0.081 - 0.01 * f)
    })
    bike.rotation.y = -0.79
    bike.rotation.z = 0.026 * Math.sin(time * 1.6)
    bike.userData.roll(dt * 6)
    lightTrail.position.z = (time * 5) % 3
    for (const [id, actor] of Object.entries(people)) {
      if (!actor.visible) continue
      const extra = !info.pair.includes(id)
      if (extra) {
        actor.userData.pose(time + actor.position.x, 0, 0, false)
        actor.rotation.y =
          (Math.sin(actor.position.x * 4) > 0 ? 1 : -1) * 1.13 + 0.07 * Math.sin(time + actor.position.x)
        continue
      }
      if (id !== speaker && info.shoulder && narrow) {
        actor.position.x = 10
        continue
      }
      const right = id === rightId,
        sign = right ? -1 : 1,
        speaking = actor === people[speaker],
        voice = speaking ? level : 0
      const local = time + (right ? 2 : 0)
      const { pose, head, body, arms, elbows } = actor.userData
      const flirt = [17, 19, 20, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 62, 65, 67, 68, 69, 81].includes(
        info.clip,
      )
      const mood = flirt ? -0.63 : info.tension ? 0.62 : info.emotion === 'concern' ? 0.92 : soft ? 0.27 : 0
      actor.userData.anger = info.tension * (speaking ? 0.93 : 0.23)
      actor.userData.round = lipRounding()
      actor.userData.gaze = sign * (info.gaze !== 'Leo' && age < 1.1 ? -0.78 : 0.55)
      const approach = right && info.clip === 11 ? 1 - smooth(age / 1.45) : 0
      pose(local, age * 8.4, approach, false, voice, info.ride, info.ride && !right, mood)
      if (info.ride) {
        actor.position.set(0, right ? 0.415 : 0.38, right ? -0.52 : -0.095).applyQuaternion(bike.quaternion)
        actor.rotation.y = bike.rotation.y
        body.rotation.x = right ? 0.12 : 0.2
        for (const i of [0, 1]) {
          actor.userData.legs[i].rotation.set(-1.09, (i ? 1 : -1) * 0.24, (i ? 1 : -1) * 0.25)
          actor.userData.knees[i].rotation.x = 1.87
          actor.userData.feet[i].rotation.x = -0.79
          arms[i].rotation.x = right ? -0.49 : -0.98
          elbows[i].rotation.x = right ? -0.98 : -0.53
        }
        if (!right)
          for (let i = 0; i < 2; i++) {
            reach(
              actor,
              i,
              new T.Vector3((i ? 1 : -1) * 0.3, 1.04, 0.36).applyQuaternion(bike.quaternion),
              0.96,
            )
          }
        continue
      }
      if (actor.userData.strands) actor.userData.strands.rotation.x = 0.028 * Math.sin(local * 2.2)
      if (actor.userData.braid) {
        actor.userData.braid.rotation.z = 0.054 * Math.sin(time * 2)
        actor.userData.shawl.rotation.z = 0.018 * Math.sin(time * 2.8)
      }
      if (speaking && info.gaze !== 'Leo') head.rotation.y += 0.22 * Math.max(0, 1 - age / 2)
      const gap = info.clip === 57 ? 0.173 : 0.151
      const closeness = [27, 36, 62].includes(info.clip) ? 0.42 : embrace
      actor.position.set(
        -sign * (half + (right ? shift : 0) - (half - gap) * closeness),
        0,
        sign * 0.048 * embrace,
      )
      actor.rotation.y = sign * (wide ? 0.685 : 0.408) + 0.028 * Math.sin(local * 1.37)
      const dip = soft && !speaking ? 0.085 : 0
      head.rotation.x +=
        dip +
        mood * 0.086 * (0.5 + 0.5 * Math.sin(age * 1.5)) +
        (right ? -0.059 : 0.038) +
        Math.sin(local * 2.3) * 0.017
      head.rotation.y += sign * (wide ? 0.124 : 0.034)
      head.rotation.x += speaking ? 0.042 * voice + 0.029 * Math.sin(local * 4.2) : Math.sin(age * 3) * 0.033
      body.rotation.z += sign * 0.014 * Math.sin(local * 2.7)
      head.rotation.z += sign * (soft ? 0.045 : 0.011)
      body.rotation.x += soft ? 0.03 : 0
      const gesture = speaking && !soft ? 0.192 * Math.sin(Math.min(1, age / 2.3) * Math.PI) : 0
      const index = right ? 0 : 1
      arms[index].rotation.x -= 0.164 + gesture
      elbows[index].rotation.x -= 0.39 + gesture * 3 + voice * 0.12
      elbows[index].rotation.y = sign * -0.25
      if (flirt) {
        head.rotation.z += sign * (0.046 + 0.025 * Math.sin(age * 2))
        if ([26, 69, 81].includes(info.clip))
          head.rotation.x += 0.105 * Math.sin(Math.min(1, age / 1.6) * Math.PI)
      }
      if (info.tension) {
        const beat = Math.sin(Math.min(1, age / 2.8) * Math.PI) * info.tension
        head.rotation.y += sign * 0.081 * Math.sin(age * 6) * beat
        body.rotation.x += beat * (speaking ? 0.107 : -0.054)
        if (speaking) {
          arms[index].rotation.x -= beat * 0.5
          elbows[index].rotation.x -= beat * 1.2
          elbows[index].rotation.y += sign * 0.47
          actor.userData.grips[index](0.052)
        }
        if (info.clip === 76 && age > 1.4) {
          head.rotation.x += smooth((age - 1.4) / 1.1) * 0.18
          head.rotation.y -= sign * 0.3 * smooth((age - 1.4) / 1.1)
        }
      }
      if (info.rescue) {
        const crouch = right ? 0.47 - 0.43 * answer : 0.21 - 0.19 * answer
        actor.position.y = -crouch
        body.rotation.x += crouch * 0.69
        head.rotation.x += right ? -0.42 * (1 - answer) : 0.18 * (1 - answer)
        arms[1 - index].rotation.x = 0.43 - answer * 0.43
        const y = 0.865 + answer * 0.304
        reach(
          actor,
          index,
          new T.Vector3(sign * -0.015, y, 0.22 + (right ? 0.016 : -0.016)),
          info.clip === 71 ? 0.65 : 0.24,
          info.clip === 70 && !right ? smooth(age / 1.23) : 1,
        )
      }
      if (info.embrace) {
        actor.rotation.y = sign * (0.85 + 0.71 * embrace)
        body.rotation.x += 0.095 * embrace
        head.rotation.x += embrace * (right ? -0.055 : info.clip === 57 ? 0.31 : 0.12)
        head.rotation.y += embrace * (right ? 0.38 : 0.18)
        for (let j = 0; j < 2; j++) {
          const front = (j === 0 ? 1 : -1) * sign
          const around = new T.Vector3(
            sign * (info.clip === 57 ? 0.316 : 0.29),
            right ? 1.087 : 1.279,
            front * 0.219 - sign * 0.037,
          )
          reach(actor, j, around, 0.21, embrace, 1)
        }
      }
      if (info.prayer)
        for (const j of [0, 1]) {
          arms[j].rotation.x = -0.51
          arms[j].rotation.z = (j ? 1 : -1) * -0.27
          elbows[j].rotation.set(-1.94, 0, (j ? 1 : -1) * -0.38)
        }
      if (info.prayer) actor.userData.grips.forEach((grip) => grip(0.02))
      if (info.chapter === 8) {
        actor.userData.grips[1](0.54)
        head.rotation.y *= 0.2
        head.rotation.z = -0.075
        arms[1].rotation.set(-1.68, 0, -0.04)
        elbows[1].rotation.set(-2.44, 0, -0.115)
      }
      if (id === left && umbrella.visible) {
        arms[1].rotation.x = -0.14
        elbows[1].rotation.x = -2.47
        elbows[1].rotation.y = 0.12
        actor.userData.grips[1](0.93)
        const grip = elbows[1].localToWorld(new T.Vector3(0, -0.315, 0.012))
        umbrella.position.set(grip.x, 1.84, grip.z)
      }
      if (info.touch) {
        const taps = info.clip !== 36 && info.clip !== 79
        const tapping =
          right && taps
            ? Math.exp(-(((age - 1.12) / 0.115) ** 2)) + Math.exp(-(((age - 1.58) / 0.115) ** 2))
            : 0
        const offset = right ? 0.034 + (taps ? 0.056 * (1 - tapping) : 0) : 0
        const handY = 1.139 + offset + 0.006 * Math.sin(time * 1.17)
        const join = info.clip === 79 ? 1 : smooth(age / 0.78)
        const nearHand = info.clip === 80 && !right ? 0 : index
        reach(
          actor,
          nearHand,
          new T.Vector3(sign * 0.013, handY, 0.244),
          right ? 0.1 + 0.11 * tapping : 0.13,
          join,
          0,
          true,
        )
        head.rotation.x += 0.18 * join * (1 - smooth((age - 1.93) / 1.23))
      }
    }
    const side = speaker === left ? -1 : 1
    if (info.shoulder && !narrow) {
      people[side === 1 ? left : rightId].position.set(-side * 0.491, 0, 0.36)
      people[side === 1 ? left : rightId].rotation.y = side * 2.06
    }
    spoon.rotation.z = 0.23 + 0.14 * Math.exp(-age * 2) * Math.sin(age * 19)
    const drift = Math.min(1, age / 5)
    const f = people[speaker].scale.y
    if (info.rescue) {
      const shake = Math.exp(-age * 2) * 0.05 * Math.sin(age * 21)
      camera.position.set(0.18 + shake, 1.02 + answer * 0.41, narrow ? 3.7 : 2.57)
      camera.lookAt(0, 1.13 + answer * 0.24, 0)
      camera.rotateZ(shake + 0.048 * (1 - answer))
    } else if (info.touch) {
      const close =
        ([67, 78, 80].includes(info.clip) ? 1 : 0) *
        smooth((age - 0.34) / 0.56) *
        (1 - smooth((age - 1.85) / 1.13))
      camera.position.set(0.062, 1.62, T.MathUtils.lerp(narrow ? 4.54 : 2.4, narrow ? 1.68 : 1.07, close))
      camera.lookAt(0, T.MathUtils.lerp(1.365, 1.159, close), 0.18)
    } else if (info.ride) {
      camera.position.set(0.45 + Math.sin(time * 0.61) * 0.32, 1.49, narrow ? 4.9 : 3.46)
      camera.lookAt(0, 1.11, 0)
    } else if (info.embrace) {
      camera.position.set(
        0.11 * Math.sin(time * 0.55),
        1.54,
        (narrow ? 3.36 : 2.66) + shift * 0.83 - 0.86 * embrace,
      )
      camera.lookAt(shift * 0.38, 1.37, 0)
    } else if (info.clip === 66) {
      camera.position.set(0, 1.47, 3.1)
      camera.lookAt(0, 1.24 + smooth(age / 4) * 2.15, 0)
    } else if (wide) {
      const dist = Math.max(info.clip === 0 ? 2.75 : 2.39, (half * 2 + 0.72) / (0.605 * camera.aspect))
      camera.position.set(0.06 + 0.23 * Math.sin(time * 0.44), 1.64, dist - 0.12 * drift)
      camera.lookAt(0, 1.36 - (narrow ? 0.11 : 0), 0)
    } else if (info.shoulder && !narrow) {
      camera.position.set(side * (-0.89 + 0.075 * drift), 1.59, 1.28)
      camera.lookAt(side * 0.235, 1.38, 0)
    } else {
      const d =
        (soft ? 1.11 : 1.28) - (info.clip === 76 ? 0.095 * drift : 0) + (narrow ? 0.22 : 0) - drift * 0.068
      camera.position.set(side * (half - 0.24) + Math.sin(time * 0.56) * 0.026, 1.61 * f + 0.052, d)
      camera.lookAt(
        side * (half - (narrow ? 0.006 : 0.084)),
        (narrow ? 1.51 : 1.49) * f + (speaker === 'you' ? 0.033 : 0) - (narrow ? 0.01 : 0),
        0.039,
      )
    }
    expose(
      renderer,
      scene,
      camera,
      info.touch ? camera.position.z - 0.18 : camera.position.z - 0.05,
      0,
      info.chapter === 10 ? 0xe9f5ff : 0xfffaf4,
    )
  }
  return {
    get journey() {
      return (journey ??= createRide(renderer, people, (name) =>
        new T.TextureLoader().load(window.gameFiles?.[name] || './' + name),
      ))
    },
    ride(index, onFrame) {
      walking = false
      action = null
      this.journey.start(index)
      driveFrame = onFrame
      last = performance.now()
    },
    endRide() {
      driveFrame = null
      journey?.stop()
    },
    take,
    combat,
    fire,
    quality(flag) {
      renderer.filmQuality = software && prefs.quality === 1 ? 0 : prefs.quality
      scale = 1
      slow = fast = 0
      ultra = flag
      width = 0
    },
    cancelFight() {
      action = null
    },
    explore(place, state, notify, travel) {
      walking = true
      action = null
      people.ar.userData.phone.visible = people.b.userData.phone.visible = false
      people.k.userData.cans.visible = false
      outdoor.start(place, state, notify, travel)
    },
    outdoor,
    play() {
      paused = false
      last = performance.now()
      renderer.setAnimationLoop(frame)
    },
    pause(value) {
      paused = value
    },
    stop() {
      renderer.setAnimationLoop(null)
    },
  }
}
