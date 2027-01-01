import lines from './dialogue.json'
import { say, stopLine, play, ambience, festival, prepareSound, enable } from './audio'
import { createSet } from './film-set'
import {
  sites,
  cast,
  chapters,
  endings,
  placeAt,
  mutual,
  fresh,
  sequence,
  reply,
  decide,
  direction,
} from './heart'

const $ = (s) => document.querySelector(s)
const key = 'iru-v1'
const clock = (h) =>
  [Math.floor(h), Math.floor((h % 1) * 60)].map((n) => String(n).padStart(2, '0')).join(':')
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
const wsURL = import.meta.env.VITE_DIALOGUE_WS
let set
export async function premiere(prefs, onExit) {
  const screen = $('#cinema'),
    world = $('#walkUI'),
    menu = $('#directory'),
    field = $('#speech'),
    mic = $('#record'),
    next = $('#advance'),
    hint = $('#hint'),
    paths = $('#paths')
  if (!set) set = await createSet(screen)
  const outdoor = set.outdoor
  let s = fresh(),
    saved = true
  try {
    const data = JSON.parse(localStorage[key] || 'null')
    if (data?.people?.p && chapters[data.chapter]) s = data
  } catch {
    saved = false
  }
  let seq,
    at = s.at || 0,
    place,
    guest,
    near,
    info,
    request,
    auto,
    recognizer,
    closed = false,
    version = 0,
    ai = false,
    pass = ''
  const events = new AbortController()
  function save() {
    s.at = at
    try {
      localStorage[key] = JSON.stringify(s)
    } catch {
      saved = false
    }
  }
  function status(text) {
    hint.textContent =
      text ||
      (ai && pass
        ? 'AI replies · Send shares your line and context with the dialogue service'
        : (saved ? 'On-device replies · Saved here' : 'On-device replies · Save unavailable') +
          ' · Send a reply or continue in silence')
  }
  function interrupt() {
    version++
    clearTimeout(auto)
    request?.abort()
    stopLine()
    window.speechSynthesis?.cancel()
    if (recognizer) {
      const r = recognizer
      recognizer = null
      r.abort()
      mic.textContent = 'Mic'
    }
  }
  function audioLabel() {
    $('#filmSound').textContent = prefs.audio ? 'Sound on' : 'Muted'
  }
  function voice() {
    if (info.clip === 'generated') {
      if (!prefs.audio) return
      const voice = window.speechSynthesis?.getVoices().find((v) => v.lang.startsWith('ta'))
      if (!voice) {
        status('Tamil system voice unavailable · Captions only')
        return
      }
      const u = new SpeechSynthesisUtterance(info.spoken)
      u.voice = voice
      u.lang = 'ta-IN'
      u.rate = info.voice.rate
      window.speechSynthesis.speak(u)
    } else {
      const ticket = version
      say(
        info.clip,
        (ok) => {
          if (ticket !== version || !ok || guest || document.activeElement === field || field.value) return
          if (
            [
              'a1',
              'c1',
              'd1',
              'e1',
              'e2',
              'f1',
              'g1',
              'g2',
              'h1',
              'h2',
              'h3',
              'i1',
              'j1',
              'j2',
              'j3',
              'k1',
              'k3',
              'l1',
              'l2',
              'm1',
              'n1',
              'o1',
              'kMiss',
              'kFestival',
            ].includes(info.clip)
          ) {
            auto = setTimeout(() => {
              if (ticket === version && !menu.open && document.activeElement !== field && !field.value)
                advance()
            }, 780)
          }
        },
        'iru',
        info.voice.rate,
      )
      if (!guest && seq[at + 1]) prepareSound('iru' + seq[at + 1])
    }
  }
  function button(parent, label, fn) {
    const el = document.createElement('button')
    el.textContent = label
    el.onclick = fn
    parent.append(el)
    return el
  }
  function show(nextInfo, note) {
    interrupt()
    info = nextInfo
    const [title, en, , h] = chapters[s.chapter]
    const wet = guest ? place === 15 || Math.floor(s.hour + s.day * 3) % 5 === 1 : [0, 8].includes(s.chapter)
    world.hidden = true
    $('#filmBottom').hidden = false
    $('#location').textContent = guest ? sites[place][0] : s.chapter + 1 + ' / 15   ·   ' + en
    $('#when').textContent = guest
      ? clock(s.hour) + ' · Day ' + s.day
      : title + '   ·   ' + sites[place][0] + '   ·   ' + clock(h)
    $('#speaker').textContent =
      cast[info.character][0] + (['a3', 'b1', 'm1', 'o2'].includes(info.clip) ? '  /  ON AIR' : '')
    $('#words').textContent = info.spoken
    $('#translation').textContent = info.translation
    field.placeholder = 'Reply to ' + cast[info.character][0] + '…'
    field.value = ''
    const choice = !guest && s.chapter === 13 && at === seq.length - 1
    paths.hidden = !choice
    next.hidden = choice
    paths.replaceChildren()
    if (choice) {
      for (const [id, label] of Object.entries(endings)) {
        const el = button(paths, label, () => {
          decide(s, id)
          chapter(14)
        })
        if ((id === 'b' || id === 'k') && !mutual(s, id)) {
          el.disabled = true
          el.title = 'Trust or boundaries do not allow this path.'
        }
      }
    }
    next.textContent = guest
      ? 'Back to world'
      : s.chapter === 1 && at === 0
        ? 'Call Kayal'
        : at < seq.length - 1
          ? 'Continue'
          : s.chapter === 14
            ? 'Explore freely'
            : 'Next chapter'
    $('#filmMeter').style.width = 100 * ((s.chapter + (at + 1) / seq.length) / 15) + '%'
    ambience(wet ? 1 : 0, null)
    festival(place === 5 && prefs.audio)
    set.take(info, place, wet)
    save()
    status(
      note ||
        (choice
          ? 'Romance needs trust and permission. Friendship, time and independence are always open.'
          : s.chapter === 14 && s.route
            ? 'Your path · ' + endings[s.route]
            : ''),
    )
    voice()
  }
  function beat() {
    const clip = seq[at]
    const memory = clip === 'kRecall' ? s.people.k.memories.filter((m) => m.type === 'dream').slice(-1) : []
    let note = memory.length ? 'You shared “' + memory[0].text + '”' : null
    if (clip === 'i1' && s.conflict !== 'resolved') {
      const promise = s.people.k.memories.findLast((m) => m.type === 'promise' && m.chapter === 8)
      note = promise
        ? 'You promised Kayal “' + promise.text + '”'
        : s.events.find((e) => e.text === 'Festival with Bijili')
          ? 'Kayal missed you at the wheel.'
          : 'Kayal wants to hear your side.'
    }
    show(direction(s, clip, lines, memory, seq[at + 1] || null), note)
  }
  function chapter(c, restore = false) {
    closeMenu()
    guest = null
    if (!restore) {
      if (c > s.chapter) s.day += chapters[c][3] <= chapters[s.chapter][3] ? 1 : 0
      s.chapter = c
      at = 0
      s.done = false
      if (c === 8 && s.conflict === 'none') s.conflict = 'open'
      if (c === 0 || c === 8) play('thunder', 0.25)
    }
    s.hour = chapters[c][3]
    place = chapters[c][2]
    seq = sequence(s)
    at = Math.min(at, seq.length - 1)
    beat()
  }
  function advance() {
    if (guest) {
      explore(place)
      return
    }
    if (s.chapter === 7 && at === 0 && !s.events.some((e) => e.text === 'Festival with Bijili'))
      s.events.push({ day: s.day, text: 'Festival with Bijili' })
    if (at < seq.length - 1) {
      at++
      beat()
    } else if (s.chapter === 14) {
      s.done = true
      s.lastSite = place
      explore(place)
    } else if (s.chapter !== 13) chapter(s.chapter + 1)
  }
  function cloud(data, signal) {
    if (!wsURL)
      return fetch('/api/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + pass },
        body: JSON.stringify(data),
        signal,
      }).then((r) => r.json())
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsURL)
      ws.onopen = () => ws.send(JSON.stringify({ token: pass, ...data }))
      ws.onmessage = (e) => {
        try {
          resolve(JSON.parse(e.data))
        } catch {
          reject()
        }
        ws.close()
      }
      ws.onclose = ws.onerror = () => reject()
      signal.addEventListener('abort', () => ws.close(), { once: true })
    })
  }
  async function send() {
    const text = field.value.trim().slice(0, 480)
    if (!text) {
      status('Type a line or continue without replying.')
      return
    }
    const id = info.character
    interrupt()
    field.value = ''
    const { clip, refs, intent } = reply(s, id, text, !guest)
    const result = direction(s, clip, lines, refs)
    if (!guest && s.chapter === 8 && s.conflict === 'resolved') at = seq.length - 1
    const player = s.people[id]
    const mem = player.memories.at(-1)
    mem.response = clip
    let note =
      mem.type === 'dream'
        ? 'Kayal will remember your dream.'
        : mem.type === 'boundary'
          ? 'Boundary saved · ' + cast[id][0]
          : mem.type === 'resolved'
            ? 'You talked it through.'
            : mem.type === 'argument'
              ? 'You can explain what happened or give Kayal time.'
              : intent === 'remember' && refs.length
                ? 'You said “' + refs[0].text + '”'
                : null
    if (guest && clip === id + 'Day' && s.errand)
      note = 'Visit ' + sites[s.errand.place][0] + ' · ' + cast[id][0]
    save()
    if (ai && pass) {
      const ticket = version
      status('Listening…')
      const pending = (request = new AbortController())
      const timer = setTimeout(() => pending.abort(), 7000)
      try {
        s.player ??= crypto.randomUUID()
        save()
        const out = await cloud(
          {
            player: s.player,
            character: id,
            chapter: guest ? 0 : s.chapter + 1,
            site: sites[place][0],
            entry: mem,
            context: refs,
            state: player.feelings,
            boundary: player.boundary,
            conflict: s.conflict,
            route: s.route,
            previous: info.spoken,
          },
          pending.signal,
        )
        if (ticket !== version) return
        if (out.spoken && out.character === id) {
          Object.assign(result, out, { clip: 'generated' })
          mem.answer = out.spoken
        } else note = 'Using on-device replies · AI unavailable'
      } catch {
        note = 'Using on-device replies · AI unavailable'
      } finally {
        clearTimeout(timer)
      }
      if (ticket !== version) return
    }
    show(result, note)
  }
  function record() {
    if (recognizer) {
      recognizer.stop()
      return
    }
    if (!Speech) {
      status('This browser has no speech recognition. Type a reply instead.')
      field.focus()
      return
    }
    interrupt()
    const r = (recognizer = new Speech())
    r.lang = 'ta-IN'
    r.interimResults = true
    r.continuous = false
    r.onresult = (e) => {
      if (recognizer !== r) return
      field.value = Array.from(e.results, (x) => x[0].transcript)
        .join(' ')
        .slice(0, 480)
    }
    r.onerror = () => {
      if (recognizer === r) status('Mic unavailable. Type a reply or try again.')
    }
    r.onend = () => {
      if (recognizer === r) {
        recognizer = null
        mic.textContent = 'Mic'
        if (field.value) status('Check the transcript and press Send.')
      }
    }
    try {
      r.start()
      mic.textContent = 'Stop'
      status('Listening in Tamil · Your browser may process audio online')
    } catch {
      interrupt()
      status('Microphone unavailable. Type a reply.')
    }
  }
  function explore(i) {
    closeMenu()
    interrupt()
    save()
    guest = null
    near = null
    place = i
    $('#run').classList.remove('active')
    $('#filmBottom').hidden = true
    world.hidden = false
    $('#filmMeter').style.width = '0'
    $('#nearby').hidden = true
    set.explore(place, s, (idx, id, rain, first, sit, d) => {
      s.lastSite = idx
      place = idx
      near = id
      $('#location').textContent = sites[idx][0] + ' · ' + clock(s.hour)
      $('#when').textContent =
        'Day ' + s.day + ' · ' + (rain ? 'Rain' : 'Clear') + ' · WASD / Shift · Drag to look'
      $('#view').textContent = first ? 'Third person' : 'First person'
      $('#sit').textContent = sit ? 'Stand' : 'Sit'
      $('#nearby').hidden = !id
      if (id) $('#nearby').textContent = 'Talk to ' + cast[id][0]
      if (s.errand?.place === idx && d < 6) {
        const friend = s.errand.giver
        const person = s.people[friend]
        person.feelings.trust = Math.min(96, person.feelings.trust + 3)
        s.events.push({ day: s.day, text: cast[friend][0] + ' · ' + sites[idx][0] })
        s.errand = null
      }
      $('#task').textContent = s.errand
        ? 'Visit ' + sites[s.errand.place][0]
        : s.events.at(-1)?.text || 'Find friends in World'
      save()
    })
  }
  function meet(id) {
    closeMenu()
    guest = id
    place = placeAt(id, s.hour)
    const person = s.people[id]
    person.visits++
    const clip = id + (['b', 'k'].includes(id) ? 'Day' : 'Meet')
    if (clip === id + 'Day' && !s.errand) s.errand = { giver: id, place: cast[id][5] }
    show(direction(s, clip, lines), cast[id][1] + ' · ' + cast[id][2])
  }
  function closeMenu() {
    if (menu.open) menu.close()
    set.pause(false)
  }
  const entries = $('#entries')
  function list(title) {
    interrupt()
    outdoor.keys.clear()
    set.pause(true)
    $('#directory strong').textContent = title
    entries.replaceChildren()
    menu.showModal()
  }
  function para(text, tag = 'p') {
    const el = document.createElement(tag)
    el.textContent = text
    entries.append(el)
  }
  $('#chapterList').onclick = () => {
    list('Iru Vaanam Oru Idhayam')
    para('Jump to any chapter. Your memories and relationships stay with you.')
    chapters.forEach(([title, en], i) => {
      const item = button(entries, i + 1 + ' · ' + en + '\n' + title, () => chapter(i))
      item.dataset.chapter = i
      item.classList.toggle('active', s.chapter === i)
    })
  }
  $('#mapList').onclick = () => {
    list('World · Day ' + s.day + ' · ' + clock(s.hour))
    para('Visit someone', 'h3')
    for (const [id, [name]] of Object.entries(cast)) {
      button(entries, name + '\n' + sites[placeAt(id, s.hour)][0], () => meet(id)).dataset.person = id
    }
    para('Travel on foot or start here', 'h3')
    sites.forEach(([title], i) => (button(entries, title, () => explore(i)).dataset.site = i))
  }
  $('#journal').onclick = () => {
    list('Lingesh’s journal')
    para(
      'Day ' +
        s.day +
        ' · ' +
        (s.route ? endings[s.route] : 'No path chosen') +
        ' · ' +
        (saved ? 'Saved on this browser' : 'Session only'),
    )
    if (ai) {
      para(
        'AI replies send your messages, relevant memories and character state to the configured service. The service may store these on its database.',
      )
      const input = document.createElement('input')
      input.type = 'password'
      input.placeholder = 'Dialogue access token'
      input.value = pass
      entries.append(input)
      button(entries, 'Apply · clear for local', () => {
        pass = input.value.trim()
        status()
        closeMenu()
      })
    }
    for (const [id, v] of Object.entries(s.people)) {
      const [name, job, goal, friend] = cast[id]
      para(name + ' · ' + job, 'h3')
      para(
        goal +
          ' · Friend of ' +
          cast[friend][0] +
          ' · Trust ' +
          v.feelings.trust +
          ' · Comfort ' +
          v.feelings.comfort +
          (v.boundary ? ' · ' + v.boundary : '') +
          (id === 'k' && s.conflict !== 'none' ? ' · Disagreement ' + s.conflict : ''),
      )
      for (const m of v.memories.slice(-12).reverse())
        para(
          'Day ' +
            m.day +
            ' · ' +
            m.type +
            ' · “' +
            m.text +
            '” — ' +
            (m.answer || lines[m.response]?.[1] || ''),
        )
    }
    for (const e of s.events.slice(-15)) para('Day ' + e.day + ' · ' + e.text)
    button(entries, 'Reset this local story', () => {
      entries.replaceChildren()
      para('Erase your local chapters and memories?')
      button(entries, 'Erase and restart', () => {
        s = fresh()
        chapter(0)
      })
      button(entries, 'Keep save', closeMenu)
    })
  }
  $('#dismiss').onclick = closeMenu
  menu.oncancel = () => set.pause(false)
  $('#resume').onclick = () => chapter(s.chapter, true)
  $('#nearby').onclick = () => {
    if (near) meet(near)
  }
  $('#view').onclick = outdoor.view
  $('#sit').onclick = outdoor.sit
  $('#run').classList.remove('active')
  $('#run').onclick = (e) => {
    if (e.currentTarget.classList.toggle('active')) outdoor.keys.add('shift')
    else outdoor.keys.delete('shift')
  }
  for (const el of document.querySelectorAll('[data-walk]')) {
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      outdoor.keys.add(el.dataset.walk)
    }
    el.onlostpointercapture = () => outdoor.keys.delete(el.dataset.walk)
  }
  const canvas = $('#cinema canvas')
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove = (e) => {
    if (!world.hidden && canvas.hasPointerCapture(e.pointerId)) outdoor.turn(e.movementX)
  }
  next.onclick = advance
  $('#conversation').onsubmit = (e) => {
    e.preventDefault()
    send()
  }
  field.oninput = () => {
    if (!recognizer) interrupt()
  }
  mic.onclick = record
  $('#replayLine').onclick = () => {
    interrupt()
    voice()
  }
  $('#filmSound').onclick = () => {
    prefs.audio = !prefs.audio
    enable(prefs.audio, prefs.volume)
    audioLabel()
    if (!prefs.audio) interrupt()
    else if (world.hidden) voice()
    festival(place === 5 && prefs.audio)
  }
  $('#exitFilm').onclick = () => {
    save()
    interrupt()
    events.abort()
    closed = true
    festival(false)
    set.stop()
    screen.hidden = true
    onExit()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (menu.open || e.target === field || e.ctrlKey || e.metaKey) return
      const k = e.key.toLowerCase()
      if (!world.hidden) {
        outdoor.keys.add(k)
        if (k === 'e' && near) meet(near)
        if (k === 'v' && !e.repeat) outdoor.view()
      } else if (k === 'arrowright' && !e.repeat && !next.hidden) advance()
    },
    { signal: events.signal },
  )
  window.addEventListener('keyup', (e) => outdoor.keys.delete(e.key.toLowerCase()), { signal: events.signal })
  window.addEventListener('blur', () => outdoor.keys.clear(), { signal: events.signal })
  if (wsURL) ai = true
  else if (!window.gameFiles)
    fetch('/api/dialogue')
      .then((r) => r.json())
      .then((v) => {
        if (!closed) ai = !!v.available
      })
      .catch(() => {})
  screen.hidden = false
  audioLabel()
  set.play()
  seq = sequence(s)
  if (s.done) explore(s.lastSite ?? 13)
  else chapter(s.chapter, true)
}
