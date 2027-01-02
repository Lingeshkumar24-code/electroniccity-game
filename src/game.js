import { expose, daylight } from './optics'
import { bindStick, pedals, landscape, viewport, relative } from './touch'
import { railCab } from './rail'
import { roadBike } from './props'
import { conversation } from './conversation'
import { room, activities } from './interiors'
import { play, footfall } from './audio'
import * as T from 'three'
import { buildCity, roads, clamp } from './city'
import { human, vehicle } from './models'
import { places, names } from './story'

const $ = (s) => document.querySelector(s),
  sin = Math.sin,
  cos = Math.cos,
  pi = Math.PI
const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a))
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const pavement = (p) => roads.every((r) => Math.min(Math.abs(p.x - r), Math.abs(p.z - r)) > 9)
const axisDist = (x) => Math.round(x / 104) * 104 - x
const direction = (p) => (Math.abs(axisDist(p.z)) < Math.abs(axisDist(p.x)) ? 'x' : 'z')

export async function createGame(prefs, ui) {
  const probe = document.createElement('canvas').getContext('webgl2')
  const ext = probe?.getExtension('WEBGL_debug_renderer_info')
  const software =
    ext && /swiftshader|llvmpipe|software/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  probe?.getExtension('WEBGL_lose_context')?.loseContext()
  if (software && prefs.quality === 1) prefs.quality = 0
  const renderer = new T.WebGLRenderer({ antialias: !software, powerPreference: 'high-performance' })
  const canvas = renderer.domElement,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.06, 410)
  $('#world').replaceChildren(canvas)
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const loader = new T.TextureLoader()
  const [sky, asphalt, cast, ...wall] = await Promise.all(
    ['sky.webp', 'asphalt.jpg', 'cast.webp', ...[0, 1, 2, 3].map((i) => 'wall' + i + '.webp')].map(
      async (f) => {
        const a = await loader.loadAsync(window.gameFiles?.[f] || './' + f)
        a.colorSpace = T.SRGBColorSpace
        return a
      },
    ),
  )
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = sky
  if (!software) {
    const env = document.createElement('canvas')
    env.width = 512
    env.height = 256
    env.getContext('2d').drawImage(sky.image, 0, 0, 512, 256)
    scene.environment = new T.CanvasTexture(env)
    scene.environment.colorSpace = T.SRGBColorSpace
    scene.environment.mapping = T.EquirectangularReflectionMapping
    scene.environmentIntensity = 0.52
  }
  scene.backgroundRotation.y = 2.09
  scene.environmentRotation.y = 2.09
  // Keep the horizon behind the fog even on low draw distances.
  const horizon = new T.Mesh(
    new T.CylinderGeometry(1, 1, 0.6, 48, 1, true),
    new T.MeshBasicMaterial({ color: 0xc2b4b3, side: T.BackSide }),
  )
  scene.add(horizon)
  scene.fog = new T.FogExp2(0xe9c3ab, 0.009)
  const ambient = new T.HemisphereLight(0xf0f6ff, 0xd0b59d, 1.6)
  const sun = new T.DirectionalLight(0xffdda8, 3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -32, right: 32, bottom: -32, top: 32, near: 1, far: 135 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.023
  sun.shadow.bias = -0.00035
  scene.add(ambient, sun, sun.target)
  const city = buildCity(scene, { wall, asphalt })
  const metro = railCab(city.train, 'z', 26, -213, 213, 24, 26)
  const player = human(scene, cast),
    bike = roadBike(scene),
    sedan = vehicle(scene, 0x98a9b9, false, true),
    auto = vehicle(scene, 0x007041, true, true)
  bike.add(shade(1.25, 2.8))
  let nearbyCar
  const shot = conversation(renderer, cast)
  let car = sedan,
    inside = null,
    sitting = false,
    outside = null
  const interiors = {}
  const driver = human(auto, cast)
  driver.position.set(0, 0.116, 0.12)
  driver.scale.setScalar(0.86)
  driver.userData.pose(0, 0, 0, false, 0, true, true)
  driver.visible = false
  auto.add(shade(2.14, 3.46))
  const castMembers = places.map((p, i) => {
    const npc = human(scene, cast, p.person)
    npc.position.set(p.x, 0.16, p.z)
    npc.rotation.y = i === 2 ? Math.PI : 0
    return npc
  })
  const walkers = [],
    traffic = []
  for (let i = 0; i < 32; i++) {
    const onX = i % 2 === 1,
      dir = i % 4 < 2 ? 1 : -1,
      street = ((Math.floor(i / 4) % 3) - 1) * 104
    const obj =
      i < 14
        ? human(scene, cast, (i % 3) + 1, [0x315596, 0x85315a, 0xbdb6a7, 0x915743][i % 4])
        : vehicle(scene, [0xb43225, 0xe9e9e5, 0x245263, 0x414342, 0x008342][i % 5], i % 5 === 4, true)
    const data = { obj, onX, dir, street, s: ((i * 57) % 352) - 176, v: i < 14 ? 1.16 : 6.2 + (i % 6) }
    obj.rotation.y = (onX ? pi / 2 : 0) + (dir < 0 ? pi : 0)
    ;(i < 14 ? walkers : traffic).push(data)
  }
  function shade(w, d) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d'),
      a = ctx.createRadialGradient(32, 32, 3, 32, 32, 32)
    a.addColorStop(0, '#090604cf')
    a.addColorStop(0.55, '#10090470')
    a.addColorStop(1, '#10090400')
    ctx.fillStyle = a
    ctx.fillRect(0, 0, 64, 64)
    const s = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
    )
    s.rotation.x = -pi / 2
    s.position.y = 0.028
    return s
  }
  if (software) {
    const cache = new Map()
    scene.traverse((a) => {
      if (!a.material?.isMeshStandardMaterial) return
      const m = a.material
      if (!cache.has(m))
        cache.set(
          m,
          new T.MeshLambertMaterial({
            map: m.map,
            color: m.color,
            emissiveMap: m.emissiveMap,
            emissive: m.emissive,
            vertexColors: m.vertexColors,
          }),
        )
      a.material = cache.get(m)
    })
  }
  const rim = new T.DirectionalLight(0xffdbad, 1.15)
  rim.position.set(14, 6, 12)
  scene.add(rim)
  const shadow = shade(1.14, 0.88),
    carShadow = shade(3, 6)
  for (const a of [player, ...castMembers, ...walkers.map((p) => p.obj)]) a.add(shadow.clone())
  for (const a of [sedan, ...traffic.map((p) => p.obj)]) a.add(carShadow.clone())

  const drops = new Float32Array(1800 * 6)
  const rainGeo = new T.BufferGeometry(),
    rainMat = new T.LineBasicMaterial({ color: 0xe3ebff, transparent: true, depthWrite: false })
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.LineSegments(rainGeo, rainMat)
  rain.frustumCulled = false
  scene.add(rain)
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = Math.random() * 38 - 19
    drops[i + 1] = Math.random() * 19 - 5
    drops[i + 2] = Math.random() * 38 - 19
  }
  let frozen = true,
    time = 0,
    yaw = 0,
    tilt = 0.172,
    target = -1,
    driving = false,
    speed = 0,
    pace = 0,
    stride = 0,
    wet = 0,
    state = 0,
    drag = null,
    action = null,
    lookTime = 0,
    skyText = '',
    lastMap = -1
  const keys = new Set()
  const focus = () => (driving ? car : player)
  const distance = (p) => Math.round(range(inside ? outside.position : focus().position, p))
  function resize() {
    const [w, h] = viewport()
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(software ? Math.min(0.92, 920 / w) : [0.72, 1, 1.65][prefs.quality], devicePixelRatio),
    )
    renderer.setSize(w, h)
    camera.far = prefs.quality === 0 ? 111 : 285
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)
  function configure() {
    resize()
    renderer.filmQuality = prefs.quality
    daylight(scene, renderer)
    renderer.shadowMap.enabled = prefs.quality > 0
    state = prefs.weather || [3, 2, 1, 2][Math.floor(time / 70) % 4]
    wet = state === 3 ? 1 : 0
  }
  function pause(flag) {
    frozen = flag
    if (!flag) shot.stop()
    keys.clear()
    drag = null
    resetInputs()
    if (flag) ui.ambience(inside ? 0.012 : wet * 0.25, null)
  }
  function setTarget(i) {
    const prev = target
    target = i
    const nearest =
      target >= 0 && places[target].person === 1 ? target : prev >= 0 && places[prev].person === 1 ? prev : 0
    castMembers.forEach((o, n) => (o.visible = places[n].person !== 1 || n === nearest))
  }
  function travel(i, start = false) {
    if (inside) leaveRoom()
    driver.visible = false
    if (player.parent !== scene) scene.add(player)
    player.rotation.set(0, 0, 0)
    player.scale.setScalar(1)
    car = sedan
    const p = places[i],
      xAxis = direction(p) === 'x'
    driving = false
    resetInputs()
    player.visible = true
    speed = 0
    pace = 0
    const offset = start && i === 0 ? 7.5 : 2.4
    yaw = xAxis ? -pi / 2 : 0
    tilt = 0.18
    const approach = [
      [0, 0],
      [2.15, 1.25],
      [1.3, -2.1],
      [2.25, 1.15],
      [2.25, 1.15],
      [1.3, -2.1],
    ][i]
    if (!i) player.position.set(p.x - 0.85, 0.16, p.z + offset)
    else {
      const [dx, dz] = approach
      yaw = Math.atan2(dx, -dz) - 0.22
      player.position.set(p.x - dx, 0.16, p.z - dz)
    }
    player.rotation.y = pi - yaw
    car.position.copy(player.position)
    car.position.y = 0.022
    car.rotation.y = xAxis ? -pi / 2 : pi
    if (xAxis) car.position.z = p.z + axisDist(p.z) - Math.sign(axisDist(p.z)) * 7
    else car.position.x = p.x + axisDist(p.x) - Math.sign(axisDist(p.x)) * 7
    auto.position.copy(sedan.position)
    // Park back to back, both pointing towards clear road.
    auto.rotation.y = car.rotation.y + pi
    if (xAxis) auto.position.x += 5.6
    else auto.position.z += 5.6
    bike.position.copy(sedan.position)
    if (xAxis) bike.position.x -= 4.6
    else bike.position.z -= 4.6
    bike.rotation.set(0, sedan.rotation.y, 0)
    auto.rotation.z = 0
    $('#speed').textContent = ''
    updateCamera()
    lastMap = -1
    hud()
  }
  function openRoom(i) {
    if (!activities[i] || driving || inside) return
    outside = { position: player.position.clone(), yaw, tilt, angle: player.rotation.y }
    inside = interiors[i] ??= room(i, cast, wall[0])
    inside.scene.add(player)
    player.position.set(0, 0, 4.96)
    player.rotation.y = pi
    stride = pace = 0
    yaw = 0
    tilt = 0.19
    player.userData.pose(time, 0, 0, false)
    ui.ambience(0.035, null)
    document.body.classList.add('indoors')
    $('#roomTitle').textContent = inside.name + '  /  ' + inside.zone
    $('#roomTask').textContent = inside.task + ' · Take the gold seat'
    hud()
  }
  function stand() {
    if (!sitting) return
    sitting = false
    document.body.classList.remove('seated')
    player.position.set(0, 0, 4.46)
    player.rotation.y = pi
    yaw = 0
    tilt = 0.18
    player.userData.pose(time, 0, 0, false)
  }
  function leaveRoom() {
    if (!inside) return
    stand()
    scene.add(player)
    player.position.copy(outside.position)
    player.rotation.y = outside.angle
    yaw = outside.yaw
    tilt = outside.tilt
    inside = null
    outside = null
    document.body.classList.remove('indoors')
    hud()
  }
  function sit() {
    if (!inside || sitting) return
    sitting = true
    document.body.classList.add('seated')
    player.position.set(0, 0.02, 3.07)
    player.rotation.y = pi
    player.userData.pose(time, 0, 0, false, 0, true)
    ui.activity(inside)
  }
  function blocked(p, r) {
    if (inside)
      return (
        Math.abs(p.x) > 6.48 - r ||
        Math.abs(p.z) > 7.67 - r ||
        inside.blocks.some((b) => Math.abs(p.x - b.x) < b.w + r && Math.abs(p.z - b.z) < b.d + r)
      )
    return (
      Math.max(Math.abs(p.x), Math.abs(p.z)) > 214 ||
      city.barriers.some((b) => Math.abs(p.x - b.x) < b.w + r && Math.abs(p.z - b.z) < b.d + r)
    )
  }
  function enterExit() {
    if (driving && car === city.train) {
      driving = false
      speed = 0
      player.visible = true
      car = sedan
      resetInputs()
      yaw = 0
      tilt = 0.18
      hud()
      return
    }
    if (driving) {
      let ok = false
      for (const ang of [0, pi, pi / 2, -pi / 2]) {
        const d = ang === 0 || ang === pi ? 2 : 3.1
        const p = car.position
          .clone()
          .add(new T.Vector3(cos(car.rotation.y + ang) * d, 0, -sin(car.rotation.y + ang) * d))
        if (!blocked(p, 0.28)) {
          scene.add(player)
          player.position.copy(p)
          ok = true
          break
        }
      }
      if (!ok) return ui.notify('Move the car to a clear space')
      player.rotation.y = car.rotation.y
      speed = 0
    } else {
      yaw = pi - car.rotation.y
      tilt = 0.235
    }
    if (driving) car.rotation.z = 0
    if (car.userData.kind === 'car') play('door', 0.66, driving ? 0.95 : 1.03)
    driving = !driving
    resetInputs()
    if (driving && car.userData.kind === 'auto') car.add(driver)
    driver.visible = car.userData.kind === 'auto' && driving
    player.visible = !driving || car === bike
    if (driving && car === bike) {
      bike.add(player)
      player.position.set(0, 0.36, -0.08)
      player.rotation.set(0, 0, 0)
    }
    if (!driving) {
      tilt = 0.18
      $('#speed').textContent = ''
    }
    hud()
  }
  function interact() {
    if (!frozen) {
      hud()
      if (action) action()
    }
  }
  function take(v) {
    if (frozen || driving || inside || range(v.position, player.position) > 8) return
    const moving = traffic.find((t) => t.obj === v)
    if (moving) moving.parked = true
    car = v
    enterExit()
  }
  const doorNear = () => [1, 5].find((i) => range(places[i], player.position) < 10)
  function door() {
    if (frozen) return
    if (inside) leaveRoom()
    else openRoom(doorNear())
  }
  $('#door').onclick = door
  $('#metro').onclick = () => {
    if (frozen || driving || inside || range(player.position, places[0]) > 16) return
    car = city.train
    driving = true
    player.visible = false
    yaw = 0
    metro.start()
    resetInputs()
    hud()
  }
  $('#cityBike').onclick = () => take(bike)
  $('#streetCar').onclick = () => {
    if (nearbyCar) take(nearbyCar.obj)
  }
  $('#auto').onclick = () => take(auto)
  $('#selfie').onclick = () => ui.selfie()
  $('#action').onclick = interact
  $('#horn').onclick = () => {
    if (driving && !frozen) play('horn', 0.42)
  }
  window.addEventListener('keydown', (e) => {
    if (frozen || e.repeat || ui.blocked() || e.altKey || e.ctrlKey || e.metaKey) return
    if (['Space', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'KeyE'].includes(e.code))
      e.preventDefault()
    keys.add(e.code)
    if (e.code === 'KeyE') interact()
    if (e.code === 'KeyT' && nearbyCar) take(nearbyCar.obj)
    if (e.code === 'KeyG') take(bike)
    if (e.code === 'KeyJ' && !$('#metro').hidden) $('#metro').click()
    if (e.code === 'KeyF') take(auto)
    if (e.code === 'KeyB') door()
    if (e.code === 'KeyV') ui.selfie()
    if (e.code === 'KeyH' && driving) play('horn', 0.42)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    if (!frozen) ui.pause()
  })
  canvas.onpointerdown = (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const [dx, dy] = relative(e.clientX - drag.x, e.clientY - drag.y)
    yaw += dx * prefs.look * 0.000105
    tilt = clamp(tilt + dy * 0.004, -0.085, 0.93)
    drag.x = e.clientX
    drag.y = e.clientY
    lookTime = time
  }
  canvas.onlostpointercapture = () => (drag = null)
  const joy = {},
    touch = {}
  const resetStick = bindStick($('#stick'), joy),
    clearPedals = pedals($('#cityPedals'), touch)
  function resetInputs() {
    resetStick()
    clearPedals()
    landscape('city', driving && !frozen)
    $('#cityPedals').hidden = !driving
    $('#hud').classList.toggle('motor', driving)
  }
  $('#boost').onpointerdown = (e) => {
    keys.add('Boost')
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  $('#boost').onlostpointercapture = () => keys.delete('Boost')
  const key = (...names) => +names.some((k) => keys.has(k))
  function move(dt) {
    const f = clamp(
        key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') + joy.y + Number(touch.gas || false),
        -1,
        1,
      ),
      r = clamp(key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + joy.x, -1, 1)
    if (driving) {
      const brake = key('Space', 'Boost') || touch.brake
      if (car === city.train) {
        $('#speed').textContent = metro.drive(dt, f, brake)
        return
      }
      const rick = car.userData.kind === 'auto',
        motor = car === bike
      if (motor) {
        const { pose, body, legs, knees, feet } = player.userData
        pose(time, 0, 0, false, 0, true, true)
        body.rotation.x = 0.25
        for (const i of [0, 1]) {
          const side = i ? 1 : -1
          legs[i].rotation.set(-1.09, side * 0.23, side * 0.28)
          knees[i].rotation.x = 1.89
          feet[i].rotation.x = -0.8
        }
        bike.rotation.z = T.MathUtils.damp(
          bike.rotation.z,
          -r * Math.min(0.32, Math.abs(speed) * 0.027),
          5,
          dt,
        )
      }
      speed = clamp(
        speed + dt * f * (speed * f < 0 ? 19 : motor ? 11.4 : rick ? 6.7 : 9.4),
        rick ? -5 : -9,
        rick ? 16 : 26,
      )
      if (rick) {
        driver.userData.pose(time, 0, 0, false, 0, true, true)
        car.rotation.z += (-r * speed * 0.0025 - car.rotation.z) * Math.min(dt * 8, 1)
        car.position.y = 0.022 + Math.sin(time * 34) * 0.003
      }
      if (!f || brake) speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - dt * (brake ? 28 : 4))
      const p = car.position,
        turn =
          (r * (motor ? 2.66 : rick ? 2.38 : 1.88) * dt * clamp(speed / 3, -1, 1)) /
          (1 + Math.abs(speed) * 0.018)
      car.rotation.y -= turn
      const vec = new T.Vector3(sin(car.rotation.y), 0, cos(car.rotation.y))
      const next = p.clone().addScaledVector(vec, speed * dt)
      if (
        (rick ? [-0.78, 0, 0.78] : [-1.26, 0, 1.26]).some((d) =>
          blocked(next.clone().addScaledVector(vec, d), motor ? 0.45 : rick ? 0.68 : 0.98),
        ) ||
        [sedan, auto, bike].some(
          (o) =>
            o !== car &&
            range(next, o.position) < (o === bike || motor ? 2 : 2.88) &&
            range(next, o.position) < range(p, o.position),
        ) ||
        pavement(next) ||
        traffic.some(
          (t) => range(t.obj.position, next) < 2.8 && range(t.obj.position, p) > range(t.obj.position, next),
        )
      ) {
        speed *= -0.19
      } else {
        p.copy(next)
        car.userData.roll(speed * dt, r, dt)
      }
      if (!drag && (time - lookTime > 1.35 || r)) yaw += delta(yaw, pi - car.rotation.y) * Math.min(1, dt * 6)
      $('#speed').textContent =
        (motor ? 'Bike · ' : rick ? 'Auto · ' : '') + Math.round(Math.abs(speed) * 3.6) + ' km/h'
    } else {
      $('#speed').textContent = ''
      const l = Math.hypot(f, r),
        run = key('ShiftLeft', 'ShiftRight', 'Boost'),
        p = player.position
      const amount = Math.min(1, l),
        step = ((run ? 5.3 : 2.05) * dt) / Math.max(l, 1)
      const dx = (r * cos(yaw) + f * sin(yaw)) * step,
        dz = (r * sin(yaw) - f * cos(yaw)) * step
      const oldX = p.x,
        oldZ = p.z
      if (l) {
        player.rotation.y += delta(player.rotation.y, Math.atan2(dx, dz)) * Math.min(1, 13 * dt)
        const hit = (q) =>
          blocked(q, 0.255) ||
          (!inside &&
            (range(q, sedan.position) < 1.68 ||
              range(q, auto.position) < 1.12 ||
              range(q, bike.position) < 0.69 ||
              castMembers.some((n) => n.visible && range(q, n.position) < 0.6)))
        if (!hit({ x: p.x + dx, z: p.z })) p.x += dx
        if (!hit({ x: p.x, z: p.z + dz })) p.z += dz
      }
      p.y = inside ? 0 : pavement(p) ? 0.16 : 0.025
      pace += (amount - pace) * Math.min(1, dt * 15)
      const prevStep = Math.floor(stride / pi)
      stride += dt * pace * (run ? 12 : 8)
      if (Math.floor(stride / pi) !== prevStep && (p.x !== oldX || p.z !== oldZ)) footfall(run)
      player.userData.pose(time, stride, pace, run)
    }
  }
  function updateCamera() {
    const p = focus().position.clone()
    p.y += driving ? 1.48 : inside ? 1.26 : 1.14
    if (!driving) {
      p.x += (innerWidth / innerHeight < 0.7 ? 0.29 : 0.58) * cos(yaw)
      p.z += (innerWidth / innerHeight < 0.7 ? 0.29 : 0.58) * sin(yaw)
    }
    const d = driving
      ? car === bike
        ? 4.65
        : car.userData.kind === 'auto'
          ? 5.4
          : 7.65
      : inside
        ? 2.58
        : window.innerWidth < 600
          ? 3.42
          : 2.94
    const ray = new T.Vector3(-sin(yaw) * cos(tilt), sin(tilt), cos(yaw) * cos(tilt))
    let len = d
    for (let i = 0.5; i <= d; i += 0.17) {
      const q = p.clone().addScaledVector(ray, i)
      if (inside ? Math.abs(q.x) > 7.25 || Math.abs(q.z) > 7.6 : blocked(q, 0.13)) {
        len = i - 0.16
        break
      }
    }
    camera.position.copy(p).addScaledVector(ray, len)
    camera.lookAt(p)
    city.canopy.visible = !(driving && car === city.train)
    if (driving && car === city.train) metro.camera(camera)
    const size = camera.far * 0.87
    horizon.position.set(p.x, -0.245 * size, p.z)
    horizon.scale.setScalar(size)
    sun.target.position.copy(p)
    sun.position.copy(p).add(new T.Vector3(-25, 38, -32))
  }
  function weather(dt) {
    state = prefs.weather || [3, 2, 1, 2][Math.floor(time / 70) % 4]
    wet += ((state === 3 ? 1 : 0) - wet) * Math.min(1, dt * 0.59)
    const clear = state === 1
    scene.fog.density = (clear ? 0.005 : 0.0077 + 0.003 * wet) + (prefs.quality === 0 ? 0.006 : 0)
    scene.fog.color.set(clear ? 0xffd5a7 : 0xb1b6c3)
    scene.backgroundIntensity = clear ? 1.32 : 1 - 0.31 * wet
    sun.intensity = clear ? 3.7 : 1.33 - wet * 0.46
    city.road.visible = wet > 0.03 && prefs.quality > 0
    city.road.material.uniforms.wetness.value = wet
    rain.visible = wet > 0.06
    rainMat.opacity = 0.195 * wet
    if (rain.visible) {
      rain.position.copy(camera.position)
      for (let j = 0; j < drops.length; j += 6) {
        drops[j + 1] -= dt * 16
        drops[j] += dt * 1.05
        if (drops[j + 1] < -4) {
          drops[j + 1] += 18
          drops[j] = Math.random() * 38 - 19
        }
        drops[j + 3] = drops[j] - 0.024
        drops[j + 4] = drops[j + 1] + 0.32
        drops[j + 5] = drops[j + 2]
      }
      rainGeo.attributes.position.needsUpdate = true
    }
    const m = (18 * 60 + 32 + Math.floor(time / 8)) % 1440,
      txt =
        ['', 'Clear', 'Cloudy', 'Rain'][state] +
        '  ·  ' +
        String(Math.floor(m / 60)).padStart(2, '0') +
        ':' +
        String(m % 60).padStart(2, '0')
    if (txt !== skyText) {
      $('#sky').textContent = skyText = txt
    }
    ui.ambience(wet, driving ? speed : null, {
      rail: car === city.train && driving,
      auto: car.userData.kind === 'auto',
      accelerating: driving && (key('KeyW', 'ArrowUp') || touch.gas || joy.y > 0.1),
      listener: focus().position,
      train: city.train.position,
      traffic,
      time,
      yaw,
    })
  }
  function simulate(dt) {
    const pos = focus().position
    if (!driving || car !== city.train) city.train.position.z = ((time * 12 + 185) % 520) - 260
    for (const t of [...traffic, ...walkers]) {
      if (t.parked) continue
      const walk = t.v < 2,
        lane = t.street + t.dir * (t.onX ? -1 : 1) * (walk ? 10.1 : 3.04)
      let next = t.s + dt * t.dir * t.v
      if (Math.abs(next) > 236) next = -Math.sign(next) * 236
      const q = t.onX ? { x: next, z: lane } : { x: lane, z: next }
      if (
        walk ||
        [sedan.position, auto.position, pos].every(
          (p) => range(p, q) > 3.32 || range(p, q) >= range(p, t.obj.position),
        )
      )
        t.s = next
      t.obj.position.set(t.onX ? t.s : lane, walk && pavement(q) ? 0.16 : 0.025, t.onX ? lane : t.s)
      t.obj.visible = range(t.obj.position, pos) < (walk ? 46 : 108)
      if (t.obj.visible && walk) t.obj.userData.pose(time, time * 5, 0.66, false)
    }
    for (const t of city.trees) t.visible = range(t.position, pos) < 110
    castMembers.forEach((n) => {
      if (!n.visible) return
      n.userData.pose(time, 0, 0, false)
      if (range(n.position, pos) < 15) n.rotation.y = Math.atan2(pos.x - n.position.x, pos.z - n.position.z)
    })
  }
  function hud() {
    const p = focus().position,
      el = $('#action')
    nearbyCar = null
    if (!inside && !driving)
      for (const t of traffic) {
        const d = range(t.obj.position, p)
        if (d < 5.5 && (!nearbyCar || d < range(nearbyCar.obj.position, p))) nearbyCar = t
      }
    $('#metro').hidden = !!inside || driving || range(player.position, places[0]) > 16
    $('#cityBike').hidden = !!inside || driving || range(bike.position, p) > 8
    $('#streetCar').hidden = !nearbyCar
    if (nearbyCar) $('#streetCar').textContent = 'T · Take ' + nearbyCar.obj.userData.kind
    if (inside) {
      $('#auto').hidden = $('#horn').hidden = $('#selfie').hidden = true
      const desk = range(inside.desk, p) < 2.35
      $('#door').hidden = !desk
      if ($('#door').textContent !== 'B · Exit') $('#door').textContent = 'B · Exit'
      $('#marker').hidden = true
      el.hidden = false
      action = desk ? sit : leaveRoom
      const prompt = 'E · ' + (desk ? inside.verb : 'Exit building')
      if (el.textContent !== prompt) el.textContent = prompt
      return
    }
    $('#selfie').hidden = driving
    const nearbyDoor = doorNear()
    $('#door').hidden = driving || nearbyDoor === undefined
    if (nearbyDoor) {
      const text = 'B · Enter ' + activities[nearbyDoor].name
      if ($('#door').textContent !== text) $('#door').textContent = text
    }
    const autoNear = range(p, auto.position) < 8
    const carNear = range(p, sedan.position) < 6.8
    const i = castMembers.findIndex((n) => n.visible && range(n.position, p) < 3.65)
    const nearby = !driving && i >= 0
    const useAuto = autoNear && (!carNear || range(p, auto.position) < range(p, sedan.position))
    action = driving
      ? enterExit
      : nearby
        ? () => ui.interact(i)
        : useAuto
          ? () => take(auto)
          : carNear
            ? () => take(sedan)
            : null
    $('#auto').hidden = driving || !autoNear || (!nearby && useAuto)
    el.hidden = !action
    const text =
      'E  ·  ' +
      (nearby
        ? 'Talk to ' + names[places[i].person]
        : driving
          ? car === city.train
            ? 'Exit metro'
            : car === bike
              ? 'Get off bike'
              : car.userData.kind === 'auto'
                ? 'Exit auto'
                : 'Exit car'
          : useAuto
            ? 'Drive auto'
            : 'Enter car')
    if (el.textContent !== text) el.textContent = text
    $('#horn').hidden = !driving
    const hints = driving
      ? '<kbd>WASD</kbd> Drive <kbd>H</kbd> Horn <kbd>Space</kbd> Brake <kbd>Esc</kbd> Pause'
      : '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Run <kbd>Drag</kbd> Look <kbd>Esc</kbd> Pause'
    if ($('.keys').innerHTML !== hints) $('.keys').innerHTML = hints
    const marker = $('#marker')
    marker.hidden = target < 0 || (nearby && i === target)
    if (!marker.hidden) {
      const t = places[target],
        v = new T.Vector3(t.x, 2.27, t.z).project(camera)
      if (v.z > 1) {
        v.x = delta(yaw, Math.atan2(t.x - p.x, p.z - t.z)) > 0 ? 1 : -1
        v.y = 0
      }
      marker.style.left = clamp(v.x * 50 + 50, 6, 94) + '%'
      marker.style.top = clamp(50 - v.y * 50, 21, 77) + '%'
      marker.querySelector('span').textContent = distance(t) + ' m'
    }
    if (time - lastMap > 0.09) {
      drawMap($('#map canvas'))
      lastMap = time
    }
  }
  function drawMap(c, full = false) {
    const ctx = c.getContext('2d'),
      w = c.width,
      p = inside ? outside.position : focus().position,
      scale = full ? w / 464 : w / 143
    ctx.fillStyle = '#172026'
    ctx.fillRect(0, 0, w, w)
    ctx.save()
    ctx.translate(w / 2, w / 2)
    ctx.scale(scale, scale)
    if (!full) ctx.translate(-p.x, -p.z)
    ctx.fillStyle = '#293338'
    for (const b of city.barriers) ctx.fillRect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2)
    ctx.fillStyle = '#515b60'
    for (const r of roads) {
      ctx.fillRect(-250, r - 6, 500, 12)
      ctx.fillRect(r - 6, -250, 12, 500)
    }
    ctx.fillStyle = '#b5964e'
    ctx.fillRect(-0.82, -250, 1.64, 500)
    function dot(x, y, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 2 * pi)
      ctx.fill()
    }
    if (target >= 0) {
      ctx.strokeStyle = '#ffbb30'
      ctx.setLineDash([3, 3])
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(p.x, p.z)
      ctx.lineTo(places[target].x, places[target].z)
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    places.forEach((t, i) => {
      dot(t.x, t.z, full ? 10 : 5.3, target === i ? '#ffc137' : '#f8eee4')
      ctx.font = 'bold ' + (full ? 12 : 7) + 'px sans-serif'
      ctx.fillStyle = '#15191c'
      ctx.fillText(i + 1, t.x, t.z)
    })
    if (!driving) {
      dot(bike.position.x, bike.position.z, full ? 4 : 2.9, '#ffaa33')
      dot(sedan.position.x, sedan.position.z, full ? 4 : 2.9, '#59dff9')
      dot(auto.position.x, auto.position.z, full ? 4 : 2.9, '#5eed83')
    }
    ctx.translate(p.x, p.z)
    ctx.rotate(yaw)
    ctx.scale(full ? 1.52 : 1, full ? 1.52 : 1)
    ctx.beginPath()
    ctx.moveTo(0, -5)
    ctx.lineTo(4, 5)
    ctx.lineTo(0, 3.2)
    ctx.lineTo(-4, 5)
    ctx.closePath()
    ctx.fillStyle = 'white'
    ctx.strokeStyle = '#182127'
    ctx.setLineDash([])
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = 'white'
    ctx.font = 'bold 22px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('N', w / 2, 28)
  }
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = clamp((now - last) / 1000, 0, 0.1)
    last = now
    if (shot.active) {
      shot.frame(now * 0.001)
      return
    }
    if (frozen && !sitting) return
    time += dt
    if (inside) {
      if (sitting) {
        player.userData.pose(time, 0, 0, false, 0, true)
        camera.position.set(1.37, 1.53, 1.74)
        if (camera.aspect >= 1.16) camera.lookAt(-0.38, 1.075, 2.68)
        else camera.lookAt(0, 0.82, 3.06)
      } else {
        move(dt)
        updateCamera()
        hud()
      }
      inside.actors.forEach((n, i) => n.userData.pose(time + i, 0, 0, false, 0, true))
      expose(renderer, inside.scene, camera)
      return
    }
    move(dt)
    simulate(dt)
    updateCamera()
    weather(dt)
    hud()
    expose(renderer, scene, camera, 0, 0.003 + wet * 0.009, wet > 0.5 ? 0xf3f9ff : 0xfffaf3)
  })
  return {
    pause,
    configure,
    travel,
    drawMap,
    distance,
    setTarget,
    stand,
    openRoom,
    film: (id, self = false, cue) => shot.start(id, inside?.scene || scene, camera, self, cue),
  }
}
