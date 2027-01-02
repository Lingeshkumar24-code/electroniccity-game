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
    eyes = [],
    smile = [],
    frown = []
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
    // Blend the low-depth portion of the portrait into a rounded cheek.
    const fade =
      (1 - T.MathUtils.smoothstep(z, 0.002, 0.044)) *
      T.MathUtils.smoothstep(Math.abs(x), 0.046, 0.077) *
      (1 - T.MathUtils.smoothstep(y, 0.103, 0.146))
    const contour = 0.082 - 0.39 * Math.max(0, 0.082 - y) - 2.4 * (z - 0.001) ** 2
    pos.push(T.MathUtils.lerp(x, Math.sign(x) * contour, fade * 0.89), y, z)
    if (leads) uv.push((slot + u) / 2, 1 - v)
    else uv.push(((actor % 2) + u) / 2, 1 - (Math.floor(actor / 2) + v) / 2)
    jaw.push(0, -open, -open * 0.22)
    blink.push(0, close, 0)
    expression.push(...concern(x, y))
    const sx = x - center
    const corner = Math.exp(-(((Math.abs(sx) - 0.033) / 0.021) ** 2 + ((y - lipHeight) / 0.027) ** 2))
    const cheek = Math.exp(-(((Math.abs(sx) - 0.046) / 0.026) ** 2 + ((y - 0.092) / 0.022) ** 2))
    smile.push(sx * 0.105 * corner, 0.0058 * corner + 0.003 * cheek, 0.0015 * cheek)
    const inner = Math.exp(-(((Math.abs(sx) - 0.017) / 0.022) ** 2 + ((y - 0.15) / 0.014) ** 2))
    frown.push(-sx * 0.22 * inner, -0.007 * inner - 0.002 * corner, 0.002 * inner)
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
  geo.morphAttributes.position = [jaw, blink, expression, round, brows, eyes, smile, frown].map(
    (arr) => new T.Float32BufferAttribute(arr, 3),
  )
  const face = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map: atlas, roughness: 0.89, emissiveMap: atlas, emissive: 0x585858 }),
  )
  // Fade the photographic projection at grazing angles, where the front-view
  // portrait contains the original ear and would otherwise stretch over it.
  face.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vHead;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead=position;')
    shader.fragmentShader =
      'varying vec3 vHead;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      float edge=(1.-smoothstep(.019,.051,vHead.z))*smoothstep(.048,.079,abs(vHead.x));
      float beard=${actor % 2 ? '0.0' : '1.-smoothstep(.024,.057,vHead.y)'};
      float temple=smoothstep(.102,.149,vHead.y);
      vec3 side=mix(vec3(${actor % 2 ? '0.427,0.174,0.096' : '0.28,0.098,0.051'}), vec3(.014,.008,.006), max(beard,temple));
      diffuseColor.rgb=mix(diffuseColor.rgb,side,edge);`,
      )
  }
  face.material.customProgramCacheKey = () => String(actor % 2)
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
    purse = [],
    lipSmile = [],
    lipFrown = []
  for (let i = 0; i < upper.length; i++) {
    for (const [j, k] of [0, 0.22, 0.5, 1].entries()) {
      const a = vertices[upper[i]],
        b = vertices[lower[i]],
        l = (n) => T.MathUtils.lerp(a[n], b[n], k)
      mouth.push(l(0), l(1), l(2) - 0.00045)
      open.push(0, -l(5), -l(5) * 0.22)
      lips.push(...concern(l(0), l(1)))
      for (const [attribute, values] of [
        [smile, lipSmile],
        [frown, lipFrown],
      ])
        for (let c = 0; c < 3; c++)
          values.push(T.MathUtils.lerp(attribute[3 * upper[i] + c], attribute[3 * lower[i] + c], k))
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
    new T.Float32BufferAttribute(lipSmile, 3),
    new T.Float32BufferAttribute(lipFrown, 3),
  ]
  const inside = new T.Mesh(cavity, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  parent.add(inside)
  let gaze = 0,
    last = -1,
    expressionLevel = 0
  return (t, level, mood = 0, rounding = 0, target = 0, anger = 0) => {
    const dt = last < 0 || t < last ? 1 : Math.min(0.25, t - last)
    last = t
    expressionLevel = T.MathUtils.damp(expressionLevel, mood, 6, dt)
    const warm = Math.max(0, -expressionLevel)
    mood = Math.max(0, expressionLevel)
    face.morphTargetInfluences[6] = inside.morphTargetInfluences[3] = warm * (0.85 + 0.15 * Math.cos(t * 2.4))
    face.morphTargetInfluences[7] = inside.morphTargetInfluences[4] = anger
    const shift = 0.14 * Math.sin(t * 2.2) + 0.09 * Math.tanh(Math.sin(t * 2.91) * 7)
    gaze = T.MathUtils.damp(gaze, target + shift, 16, dt)
    face.morphTargetInfluences[5] = gaze
    face.morphTargetInfluences[4] = level * 0.31 + 0.16 * Math.sin(t * 2.18) + 0.31 * mood
    face.morphTargetInfluences[3] = inside.morphTargetInfluences[2] = rounding * level
    face.morphTargetInfluences[2] = inside.morphTargetInfluences[1] = mood
    face.morphTargetInfluences[0] = inside.morphTargetInfluences[0] = level
    face.morphTargetInfluences[1] = Math.max(
      0,
      1 - Math.abs(((t + 0.41 * Math.sin(t * 0.65) + actor * 0.52) % 3.76) - 2.6) * 10,
    )
  }
}
