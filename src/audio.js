// The first menu gesture unlocks audio. Each loop has an independent spatial mix.
let ctx,
  master,
  on = false,
  level = 0.8,
  step = 0,
  lastHorn = -1
const buffers = new Map(),
  loops = new Map()
const beds = ['rain', 'motor', 'city', 'rail', 'tires', 'rick']
const shots = ['door', 'horn', 'weights', 'thunder', ...Array.from({ length: 6 }, (_, i) => 'walk' + i)]
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

async function load(name) {
  const file = name + '.mp3'
  const res = await fetch(window.gameFiles?.[file] || './' + file)
  if (!res.ok) throw Error('Could not load ' + file)
  const data = await ctx.decodeAudioData(await res.arrayBuffer())
  buffers.set(name, data)
  if (beds.includes(name)) {
    loops.set(name, channel(name, true))
    if (name === 'tires') loops.set('passing', channel(name, true, 0.37))
    if (name === 'motor') loops.set('traffic', channel(name, true, 0.5))
    if (name === 'rain' || name === 'city') mix(name, 0.23)
  }
}
function channel(name, loop, offset = 0) {
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    pan = ctx.createStereoPanner()
  source.buffer = buffers.get(name)
  source.loop = loop
  gain.gain.value = 0
  source.connect(gain).connect(pan).connect(master)
  if (loop) source.start(0, source.buffer.duration * offset)
  return { source, gain, pan }
}
export function enable(active, amount) {
  if (amount !== undefined) level = amount / 100
  on = active
  if (!ctx && on && window.AudioContext) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.ratio.value = 6
    limiter.attack.value = 0.005
    master.connect(limiter).connect(ctx.destination)
    for (const name of [...beds, ...shots])
      load(name).catch((e) => console.warn('Audio unavailable', name, e))
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend()
      else if (on) ctx.resume()
    })
  }
  if (!ctx) return
  if (on) ctx.resume()
  master.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, 0.03)
}
function mix(name, volume, pitch = 1, side = 0) {
  const track = loops.get(name)
  if (!track) return
  const t = ctx.currentTime
  track.gain.gain.setTargetAtTime(volume, t, name.startsWith('score') ? 0.56 : 0.085)
  track.pan.pan.setTargetAtTime(clamp(side, -1, 1), t, 0.095)
  track.source.playbackRate.setTargetAtTime(pitch, t, 0.125)
}
export function play(name, volume = 1, pitch = 1, side = 0) {
  if (!ctx || !on || !buffers.has(name)) return
  if (name === 'horn') {
    if (ctx.currentTime - lastHorn < 0.55) return
    lastHorn = ctx.currentTime
  }
  const { source, gain, pan } = channel(name, false)
  gain.gain.value = volume
  pan.pan.value = clamp(side, -1, 1)
  source.playbackRate.value = pitch
  source.start()
  return source
}
// A double pulse is scheduled on the audio clock, independent of game FPS.
export function heartbeat(danger) {
  if (!ctx || !on) return
  for (const [offset, hz, gain] of [
    [0, 94, 0.17],
    [0.15, 77, 0.105],
  ]) {
    const beat = ctx.createOscillator(),
      amp = ctx.createGain(),
      now = ctx.currentTime + offset
    beat.frequency.setValueAtTime(hz, now)
    beat.frequency.exponentialRampToValueAtTime(hz * 0.54, now + 0.115)
    amp.gain.setValueAtTime(0.0001, now)
    amp.gain.exponentialRampToValueAtTime(gain * danger, now + 0.012)
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    beat.connect(amp).connect(master)
    beat.start(now)
    beat.stop(now + 0.17)
  }
}
export function footfall(run) {
  step = (step + 1) % 6
  play('walk' + step, run ? 0.94 : 0.68, (run ? 1.15 : 0.98) + Math.random() * 0.06, step % 2 ? 0.12 : -0.12)
}

let lastStorm = 0,
  lastWeight = -10
export function ambience(wet, speed, world) {
  if (!ctx || !on) return
  const inside = speed != null,
    v = Math.abs(speed || 0),
    cabin = inside ? 0.49 : 1
  const bed = world ? 1 : 0.42
  mix('city', 0.32 * cabin * bed)
  mix('rain', wet * 0.57 * cabin * bed)
  if (world?.rail) {
    mix('passing', 0)
    mix('traffic', 0)
    return
  }
  // Drop revs as the automatic transmission shifts, and distinguish coasting.
  const gear = v < 8 ? 0 : v < 16 ? 1 : 2
  const rpm = 0.63 + v * 0.066 - gear * 0.32 + (world?.accelerating ? 0.14 : 0)
  mix('rick', inside && world?.auto ? 0.84 : 0, 0.91 + v * 0.046)
  mix('motor', inside && !world?.auto ? 0.45 + v * 0.009 : 0, rpm)
  mix('tires', (v / 26) * (0.29 + 0.34 * wet), 0.65 + v * 0.031)
  if (!world) {
    for (const name of ['rail', 'passing', 'traffic']) mix(name, 0)
    return
  }
  const { listener, yaw, traffic, train, time } = world
  const point = (p) => {
    const x = p.x - listener.x,
      z = p.z - listener.z,
      dist = Math.hypot(x, z)
    return { x, z, dist, pan: (x * Math.cos(yaw) + z * Math.sin(yaw)) / (dist + 3) }
  }
  const metro = point(train)
  mix(
    'rail',
    0.87 * cabin * Math.max(0, 1 - metro.dist / 56) ** 2,
    1 - (0.07 * metro.z) / (metro.dist + 6),
    metro.pan,
  )
  let closest = 35,
    side = 0,
    doppler = 1
  for (const t of traffic) {
    const p = point(t.obj.position)
    if (p.dist >= closest) continue
    closest = p.dist
    side = p.pan
    doppler = 1 - ((t.dir * (t.onX ? p.x : p.z)) / (p.dist + 1)) * 0.13
  }
  const passing = (1 - closest / 35) ** 2 * cabin
  mix('traffic', 0.38 * passing, 1.12 * doppler, side)
  mix('passing', (0.19 + 0.21 * wet) * passing, doppler, side)
  if (time - lastStorm > 22 && wet > 0.78) {
    play('thunder', 0.3 * cabin, 0.88 + Math.random() * 0.19, Math.random() - 0.5)
    lastStorm = time + Math.random() * 28
  }
  const gym = point({ x: -88, z: -40 })
  if (!world.valley && gym.dist < 14 && time - lastWeight > 9) {
    play('weights', 0.46 * cabin * (1 - gym.dist / 14), 0.92 + Math.random() * 0.15, gym.pan)
    lastWeight = time + Math.random() * 5
  }
}

// Dialogue is streamed one line at a time, with cancellation for rapid input.
let activeSpeech,
  serial = 0,
  envelope,
  levelNow = 0
const samples = new Float32Array(512),
  bands = new Uint8Array(256)
let rounded = 0
export const lipRounding = () => rounded
export function stopLine() {
  serial++
  if (activeSpeech) {
    activeSpeech.onended = null
    activeSpeech.stop()
    activeSpeech = null
  }
  levelNow = rounded = 0
}
const pending = new Map()
export function prepareSound(name) {
  if (!ctx || buffers.has(name)) return
  if (!pending.has(name)) {
    pending.set(
      name,
      load(name)
        .catch((e) => console.warn('Audio unavailable', name, e))
        .finally(() => pending.delete(name)),
    )
  }
  return pending.get(name)
}
export async function say(id, complete, language = 'kn', rate = 1) {
  stopLine()
  const ticket = serial
  if (!on || !ctx) {
    complete?.()
    return
  }
  const name = language + id
  try {
    if (!buffers.has(name)) await prepareSound(name)
    if (ticket !== serial) return
    const src = ctx.createBufferSource()
    if (!buffers.has(name)) {
      complete?.(false)
      return
    }
    src.buffer = buffers.get(name)
    src.playbackRate.value = rate
    if (!envelope) {
      envelope = ctx.createAnalyser()
      envelope.fftSize = 512
      envelope.smoothingTimeConstant = 0.37
      envelope.connect(master)
    }
    src.connect(envelope)
    src.onended = () => {
      if (ticket === serial) {
        activeSpeech = null
        complete?.(true)
      }
    }
    activeSpeech = src
    src.start()
  } catch (err) {
    console.warn('Dialogue unavailable', id, err)
    if (ticket === serial) complete?.()
  }
}
export function mouth() {
  if (!activeSpeech) {
    rounded = 0
    return 0
  }
  envelope.getFloatTimeDomainData(samples)
  // Low-frequency energy relative to upper formants gives a coarse round/spread cue.
  envelope.getByteFrequencyData(bands)
  let low = 0,
    high = 0
  for (let i = 3; i <= 9; i++) low += bands[i]
  for (let i = 16; i < 37; i++) high += bands[i]
  const shape = clamp((low / 7 - high / 21 - 32) / 54, -0.55, 1)
  rounded += (shape - rounded) * 0.44
  let sum = 0
  for (const s of samples) sum += s * s
  const desired = Math.min(1, Math.sqrt(sum / samples.length) * 4.6)
  levelNow += (desired - levelNow) * (desired > levelNow ? 0.82 : 0.42)
  return levelNow
}

let current = ''
export async function score(cue) {
  if (current && current === 'score' + cue && loops.has(current)) return
  current = cue ? 'score' + cue : ''
  for (const song of ['scoretea', 'scoretime', 'scorereset', 'scorehouse']) mix(song, 0)
  if (!current || !ctx) return
  const name = current
  await prepareSound(name)
  if (name !== current || !buffers.has(name)) return
  if (!loops.has(name)) loops.set(name, channel(name, true))
  mix(name, name === 'scorehouse' ? 0.52 : 0.23)
}
export function pauseLine(flag, rate = 1) {
  if (activeSpeech) activeSpeech.playbackRate.value = flag ? 0 : rate
}

export function rideAmbience(wet, v, talking, paused, ride) {
  if (!ctx || !on) return
  const duck = paused ? 0 : talking ? 0.42 : 1
  mix('rain', wet * (paused ? 0.15 : talking ? 0.33 : 0.53))
  mix('city', 0.11 * duck)
  mix('motor', (0.23 + v * 0.007) * duck, 0.71 + v * 0.074 - Math.floor(v / 9) * 0.34)
  mix('tires', v * 0.019 * duck, 0.7 + v * 0.025)
  mix('rick', 0)
  mix('rail', 0)
  let nearest = 0,
    pan = 0,
    pitch = 1
  if (ride)
    for (const vehicle of ride.traffic) {
      const forward = vehicle.s - ride.travel,
        side = vehicle.lane - ride.lane
      const distance = Math.hypot(side, forward)
      const gain = Math.max(0, 1 - distance / 23) ** 2
      if (gain > nearest) {
        nearest = gain
        pan = side / Math.max(4, distance)
        pitch = 1 + clamp((((v - vehicle.speed) * forward) / Math.max(1, distance)) * 0.006, -0.21, 0.21)
      }
    }
  mix('traffic', nearest * 0.29 * duck, pitch, pan)
  mix('passing', nearest * 0.47 * duck, pitch, pan)
}
export function railSound(speed) {
  if (!on || !ctx) return
  const v = Math.abs(speed)
  mix('rail', 0.15 + Math.min(0.58, v * 0.034), 0.67 + v * 0.032)
  mix('rick', 0)
  mix('motor', 0)
  mix('tires', 0)
}
