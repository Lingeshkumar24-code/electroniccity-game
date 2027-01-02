import { load, save, award } from './progress'
import { estate } from './estate'
import { distance, houseGame, floors } from './house-rules'
import { bindStick, relative, landscape, touchControls } from './touch'
import { prepareSound, score, ambience, enable, footfall, play, stopLine, heartbeat } from './audio'
const $ = (id) => document.getElementById(id)
const saveKey = 'fourth-bell-v1'
let renderer
function remember(n) {
  save(saveKey, n)
}
export function enterHouse(prefs, leave) {
  const host = $('house'),
    menu = $('houseMenu'),
    hud = $('houseHUD'),
    keys = new Set(),
    axis = {}
  let phase = 'title',
    index = 0,
    game,
    last = 0,
    time = 0,
    frameId,
    drag,
    light = 0,
    pulse = 0,
    nextStorm = 4,
    rumble = 0,
    step = 0,
    note = 0,
    ready = false
  try {
    index = Math.min(3, Math.max(0, parseInt(load(saveKey)) || 0))
  } catch {}
  const events = new AbortController(),
    opt = { signal: events.signal }
  const stick = bindStick($('hallStick'), axis)
  const chart = $('plan').getContext('2d')
  function reset() {
    keys.clear()
    stick()
    drag = null
  }
  let nextKnock = 0,
    nextPulse = 0,
    nextBreath = 0
  const stings = new Set()
  function fright(...args) {
    const fx = play(...args)
    if (fx) {
      stings.add(fx)
      fx.onended = () => stings.delete(fx)
    }
  }
  function hush() {
    for (const source of stings) source.stop()
    stings.clear()
  }
  function haunt(danger) {
    const dx = game.ghost.x - game.player.x,
      dz = game.ghost.z - game.player.z
    const side = (dx * Math.cos(game.yaw) + dz * Math.sin(game.yaw)) / Math.max(0.1, Math.hypot(dx, dz))
    if (time >= nextKnock && danger < 0.55) {
      fright('knocks', 0.54, 0.78 + Math.random() * 0.24, Math.random() < 0.5 ? -0.84 : 0.84)
      nextKnock = time + 12 + Math.random() * 11
    }
    if (game.active && danger > 0.08 && time >= nextPulse) {
      heartbeat(0.35 + danger * 0.65)
      nextPulse = time + 1.02 - danger * 0.59
    }
    if (game.active && danger > 0.29 && time >= nextBreath) {
      fright('keeper', 0.45 + danger * 0.24, 0.72 + index * 0.067, side)
      nextBreath = time + 8
    }
  }
  function audio() {
    enable(prefs.audio, prefs.volume)
    $('houseSound').textContent = prefs.audio ? 'Sound on' : 'Muted'
    ambience(0.85, null)
    score('house')
    if (prefs.audio) for (const name of ['bell', 'knocks', 'keeper']) prepareSound(name)
  }
  function overlay(kind, label, title, copy, action) {
    hush()
    phase = kind
    menu.hidden = false
    hud.hidden = true
    host.dataset.phase = kind
    reset()
    $('hallTag').textContent = label
    $('hallName').textContent = title
    $('hallDescription').textContent = copy
    $('hallPlay').textContent = action
    $('restartHouse').hidden = kind === 'win' || kind === 'caught' || (kind === 'title' && !index)
    $('restartHouse').textContent = kind === 'title' ? 'New game' : 'Restart level'
  }
  function title() {
    host.hidden = false
    $('houseSound').textContent = prefs.audio ? 'Sound on' : 'Muted'
    overlay(
      'title',
      'A ghost story  /  Four levels',
      'The Fourth Bell',
      'Four bells seal the house. Ring them before the keeper finds you.',
      index ? 'Continue · ' + floors[index].name : 'Enter the house',
    )
  }
  function resume() {
    phase = 'play'
    host.dataset.phase = phase
    menu.hidden = true
    hud.hidden = false
    last = performance.now()
    reset()
    audio()
  }
  function start(i) {
    hush()
    nextKnock = 2.2
    nextPulse = nextBreath = 0
    index = i
    remember(index)
    game = houseGame(index)
    renderer ??= estate(host, prefs)
    renderer.build(game)
    landscape('house', true)
    time = step = pulse = note = rumble = light = 0
    nextStorm = 3.5
    $('levelName').textContent = index + 1 + ' / 4  ·  ' + game.level.name
    resume()
    hint(
      touchControls()
        ? 'Drag to look · Use the stick to move · Flash repels her'
        : 'WASD to move · Drag or ← → to look · E to use · Space to flash',
      5,
    )
    ready = true
  }
  function hint(msg, seconds = 3) {
    $('hallHint').textContent = msg
    note = seconds
  }
  function pause() {
    if (phase === 'play')
      overlay(
        'pause',
        'Level ' + (index + 1) + ' / 4',
        game.level.name,
        'Follow the gold marks on the map. Press E to interact. Use Space or Flash to hold the keeper back.',
        'Resume',
      )
  }
  function use() {
    if (phase !== 'play') return
    if (!game.use()) {
      hint('Move closer to the gold marker')
      return
    }
    if (game.phase === 'clear') {
      play('bell', 1, 0.95 - index * 0.045)
      play('door', 0.89, 0.71)
      const won = index === 3
      award('bells', index)
      remember(won ? 0 : index + 1)
      overlay(
        won ? 'win' : 'next',
        'Bell ' + (index + 1) + ' of 4',
        won ? 'You escaped' : 'The lock opens',
        won ? 'The gates open to the rain. Behind you, a fifth bell rings.' : game.level.message,
        won ? 'Play again' : 'Enter ' + floors[index + 1].name.toLowerCase(),
      )
    } else {
      play('door', 0.69, 1.7)
      hint(
        game.count === game.items.length
          ? 'The bell is ready. Follow the gold marker.'
          : game.level.ordered
            ? 'One flame lights the next.'
            : 'Keep moving. She heard that.',
      )
    }
  }
  function ward() {
    if (phase === 'play' && game.flash()) {
      $('ward').disabled = true
      pulse = 1
      play('thunder', 0.52, 1.78)
      hint('She is still. Run!', 1.8)
    }
  }
  $('hallPlay').onclick = () => {
    if (phase === 'pause') resume()
    else start(phase === 'next' ? index + 1 : phase === 'win' ? 0 : index)
  }
  $('restartHouse').onclick = () => start(phase === 'title' ? 0 : index)
  $('houseSound').onclick = () => {
    prefs.audio = !prefs.audio
    if (!prefs.volume) prefs.volume = 80
    audio()
  }
  $('hallQuit').onclick = () => {
    hush()
    phase = 'exit'
    reset()
    events.abort()
    cancelAnimationFrame(frameId)
    host.hidden = true
    landscape('house', false)
    score('')
    stopLine()
    leave()
  }
  $('hallPause').onclick = pause
  $('hallUse').onclick = use
  $('ward').onclick = ward
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      const k = e.key.toLowerCase()
      if (k === 'escape' && !e.repeat) {
        if (phase === 'pause') resume()
        else pause()
        return
      }
      if (phase !== 'play') return
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault()
      keys.add(k)
      if (e.repeat) return
      if (k === 'e') use()
      if (k === ' ') ward()
    },
    opt,
  )
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), opt)
  window.addEventListener('blur', pause, opt)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    opt,
  )
  host.onpointerdown = (e) => {
    if (phase !== 'play' || e.target !== renderer.canvas || drag) return
    host.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  host.onpointermove = (e) => {
    if (phase !== 'play' || drag?.id !== e.pointerId) return
    const [x, y] = relative(e.clientX - drag.x, e.clientY - drag.y)
    game.yaw += x * 0.0063
    game.pitch = Math.max(-0.92, Math.min(0.75, game.pitch - y * 0.005))
    drag.x = e.clientX
    drag.y = e.clientY
  }
  host.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  function map() {
    const g = game,
      grid = g.grid,
      scale = 182 / Math.max(grid.length, grid[0].length)
    chart.setTransform(1, 0, 0, 1, 0, 0)
    chart.clearRect(0, 0, 196, 196)
    chart.translate(98, 98)
    chart.scale(scale, scale)
    chart.translate(-(grid[0].length - 1) / 2, -(grid.length - 1) / 2)
    for (const [z, row] of grid.entries())
      for (let x = 0; x < row.length; x++)
        if (row[x] !== '#') {
          chart.fillStyle = '#505761'
          chart.fillRect(x - 0.51, z - 0.51, 1.03, 1.03)
        }
    const point = (p, r, color) => {
      chart.fillStyle = color
      chart.beginPath()
      chart.arc(p.x, p.z, r, 0, 7)
      chart.fill()
    }
    point(g.bell, 0.38, '#baa599')
    let path
    for (const target of g.targets()) {
      const option = g.path(g.player, target)
      if (!path || option.length < path.length) path = option
      point(target, 0.39, '#ffc165')
    }
    chart.beginPath()
    for (const p of path) chart.lineTo(p.x, p.z)
    chart.lineWidth = 0.11
    chart.strokeStyle = '#ffcb77'
    chart.stroke()
    point(g.ghost, 0.42, g.stun ? '#84d5ef' : '#ec5244')
    chart.translate(g.player.x, g.player.z)
    chart.rotate(g.yaw)
    chart.beginPath()
    chart.moveTo(0, -0.7)
    chart.lineTo(0.5, 0.45)
    chart.lineTo(0, 0.24)
    chart.lineTo(-0.5, 0.45)
    chart.fillStyle = 'white'
    chart.fill()
  }
  function frame(now) {
    frameId = requestAnimationFrame(frame)
    if (!ready || phase !== 'play') return
    const dt = Math.max(0, Math.min(0.22, (now - last) / 1000))
    time += dt
    last = now
    const key = (k) => Number(keys.has(k))
    game.yaw += dt * 2.18 * (key('arrowright') - key('arrowleft'))
    const f = axis.y + key('w') + key('arrowup') - key('s') - key('arrowdown'),
      s = axis.x + key('d') - key('a')
    const steps = Math.max(1, Math.ceil(dt / 0.05))
    for (let k = 0; k < steps; k++) game.tick(dt / steps, f, s)
    if (game.walk - step > 0.48) {
      step = game.walk
      footfall(false)
    }
    pulse = Math.max(0, pulse - 1.7 * dt)
    light = Math.max(0, light - 2.4 * dt)
    if (time >= nextStorm) {
      nextStorm = time + 7 + Math.random() * 7
      light = 1
      rumble = time + 0.74
    }
    if (rumble && time >= rumble) {
      rumble = 0
      play('thunder', 0.56, 0.86 + Math.random() * 0.25)
    }
    const danger = game.stun ? 0 : Math.max(0, 1 - distance(game.ghost, game.player) / 4)
    haunt(danger)
    host.style.setProperty('--danger', danger)
    $('hallHint').hidden = (note -= dt) <= 0
    $('ward').textContent = game.cool ? 'Flash · ' + Math.ceil(game.cool) : 'Flash'
    $('ward').disabled = game.cool > 0
    const obj = game.reach()
    $('hallUse').hidden = !obj
    $('hallUse').textContent =
      obj === game.bell
        ? 'Ring bell'
        : index === 2
          ? 'Restore power'
          : index === 3
            ? 'Light candle'
            : 'Take ' + game.level.item
    $('houseGoal').textContent =
      game.count === game.items.length
        ? 'Ring the bell'
        : game.level.goal + '  ·  ' + game.count + '/' + game.items.length
    map()
    renderer.render(game, time, light, pulse)
    if (game.phase === 'caught') {
      play('thunder', 0.75, 0.67)
      overlay(
        'caught',
        'Level ' + (index + 1) + ' / 4',
        'She found you',
        'Watch the red dot. Flash when she gets close, then move while she is frozen.',
        'Try again',
      )
      fright('keeper', 0.87, 1.27)
    }
  }
  title()
  frameId = requestAnimationFrame(frame)
}
