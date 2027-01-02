import { load, save, currentPlayer, selectPlayer, progress, persistent, award } from './progress'
import './style.css'
import './ride.css'
import './adventure.css'
import './house.css'
import {
  createIcons,
  Ghost,
  Film,
  Bike,
  ChevronLeft,
  UserRound,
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
import linesKN from './kannada.json'
import { enable, ambience, say, stopLine } from './audio'
const $ = (s) => document.querySelector(s),
  icons = {
    Ghost,
    Film,
    Bike,
    ChevronLeft,
    UserRound,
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
  stopLine()
  game?.stand()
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
    ['Brake while driving', 'Space'],
    ['Drive nearby auto', 'F'],
    ['Ride nearby motorcycle', 'G'],
    ['Take nearby traffic vehicle', 'T'],
    ['Drive at the station', 'J'],
    ['Story map · Vehicles / bike', 'G / F'],
    ['Story map · Enter scene / sit', 'E / X'],
    ['The Fourth Bell · Use / flash', 'E / Space'],
    ['Character view', 'V'],
    ['Enter office or university', 'B'],
    ['Horn', 'H'],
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
    (!mode
      ? '<div class="row">Local player' +
        select(
          Array.from({ length: 10 }, (_, i) => 'Player ' + (i + 1)),
          'player',
        ) +
        '</div>'
      : '') +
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
      '"></label><section id="localProgress"></section>',
  )
  function showProgress() {
    $('#localProgress').innerHTML =
      '<h3>Player ' +
      currentPlayer() +
      ' · Progress</h3>' +
      progress()
        .map(([label, n, total]) => '<div class="row">' + label + '<b>' + n + ' / ' + total + '</b></div>')
        .join('') +
      '<p>' +
      (persistent()
        ? 'Saved in this browser on this device. Switch players on the main menu to keep separate saves.'
        : 'Browser storage unavailable. Progress will last only until this tab reloads.') +
      '</p>'
  }
  if (!mode) {
    $('#player').value = currentPlayer() - 1
    $('#player').onchange = (e) => {
      selectPlayer(Number(e.target.value) + 1)
      slot = load('drive-story', { index: 0, trust: 0 })
      sync()
      showProgress()
    }
  }
  showProgress()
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
        activity,
        selfie,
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
    $('#freeRide').hidden = m !== 'free'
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
function filmLink() {
  document.title = ['#tamil', '#again', '#ride', '#journey'].includes(location.hash)
    ? $('#language small').textContent
    : 'Monsoon Drive · Electronic City'
  document.body.classList.toggle('premiere', ['#tamil', '#again'].includes(location.hash))
  $('#tamil span').textContent = ['#tamil', '#again'].includes(location.hash)
    ? 'Choose language'
    : 'Until We Meet Again'
}
filmLink()
window.addEventListener('hashchange', filmLink)
const language = $('#language')
$('#langBack').onclick = () => language.close()
let playMap = true,
  fromCity = false
function selectPlayback(map) {
  playMap = map
  for (const btn of document.querySelectorAll('[data-play]'))
    btn.setAttribute('aria-pressed', String((btn.dataset.play === 'map') === map))
  $('#interactive').parentNode.hidden = direct || map
  saveChoice()
}
for (const btn of document.querySelectorAll('[data-play]'))
  btn.onclick = () => selectPlayback(btn.dataset.play === 'map')
$('#freeRide').onclick = () => {
  if (mode !== 'free' || dialog) return
  game.pause(true)
  fromCity = true
  selectLanguage(true)
}
language.addEventListener('close', () => {
  if (mode === 'free' && fromCity) {
    fromCity = false
    game.pause(false)
  }
})
let direct = false,
  route = 0
for (const el of document.querySelectorAll('[data-route]'))
  el.onclick = () => {
    route = Number(el.dataset.route)
    for (const other of document.querySelectorAll('[data-route]'))
      other.setAttribute('aria-pressed', String(other === el))
  }
$('#rideNow').onclick = () => selectLanguage(true)
$('#tamil').onclick = () => selectLanguage(false)
function selectLanguage(riding) {
  direct = riding
  $('#routeSelect').hidden = !riding
  $('#storySelect').hidden = riding
  $('#language h2').textContent = riding ? 'Choose a ride and language' : 'Choose your language'

  selectPlayback(playMap)
  language.showModal()
}
function saveChoice() {
  const save = load(playMap ? 'again-map-v1' : 'again-v1')
  const choice = $('#saveChoice')
  choice.hidden = direct || !save || save.finished
  if (!choice.hidden) {
    choice.innerHTML =
      '<label><input id="resumeSave" type="checkbox" checked> Continue from scene ' +
      (Number(save.leg ?? save.chapter) + 1) +
      '</label>'
  }
}
for (const el of document.querySelectorAll('#editions button'))
  el.onclick = async () => {
    const returnToCity = fromCity
    fromCity = false
    const edition = {
      map: !direct && playMap,
      returnToCity,
      language: el.dataset.lang,
      ride: direct ? route : null,
      quality: $('#ultra').checked,
      subtitle: $('#subs').checked,
      interactive: $('#interactive').checked,
      resume: !!$('#resumeSave')?.checked && !$('#saveChoice').hidden,
    }
    language.close()
    mode = 'cinema'
    const previousTitle = document.title
    document.title = $('#language small').textContent
    $('#hud').hidden = true
    $('#home').hidden = true
    $('#loading').hidden = false
    $('#loading h2').textContent = 'Until We Meet Again'
    $('#loading span').textContent = direct ? 'Getting the bike ready…' : 'Loading the film…'
    enable(prefs.audio, prefs.volume)
    const leave = () => {
      document.title = previousTitle
      if (returnToCity) {
        mode = 'free'
        $('#hud').hidden = false
        game.pause(false)
        sync()
        return
      }
      mode = ''
      $('#home').hidden = false
      sync()
      ambience(0.72, null)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(drizzle)
    }
    try {
      const { premiere } = await import('./cinema')
      await premiere(prefs, leave, edition)
    } catch (err) {
      console.error(err)
      $('#cinema').hidden = true
      leave()
      notify('Could not load the film. Check WebGL 2 and reload.')
    } finally {
      $('#loading').hidden = true
      $('#loading h2').textContent = 'Entering Electronic City'
      $('#loading span').textContent = 'Loading streets…'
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
    '<div class="mapGrid"><canvas width="680" height="680"></canvas><div><small>Fast travel · select a stop</small><p>Choose a stop or enter a building directly.</p><div class="list">' +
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
      '</div><div class="indoorsList"><button id="office">Infosys office ↗</button><button id="college">Alliance class ↗</button></div></div></div>',
    'atlas',
  )
  for (const [id, i] of [
    ['office', 1],
    ['college', 5],
  ]) {
    $('#' + id).onclick = () => {
      if (mode === 'free' || slot.index === 6) target = i
      objective()
      game.travel(i)
      game.openRoom(i)
      close()
    }
  }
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
function voiceControl(clip, after) {
  const replay = () => {
    if (!prefs.audio) {
      prefs.audio = true
      prefs.volume ||= 80
      enable(true, prefs.volume)
      sync()
    }
    say(clip, after)
  }
  $('#repeat').onclick = replay
  say(clip, after)
}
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
      award('city', slot.index)
      slot.index++
      slot.end = ending
      target = -1
      save('drive-story', slot)
      if (slot.index === 6) notify('Story complete · ' + ending)
      else
        notify(
          persistent()
            ? 'Chapter saved · Open the map to fast travel'
            : 'Progress is temporary · Browser storage disabled',
        )
    } else if (target === i) target = -1
    objective()
    close()
  }
  function speak(who, speech, choices, clip, after) {
    const atEnd = line >= lines.length && !after
    const buttons = choices
      ? choices.map((c) => '<button>' + icon('arrow-right') + c[0] + '</button>').join('')
      : '<button class="gold">' + (atEnd ? 'Finish' : 'Continue') + icon('chevron-right') + '</button>'
    show(
      'talk',
      '',
      `<div class="filmLine"><div class="speaker"><small>${names[who]} &nbsp; / &nbsp; ${places[i].name}</small><button id="repeat" title="Replay line" aria-label="Replay Kannada line">${icon('volume-2')} ಕನ್ನಡ</button></div><div lang="kn">${linesKN[clip]}</div><p>${speech}</p><div class="list">${buttons}</div></div>`,
      'talk',
    )
    game.film(who, false, clip)
    document.querySelectorAll('.talk .list button').forEach(
      (b, k) =>
        (b.onclick = () => {
          if (after) return after()
          if (!choices) return advance()
          delta = choices[k][1]
          let reply = choices[k][2],
            variant = k
          if (i === 5) {
            ending = 'A fond farewell'
            if (k === 1) {
              ending = slot.trust >= 3 ? 'A second first date' : 'Old friends'
              variant = slot.trust >= 3 ? 1 : 2
              reply =
                slot.trust >= 3
                  ? 'Yes. One coffee, no promises. We can start with today.'
                  : 'As friends, I’d like that. Two filter coffees, right?'
            }
          }
          const response = () => speak(who, reply, null, i + 'c' + variant)
          if (!prefs.audio) return response()
          speak(0, choices[k][0], null, i + 'b' + k, response)
        }),
    )
    voiceControl(clip, after)
  }
  function advance() {
    if (line === lines.length) return done()
    const [who, speech, choices] = lines[line]
    const clip = story ? i + 'a' + line : 'g' + i
    line++
    speak(who, speech, choices, clip)
  }
  advance()
}
window.addEventListener('keydown', (e) => {
  if ($('#language').open || mode === 'house' || mode === 'cinema' || e.repeat || !$('#loading').hidden)
    return
  if (e.code === 'Escape') {
    if (dialog) back()
    else if (mode && game) pause()
  }
  if (e.code === 'KeyM' && mode && game) {
    if (dialog === 'map') back()
    else if (!dialog) map()
  }
  if (e.code === 'KeyR' && mode && game && !dialog) weather()
  if (
    (dialog === 'talk' || dialog === 'lesson') &&
    ['KeyE', 'Enter', 'Space', 'Digit1', 'Digit2'].includes(e.code)
  ) {
    e.preventDefault()
    e.stopImmediatePropagation()
    document.querySelectorAll('#panel .list button')[e.code === 'Digit2' ? 1 : 0]?.click()
  }
})

function selfie() {
  show(
    'talk',
    '',
    '<div class="filmLine"><small>Character view</small><div class="list"><button class="gold">Return to the city</button></div></div>',
    'talk',
  )
  game.film(0, true)
  $('.talk button').onclick = close
}
function activity(place) {
  let q = 0,
    score = 0
  const key = 'completed-' + place.index
  function view(answer) {
    const [question, options, right, explanation] = place.questions[q]
    const feedback = answer !== undefined
    const last = q === place.questions.length - 1
    if (feedback && right === answer) score++
    const label = feedback
      ? right === answer
        ? 'Correct'
        : 'Review'
      : 'Question ' + (q + 1) + ' / ' + place.questions.length
    const buttons = feedback
      ? '<button class="gold">' + (last ? 'Finish · ' + score + ' / 3' : 'Next') + '</button>'
      : options.map((o) => '<button>' + o + '</button>').join('')
    const clip = 't' + place.index + (feedback ? 'r' : 'q') + q
    show(
      'lesson',
      '',
      `<div class="speaker"><small>${place.name} &nbsp; / &nbsp; ${label}</small><button id="repeat" aria-label="Replay Kannada explanation">${icon('volume-2')} ಕನ್ನಡ</button></div><h2>${place.task}</h2><div lang="kn">${linesKN[clip]}</div><p>${feedback ? explanation : question}</p><div class="list">${buttons}</div>`,
      'lesson',
    )
    voiceControl(clip)
    document.querySelectorAll('.lesson .list button').forEach(
      (btn, j) =>
        (btn.onclick = () => {
          if (!feedback) return view(j)
          if (!last) {
            q++
            view()
            return
          }
          save(key, Math.max(score, load(key, 0)))
          $('#roomTask').textContent = place.task + ' · Best score ' + load(key, score) + ' / 3'
          close()
          notify((place.office ? 'Shift complete' : 'Class complete') + ' · ' + score + ' / 3')
        }),
    )
  }
  view()
}

if (location.hash === '#ride') selectLanguage(true)
if (location.hash === '#journey') selectLanguage(false)

async function haunt() {
  if (mode) return
  mode = 'house'
  $('#home').hidden = true
  const leave = () => {
    mode = ''
    $('#home').hidden = false
    sync()
    ambience(0.72, null)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(drizzle)
  }
  try {
    const { enterHouse } = await import('./house')
    enterHouse(prefs, leave)
  } catch (e) {
    console.error(e)
    leave()
    notify('The house could not load. Please reload.')
  }
}
$('#haunt').onclick = haunt
if (location.hash === '#escape') haunt()
