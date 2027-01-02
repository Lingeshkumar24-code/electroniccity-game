import { load, save as writeProgress, award } from './progress'
import { bindStick, pedals, landscape, relative, movementKey } from './touch'
import { createRideUI } from './ride-ui'
import story from './days.json'
import { say, stopLine, play, ambience, score, prepareSound, enable, pauseLine } from './audio'
import { createSet } from './film-set'
import { sites, cast } from './heart'

const $ = (s) => document.querySelector(s)
import { plotMap } from './navigation'
const order = story.flatMap((scene) => scene.lines.map((line) => line[1]))
const locales = ['en', 'ta', 'kn', 'hi']
const languages = { kn: 'ಕನ್ನಡ', ta: 'தமிழ்', hi: 'हिन्दी', en: 'English', mix: 'Original mix' }
const chapterAction = {
  1: 'Turn the stone',
  6: 'Ride together',
  10: 'Fight drones',
  12: 'Last ride',
  14: 'Reset time',
  15: 'Share umbrella',
}
const companion = (c) => (c <= 3 || c === 10 || c === 11 ? 'ar' : c === 8 ? 'b' : 'k')
const voiceLang = (lang, speaker) => (lang === 'mix' ? (['b', 'k'].includes(speaker) ? 'ta' : 'kn') : lang)
let set

export async function premiere(prefs, onExit, edition) {
  const campaign = !!edition.map,
    key = campaign ? 'again-map-v1' : 'again-v1'
  let leg = null,
    checkpoint = null
  const screen = $('#cinema'),
    menu = $('#directory'),
    entries = $('#entries'),
    out = $('#walkUI'),
    bar = $('#filmBottom'),
    fight = $('#battle'),
    ending = $('#ending'),
    act = $('#actionScene'),
    sound = $('#filmSound'),
    hold = $('#hold')
  if (!set) set = await createSet(screen, prefs)
  const { outdoor } = set
  const canvas = $('#cinema canvas')
  const events = new AbortController()
  let c = 0,
    n = 0,
    mode = 'film',
    paused = false,
    closed = false,
    ticket = 0,
    waitTimer,
    idleTimer,
    lang = edition.language,
    sub = edition.subtitle,
    interactive = edition.interactive,
    ultra = edition.quality,
    waiting = false,
    rate = 1,
    done = new Set(),
    destination = null,
    returnTo = -1,
    missed = false
  let world = { hour: 18, day: 1 },
    lastScore = null
  const translate = (values) => values[Math.max(0, locales.indexOf(lang))]
  const resetWalk = bindStick($('#walkKeys'), outdoor.axis),
    resetGas = pedals($('#valleyPedals'), outdoor.pedal)
  const rideUI = createRideUI(
    set,
    prefs,
    (who) => voiceLang(lang, who),
    () => sub,
  )
  const at = (a, b) => story[a]?.lines[b]
  if (edition.resume) {
    try {
      const prev = load(key)
      if (prev && !prev.finished && at(prev.chapter, prev.line)) {
        c = prev.chapter
        n = prev.line
        // Saved positions from the first release only contain a line
        // index. Resolve it against the original 67 cues before resuming.
        const savedClip = prev.clip ?? story[c].lines.filter((l) => l[1] < 67)[n]?.[1]
        const savedIndex = story[c].lines.findIndex((l) => l[1] === savedClip)
        if (savedIndex >= 0) n = savedIndex
        done = new Set(prev.done)
        if (campaign && Number.isInteger(prev.leg) && story[prev.leg]) checkpoint = prev.leg
      }
    } catch {}
  }
  function save(finished = false) {
    if (edition.returnToCity || edition.ride != null) return
    try {
      writeProgress(key, {
        chapter: c,
        leg,
        line: n,
        clip: at(c, n)?.[1],
        finished,
        done: [...done],
      })
    } catch {}
  }
  function cue(name) {
    if (lastScore !== name) {
      score(name)
      lastScore = name
    }
  }
  function controls() {
    screen.classList.remove('quiet')
    clearTimeout(idleTimer)
    if (mode === 'film' && c !== 6 && c !== 12 && !paused && !waiting && !menu.open)
      idleTimer = setTimeout(() => {
        if (
          !closed &&
          mode === 'film' &&
          !paused &&
          !waiting &&
          !menu.open &&
          !screen.querySelector('button:focus-visible')
        )
          screen.classList.add('quiet')
      }, 3800)
  }
  function cancel() {
    ticket++
    clearTimeout(waitTimer)
    stopLine()
    outdoor.keys.clear()
  }
  function changeMode(next) {
    const keepHidden = mode === 'film' && next === 'film' && !menu.open && screen.classList.contains('quiet')
    cancel()
    if (mode === 'ride') rideUI.stop()
    if (mode === 'world') {
      landscape('valley', false)
      resetWalk()
      resetGas()
    }
    mode = next
    $('#waypoint').hidden = true
    $('#railStatus').hidden = true
    screen.classList.toggle('navigating', mode === 'world')
    $('#mapList').textContent = mode === 'world' ? 'Map' : 'World'
    paused = false
    waiting = false
    if (menu.open) menu.close()
    set.pause(false)
    screen.classList.toggle('battle', mode === 'fight')
    screen.classList.remove('cut')
    out.hidden = mode !== 'world'
    fight.hidden = mode !== 'fight'
    bar.hidden = mode !== 'film'
    ending.hidden = mode !== 'end'
    $('#filmTop').hidden = mode === 'end' || mode === 'ride'
    if (!keepHidden) controls()
  }
  function soundLabel() {
    sound.textContent = prefs.audio ? 'Sound on' : 'Muted'
    $('#edition').textContent = languages[lang]
  }
  function delay(ms, fn) {
    const id = ticket
    clearTimeout(waitTimer)
    waitTimer = setTimeout(() => {
      if (!closed && id === ticket && !paused && !menu.open) fn()
    }, ms)
  }
  function offerAction() {
    waiting = true
    hold.textContent = 'Play'
    $('#hint').textContent = 'Choose the gold action or continue the story.'
    controls()
  }
  function pause(flag) {
    if (mode !== 'film') return
    if (waiting) {
      step()
      return
    }
    paused = flag
    hold.textContent = flag ? 'Play' : 'Pause'
    set.pause(flag)
    if (flag) {
      clearTimeout(waitTimer)
      pauseLine(true)
    } else if (missed) {
      delay(300, missed)
    } else pauseLine(false, rate)
    controls()
  }
  function perform() {
    const scene = story[c],
      line = scene.lines[n]
    const [who, id, ...words] = line,
      language = voiceLang(lang, who)
    const text = words[locales.indexOf(language)]
    const stamp = ticket,
      start = performance.now()
    const length = Math.max(2200, Math.min(8400, [...text].length * 67))
    missed = false
    const end = (ok) => {
      if (stamp !== ticket) return
      if (!ok && prefs.audio) $('#hint').textContent = 'Voice unavailable · Captions on'
      missed = () => {
        if (
          !campaign &&
          interactive &&
          !done.has(c) &&
          chapterAction[c] &&
          (c === 10 ? n === 1 : n === scene.lines.length - 1)
        )
          offerAction()
        else step()
      }
      const ms = performance.now() - start
      const minimum = [11, 52, 57, 66, 67, 71, 78, 79, 80].includes(id)
        ? 4150
        : id === 23 || id === 45
          ? 4800
          : 1400
      const breath = [16, 57, 62, 76, 77, 79].includes(id) ? 1360 : scene.lines.length - 1 === n ? 930 : 410
      delay(Math.max(breath, Math.max(minimum, ok ? 0 : length) + breath - ms), missed)
    }
    say(id, end, language + 'd', rate).then(() => {
      if (ticket === stamp && paused) pauseLine(true)
    })
    if (prefs.audio) {
      const upcoming = [...scene.lines.slice(n + 1), ...(story[c + 1]?.lines || [])]
      for (const [speaker, num] of upcoming.slice(0, 3)) prepareSound(voiceLang(lang, speaker) + 'd' + num)
      if (story[c + 1]) prepareSound('score' + story[c + 1].score)
    }
  }
  function line(a, b, cut = false) {
    changeMode('film')
    leg = null
    c = a
    n = b
    if (c === 6 || c === 12) controls()
    save()
    const scene = story[c],
      [who, id, ...spoken] = scene.lines[n]
    const language = voiceLang(lang, who)
    if (cut) {
      void canvas.offsetWidth
      screen.classList.add('cut')
    }
    const worried = [2, 4, 10, 11, 13, 14].includes(c) || id === 60
    const tension = [75, 76].includes(id) ? 1 : id === 74 ? 0.82 : id === 77 ? 0.64 : 0
    rate = worried && c !== 10 ? 0.965 : 1
    set.take({
      chapter: c,
      line: n,
      clip: id,
      character: who,
      wet: scene.rain,
      intensity: worried ? 0.83 : 0.51,
      emotion: tension ? 'argument' : worried ? 'concern' : 'calm',
      tension,
      gaze: worried ? 'away' : 'Leo',
    })
    $('#location').textContent = scene.year + '   /   ' + sites[scene.site][0]
    $('#when').textContent = c + 1 + ' · ' + translate(scene.title)
    $('#when').lang = lang === 'mix' ? 'en' : lang
    $('#speaker').textContent = id === 66 ? '' : cast[who]
    $('#words').lang = language
    $('#words').textContent = spoken[locales.indexOf(language)]
    $('#translation').hidden = !sub || language === 'en'
    $('#translation').textContent = spoken[0]
    $('#hint').textContent = ''
    hold.textContent = 'Pause'
    $('#previous').disabled = !c && !n
    $('#advance').textContent = id === 66 ? 'End' : n === scene.lines.length - 1 ? 'Next scene' : 'Next'
    act.textContent = campaign
      ? c === 10 && n <= 1
        ? 'Fight drones'
        : story[c + 1]
          ? c === 6 || c === 12
            ? chapterAction[c]
            : 'Next stop'
          : 'Finish'
      : chapterAction[c] || 'Explore'
    $('#filmMeter').style.width = ((order.indexOf(id) + 1) / order.length) * 100 + '%'
    soundLabel()
    cue(scene.score)
    ambience(scene.rain ? 0.84 : 0.035, null)
    if ((id === 5 || id === 37) && !b) play('thunder', 0.62, 1.45)
    if (id === 70) play('thunder', 0.31, 1.32)
    if (id === 71) play('weights', 0.18, 0.86)
    if (id === 11) play('weights', 0.24, 1.48)
    if (id === 58) play('thunder', 0.13, 0.83)
    if (id === 23 || id === 45) ambience(scene.rain ? 0.77 : 0.03, 9)
    perform()
  }
  function step() {
    if (mode !== 'film') return
    if (waiting) done.add(c)
    if (campaign && c === 10 && n === 1 && !done.has(10)) return battle()
    if (campaign && !at(c, n + 1)) return onward()
    if (at(c, n + 1)) line(c, n + 1)
    else if (story[c + 1]) line(c + 1, 0, true)
    else finish()
  }
  function navigate(target) {
    leg = target
    c = target ? target - 1 : 0
    n = target ? story[c].lines.length - 1 : 0
    save()
    if (target === 7 || target === 13) return ride(target === 7 ? 0 : 1)
    const who = target === 0 ? null : companion(c)
    explore(target ? story[c].site : 2, who, target)
  }
  function onward() {
    if (c === 10 && !done.has(10) && n < 2) return battle()
    done.add(c)
    award('map', c)
    if (!story[c + 1]) return finish()
    navigate(c + 1)
  }
  function finish() {
    changeMode('end')
    save(true)
    set.pause(true)
    cue('tea')
    $('#ending p').textContent = translate(story.at(-1).lines.at(-1).slice(2))
    $('#ending p').lang = lang === 'mix' ? 'en' : lang
    $('#filmMeter').style.width = '100%'
  }
  function previous() {
    if (n > 0) line(c, n - 1)
    else if (c > 0) line(c - 1, story[c - 1].lines.length - 1, true)
  }
  function button(parent, label, fn) {
    const el = document.createElement('button')
    el.textContent = label
    el.onclick = fn
    parent.append(el)
    return el
  }
  function list(title) {
    cancel()
    controls()
    set.pause(true)
    $('#directory strong').textContent = title
    entries.classList.remove('hasMap')
    resetGas()
    resetWalk()
    entries.replaceChildren()
    if (!menu.open) menu.showModal()
  }
  function closeMenu() {
    menu.close()
    if (mode === 'film') line(c, n)
    else set.pause(false)
  }
  function heading(title) {
    const p = document.createElement('h3')
    p.textContent = title
    entries.append(p)
  }
  $('#chapterList').onclick = () => {
    list('Meendum Mudhal Murai')
    story.forEach((s, i) => {
      const el = button(entries, i + 1 + '  /  ' + s.year + '\n' + translate(s.title), () => line(i, 0, true))
      el.dataset.chapter = i
      el.classList.toggle('active', c === i)
    })
  }
  function editions() {
    list('Voice & playback')
    for (const [id, name] of Object.entries(languages)) {
      const el = button(entries, name, () => {
        lang = id
        soundLabel()
        closeMenu()
      })
      el.dataset.language = id
      el.classList.toggle('active', id === lang)
    }
    heading('Playback')
    button(entries, sub ? 'English subtitles · On' : 'English subtitles · Off', () => {
      sub = !sub
      editions()
    })
    if (!campaign)
      button(entries, interactive ? 'Interactive · On' : 'Continuous playback', () => {
        interactive = !interactive
        editions()
      })
    button(entries, ultra ? '4K · On' : 'Adaptive resolution', () => {
      ultra = !ultra
      set.quality(ultra)
      editions()
    })
  }
  $('#edition').onclick = editions
  $('#dismiss').onclick = closeMenu
  menu.oncancel = (e) => {
    e.preventDefault()
    closeMenu()
  }
  $('#mapList').onclick = () => {
    list('Bengaluru & beyond')
    if (mode === 'world') {
      const { position, site, points } = outdoor.nav
      entries.classList.add('hasMap')
      plotMap(entries, position, site, points)
      if (destination !== null) {
        heading('Next · ' + (destination + 1) + ' / 17 · ' + sites[site][0])
        button(entries, 'Keep travelling', closeMenu).className = 'active'
        button(entries, 'Fast travel to marker', () => explore(site, companion(c), destination)).id =
          'goMarker'
      }
    }
    // Optional activities should return to the active mission, even if
    // the destination of the ride belongs to a much later chapter.
    const detour = campaign && leg !== null
    heading('Activities')
    button(entries, 'Kayal · Lake ride · 1.85 km', () => ride(0, false, detour))
    button(entries, 'Kayal · Last ride · 2.4 km', () => ride(1, false, detour))
    button(entries, '2050 · Fight drones', () => battle(detour))
    heading('Explore on foot')
    sites.forEach(
      ([label], i) =>
        (button(entries, label, () => explore(i, null, campaign ? leg : null)).dataset.site = i),
    )
  }
  function ride(index, direct = false, detour = false) {
    changeMode('ride')
    $('#filmMeter').style.width = '0'
    cue(index ? 'reset' : 'tea')
    $('#rideLeave').textContent = edition.returnToCity
      ? 'Free Roam'
      : direct
        ? 'Main menu'
        : detour
          ? 'Return to map'
          : 'Return to scene'
    rideUI.start(
      index,
      () => {
        if (detour) return navigate(leg)
        done.add(index ? 12 : 6)
        line(index ? 13 : 7, 0, true)
      },
      () => (direct ? $('#exitFilm').click() : detour ? navigate(leg) : line(c, n)),
    )
  }
  function explore(place, partner, target) {
    changeMode('world')
    const scene = story[c]
    world = { hour: scene.hour, day: c + 1 }
    destination = target
    soundLabel()
    $('#backToFilm').hidden = campaign && target !== null
    $('#fleet').hidden = false
    $('#task').textContent = ''
    $('#waypoint span').textContent = '➤'
    $('#run').classList.remove('active')
    $('#filmMeter').style.width = '0'
    $('#arrived').hidden = true
    $('#nearby').hidden = true
    cue(scene.score)
    const travel = {
      partner,
      destination: target === null ? undefined : story[target].site,
      storm: scene.rain,
    }
    set.explore(
      place,
      world,
      (i, id, rain, first, sitting, d, driving, meters) => {
        $('#location').textContent =
          sites[i][0] +
          '  /  ' +
          String(Math.floor(world.hour)).padStart(2, '0') +
          ':' +
          String(Math.floor((world.hour % 1) * 60)).padStart(2, '0')
        $('#when').textContent =
          target === null
            ? rain
              ? 'Rain · Free roam'
              : 'Free roam'
            : 'Scene ' + (target + 1) + ' / 17 · ' + story[target].year
        out.classList.toggle('rail', outdoor.kind === 'train')
        if (outdoor.kind === 'train') {
          $('#location').textContent = 'Railway shuttle'
          $('#when').textContent = 'Pull back to reverse'
        } else if (target !== null)
          $('#location').textContent = '◆ ' + sites[story[target].site][0] + ' · ' + meters + ' m'
        $('#view').textContent = first ? 'Third person' : 'First person'
        $('#sit').textContent = sitting ? 'Stand' : 'Sit'
        landscape('valley', driving)
        $('#valleyPedals').hidden = !driving
        out.classList.toggle('motor', driving)
        if (!driving) resetGas()
        $('#drive').textContent = driving
          ? outdoor.kind === 'bike'
            ? 'Get off'
            : 'Exit ' + outdoor.kind
          : 'Ride bike'
        $('#fleet').hidden = driving
        $('#sit').hidden = $('#run').hidden = driving
        $('#arrived').hidden = target === null || meters > 6
        $('#arrived').textContent = 'Enter scene'
        $('#task').textContent =
          target !== null
            ? sites[story[target].site][0] + ' · ' + meters + ' m'
            : id
              ? cast[id] + ' nearby'
              : 'Free roam'
      },
      travel,
    )
  }
  function startAction() {
    if (campaign) return onward()
    if (c === 10) {
      battle()
      return
    }
    if (c === 1 || c === 14) {
      done.add(c)
      line(c + 1, 0, true)
      return
    }
    if (c === 6 || c === 12) return ride(c === 6 ? 0 : 1)
    explore(story[c].site, companion(c), c === 15 ? 16 : null)
  }
  function battle(detour = false) {
    changeMode('fight')
    returnTo = detour ? -2 : c === 10 ? Math.max(2, n) : -1
    cue('time')
    $('#location').textContent = '2050  /  Electronic City'
    $('#when').textContent = 'Protect the shelter'
    $('#retry').hidden = true
    $('#shield').textContent = '3 drones    ·    3 shields'
    $('#objective').textContent = 'Tap each drone to disable it before the shield fails.'
    set.combat((left, hp, hit) => {
      if (mode !== 'fight' || !$('#retry').hidden) return
      play(hit ? 'weights' : 'door', 0.32, hit ? 1.6 : 1.27)
      $('#shield').textContent = left + ' drones    ·    ' + hp + ' shields'
      if (!hp || !left) {
        $('#objective').textContent = left ? 'Shield lost' : 'Shelter secured'
        if (left) {
          set.pause(true)
          $('#retry').hidden = false
        } else {
          if (returnTo !== -2) done.add(10)
          delay(1300, leaveFight)
        }
      }
    })
  }
  function leaveFight() {
    if (returnTo === -2) return navigate(leg)
    if (returnTo >= 0) done.add(10)
    if (returnTo < 0) line(c, n)
    else line(10, returnTo)
  }
  $('#retry').onclick = () => battle(returnTo === -2)
  $('#standDown').onclick = leaveFight
  $('#arrived').onclick = () => {
    if (destination !== null) {
      done.add(c)
      line(destination, 0, true)
    }
  }
  $('#actionScene').onclick = startAction
  $('#backToFilm').onclick = () => line(c, n)
  $('#radar').onclick = () => $('#mapList').click()
  $('#radar').onkeydown = (e) => {
    if (e.key === 'Enter') $('#mapList').click()
  }
  $('#fleet').onclick = () => {
    list('Choose a vehicle')
    function vehicleButton(label, kind) {
      return button(entries, label, () => {
        closeMenu()
        outdoor.drive(kind)
      })
    }
    for (const id of ['bike', 'car', 'auto', 'train'])
      vehicleButton(
        { bike: 'Motorcycle', car: 'Sedan', auto: 'Auto rickshaw', train: 'Railway shuttle' }[id],
        id,
      ).dataset.vehicle = id
    const cars = outdoor.nearby()
    if (cars.length) heading('On this street')
    for (const car of cars) vehicleButton('Take nearby ' + car.obj.userData.kind, car)
  }
  $('#drive').onclick = () => outdoor.drive()
  $('#sit').onclick = outdoor.sit
  $('#view').onclick = outdoor.view
  $('#run').onclick = (e) => {
    if (e.currentTarget.classList.toggle('active')) outdoor.keys.add('shift')
    else outdoor.keys.delete('shift')
  }
  canvas.onpointerdown = (e) => {
    controls()
    if (mode === 'fight') {
      set.fire(e.clientX, e.clientY)
      return
    }
    if (mode === 'world') canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (mode === 'world' && canvas.hasPointerCapture(e.pointerId))
      outdoor.turn(...relative(e.movementX, e.movementY))
    else if (mode === 'film' && e.pointerType === 'mouse') controls()
  }
  $('#advance').onclick = step
  $('#previous').onclick = previous
  $('#hold').onclick = () => pause(!paused)
  $('#replayLine').onclick = () => line(c, n)
  $('#again').onclick = () => {
    done.clear()
    if (campaign) navigate(0)
    else line(0, 0, true)
  }
  $('#wander').onclick = () => explore(0, 'k', null)
  sound.onclick = () => {
    prefs.audio = !prefs.audio
    enable(prefs.audio, prefs.volume)
    soundLabel()
    lastScore = null
    if (mode === 'film') line(c, n)
    else cue(mode === 'fight' ? 'time' : story[c].score)
  }
  $('#exitFilm').onclick = () => {
    cancel()
    if (mode === 'ride') rideUI.stop()
    landscape('valley', false)
    closed = true
    clearTimeout(idleTimer)
    score('')
    events.abort()
    set.stop()
    set.cancelFight()
    screen.hidden = true
    onExit()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (menu.open || e.metaKey || e.ctrlKey || e.altKey) return
      if (mode === 'ride') return rideUI.key(e)
      if (mode === 'world') {
        const k = movementKey(e)
        if (k === ' ' || e.key.startsWith('Arrow')) e.preventDefault()
        outdoor.keys.add(k)
        if (!e.repeat && k === 'x' && !outdoor.driving) outdoor.sit()
        if (!e.repeat && k === 'm') $('#mapList').click()
        if (!e.repeat && k === 'g' && !outdoor.driving) $('#fleet').click()
        if (!e.repeat && k === 'v') outdoor.view()
        if (!e.repeat && k === 'f') outdoor.drive()
        if (!e.repeat && k === 'e' && !$('#arrived').hidden) $('#arrived').click()
      } else if (mode === 'film' && !e.repeat) {
        const k = e.key.toLowerCase()
        controls()
        if (k === ' ') {
          e.preventDefault()
          pause(!paused)
        }
        if (k === 'arrowright') step()
        if (k === 'arrowleft') previous()
      }
    },
    { signal: events.signal },
  )
  window.addEventListener(
    'keyup',
    (e) => (mode === 'ride' ? rideUI.key(e) : outdoor.keys.delete(movementKey(e))),
    { signal: events.signal },
  )
  window.addEventListener(
    'blur',
    () => {
      outdoor.keys.clear()
      resetWalk()
      resetGas()
      if (mode === 'ride') rideUI.pause()
    },
    { signal: events.signal },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && mode === 'ride') rideUI.pause()
      if (document.hidden && mode === 'film' && !waiting) pause(true)
    },
    { signal: events.signal },
  )
  screen.hidden = false
  set.quality(ultra)
  set.play()
  if (edition.ride != null) ride(edition.ride, true)
  else if (campaign && (!edition.resume || checkpoint !== null)) navigate(checkpoint ?? 0)
  else line(c, n, true)
}
