import { expose } from './optics'
import * as T from 'three'
import { human } from './models'
import { mouth, lipRounding } from './audio'

// The city remains paused. Draw a live, articulated actor against the last
// street view so the dialogue camera can run at full resolution.
export function conversation(renderer, cast) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.01, 6)
  const background = document.createElement('canvas')
  const ctx = background.getContext('2d')
  const texture = new T.CanvasTexture(background)
  texture.colorSpace = T.SRGBColorSpace
  scene.background = texture
  scene.add(new T.HemisphereLight(0xfff3df, 0xe5cccc, 1.65))
  const key = new T.DirectionalLight(0xffead0, 1.6)
  key.position.set(-3, 3, 4)
  const edge = new T.DirectionalLight(0xffc67e, 3.9)
  edge.position.set(4, 3, -3)
  scene.add(key, edge)
  const actors = []
  let id = null,
    ratio,
    age = 0,
    last = 0,
    chapter = -1,
    cue = '',
    closeup = false
  return {
    get active() {
      return id !== null
    },
    start(who, world, cam, self = false, line = '') {
      if (id === null) {
        ratio = renderer.getPixelRatio()
        renderer.render(world, cam)
        background.width = 400
        background.height = Math.round((400 * innerHeight) / innerWidth)
        ctx.filter = 'blur(7px) brightness(68%)'
        ctx.drawImage(renderer.domElement, -24, -24, background.width + 48, background.height + 48)
        texture.needsUpdate = true
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45, 1520 / Math.max(innerWidth, innerHeight)))
      }
      id = who
      age = 0
      last = 0
      cue = line
      chapter = Number(line[0] ?? -1)
      closeup = self
      if (!actors[id]) actors[id] = human(scene, cast, id)
      actors.forEach((a, k) => (a.visible = k === id))
      document.body.classList.add('filming')
    },
    stop() {
      if (id === null) return
      id = null
      renderer.setPixelRatio(ratio)
      document.body.classList.remove('filming')
    },
    frame(time) {
      const actor = actors[id],
        h = actor.scale.y,
        level = mouth()
      age += last ? Math.min(0.12, time - last) : 0
      last = time
      const fight = chapter === 4
      const tender = chapter === 1 || chapter === 5
      const avoid = Math.max(0, 1 - age / 1.6) * (fight || chapter === 3 ? 1 : 0)
      const direction = id === 0 ? 1 : -1
      const { head, arms, elbows, body, grips } = actor.userData
      actor.userData.anger = cue === '4a4' ? 0.82 : cue === '4a6' ? 0.48 : 0
      actor.userData.gaze = direction * (0.54 - 1.2 * avoid)
      actor.userData.round = lipRounding()
      actor.userData.pose(
        time,
        0,
        0,
        false,
        level,
        false,
        false,
        fight ? 0.84 : chapter === 3 ? 0.46 : tender ? -0.62 : 0,
      )
      body.rotation.x += 0.056 * avoid
      head.rotation.x += 0.147 * avoid + (tender ? 0.042 * Math.sin(age * 2) : 0.01)
      head.rotation.z += direction * (tender ? 0.094 : 0.029)
      const raised = id === 0 ? 1 : 0
      const emphasis = Math.sin(Math.min(1, age / 2.3) * Math.PI)
      if (['4a4', '4a5', '4a6', '5a3', '1a5', '1a3', '2a3'].includes(cue)) {
        arms[raised].rotation.x = -0.24 - emphasis * 0.32
        arms[raised].rotation.z = direction * 0.05
        elbows[raised].rotation.set(-1.74 - emphasis * 0.59, -direction * 0.27, -direction * 0.39)
        grips[raised](0.17 + 0.21 * emphasis)
      }
      actor.rotation.y = (id === 0 ? 0.17 : -0.17) + Math.sin(time * 0.83) * 0.044
      if (closeup) actor.rotation.y = Math.sin(time * 0.65) * 0.46
      actor.userData.head.rotation.y -= actor.rotation.y * 0.38
      camera.aspect = innerWidth / innerHeight
      const landscape = innerHeight <= 540 && innerWidth > innerHeight
      const distance = closeup ? 1.52 : (fight ? 1.08 : 1.2) - 0.075 * T.MathUtils.smoothstep(age, 0, 4)
      // Keep eyes on the unobscured side of a short landscape display.
      actor.position.x = landscape ? -0.146 * distance * camera.aspect : 0
      const focus = landscape ? 1.505 : closeup ? 1.46 : 1.535
      camera.position.set(0.015, 1.625 * h, distance)
      camera.lookAt(0, focus * h, 0)
      camera.updateProjectionMatrix()
      expose(renderer, scene, camera, distance - 0.08, 0, 0xfffaf6)
    },
  }
}
