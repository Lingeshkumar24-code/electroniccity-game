import script from './tamil.json'
import { say, stopLine, play, ambience, prepareSound, holdLine, enable } from './audio'
import { createSet } from './film-set'

const $ = (s) => document.querySelector(s)
const scenes = [
  [0, 'Electronic City', 'Tea stall · 6:10 PM'],
  [8, 'Community radio', 'One month later'],
  [13, 'Electronic City', 'Closing time'],
  [22, 'Community radio', 'The next morning'],
  [27, 'Metro platform', 'That evening'],
  [33, 'Metro platform', 'Six weeks later'],
]
const names = ['You', 'Iniya', '', 'Revathi']
let set
export async function premiere(prefs, onExit) {
  const screen = $('#cinema')
  if (!set) set = await createSet(screen)
  let current = 0,
    section = -1,
    paused = false,
    timer,
    deadline,
    remaining = 0,
    job = null,
    choices = false,
    done = false,
    closed = false,
    version = 0
  const caption = $('#captions'),
    bar = $('#filmControls'),
    end = $('#filmEnd'),
    paths = $('#paths')
  const audioButton = $('#filmSound'),
    pauseButton = $('#hold')
  function cancel() {
    version++
    clearTimeout(timer)
    job = null
    stopLine()
  }
  function schedule(fn, delay) {
    job = fn
    remaining = delay
    if (paused) return
    deadline = performance.now() + delay
    timer = setTimeout(() => {
      job = null
      fn()
    }, delay)
  }
  function hold(flag) {
    if (closed || done || paused === flag) return
    paused = flag
    if (paused && job) {
      clearTimeout(timer)
      remaining = Math.max(0, deadline - performance.now())
    }
    if (!paused && job) schedule(job, remaining)
    pauseButton.textContent = paused ? '▶ Play' : 'Ⅱ Pause'
    holdLine(paused)
    set.pause(paused)
  }
  function soundLabel() {
    audioButton.textContent = prefs.audio ? 'Sound on' : 'Sound off'
    audioButton.setAttribute('aria-pressed', String(prefs.audio))
  }
  function sceneFor(i) {
    return scenes.findLastIndex(([start]) => i >= start)
  }
  function present(i) {
    cancel()
    if (paused) hold(false)
    current = i
    done = false
    choices = false
    const [speaker, ta, en] = script[i],
      where = sceneFor(i)
    screen.dataset.line = i
    const cut = section !== where
    section = where
    set.take(i, speaker, where)
    if (cut) {
      screen.querySelector('canvas').animate?.([{ opacity: 0.12 }, { opacity: 1 }], { duration: 550 })
    }
    $('#location').textContent = scenes[where][1]
    $('#when').textContent = scenes[where][2]
    $('#speaker').textContent = names[speaker]
    $('#words').textContent = ta
    $('#translation').textContent = en
    $('#filmMeter').style.width = (((i > 40 ? i - 4 : i) + 1) / 41) * 100 + '%'
    $('#previous').disabled = i === 0
    paths.hidden = end.hidden = true
    bar.hidden = caption.hidden = false
    const token = version
    ambience([0.61, 0.06, 0.31, 0.05, 0.78, 0.07][where], null)
    if (prefs.audio) {
      prepareSound('ta' + i)
      if (i === 36) {
        prepareSound('ta37')
        prepareSound('ta41')
      } else if (i < 44 && i !== 40) prepareSound('ta' + (i + 1))
      if (i === 0 || i === 43) prepareSound('cup')
    }
    schedule(
      () => {
        if (closed || token !== version) return
        if (i === 0 || i === 43) play('cup', 0.56)
        const delay = Math.max(1800, en.length * 49)
        if (!prefs.audio) {
          schedule(next, delay)
          return
        }
        const began = performance.now()
        say(
          i,
          (played) => {
            if (closed || token !== version) return
            const tail = [7, 12, 19, 21, 26, 30, 32, 35, 40, 44].includes(i) ? 1150 : 460
            schedule(next, played ? Math.max(tail, delay - (performance.now() - began)) : delay)
          },
          'ta',
        )
      },
      cut ? 590 : 95,
    )
  }
  function next() {
    if (choices || done || closed) return
    if (current === 36) {
      cancel()
      hold(false)
      choices = true
      paths.hidden = false
      bar.hidden = true
    } else if (current === 40 || current === 44) {
      cancel()
      hold(false)
      done = true
      end.hidden = false
      caption.hidden = bar.hidden = true
      $('#lastTitle').textContent = current === 40 ? 'மெதுவாக' : 'அந்தச் சத்தம்'
      $('#lastEn').textContent = current === 40 ? 'A slow walk home' : 'A sound of your own'
      if (current === 44) play('cup', 0.45)
    } else present(current + 1)
  }
  function choose(id) {
    if (!choices) return

    present(id)
  }
  function previous() {
    if (current > 0) present(current === 41 ? 36 : current - 1)
  }
  function exit() {
    if (closed) return
    closed = true
    cancel()
    holdLine(false)
    set.stop()
    window.removeEventListener('keydown', key, true)
    document.removeEventListener('visibilitychange', visibility)
    screen.hidden = true
    onExit()
  }
  function key(e) {
    if (e.repeat || (e.target.tagName === 'SELECT' && e.code !== 'Escape')) return
    if (e.code === 'Escape') exit()
    else if (choices) {
      if (e.code === 'Digit1') choose(37)
      else if (e.code === 'Digit2') choose(41)
      else return
    } else if (done) return
    else if (e.code === 'Space') hold(!paused)
    else if (e.code === 'ArrowLeft') previous()
    else if (['ArrowRight', 'KeyE'].includes(e.code)) next()
    else return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  function visibility() {
    if (document.hidden && !choices) hold(true)
  }
  screen.hidden = false
  bar.hidden = paths.hidden = end.hidden = true
  pauseButton.textContent = 'Ⅱ Pause'
  pauseButton.onclick = () => hold(!paused)
  $('#next').onclick = next
  $('#previous').onclick = previous
  $('#replayLine').onclick = () => present(current)
  $('#endClose').onclick = $('#exitFilm').onclick = exit
  $('#again').onclick = () => {
    section = -1
    present(0)
  }
  $('#other').onclick = () => present(current === 40 ? 41 : 37)
  $('#walk').onclick = () => choose(37)
  $('#farewell').onclick = () => choose(41)
  $('#chooseScene').onchange = (e) => {
    const n = Number(e.target.value)
    e.target.value = ''
    e.target.blur()
    present(n)
  }
  soundLabel()
  audioButton.onclick = () => {
    prefs.audio = !prefs.audio
    if (prefs.audio) prefs.volume ||= 80
    enable(prefs.audio, prefs.volume)
    soundLabel()
    if (!choices && !done) present(current)
  }
  window.addEventListener('keydown', key, true)
  document.addEventListener('visibilitychange', visibility)
  set.play()
  present(0)
}
