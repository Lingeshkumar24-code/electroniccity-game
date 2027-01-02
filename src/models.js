import { attachArm, attachEar } from './anatomy'
import { makeFace } from './face'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const materials = new Map(),
  solidPaint = new WeakSet()
export function paint(color, lit = true) {
  if (color.isMaterial) return color
  const key = color + lit
  if (!materials.has(key))
    materials.set(
      key,
      lit ? new T.MeshStandardMaterial({ color, roughness: 0.78 }) : new T.MeshBasicMaterial({ color }),
    )
  if (lit) solidPaint.add(materials.get(key))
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
const streetPaint = new T.MeshStandardMaterial({ roughness: 0.78, vertexColors: true })
const doublePaint = streetPaint.clone()
doublePaint.side = T.DoubleSide
// Batch rigid parts by material, leaving joint pivots and vehicle transforms independent.
export function batch(g, spatial = false) {
  const sets = new Map()
  for (const a of [...g.children]) {
    if (!a.isMesh || a.isSkinnedMesh || a.material.transparent) continue
    a.updateMatrix()
    const geom = a.geometry.clone()
    geom.applyMatrix4(a.matrix)
    let material = a.material,
      region = ''
    // Break the street mesh into independently culled blocks. Preserve UVs,
    // normals and individual paint colours while sharing one shader per block.
    if (solidPaint.has(material) && !geom.attributes.color) {
      const color = new Float32Array(geom.attributes.position.count * 3)
      for (let i = 0; i < color.length; i += 3) material.color.toArray(color, i)
      geom.setAttribute('color', new T.BufferAttribute(color, 3))
      material = material.side === T.DoubleSide ? doublePaint : streetPaint
      if (spatial) {
        geom.computeBoundingSphere()
        const { center, radius } = geom.boundingSphere
        region = radius > 24 ? 'large' : Math.round(center.x / 48) + ',' + Math.round(center.z / 48)
      }
    }
    // Indexed surfaces share vertices. Only combine compatible layouts.
    const key = material.id + '/' + region + '/' + Object.keys(geom.attributes).sort().join(',')
    if (!sets.has(key)) sets.set(key, { material, parts: [] })
    sets.get(key).parts.push(geom)
    g.remove(a)
  }
  for (const { material, parts } of sets.values()) {
    if (parts.some((p) => p.index))
      for (const part of parts) {
        if (!part.index) part.setIndex(Array.from({ length: part.attributes.position.count }, (_, i) => i))
      }
    const joined = parts.length === 1 ? parts[0] : mergeGeometries(parts)
    mesh(g, joined, material)
  }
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
      const cloth = 188 + 30 * Math.random() + 7 * Math.cos(x * 1.6 + y * 0.11)
      const slope = 14 * Math.cos(x * 0.024) + 17 * Math.sin(x * 0.012)
      const folds = Math.sin((y + slope) * 0.173 + Math.sin(0.034 * x)) * Math.cos((y + 2 * slope) * 0.084)
      const shadows = 26 * folds * (0.28 + 0.72 * Math.pow(y / 512, 3))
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
function joint(parent, x, y, z) {
  const node = new T.Bone()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
export function human(scene, cast, id = 0, shirtColor, detailed = !shirtColor) {
  const root = group(scene),
    female = id % 2,
    body = joint(root, 0, 0.927, 0),
    arms = [],
    legs = [],
    knees = [],
    feet = [],
    elbows = [],
    grips = []
  const skin = female ? 0xb87858 : 0x98573c,
    hair = 0x161216,
    cloth = shirtColor || [0x63666f, 0x087a75, 0x7c3337, 0xf8a522][id],
    pants = cast?.userData?.leads ? (id === 1 ? 0xf4e8d8 : 0x6381a3) : female ? 0x28202b : 0x1b2436
  const tshirt = new T.MeshStandardMaterial({ color: cloth, map: jersey, roughness: 1 })
  // Elliptic cross sections follow the pelvis, ribcage, chest and shoulder line.
  loft(body, tshirt, [
    [-0.085, 0.219, 0.149],
    [-0.069, 0.22, 0.151],
    [-0.05, 0.215, 0.151],
    [-0.035, 0.219, 0.151],
    [0.02, 0.206, 0.144],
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
  // Transition from trapezius to the jaw with a softer shadow below the chin.
  const neckColor = new T.Color(female ? 0xa96241 : 0x98583c)
  const neck = loft(body, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), [
    [0.53, 0.121, 0.096, -0.009],
    [0.568, 0.083, 0.079, -0.008],
    [0.59, 0.073, 0.067, -0.006],
    [0.623, 0.065, 0.062, -0.01],
    [0.664, 0.069, 0.062, -0.006],
    [0.706, 0.068, 0.058, -0.006],
  ])
  const neckRGB = []
  for (const shade of [0.82, 0.86, 0.83, 0.52, 0.46, 0.61])
    for (let n = 0; n <= 24; n++) neckRGB.push(...neckColor.clone().multiplyScalar(shade).toArray())
  neck.geometry.setAttribute('color', new T.Float32BufferAttribute(neckRGB, 3))
  const head = joint(body, 0, 0.615, 0.019)
  const skull = new T.MeshStandardMaterial({ color: hair, roughness: 0.92, map: jersey })
  oval(head, skin, 0, 0.104, -0.016, 0.084, 0.104, 0.077)
  oval(head, skin, 0, 0.071, 0.016, 0.073, 0.065, 0.048)
  oval(head, skull, 0, 0.155, -0.048, 0.091, 0.117, 0.085)
  oval(head, skull, 0, 0.2, -0.012, 0.092, 0.071, 0.075)
  for (let j = 0; j < 11; j++) {
    const side = j / 10 - 0.5
    const curl = oval(
      head,
      skull,
      side * (id === 0 ? 0.108 : 0.13),
      0.23 - side * side * (id === 0 ? 0.143 : 0.109),
      -0.011 + 0.008 * Math.cos(j),
      0.034,
      0.039,
      0.073,
    )
    curl.rotation.set(-0.17, 0.23, -0.67)
  }
  if (detailed) {
    oval(head, skull, 0, 0.117, -0.057, 0.082, 0.091, 0.071)
    oval(head, skull, 0, 0.164, -0.018, 0.09, 0.059, 0.078)
    // Follow the temples, hairline and nape with thin swept locks.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 22; j++) {
        const t = j / 21
        const path = new T.CatmullRomCurve3([
          new T.Vector3(side * (0.063 - 0.046 * t), 0.201 + 0.052 * t, 0.043 + 0.003 * Math.cos(j)),
          new T.Vector3(side * (0.086 - 0.019 * t), 0.164 + 0.075 * t, 0.024),
          new T.Vector3(side * (0.086 - 0.012 * t), 0.137 + 0.072 * t, -0.016),
          new T.Vector3(side * (0.08 - 0.015 * t), 0.116 + 0.063 * t, -0.059),
          new T.Vector3(side * (0.042 - 0.021 * t), 0.105 + 0.054 * t, -0.095),
        ])
        mesh(
          head,
          new T.TubeGeometry(path, 10, 0.0025 + 0.0019 * t, 5, false),
          j % 4 === 1 ? 0x28211f : 0x161313,
        )
      }
    }
  }
  if (!detailed) {
    oval(head, skin, 0, 0.11, 0.036, 0.078, 0.094, 0.058)
    oval(head, skin, 0, 0.088, 0.089, 0.015, 0.024, 0.019)
    for (const side of [-1, 1]) {
      oval(head, hair, side * 0.033, 0.114, 0.088, 0.013, 0.005, 0.005)
      oval(head, hair, side * 0.033, 0.129, 0.086, 0.02, 0.004, 0.005)
    }
    oval(head, 0x713a2a, 0, 0.052, 0.079, 0.022, 0.004, 0.007)
  }
  if (female) {
    oval(head, hair, 0, 0.049, -0.102, 0.116, 0.242, 0.062)
    if (!cast?.userData?.leads)
      for (const side of [-1, 1]) oval(head, hair, side * 0.086, -0.036, -0.02, 0.035, 0.184, 0.052)
    loft(body, tshirt, [
      [-0.31, 0.24, 0.173],
      [-0.22, 0.234, 0.158],
      [-0.036, 0.219, 0.169],
      [0.12, 0.183, 0.127],
    ])
  } else {
    const collar = mesh(body, new T.TorusGeometry(0.091, 0.006, 8, 32), 0x39393f, 0, 0.575, 0.002)
    collar.rotation.x = 1.66
    if (!shirtColor) {
      const path = new T.CatmullRomCurve3(
        [
          [-0.074, 0.589, -0.024],
          [-0.081, 0.576, 0.042],
          [-0.079, 0.547, 0.095],
          [-0.047, 0.507, 0.127],
          [0, 0.483, 0.137],
          [0.047, 0.507, 0.127],
          [0.079, 0.547, 0.095],
          [0.081, 0.576, 0.042],
          [0.074, 0.589, -0.024],
        ].map((p) => new T.Vector3(...p)),
      )
      mesh(
        body,
        new T.TubeGeometry(path, 48, 0.00165, 6),
        new T.MeshStandardMaterial({ color: 0xe2cda6, roughness: 0.23, metalness: 0.3 }),
      )
    }
  }
  for (const side of [-1, 1]) {
    attachEar(head, side, female, skin)
    const arm = joint(body, side * 0.206, 0.46, 0)
    arms.push(arm)
    loft(arm, tshirt, [
      [-0.174, 0.069, 0.074],
      [-0.17, 0.077, 0.082],
      [-0.165, 0.077, 0.082],
      [-0.161, 0.08, 0.08],
      [-0.05, 0.085, 0.091],
      [0.018, 0.081, 0.088],
      [0.061, 0.058, 0.067, 0, -side * 0.021],
      [0.076, 0.049, 0.043, 0, -side * 0.037],
      [0.084, 0, 0, 0, -side * 0.056],
    ])
    const elbow = joint(arm, 0, -0.3, 0)
    elbows.push(elbow)
    grips.push(attachArm(arm, elbow, side, female, skin))
    const leg = joint(root, side * 0.098, 0.91, 0)
    legs.push(leg)
    loft(leg, pants, [
      [-0.438, 0.068, 0.076],
      [-0.389, 0.071, 0.08],
      [-0.33, 0.071, 0.084],
      [-0.18, 0.09, 0.105],
      [-0.089, 0.091, 0.098],
      [0, 0.082, 0.084],
      [0.015, 0.073, 0.063],
    ])
    if (id === 0) {
      leg.scale.x = 1.075
      leg.scale.z = 1.05
    }
    const knee = joint(leg, 0, -0.417, 0)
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
    const ankle = joint(knee, 0, -0.4, 0)
    feet.push(ankle)
    box(ankle, 0xe9e2d5, 0, -0.07, 0.041, 0.126, 0.047, 0.269, 0.022)
    box(ankle, 0x232326, 0, -0.031, 0.041, 0.125, 0.078, 0.261, 0.032)
    oval(ankle, 0x303135, 0, -0.005, 0, 0.061, 0.055, 0.101)
    for (let k = 0; k < 4; k++)
      box(ankle, 0xccc5b8, 0, 0.037 - k * 0.008, 0.045 + k * 0.015, 0.066, 0.006, 0.006)
    batch(ankle)
    batch(elbow)
    batch(knee)
  }
  batch(head)
  const animate = detailed ? makeFace(head, cast, id) : null
  head.scale.setScalar(1.052)
  batch(body)
  if (female) root.scale.set(0.79, 0.94, 0.88)
  Object.assign(root.userData, { legs, knees, feet, grips })
  root.userData.head = head
  root.userData.body = body
  root.userData.arms = arms
  root.userData.elbows = elbows
  root.traverse((c) => {
    if (c.isMesh) c.castShadow = true
  })
  root.userData.pose = (t, stride, amount, run, voice = 0, sit = false, driving = false, mood = 0) => {
    animate?.(t, voice, mood, root.userData.round, root.userData.gaze, root.userData.anger)
    const breath = Math.sin(t * 1.63 + id * 0.76 + 0.26 * Math.sin(t * 0.72))
    const sway = Math.cos(stride) * amount
    const bounce = 0.5 - 0.5 * Math.cos(stride * 2 - 0.24)
    body.position.y = sit ? 0.505 : 0.915 + breath * 0.004 + (bounce * (run ? 0.071 : 0.031) - 0.022) * amount
    body.position.x = 0.017 * sway + 0.005 * Math.sin(t * 1.5) * (1 - amount)
    body.rotation.set(
      sit ? 0.08 : amount * (run ? 0.19 : 0.055) + 0.012 * breath,
      Math.cos(stride - 0.25) * amount * 0.124,
      -0.029 * sway + 0.012 * breath,
    )
    head.rotation.set(
      (sit && !driving ? 0.135 : 0) - body.rotation.x * 0.48 + 0.018 * breath + voice * 0.066,
      Math.sin(t * 1.2) * 0.046 - body.rotation.y * 0.57,
      Math.sin(t * 0.89) * 0.029,
    )
    for (let i = 0; i < 2; i++) {
      grips[i](
        driving
          ? 0.88
          : run
            ? 0.68
            : 0.22 + 0.045 * Math.sin(t * 1.63 + i * 2) + 0.09 * amount - 0.13 * voice,
      )
      const a = stride + Math.PI * i,
        side = i ? 1 : -1
      // Two-link leg, heel plant and bent recovery. Ankles counter-rotate.
      const cycle = (a / (Math.PI * 2)) % 1,
        contact = run ? 0.38 : 0.56
      const phase = cycle < contact ? cycle / contact : (cycle - contact) / (1 - contact)
      const swing = cycle >= contact
      const reach = (run ? 0.412 : 0.356) * amount
      const z = swing ? -reach * Math.cos(phase * Math.PI) : reach * (1 - 2 * phase)
      const lift = swing ? Math.sin(Math.PI * phase) * amount * (run ? 0.32 : 0.133) : 0
      const h = body.position.y - 0.11 - lift
      const flex = Math.acos(
        T.MathUtils.clamp((h * h + z * z - 0.417 ** 2 - 0.4 ** 2) / (2 * 0.417 * 0.4), -0.998, 0.999),
      )
      const hip = -Math.atan2(z, h) - Math.atan2(0.4 * Math.sin(flex), 0.417 + 0.4 * Math.cos(flex))
      legs[i].rotation.y = legs[i].rotation.z = 0
      legs[i].rotation.x = sit ? -1.52 : hip
      knees[i].rotation.x = sit ? 1.53 : flex
      legs[i].position.y = body.position.y - 0.017
      const roll = swing
        ? lift * (run ? 2.4 : 1.84)
        : amount * (0.23 * Math.pow(phase, 6) - 0.14 * Math.pow(1 - phase, 6))
      feet[i].rotation.x = sit ? 0 : -hip - flex + roll
      const armSwing = Math.cos(a - 0.32) * amount
      const press = Math.sin(t * 6 + i * 4) * 0.026 + Math.sin(t * 9 + i * 3) * 0.012
      arms[i].rotation.x = sit
        ? driving
          ? -0.42
          : -0.58 + press
        : armSwing * (run ? 0.86 : 0.44) + 0.082 + amount * (run ? 0.37 : 0.14) + side * 0.02 * breath
      arms[i].rotation.z = side * (sit ? -0.063 : 0.102 + 0.022 * breath + 0.052 * amount)
      arms[i].rotation.y = -side * (0.11 + 0.12 * amount + 0.035 * Math.sin(t * 1.26))
      arms[i].rotation.x += 0.026 * Math.sin(t * 1.07 + i * 1.9) * (1 - amount)
      for (const twist of elbows[i].userData.roll) twist.quaternion.identity()
      elbows[i].rotation.z = 0
      elbows[i].rotation.y = sit && !driving ? -side * 0.18 : side * (0.11 + 0.04 * Math.cos(t * 1.16))
      elbows[i].rotation.x = sit
        ? driving
          ? -1.08
          : -1.47 - press * 0.26
        : -0.24 - amount * (run ? 1.12 : 0.45) - voice * 0.09
    }
  }
  root.userData.pose(0, 0, 0)
  return root
}

export function vehicle(scene, color, auto = false, playable = false) {
  const g = group(scene)
  g.userData.kind = auto ? 'auto' : 'car'
  const blackPlate = 0x242529,
    piHalf = Math.PI / 2,
    tyre = 0x121317,
    trim = 0x202229,
    chrome = 0xbcbebd
  const glass = new T.MeshStandardMaterial({ color: 0x344653, metalness: 0.54, roughness: 0.18 })
  const body = new T.MeshPhysicalMaterial({
    color,
    metalness: 0.48,
    roughness: 0.27,
    clearcoat: 0.87,
    clearcoatRoughness: 0.12,
  })
  const rear = paint(0xff2614, false),
    light = paint(0xfff5c3, false)
  if (auto) {
    const yellow = new T.MeshStandardMaterial({ color: 0xffb711, roughness: 0.53 })
    const green = body
    box(g, trim, 0, 0.321, -0.23, 1.39, 0.24, 2.27, 0.11)
    box(g, green, 0, 0.59, -0.95, 1.45, 0.73, 0.89, 0.155)
    box(g, yellow, 0, 1.685, -0.16, 1.49, 0.28, 2.52, 0.135)
    box(g, yellow, 0, 1.2, -1.304, 1.456, 0.946, 0.191, 0.091)
    box(g, trim, 0, 1.264, -1.401, 1.01, 0.426, 0.053, 0.024)
    box(g, glass, 0, 1.264, -1.435, 0.92, 0.355, 0.027, 0.012)
    box(g, green, 0, 0.593, 0.898, 1.38, 0.59, 0.389, 0.17)
    box(g, glass, 0, 1.255, 1.002, 1.256, 0.722, 0.078, 0.036).rotation.x = -0.13
    box(g, trim, 0, 1.099, 1.073, 0.66, 0.026, 0.02).rotation.z = 0.37
    box(g, trim, 0, 0.592, -0.761, 1.27, 0.192, 0.42, 0.08)
    box(g, trim, 0, 0.81, -0.981, 1.26, 0.5, 0.126, 0.06)
    box(g, trim, 0, 0.576, 0.167, 0.66, 0.18, 0.46, 0.076)
    box(g, trim, 0, 0.86, -0.092, 0.65, 0.52, 0.11, 0.05)
    box(g, trim, 0, 0.23, -1.366, 1.4, 0.12, 0.107, 0.05)
    for (let i = 0; i < 5; i++) box(g, trim, 0, 0.635 - i * 0.044, -1.408, 0.64, 0.021, 0.018)
    box(g, 0xfaba12, 0, 0.349, -1.42, 0.45, 0.147, 0.025)
    for (let i = -4; i <= 4; i++) box(g, trim, i * 0.046, 0.349, -1.437, 0.023, 0.08, 0.009)
    for (const s of [-1, 1]) {
      box(g, green, s * 0.65, 0.414, -0.114, 0.106, 0.101, 1.824)
      box(g, yellow, s * 0.687, 1.204, -1.007, 0.08, 0.911, 0.54, 0.037)
      box(g, trim, s * 0.704, 1.03, -0.228, 0.073, 1.19, 0.077)
      box(g, yellow, s * 0.635, 1.264, 1, 0.098, 0.92, 0.117).rotation.x = -0.13
      box(g, chrome, s * 0.703, 0.874, 0.795, 0.08, 1.366, 0.08)
      box(g, trim, s * 0.824, 1.22, 0.803, 0.195, 0.168, 0.105, 0.043)
      cyl(g, light, s * 0.462, 0.647, 1.102, 0.122, 0.062, 20).rotation.x = piHalf
      box(g, rear, s * 0.573, 0.549, -1.392, 0.129, 0.24, 0.045, 0.018)
      box(g, 0xff9800, s * 0.573, 0.697, -1.392, 0.13, 0.07, 0.045)
      box(g, yellow, s * 0.71, 0.665, -0.908, 0.026, 0.065, 0.721)
      cyl(g, chrome, s * 0.11, 0.386, 1.008, 0.036, 0.52).rotation.x = -0.26
    }
    box(g, green, 0, 0.489, 1.135, 0.306, 0.115, 0.569, 0.054)
    cyl(g, trim, 0, 0.868, 0.606, 0.034, 0.787).rotation.z = piHalf
    const name = document.createElement('canvas')
    name.width = 512
    name.height = 80
    const ink = name.getContext('2d')
    ink.fillStyle = '#077048'
    ink.fillRect(0, 0, 512, 80)
    ink.fillStyle = 'white'
    ink.font = 'bold 46px sans-serif'
    ink.textAlign = 'center'
    ink.fillText('NAMMA   BENGALURU', 256, 57, 478)
    const livery = new T.CanvasTexture(name)
    livery.colorSpace = T.SRGBColorSpace
    mesh(
      g,
      new T.PlaneGeometry(1.179, 0.184),
      new T.MeshBasicMaterial({ map: livery }),
      0,
      0.89,
      -1.42,
    ).rotation.y = Math.PI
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
  const wheels = []
  for (const s of [-1, 1])
    for (const a of [-1, 1]) {
      const x = auto ? (a > 0 ? 0 : 0.587 * s) : 0.875 * s,
        z = a * (auto ? (a > 0 ? 1.11 : 0.914) : 1.403),
        r = auto ? 0.239 : 0.327
      if (auto && a === 1 && s === 1) continue
      const hub = playable ? group(g, x, r, z) : g
      const rim = playable ? group(hub) : g
      const cx = playable ? 0 : x,
        cy = playable ? 0 : r,
        cz = playable ? 0 : z
      cyl(rim, tyre, cx, cy, cz, r, 0.211, 22).rotation.z = Math.PI / 2
      for (const side of auto && a > 0 ? [-1, 1] : [s]) {
        cyl(rim, chrome, cx + side * 0.11, cy, cz, r * 0.65, 0.03, 18).rotation.z = Math.PI / 2
        cyl(rim, trim, cx + side * 0.13, cy, cz, r * 0.48, 0.026, 18).rotation.z = Math.PI / 2
        for (let k = 0; k < 4; k++)
          box(rim, chrome, cx + side * 0.153, cy, cz, 0.021, 0.028, r).rotation.x = k * 0.785
      }
      if (playable) {
        batch(rim)
        wheels.push({ hub, rim, r, front: a > 0 })
      }
    }
  if (playable)
    g.userData.roll = (travel, steer, dt) => {
      for (const { hub, rim, r, front } of wheels) {
        rim.rotation.x += travel / r
        if (front) hub.rotation.y += (-steer * 0.46 - hub.rotation.y) * Math.min(1, dt * 11)
      }
    }
  batch(g)
  g.traverse((c) => {
    if (c.isMesh) c.castShadow = true
  })
  return g
}
