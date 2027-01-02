import * as T from 'three'
export const routes = [
  {
    length: 1850,
    start: 'Cinema Road',
    end: 'Lake viewpoint',
    via: ['Theatre district', 'Silk Board flyover', 'Lake Road', 'Lakeside', 'Lake viewpoint'],
  },
  {
    length: 2400,
    start: 'Tea shop',
    end: 'Shiva temple',
    via: ['Electronic City', 'Metro corridor', 'Lakeside', 'Temple Road', 'Shiva temple'],
  },
]
const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp
export const xAt = (s, dir) => dir * (20 * Math.sin(s / 86) + 6 * Math.sin(s / 40) + 8 * Math.sin(s / 134))
export const slope = (s, dir) => (xAt(s + 1, dir) - xAt(s - 1, dir)) * 0.5

// Distance is measured along the route. Steering controls lateral speed;
// gentle bend assistance lets a thumb rest without sending the rider off-road.
export function motorcycle() {
  const state = { axis: {}, keys: new Set(), pedals: {}, traffic: [] }
  state.reset = (index) => {
    Object.assign(state, {
      index,
      dir: index ? -1 : 1,
      travel: 0,
      lane: -2.15,
      speed: 0,
      lean: 0,
      drift: 0,
      elapsed: 0,
      cruise: false,
      brake: false,
      arrived: false,
      warn: 0,
      hits: 0,
      length: routes[index].length,
    })
    state.traffic = Array.from({ length: 7 }, (_, i) => ({
      s: [42, 100, 156, 200, 71, 126, 187][i],
      lane: [-5.7, -2, -5.7, -2, 2, 5.7, 2][i],
      speed: [10, 12, 9, 15, -11, -15, -9][i],
    }))
  }
  state.update = (dt) => {
    const q = state,
      { keys, axis, pedals: p } = q
    const key = (a, b) => keys.has(a) || keys.has(b)
    const steer = clamp(
      Number(key('d', 'arrowright') || !!p.right) - Number(key('a', 'arrowleft') || !!p.left) + (axis.x || 0),
      -1,
      1,
    )
    const gas = key('w', 'arrowup') || p.gas || axis.y > 0.27
    q.brake = key('s', 'arrowdown') || keys.has(' ') || p.brake || axis.y < -0.31
    if (q.brake || gas || Math.abs(steer) > 0.14) q.cruise = false
    q.elapsed += dt
    if (q.arrived) return
    q.warn = Math.max(0, q.warn - dt)
    const top = q.cruise ? 17.5 : 23.5
    let speed =
      q.speed + dt * (q.brake ? -14 : gas || q.cruise ? 5.9 - q.speed * 0.12 : -1.75 - q.speed * 0.035)
    const bend = (slope(q.travel + 10, q.dir) - slope(q.travel, q.dir)) * 0.1
    let adjust = steer
    if (q.cruise) {
      const blocked = q.traffic.some((t) => t.lane === -2 && t.s > q.travel - 5 && t.s < q.travel + 32)
      adjust = clamp(((blocked ? -5.65 : -2.05) - q.lane) * 0.39, -0.8, 0.8)
    }
    speed = clamp(speed, 0, Math.min(top, Math.sqrt(17 * (q.length - q.travel))))
    q.drift = damp(q.drift, adjust * Math.min(5.3, speed * 0.46), 6, dt)
    const next = q.lane + q.drift * dt
    q.lane = clamp(next, -7.32, 7.32)
    if (next !== q.lane) speed = Math.max(0, speed - 8 * dt)
    q.lean = damp(
      q.lean,
      clamp(0.31 * adjust * Math.min(1, speed / 5) + bend * speed * speed * 0.065, -0.42, 0.42),
      5,
      dt,
    )
    for (const car of q.traffic) {
      car.s += car.speed * dt
      if (car.s < q.travel - 26 || car.s > q.travel + 278) car.s = q.travel + 205 + q.traffic.indexOf(car) * 9
      if (Math.abs(car.lane - q.lane) > 1.38) continue
      const gap = car.s - q.travel
      if (car.speed > 0 && gap >= 0 && gap < 4.8 + speed * 0.45 && speed > car.speed) {
        speed = Math.min(speed, car.speed + Math.max(0, gap - 5) * 0.75)
        q.warn = 0.55
      } else if (car.speed < 0 && Math.abs(gap) < 4.2) {
        speed *= 0.27
        q.hits++
        q.warn = 1.4
        q.lane = -2.1
        car.s = q.travel + 205
      }
    }
    q.speed = speed
    q.travel = Math.min(q.length, q.travel + speed * dt)
    if (q.length - q.travel < 0.22) {
      q.arrived = true
      q.arrivedAt = q.elapsed
      q.travel = q.length
      q.speed = 0
    }
  }
  return state
}
