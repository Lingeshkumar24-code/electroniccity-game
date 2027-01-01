import * as T from 'three'
import faces from './faces.json'

// Project the actor's photo onto a measured head surface. Jaw and eyelids
// move in local 3D space, independently of the neck and torso animation.
export function makeFace(parent, atlas, actor) {
  const leads = atlas.userData.leads,
    slot = actor === 1 ? 0 : 1
  const { vertices, index } = leads ? leads[slot] : faces[actor]
  const pos = [],
    uv = [],
    jaw = [],
    blink = [],
    expression = []
  // Soften the corners of a smile and draw up the inner brows in serious
  // beats. The inner lip strip follows exactly the same displacement.
  const center = vertices[13][0]
  function concern(x, y) {
    const dx = x - center
    const corner = Math.exp(-(((Math.abs(dx) - 0.034) / 0.018) ** 2 + ((y - 0.055) / 0.024) ** 2))
    const brow = Math.exp(-(((Math.abs(dx) - 0.017) / 0.017) ** 2 + ((y - 0.15) / 0.013) ** 2))
    return [-dx * 0.14 * corner, 0.004 * brow - (actor % 2 ? 0.009 : 0.004) * corner, 0]
  }
  for (const [x, y, z, u, v, open, close] of vertices) {
    pos.push(x, y, z)
    if (leads) uv.push((slot + u) / 2, 1 - v)
    else uv.push(((actor % 2) + u) / 2, 1 - (Math.floor(actor / 2) + v) / 2)
    jaw.push(0, -open, -open * 0.22)
    blink.push(0, close, 0)
    expression.push(...concern(x, y))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [jaw, blink, expression].map((arr) => new T.Float32BufferAttribute(arr, 3))
  const face = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map: atlas, roughness: 0.89, emissiveMap: atlas, emissive: 0x585858 }),
  )
  parent.add(face)
  const upper = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308]
  const lower = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]
  // Form a curved mouth cavity between inner lip contours.
  const cavity = new T.BufferGeometry(),
    mouth = [],
    ids = [],
    open = [],
    colors = [],
    lips = []
  for (let i = 0; i < upper.length; i++) {
    for (const [j, k] of [0, 0.22, 0.5, 1].entries()) {
      const a = vertices[upper[i]],
        b = vertices[lower[i]],
        l = (n) => T.MathUtils.lerp(a[n], b[n], k)
      mouth.push(l(0), l(1), l(2) - 0.00045)
      open.push(0, -l(5), -l(5) * 0.22)
      lips.push(...concern(l(0), l(1)))
      colors.push(...new T.Color([0x815550, 0xbf9b83, 0x27111a, 0x57272b][j]).toArray())
      const cur = i * 4 + j
      if (i && j) ids.push(cur - 5, cur - 4, cur, cur - 5, cur, cur - 1)
    }
  }
  cavity.setAttribute('position', new T.Float32BufferAttribute(mouth, 3))
  cavity.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  cavity.setIndex(ids)
  cavity.morphTargetsRelative = true
  cavity.morphAttributes.position = [
    new T.Float32BufferAttribute(open, 3),
    new T.Float32BufferAttribute(lips, 3),
  ]
  const inside = new T.Mesh(cavity, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  parent.add(inside)
  return (t, level, mood = 0) => {
    face.morphTargetInfluences[2] = inside.morphTargetInfluences[1] = mood
    face.morphTargetInfluences[0] = inside.morphTargetInfluences[0] = level
    face.morphTargetInfluences[1] = Math.max(0, 1 - Math.abs(((t + actor * 0.52) % 3.76) - 2.6) * 10)
  }
}
