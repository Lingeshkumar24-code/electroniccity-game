// On platforms without orientation locking, rotate only the driving viewport.
// The joystick reads the same rotation as the WebGL canvas.
export const rotated = () =>
  document.documentElement.classList.contains('wide-game') && innerHeight > innerWidth
export const viewport = () => (rotated() ? [innerHeight, innerWidth] : [innerWidth, innerHeight])
export const relative = (x, y) => (rotated() ? [y, -x] : [x, y])
// A touchscreen laptop with a mouse still has a fine primary pointer.
const coarse = matchMedia('(pointer: coarse)')
export const touchControls = () => coarse.matches
const applyInput = () => document.documentElement.classList.toggle('touch-input', touchControls())
applyInput()
coarse.addEventListener?.('change', applyInput)

export function movementKey(event) {
  const arrows = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }
  const key = event.key.toLowerCase()
  if (event.code?.startsWith('Key')) return event.code.slice(3).toLowerCase()
  return arrows[key] || key
}
let owner = null,
  locked = false
export function landscape(id, active) {
  if (active) {
    if (owner === id) return
    if (!touchControls()) return
    owner = id
    document.documentElement.classList.add('wide-game')
    // CSS also handles iOS browsers that require a physical turn.
    if (document.fullscreenElement && screen.orientation?.lock)
      screen.orientation
        .lock('landscape')
        .then(() => {
          if (owner) locked = true
          else screen.orientation.unlock()
        })
        .catch(() => {})
  } else {
    if (owner !== id) return
    owner = null
    document.documentElement.classList.remove('wide-game')
    if (locked) screen.orientation.unlock()
    locked = false
  }
  window.dispatchEvent(new Event('resize'))
}

export function bindStick(el, axes) {
  let pointer = null
  const knob = el.querySelector('b')
  const clear = () => {
    pointer = null
    axes.x = axes.y = 0
    knob.style.transform = ''
  }
  el.onpointermove = (e) => {
    if (e.pointerId !== pointer) return
    const r = el.getBoundingClientRect()
    const [x, y] = relative(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
    const radius = r.width * 0.32
    const l = Math.max(radius, Math.hypot(x, y))
    axes.x = x / l
    axes.y = -y / l
    knob.style.transform = 'translate(' + axes.x * radius + 'px,' + -axes.y * radius + 'px)'
  }
  el.onpointerdown = (e) => {
    if (pointer !== null) return
    pointer = e.pointerId
    el.setPointerCapture(pointer)
    el.onpointermove(e)
  }
  el.onlostpointercapture = el.onpointercancel = el.onpointerup = clear
  clear()
  return clear
}

export function pedals(container, state) {
  const touches = new Map()
  function sync() {
    for (const key of ['gas', 'brake', 'left', 'right']) {
      state[key] = [...touches.values()].includes(key)
      container.querySelector('[data-pedal="' + key + '"]')?.classList.toggle('pressed', state[key])
    }
  }
  // The player can mount before the first world frame has populated the HUD.
  sync()
  for (const button of container.querySelectorAll('[data-pedal]')) {
    button.onpointerdown = (e) => {
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      touches.set(e.pointerId, button.dataset.pedal)
      sync()
    }
    button.onpointerup =
      button.onpointercancel =
      button.onlostpointercapture =
        (e) => {
          touches.delete(e.pointerId)
          sync()
        }
    button.oncontextmenu = (e) => e.preventDefault()
  }
  return () => {
    touches.clear()
    sync()
  }
}
