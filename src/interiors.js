import * as T from 'three'
import { group, box, paint, mesh, cyl, batch, human } from './models'

export const activities = {
  1: {
    name: 'Infosys',
    zone: 'Engineering floor',
    verb: 'Start shift',
    task: 'Review the transit app',
    questions: [
      [
        'The departure screen shows old data. What should you check first?',
        ['Read the last sync time', 'Change the font size'],
        0,
        'The screen last synced at 08:05, before today’s timetable changed.',
      ],
      [
        'The sync is fixed. How do you check it safely?',
        ['Deploy straight away', 'Run a test with today’s schedule'],
        1,
        'The new departures now match the timetable.',
      ],
      [
        'One tester still sees the old times. What should you do?',
        ['Refresh the cached timetable', 'Delete their account'],
        0,
        'The update passed review. Your team shipped the fix.',
      ],
    ],
  },
  5: {
    name: 'Alliance University',
    zone: 'Design studio',
    verb: 'Study',
    task: 'Urban photography',
    questions: [
      [
        'The rain looks blurry. Which shutter speed will freeze the drops?',
        ['1/15 second', '1/1000 second'],
        1,
        'A short exposure freezes motion.',
      ],
      [
        'You want the street behind a portrait to look soft. Choose an aperture.',
        ['f/1.8', 'f/16'],
        0,
        'A wider aperture gives you a shallower depth of field.',
      ],
      [
        'The sun has set. Which support lets you expose the lights for two seconds?',
        ['A tripod', 'Handheld at arm’s length'],
        0,
        'A tripod keeps the buildings sharp while the cars leave light trails.',
      ],
    ],
  },
}
function graphic(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return new T.MeshBasicMaterial({ map: tex })
}
function panel(parent, m, x, y, z, w, h, angle = 0) {
  const a = mesh(parent, new T.PlaneGeometry(w, h), m, x, y, z)
  a.rotation.y = angle
  return a
}
function board(office) {
  return graphic(1024, 512, (c, w, h) => {
    c.fillStyle = office ? '#0b263c' : '#18433d'
    c.fillRect(0, 0, w, h)
    c.fillStyle = office ? '#61d7f4' : '#ffcc76'
    c.font = '600 37px Barlow'
    c.fillText(office ? 'Infosys    /    Electronic City' : 'ALLIANCE    /    Design studio', 50, 71)
    c.fillStyle = 'white'
    c.font = '600 64px Barlow'
    c.fillText(office ? 'Transit systems' : 'Urban photography', 50, 164)
    c.font = '500 30px Barlow'
    c.fillStyle = '#bbe0ea'
    c.fillText(
      office ? 'DEPARTURES     /     SERVICE STATUS' : 'EXPOSURE     /     LIGHT AND MOTION',
      52,
      227,
    )
    if (office) {
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i === 10 ? '#fdaa51' : '#56ccd5'
        c.fillRect(56 + i * 56, 450, 33, -(60 + Math.sin(i * 0.9) * 36 + i * 4))
      }
    } else
      for (let i = 0; i < 3; i++) {
        const x = 180 + i * 323
        c.strokeStyle = '#f5e5c0'
        c.beginPath()
        c.arc(x, 350, 65, 0, 2 * Math.PI)
        c.stroke()
        c.fillStyle = '#efcf95'
        c.beginPath()
        c.arc(x, 350, 53 - i * 21, 0, 2 * Math.PI)
        c.fill()
        c.fillText(['f / 1.8', 'f / 5.6', 'f / 16'][i], x - 40, 470)
      }
  })
}
function floorLight(office) {
  const light = graphic(960, 1024, (c, w, h) => {
    c.fillStyle = office ? '#d9e1e8' : '#f0ddc7'
    c.fillRect(0, 0, w, h)
    const edge = c.createLinearGradient(0, 0, w, 0)
    edge.addColorStop(0, '#15192355')
    edge.addColorStop(0.1, '#ffffff14')
    edge.addColorStop(0.7, '#14263433')
    edge.addColorStop(1, '#141b29a1')
    c.fillStyle = edge
    c.fillRect(0, 0, w, h)
    // Project the light from the west windows across the aisle.
    c.save()
    c.transform(1, 0.21, 0, 1, 0, 0)
    c.filter = 'blur(6px)'
    c.fillStyle = office ? '#d4ebff91' : '#fff1c89e'
    for (let i = -2; i <= 2; i++)
      for (const side of [-1, 1]) c.fillRect(15, 512 + i * 192 + side * 46 - 42, 349, 85)
    c.restore()
    c.filter = 'blur(17px)'
    c.fillStyle = '#11141d8f'
    for (let row = 0; row < 3; row++)
      for (let col = -2; col <= 2; col++) {
        const x = 480 + col * 2.68 * 64,
          z = 512 + (2.2 - row * 3.25) * 64
        c.fillRect(x - 70, z - 31, 147, 75)
        c.fillRect(x - 20, z + 38, 45, 48)
        c.fillRect(x - 60, z - 18, 9, 52)
        c.fillRect(x + 56, z - 18, 9, 52)
      }
  })
  light.premultipliedAlpha = true
  light.blending = T.MultiplyBlending
  light.transparent = true
  light.depthWrite = false
  return light
}
function surface(wood) {
  const mat = graphic(512, 512, (c) => {
    c.fillStyle = wood ? '#bd8758' : '#686c70'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 5500; j++) {
      c.fillStyle = j % 2 ? '#2c1d1120' : '#ffffef16'
      c.fillRect(Math.random() * 512, Math.random() * 512, wood ? 90 : 4, 1)
    }
    c.fillStyle = '#151d2536'
    for (let j = 0; j < 512; j += wood ? 64 : 128) {
      c.fillRect(0, j, 512, 2)
      if (!wood) c.fillRect(j, 0, 2, 512)
    }
  })
  mat.map.wrapS = mat.map.wrapT = T.RepeatWrapping
  mat.map.repeat.set(4, 4)
  return new T.MeshStandardMaterial({ map: mat.map, roughness: 0.68 })
}
export function room(index, cast, view) {
  const scene = new T.Scene(),
    office = index === 1,
    actors = [],
    fixtures = group(scene),
    blocks = []
  const wood = surface(true),
    floor = surface(false),
    steel = 0x34383c,
    white = 0xe6dfd1,
    light = paint(0xfff8d9, false),
    accent = office ? 0x126b91 : 0x814429
  const display = board(office)
  const wall = office ? 0xeee9d8 : 0xe3ceb4
  function solid(x, z, sx, sz) {
    blocks.push({ x, z, w: sx / 2, d: sz / 2 })
  }
  scene.background = new T.Color(0xebe3d7)
  scene.add(new T.HemisphereLight(office ? 0xe6f2ff : 0xfff8f2, 0xe5c7a8, 1.24))
  const fill = new T.PointLight(office ? 0xd7eaff : 0xffdcac, 48, 12)
  fill.position.set(-2.7, 3.6, 1.95)
  scene.add(fill)
  const key = new T.DirectionalLight(office ? 0xe9f6ff : 0xffedd0, 1.57)
  key.position.set(-5, 6, 4)
  scene.add(key)
  box(fixtures, office ? floor : wood, 0, -0.09, 0, 15, 0.18, 16)
  panel(fixtures, floorLight(office), 0, 0.003, 0, 15, 16).rotation.x = -Math.PI / 2
  box(fixtures, office ? 0xbac8d1 : white, 0, 4.65, 0, 15, 0.2, 16)
  for (const s of [-1, 1]) {
    box(fixtures, wall, 0, 2.25, 8 * s, 15, 4.55, 0.14)
    box(fixtures, wall, 7.5 * s, 2.25, 0, 0.13, 4.55, 16)
    box(fixtures, steel, s * 7.39, 0.1, 0, 0.09, 0.2, 16)
    box(fixtures, steel, 0, 0.1, 7.89 * s, 15, 0.2, 0.09)
  }
  for (let i = -3; i <= 3; i++) {
    box(fixtures, 0xcccec9, i * 2, 4.53, 0, 0.035, 0.055, 16)
    box(fixtures, 0xcccec9, 0, 4.53, i * 2, 15, 0.055, 0.035)
  }
  for (const x of [-4, 0, 4])
    for (const z of [-5, -1, 3, 6]) {
      box(fixtures, steel, x, 4.34, z, 2.54, 0.077, 0.262)
      box(fixtures, light, x, 4.283, z, 2.48, 0.055, 0.225)
    }
  const windows = new T.MeshBasicMaterial({ map: view, color: 0xe8f2ff })
  for (let j = -6; j < 7; j += 3) {
    panel(fixtures, windows, -7.402, 2.32, j, 2.92, 3.59, Math.PI / 2)
    box(fixtures, steel, -7.36, 2.32, j, 0.06, 3.58, 0.056)
    box(fixtures, steel, -7.36, 2.92, j, 0.07, 0.072, 3)
    box(fixtures, white, -7.29, 0.53, j, 0.36, 0.084, 3)
  }
  for (let z = -6; z <= 6; z += 3) {
    if (office) {
      panel(fixtures, windows, 7.4, 2.28, z, 2.94, 3.92, -Math.PI / 2)
      box(fixtures, steel, 7.32, 2.52, z, 0.14, 0.083, 3)
      box(fixtures, steel, 7.32, 2.28, z - 1.46, 0.14, 3.93, 0.083)
      for (let i = 0; i < 4; i++) {
        box(fixtures, 0x7391a5, 7.06, 0.508, z - 1.14 + 0.76 * i, 0.69, 1.016, 0.73)
        for (let k = 0; k < 3; k++) {
          box(fixtures, 0xc6d2d8, 6.713, 0.18 + k * 0.326, z - 1.14 + 0.76 * i, 0.05, 0.308, 0.714)
          box(fixtures, steel, 6.676, 0.26 + k * 0.326, z - 1.14 + 0.76 * i, 0.038, 0.038, 0.23)
        }
      }
      continue
    }
    box(fixtures, wood, 7.1, 1.42, z, 0.63, 2.8, 2.9)
    for (let y = 0; y < 5; y++) {
      box(fixtures, 0x443934, 6.74, 0.27 + y * 0.51, z, 0.1, 0.07, 2.88)
      for (let k = 0; k < 18; k++)
        box(
          fixtures,
          [0x9d592d, 0x336367, 0xd8c8b0, 0xa93f39, 0x263446][(y * 3 + k * 7) % 5],
          6.768,
          0.49 + y * 0.51,
          z - 1.23 + k * 0.14,
          0.18,
          0.32 + 0.052 * Math.sin(k),
          0.115,
        )
    }
  }
  if (office) {
    box(fixtures, 0x164669, 0, 2.27, -7.87, 14.96, 4.51, 0.14)
    for (let side of [-1, 1]) {
      box(fixtures, paint(0x99edff, false), side * 3.33, 2.36, -7.75, 0.047, 4.54, 0.064)
      const label = graphic(512, 256, (c) => {
        c.fillStyle = '#163f60'
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = '#def5ff'
        c.font = '100px Georgia'
        c.fillText('Infosys', 92, 150)
      })
      panel(fixtures, label, side * 5.42, 2.59, -7.76, 3.4, 1.7)
    }
  } else for (let x = -6; x <= 6; x += 0.22) box(fixtures, wood, x, 2.27, -7.87, 0.155, 4.48, 0.14)
  box(fixtures, steel, 0, 2.42, -7.68, 6.36, 3.22, 0.25)
  panel(fixtures, display, 0, 2.42, -7.54, 6.21, 3.1)
  box(fixtures, wood, 0, 1.48, 7.82, 2.55, 2.96, 0.22)
  panel(
    fixtures,
    graphic(512, 128, (c) => {
      c.fillStyle = '#137865'
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = '#fff'
      c.font = '600 68px Barlow'
      c.fillText('EXIT   →', 130, 87)
    }),
    0,
    3.24,
    7.71,
    1.68,
    0.42,
    Math.PI,
  )
  for (const side of [-1, 1]) {
    box(fixtures, office ? steel : 0x402b22, 1.28 * side, 1.48, 7.68, 0.09, 2.96, 0.07)
    box(fixtures, 0x315565, 0.655 * side, 1.878, 7.685, 0.978, 1.65, 0.042)
    box(fixtures, steel, 0.087 * side, 1.32, 7.61, 0.037, 0.636, 0.072)
  }
  box(fixtures, steel, 0, 1.48, 7.68, 0.035, 2.96, 0.07)
  const keyboard = graphic(512, 160, (c, w, h) => {
    c.fillStyle = '#232428'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 16; k++) {
        if (j === 4 && k > 3 && k < 10) continue
        c.fillStyle = '#484a4e'
        c.fillRect(k * 32 + 2, j * 32 + 2, j === 4 && k === 3 ? 218 : 26, 25)
        c.fillStyle = '#bec6c4'
        c.fillRect(k * 32 + 6, j * 32 + 8, 6, 2)
      }
  })
  const deskTop = office ? white : wood
  const note = graphic(512, 384, (c) => {
    c.fillStyle = '#fef7e3'
    c.fillRect(0, 0, 512, 384)
    c.fillStyle = '#a79b8b'
    for (let i = 1; i < 19; i++) c.fillRect(20, i * 20, 469, 1)
    c.fillRect(255, 0, 4, 384)
  })
  for (let row = 0; row < 3; row++)
    for (const col of [-2, -1, 0, 1, 2]) {
      const x = col * 2.68,
        z = 2.2 - row * 3.25,
        main = !row && !col
      box(fixtures, deskTop, x, 0.766, z, 2.08, 0.086, 0.96)
      for (const s of [-1, 1]) {
        box(fixtures, steel, x + s * 0.93, 0.37, z, 0.082, 0.74, 0.84)
        if (!office)
          for (const dz of [-0.206, 0.206])
            cyl(fixtures, steel, x + s * 0.245, 0.217, z + 0.89 + dz, 0.024, 0.434)
      }
      const leather = main ? 0xfbb42c : accent
      box(fixtures, leather, x, 0.446, z + 0.89, 0.582, 0.099, 0.54, 0.046)
      box(fixtures, leather, x, 0.78, z + 1.16, 0.559, 0.59, 0.082, 0.04).rotation.x = 0.085
      if (office) {
        cyl(fixtures, steel, x, 0.242, z + 0.89, 0.052, 0.392)
        for (let a = 0; a < 5; a++) {
          const angle = a * Math.PI * 0.4
          box(
            fixtures,
            steel,
            x + Math.sin(angle) * 0.127,
            0.081,
            z + 0.89 + Math.cos(angle) * 0.127,
            0.048,
            0.052,
            0.312,
          ).rotation.y = angle
          cyl(
            fixtures,
            steel,
            x + Math.sin(angle) * 0.28,
            0.043,
            z + 0.89 + Math.cos(angle) * 0.28,
            0.04,
            0.056,
            9,
          ).rotation.z = Math.PI / 2
        }
        for (let side of [-1, 1]) {
          box(fixtures, steel, x + 0.297 * side, 0.56, z + 0.95, 0.05, 0.23, 0.05)
          box(fixtures, steel, x + 0.297 * side, 0.679, z + 0.938, 0.065, 0.033, 0.33)
        }
        box(fixtures, steel, x, 0.726, z + 1.225, 0.112, 0.509, 0.042)
        box(fixtures, leather, x, 1.107, z + 1.201, 0.36, 0.123, 0.096, 0.041)
      }
      solid(x, z + 0.4, 2.1, 1.68)
      if (office) {
        box(fixtures, steel, x, 0.95, z - 0.13, 0.071, 0.34, 0.061)
        box(fixtures, steel, x, 1.27, z - 0.16, 0.86, 0.487, 0.06)
        panel(fixtures, display, x, 1.27, z - 0.125, 0.824, 0.45)
        box(fixtures, steel, x, 0.824, z + 0.307, 0.51, 0.024, 0.163)
        panel(fixtures, keyboard, x, 0.839, z + 0.307, 0.507, 0.159).rotation.x = -Math.PI / 2
        box(fixtures, steel, x + 0.36, 0.827, z + 0.3, 0.074, 0.038, 0.13, 0.017)
        box(fixtures, accent, x, 0.982, z - 0.431, 2.04, 0.43, 0.044)
      } else {
        panel(fixtures, note, x, 0.816, z + 0.1, 0.59, 0.42).rotation.x = -Math.PI / 2
        box(fixtures, 0x1e3542, x + 0.22, 0.823, z + 0.16, 0.012, 0.014, 0.175).rotation.y = -0.25
      }
      cyl(fixtures, white, x + 0.71, 0.898, z, 0.067, 0.18)
      cyl(fixtures, 0x503c29, x + 0.71, 0.99, z, 0.059, 0.004)
      if (!main && Math.abs((row + col) % 2) === 1) {
        const actor = human(
          scene,
          cast,
          (row + 2 * col + 6) % 4,
          [0x62364d, 0x1b5760, 0x847458, 0x274372][(row - col + 4) % 4],
        )
        actor.rotation.y = Math.PI
        actor.position.set(x, 0.02, z + 0.87)
        actors.push(actor)
      }
    }
  for (const x of [-5.4, 5.4]) {
    cyl(fixtures, white, x, 0.35, -6.92, 0.31, 0.7, 16, 0.42)
    for (let j = 0; j < 23; j++) {
      const node = group(fixtures, x, 0.55, -6.92)
      node.rotation.y = j * 2.4
      const leaf = mesh(node, new T.SphereGeometry(1, 7, 8), j % 2 ? 0x437241 : 0x345634, 0, 0.61, 0.28)
      leaf.scale.set(0.133, 0.91, 0.038)
      leaf.rotation.x = 0.33 + j * 0.018
    }
  }
  batch(fixtures)
  return { scene, blocks, actors, office, index, desk: { x: 0, z: 3.82 }, ...activities[index] }
}
