import * as T from 'three'
import { human, group, paint, box, mesh, cyl, batch } from './models'
import { mouth } from './audio'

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
import { sites } from './heart'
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

export async function createSet(host) {
  const cast = await new T.TextureLoader().loadAsync(window.gameFiles?.['cast.webp'] || './cast.webp')
  cast.colorSpace = T.SRGBColorSpace
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  host.prepend(renderer.domElement)
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.023, 32)
  scene.background = new T.Color(0x111d2d)

  const load = async (name) => new T.TextureLoader().loadAsync(window.gameFiles?.[name] || './' + name)
  const [portrait, background] = await Promise.all([load('leads.webp'), load('valley.webp')])
  portrait.userData.leads = leads
  portrait.colorSpace = T.SRGBColorSpace
  const people = {}
  for (const [name, id, color] of [
    ['you', 0, 0x364051],
    ['b', 1, 0xf2d8b6],
    ['k', 3, 0x12405a],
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
    if (name === 'p') actor.scale.multiplyScalar(0.94)
    people[name] = actor
  }
  const outdoor = createValley(people, renderer, lettering)
  Promise.all([load('asphalt.jpg'), load('sky.webp')])
    .then(([road, sky]) => outdoor.surfaces(road, sky))
    .catch(() => {})

  const sky = Array.from(
    { length: 12 },
    (_, i) =>
      art(768, 340, (c) => {
        c.filter = i > 5 ? 'blur(3px)' : 'blur(0.6px)'
        c.drawImage(
          background.image,
          (i % 2) * 768 + 3,
          Math.floor((i % 6) / 2) * 341 + 4,
          762,
          333,
          -6,
          -6,
          780,
          352,
        )
      }).map,
  )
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
  const flower = group(scene, 0.17, 1.28, 0.23)
  cyl(flower, 0x395424, 0, -0.1, 0, 0.004, 0.22)
  for (let i = 0; i < 13; i++)
    mesh(
      flower,
      new T.SphereGeometry(0.027, 9, 7),
      i % 2 ? 0xff9051 : 0xffca33,
      0.022 * Math.cos(i),
      0.023 * Math.sin(i),
      i * 0.002,
    )
  const radio = group(scene, 0.69, 1.17, 0.4)
  box(radio, 0x67301d, 0, 0, 0, 0.45, 0.28, 0.15, 0.018)
  box(radio, 0x221b1b, 0, 0, 0.078, 0.41, 0.24, 0.01)
  box(radio, paint(0xffc254, false), 0.09, 0.048, 0.086, 0.17, 0.062, 0.009)
  for (let i = 0; i < 14; i++) box(radio, 0xb9a386, -0.176 + i * 0.012, 0, 0.09, 0.005, 0.193, 0.006)
  for (let i = 0; i < 2; i++)
    cyl(radio, 0xc4a075, 0.055 + i * 0.07, -0.04, 0.097, 0.027, 0.025, 20).rotation.x = Math.PI / 2
  batch(radio)
  const warm = new T.DirectionalLight(0xffdec0, 2.16)
  warm.position.set(-2, 3, 4)
  const rim = new T.DirectionalLight(0xffb96e, 4.65)
  rim.position.set(3, 2, -4)
  const fill = new T.HemisphereLight(0xcadfff, 0xeca195, 1.32)
  scene.add(warm, rim, fill)
  const cafe = group(scene),
    studio = group(scene),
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
    box(studio, iron, i * 1.38, 1.5, -1.23, 0.055, 3, 0.09)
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
  panel(platform, lettering('MALAIYUR', '#ffcf51', '#141f35'), -0.14, 2.375, -1.906, 1.77, 0.36)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++)
      box(studio, i % 2 ? 0x723c2a : 0x482e27, s * (0.72 + i * 0.085), 1.45, -1.15, 0.071, 3.6, 0.22)
    box(studio, lit, s * 0.75, 1.56, -1.017, 0.018, 2.6, 0.022)
  }
  box(studio, iron, 0, 1.035, 0.403, 3, 0.117, 0.36)
  box(studio, 0x311a23, 0, 1.98, -1.11, 0.79, 0.216, 0.17, 0.018)
  panel(studio, lettering('ON AIR', '#ff7e72', '#52131b'), 0, 1.98, -1.019, 0.766, 0.173)
  for (const s of [-1, 1]) {
    const x = s * 0.22
    cyl(studio, iron, x, 1.11, 0.28, 0.09, 0.034)
    cyl(studio, iron, x, 1.22, 0.28, 0.012, 0.212)
    cyl(studio, iron, x, 1.36, 0.28, 0.037, 0.132, 24)
    for (let i = 0; i < 9; i++) cyl(studio, brass, x, 1.365 + i * 0.008, 0.038, 0.003, 20)
    box(studio, lit, x, 1.337, 0.319, 0.014, 0.008, 0.004)
  }
  for (const set of [cafe, studio, platform]) batch(set)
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
  function take(next, place, wet) {
    walking = false
    info = next
    speaker = info.character
    age = 0
    const broadcast = info.clip === 'a3'
    studio.visible = place === 1 || place === 10
    platform.visible = place === 6 || place === 8
    cafe.visible = radio.visible = place === 0
    umbrella.visible = wet && speaker === 'b'
    flower.visible = info.action === 'flower'
    rain.visible = wet && !studio.visible
    const wide = /^[a-o]1$/.test(info.clip) && !['b1', 'g1', 'm1', 'l1'].includes(info.clip)
    scene.background = sky[sites[place][3] + (wide ? 0 : 6)]
    people.k.userData.cans.visible = studio.visible || place === 5
    info.shoulder = !wide && !studio.visible && !cafe.visible && /^(f2|g2|i2|j2|k2|l2|n2)$/.test(info.clip)
    warm.color.set(wet ? 0xe2ebff : 0xffe6ce)
    rim.color.set(wet ? 0xa8daff : 0xffb276)
    for (const [id, actor] of Object.entries(people)) {
      scene.add(actor)
      actor.visible =
        !broadcast && (id === speaker || (id === 'you' && (wide || info.shoulder) && !studio.visible))
      actor.position.set(0, 0, 0)
    }
    info.wide = wide && !studio.visible
  }
  function frame(now) {
    if (paused && width === innerWidth && height === innerHeight) {
      last = now
      return
    }
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth
      height = innerHeight
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, 1.6, (software ? 860 : 1580) / Math.max(width, height)),
      )
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const dt = paused ? 0 : Math.min(0.085, (now - last) / 1000)
    last = now
    age += dt
    time += dt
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
    if (info.clip === 'a3') {
      const q = Math.min(1, age / 4)
      camera.position.set(0.14 + q * 0.41, 1.48, 0.4 + 1.82 - q * 0.88)
      camera.lookAt(0.68, 1.12, 0.4)
      renderer.render(scene, camera)
      return
    }
    for (const actor of Object.values(people)) {
      if (!actor.visible) continue
      if (actor === people.you && info.shoulder && narrow) {
        actor.position.set(9, 0, 0)
        continue
      }
      const right = actor === people[speaker],
        sign = right ? -1 : 1,
        speaking = actor === people[speaker],
        voice = speaking ? level : 0
      const local = time + (right ? 2 : 0)
      const { pose, head, body, arms, elbows } = actor.userData
      const mood = info.emotion === 'concern' ? 0.92 : soft ? 0.27 : 0
      pose(local, 0, 0, false, voice, false, false, mood)
      if (actor.userData.strands) actor.userData.strands.rotation.x = 0.028 * Math.sin(local * 2.2)
      if (actor.userData.braid) {
        actor.userData.braid.rotation.z = 0.054 * Math.sin(time * 2)
        actor.userData.shawl.rotation.z = 0.018 * Math.sin(time * 2.8)
      }
      if (speaking && info.gaze !== 'Lingesh') head.rotation.y += 0.22 * Math.max(0, 1 - age / 2)
      actor.position.set(-sign * half, 0, 0)
      actor.rotation.y = sign * (wide ? 0.685 : 0.408) + 0.028 * Math.sin(local * 1.37)
      const dip = soft && !speaking ? 0.085 : 0
      head.rotation.x +=
        dip +
        mood * 0.086 * (0.5 + 0.5 * Math.sin(age * 1.5)) +
        (right ? -0.059 : 0.038) +
        Math.sin(local * 2.3) * 0.017
      head.rotation.y += sign * (wide ? 0.095 : 0.054)
      head.rotation.z += sign * (soft ? 0.045 : 0.011)
      body.rotation.x += soft ? 0.03 : 0
      const gesture = speaking && !soft ? 0.192 * Math.sin(Math.min(1, age / 2.3) * Math.PI) : 0
      const index = right ? 0 : 1
      arms[index].rotation.x -= 0.164 + gesture
      elbows[index].rotation.x -= 0.39 + gesture * 3 + voice * 0.12
      elbows[index].rotation.y = sign * -0.25
      if (speaking && umbrella.visible) {
        arms[1].rotation.x = -0.14
        elbows[1].rotation.x = -2.47
        elbows[1].rotation.y = 0.12
      }
      if (speaking && flower.visible) {
        arms[0].rotation.x = -0.26
        elbows[0].rotation.x = -1.72
        flower.position.set(0.06, 1.28, 0.244)
      }
    }
    if (info.shoulder && !narrow) {
      people.you.position.set(-0.491, 0, 0.36)
      people.you.rotation.y = 2.06
    }
    spoon.rotation.z = 0.23 + 0.14 * Math.exp(-age * 2) * Math.sin(age * 19)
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
    const side = 1
    const drift = Math.min(1, age / 5)
    const f = people[speaker].scale.y
    if (wide) {
      const dist = Math.max(2.39, (half * 2 + 0.72) / (0.605 * camera.aspect))
      camera.position.set(0.06 + 0.23 * Math.sin(time * 0.44), 1.64, dist - 0.12 * drift)
      camera.lookAt(0, 1.36 - (narrow ? 0.11 : 0), 0)
    } else if (info.shoulder && !narrow) {
      camera.position.set(-0.89 + 0.075 * drift, 1.59, 1.28)
      camera.lookAt(0.235, 1.38, 0)
    } else {
      const d = (soft ? 1.11 : 1.28) + (narrow ? 0.22 : 0) - drift * 0.068
      camera.position.set(side * (half - 0.24) + Math.sin(time * 0.56) * 0.026, 1.61 * f + 0.052, d)
      camera.lookAt(
        side * (half - (narrow ? 0.006 : 0.084)),
        (narrow ? 1.51 : 1.49) * f - (narrow ? 0.01 : 0),
        0.039,
      )
    }
    renderer.render(scene, camera)
  }
  return {
    take,
    explore(place, state, notify) {
      walking = true
      people.k.userData.cans.visible = true
      outdoor.start(place, state, notify)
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
