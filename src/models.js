import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const materials = new Map()
export function paint(color, lit = true) {
  if (color.isMaterial) return color
  const key = color + lit
  if (!materials.has(key))
    materials.set(
      key,
      lit ? new T.MeshStandardMaterial({ color, roughness: 0.78 }) : new T.MeshBasicMaterial({ color }),
    )
  return materials.get(key)
}
export function mesh(g, geo, m, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(geo, paint(m))
  a.position.set(x, y, z)
  g.add(a)
  return a
}
const unit = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 16, 12)
export function box(g, m, x, y, z, w, h, d, r = 0) {
  const a = mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : unit, m, x, y, z)
  if (!r) a.scale.set(w, h, d)
  return a
}
function oval(g, m, x, y, z, w, h, d) {
  const a = mesh(g, ball, m, x, y, z)
  a.scale.set(w, h, d)
  return a
}
export function cyl(g, m, x, y, z, r, h, n = 12, top = r) {
  return mesh(g, new T.CylinderGeometry(top, r, h, n), m, x, y, z)
}
// Batch rigid parts by material, leaving joint pivots and vehicle transforms independent.
export function batch(g) {
  const sets = new Map()
  for (const a of [...g.children]) {
    if (!a.isMesh || a.material.transparent) continue
    a.updateMatrix()
    const geom = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone()
    geom.applyMatrix4(a.matrix)
    if (!sets.has(a.material)) sets.set(a.material, [])
    sets.get(a.material).push(geom)
    g.remove(a)
  }
  for (const [m, geoms] of sets) mesh(g, mergeGeometries(geoms), m)
  return g
}
function loft(g, mat, rings, count = 24, face = -1) {
  const pos = [],
    uv = [],
    idx = []
  rings.forEach(([y, w, d, z = 0, x = 0], i) => {
    for (let j = 0; j <= count; j++) {
      const a = (j / count - 0.5) * Math.PI * 2
      const nx = Math.sin(a),
        nz = Math.cos(a)
      let depth = d * nz
      if (face >= 0 && nz > 0) {
        const nose = Math.exp(-Math.pow((y - 0.096) / 0.025, 2) - Math.pow(nx / 0.18, 2))
        depth += nose * 0.02
      }
      pos.push(w * nx + x, y, depth + z)
      if (face >= 0)
        uv.push(((face % 2) + 0.51 + 0.205 * nx) / 2, (1 - Math.floor(face / 2) + 0.29 + y * 2.78) / 2)
      else uv.push(j / count, (y + 0.09) * 1.49)
      if (j && i) {
        const k = i * (count + 1) + j
        idx.push(k - count - 2, k - count - 1, k, k - count - 2, k, k - 1)
      }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(g, geo, mat)
}
function fabric() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const cx = c.getContext('2d')
  const img = cx.createImageData(512, 512)
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = (x + 512 * y) * 4
      const cloth = 191 + 23 * Math.random() + 7 * Math.cos(x * 1.6 + y * 0.11)
      const slope = 14 * Math.cos(x * 0.024) + 17 * Math.sin(x * 0.012)
      const folds = Math.sin((y + slope) * 0.173 + Math.sin(0.034 * x)) * Math.cos((y + 2 * slope) * 0.084)
      const shadows = 42 * folds * (0.28 + 0.72 * Math.pow(y / 512, 3))
      img.data[i] = img.data[i + 1] = img.data[i + 2] = cloth + shadows
      img.data[i + 3] = 255
    }
  cx.putImageData(img, 0, 0)
  const a = new T.CanvasTexture(c)
  a.colorSpace = T.SRGBColorSpace
  a.wrapT = T.RepeatWrapping
  return a
}
const jersey = fabric()
export function human(scene, cast, id = 0, shirtColor) {
  const root = group(scene),
    female = id % 2,
    body = group(root, 0, 0.927, 0),
    arms = [],
    legs = [],
    knees = [],
    elbows = []
  const skin = female ? 0xb46a48 : 0xa55c39,
    hair = 0x161216,
    cloth = shirtColor || [0x52545c, 0x087a75, 0x7c3337, 0xf8a522][id],
    pants = female ? 0x28202b : 0x1b2436
  const tshirt = new T.MeshStandardMaterial({ color: cloth, map: jersey, roughness: 1 })
  // Elliptic cross sections follow the pelvis, ribcage, chest and shoulder line.
  loft(body, tshirt, [
    [-0.085, 0.219, 0.149],
    [-0.069, 0.22, 0.151],
    [-0.05, 0.215, 0.151],
    [-0.035, 0.209, 0.146],
    [0.02, 0.19, 0.131],
    [0.07, 0.181, 0.124],
    [0.11, 0.185, 0.129],
    [0.22, 0.184, 0.128],
    [0.32, 0.207, 0.14],
    [0.4, 0.219, 0.146, 0.01],
    [0.492, 0.229, 0.129],
    [0.531, 0.202, 0.116],
    [0.57, 0.103, 0.085],
    [0.575, 0.088, 0.082],
    [0.565, 0, 0],
  ])
  cyl(body, skin, 0, 0.596, 0, 0.077, 0.174, 18, 0.069)
  const head = group(body, 0, 0.615, 0.019)
  const faceMat = new T.MeshStandardMaterial({
    map: cast,
    roughness: 1,
    emissiveMap: cast,
    emissive: 0x393939,
  })
  const rings = [
    [0, 0.036, 0.04, 0.047],
    [0.015, 0.054, 0.06, 0.031],
    [0.04, 0.07, 0.076, 0.016],
    [0.066, 0.077, 0.085, 0.009],
    [0.09, 0.081, 0.091, 0.005],
    [0.105, 0.082, 0.092, 0.004],
    [0.12, 0.084, 0.091],
    [0.142, 0.084, 0.089],
    [0.155, 0.084, 0.094],
    [0.185, 0.086, 0.092],
    [0.22, 0.081, 0.089],
    [0.25, 0.045, 0.055],
    [0.254, 0, 0],
  ]
  loft(head, faceMat, rings, 40, id)
  oval(head, hair, 0, 0.143, -0.048, 0.086, 0.123, 0.083)
  oval(head, hair, 0, 0.212, -0.016, 0.096, 0.066, 0.117)
  for (let t = 0; t < 8; t++) {
    const a = oval(
      head,
      hair,
      0.053 - t * 0.014,
      0.237 - 0.0008 * t,
      0.03,
      0.037,
      0.035 + 0.008 * Math.sin(t * 0.5),
      0.08,
    )
    a.rotation.z = -0.5
    a.rotation.y = 0.31
  }
  if (female) {
    oval(head, hair, 0, 0.049, -0.102, 0.116, 0.242, 0.062)
    for (const side of [-1, 1]) oval(head, hair, side * 0.086, -0.036, -0.02, 0.035, 0.184, 0.052)
    loft(body, tshirt, [
      [-0.31, 0.24, 0.173],
      [-0.22, 0.234, 0.158],
      [-0.036, 0.219, 0.169],
      [0.12, 0.183, 0.127],
    ])
  } else {
    const collar = mesh(body, new T.TorusGeometry(0.093, 0.009, 6, 32), 0x282a2f, 0, 0.563, 0.006)
    collar.rotation.x = 1.44
    const chain = mesh(body, new T.TorusGeometry(0.119, 0.0029, 5, 42), 0xfac45d, 0, 0.535, 0.025)
    chain.rotation.x = 1.04
    chain.scale.y = 1.24
  }
  for (const side of [-1, 1]) {
    oval(head, skin, side * 0.084, 0.095, -0.002, 0.016, 0.029, 0.017)
    const arm = group(body, side * 0.218, 0.463, 0)
    arms.push(arm)
    loft(arm, tshirt, [
      [-0.17, 0.078, 0.079],
      [-0.161, 0.08, 0.08],
      [-0.05, 0.085, 0.091],
      [0.018, 0.081, 0.088],
      [0.061, 0.061, 0.069],
      [0.076, 0.035, 0.04],
      [0.081, 0, 0],
    ])
    loft(arm, skin, [
      [-0.33, 0.046, 0.049],
      [-0.295, 0.054, 0.055],
      [-0.234, 0.064, 0.069, 0.005],
      [-0.18, 0.069, 0.073],
      [-0.127, 0.067, 0.069],
    ])
    arm.rotation.z = side * 0.145
    const elbow = group(arm, 0, -0.3, 0)
    elbows.push(elbow)
    loft(elbow, skin, [
      [-0.279, 0.031, 0.032],
      [-0.245, 0.033, 0.034],
      [-0.17, 0.041, 0.043],
      [-0.089, 0.055, 0.058],
      [-0.046, 0.056, 0.059],
      [0.006, 0.051, 0.055],
      [0.033, 0.042, 0.043],
    ])
    oval(elbow, skin, 0, -0.305, 0.004, 0.034, 0.061, 0.042)
    for (let k = 0; k < 4; k++)
      oval(elbow, skin, -side * 0.005, -0.355, 0.034 - k * 0.019, 0.014, 0.038 - k * 0.002, 0.011)
    oval(elbow, skin, -side * 0.015, -0.303, 0.04, 0.015, 0.045, 0.016).rotation.x = -0.35
    const leg = group(root, side * 0.098, 0.91, 0)
    legs.push(leg)
    loft(leg, pants, [
      [-0.438, 0.068, 0.076],
      [-0.389, 0.071, 0.08],
      [-0.33, 0.071, 0.084],
      [-0.18, 0.09, 0.105],
      [0, 0.095, 0.101],
      [0.042, 0.084, 0.072],
    ])
    const knee = group(leg, 0, -0.417, 0)
    knees.push(knee)
    loft(knee, pants, [
      [-0.425, 0.049, 0.05],
      [-0.38, 0.054, 0.06],
      [-0.35, 0.051, 0.06],
      [-0.19, 0.065, 0.075, -0.014],
      [-0.117, 0.069, 0.081, -0.014],
      [-0.041, 0.064, 0.075],
      [0.03, 0.071, 0.078],
    ])
    box(knee, 0xe9e2d5, 0, -0.47, 0.041, 0.126, 0.047, 0.269, 0.022)
    box(knee, 0x232326, 0, -0.431, 0.041, 0.125, 0.078, 0.261, 0.032)
    oval(knee, 0x303135, 0, -0.405, 0, 0.061, 0.055, 0.101)
    for (let k = 0; k < 4; k++)
      box(knee, 0xccc5b8, 0, -0.363 - k * 0.008, 0.045 + k * 0.015, 0.066, 0.006, 0.006)
    batch(elbow)
    batch(knee)
  }
  batch(head)
  batch(body)
  if (female) root.scale.set(0.85, 0.945, 0.94)
  root.traverse((c) => {
    if (c.isMesh) c.castShadow = true
  })
  root.userData.pose = (t, stride, amount, run) => {
    body.position.y = 0.927 + 0.006 * Math.sin(t * 2) + Math.abs(Math.sin(stride)) * 0.04 * amount
    body.rotation.x = amount * (run ? 0.21 : 0.06)
    body.rotation.y = Math.sin(stride) * amount * 0.105
    head.rotation.y = Math.sin(t * 1.2) * 0.06
    for (let i = 0; i < 2; i++) {
      const a = stride + Math.PI * i,
        b = Math.sin(a) * amount
      legs[i].rotation.x = b * (run ? 0.8 : 0.5) - 0.06
      knees[i].rotation.x = 0.09 + Math.max(0, Math.cos(a)) * amount * (run ? 1.25 : 0.62)
      arms[i].rotation.x = -b * (run ? 0.78 : 0.47) + 0.1 + amount * 0.23
      elbows[i].rotation.x = -0.2 - amount * (run ? 1.1 : 0.44)
      legs[i].position.y = body.position.y - 0.017
    }
  }
  root.userData.pose(0, 0, 0)
  return root
}

export function vehicle(scene, color, auto = false) {
  const g = group(scene)
  const blackPlate = 0x242529,
    piHalf = Math.PI / 2,
    tyre = 0x121317,
    trim = 0x202229,
    chrome = 0xbcbebd
  const glass = new T.MeshStandardMaterial({ color: 0x344653, metalness: 0.54, roughness: 0.18 })
  const body = new T.MeshStandardMaterial({ color, metalness: 0.48, roughness: 0.21 })
  const rear = paint(0xff2614, false),
    light = paint(0xfff5c3, false)
  if (auto) {
    box(g, body, 0, 0.534, 0, 1.32, 0.67, 2.38, 0.19)
    box(g, 0xf7b211, 0, 1.224, -0.145, 1.36, 1.12, 2.14, 0.22)
    box(g, glass, 0, 1.232, 0.834, 1.188, 0.686, 0.198, 0.088)
    box(g, trim, 0, 1.26, -1.22, 0.78, 0.315, 0.02, 0.01)
    box(g, trim, 0, 0.285, -1.18, 1.21, 0.184, 0.14, 0.035)
    box(g, 0xe6af11, 0, 0.49, -1.203, 0.405, 0.128, 0.025)
    for (const s of [-1, 1]) {
      box(g, trim, s * 0.677, 1.07, -0.117, 0.024, 0.856, 1.48)
      box(g, 0xffba1d, s * 0.699, 1.12, -0.209, 0.025, 0.938, 0.064)
      box(g, light, s * 0.386, 0.59, 1.16, 0.234, 0.147, 0.064)
      box(g, rear, s * 0.511, 0.591, -1.18, 0.128, 0.19, 0.045)
    }
  } else {
    box(g, body, 0, 0.574, 0, 1.884, 0.69, 4.39, 0.214)
    box(g, body, 0, 0.812, 0.105, 1.838, 0.354, 3.91, 0.158)
    const cabin = box(g, glass, 0, 1.17, -0.19, 1.73, 0.7, 2.79, 0.186)
    const pos = cabin.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const k = pos.getY(i) + 0.35
      pos.setZ(i, pos.getZ(i) * (1 - k * 0.586) - k * 0.067)
      pos.setX(i, pos.getX(i) * (1 - k * 0.179))
    }
    cabin.geometry.computeVertexNormals()
    box(g, body, 0, 1.494, -0.229, 1.438, 0.104, 1.76, 0.052)
    box(g, trim, 0, 0.479, 2.19, 1.45, 0.217, 0.05)
    for (let i = 0; i < 4; i++) box(g, chrome, 0, 0.409 + i * 0.048, 2.22, 1.38, 0.012, 0.02)
    for (const s of [-1, 1]) {
      box(g, body, s * 0.804, 1.194, -0.207, 0.084, 0.649, 0.102).rotation.z = s * 0.208
      box(g, body, s * 0.975, 1.069, 0.817, 0.198, 0.103, 0.17, 0.048)
      box(g, light, s * 0.645, 0.766, 2.154, 0.433, 0.112, 0.068, 0.03)
      box(g, rear, s * 0.655, 0.759, -2.16, 0.47, 0.123, 0.085, 0.031)
      box(g, trim, 0, 0.355, s * 2.13, 1.774, 0.138, 0.16, 0.052)
      box(g, 0xf6f3e8, 0, 0.565, s * 2.224, 0.48, 0.127, 0.021)
      for (let k = -4; k <= 4; k++) box(g, blackPlate, k * 0.045, 0.565, s * 2.237, 0.023, 0.071, 0.008)
      box(g, body, 0, 0.885, -2.067, 1.73, 0.047, 0.26, 0.02)
      box(g, chrome, 0, 0.742, -2.201, 0.84, 0.022, 0.015)
      box(g, rear, 0, 1.46, -1.196, 0.45, 0.029, 0.026)
      cyl(g, chrome, s * 0.685, 0.251, -2.104, 0.052, 0.243, 12).rotation.x = piHalf
      for (let i = 0; i < 2; i++) box(g, chrome, s * 0.943, 0.843, 0.047 - i * 0.971, 0.022, 0.042, 0.169)
    }
  }
  for (const s of [-1, 1])
    for (const a of [-1, 1]) {
      const x = auto ? (a > 0 ? 0 : 0.587 * s) : 0.875 * s,
        z = a * (auto ? 0.855 : 1.403),
        r = auto ? 0.239 : 0.327
      if (auto && a === 1 && s === 1) continue
      cyl(g, tyre, x, r, z, r, 0.211, 22).rotation.z = Math.PI / 2
      cyl(g, chrome, x + s * 0.11, r, z, r * 0.65, 0.03, 18).rotation.z = Math.PI / 2
      cyl(g, trim, x + s * 0.13, r, z, r * 0.48, 0.026, 18).rotation.z = Math.PI / 2
      for (let k = 0; k < 4; k++) box(g, chrome, x + s * 0.153, r, z, 0.021, 0.028, r).rotation.x = k * 0.785
    }
  batch(g)
  g.traverse((c) => {
    if (c.isMesh) c.castShadow = true
  })
  return g
}
