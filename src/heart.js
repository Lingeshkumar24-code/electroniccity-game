// Cast, places and beats are data. Lingesh owns his lines.
export const sites = [
  ['Tea shop', 0, 0, 0],
  ['Radio station', 40, 0, 1],
  ['Flower market', -40, 0, 2],
  ['Lake', -40, -40, 3],
  ['Hilltop', 0, -80, 0],
  ['Festival ground', 40, -40, 4],
  ['Bus stop', 0, 40, 0],
  ['Bijili’s home', -40, 40, 2],
  ['Railway station', 40, 40, 0],
  ['Beach', 0, 80, 5],
  ['Kayal’s home', 80, 0, 1],
  ['College', 80, 40, 2],
  ['Temple', 80, -40, 4],
  ['Mountain village', 0, -40, 0],
  ['City streets', 40, 80, 1],
  ['Mountain road', -40, -80, 0],
]
export const cast = {
  b: ['Bijili', 'Florist', 'A flower shop with Selvi', 's', [7, 2, 0, 4, 7], 2],
  k: ['Kayal', 'Radio host', 'A show about rural women', 'me', [10, 1, 11, 3, 1], 0],
  m: ['Mani Anna', 'Tea seller', 'Keep tea affordable', 'r', [0, 0, 2, 0, 7], 1],
  me: ['Meena', 'Campus producer', 'Start a student news desk', 'k', [10, 11, 1, 5, 10], 11],
  s: ['Selvi', 'Flower trader', 'Open a stall with Bijili', 'b', [7, 2, 7, 12, 7], 12],
  r: ['Ravi', 'Sound engineer', 'Record the lake at dawn', 'm', [3, 1, 0, 5, 1], 3],
  a: ['Arun', 'Trail guide', 'Document the hill paths', 'b', [4, 15, 13, 6, 14], 4],
  p: ['Paati', 'Retired teacher', 'Share the village’s oral history', 's', [13, 12, 0, 7, 13], 13],
}
export const chapters = [
  ['எதிர்பாராத சந்திப்பு', 'A shared umbrella', 0, 18, 'a1 a2 a3', 'b', 'Walk with Bijili'],
  ['அந்தக் குரல்', 'A voice in the night', 10, 23, 'b1 b2', 'k', 'Call Kayal'],
  ['மீண்டும் ஒரு சந்திப்பு', 'A flower for you', 2, 8, 'c1 c2', 'b', 'At the flower stall'],
  ['கயலின் உலகம்', 'Behind the mic', 1, 15, 'd1 d2', 'k', 'Suggest a question'],
  ['சின்னச் சின்ன சந்தோஷங்கள்', 'Two glasses of tea', 0, 16, 'e1 e2 e3', 'b', 'Tea with Mani Anna'],
  ['இரவு நேர ரகசியங்கள்', 'After dark', 3, 21, 'f1 f2', 'k', 'Tell Kayal your dream'],
  ['சொல்லாத காதல்', 'Almost said', 4, 18, 'g1 g2 g3', 'b', 'At sunset'],
  ['திருவிழா', 'The festival', 5, 20, 'h1 h2 h3 h4', 'k', 'At the big wheel'],
  ['புரியாத மௌனம்', 'The missing conversation', 6, 17, 'i1 i2', 'k', 'Talk it through'],
  ['பிஜிலியின் கனவு', 'The first shop', 7, 9, 'j1 j2 j3 j4', 'b', 'In the courtyard'],
  ['தூரத்தில் இருந்தாலும்', 'The train to Chennai', 8, 16, 'k1 k3 k2', 'k', 'A new job'],
  ['மனசு திறக்கும் நேரம்', 'At the water’s edge', 9, 18, 'l1 l2 l3', 'b', 'No answer is owed'],
  ['வானொலியில் ஒரு காதல்', 'Off air', 1, 23, 'm1 m2', 'k', 'After the broadcast'],
  ['இதயத்தின் முடிவு', 'On your own terms', 4, 17, 'n1 n2', 'b', 'Choose your path'],
  ['முடிவில்லாத பயணம்', 'Another morning', 13, 6, 'o1 o2', 'b', 'A new day begins'],
]
export const endings = {
  b: 'With Bijili',
  k: 'With Kayal',
  friends: 'Friends with both',
  time: 'More time',
  solo: 'My own path',
}
const feelings = {
  happiness: 55,
  sadness: 12,
  trust: 30,
  affection: 16,
  confidence: 61,
  playfulness: 48,
  embarrassment: 10,
  disappointment: 8,
  curiosity: 51,
  anger: 3,
  comfort: 42,
}
export function fresh() {
  return {
    chapter: 0,
    day: 1,
    hour: 18,
    route: null,
    conflict: 'none',
    events: [],
    errand: null,
    people: Object.fromEntries(
      Object.keys(cast).map((id, i) => [
        id,
        {
          feelings: {
            ...feelings,
            playfulness: id === 'b' ? 77 : 42,
            confidence: id === 'k' ? 82 : 52 + i * 3,
          },
          boundary: '',
          memories: [],
          last: '',
          visits: 0,
        },
      ]),
    ),
  }
}
export const placeAt = (id, h) => cast[id][4][h < 6 || h >= 22 ? 4 : h < 9 ? 0 : h < 14 ? 1 : h < 18 ? 2 : 3]
export const mutual = (s, id) =>
  s.people[id].feelings.trust >= 45 && !s.people[id].boundary && !(id === 'k' && s.conflict === 'open')
export function sequence(s) {
  const c = s.chapter,
    lines = chapters[c][4].split(' ')
  if (c === 14 && s.route) lines.push('ending' + s.route[0].toUpperCase() + s.route.slice(1))
  if (c === 8 && s.events.some((e) => e.text === 'Festival with Bijili')) {
    const promised = s.people.k.memories.some((m) => m.chapter === 8 && m.type === 'promise')
    if (promised) lines.unshift('kFestival')
    else if (!s.people.k.memories.some((m) => m.chapter === 8)) lines.unshift('kMiss')
  }
  if (c === 9 && (s.people.b.feelings.trust < 34 || s.people.b.boundary === 'space'))
    return ['j1', 'j2', 'jPrivate']
  if (c === 11 && !mutual(s, 'b')) return ['l1', 'l4']
  if (c === 12 && s.conflict === 'open') return ['m1', 'kConflict']
  if (c === 10 && s.people.k.memories.some((m) => m.type === 'dream')) lines.push('kRecall')
  return lines
}
export function classify(text) {
  const t = text.trim().toLowerCase()
  if (!t) return 'silence'
  for (const [key, pattern] of [
    ['hurt', /shut up|idiot|hate you|stupid|முட்டாள்|வெறுக்கிற|போடி/],
    ['friends', /friend|நட்ப|நண்ப|காதல் இல்லை|not interested|காதல் வேண்டாம்|don't love|do not love/],
    ['wait', /leave me|stop|space|no thanks|need time|not ready|வேண்டாம்|வேணாம்|நேரம் வேண|முடியாது|இல்லை|\bno\b/],
    ['sorry', /sorry|apologi|மன்னி|தப்பு|தவறு|சாரி|mannich/],
    ['remember', /remember|recall|ஞாபகம்|நினைவிரு|நினைவில்/],
    ['love', /love you|காதலி|காதல்|பிடிச்சிருக்கு|kadhal|kaadhal/],
    ['promise', /promise|சத்திய|உறுதி|கண்டிப்பா வரு/],
    ['sad', /sad|scared|upset|alone|worried|miss you|பயம்|கவலை|கஷ்ட|வருத்த|தனிமை/],
    ['joke', /haha|joke|lol|😂|சிரிப்|காமெடி|ஹா ஹா/],
    ['support', /support|proud|good luck|go for|congrats|வாழ்த்து|ஆதரவ|சாதி|சூப்பர்/],
    ['ask', /\?|என்ன|எப்படி|உன்னோட|ஏன்|what|why|how/],
    ['preference', /like|favourite|favorite|prefer|பிடிக்கும்|பிடிச்சது/],
    ['yes', /yes|okay|sure|thank|சரி|நன்றி|வாங்க|போலாம்|ஆமா|கண்டிப்பா/],
  ])
    if (pattern.test(t)) return key
  return 'other'
}
const changes = {
  hurt: { trust: -9, anger: 13, comfort: -9, disappointment: 9 },
  friends: { trust: 4, confidence: 3, comfort: 4 },
  wait: { comfort: -2, curiosity: 2 },
  sorry: { trust: 5, comfort: 6, anger: -8, disappointment: -6 },
  sad: { sadness: 5, comfort: 4, trust: 5 },
  love: { affection: 7, embarrassment: 8, happiness: 5, trust: 3 },
  joke: { playfulness: 7, happiness: 6, trust: 4 },
  support: { trust: 7, happiness: 5, confidence: 7, comfort: 4 },
  silence: { curiosity: 1 },
  promise: { trust: 4, curiosity: 4 },
  yes: { trust: 5, happiness: 3, comfort: 5 },
  other: { trust: 4, curiosity: 5, comfort: 2 },
}
export function recall(s, id, text) {
  const tokens = (t) =>
    new Set(
      t
        .toLowerCase()
        .split(/[\s.,!?]+/)
        .filter((x) => x.length > 2),
    )
  const terms = tokens(text)
  return s.people[id].memories
    .map((entry, i) => ({
      entry,
      score:
        i * 0.01 +
        [...tokens(entry.text)].filter((x) => terms.has(x)).length +
        (['boundary', 'dream', 'promise', 'argument'].includes(entry.type) ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((v) => v.entry)
}
export function reply(s, id, text, story = true) {
  text = text.trim()
  const p = s.people[id],
    intent = classify(text),
    c = story ? s.chapter : -1,
    old = recall(s, id, text)
  const delta = changes[intent] || changes.other
  let type = intent
  if (intent === 'friends' || intent === 'wait') {
    p.boundary = intent
    type = 'boundary'
  }
  if (intent === 'hurt') p.boundary = 'space'
  if (intent === 'sorry' && p.boundary === 'space') p.boundary = ''
  if (
    text &&
    c === 5 &&
    id === 'k' &&
    !['friends', 'wait', 'hurt', 'ask', 'remember', 'sorry', 'yes', 'joke', 'support', 'love'].includes(
      intent,
    ) &&
    text.length >= 5
  )
    type = 'dream'
  if (text && c === 3 && id === 'k' && intent === 'ask') type = 'radio question'
  const conflict = id === 'k' && ((c === 8 && s.conflict === 'none') || s.conflict === 'open')
  const explanation =
    /because|missed|didn.t|couldn.t|had to|did not|was |could not|என்னால|ஏன்னா|அதனால|போயி|போனேன்|வேலை|வரல|முடியல|தாமத|காரண|தெரியல|மறந்த|புரியல/i.test(
      text,
    )
  if (conflict) {
    const resolved = explanation && text.split(/\s+/).length >= 3 && intent !== 'hurt'
    s.conflict = resolved ? 'resolved' : 'open'
    type = resolved ? 'resolved' : 'argument'
  }
  if (p.lastText !== text || p.lastChapter !== c) {
    for (const [key, n] of Object.entries(delta))
      p.feelings[key] = Math.min(96, Math.max(2, p.feelings[key] + n))
  }
  p.lastText = text
  p.lastChapter = c
  if (text) {
    const memory = {
      id: id + '-' + s.day + '-' + Date.now(),
      type,
      text,
      chapter: c + 1,
      day: s.day,
      at: new Date().toISOString(),
    }
    p.memories = [...p.memories, memory].slice(-80)
  }
  let suffix =
    {
      silence: 'Space',
      hurt: 'Bound',
      friends: 'Friend',
      wait: 'Space',
      sad: 'Sad',
      sorry: 'Apology',
      ask: 'Ask',
      joke: 'Play',
      yes: 'Yes',
      support: 'Yes',
      love: mutual(s, id) ? 'Love' : 'Wait',
    }[intent] || 'Hear'
  if (suffix === 'Hear' && p.last === id + 'Hear') suffix = 'Yes'
  if (intent === 'remember')
    suffix = !old.length ? 'First' : id === 'k' && !old.some((m) => m.type === 'dream') ? 'Past' : 'Recall'
  if (intent === 'wait' && p.last === id + 'Space') suffix = 'Quiet'
  if (
    intent === 'other' ||
    intent === 'yes' ||
    intent === 'support' ||
    intent === 'preference' ||
    intent === 'promise'
  ) {
    if (id === 'b' && c === 2) suffix = 'Flower'
    if (id === 'b' && c === 4) suffix = 'Tea'
    if (id === 'b' && c === 9) suffix = 'Home'
    if (id === 'k' && c === 10) suffix = 'Work'
  }
  if (id === 'k' && c === 10 && intent === 'wait') suffix = 'Stay'
  if (type === 'radio question') suffix = 'Question'
  if (type === 'dream') suffix = 'Dream'
  if (conflict)
    suffix =
      s.conflict === 'resolved' ? 'Apology' : intent === 'silence' || intent === 'wait' ? 'Space' : 'Conflict'
  if (id === 'k' && intent === 'hurt') suffix = 'Bound'
  if (suffix === 'Love' && s.route && s.route !== id) suffix = 'Friend'
  p.last = ['b', 'k'].includes(id)
    ? id + suffix
    : id +
      (['sad', 'sorry', 'hurt'].includes(intent)
        ? 'Care'
        : p.last === id + 'Day' || ['friends', 'wait'].includes(intent)
          ? 'Meet'
          : 'Day')
  if (!story && p.last === id + 'Day') s.errand = { giver: id, place: cast[id][5] }
  return { clip: p.last, refs: old, intent }
}
export function decide(s, path) {
  if (!(path in endings)) throw Error('Invalid path')
  s.route = (path === 'b' || path === 'k') && !mutual(s, path) ? 'time' : path
  if (s.route === 'friends') for (const id of ['b', 'k']) s.people[id].boundary = 'friends'
  s.events.push({ day: s.day, text: endings[s.route] })
  return s.route
}
export function direction(s, clip, lines, refs = [], transition = null) {
  const [who, spoken, translation] = lines[clip],
    p = s.people[who],
    e = p.feelings
  const low =
    e.sadness > 28 ||
    e.comfort < 32 ||
    clip.endsWith('Care') ||
    ['i1', 'i2', 'kConflict', 'bSad', 'kSad', 'kWait', 'bWait', 'j2', 'k2'].includes(clip) ||
    e.anger > 12 ||
    e.disappointment > 18
  const tender = e.embarrassment > 28 || e.affection > 38 || /Love|^l[123]|^m2|^g[23]/.test(clip)
  const emotion = low
    ? 'concern'
    : tender
      ? 'tender'
      : e.playfulness + e.curiosity / 5 > 73
        ? 'playful'
        : 'calm'
  return {
    character: who,
    spoken,
    translation,
    clip,
    emotion,
    state: { ...e },
    intensity: low ? 0.8 : tender ? 0.67 : Math.max(0.22, (e.happiness + e.confidence * 0.13) / 115),
    expression: low ? 'brow lift' : tender ? 'soft smile' : 'relaxed',
    gaze: low || tender ? 'away then Lingesh' : 'Lingesh',
    gesture: low ? 'still' : tender ? 'nod' : 'open hand',
    animation: low ? 'listen' : 'speak',
    voice: { rate: low ? 0.93 : tender ? 0.96 : 1 + Math.min(0.06, e.playfulness * 0.0006), tone: emotion },
    memory: refs.map((m) => m.id),
    action: { a2: 'umbrella', a3: 'radio', c2: 'flower', e2: 'tea', h1: 'wheel' }[clip] || 'talk',
    transition,
  }
}
