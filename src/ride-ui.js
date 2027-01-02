import { award } from './progress'
import { routes } from './motion'
import dialogue from './ride-lines.json'
import { bindStick, pedals, landscape, touchControls, movementKey } from './touch'
import { say, stopLine, prepareSound, pauseLine, rideAmbience, enable, score } from './audio'
const $ = (s) => document.querySelector(s)
const marks = [0.006, 0.103, 0.243, 0.34, 0.493, 0.6, 0.747, 0.863]

export function createRideUI(set, prefs, language, subtitles) {
  const hud = $('#rideUI'),
    menu = $('#rideMenu'),
    talk = $('#rideTalk'),
    cruise = $('#cruise'),
    sound = $('#rideSound')
  let q,
    resetStick,
    clearPedals,
    paused,
    next,
    until,
    breath,
    turn = 0,
    voice = false
  const clear = () => {
    q.keys.clear()
    resetStick()
    clearPedals()
  }
  function preload() {
    if (next < 8 && prefs.audio) {
      const [who, id] = dialogue[next + 8 * q.index]
      prepareSound(language(who) + 'r' + id)
    }
  }
  function speak() {
    const [who, id, ...words] = dialogue[next++ + 8 * q.index],
      tag = language(who)
    const text = words[['en', 'ta', 'kn', 'hi'].indexOf(tag)]
    $('#rideTalk small').textContent = who === 'k' ? 'Kayal' : 'Leo'
    $('#rideTalk div').textContent = text
    $('#rideTalk div').lang = tag
    $('#rideTalk span').textContent = words[0]
    $('#rideTalk span').hidden = !subtitles() || tag === 'en'
    talk.hidden = false
    voice = who === 'k'
    const current = ++turn
    until = Infinity
    say(
      id,
      (ok) => {
        if (current !== turn) return
        until = q.elapsed + (ok ? 0.64 : Math.max(3.4, text.length * 0.062))
      },
      tag + 'r',
    ).then(() => {
      if (current === turn && paused) pauseLine(true)
    })
    preload()
  }
  function label() {
    sound.textContent = prefs.audio ? 'Sound on' : 'Muted'
    sound.setAttribute('aria-pressed', String(prefs.audio))
  }
  function overlay(show) {
    paused = show
    menu.hidden = !show
    set.pause(show)
    pauseLine(show)
    for (const el of hud.children) if (el !== menu) el.inert = show
    clear()
    if (!show) return
    rideAmbience(1, 0, false, true)
    const route = routes[q.index]
    $('#rideOverline').textContent = q.arrived
      ? 'Arrived · ' + (route.length / 1000).toFixed(2) + ' km'
      : 'Ride paused'
    $('#rideTitle').textContent = route.end
    $('#rideHelp').textContent = q.arrived
      ? 'Continue into the next scene or take the ride again.'
      : touchControls()
        ? 'Steer with the stick. Hold ↑ to accelerate. Cruise follows the road until you take over.'
        : 'Use WASD or arrows. Space brakes, C toggles cruise and P pauses.'
    $('#ridePlay').textContent = q.arrived ? 'Ride again' : 'Resume'
    $('#rideStory').textContent = q.arrived ? 'Continue story' : 'Skip to destination'
  }
  function begin(index) {
    q = set.journey.q
    turn++
    stopLine()
    next = until = breath = 0
    talk.hidden = true
    resetStick = bindStick($('#rideStick'), q.axis)
    clearPedals = pedals(hud, q.pedals)
    set.ride(index, frame)
    overlay(false)
    label()
    preload()
    frame(0)
  }
  function frame(dt) {
    if (paused) return 0
    const before = q.arrived
    q.update(dt)
    if (!before && q.arrived) award('rides', q.index)
    const route = routes[q.index],
      pct = q.travel / q.length,
      remaining = q.length - q.travel
    $('#roadName').textContent = route.via[Math.min(4, Math.floor(pct * 4.6))]
    $('#tripEnd').textContent =
      route.end +
      ' · ' +
      (remaining >= 1000 ? (remaining / 1000).toFixed(2) + ' km' : Math.ceil(remaining) + ' m')
    $('.routeTrack i').style.width = 100 * pct + '%'
    $('#dial b').textContent = Math.round(q.speed * 3.6)
    $('#dial').style.setProperty('--arc', q.speed * 11.5 + 'deg')
    cruise.setAttribute('aria-pressed', String(q.cruise))
    const hint = $('#roadHint')
    hint.textContent =
      q.speed < 0.42 && !q.arrived
        ? touchControls()
          ? 'Hold ↑ to ride  ·  Steer with the left stick'
          : 'WASD / arrows · Space to brake · C to cruise'
        : q.warn && !q.cruise && talk.hidden
          ? 'Pass when clear'
          : ''
    hint.hidden = !hint.textContent
    if (!talk.hidden && q.elapsed >= until) {
      talk.hidden = true
      breath = q.elapsed + 1.25
    }
    if (talk.hidden && next < 8 && pct >= marks[next] && q.elapsed >= breath) speak()
    rideAmbience(q.index ? 1 : 0.76, q.speed, !talk.hidden, false, q)
    if (q.arrived && q.elapsed - q.arrivedAt >= 1.8 && talk.hidden && next === 8) overlay(true)
    return !talk.hidden && voice ? 1 : 0
  }
  const pause = () => {
    if (!paused) overlay(true)
  }
  function start(index, finish, leave) {
    hud.hidden = false
    landscape('ride', true)
    begin(index)
    $('#ridePause').onclick = pause
    $('#ridePlay').onclick = () => (q.arrived ? begin(index) : overlay(false))
    $('#rideStory').onclick = finish
    $('#rideLeave').onclick = leave
    cruise.onclick = () => {
      q.cruise = !q.cruise
      clear()
    }
    sound.onclick = () => {
      if (!prefs.volume) prefs.volume = 80
      prefs.audio = !prefs.audio
      enable(prefs.audio, prefs.volume)
      if (prefs.audio) {
        score(index ? 'reset' : 'tea')
        preload()
      }
      label()
    }
  }
  function stop() {
    turn++
    stopLine()
    clear()
    set.endRide()
    set.pause(false)
    hud.hidden = true
    landscape('ride', false)
  }
  function key(e) {
    const k = movementKey(e)
    if (e.key.startsWith('Arrow')) e.preventDefault()
    if (e.type === 'keyup') {
      q.keys.delete(k)
      return
    }
    if (k === 'escape' || k === 'p') {
      if (!e.repeat && !(q.arrived && paused)) overlay(!paused)
      return
    }
    if (paused) return
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault()
    if (k === 'c' && !e.repeat) cruise.click()
    q.keys.add(k)
  }
  return { start, stop, pause, key }
}
