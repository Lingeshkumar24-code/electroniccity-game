import './style.css'
import {
  createIcons,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Play,
  ChevronRight,
  Compass,
  Gamepad2,
  Settings,
  CloudRain,
  Pause,
  MapPin,
  Footprints,
  X,
  Map,
  RotateCcw,
  House,
  Sun,
  Cloud,
  CarFront,
  ArrowRight,
} from 'lucide'
import { places, chapters, names, greetings } from './story'
import { enable, ambience } from './audio'
const $ = (s) => document.querySelector(s),
  icons = {
    Maximize,
    Minimize,
    Volume2,
    VolumeX,
    Play,
    ChevronRight,
    Compass,
    Gamepad2,
    Settings,
    CloudRain,
    Pause,
    MapPin,
    Footprints,
    X,
    Map,
    RotateCcw,
    House,
    Sun,
    Cloud,
    CarFront,
    ArrowRight,
  }
const refresh = () => createIcons({ icons }),
  icon = (n) => '<i data-lucide="' + n + '"></i>'
const load = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def
  } catch {
    return def
  }
}
function save(key, obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj))
  } catch {}
}
let prefs = load('drive-settings', { audio: true, weather: 0, quality: 1, look: 50 })
prefs.volume ??= 80
let slot = load('drive-story', { index: 0, trust: 0 }),
  mode = '',
  game,
  dialog = '',
  parentMenu = '',
  target = -1,
  toastTimer
const layer = $('#layer'),
  panel = $('#panel')
function sync() {
  $('#sound').innerHTML = icon(prefs.audio ? 'volume-2' : 'volume-x')
  $('#story span').textContent =
    slot.index === 6 ? 'Replay Story' : slot.index ? 'Continue Story' : 'Story Mode'
  save('drive-settings', prefs)
  refresh()
}
sync()
const rainCanvas = $('#drizzle'),
  rctx = rainCanvas.getContext('2d')
function resize() {
  rainCanvas.width = innerWidth
  rainCanvas.height = innerHeight
}
resize()
window.addEventListener('resize', resize)
const drops = Array.from({ length: 230 }, () => [Math.random(), Math.random(), 0.3 + Math.random()])
function drizzle(t) {
  if (mode) return
  const { width: w, height: h } = rainCanvas
  rctx.clearRect(0, 0, w, h)
  rctx.strokeStyle = '#deefff30'
  rctx.lineWidth = 0.8
  rctx.beginPath()
  for (const [a, b, c] of drops) {
    const y = (b * h + t * c * 0.7) % h,
      x = a * w - y * 0.051
    rctx.moveTo(x, y)
    rctx.lineTo(x - 1 * c, y + c * 19)
  }
  rctx.stroke()
  requestAnimationFrame(drizzle)
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(drizzle)
$('#sound').onclick = () => {
  if (!prefs.volume) prefs.volume = 80
  enable((prefs.audio = !prefs.audio), prefs.volume)
  sync()
}
$('#full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('Full screen is unavailable in this browser.')
  }
}
document.addEventListener('fullscreenchange', () => {
  $('#full').innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize')
  refresh()
})
function notify(msg) {
  const el = $('#toast')
  ;(mode ? $('#hud') : document.body).append(el)
  el.textContent = msg
  el.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.hidden = true), 3100)
}
function show(type, title, html, cls = '') {
  dialog = type
  game?.pause(true)
  layer.hidden = false
  panel.className = cls
  layer.className = type === 'talk' ? 'scene' : ''
  panel.innerHTML =
    (title
      ? '<div class="head"><h2>' +
        title +
        '</h2><button aria-label="Close" class="round" id="close">' +
        icon('x') +
        '</button></div>'
      : '') + html
  if ($('#close')) $('#close').onclick = back
  panel.scrollTop = 0
  refresh()
}
function close() {
  dialog = ''
  layer.hidden = true
  parentMenu = ''
  if (mode) game.pause(false)
}
function back() {
  if (parentMenu === 'pause') {
    parentMenu = ''
    pause()
  } else close()
}
function help() {
  parentMenu = dialog
  const controls = [
    ['Walk or drive', 'W A S D / arrows'],
    ['Sprint on foot', 'Shift'],
    ['Brake in car', 'Space'],
    ['Horn in car', 'H'],
    ['Look around', 'Drag'],
    ['Talk / enter or exit car', 'E'],
    ['City map / fast travel', 'M'],
    ['Change weather', 'R'],
    ['Pause / back', 'Esc'],
  ]
  show(
    'help',
    'Controls',
    controls.map(([a, b]) => '<div class="row">' + a + '<kbd>' + b + '</kbd></div>').join('') +
      '<p>On touchscreens, use the left stick and drag the scene to look around. Tap the runner to sprint or brake. Tap the mini-map for travel.</p>',
  )
}
const weathers = ['Automatic', 'Clear', 'Overcast', 'Rain']
function settings() {
  parentMenu = dialog
  const select = (list, key) =>
    '<select id="' +
    key +
    '" aria-label="' +
    key +
    '">' +
    list
      .map(
        (w, i) => '<option value="' + i + '" ' + (i === prefs[key] ? 'selected' : '') + '>' + w + '</option>',
      )
      .join('') +
    '</select>'
  show(
    'settings',
    'Settings',
    '<div class="row">Sound<button id="mute">' +
      (prefs.audio ? 'On' : 'Off') +
      '</button></div><label class="row">Volume<input id="volume" type="range" min="0" max="100" value="' +
      prefs.volume +
      '"></label><div class="row">Weather' +
      select(weathers, 'weather') +
      '</div><div class="row">Graphics' +
      select(['Performance', 'Balanced', 'High'], 'quality') +
      '</div><label class="row">Look sensitivity<input type="range" min="10" max="100" value="' +
      prefs.look +
      '"></label>',
  )
  $('#mute').onclick = (e) => {
    if (!prefs.volume) $('#volume').value = prefs.volume = 80
    enable((prefs.audio = !prefs.audio), prefs.volume)
    e.currentTarget.textContent = prefs.audio ? 'On' : 'Off'
    sync()
  }
  for (const k of ['weather', 'quality'])
    $('#' + k).onchange = (e) => {
      prefs[k] = +e.target.value
      sync()
      game?.configure()
    }
  $('#volume').oninput = (e) => {
    prefs.volume = Number(e.target.value)
    prefs.audio = prefs.volume > 0
    enable(prefs.audio, prefs.volume)
    $('#mute').textContent = prefs.audio ? 'On' : 'Off'
    sync()
  }
  $('input:not(#volume)').oninput = (e) => {
    prefs.look = +e.target.value
    sync()
  }
}
$('#help').onclick = help
$('#prefs').onclick = settings
function pause() {
  show(
    'pause',
    'Paused',
    '<div class="list"><button class="gold" id="resume">' +
      icon('play') +
      'Resume</button><button id="travel">' +
      icon('map') +
      'City map</button><button id="guide">' +
      icon('gamepad-2') +
      'Controls</button><button id="gear">' +
      icon('settings') +
      'Settings</button><button id="return">' +
      icon('house') +
      'Main menu</button></div>',
  )
  $('#resume').onclick = close
  $('#travel').onclick = map
  $('#guide').onclick = help
  $('#gear').onclick = settings
  $('#return').onclick = () => {
    mode = ''
    close()
    $('#hud').hidden = true
    $('#home').hidden = false
    $('#toast').hidden = true
    sync()
    ambience(0.8, null)
    requestAnimationFrame(drizzle)
  }
}
$('#pause').onclick = pause
function objective() {
  if (mode === 'story' && slot.index < 6) target = slot.index
  const c = mode === 'story' && chapters[slot.index]
  $('.goal small').textContent = c
    ? 'Chapter 0' + (slot.index + 1) + ' / 06'
    : mode === 'story'
      ? 'Story complete'
      : 'Free roam'
  $('.goal b').textContent = c
    ? c[0]
    : target >= 0
      ? places[target].name
      : mode === 'story'
        ? slot.end
        : 'Electronic City'
  $('.goal span').textContent = c
    ? c[1] + ' · ' + places[target].name
    : target >= 0
      ? 'Follow the gold marker'
      : 'Open the map to choose a destination'
  game.setTarget(target)
}
async function start(m) {
  mode = m
  $('#loading').hidden = false
  $('#home').hidden = true
  enable(prefs.audio, prefs.volume)
  try {
    if (!game) {
      const { createGame } = await import('./game')
      game = await createGame(prefs, {
        pause,
        map,
        interact: talk,
        notify,
        ambience,
        weather,
        blocked: () => !!dialog || !mode,
      })
    }
    if (m === 'story' && slot.index >= 6) {
      slot = { index: 0, trust: 0 }
      save('drive-story', slot)
    }
    target = -1
    objective()
    game.configure()
    game.travel(m === 'story' && slot.index ? slot.index : 0, true)
    $('#hud').hidden = false
    game.pause(false)
  } catch (e) {
    console.error(e)
    mode = ''
    $('#home').hidden = false
    show(
      'error',
      'Could not load the city',
      '<p>Check that WebGL 2 and hardware acceleration are enabled. Reload to try again.</p>',
    )
  } finally {
    $('#loading').hidden = true
  }
}
$('#story').onclick = () => start('story')
$('#free').onclick = () => start('free')
function weather() {
  prefs.weather = (prefs.weather + 1) % 4
  sync()
  game.configure()
  notify('Weather · ' + weathers[prefs.weather])
}
$('#sky').onclick = weather
function map() {
  parentMenu = dialog
  show(
    'map',
    'Electronic City',
    '<div class="mapGrid"><canvas width="680" height="680"></canvas><div><small>Fast travel · select a stop</small><p>Travel with your car to any landmark.</p><div class="list">' +
      places
        .map(
          (p, i) =>
            '<button class="' +
            (target === i ? 'gold' : '') +
            '">' +
            (i + 1) +
            ' &nbsp; ' +
            p.name +
            '<span>' +
            game.distance(p) +
            ' m</span></button>',
        )
        .join('') +
      '</div></div></div>',
    'atlas',
  )
  game.drawMap($('.atlas canvas'), true)
  document.querySelectorAll('.atlas .list button').forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (mode === 'free' || slot.index === 6) target = i
        $('#toast').hidden = true
        objective()
        game.travel(i)
        close()
      }),
  )
}
$('#map').onclick = map
function talk(i) {
  $('#toast').hidden = true
  const story = mode === 'story' && slot.index === i
  const lines = story ? chapters[i][2] : [[places[i].person, greetings[i]]]
  let line = 0,
    delta = 0,
    ending = ''
  function done() {
    if (story) {
      slot.trust += delta
      slot.index++
      slot.end = ending
      target = -1
      save('drive-story', slot)
      if (slot.index === 6) notify('Story complete · ' + ending)
      else notify('Chapter saved · Open the map to fast travel')
    } else if (target === i) target = -1
    objective()
    close()
  }
  function speak(who, speech, choices) {
    show(
      'talk',
      '',
      `<div class="portrait" style="background-position:${(who % 2) * 100}% ${Math.floor(who / 2) * 100}%"></div><div><small>${names[who]} &nbsp; / &nbsp; ${places[i].name}</small><p>${speech}</p><div class="list">${choices ? choices.map((c) => '<button>' + icon('arrow-right') + c[0] + '</button>').join('') : '<button class="gold">' + (line >= lines.length ? 'Finish' : 'Continue') + icon('chevron-right') + '</button>'}</div></div>`,
      'talk',
    )
    document.querySelectorAll('.talk button').forEach(
      (b, k) =>
        (b.onclick = () => {
          if (!choices) return advance()
          delta = choices[k][1]
          let reply = choices[k][2]
          if (i === 5) {
            ending = 'A fond farewell'
            if (k === 1) {
              ending = slot.trust >= 3 ? 'A second first date' : 'Old friends'
              reply =
                slot.trust >= 3
                  ? 'Yes. One coffee, no promises. We can start with today.'
                  : 'As friends, I’d like that. Two filter coffees, right?'
            }
          }
          speak(who, reply)
        }),
    )
  }
  function advance() {
    if (line === lines.length) return done()
    speak(...lines[line++])
  }
  advance()
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || !$('#loading').hidden) return
  if (e.code === 'Escape') {
    if (dialog) back()
    else if (mode && game) pause()
  }
  if (e.code === 'KeyM' && mode && game) {
    if (dialog === 'map') back()
    else if (!dialog) map()
  }
  if (e.code === 'KeyR' && mode && game && !dialog) weather()
  if (dialog === 'talk' && ['KeyE', 'Enter', 'Space', 'Digit1', 'Digit2'].includes(e.code)) {
    e.preventDefault()
    e.stopImmediatePropagation()
    document.querySelectorAll('.talk button')[e.code === 'Digit2' ? 1 : 0]?.click()
  }
})
