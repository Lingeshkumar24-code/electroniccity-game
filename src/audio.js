// Synthesized ambience, without a soundtrack or remote audio requests.
let ac, rain, motor, volume, engine
export function enable(on) {
  if (!ac && on && window.AudioContext) {
    ac = new AudioContext()
    volume = ac.createGain()
    volume.connect(ac.destination)
    const noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter()
    src.buffer = noise
    src.loop = true
    filter.frequency.value = 1600
    rain = ac.createGain()
    rain.gain.value = 0.08
    src.connect(filter).connect(rain).connect(volume)
    src.start()
    motor = ac.createOscillator()
    motor.type = 'triangle'
    engine = ac.createGain()
    engine.gain.value = 0
    motor.connect(engine).connect(volume)
    motor.start()
  }
  if (ac) {
    if (on) ac.resume()
    volume.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.08)
  }
}
export function ambience(wet, speed) {
  if (!ac) return
  const t = ac.currentTime
  rain.gain.setTargetAtTime(0.006 + wet * 0.085, t, 0.25)
  engine.gain.setTargetAtTime(speed == null ? 0 : 0.06, t, 0.08)
  motor.frequency.setTargetAtTime(49 + Math.abs(speed || 0) * 4, t, 0.08)
}
