import * as T from 'three'
import { human } from './models'
import { mouth } from './audio'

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
    closeup = false
  return {
    get active() {
      return id !== null
    },
    start(who, world, cam, self = false) {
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
      actor.userData.pose(time, 0, 0, false, level)
      actor.rotation.y = (id === 0 ? 0.17 : -0.17) + Math.sin(time * 0.83) * 0.044
      if (closeup) actor.rotation.y = Math.sin(time * 0.65) * 0.46
      actor.userData.head.rotation.y -= actor.rotation.y * 0.38
      camera.aspect = innerWidth / innerHeight
      const landscape = innerHeight <= 540 && innerWidth > innerHeight
      const distance = closeup ? 1.52 : 1.19
      // Keep eyes on the unobscured side of a short landscape display.
      actor.position.x = landscape ? -0.146 * distance * camera.aspect : 0
      const focus = landscape ? 1.505 : closeup ? 1.46 : 1.535
      camera.position.set(0.015, 1.625 * h, distance)
      camera.lookAt(0, focus * h, 0)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    },
  }
}
