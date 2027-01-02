import * as T from 'three'
import { box, cyl, mesh, paint, group, batch } from './models'

export function roadBike(scene) {
  const root = group(scene),
    black = 0x18191f,
    steel = new T.MeshStandardMaterial({ color: 0x8c969a, metalness: 0.67, roughness: 0.37 }),
    red = new T.MeshPhysicalMaterial({
      color: 0x8d231c,
      clearcoat: 1,
      clearcoatRoughness: 0.13,
      metalness: 0.21,
      roughness: 0.21,
    })
  root.userData.kind = 'bike'
  const wheels = []
  function rod(a, b, size, mat) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      p = start.clone().lerp(end, 0.5)
    const v = cyl(root, mat, p.x, p.y, p.z, size, start.distanceTo(end), 10)
    v.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
  }
  for (const z of [-0.74, 0.74]) {
    const wheel = group(root, 0, 0.321, z)
    wheels.push(wheel)
    for (const [r, thick, color] of [
      [0.257, 0.069, black],
      [0.208, 0.02, steel],
      [0.122, 0.014, steel],
    ]) {
      mesh(wheel, new T.TorusGeometry(r, thick, 12, 38), color).rotation.y = Math.PI / 2
    }
    cyl(wheel, steel, 0, 0, 0, 0.059, 0.175, 16).rotation.z = Math.PI / 2
    for (let j = 0; j < 9; j++) box(wheel, steel, 0, 0, 0, 0.016, 0.41, 0.01).rotation.x = (j * Math.PI) / 9
    batch(wheel)
  }
  for (const k of [-1, 1]) {
    const x = 0.105 * k
    rod([x, 0.32, 0.74], [x, 1.08, 0.455], 0.025, steel)
    rod([x, 0.32, -0.74], [x, 0.74, -0.38], 0.033, steel)
    rod([x, 0.32, -0.74], [x, 0.37, 0.12], 0.043, black)
    rod([x, 0.4, -0.06], [x, 0.96, 0.4], 0.033, black)
    rod([x, 0.92, 0.45], [x, 0.58, 0.28], 0.032, black)
    rod([x, 0.42, 0.15], [x, 0.73, -0.84], 0.023, black)
    rod([0, 1.07, 0.45], [k * 0.33, 1.04, 0.36], 0.023, steel)
    rod([k * 0.24, 1.04, 0.38], [k * 0.32, 1.29, 0.42], 0.011, black)
    box(root, steel, k * 0.33, 1.3, 0.42, 0.124, 0.084, 0.04, 0.02)
    box(root, black, k * 0.21, 0.326, 0.01, 0.15, 0.046, 0.075)
    box(root, paint(0xffb331, false), k * 0.15, 0.736, -0.938, 0.079, 0.058, 0.062, 0.016)
  }
  box(root, red, 0, 0.77, 0.205, 0.395, 0.32, 0.513, 0.12)
  box(root, black, 0, 0.714, -0.35, 0.343, 0.141, 0.926, 0.067).rotation.x = 0.09
  box(root, red, 0, 0.68, -0.742, 0.302, 0.13, 0.38, 0.047)
  box(root, black, 0, 0.443, 0.07, 0.392, 0.376, 0.461, 0.093)
  for (let i = 0; i < 7; i++) box(root, steel, 0, 0.411 + 0.032 * i, 0.166, 0.415, 0.014, 0.28)
  cyl(root, steel, 0.194, 0.31, -0.546, 0.063, 0.8, 16).rotation.x = Math.PI / 2
  cyl(root, black, 0.194, 0.31, -0.954, 0.047, 0.02, 16).rotation.x = Math.PI / 2
  for (const [z, r, mat] of [
    [0.607, 0.132, steel],
    [0.629, 0.109, paint(0xffe4a7, false)],
  ])
    cyl(root, mat, 0, 0.944, z, r, 0.042, 24).rotation.x = Math.PI / 2
  box(root, paint(0xff3731, false), 0, 0.735, -0.947, 0.17, 0.063, 0.038, 0.017)
  box(root, 0xece4c2, 0, 0.618, -0.942, 0.184, 0.09, 0.012)

  batch(root)
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  root.userData.roll = (ds) => wheels.forEach((w) => (w.rotation.x += ds / 0.326))
  return root
}

export function drone(parent) {
  const root = group(parent)
  const dark = 0x252a34,
    aluminium = 0x727e86,
    laser = paint(0xff3031, false)
  box(root, dark, 0, 0, 0, 0.5, 0.29, 0.34, 0.079)
  box(root, aluminium, 0, 0.076, 0, 0.54, 0.1, 0.36, 0.046)
  cyl(root, dark, 0, 0, 0.2, 0.123, 0.14, 28).rotation.x = Math.PI / 2
  cyl(root, laser, 0, 0, 0.29, 0.084, 0.051, 28).rotation.x = Math.PI / 2
  const blades = []
  for (const k of [-1, 1]) {
    box(root, aluminium, k * 0.32, 0, 0, 0.31, 0.06, 0.082).rotation.z = k * 0.25
    const rotor = group(root, k * 0.487, 0.07, 0)
    mesh(root, new T.TorusGeometry(0.206, 0.027, 10, 26), dark, k * 0.487, 0.07, 0).rotation.x = Math.PI / 2
    box(root, laser, k * 0.487, 0.074, 0.2, 0.122, 0.022, 0.032)
    for (let j = 0; j < 3; j++)
      box(rotor, aluminium, 0, 0, 0, 0.372, 0.016, 0.025).rotation.y = (j * Math.PI) / 3
    blades.push(rotor)
  }
  batch(root)
  root.userData.spin = (t) => blades.forEach((r, i) => (r.rotation.y = t * (i ? 29 : -29)))
  return root
}

// Short, gravity-driven trails share one buffer for both the rescue and the playable fight.
export function createImpacts(scene) {
  const count = 78
  const vertices = new Float32Array(count * 6)
  const colors = new Float32Array(count * 6)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  const sparks = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  sparks.frustumCulled = false
  const bolt = mesh(scene, new T.SphereGeometry(0.023, 8, 6), paint(0xff9652, false))
  bolt.scale.z = 11
  bolt.visible = sparks.visible = false
  scene.add(sparks)
  const fragments = Array.from({ length: count }, () => ({
    position: new T.Vector3(),
    velocity: new T.Vector3(),
    life: 0,
  }))
  let cursor = 0,
    shooting = false
  return {
    clear() {
      for (const p of fragments) p.life = 0
      shooting = false
      bolt.visible = sparks.visible = false
    },
    shot(from, to, t) {
      shooting = true
      bolt.position.lerpVectors(from, to, t)
      bolt.lookAt(to)
    },
    burst(position) {
      for (let i = 0; i < 35; i++) {
        const p = fragments[cursor++ % count]
        p.position.copy(position)
        p.velocity.set((Math.random() - 0.5) * 3.6, Math.random() * 3.6 - 0.65, (Math.random() - 0.5) * 2.4)
        p.life = 0.22 + Math.random() * 0.58
      }
    },
    frame(dt) {
      bolt.visible = shooting
      shooting = false
      let alive = 0
      for (const p of fragments) {
        if ((p.life -= dt) <= 0) continue
        const i = alive++ * 6
        p.position.toArray(vertices, i)
        p.velocity.y -= dt * 5.3
        p.position.addScaledVector(p.velocity, dt)
        p.position.toArray(vertices, i + 3)
        const intensity = Math.min(1, p.life * 3)
        colors.set([0.6 * intensity, 0.08 * intensity, 0, intensity, intensity * 0.68, 0.23 * intensity], i)
      }
      sparks.visible = alive > 0
      geometry.setDrawRange(0, alive * 2)
      geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true
    },
  }
}
