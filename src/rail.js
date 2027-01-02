import * as T from 'three'
import { railSound } from './audio'
// The line has a buffer stop at each end. The driver can release the
// throttle and pull back on the stick to reverse along the same track.
export function railCab(train, axis, start, lo, hi, view, rate) {
  let velocity = 0,
    direction = -1
  return {
    start() {
      velocity = 0
      direction = -1
      train.position[axis] = start
    },
    drive(dt, throttle, brake) {
      const p = train.position
      velocity = T.MathUtils.damp(
        velocity,
        brake ? 0 : -throttle * rate,
        brake ? 6 : throttle ? 1.02 : 0.42,
        dt,
      )
      if (Math.abs(velocity) > 0.15) direction = Math.sign(velocity)
      else velocity = 0
      const before = p[axis]
      p[axis] = T.MathUtils.clamp(before + velocity * dt, lo, hi)
      if (p[axis] === lo || p[axis] === hi) velocity = 0
      const left = direction === -1 ? p[axis] - lo : hi - p[axis]
      railSound(velocity)
      return (
        Math.round(Math.abs(velocity) * 3.6) + ' km/h · ' + (left < 0.2 ? 'Reverse' : Math.ceil(left) + ' m')
      )
    },
    camera(cam) {
      const p = train.position,
        focus = p.clone()
      cam.position.copy(p)
      cam.position[axis] += direction * (view - 8)
      cam.position.y += 6.7
      if (axis === 'x') cam.position.z += 5
      else cam.position.x -= 3.3
      focus[axis] += direction * (view + 12)
      focus.y += 0.25
      cam.lookAt(focus)
    },
  }
}
