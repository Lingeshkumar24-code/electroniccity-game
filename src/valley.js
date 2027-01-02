import { expose, daylight, relief } from './optics'
import * as T from 'three'
import { railCab } from './rail'
import { routeField } from './navigation'
import { sites, placeAt } from './heart'
import { vehicle, box, cyl, mesh, paint, group, batch } from './models'
import { roadBike } from './props'
import { neighbourhood, createRadar } from './street-life'
import { play, footfall, ambience } from './audio'

export function createValley(people, renderer, lettering, software) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.035, 270)
  const ground = group(scene),
    sky = new T.Color(),
    sun = new T.DirectionalLight(0xffdbab, 2),
    fill = new T.HemisphereLight(0xdaf3ff, 0xc89a87, 1.2)
  scene.add(fill, sun)
  scene.background = sky
  scene.fog = new T.FogExp2(0xabc2ca, 0.015)
  const light = paint(0xffcf86, false),
    metal = 0x28333b
  const glow = mesh(
    scene,
    new T.SphereGeometry(6, 20, 12),
    new T.MeshBasicMaterial({ color: 0xffdb97, fog: false }),
  )
  let seed = 311
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  box(ground, 0x52714c, 10, -0.21, 0, 320, 0.3, 280)
  for (let i = 0; i < 42; i++) {
    const a = (i * Math.PI) / 21
    const hill = mesh(
      ground,
      new T.SphereGeometry(1, 13, 10),
      i % 2 ? 0x385548 : 0x45576a,
      160 * Math.cos(a),
      -10,
      160 * Math.sin(a),
    )
    hill.scale.set(33 + random() * 47, 25 + random() * 63, 32 + random() * 22)
  }
  const lanes = [0, 1].map(() => new T.MeshStandardMaterial({ color: 0x41474a }))
  let ready = false
  function surfaces(road, clouds) {
    for (const [i, material] of lanes.entries()) {
      const texture = road.clone()
      texture.colorSpace = T.SRGBColorSpace
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.repeat.set(i ? 1 : 24, i ? 24 : 1)
      texture.anisotropy = 4
      texture.needsUpdate = true
      material.map = texture
      relief(material, false)
      material.color.set(0xc9d0d1)
      material.needsUpdate = true
    }
    clouds.colorSpace = T.SRGBColorSpace
    clouds.mapping = T.EquirectangularReflectionMapping
    clouds.needsUpdate = true
    scene.background = clouds
    if (!software) {
      const small = document.createElement('canvas')
      small.width = 512
      small.height = 256
      small.getContext('2d').drawImage(clouds.image, 0, 0, 512, 256)
      const tex = new T.CanvasTexture(small)
      tex.mapping = T.EquirectangularReflectionMapping
      tex.colorSpace = T.SRGBColorSpace
      scene.environment = tex
    }
    ready = true
    daylight(scene, renderer)
  }
  for (let i = -2; i <= 2; i++) {
    box(ground, lanes[0], 20, -0.029, 40 * i, 180, 0.05, 7)
    if (i !== -2) box(ground, lanes[1], 40 * i, -0.032, 0, 7, 0.05, 204)
    for (let j = -25; j < 26; j++) {
      if (Math.abs(j) % 10 < 2 || Math.abs(j) % 10 === 9) continue
      if (j >= -17) box(ground, 0xeadeaf, j * 4, 0.003, i * 40, 1.8, 0.01, 0.09)
      if (i !== -2) box(ground, 0xeadeaf, i * 40, 0.004, j * 4, 0.09, 0.01, 1.8)
    }
  }
  const blocks = []
  const water = new T.MeshStandardMaterial({ color: 0x297887, roughness: 0.21 })
  const wheel = group(scene, 45, 8, -53)
  mesh(wheel, new T.TorusGeometry(7, 0.126, 6, 60), light)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    box(wheel, 0xc63b28, 0, 0, 0, 0.08, 14, 0.08).rotation.z = a
    box(wheel, i % 2 ? light : 0xf25334, 7 * Math.sin(a), 7 * Math.cos(a), 0, 1, 0.92, 1)
  }
  batch(wheel)
  for (const [i, [name, x, z]] of sites.entries()) {
    const m = [0x85402c, 0x204f60, 0xb85026, 0x5b3331][i % 4]
    const stall = [0, 2, 5, 6, 8].includes(i)
    const open = [3, 4, 9, 15].includes(i)
    const h = [1, 11, 14].includes(i) ? 10 : 3.55
    const w = i === 8 ? 22 : stall ? 8 : 11
    if (!open) {
      blocks.push([x, z - 8, w / 2 + 0.25, 3.2])
      if (!stall) {
        box(ground, i % 2 ? 0xdeb886 : 0xe5c89d, x, h / 2, z - 8, w, h, 5.8)
        for (let j = 0; j < h - 2; j += 3)
          for (let k = -2; k <= 2; k++) {
            box(ground, metal, x + k * 2, 1.63 + j, z - 5, 1.63, 1.85, 0.23)
            box(ground, random() < 0.43 ? light : 0x35515b, x + k * 2, 1.63 + j, z - 4.86, 1.41, 1.65, 0.06)
            box(ground, metal, x + k * 2, 1.63 + j, z - 4.81, 0.075, 1.65, 0.03)
          }
        box(ground, m, x, 1.2, z - 4.76, 1.7, 2.5, 0.22)
      } else {
        box(ground, 0x845142, x, 0.47, z - 5.3, w, 0.96, 1.1)
        for (let j = -1; j <= 1; j++) box(ground, metal, x + (w / 2 - 0.1) * j, 1.7, z - 5, 0.12, 3.4, 0.12)
        box(ground, 0xa8724d, x, 1.54, z - 9.9, w, 3.1, 0.22)
        for (let j = -6; j <= 6; j++)
          mesh(
            ground,
            new T.SphereGeometry(i === 2 ? 0.33 : 0.125, 10, 7),
            i === 2 ? [0xf76f32, 0xf4cc50, 0xf97895][(j + 6) % 3] : light,
            x + j * 0.53,
            i === 2 ? 1.19 : 2.52,
            z - 5.12,
          )
      }
      for (const side of [-1, 1])
        box(ground, m, x, h + 0.28, z - 8 + side * 1.76, w + 0.62, 0.3, 4.14).rotation.x = side * 0.29
      if (i === 12 || i === 13)
        for (let j = 0; j < 9; j++)
          box(
            ground,
            j % 2 ? 0xe5a353 : 0x9e4622,
            x,
            4.55 + j * 0.79,
            z - 8,
            6 - j * 0.58,
            0.76,
            5 - j * 0.47,
          )
      if (i === 14) {
        cyl(ground, metal, x, 15, z - 8, 0.12, 10)
        mesh(ground, new T.SphereGeometry(0.45), light, x, 20, z - 8)
      }
      if (i === 14)
        for (let j = 0; j < 5; j++) box(ground, 0x657080, x + j * 6, 8 + j * 2, z - 19, 5, 16 + j * 4, 7)
    } else if (i === 3 || i === 9) {
      box(ground, water, x, -0.055, z - 16, 29, 0.09, 21)
      blocks.push([x, z - 16, 14.5, 10.5])
      for (let j = 0; j < 65; j++)
        box(
          ground,
          0x74acaa,
          x + random() * 26 - 13,
          0.002,
          z - 6 - random() * 20,
          random() * 2,
          0.016,
          0.041,
        )
    }
    const sx = open ? x - 3.8 : x,
      sy = open ? 2.1 : 2.81
    box(ground, metal, sx, sy, z - 3.74, 4.96, 1.06, 0.17)
    if (open) cyl(ground, metal, sx, 1, z - 3.79, 0.07, 2)
    mesh(
      ground,
      new T.PlaneGeometry(4.8, 0.95),
      lettering(name.toUpperCase(), '#ffdd99', '#192f36'),
      sx,
      sy,
      z - 3.64,
    )
    cyl(ground, metal, x + 4.2, 2.3, z + 4.23, 0.063, 4.7)
    mesh(ground, new T.SphereGeometry(0.26), light, x + 4.2, 4.69, z + 4.23)
  }
  for (let i = 0; i < 300; i++) {
    const x = random() * 190 - 75,
      z = random() * 206 - 103
    if (
      Math.abs(x - Math.round(x / 40) * 40) < 8 ||
      Math.abs(z - Math.round(z / 40) * 40) < 6 ||
      blocks.some(([a, b, w, d]) => Math.abs(a - x) < w + 1 && Math.abs(b - z) < d + 1)
    )
      continue
    const h = 3 + random() * 5
    cyl(ground, 0x55382a, x, h * 0.4, z, 0.19, h * 0.86, 7, 0.09)
    for (let j = 0; j < 3; j++)
      mesh(
        ground,
        new T.IcosahedronGeometry(h * 0.26, 1),
        [0x2b5131, 0x436736, 0x5b7635][j],
        x + Math.sin(j * 3) * 1.3,
        h * 0.76 + j * 0.62,
        z + Math.cos(j * 3),
      )
  }
  // Warm bulbs and pennants on the approach to the village fair.
  for (let j = -1; j <= 1; j++) {
    const z = -39 + j * 5
    for (let i = 0; i <= 24; i++) {
      const y = 5.2 + 0.8 * Math.cos(i / 3.82)
      mesh(ground, new T.SphereGeometry(0.109, 8, 6), light, 31 + i * 0.75, y, z)
      if (i % 2 === 0)
        cyl(ground, [0xbc2540, 0xefb448, 0x247579][i % 3], 31 + i * 0.75, y - 0.32, z, 0.015, 0.52, 3, 0.25)
    }
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) cyl(ground, metal, 40 + 9 * i, 3, -39 + 5 * j, 0.073, 6)
  // Elevated railway with a driver-operated shuttle.
  const train = group(scene, 40, 12.6, 25)
  const rail = railCab(train, 'x', 40, -50, 89, 17.2, 14)
  let trainDriving = false
  const trainStatus = document.querySelector('#railStatus')
  box(ground, 0x525354, 17, 12, 25, 226, 0.95, 4.6)
  for (let x = -60; x < 110; x += 24) cyl(ground, 0x767b78, x, 5.85, 25, 0.55, 11.7)
  for (const s of [-1, 1]) box(ground, metal, 17, 12.53, 25 + s * 0.74, 226, 0.11, 0.12)

  for (let j = -1; j <= 1; j++) {
    const x = j * 11.6
    box(train, 0x28537a, x, 1.8, 0, 11.3, 3.1, 3.7)
    box(train, 0x9fbbc6, x, 3.44, 0, 11.32, 0.26, 3.7)
    box(train, 0xfdf0b1, x, 1.25, 1.9, 11.3, 0.16, 0.12)
    for (let i = -4; i <= 4; i++) box(train, light, x + i * 1.15, 2.3, 1.9, 0.81, 0.88, 0.12)
    for (const dir of [-1, 1]) box(train, 0x203045, x + dir * 5.67, 2, 0, 0.12, 1.43, 3.2)
  }
  batch(train)
  const streets = neighbourhood(scene, blocks, random, lettering, software)
  const radar = createRadar()
  batch(ground, true)
  ground.traverse((o) => {
    if (o.isMesh) {
      o.receiveShadow = true
      o.castShadow = !lanes.includes(o.material) && o.material !== water
    }
  })
  if (!software) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    sun.castShadow = true
    scene.add(sun.target)
    Object.assign(sun.shadow.camera, { left: -19, right: 19, bottom: -19, top: 19, near: 1, far: 94 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.032
    sun.shadow.bias = -0.0004
    sun.shadow.mapSize.set(1024, 1024)
  }
  const fleet = {
    bike: roadBike(scene),
    car: vehicle(scene, 0x377291, false, true),
    auto: vehicle(scene, 0x057c54, true, true),
  }
  for (const obj of Object.values(fleet)) obj.visible = false
  let auto = fleet.bike,
    field,
    lastGoal,
    points = []
  const beacon = group(scene)
  const gold = new T.MeshBasicMaterial({
    color: 0xffbd4b,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })
  const circle = mesh(beacon, new T.RingGeometry(2.75, 3, 48), gold, 0, 0.11, 0)
  circle.rotation.x = -Math.PI / 2
  const pin = mesh(beacon, new T.OctahedronGeometry(0.55), gold, 0, 3, 0)
  const waypoint = document.querySelector('#waypoint')
  const headlights = new T.SpotLight(0xffe1ac, 0, 22, 0.5, 0.46, 1.42)
  auto.add(headlights, headlights.target)
  headlights.position.set(0, 0.73, 1.28)
  headlights.target.position.set(0, -0.65, 9)
  auto.visible = false
  const coords = new Float32Array(2400 * 6)
  for (let i = 0; i < coords.length; i += 6) {
    coords[i + 3] = coords[i] = random() * 32 - 16
    coords[i + 4] = (coords[i + 1] = random() * 14) + 0.23
    coords[i + 5] = coords[i + 2] = random() * 32 - 16
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(coords, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xb4d5e8, transparent: true, opacity: 0.38 }),
  )
  scene.add(rain)
  const stool = group(scene)
  cyl(stool, 0x845334, 0, 0.4, 0, 0.29, 0.11, 18)
  for (const k of [-1, 1]) for (const j of [-1, 1]) cyl(stool, metal, k * 0.145, 0.18, j * 0.145, 0.036, 0.36)
  batch(stool)
  const lantern = new T.PointLight(0xffbe73, 0, 12, 1.5)
  scene.add(lantern)
  const keys = new Set(),
    hero = people.you
  const shadows = {}
  for (const id in people) {
    const shadow = mesh(
      scene,
      new T.CircleGeometry(0.47, 18),
      new T.MeshBasicMaterial({ color: 0x151011, transparent: true, opacity: 0.35 }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadows[id] = shadow
  }
  let state,
    notify,
    yaw = 0,
    stride = 0,
    amount = 0,
    first = false,
    place,
    wet,
    stamp = '',
    sit = false,
    trip = {},
    speed = 0,
    driving = false,
    partnerStride = 0,
    pitch = 0
  const drivingPosition = new T.Vector3()
  function obstructed(x, z, b = 0) {
    return (
      x < -62 ||
      x > 99 ||
      z < -96 ||
      z > 98 ||
      blocks.some(([a, c, w, d]) => Math.abs(x - a) < w + b && Math.abs(z - c) < d + b)
    )
  }
  function rider(actor, driver) {
    const { legs, knees, feet, body, arms, elbows } = actor.userData
    body.rotation.x = driver ? 0.2 : 0.11
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      legs[i].rotation.set(-1.09, side * 0.24, side * 0.25)
      knees[i].rotation.x = 1.87
      feet[i].rotation.x = -0.79
      arms[i].rotation.set(driver ? -0.95 : -0.48, 0, side * 0.13)
      elbows[i].rotation.x = driver ? -0.51 : -1.03
    }
  }
  function nearby() {
    return streets.traffic
      .filter((t) => t.obj !== auto || !driving)
      .filter((t) => t.obj.position.distanceTo(hero.position) < 7)
      .sort((a, b) => a.obj.position.distanceTo(hero.position) - b.obj.position.distanceTo(hero.position))
  }
  function drive(kind = 'bike') {
    if (trainDriving) {
      trainDriving = driving = false
      trainStatus.hidden = true
      stamp = ''
      speed = 0
      return
    }
    if (kind === 'train' && !driving) {
      trainDriving = driving = true
      rail.start()
      waypoint.hidden = true
      ambience(0.58, null)
      trainStatus.hidden = false
      notify(8, '', true, false, false, 0, true, 999)
      return
    }
    if (!driving) {
      if (typeof kind === 'object') {
        if (!nearby().includes(kind)) return
        kind.parked = true
        auto = kind.obj
        hero.position.copy(auto.position)
        yaw = Math.PI - auto.rotation.y
      } else auto = fleet[kind]
      auto.add(headlights, headlights.target)
    }
    if (!driving && obstructed(hero.position.x, hero.position.z, 1)) {
      document.querySelector('#task').textContent = 'Move into the road to ride'
      return
    }
    if (driving) {
      const side = [1, -1].find(
        (k) =>
          !obstructed(hero.position.x + k * Math.cos(yaw) * 1.6, hero.position.z + k * Math.sin(yaw) * 1.6),
      )
      if (!side) return
      hero.position.x += side * Math.cos(yaw) * 1.6
      hero.position.z += side * Math.sin(yaw) * 1.6
      if (trip.partner) people[trip.partner].position.copy(hero.position)
    }
    play('door', 0.55)
    driving = !driving
    auto.visible = driving || !Object.values(fleet).includes(auto)
    speed = amount = 0
    sit = false
    stamp = ''
  }
  const lerpAngle = (current, goal, k) =>
    current + Math.atan2(Math.sin(goal - current), Math.cos(goal - current)) * k
  function start(i, s, update, journey) {
    if (ready) daylight(scene, renderer)
    trainDriving = false
    trainStatus.hidden = true
    trip = journey || {}
    speed = 0
    pitch = 0
    driving = false
    if (Object.values(fleet).includes(auto)) auto.visible = false
    else auto.visible = true
    auto = fleet.bike
    partnerStride = 0
    state = s
    notify = update
    keys.clear()
    const dx = (sites[trip.destination]?.[1] ?? sites[i][1]) - sites[i][1]
    yaw = dx
      ? (Math.sign(dx) * Math.PI) / 2
      : trip.destination !== undefined && sites[trip.destination][2] > sites[i][2]
        ? Math.PI
        : 0
    place = -1
    stamp = ''
    sit = false
    amount = 0
    for (const actor of Object.values(people)) {
      actor.userData.anger = actor.userData.gaze = 0
      scene.add(actor)
      actor.visible = true
      actor.userData.site = -1
      actor.userData.round = actor.userData.gaze = 0
    }
    hero.position.set(sites[i][1], 0, sites[i][2] + (trip.destination === 0 && i === 2 ? 0 : 2))
    const goal = sites[trip.destination]
    // Street obstacles are fixed. Only retain the current destination field.
    if (goal !== lastGoal) {
      lastGoal = goal
      field = goal ? routeField(goal, obstructed) : null
    }
    points = field ? field(hero.position) : []
    if (points.length) yaw = Math.atan2(points[0].x - hero.position.x, hero.position.z - points[0].z)
    beacon.visible = !!goal
    if (goal) beacon.position.set(goal[1], 0, goal[2])
    hero.rotation.y = Math.PI - yaw
    if (trip.partner) {
      const pal = people[trip.partner]
      pal.position.copy(hero.position)
      pal.position.x += 1.05 * Math.cos(yaw)
      pal.position.z += 1.05 * Math.sin(yaw)
      pal.rotation.y = Math.PI - yaw
    }
  }
  function frame(dt, t, aspect) {
    if (trainDriving) {
      const throttle = T.MathUtils.clamp(
        Number(!!pedal.gas || keys.has('w')) - Number(keys.has('s')) + axis.y,
        -1,
        1,
      )
      trainStatus.textContent = rail.drive(dt, throttle, pedal.brake || keys.has(' '))
      rail.camera(camera)
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      rain.position.copy(camera.position)
      renderer.render(scene, camera)
      return
    }
    const brake = pedal.brake || keys.has(' ')
    const pos = hero.position
    state.hour += dt / 22
    if (state.hour >= 24) {
      state.hour -= 24
      state.day++
    }
    const hour = state.hour
    const a = ((hour - 6) * Math.PI) / 12,
      day = T.MathUtils.clamp(Math.sin(a) * 1.6 + 0.34, 0, 1)
    const run = keys.has('shift'),
      turn = T.MathUtils.clamp(Number(keys.has('d')) - Number(keys.has('a')) + axis.x, -1, 1)
    const walk =
      driving && brake
        ? 0
        : T.MathUtils.clamp(
            Number(keys.has('w') || (driving && !!pedal.gas)) - Number(keys.has('s')) + axis.y,
            -1,
            1,
          )
    if (walk) sit = false
    const motor = auto.userData.kind === 'bike',
      rick = auto.userData.kind === 'auto'
    const targetSpeed = driving
      ? walk * (walk < 0 ? 4 : motor ? 15 : rick ? 11 : 19)
      : walk * (run ? 5.1 : 1.84)
    speed = T.MathUtils.damp(speed, targetSpeed, driving ? (brake ? 8 : walk ? 1.48 : 3.1) : 11, dt)
    if (Math.abs(speed) < 0.025) speed = 0
    yaw += turn * dt * (driving ? Math.sign(speed) * Math.min(1.37, Math.abs(speed) * 0.4) : 2.08)
    const step = speed * dt,
      prev = stride,
      lastX = pos.x,
      lastZ = pos.z
    const dx = step * Math.sin(yaw),
      dz = -step * Math.cos(yaw)
    const canMove = (x, z) =>
      !obstructed(x, z, driving ? (motor ? 0.68 : 1.16) : 0) &&
      !streets.traffic.some(({ obj }) => {
        if (obj === auto && driving) return false
        const p = obj.position,
          d = Math.hypot(p.x - x, p.z - z)
        return d < (driving ? 2.36 : 1.06) && d < Math.hypot(p.x - pos.x, p.z - pos.z)
      })
    if (canMove(pos.x + dx, pos.z)) pos.x += dx
    if (canMove(pos.x, pos.z + dz)) pos.z += dz
    const travel = Math.hypot(pos.x - lastX, pos.z - lastZ)
    if (travel < Math.abs(step) * 0.1) speed = 0
    const sprint = !driving && Math.abs(speed) > 2.8
    amount = T.MathUtils.damp(amount, Math.min(1, travel / Math.max(0.0001, dt * 1.45)), 13, dt)
    stride += travel * (sprint ? 2.87 : 4.9)
    if (!driving && Math.floor(prev / Math.PI) !== Math.floor(stride / Math.PI)) footfall(sprint)
    const heading = Math.PI - yaw + (speed < 0 && !driving ? Math.PI : 0)
    if (speed || first || driving)
      hero.rotation.y = lerpAngle(hero.rotation.y, heading, 1 - Math.exp(-dt * 13))
    hero.visible = !first
    stool.visible = sit
    stool.position.copy(pos)
    hero.userData.pose(t, stride, driving ? 0 : amount, sprint, 0, sit || driving, driving)
    if (driving) {
      auto.position.copy(pos)
      auto.position.y = 0.03 + Math.sin(stride * 2) * 0.009 * amount
      auto.rotation.y = Math.PI - yaw
      auto.rotation.z = T.MathUtils.damp(auto.rotation.z, 0.004 * speed * turn, 6, dt)
      auto.userData.roll(travel * Math.sign(speed), turn, dt)
      auto.visible = !first
      headlights.intensity = (1 - day) * 42
      if (motor) rider(hero, true)
      if (!motor && !rick) hero.visible = false
      hero.rotation.y = auto.rotation.y
      drivingPosition.set(0, motor ? 0.38 : 0.11, motor ? -0.095 : 0.12).applyQuaternion(auto.quaternion)
      pos.add(drivingPosition)
    } else {
      hero.userData.body.rotation.z -= turn * 0.078 * amount
      hero.userData.head.rotation.y += turn * -0.19
    }
    let best = Infinity,
      near = '',
      dist = 5,
      idx = 0
    sites.forEach(([, x, z], i) => {
      const d = Math.hypot(pos.x - x, pos.z - z)
      if (d < best) {
        best = d
        idx = i
      }
    })
    const storm = trip.storm || idx === 15 || Math.floor(hour + state.day * 3) % 5 === 1
    if (idx !== place || storm !== wet) {
      for (const lane of lanes) lane.roughness = storm ? 0.29 : 0.84
      wet = storm
      place = idx
    }
    let n = 0
    const partner = people[trip.partner]
    streets.update(dt, t, pos, partner?.position, day, wet)
    ambience(wet ? 1 : 0, driving ? speed : null, {
      listener: pos,
      yaw,
      traffic: streets.traffic,
      train: { x: 40, z: 25 },
      time: t,
      valley: true,
      auto: rick,
      accelerating: walk > 0,
    })
    for (const [id, actor] of Object.entries(people)) {
      if (actor === partner) {
        actor.visible = true
        if (driving) {
          actor.visible = (motor || rick) && !first
          actor.position
            .set(0, motor ? 0.4 : 0.08, -0.523)
            .applyQuaternion(auto.quaternion)
            .add(auto.position)
          actor.rotation.y = auto.rotation.y
          actor.userData.pose(t + 1, 0, 0, false, 0, true)
          if (motor) rider(actor, false)
        } else {
          // Stay beside Lingesh, fall behind at narrow corners and stop facing him.
          const facing = hero.rotation.y
          const target = actor.userData.follow || (actor.userData.follow = new T.Vector3())
          target.set(pos.x - Math.cos(facing) * 1.03, 0, pos.z + Math.sin(facing) * 1.03)
          if (obstructed(target.x, target.z))
            target.set(pos.x - Math.sin(facing), 0, pos.z - Math.cos(facing))
          const gap = actor.position.distanceTo(target)
          const moved = Math.min(dt * 6.3, gap * (1 - Math.exp(-dt * 8)))
          const dir = Math.atan2(target.x - actor.position.x, target.z - actor.position.z)
          if (gap > 0.015) {
            const x = actor.position.x + Math.sin(dir) * moved,
              z = actor.position.z + Math.cos(dir) * moved
            if (!obstructed(x, z)) actor.position.set(x, 0, z)
            else if (gap > 3) actor.position.copy(target)
          }
          const looking = Math.atan2(pos.x - actor.position.x, pos.z - actor.position.z)
          actor.rotation.y = lerpAngle(actor.rotation.y, moved > 0.006 ? dir : looking, 1 - Math.exp(-dt * 7))
          partnerStride += moved * (sprint ? 2.87 : 4.9)
          actor.userData.pose(t + 1, partnerStride, Math.min(1, moved / Math.max(0.001, dt * 1.46)), sprint)
          if (moved > 0.006) actor.userData.head.rotation.y += 0.26 * Math.max(0, Math.sin(t * 1.4))
          if (!speed && !sit) hero.userData.head.rotation.y -= 0.28
          if (pos.distanceTo(actor.position) < 4) {
            near = id
            dist = 1.4
          }
        }
      } else if (actor !== hero) {
        const site = placeAt(id, hour),
          [, x, z] = sites[site]
        const phase = t * 0.63 + n++ * 2.39,
          vel = Math.cos(phase)
        const previous = actor.position.x
        if (actor.userData.site !== site) {
          actor.position.set(x + (n % 2 ? 0.74 : -0.74), 0, z - 2.8 + n * 0.16)
          actor.userData.site = site
        } else if (pos.distanceTo(actor.position) > 3.3) {
          actor.position.x = T.MathUtils.damp(
            previous,
            x + Math.sin(phase) * 1.66 + (n % 2 ? 0.74 : -0.74),
            2,
            dt,
          )
        }
        const d = pos.distanceTo(actor.position)
        if (d < dist) {
          near = id
          dist = d
        }
        actor.visible = d < 42
        if (actor.visible) {
          const moved = Math.min(dt * 1.4, Math.abs(actor.position.x - previous))
          actor.userData.distance = (actor.userData.distance || 0) + moved
          const dir =
            d < 3.3
              ? Math.atan2(pos.x - actor.position.x, pos.z - actor.position.z)
              : Math.sign(actor.position.x - previous) * 1.57
          actor.rotation.y = lerpAngle(actor.rotation.y, dir, 1 - Math.exp(-dt * 7))
          actor.userData.pose(
            t + n,
            actor.userData.distance * 5.6,
            Math.min(1, moved / Math.max(0.001, dt * 1.4)),
            false,
          )
        }
      }
      if (actor.visible && actor.userData.strands) {
        actor.userData.strands.rotation.x = 0.03 * Math.sin(t * 2.2) + amount * 0.064 * Math.sin(stride)
        if (actor.userData.braid) {
          actor.userData.braid.rotation.z = 0.044 * Math.sin(t * 2.13) + 0.08 * amount * Math.sin(stride)
          actor.userData.shawl.rotation.z = 0.026 * Math.cos(t * 2) + amount * 0.042 * Math.cos(stride)
        }
      }
      shadows[id].position.copy(actor.position)
      shadows[id].position.y = 0.018
      shadows[id].visible = actor.visible
    }
    if (driving) near = ''
    if (field) points = field(pos)
    pin.position.y = 3 + 0.23 * Math.sin(t * 2.9)
    pin.rotation.y = t
    const meters = radar(pos, yaw, sites[trip.destination], points)
    waypoint.hidden = !field || meters <= 6
    if (!waypoint.hidden) {
      const next =
        points.find((p) => Math.hypot(p.x - pos.x, p.z - pos.z) > 3) || points.at(-1) || beacon.position
      const bearing = Math.atan2(next.x - pos.x, pos.z - next.z) - yaw
      const off = Math.atan2(Math.sin(bearing), Math.cos(bearing))
      waypoint.style.left = 50 + T.MathUtils.clamp((off / (aspect * 0.68)) * 44, -39, 39) + '%'
      waypoint.firstElementChild.style.transform = 'rotate(' + off + 'rad)'
      if (waypoint.lastElementChild.textContent !== meters + ' m')
        waypoint.lastElementChild.textContent = meters + ' m'
    }
    const key = [place, wet, driving, meters, Math.floor(hour * 12), near, first, sit, best < 6].join()
    if (key !== stamp) {
      stamp = key
      notify(place, near, wet, first, sit, best, driving, meters)
    }
    if (driving) {
      shadows.you.scale.set(1.7, 3, 1)
      shadows.you.rotation.z = auto.rotation.y
    } else shadows.you.scale.setScalar(1)
    lantern.position.set(sites[place][1] + 1, 3, sites[place][2] - 2)
    lantern.intensity = 18 * (1 - day) + 2
    wheel.rotation.z = t * 0.17
    rain.visible = wet
    rain.position.set(pos.x, (-t * 7) % 5, pos.z)
    const lightLevel = day * (wet ? 0.6 : 1)
    sky
      .set(0x17243f)
      .lerp(new T.Color(0xffba85), Math.max(0, 1 - Math.abs(day - 0.38) * 2.5))
      .lerp(new T.Color(wet ? 0x869496 : 0xaed8ed), lightLevel)
    scene.backgroundIntensity = 0.065 + lightLevel * 0.91
    scene.backgroundRotation.y = t * 0.004
    scene.fog.color.copy(sky)
    scene.fog.density = wet ? 0.026 : 0.012
    fill.intensity = 1.18 + lightLevel * 0.78
    sun.intensity = 0.52 + lightLevel * 1.6
    scene.environmentIntensity = 0.1 + 0.34 * lightLevel
    const offset = 1 + Math.abs(Math.sin(a)) * 1.6
    sun.target.position.copy(pos)
    sun.position
      .set(-Math.cos(a), offset, day > 0 ? -0.7 : 0.5)
      .normalize()
      .multiplyScalar(43)
      .add(pos)
    glow.position.set(-Math.cos(a), Math.sin(a), -0.4).multiplyScalar(118).add(pos)
    glow.visible = !wet && day > 0
    // Pull the following camera forward when a facade is between it and Lingesh.
    let distance = 0
    if (!first)
      for (let q = 0.1; q <= (driving ? 6.42 : 3.53); q += 0.1) {
        const cx = pos.x - Math.sin(yaw) * q,
          cz = pos.z + Math.cos(yaw) * q
        if (blocks.some(([a, b, w, d]) => Math.abs(cx - a) < w + 0.22 && Math.abs(cz - b) < d + 0.22)) break
        distance = q
      }
    const close = distance < (driving ? 2 : 0.68)
    if (close && driving) auto.visible = false
    if (close) {
      hero.visible = false
      shadows.you.visible = false
    }
    const groupView = partner && !driving && !close
    const lateral = groupView ? 0.47 : 0
    const h = (sit ? 1.28 : 1.65) + (first && !driving ? 0.024 * amount * Math.sin(stride * 2) : 0)
    camera.fov = T.MathUtils.damp(
      camera.fov,
      (driving ? 62 : groupView && aspect < 0.7 ? 65 : 54) + Math.abs(speed) * 0.54,
      4,
      dt,
    )
    camera.position.set(
      pos.x - Math.sin(yaw) * distance + Math.cos(yaw) * lateral,
      h + (close ? 0 : (driving ? 1.88 : 0.56) + pitch),
      pos.z + Math.cos(yaw) * distance + Math.sin(yaw) * lateral,
    )
    camera.lookAt(
      pos.x + Math.sin(yaw) * 3 + Math.cos(yaw) * lateral,
      h - (close ? 0.08 + pitch : 1.18),
      pos.z - Math.cos(yaw) * 3 + Math.sin(yaw) * lateral,
    )
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    expose(renderer, scene, camera, 0, wet ? 0.018 : 0.006, wet ? 0xf2faff : 0xfffaf5)
    if (driving) pos.sub(drivingPosition)
  }
  const axis = { x: 0, y: 0 },
    pedal = {}
  return {
    axis,
    pedal,
    nearby,
    get nav() {
      return { position: hero.position, site: trip.destination, points }
    },
    get kind() {
      return trainDriving ? 'train' : auto.userData.kind
    },
    get driving() {
      return driving
    },
    surfaces,
    drive,
    walls: streets.walls,
    start,
    frame,
    keys,
    turn: (dx, dy) => {
      yaw += dx * 0.006
      pitch = T.MathUtils.clamp(pitch + dy * 0.005, -0.67, 1.6)
    },
    view: () => (first = !first),
    sit: () => (sit = !sit),
  }
}
