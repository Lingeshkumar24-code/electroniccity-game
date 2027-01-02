import { relief } from './optics'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { box, mesh, cyl, paint, group, batch } from './models'
import { places } from './story'
export const roads = [-208, -104, 0, 104, 208]
export const clamp = T.MathUtils.clamp
let seed = 473
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function label(g, x, y, z, w, h, text, bg, fg = '#ffffff', rot = 0) {
  const map = texture(1024, 160, (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = fg
    c.font = '600 112px "Barlow Condensed",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, 512, 78, 951)
  })
  const a = mesh(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, side: T.DoubleSide }), x, y, z)
  a.rotation.y = rot
  return a
}
function palms() {
  const tree = new T.Group()
  cyl(tree, 0x705443, 0, 3.7, 0, 0.22, 7.4, 9, 0.127)
  for (let n = 0; n < 16; n++) {
    const y = n / 16
    const len = 2.9 + random(),
      pitch = 1.15 - y * 1.78
    const geo = new T.PlaneGeometry(1, 1, 2, 12),
      p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5,
        s = p.getX(i)
      p.setXYZ(
        i,
        s * Math.pow(Math.sin(t * Math.PI), 0.57),
        pitch * t * len + Math.sin(t * 3.4) * 1.01 - Math.abs(s) * 0.395,
        t * len,
      )
    }
    geo.computeVertexNormals()
    const a = mesh(tree, geo, frond, 0, 7.24, 0)
    a.rotation.y = n * 2.4
  }
  return batch(tree)
}
const frond = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  alphaTest: 0.43,
  map: texture(128, 512, (c) => {
    c.fillStyle = '#435b23'
    c.fillRect(60, 0, 8, 512)
    for (let i = -30; i < 512; i += 7)
      for (const s of [-1, 1]) {
        c.fillStyle = ['#678036', '#344826', '#475c2a', '#667b2a'][Math.floor(random() * 4)]
        c.beginPath()
        c.moveTo(64, i + 50)
        c.lineTo(64 + s * (46 + 18 * random()), i)
        c.lineTo(64, i + 64)
        c.fill()
      }
  }),
})
function wetRoad(scene, asphalt) {
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  const ground = asphalt.clone()
  ground.repeat.set(66, 66)
  ground.anisotropy = 8
  const floor = mesh(
    scene,
    new T.PlaneGeometry(600, 600, 256, 256),
    new T.MeshStandardMaterial({ map: ground, color: 0x777984, roughness: 0.69 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  relief(floor.material)
  const ref = new Reflector(new T.PlaneGeometry(600, 600), {
    textureWidth: 480,
    textureHeight: 288,
    multisample: 0,
    clipBias: 0.002,
  })
  ref.rotation.x = -Math.PI / 2
  ref.position.y = 0.005
  const mat = ref.material
  mat.transparent = true
  mat.depthWrite = false
  mat.uniforms.grain = { value: asphalt }
  mat.uniforms.wetness = { value: 0.5 }
  mat.vertexShader =
    'varying vec2 vStreet;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { vStreet=position.xy;')
  mat.fragmentShader =
    'uniform sampler2D grain; uniform float wetness; varying vec2 vStreet;\n' +
    mat.fragmentShader
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
 vec2 p=vStreet/7.;
 vec2 offset=texture2D(grain,p).rg-.22;
 float pool=smoothstep(.09,.39,texture2D(grain,p*.14).r);
 vec4 base=texture2D(tDiffuse,vUv.xy/vUv.w+offset*vec2(.012,.042));`,
      )
      .replace('blendOverlay( base.rgb, color ), 1.0', 'base.rgb, wetness*(.14+pool*.29)')
  scene.add(ref)
  return ref
}
export function buildCity(scene, assets) {
  const blocks = [],
    trees = [],
    barriers = []
  const road = wetRoad(scene, assets.asphalt)
  const walls = assets.wall.map((map) => {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return new T.MeshStandardMaterial({ map, roughness: 0.64, emissiveMap: map, emissive: 0x616161 })
  })
  const concrete = 0x96928b,
    steel = 0x505358,
    white = 0xf9f4da,
    black = 0x232727
  const palm = palms(),
    lamp = paint(0xffdf9d, false),
    red = paint(0xf53018, false)
  // Bake pools of light into one transparent mesh per block.
  const glow = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const ramp = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      ramp.addColorStop(0, '#ffd3833b')
      ramp.addColorStop(0.46, '#ffb75819')
      ramp.addColorStop(1, '#ffb75800')
      c.fillStyle = ramp
      c.fillRect(0, 0, 128, 128)
    }),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const paving = texture(512, 512, (c) => {
    c.fillStyle = '#6b6764'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 16; y++)
      for (let x = -1; x < 8; x++) {
        const n = 136 + Math.round(random() * 25)
        c.fillStyle = 'rgb(' + n + ',' + (n - 4) + ',' + (n - 9) + ')'
        c.fillRect(x * 64 + (y % 2) * 32, y * 32, 63, 31)
      }
  })
  paving.wrapS = paving.wrapT = T.RepeatWrapping
  paving.repeat.set(11, 11)
  paving.anisotropy = 4
  const pavement = new T.MeshStandardMaterial({ map: paving })
  function obstacle(x, z, w, d) {
    barriers.push({ x, z, w: w / 2, d: d / 2 })
  }
  function build(g, x, z, w, d, h, style, shop = true) {
    obstacle(x, z, w, d)
    const base = shop ? 7.2 : 0.18
    if (shop) box(g, walls[2], x, 3.63, z, w, 7.2, d)
    const geo = new T.BoxGeometry(w - 0.25, h, d - 0.25),
      u = geo.attributes.uv
    for (let i = 0; i < u.count; i++)
      u.setXY(i, u.getX(i) * Math.max(1, Math.round(w / 18)), u.getY(i) * Math.max(1, Math.round(h / 14)))
    mesh(g, geo, walls[style], x, base + h / 2, z)
    box(g, steel, x, base + h, z, w + 0.3, 0.48, d + 0.3)
    box(g, concrete, x, base + h + 1, z, w * 0.42, 2, d * 0.35)
    if (shop) box(g, steel, x, base, z, w + 0.4, 0.25, d + 0.4)
    for (let s of [-1, 1])
      for (let t of [-1, 1])
        box(
          g,
          style === 0 ? steel : concrete,
          x + s * (w / 2 - 0.12),
          base + h / 2,
          z + t * (d / 2 - 0.12),
          0.36,
          h,
          0.36,
        )
  }
  for (let i = -2; i < 2; i++)
    for (let j = -2; j < 2; j++) {
      const x = i * 104 + 52,
        z = j * 104 + 52
      const g = group(scene)
      blocks.push(g)
      const lights = []
      box(g, pavement, x, 0.067, z, 86, 0.17, 86)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const bx = x + a * 19,
            bz = z + b * 19
          const special = places.findIndex((p) => Math.hypot(bx - p.x, bz - p.z) < 32)
          if (special >= 0) continue
          for (const k of [-1, 1])
            for (const l of [-1, 1]) {
              const style = [0, 1, 3, 0, 1][Math.floor(random() * 5)]
              build(
                g,
                bx + k * 9,
                bz + l * 9,
                17.8,
                17.8,
                (style === 0 ? 14 : 9) * (1 + Math.floor(random() * 3)),
                style,
                random() > 0.3,
              )
            }
        }
      for (const s of [-1, 1]) {
        for (let k = -42; k <= 42; k += 2) {
          box(g, k % 4 ? black : white, x + k, 0.083, z + s * 43, 1.99, 0.206, 0.28)
          box(g, k % 4 ? black : white, x + s * 43, 0.083, z + k, 0.28, 0.206, 1.99)
        }
        for (let k = -35; k < 43; k += 17) {
          for (let axis = 0; axis < 2; axis++) {
            const tx = x + (axis ? k : 40.6 * s),
              tz = z + (axis ? 40.6 * s : k)
            if (places.some((p) => Math.hypot(tx - p.x, tz - p.z) < 6)) continue
            const a = palm.clone()
            scene.add(a)
            a.position.set(tx, 0, tz)
            a.rotation.y = random() * 6.2
            a.scale.setScalar(0.75 + random() * 0.6)
            trees.push(a)
            obstacle(tx, tz, 0.36, 0.36)
            box(g, 0x51623a, tx, 0.358, tz, axis ? 5 : 1, 0.46, axis ? 1 : 5)
          }
        }
        for (const k of [-28, 0, 28]) {
          for (const axis of [0, 1]) {
            const px = x + (axis ? k : s * 42.3),
              pz = z + (axis ? s * 42.3 : k)
            for (const height of [0.024, 0.174]) {
              const lx = px + (axis ? 0 : (height < 0.1 ? 3.2 : -0.92) * s),
                lz = pz + (axis ? (height < 0.1 ? 3.2 : -0.92) * s : 0)
              lights.push(
                new T.PlaneGeometry(axis ? 9 : 6, axis ? 6 : 9)
                  .rotateX(-Math.PI / 2)
                  .translate(lx, height, lz),
              )
            }
            cyl(g, steel, px, 3.485, pz, 0.091, 7, 8, 0.065)
            box(
              g,
              steel,
              px + (axis ? 0 : s),
              6.96,
              pz + (axis ? s : 0),
              axis ? 0.11 : 2.13,
              0.11,
              axis ? 2.13 : 0.11,
            )
            box(
              g,
              lamp,
              px + (axis ? 0 : s * 2),
              6.875,
              pz + (axis ? s * 2 : 0),
              axis ? 0.365 : 1.13,
              0.13,
              axis ? 1.13 : 0.365,
            )
          }
        }
      }
      batch(g)
      mesh(g, mergeGeometries(lights), glow)
    }
  const markings = group(scene)
  for (const r of roads) {
    for (let i = -250; i <= 250; i += 6) {
      if (roads.some((s) => Math.abs(i - s) < 11)) continue
      for (const l of [-4.48, 0, 4.48]) {
        box(markings, white, r + l, 0.016, i, 0.103, 0.009, 3)
        box(markings, white, i, 0.016, r + l, 3, 0.009, 0.103)
      }
    }
    for (const s of roads)
      for (const a of [-1, 1]) {
        for (let n = -8; n <= 8; n++) {
          box(markings, white, r + n, 0.016, s + a * 10.5, 0.435, 0.01, 2.54)
          box(markings, white, r + a * 10.5, 0.016, s + n, 2.54, 0.01, 0.435)
        }
        const x = r + 8.6 * a,
          z = s + 8.6 * a
        cyl(markings, black, x, 2.08, z, 0.069, 4.16, 7)
        box(markings, black, x, 3.96, z, 0.39, 1.06, 0.39)
        for (let n = -1; n <= 1; n++) {
          const c = n === 1 ? red : 0x272726
          box(markings, c, x, 3.96 + n * 0.31, z, 0.24, 0.22, 0.42)
          box(markings, n === -1 ? paint(0x53e187, false) : black, x, 3.96 + n * 0.31, z, 0.42, 0.22, 0.24)
        }
      }
  }
  batch(markings)
  const rail = group(scene)
  for (let z = -252; z <= 260; z += 26) {
    if (roads.some((r) => Math.abs(r - z) < 9)) continue
    cyl(rail, concrete, 0, 4.55, z, 0.79, 9.1, 12, 0.96)
    box(rail, concrete, 0, 8.72, z, 6.1, 1.1, 2.2)
    obstacle(0, z, 1.84, 1.84)
  }
  box(rail, 0x84827e, 0, 9.72, 0, 7.6, 1.23, 550)
  for (const s of [-1, 1]) {
    box(rail, concrete, s * 3.71, 10.5, 0, 0.28, 0.795, 550)
    box(rail, steel, s * 3.65, 14.3, 0, 0.025, 0.025, 550)
    for (let z = -260; z < 265; z += 17) cyl(rail, steel, s * 3.65, 12.45, z, 0.042, 4.37, 6)
  }
  box(rail, concrete, 0, 9.756, 23, 18, 1.3, 39)
  const canopy = group(scene)
  box(canopy, steel, 0, 15.34, 23, 19, 0.5, 41)
  for (const s of [-1, 1]) {
    box(rail, walls[0], s * 8.16, 12.886, 23, 0.25, 4.6, 38)
    for (let z = 4; z < 45; z += 4) box(rail, white, s * 8.41, 12.886, z, 0.184, 4.86, 0.28)
    box(rail, 0xe2a41f, s * 8.49, 10.626, 23, 0.18, 0.5, 39)
  }
  for (let n = 0; n < 30; n++)
    box(rail, concrete, 15, 5.17 - n * 0.168, 19 + n * 0.43, 3.8, 10.3 - n * 0.336, 0.46)
  obstacle(15, 25, 3.8, 13)
  box(rail, steel, 11.84, 10.22, 17.74, 10.57, 0.52, 3.1)
  for (const x of [13.1, 16.9]) box(rail, 0xb8c0be, x, 6.01, 25, 0.12, 0.82, 16.7).rotation.x = 0.663
  label(canopy, 0, 12.23, 42.68, 13, 2.12, places[0].sign, '#f7c83d', '#171717')
  label(rail, 15, 3.76, 32, 6, 0.974, 'M   •   ELECTRONIC CITY', '#34235b')
  for (const x of [12.1, 17.9]) cyl(rail, steel, x, 1.92, 32, 0.08, 3.8)
  batch(rail)
  for (const lane of [-1.68, 1.68])
    for (const delta of [-0.69, 0.69]) box(scene, steel, lane + delta, 10.367, 0, 0.09, 0.09, 544)
  const train = group(scene)
  train.userData.kind = 'metro'
  for (let i = -1; i <= 1; i++) {
    const z = i * 16
    box(train, 0xc1c3c4, 0, 1.78, z, 3.08, 3.45, 15.94, 0.22)
    for (const s of [-1, 1]) {
      box(train, 0xffbf15, s * 1.54, 0.964, z, 0.033, 0.46, 15.9)
      box(train, black, 0, 2, z + s * 7.96, 2.78, 1.89, 0.07)
      for (let k = -4; k <= 4; k++) box(train, 0x29363d, s * 1.542, 2.1, z + k * 1.73, 0.03, 1.36, 1.49)
    }
  }
  batch(train)
  train.position.set(1.68, 10.4, -31)
  // Landmarks are inset from the street, with their signs facing the approach.
  const features = group(scene)
  const pyramid = new T.ConeGeometry(24, 27, 4, 1, false, Math.PI / 4)
  const uv = pyramid.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 2)
  mesh(features, pyramid, walls[0], 36, 14, -44)
  obstacle(36, -44, 34, 34)
  for (let i = 0; i < 13; i++) {
    const w = 34 * (1 - i / 13)
    box(features, steel, 36, 0.63 + (i * 27) / 13, -44, w, 0.095, w)
  }
  box(features, 0x263849, 18.6, 1.36, -44, 0.72, 2.72, 15)
  for (const z of [-49.2, -38.8])
    label(features, 18.22, 1.55, z, 4, 1.23, 'Infosys', '#203849', 'white', -Math.PI / 2)
  for (const [i, x, z, w, d, h, style] of [
    [2, -45, -71, 37, 29, 5, 2],
    [3, -71, -40, 31, 28, 13, 0],
    [4, -71, 44, 30, 32, 7, 0],
    [5, 52, 66, 58, 33, 15, 3],
  ]) {
    const p = places[i],
      side = i === 3 || i === 4
    build(features, x, z, w, d, h, style, i !== 5)
    const X = x - (side ? w / 2 + 0.26 : 0),
      Z = z + (side ? 0 : i === 2 ? -d / 2 - 0.26 : d / 2 + 0.26)
    box(features, i === 4 ? 0x21152a : concrete, X, 6, Z, side ? 0.5 : w, 3.35, side ? d : 0.5)
    label(
      features,
      X - (side ? 0.26 : 0),
      6,
      Z + (side ? 0 : i === 2 ? -0.27 : 0.27),
      i === 5 ? 24 : 16,
      2.71,
      p.sign,
      p.color,
      '#fff',
      side ? -Math.PI / 2 : i === 2 ? Math.PI : 0,
    )
    if (i === 5) {
      for (let k = -4; k <= 4; k++) cyl(features, 0xe8c399, x + 4 * k, 6.42, Z + 1, 0.55, 12.84, 12, 0.42)
      box(features, 0xe0b487, x, 12.54, Z + 1, 36, 0.85, 4)
      label(features, x, 11.89, Z + 3.1, 25, 2.46, p.sign, p.color)
    }
    if (i === 4)
      for (let t = -14; t < 16; t += 3)
        box(features, paint(0xf04fff, false), X - 0.2, 2.4, z + t, 0.2, 4.5, 0.12)
  }
  // A shaded entrance with a glazed vestibule, pull handles and a lit canopy.
  function entrance(x, z, angle, caption, accent) {
    const g = group(features, x, 0, z)
    g.rotation.y = angle
    box(g, steel, 0, 1.84, -0.062, 5.7, 3.4, 0.216)
    box(g, walls[0], 0, 1.8, 0.067, 5.54, 3.2, 0.045)
    for (const side of [-1, 1]) {
      box(g, black, side * 1.21, 1.74, 0.131, 0.099, 3.19, 0.085)
      box(g, white, side * 1.29, 1.74, 0.164, 0.049, 3.19, 0.05)
      box(g, steel, side * 2.79, 1.84, 0.28, 0.17, 3.39, 0.52)
      box(g, lamp, side * 2.79, 2.29, 0.55, 0.062, 1.06, 0.03)
      box(g, steel, side * 0.082, 1.52, 0.184, 0.047, 1.11, 0.085)
      box(g, white, side * 0.082, 1.52, 0.236, 0.033, 1.09, 0.015)
      for (const y of [1.24, 1.3]) box(g, white, side * 0.649, y, 0.118, 1.02, 0.032, 0.021)
    }
    box(g, steel, 0, 1.68, 0.119, 0.044, 3.11, 0.05)
    box(g, steel, 0, 3.51, 0.84, 6.28, 0.21, 2.33)
    box(g, lamp, 0, 3.365, 1.91, 5.97, 0.035, 0.06)
    box(g, black, 0, 0.165, 0.578, 2.66, 0.024, 0.98)
    label(g, 0, 3.57, 2.02, 4.1, 0.63, caption, accent)
    batch(g)
  }
  entrance(18.05, -44, -Math.PI / 2, 'Infosys    /    Engineering', '#104369')
  entrance(52, 84.44, 0, 'Alliance    /    Design Studio', '#7e3124')
  obstacle(18.1, -44, 1.01, 15)
  obstacle(52, 84.45, 5.67, 0.44)
  // Street-facing gym, club terrace and produce stalls.
  for (const z of [-47, -44, -36, -33]) {
    box(features, black, -88, 0.249, z, 3.28, 0.17, 2.63)
    box(features, 0xd43721, -88, 0.467, z, 1.89, 0.125, 0.485)
    for (const s of [-1, 1]) {
      box(features, steel, -88 + s * 0.69, 0.341, z, 0.081, 0.386, 0.297)
      box(features, steel, -87.28, 0.769, z + s * 0.56, 0.077, 1.36, 0.077)
      cyl(features, black, -87.28, 1.19, z + s * 0.84, 0.27, 0.17, 16).rotation.x = Math.PI / 2
      cyl(features, steel, -87.28, 1.19, z + s * 0.933, 0.13, 0.053, 12).rotation.x = Math.PI / 2
    }
    cyl(features, 0xc9cacc, -87.28, 1.19, z, 0.032, 2.255, 10).rotation.x = Math.PI / 2
    obstacle(-88, z, 2, 2.3)
  }
  for (let i = 0; i < 8; i++) {
    const x = -56 + i * 1.23
    box(features, 0x715335, x, 0.613, -86.81, 1.19, 0.861, 1.064)
    box(features, [0xbf3e1d, 0x609137, 0xe78812][i % 3], x, 1.074, -86.81, 1.086, 0.121, 0.97)
  }
  obstacle(-51.7, -86.81, 10, 1.11)
  box(features, 0x188750, -51.7, 2.66, -86.81, 10.43, 0.167, 2.284)
  for (let i = 0; i < 2; i++) cyl(features, steel, -56.55 + i * 9.66, 1.34, -86.81, 0.05, 2.7)
  for (let i = 0; i < 6; i++) {
    const z = 35 + i * 3.5
    if (Math.abs(z - 44) < 3) continue
    cyl(features, black, -88, 0.68, z, 0.075, 1.18)
    cyl(features, 0x644635, -88, 1.25, z, 0.654, 0.095, 16)
    cyl(features, paint(0xffcc82, false), -88, 1.397, z, 0.093, 0.192)
    obstacle(-88, z, 1.31, 1.31)
  }
  for (let i = 0; i < 24; i++)
    cyl(features, paint(0xffbf67, false), -87, 4.11 + 0.41 * Math.cos(i * 0.53), 32 + i, 0.094, 0.181, 6)
  batch(features)
  for (const g of [...blocks, rail, features]) {
    g.traverse((a) => {
      if (a.isMesh && a.material !== glow) {
        a.castShadow = true
        a.receiveShadow = true
      }
    })
  }
  return { road, barriers, blocks, train, canopy, trees }
}
