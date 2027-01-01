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
    expression = [],
    round = [],
    brows = [],
    eyes = []
  // Soften the corners of a smile and draw up the inner brows in serious
  // beats. The inner lip strip follows exactly the same displacement.
  const center = vertices[13][0]
  const lipHeight = vertices[13][1]
  function vowel(x, y) {
    const dx = x - center,
      w = Math.exp(-(((y - lipHeight) / 0.019) ** 2 + (dx / 0.046) ** 4))
    return [-dx * 0.27 * w, 0, 0.004 * w]
  }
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
    round.push(...vowel(x, y))
    const eyeX = x < 0 ? vertices[159][0] : vertices[386][0],
      eyeY = x < 0 ? vertices[159][1] : vertices[386][1]
    const brow = Math.exp(-(((x - eyeX) / 0.027) ** 2 + ((y - eyeY - 0.014) / 0.009) ** 2))
    brows.push(0, 0.0045 * brow, 0)
    const eye = Math.exp(-(((x - eyeX) / 0.015) ** 2 + ((y - eyeY + 0.005) / 0.008) ** 2))
    eyes.push(0.0026 * eye, 0, 0)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [jaw, blink, expression, round, brows, eyes].map(
    (arr) => new T.Float32BufferAttribute(arr, 3),
  )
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
    lips = [],
    purse = []
  for (let i = 0; i < upper.length; i++) {
    for (const [j, k] of [0, 0.22, 0.5, 1].entries()) {
      const a = vertices[upper[i]],
        b = vertices[lower[i]],
        l = (n) => T.MathUtils.lerp(a[n], b[n], k)
      mouth.push(l(0), l(1), l(2) - 0.00045)
      open.push(0, -l(5), -l(5) * 0.22)
      lips.push(...concern(l(0), l(1)))
      purse.push(...vowel(l(0), l(1)))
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
    new T.Float32BufferAttribute(purse, 3),
  ]
  const inside = new T.Mesh(cavity, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  parent.add(inside)
  let gaze = 0
  return (t, level, mood = 0, rounding = 0, target = 0) => {
    const shift = 0.14 * Math.sin(t * 2.2) + 0.09 * Math.tanh(Math.sin(t * 2.91) * 7)
    gaze += 0.31 * (target + shift - gaze)
    face.morphTargetInfluences[5] = gaze
    face.morphTargetInfluences[4] = level * 0.53 + 0.16 * Math.sin(t * 2.18) + 0.31 * mood
    face.morphTargetInfluences[3] = inside.morphTargetInfluences[2] = rounding * level
    face.morphTargetInfluences[2] = inside.morphTargetInfluences[1] = mood
    face.morphTargetInfluences[0] = inside.morphTargetInfluences[0] = level
    face.morphTargetInfluences[1] = Math.max(
      0,
      1 - Math.abs(((t + 0.41 * Math.sin(t * 0.65) + actor * 0.52) % 3.76) - 2.6) * 10,
    )
  }
}
