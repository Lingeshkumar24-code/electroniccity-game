import { expose, daylight, asphaltMaps } from './optics'
import { Reflector } from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import { mesh, group, paint, box, cyl, batch, vehicle } from './models'
import { roadBike } from './props'
import { reach } from './anatomy'

import { routes, motorcycle, xAt, slope } from './motion'
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function signTexture(text, bg, ink) {
  return canvasTexture(768, 128, (ctx, w, h) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.strokeRect(5, 5, w - 10, h - 10)
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '600 68px "Barlow Condensed", sans-serif'
    ctx.fillText(text, w * 0.5, h * 0.49, w * 0.91)
  })
}
function ribbon(scene, dir, x0, x1, height, mat) {
  const p = [],
    u = [],
    idx = []
  for (let i = 0; i <= 1360; i++) {
    const s = i * 2 - 50,
      x = xAt(s, dir),
      k = 2 * i
    p.push(x + x0, height, -s, x + x1, height, -s)
    u.push(x0, s, x1, s)
    if (i) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(scene, g, mat)
}
function pavement(asphalt) {
  return new T.ShaderMaterial({
    uniforms: {
      road: { value: asphalt },
      arm: { value: asphaltMaps()[0] },
      bike: { value: new T.Vector2() },
      braking: { value: 0 },
      rain: { value: 0 },
    },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 v;uniform sampler2D road,arm;uniform vec2 bike;uniform float braking;uniform float rain;
 float stripe(float d,float width){return 1.-smoothstep(width,width+max(.007,fwidth(d)),abs(d));}
 void main(){
   float x=v.x,s=v.y; vec2 delta=v-bike;
   float d=length(delta);
   float grit=texture2D(road,v/8.).r;
   float ripple=texture2D(road,vec2(x*.21,s*1.52)).g-.13;
   vec2 surface=texture2D(arm,v/8.).rg;
   float wet=smoothstep(.05,.27,grit+.15*ripple)*(1.3-.55*surface.y);
   vec3 c=vec3(.036,.064,.103)*(.48+3.*grit)*surface.x;
   float dashed=step(5.,mod(s,8.));
   float mark=stripe(abs(x)-4.,.062)*dashed+stripe(abs(x)-7.75,.083);
   c+=vec3(.52,.62,.72)*mark;
   c+=vec3(.96,.57,.13)*stripe(abs(x)-.118,.048);
   float lamp=abs(mod(s+3.,32.)-16.);
   float glint=abs(abs(x)-5.85+1.7*ripple);
   c+=vec3(1.,.52,.2)*(.18+wet)*(.85*exp(-glint*1.8-lamp*.16)+.15*exp(-glint*.36-lamp*.09));
   c+=vec3(.19,.33,.46)*wet*(.48+rain*.44);
   float beam=smoothstep(0.,2.,delta.y)*exp(-abs(delta.y)*.094)*exp(-pow(abs(delta.x)/(1.3+.12*abs(delta.y)),2.));
   c+=vec3(.7,.77,.79)*beam*(.43+grit);
   c*=1.-.85*exp(-1.9*delta.x*delta.x-delta.y*delta.y*.53);
   c+=vec3(1.,.035,.013)*exp(-abs(delta.x+ripple)*3.-abs(delta.y+1.2)*.65)*smoothstep(.33,1.21,-delta.y)*(.45+braking)*(.65+wet);
   c=mix(c,vec3(.099,.161,.231),smoothstep(28.,185.,d));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  })
}
function helmet(head, color) {
  const shell = group(head, 0, 0.151, -0.012)
  mesh(
    shell,
    new T.SphereGeometry(1, 28, 20),
    new T.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 }),
  ).scale.set(0.123, 0.15, 0.164)
  mesh(
    shell,
    new T.SphereGeometry(1, 20, 12),
    new T.MeshStandardMaterial({ color: 0x102638, roughness: 0.14 }),
    0,
    -0.025,
    0.081,
  ).scale.set(0.125, 0.081, 0.093)
  box(shell, 0x20222a, 0, -0.091, -0.11, 0.113, 0.034, 0.024, 0.011)
  box(shell, paint(0xffd393, false), 0, -0.086, -0.125, 0.075, 0.007, 0.007)
  return shell
}

// Local spray follows the rear tyre. Phase and time drive the droplets
// in the vertex shader, so accelerating does not allocate new objects.
function tyreSpray(parent) {
  const geo = new T.BufferGeometry()
  const seeds = new Float32Array(192 * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, power: { value: 0 } },
    vertexShader: `
    uniform float time,power;
    varying float alpha;
    void main(){
      float age=fract(position.x+time*(2.2+position.y));
      vec3 pos=vec3((position.y-.5)*(.18+age*.84),.06+power*age*(1.-age)*position.z*1.9,-.86-age*(.4+1.64*power));
      vec4 eye=modelViewMatrix*vec4(pos,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(6./max(.5,-eye.z),1.,4.);
      alpha=power*.48*(1.-age);
    }`,
    fragmentShader: `
    varying float alpha;
    void main(){
      gl_FragColor=vec4(.61,.79,.91,alpha*(1.-smoothstep(.22,.5,length(gl_PointCoord-.5))));
      #include <colorspace_fragment>
    }`,
  })
  const particles = new T.Points(geo, mat)
  particles.frustumCulled = false
  parent.add(particles)
  return (time, speed) => {
    particles.visible = speed > 1
    mat.uniforms.time.value = time
    mat.uniforms.power.value = Math.min(1, speed / 17)
  }
}
// Reflect only a patch of the road near the bike. Pavement and the
// centre stripe remain visible through the rippled water film.
function puddles(scene, asphalt) {
  const ref = new Reflector(new T.PlaneGeometry(16, 44), {
    textureWidth: 384,
    textureHeight: 216,
    multisample: 0,
    clipBias: 0.002,
  })
  ref.rotation.x = -Math.PI / 2
  const mat = ref.material
  mat.transparent = true
  mat.depthWrite = false
  mat.uniforms.grit = { value: asphalt }
  mat.vertexShader =
    'varying vec2 patchUV;\n' + mat.vertexShader.replace('void main() {', 'void main() { patchUV=uv;')
  mat.fragmentShader =
    'uniform sampler2D grit; varying vec2 patchUV;\n' +
    mat.fragmentShader
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
    vec2 p=patchUV*vec2(2.,6.);
    vec2 ripple=texture2D(grit,p*vec2(1.,3.)).rg-.14;
    float film=smoothstep(.04,.26,texture2D(grit,p).r);
    float edge=1.-smoothstep(.31,.49,max(abs(patchUV.x-.5),abs(patchUV.y-.5)));
    vec4 base=texture2D(tDiffuse,vUv.xy/vUv.w+ripple*vec2(.021,.09));`,
      )
      .replace('blendOverlay( base.rgb, color ), 1.0', 'base.rgb, edge*(.09+.26*film)')
  scene.add(ref)
  return ref
}

export function createRide(renderer, people, load) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(57, 2, 0.055, 295)
  const actor = group(scene),
    bike = roadBike(actor)
  const { you, k } = people
  const helmets = [helmet(you.userData.head, 0x1a2636), helmet(k.userData.head, 0x8a322e)]
  const q = motorcycle()
  const sky = load('lake.webp'),
    asphalt = load('asphalt.jpg'),
    tree = load('rainTree.webp')
  const facades = [0, 1, 2, 3].map((i) => load('wall' + i + '.webp'))
  for (const tex of [sky, tree, asphalt, ...facades]) tex.colorSpace = T.SRGBColorSpace
  sky.wrapS = T.MirroredRepeatWrapping
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.anisotropy = 4
  scene.background = sky
  scene.fog = new T.FogExp2(0x617992, 0.0105)
  const key = new T.DirectionalLight(0xffdeae, 2.68),
    rim = new T.DirectionalLight(0x9ddcfe, 3.1)
  key.position.set(-3, 6, 4)
  rim.position.set(4, 3, -6)
  scene.add(key, rim, new T.HemisphereLight(0x9ecaff, 0xe49767, 1.72))
  const road = pavement(asphalt)
  const spray = tyreSpray(actor)
  const mirror = puddles(scene, asphalt)
  scene.environmentIntensity = 0.28
  const surfaces = [-1, 1].map((dir) => {
    const street = group(scene)
    ribbon(street, dir, -8, 8, 0, road)
    for (const side of [-1, 1]) {
      const [a, b] = side === 1 ? [8, 13] : [-13, -8]
      ribbon(street, dir, a, b, 0.054, paint(0x4b5261))
    }
    return street
  })
  const glowMap = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [k, v] of [
      [0, 1],
      [0.085, 0.75],
      [0.23, 0.24],
      [0.56, 0.067],
      [1, 0],
    ])
      g.addColorStop(k, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function glow(parent, x, y, z, w, h, color) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    s.position.set(x, y, z)
    s.scale.set(w, h, 1)
    parent.add(s)
    return s
  }
  const rear = glow(bike, 0, 0.735, -0.989, 0.76, 0.5, 0xff2719)
  const treeMat = new T.MeshBasicMaterial({ map: tree, alphaTest: 0.49, color: 0x78879e, side: T.DoubleSide })
  const plane = new T.PlaneGeometry()
  const walls = facades.map(
    (map, i) => new T.MeshBasicMaterial({ map, color: [0x9ba7cc, 0x78788a, 0xe4c8b1, 0x988793][i] }),
  )
  const shops = [
    'FILTER COFFEE',
    'NANDI BAKERY',
    'SILK HOUSE',
    'BOOKS & CHAI',
    'JASMINE',
    'NIGHT CANTEEN',
  ].map(
    (txt, i) =>
      new T.MeshBasicMaterial({ map: signTexture(txt, ['#16454a', '#963927', '#422a48'][i % 3], '#ffe2aa') }),
  )
  // A stepped, lamp-lit gateway marks the last bend on the temple route.
  const shrine = group(scene)
  const stone = 0x86584b,
    trim = 0xe6b376,
    lantern = paint(0xffce74, false)
  for (let j = 0; j < 5; j++) box(shrine, 0x685a58, 0, 0.11 + j * 0.2, 1, 12 - j * 0.42, 0.22, 7 - j * 0.83)
  for (const side of [-1, 1]) {
    box(shrine, stone, side * 3.3, 3.1, 0, 3.8, 4.3, 3.6)
    for (let n = 0; n < 3; n++) {
      const x = side * (1.7 + 1.55 * n)
      cyl(shrine, trim, x, 3.2, 1.8, 0.24, 4.5, 8)
      box(shrine, trim, x, 4.85, 1.8, 0.8, 0.44, 0.8)
      cyl(shrine, lantern, x, 1.23, 3.4, 0.11, 0.32, 10, 0.2)
      glow(shrine, x, 1.45, 3.45, 1.2, 1.2, 0xff9226)
    }
  }
  box(shrine, lantern, 0, 2.7, -1.1, 3, 4, 0.12)
  for (let i = 0; i < 7; i++) {
    const w = 10.8 - 1.23 * i,
      h = 5.6 + i * 1.25
    box(shrine, stone, 0, h, 0, w, 1.18, 3.9 - 0.3 * i)
    box(shrine, trim, 0, h - 0.47, 0, w + 0.75, 0.25, 4.35 - 0.3 * i)
    box(shrine, lantern, 0, h - 0.35, 2.19 - 0.15 * i, w + 0.7, 0.05, 0.06)
    for (let j = -4 + i * 0.5; j <= 4 - i * 0.5; j++)
      cyl(shrine, trim, j * 1.13, h + 0.14, 1.96 - 0.15 * i, 0.36, 0.95, 8, 0.16)
  }
  for (let j = -1; j <= 1; j++) cyl(shrine, trim, j, 14, 0, 0.31, 1.23, 12, 0.025)
  batch(shrine)
  const blocks = []
  for (let i = 0; i < 10; i++) {
    const lot = group(scene),
      structure = group(lot),
      sideLots = []
    const dark = 0x1c2b3a,
      lit = paint(0xffd694, false)
    for (const sign of [-1, 1]) {
      const side = group(lot),
        houses = group(side),
        rail = group(side)
      const lawn = group(side)
      sideLots.push({ houses, rail, lawn, sign })
      for (let n = 0; n < 2; n++) {
        const width = 16,
          front = group(houses, sign * 13.4, 0, n * 16 - 8)
        front.rotation.y = (-sign * Math.PI) / 2
        const h = 7 + ((i + 3 * n + sign + 1) % 4) * 4
        box(front, 0x223248, 0, h * 0.5, -5, width - 0.25, h, 10)
        mesh(front, plane, walls[(i + n + (sign > 0 ? 1 : 0)) % 4], 0, (h + 4) * 0.5, 0.012).scale.set(
          15.8,
          h - 4,
          1,
        )
        mesh(front, plane, walls[(i + n) % 2 ? 2 : 3], 0, 2.1, 0.02).scale.set(15.8, 4.2, 1)
        box(front, 0x262833, 0, 4.3, 0.43, 15.93, 0.32, 1.35)
        box(front, lit, 0, 4.12, 1, 15.6, 0.045, 0.045)
        mesh(front, plane, shops[(i + n + (sign > 0 ? 3 : 0)) % 6], 0, 4.93, 1.035).scale.set(7.4, 1.25, 1)
        batch(front)
      }
      for (let j = 0; j < 2; j++) {
        const size = 9 + ((i + j * 3 + sign + 4) % 5)
        mesh(lawn, plane, treeMat, sign * (9.9 + j * 0.94), size * 0.46, -12 + 18 * j).scale.set(
          sign * size * 1.34,
          size,
          1,
        )
      }
      mesh(lawn, plane, treeMat, sign * 14, 6, 12).scale.set(-sign * 18, 12, 1)
      box(rail, dark, sign * 8.58, 0.61, 0, 0.14, 0.15, 32.8)
      box(rail, 0x9da5a3, sign * 8.58, 0.72, 0, 0.14, 0.05, 32.8)
      for (let j = 0; j < 8; j++) box(rail, dark, sign * 8.58, 0.37, j * 4 - 14, 0.12, 0.75, 0.12)
      batch(rail)
      for (let j = 0; j < 16; j++)
        box(structure, j % 2 ? 0x222d3c : 0xb2aca4, sign * 8.17, 0.135, j * 2 - 15, 0.25, 0.27, 2.16)
      cyl(structure, dark, sign * 8.7, 3.38, 3, 0.075, 6.75)
      box(structure, dark, sign * 7.44, 6.75, 3, 2.6, 0.092, 0.1)
      box(structure, lit, sign * 6.18, 6.63, 3, 0.91, 0.09, 0.4)
      glow(lot, sign * 6.18, 6.53, 3, 4.3, 4.3, 0xffae58)
    }
    batch(structure)
    const viaduct = group(lot)
    box(viaduct, 0x526277, 10.2, 9.2, 0, 7.5, 1.5, 33.5)
    box(viaduct, 0x687485, 10.2, 4.25, 0, 1.29, 8.5, 2.24)
    box(viaduct, 0x353947, 10.2, 8.01, 0, 5.5, 1, 3)
    box(viaduct, lit, 6.4, 9.2, 0, 0.063, 0.095, 33.5)
    batch(viaduct)
    blocks.push({ lot, sideLots, viaduct })
  }
  const signs = Array.from({ length: 5 }, (_, i) => {
    const node = group(scene),
      frame = group(node)
    box(frame, 0x344551, -8.65, 3, 0, 0.17, 6, 0.17)
    box(frame, 0x344551, -5.3, 6, 0, 6.8, 0.19, 0.17)
    const panel = mesh(node, plane, new T.MeshBasicMaterial(), -5.41, 5.45, 0.15)
    panel.scale.set(6.2, 1.05, 1)
    batch(frame)
    return { node, panel }
  })
  const traffic = Array.from({ length: 7 }, (_, i) => {
    const car = vehicle(
      scene,
      [0x466875, 0x983d32, 0xc6bb98, 0x283747, 0x94765f, 0x384d60, 0xc7c1bb][i],
      i === 0 || i === 5,
    )
    for (const side of [-1, 1])
      glow(
        car,
        side * (i === 0 || i === 5 ? 0.44 : 0.65),
        0.66,
        i >= 4 ? 1.84 : -1.97,
        i >= 4 ? 2.85 : 1.26,
        1.04,
        i >= 4 ? 0xffebc6 : 0xff1712,
      )
    return car
  })
  const drops = new Float32Array(860 * 6),
    rg = new T.BufferGeometry()
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = Math.random() * 24 - 12
    drops[i + 1] = Math.random() * 11
    drops[i + 2] = -Math.random() * 31
  }
  rg.setAttribute('position', new T.BufferAttribute(drops, 3))
  const shower = new T.LineSegments(
    rg,
    new T.LineBasicMaterial({ color: 0xbddfff, opacity: 0.29, transparent: true, depthWrite: false }),
  )
  shower.frustumCulled = false
  scene.add(shower)
  function place(o, s, offset = 0) {
    o.position.set(xAt(s, q.dir) + offset, 0, -s)
    o.rotation.y = -Math.atan(slope(s, q.dir))
  }
  function start(index) {
    daylight(scene, renderer, false)
    q.reset(index)
    shrine.visible = index === 1
    place(shrine, q.length + 21, -14)
    talkLean = 0
    actor.add(you, k)
    you.visible = k.visible = true
    you.position.set(0, 0.37, -0.07)
    k.position.set(0, 0.414, -0.53)
    you.rotation.set(0, 0, 0)
    k.rotation.set(0, 0, 0)
    for (const h of helmets) h.visible = true
    you.userData.gaze = k.userData.gaze = you.userData.anger = k.userData.anger = 0
    k.userData.cans.visible = false
    surfaces.forEach((o, i) => (o.visible = i === (index ? 0 : 1)))
    signs.forEach(({ node, panel }, i) => {
      const mile = [34, 0.22 * q.length, 0.45 * q.length, 0.68 * q.length, q.length - 52][i]
      place(node, mile)
      panel.material.map?.dispose()
      panel.material.map = signTexture(
        '↑   ' + routes[index].via[Math.min(i + 1, 4)].toUpperCase(),
        '#13514d',
        '#efffef',
      )
    })
  }
  function stop() {
    for (const h of helmets) h.visible = false
    for (const rider of [you, k]) {
      actor.remove(rider)
      rider.rotation.set(0, 0, 0)
      rider.userData.strands?.rotation.set(0, 0, 0)
    }
  }
  let talkLean = 0
  function frame(dt, t, aspect, talking) {
    talkLean = T.MathUtils.damp(talkLean, talking, 3, dt)
    talking = talkLean
    const { travel: s, speed, dir, lane, lean, index, length } = q
    const bend = Math.atan(slope(s, dir))
    road.uniforms.bike.value.set(lane, s)
    road.uniforms.braking.value = q.brake ? 1 : 0
    road.uniforms.rain.value = index ? 0.85 : 0.46
    rear.scale.setScalar(q.brake ? 1.34 : 0.8)
    // Recycle a small number of blocks, and follow the road tangent at their centre.
    blocks.forEach(({ lot, sideLots, viaduct }, i) => {
      // Keep each facade anchored until the whole block is behind the bike.
      const first = Math.floor(s / 32) - 1
      const at = (first + ((((i - first) % blocks.length) + blocks.length) % blocks.length)) * 32,
        part = at / length
      const start = xAt(at - 16, dir),
        end = xAt(at + 16, dir)
      lot.position.set((start + end) * 0.5, 0, -at)
      lot.rotation.y = -Math.atan((end - start) / 32)
      lot.scale.z = Math.hypot(1, (end - start) / 32)
      viaduct.visible = part >= 0.19 && part < 0.42
      sideLots.forEach(({ houses, rail, lawn, sign }) => {
        const lake = part > 0.41 && part < (index ? 0.7 : 1.3) && (sign === dir || part > 0.54)
        houses.visible = !lake && (part < 0.4 || part > 0.73) && at < length - (index && sign < 0 ? 28 : 0)
        lawn.visible = !lake && (!viaduct.visible || sign < 0) && at < length - (index && sign < 0 ? 28 : 0)
        rail.visible = lake
      })
    })
    traffic.forEach((car, i) => {
      const v = q.traffic[i]
      car.visible = v.s - s < 183 && v.s > s - 11
      if (!car.visible) return
      place(car, v.s, v.lane)
      if (v.speed > 0) car.rotation.y += Math.PI
    })
    place(actor, s, lane)
    actor.rotation.y += Math.PI + q.drift * 0.037
    actor.rotation.z = -lean
    actor.position.y = (0.013 * Math.sin(s * 1.21) * speed) / 25
    bike.userData.roll(dt * speed)
    for (const person of [you, k]) {
      const passenger = person === k
      const { pose, body, head, legs, knees, feet, strands } = person.userData
      pose(t + (passenger ? 1 : 0), 0, 0, false, 0, true, !passenger)
      body.rotation.x = passenger ? 0.23 + 0.068 * talking : 0.28
      body.rotation.z = 0.26 * lean
      head.rotation.y = passenger ? 0.19 + 0.16 * talking : -0.081 - 0.11 * talking
      head.rotation.z = passenger ? -0.13 * talking : 0.04
      body.rotation.z += passenger ? 0.084 + 0.052 * talking : -0.03
      if (strands) strands.rotation.x = 0.045 + Math.cos(t * 3) * 0.02
      for (const j of [0, 1]) {
        const sign = j ? 1 : -1
        legs[j].rotation.set(-1.06, sign * 0.24, sign * 0.28)
        knees[j].rotation.x = 1.91
        feet[j].rotation.x = -0.8
        const grip = passenger
          ? new T.Vector3(sign * 0.154, 1.025, 0.063)
          : new T.Vector3(sign * 0.306, 1.042, 0.36)
        reach(person, j, actor.localToWorld(grip), passenger ? 0.34 : 0.93)
      }
    }
    const forward = new T.Vector3(Math.sin(bend), 0, -Math.cos(bend))
    const stagger = 1.06 + 0.19 * Math.sin(s * 0.023) + 0.77 * talking
    const range = 4.48 + speed * 0.018
    cam.position.copy(actor.position).addScaledVector(forward, -range)
    cam.position.x -= stagger * forward.z
    cam.position.z += stagger * forward.x
    cam.position.y = 1.84 + 0.009 * Math.sin(s * 0.8) + speed * 0.008
    cam.aspect = aspect
    cam.fov = 51 + speed * 0.29
    cam.updateProjectionMatrix()
    cam.lookAt(
      actor.position.x + forward.x * 5.8 - q.drift * 0.042 - stagger * 0.7 * -forward.z,
      1.04,
      actor.position.z + forward.z * 5.8 - stagger * 0.7 * forward.x,
    )
    cam.rotateZ(lean * 0.115)
    sky.repeat.set(Math.min(1.1, aspect * 0.45), 0.83)
    sky.offset.set((1 - sky.repeat.x) * 0.5 + bend * 0.18, -0.075)
    shower.position.copy(cam.position)
    for (let i = 0; i < drops.length; i += 6) {
      let x = drops[i],
        y = drops[i + 1] - dt * 9,
        z = drops[i + 2] + dt * speed * 0.68
      if (y < -2) y += 11
      if (z > 0) z -= 31
      drops[i + 1] = y
      drops[i + 2] = z
      drops[i + 3] = x - 0.032
      drops[i + 4] = y + 0.18
      drops[i + 5] = z - speed * 0.009
    }
    shower.material.opacity = index ? 0.33 : 0.23
    rg.attributes.position.needsUpdate = true
    spray(t, speed)
    mirror.visible = renderer.filmQuality === 2
    if (mirror.visible) {
      mirror.position.set(xAt(s + 9, dir), 0.004, -s - 9)
      mirror.rotation.set(-Math.PI / 2, -Math.atan(slope(s + 9, dir)), 0, 'YXZ')
    }
    expose(renderer, scene, cam, 0, index ? 0.016 : 0.01, 0xf6faff)
  }
  stop()
  return { q, start, stop, frame }
}
