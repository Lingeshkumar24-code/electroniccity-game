import { expose } from './optics'
import * as T from 'three'
import { batch, box, cyl, mesh, group } from './models'
import { viewport } from './touch'

const size = 2.65
const image = (name) => new T.TextureLoader().load(window.gameFiles?.[name] || './' + name)
function surface(kind) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  let seed = 19
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  if (kind === 'floor') {
    c.fillStyle = '#160e0b'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8; i++)
      for (let j = -1; j < 2; j++) {
        const start = j * 512 + ((i * 194) % 512)
        c.fillStyle = 'hsl(24,32%,' + (20 + random() * 12) + '%)'
        c.fillRect(64 * i, start, 63, 510)
        for (let a = 0; a < 360; a++) {
          c.fillStyle = random() < 0.48 ? '#08050618' : '#dfae8810'
          c.fillRect(64 * i + random() * 62, start + random() * 512, 0.6 + random() * 2, 12 + random() * 110)
        }
        for (const dx of [5, 56]) {
          c.fillStyle = '#211918'
          c.fillRect(64 * i + dx, start + 5, 3, 3)
        }
      }
  } else if (kind === 'rug') {
    c.fillStyle = '#692321'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    for (let i = -7; i <= 7; i++)
      for (let j = -7; j <= 7; j++) {
        c.save()
        c.translate(i * 35, j * 35)
        c.rotate(Math.PI / 4)
        c.strokeStyle = '#e5b57873'
        c.lineWidth = 3
        c.strokeRect(-9, -9, 18, 18)
        c.restore()
      }
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = i === 1 ? '#221e24' : '#c19e63'
      c.lineWidth = i === 1 ? 16 : 5
      c.strokeRect(-240 + i * 13, -255, 480 - i * 26, 510)
    }
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      c.strokeStyle = '#daa957a1'
      c.lineWidth = 5
      c.strokeRect(-65, -65, 130, 130)
    }
  } else {
    c.fillStyle = '#c3b8a7'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i <= 8; i++)
      for (let j = -1; j <= 4; j++) {
        c.save()
        c.translate(i * 64, j * 128 + (i % 2) * 64)
        c.fillStyle = '#5d554992'
        c.strokeStyle = '#5c52476b'
        for (const sign of [-1, 1]) {
          c.scale(sign, 1)
          c.beginPath()
          c.moveTo(0, 40)
          c.bezierCurveTo(52, 0, 2, -6, 0, -40)
          c.bezierCurveTo(0, -3, 36, 0, 0, 40)
          c.fill()
          for (let n = 0; n < 4; n++) {
            c.beginPath()
            c.ellipse(5 + n * 2, 18 - n * 8, 3, 7, 0.61, 0, 7)
            c.fill()
          }
        }
        c.restore()
      }
    for (let i = 0; i < 350; i++) {
      c.fillStyle = '#291c1215'
      c.fillRect(random() * 512, 0, random() * 11, random() ** 4 * 395)
    }
  }
  const pixels = c.getImageData(0, 0, 512, 512)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const tone = (random() - 0.56) * 39
    for (let j = 0; j < 3; j++) pixels.data[i + j] += tone
  }
  c.putImageData(pixels, 0, 0)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function estate(host, prefs) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  host.prepend(renderer.domElement)
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const cam = new T.PerspectiveCamera(69, 2, 0.045, 58)
  const portrait = image('visitor.webp'),
    sky = image('estate.webp')
  portrait.colorSpace = sky.colorSpace = T.SRGBColorSpace
  const floors = surface('floor'),
    rug = surface('rug'),
    paper = surface('paper')
  const wood = new T.MeshStandardMaterial({ color: 0x45291c, roughness: 0.54 })
  const gold = new T.MeshStandardMaterial({ color: 0xc2934b, metalness: 0.41, roughness: 0.39 })
  const trim = 0x251719
  const wick = new T.MeshBasicMaterial({ color: 0xffcb6b })
  const night = new T.MeshBasicMaterial({ map: sky, color: 0x759bd5 })
  const white = new T.MeshBasicMaterial({
    map: portrait,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  })
  const outsideRain = new T.LineBasicMaterial({ color: 0xc4e6ff, transparent: true, opacity: 0.56 })
  let scene, ghost, torch, moon, flames, objects, gate, showers, wall, width, height
  function build(g) {
    if (scene) {
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
      })
      for (const m of scene.userData.materials) m.dispose()
    }
    scene = new T.Scene()
    scene.background = new T.Color(0x081420)
    scene.fog = new T.FogExp2(0x0a1823, 0.053)
    const groupBase = group(scene),
      rows = g.grid.length,
      cols = g.grid[0].length
    const mat = (map, color = 0xffffff) => new T.MeshStandardMaterial({ map, color, roughness: 0.63 })
    wall = mat(paper, g.level.color)
    const planks = mat(floors),
      rugs = mat(rug),
      ceiling = 0x393531
    const frame = new T.MeshBasicMaterial({ map: portrait, color: 0x997156 })
    const book = [0x603122, 0x9b7341, 0x313839, 0x703529]
    const brass = new T.MeshStandardMaterial({
      color: 0xf7b641,
      emissive: 0xbf4a08,
      emissiveIntensity: 1.12,
      metalness: 0.27,
    })
    scene.userData.materials = [wall, planks, rugs, frame, brass]
    const plane = new T.PlaneGeometry()
    function plaque(parent, x, y, z, w, h, map) {
      const panel = mesh(parent, plane, map, x, y, z)
      panel.scale.set(w, h, 1)
      for (const sign of [-1, 1]) {
        box(parent, gold, x + (sign * w) / 2, y, z + 0.012, 0.052, h + 0.09, 0.055)
        box(parent, gold, x, y + (sign * h) / 2, z + 0.012, w + 0.02, 0.051, 0.055)
      }
    }
    const lights = [],
      rain = []
    function candle(o, x, y, z) {
      cyl(o, gold, x, y + 0.04, z, 0.1, 0.09, 8)
      cyl(o, 0xf9dab0, x, y + 0.2, z, 0.05, 0.28)
      cyl(o, wick, x, y + 0.39, z, 0.034, 0.13, 7, 0.003)
    }
    function panel(x, z, angle, n, external) {
      const o = group(groupBase, x * size, 0, z * size)
      o.rotation.y = angle
      const back = -size * 0.5
      box(o, wall, 0, 2.05, back - 0.09, size + 0.01, 4.1, 0.18)
      box(o, wood, 0, 0.56, back + 0.028, size, 1.12, 0.07)
      for (let j = -2; j <= 2; j++) box(o, trim, j * 0.58, 0.6, back + 0.084, 0.048, 0.95, 0.06)
      for (const [y, h] of [
        [0.12, 0.23],
        [1.12, 0.115],
        [3.94, 0.25],
      ])
        box(o, trim, 0, y, back + 0.075, size, h, 0.14)
      for (const y of [1.18, 3.76]) box(o, gold, 0, y, back + 0.066, size, 0.021, 0.08)
      if (external && n % 3 !== 1) {
        const pane = mesh(o, plane, night, 0, 2.26, back + 0.12)
        pane.scale.set(1.91, 2.64, 1)
        for (let i = -2; i <= 2; i++) box(o, trim, i * 0.48, 2.27, back + 0.152, 0.045, 2.72, 0.065)
        for (let i = -2; i <= 2; i++) box(o, trim, 0, 2.27 + i * 0.66, back + 0.17, 2, 0.049, 0.064)
        box(o, wood, 0, 0.915, back + 0.2, 2.21, 0.105, 0.4)
        for (let j = 0; j < 22; j++) {
          const a = o.localToWorld(
            new T.Vector3(Math.random() * 1.8 - 0.9, 1.07 + Math.random() * 2.38, back + 0.14),
          )
          rain.push(a.x, a.y, a.z, a.x, a.y + 0.12, a.z)
        }
      } else if (n % 6 === 1 || (g.index === 1 && n % 3 === 0)) {
        box(o, trim, 0, 1.5, back + 0.1, 2, 3, 0.24)
        for (let i = 0; i < 5; i++) {
          box(o, wood, 0, 0.26 + i * 0.51, back + 0.24, 2, 0.08, 0.32)
          for (let j = 0; j < 12; j++)
            box(
              o,
              book[(i * 3 + j + n) % 4],
              j * 0.15 - 0.83,
              0.49 + i * 0.51,
              back + 0.26,
              0.135,
              0.31 + ((i + j) % 4) * 0.03,
              0.24,
            )
        }
        box(o, wood, 0, 2.99, back + 0.18, 2.2, 0.18, 0.46)
      } else if (n % 5 === 2) {
        box(o, trim, 0, 2.36, back + 0.05, 1.17, 1.69, 0.12)
        plaque(o, 0, 2.36, back + 0.125, 1.08, 1.62, frame)
      } else if (n % 3 === 0) {
        box(o, wood, 0, 0.52, back + 0.25, 1.49, 0.94, 0.51)
        for (const y of [0.34, 0.72]) {
          box(o, trim, 0, y, back + 0.51, 1.39, 0.31, 0.045)
          for (const sign of [-1, 1]) box(o, gold, sign * 0.33, y, back + 0.56, 0.09, 0.05, 0.063)
        }
        candle(o, 0.39, 1, back + 0.25)
        candle(o, 0.15, 1, back + 0.32)
        lights.push(o.localToWorld(new T.Vector3(0.24, 1.52, back + 0.61)))
      }
      // Flatten panels into the static house so the mobile renderer batches by material.
      o.updateMatrix()
      for (const a of [...o.children]) {
        a.applyMatrix4(o.matrix)
        groupBase.add(a)
      }
      groupBase.remove(o)
    }
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < cols; x++) {
        if (g.grid[z][x] === '#') continue
        const X = x * size,
          Z = z * size
        box(groupBase, planks, X, -0.07, Z, size + 0.002, 0.14, size + 0.002)
        box(groupBase, ceiling, X, 4.14, Z, size + 0.002, 0.08, size + 0.002)
        if (g.index !== 2 && x === Math.floor(cols / 2)) box(groupBase, rugs, X, 0.009, Z, 1.72, 0.016, size)
        box(groupBase, wood, X, 3.98, Z - size / 2, size, 0.21, 0.19)
        if ((x * 7 + z) % 11 === 0) {
          cyl(groupBase, trim, X, 3.61, Z, 0.022, 0.94, 7)
          cyl(groupBase, gold, X, 3.12, Z, 0.39, 0.06, 16)
          for (let j = 0; j < 4; j++)
            candle(groupBase, X + 0.29 * Math.sin(j * 1.57), 3.14, Z + 0.29 * Math.cos(j * 1.57))
          lights.push(new T.Vector3(X, 2.98, Z))
        }
        for (const [i, [dx, dz]] of [
          [0, -1],
          [-1, 0],
          [0, 1],
          [1, 0],
        ].entries()) {
          if (g.grid[z + dz][x + dx] === '#')
            panel(
              x,
              z,
              (i * Math.PI) / 2,
              x * 11 + z * 17 + i,
              x + dx === 0 || x + dx === cols - 1 || z + dz === 0 || z + dz === rows - 1,
            )
        }
      }
    gate = group(scene, g.bell.x * size, 0, g.bell.z * size)
    const end = g.grid[g.bell.z - 1][g.bell.x] === '#' ? 0 : Math.PI
    gate.rotation.y = end
    for (const sign of [-1, 1]) {
      box(gate, wood, sign * 0.48, 1.61, -0.95, 0.94, 3.24, 0.12)
      for (let i = 0; i < 3; i++) box(gate, trim, sign * 0.48, 0.59 + i, -0.876, 0.76, 0.84, 0.065)
      box(gate, gold, sign, 1.61, -0.92, 0.09, 3.3, 0.22)
    }
    box(gate, gold, 0, 3.26, -0.92, 2.16, 0.13, 0.22)
    cyl(gate, brass, 0, 1.62, -0.63, 0.23, 0.42, 22, 0.12)
    cyl(gate, brass, 0, 1.38, -0.63, 0.29, 0.085)
    cyl(gate, gold, 0, 2.4, -0.63, 0.018, 1.2)
    batch(gate)
    objects = g.items.map((pos) => {
      const base = group(scene, pos.x * size, 0, pos.z * size)
      cyl(base, wood, 0, 0.48, 0, 0.21, 0.96, 8, 0.18)
      cyl(base, gold, 0, 0.98, 0, 0.34, 0.06, 12)
      const artifact = group(base, 0, 1.32, 0)
      if (!g.index) {
        mesh(artifact, new T.TorusGeometry(0.107, 0.022, 8, 24), brass, 0, 0.13, 0)
        cyl(artifact, brass, 0, -0.084, 0, 0.025, 0.29)
        box(artifact, brass, 0.054, -0.19, 0, 0.125, 0.062, 0.035)
      } else if (g.index === 1) box(artifact, brass, 0, 0, 0, 0.28, 0.43, 0.021)
      else if (g.index === 2) {
        box(artifact, trim, 0, 0, 0, 0.34, 0.51, 0.13)
        box(artifact, brass, 0, 0.075, 0.09, 0.2, 0.21, 0.12)
      } else candle(artifact, 0, -0.16, 0)
      return { pos, artifact, base }
    })
    batch(groupBase)
    if (software || navigator.maxTouchPoints) {
      for (const o of groupBase.children)
        if (o.material.isMeshStandardMaterial) {
          const m = o.material
          o.material = new T.MeshLambertMaterial({
            color: m.color,
            map: m.map,
            vertexColors: m.vertexColors,
            side: m.side,
          })
          scene.userData.materials.push(o.material)
        }
    }
    const rg = new T.BufferGeometry()
    rg.setAttribute('position', new T.Float32BufferAttribute(rain, 3))
    showers = new T.LineSegments(rg, outsideRain)
    scene.add(showers)
    ghost = mesh(scene, new T.PlaneGeometry(1.94, 2.91), white)
    torch = new T.SpotLight(0xffdfae, 32, 17, 0.55, 0.78, 1.47)
    moon = new T.HemisphereLight(0x9bd0ff, 0x714231, 1.3)
    scene.add(moon, torch, torch.target)
    flames = [0, 1, 2].map(() => {
      const light = new T.PointLight(0xff933d, 9, 7, 1.75)
      scene.add(light)
      return light
    })
    flames.points = lights
  }
  function render(g, t, strike, pulse) {
    const [w, h] = viewport()
    if (w !== width || h !== height) {
      width = w
      height = h
      renderer.setPixelRatio(Math.min(1.7, devicePixelRatio, (software ? 600 : 1450) / w))
      renderer.setSize(w, h)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
    }
    const { player: p, ghost: v } = g
    cam.position.set(p.x * size, 1.58 + Math.sin(g.walk * 9) * 0.036, p.z * size)
    cam.rotation.set(g.pitch, -g.yaw, Math.sin(g.walk * 4.5) * 0.007, 'YXZ')
    ghost.position.set(v.x * size, 1.51 + 0.094 * Math.sin(t * 1.9), v.z * size)
    ghost.quaternion.copy(cam.quaternion)
    white.opacity = g.stun ? 0.12 : 0.85 + 0.1 * Math.sin(t * 5)
    ghost.scale.setScalar(g.stun ? 0.7 : 0.94)
    torch.position.copy(cam.position)
    torch.position.y -= 0.18
    torch.target.position
      .set(0.12 * Math.sin(t), -0.08, -4)
      .applyQuaternion(cam.quaternion)
      .add(cam.position)
    torch.intensity = 39 + 125 * pulse + 2 * Math.sin(t * 3)
    moon.intensity = 1.1 + strike * 4 + pulse * 2
    night.color.setRGB(0.43 + strike * 4, 0.95 + strike * 5, 1.8 + strike * 6)
    const drops = showers.geometry.attributes.position
    for (let i = 0; i < drops.count; i += 2) {
      const y = 1.04 + ((i * 0.716 + t * 4) % 2.32)
      drops.setY(i, 4.41 - y)
      drops.setY(i + 1, 4.53 - y)
    }
    drops.needsUpdate = true
    flames.points.sort((a, b) => a.distanceToSquared(cam.position) - b.distanceToSquared(cam.position))
    flames.forEach((l, i) => {
      l.position.copy(flames.points[i] || cam.position)
      l.intensity = 9 + Math.sin(9 * t + i) * 1.1 + Math.sin(33 * t + i) * 0.46
    })
    for (const { pos, artifact, base } of objects) {
      artifact.rotation.y = t * 1.65
      artifact.position.y = 1.32 + Math.sin(t * 2) * 0.071
      base.visible = !pos.done
    }
    renderer.filmQuality = software && prefs.quality === 1 ? 0 : prefs.quality
    expose(renderer, scene, cam, 0, 0.042 + strike * 0.023, 0xe3f6ff)
  }
  return { build, render, canvas: renderer.domElement }
}
