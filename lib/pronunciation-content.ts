/**
 * The pronunciation course is edited in this file, not through an admin screen.
 *
 * Lesson videos are the teacher, added later as MP4 files in pronunciation-media/.
 * Practice audio is an MP3 in pronunciation-media/, named with the word, such as think.mp3.
 * A sentence recording uses hyphens between the words, such as tom-got-a-hot-coffee-from-the-shop-on-the-corner.mp3.
 * A file with that name is used instead of a generated clip.
 * The same word can appear in more than one lesson. Those lessons share that one MP3.
 * The English transcript is teachingNotes, unless explanationEn is filled in.
 * explanationFr is the French translation of that spoken script.
 * teachingNotes stay available as the recording script until the lesson video is added.
 */
import type { PronunciationSpot, PronunciationSpotPart } from '@/lib/pronunciation-types'
export type PronunciationClipContent = {
  id: string
  /** What the learner sees. Stress can be marked here. */
  label: string
  /** What the practice voice should say, when it differs from the label. */
  spoken?: string
  /** British phonemic transcription, shown beside the spelling. */
  phonetics?: string
  /** The word inside a sentence that those phonetics describe. */
  focus?: string
  /** Syllable stress, such as "o O o O". Shown only after the learner reveals it. */
  stress?: string
  group?: string
  audioFile: string | null
  /** Sentence recordings stay out of the word list and play beside the sentence. */
  listed: boolean
}

export type PronunciationResourceContent = {
  label: string
  href: string
}

export type PronunciationDiagram = 'th' | 'long-vowels' | 'english-r'

export type PronunciationQuizQuestionContent = {
  id: string
  /** What the learner was listening for, shown after they answer. */
  focus: string
  /** Lesson to open again when this pair is missed. */
  reviewLessonId: string
  reviewTitle: string
  /** The sentence on the recording. Hidden until the learner answers, unless the recording is still missing. */
  spoken: string
  /** The word from the sentence. One of the two choices. */
  answer: string
  choices: [string, string]
  audioFile: string
  clipId: string
}

export type PronunciationLessonContent = {
  id: string
  title: string
  explanationEn: string
  explanationFr: string
  teachingNotes: string
  videoFile: string | null
  resources: PronunciationResourceContent[]
  clips: PronunciationClipContent[]
  diagram: PronunciationDiagram | null
  quiz: PronunciationQuizQuestionContent[]
  spots: PronunciationSpot[]
}

export type PronunciationModuleContent = {
  id: string
  title: string
  summary: string
  lessons: PronunciationLessonContent[]
}

function lesson(
  id: string,
  title: string,
  teachingNotes: string,
  practiceClips: PronunciationClipContent[] = [],
  resources: PronunciationResourceContent[] = [],
  diagram: PronunciationDiagram | null = null,
  quiz: PronunciationQuizQuestionContent[] = [],
  spots: PronunciationSpot[] = [],
  explanationFr: string = '',
  videoFile: string | null = null
): PronunciationLessonContent {
  const sentenceClips = clips(
    id,
    spots.map((spot) => ({
      label: spot.parts.map((part) => part.text).join(''),
      group: spot.group,
      audioFile: spot.audioFile,
      listed: false,
    }))
  )
  const quizClips = clips(
    id,
    quiz.map((question) => ({
      label: question.spoken,
      spoken: question.spoken,
      group: 'quiz',
      audioFile: question.audioFile,
      listed: false,
    }))
  )
  return {
    id,
    title,
    explanationEn: '',
    explanationFr,
    teachingNotes,
    videoFile,
    resources,
    clips: [...practiceClips, ...sentenceClips, ...quizClips],
    diagram,
    quiz: quiz.map((question, index) => ({ ...question, clipId: quizClips[index]?.id || '' })),
    spots: spots.map((spot, index) => ({ ...spot, clipId: sentenceClips[index]?.id || '' })),
  }
}

function clips(
  lessonId: string,
  items: Array<{
    label: string
    spoken?: string
    phonetics?: string
    focus?: string
    stress?: string
    group?: string
    audioFile?: string
    listed?: boolean
  }>,
  options?: { audio?: boolean }
): PronunciationClipContent[] {
  const used = new Set<string>()
  return items.map((item) => {
    const base = `${lessonId}-${slug(item.spoken || item.label) || 'clip'}`
    let id = base
    let suffix = 2
    while (used.has(id)) {
      id = `${base}-${suffix}`
      suffix += 1
    }
    used.add(id)
    return {
      id,
      label: item.label,
      spoken: item.spoken,
      phonetics: item.phonetics || phoneticsFor(item.spoken || item.label),
      focus: item.focus,
      stress: item.stress,
      group: item.group,
      audioFile: item.audioFile ?? (options?.audio ? `${id}.mp3` : null),
      listed: item.listed !== false,
    }
  })
}

function slug(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
}

function words(group: string, labels: string[]): Array<{ label: string; group: string }> {
  return labels.map((label) => ({ label, group }))
}

function twoSounds(
  group: string,
  rows: Array<{ label: string; spoken: string; phonetics: string; focus: string }>
): Array<{ label: string; spoken: string; phonetics: string; focus: string; group: string }> {
  return rows.map((row) => ({ ...row, group }))
}

function sameSound(
  group: string,
  sets: Array<{ words: string[]; phonetics: string }>
): Array<{ label: string; spoken: string; phonetics: string; group: string }> {
  return sets.flatMap(({ words: labels, phonetics }, index) =>
    labels.map((label) => ({
      label,
      spoken: label.replace(/['’]/g, ''),
      phonetics,
      group: `sets:${group}|${index}`,
    }))
  )
}

function marked(text: string): PronunciationSpotPart[] {
  const parts: PronunciationSpotPart[] = []
  const pattern = /\{([^{}]+)\}/g
  let last = 0
  let match = pattern.exec(text)
  while (match) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) })
    parts.push({ text: match[1], mark: true })
    last = match.index + match[0].length
    match = pattern.exec(text)
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

function sentenceAudioFile(text: string): string {
  const spoken = text.replace(/[{}]/g, '')
  const slugName = spoken
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slugName}.mp3`
}

function spot(group: string, prompt: string, text: string): PronunciationSpot {
  return { group, prompt, parts: marked(text), audioFile: sentenceAudioFile(text), clipId: '' }
}

/** Southern British English, the same accent as the IPA chart. Non-rhotic: no R after a vowel. */
const wordPhonetics: Record<string, string> = {
  ship: '/ʃɪp/',
  big: '/bɪg/',
  milk: '/mɪlk/',
  dinner: '/ˈdɪnə/',
  sheep: '/ʃiːp/',
  sit: '/sɪt/',
  bit: '/bɪt/',
  set: '/set/',
  men: '/men/',
  man: '/mæn/',
  cap: '/kæp/',
  bag: '/bæg/',
  bug: '/bʌg/',
  cut: '/kʌt/',
  cot: '/kɒt/',
  lock: '/lɒk/',
  not: '/nɒt/',
  nut: '/nʌt/',
  stock: '/stɒk/',
  stuck: '/stʌk/',
  putt: '/pʌt/',
  look: '/lʊk/',
  seat: '/siːt/',
  full: '/fʊl/',
  fool: '/fuːl/',
  pull: '/pʊl/',
  pool: '/puːl/',
  fit: '/fɪt/',
  feet: '/fiːt/',
  hit: '/hɪt/',
  heat: '/hiːt/',
  chip: '/tʃɪp/',
  cart: '/kɑːt/',
  pack: '/pæk/',
  park: '/pɑːk/',
  match: '/mætʃ/',
  march: '/mɑːtʃ/',
  caught: '/kɔːt/',
  pot: '/pɒt/',
  port: '/pɔːt/',
  shot: '/ʃɒt/',
  short: '/ʃɔːt/',
  stalk: '/stɔːk/',
  bud: '/bʌd/',
  bun: '/bʌn/',
  burn: '/bɜːn/',
  hut: '/hʌt/',
  hurt: '/hɜːt/',
  gull: '/gʌl/',
  girl: '/gɜːl/',
  cat: '/kæt/',
  hat: '/hæt/',
  bad: '/bæd/',
  family: '/ˈfæmli/',
  travel: '/ˈtrævl/',
  cup: '/kʌp/',
  luck: '/lʌk/',
  much: '/mʌtʃ/',
  monday: '/ˈmʌndeɪ/',
  comfortable: '/ˈkʌmftəbl/',
  about: '/əˈbaʊt/',
  banana: '/bəˈnɑːnə/',
  support: '/səˈpɔːt/',
  teacher: '/ˈtiːtʃə/',
  problem: '/ˈprɒbləm/',
  today: '/təˈdeɪ/',
  element: '/ˈelɪmənt/',
  day: '/deɪ/',
  name: '/neɪm/',
  make: '/meɪk/',
  eight: '/eɪt/',
  time: '/taɪm/',
  five: '/faɪv/',
  sky: '/skaɪ/',
  child: '/tʃaɪld/',
  smile: '/smaɪl/',
  night: '/naɪt/',
  right: '/raɪt/',
  boy: '/bɔɪ/',
  enjoy: '/ɪnˈdʒɔɪ/',
  choice: '/tʃɔɪs/',
  coin: '/kɔɪn/',
  joy: '/dʒɔɪ/',
  oil: '/ɔɪl/',
  go: '/gəʊ/',
  home: '/həʊm/',
  phone: '/fəʊn/',
  open: '/ˈəʊpən/',
  house: '/haʊs/',
  now: '/naʊ/',
  cloud: '/klaʊd/',
  towel: '/ˈtaʊəl/',
  round: '/raʊnd/',
  mouse: '/maʊs/',
  think: '/θɪŋk/',
  thank: '/θæŋk/',
  three: '/θriː/',
  thursday: '/ˈθɜːzdeɪ/',
  thirty: '/ˈθɜːti/',
  teeth: '/tiːθ/',
  birthday: '/ˈbɜːθdeɪ/',
  something: '/ˈsʌmθɪŋ/',
  this: '/ðɪs/',
  that: '/ðæt/',
  these: '/ðiːz/',
  those: '/ðəʊz/',
  mother: '/ˈmʌðə/',
  brother: '/ˈbrʌðə/',
  weather: '/ˈweðə/',
  together: '/təˈgeðə/',
  hotel: '/həʊˈtel/',
  hospital: '/ˈhɒspɪtl/',
  happy: '/ˈhæpi/',
  hungry: '/ˈhʌŋgri/',
  hello: '/həˈləʊ/',
  behind: '/bɪˈhaɪnd/',
  perhaps: '/pəˈhæps/',
  holiday: '/ˈhɒlədeɪ/',
  hour: '/aʊə/',
  honest: '/ˈɒnɪst/',
  honour: '/ˈɒnə/',
  heir: '/eə/',
  red: '/red/',
  around: '/əˈraʊnd/',
  very: '/ˈveri/',
  correct: '/kəˈrekt/',
  sorry: '/ˈsɒri/',
  friday: '/ˈfraɪdeɪ/',
  water: '/ˈwɔːtə/',
  wine: '/waɪn/',
  window: '/ˈwɪndəʊ/',
  would: '/wʊd/',
  wednesday: '/ˈwenzdeɪ/',
  visit: '/ˈvɪzɪt/',
  village: '/ˈvɪlɪdʒ/',
  vegetable: '/ˈvedʒtəbl/',
  video: '/ˈvɪdiəʊ/',
  available: '/əˈveɪləbl/',
  want: '/wɒnt/',
  like: '/laɪk/',
  desk: '/desk/',
  worked: '/wɜːkt/',
  asked: '/ɑːskt/',
  stopped: '/stɒpt/',
  watched: '/wɒtʃt/',
  washed: '/wɒʃt/',
  laughed: '/lɑːft/',
  missed: '/mɪst/',
  tired: '/ˈtaɪəd/',
  played: '/pleɪd/',
  lived: '/lɪvd/',
  cleaned: '/kliːnd/',
  called: '/kɔːld/',
  opened: '/ˈəʊpənd/',
  enjoyed: '/ɪnˈdʒɔɪd/',
  used: '/juːzd/',
  wanted: '/ˈwɒntɪd/',
  needed: '/ˈniːdɪd/',
  started: '/ˈstɑːtɪd/',
  decided: '/dɪˈsaɪdɪd/',
  waited: '/ˈweɪtɪd/',
  visited: '/ˈvɪzɪtɪd/',
  relaxed: '/rɪˈlækst/',
  worried: '/ˈwʌrid/',
  exhausted: '/ɪɡˈzɔːstɪd/',
  next: '/nekst/',
  world: '/wɜːld/',
  clothes: '/kləʊðz/',
  twenty: '/ˈtwenti/',
  can: '/kæn/',
  cash: '/kæʃ/',
  rise: '/raɪz/',
  pick: '/pɪk/',
  pig: '/pɪɡ/',
  safe: '/seɪf/',
  save: '/seɪv/',
  seed: '/siːd/',
  price: '/praɪs/',
  prize: '/praɪz/',
  play: '/pleɪ/',
  small: '/smɔːl/',
  spring: '/sprɪŋ/',
  help: '/help/',
  hand: '/hænd/',
  friends: '/frendz/',
  thanks: '/θæŋks/',
  texts: '/teksts/',
  months: '/mʌnθs/',
  speak: '/spiːk/',
  school: '/skuːl/',
  stop: '/stɒp/',
  street: '/striːt/',
  strong: '/strɒŋ/',
  six: '/sɪks/',
  cold: '/kəʊld/',
  table: '/ˈteɪbl/',
  important: '/ɪmˈpɔːtənt/',
  information: '/ˌɪnfəˈmeɪʃn/',
  education: '/ˌedʒuˈkeɪʃn/',
  photograph: '/ˈfəʊtəgrɑːf/',
  photographer: '/fəˈtɒgrəfə/',
  'i want to go to the shops.': '/aɪ ˈwɒnt tə ˈgəʊ tə ðə ˈʃɒps/',
  "she's been to london.": '/ʃiːz ˈbiːn tə ˈlʌndən/',
  'would you like a cup of tea?': '/wʊdʒu ˈlaɪk ə ˈkʌp əv ˈtiː/',
  invitation: '/ˌɪnvɪˈteɪʃn/',
  interesting: '/ˈɪntrəstɪŋ/',
  restaurant: '/ˈrestrɒnt/',
  beach: '/biːtʃ/',
  colleague: '/ˈkɒliːg/',
  "colleague's": '/ˈkɒliːgz/',
  throughout: '/θruːˈaʊt/',
  though: '/ðəʊ/',
  through: '/θruː/',
  thought: '/θɔːt/',
  enough: '/ɪˈnʌf/',
  cough: '/kɒf/',
  island: '/ˈaɪlənd/',
  answer: '/ˈɑːnsə/',
  thinking: '/ˈθɪŋkɪŋ/',
  mouth: '/maʊθ/',
  bed: '/bed/',
  ten: '/ten/',
  friend: '/frend/',
  said: '/sed/',
  head: '/hed/',
  apple: '/ˈæpl/',
  black: '/blæk/',
  sandwich: '/ˈsænwɪdʒ/',
  love: '/lʌv/',
  money: '/ˈmʌni/',
  lunch: '/lʌntʃ/',
  country: '/ˈkʌntri/',
  hot: '/hɒt/',
  dog: '/dɒg/',
  coffee: '/ˈkɒfi/',
  shop: '/ʃɒp/',
  book: '/bʊk/',
  good: '/gʊd/',
  put: '/pʊt/',
  foot: '/fʊt/',
  sugar: '/ˈʃʊgə/',
  bet: '/bet/',
  bell: '/bel/',
  beg: '/beg/',
  car: '/kɑː/',
  cheap: '/tʃiːp/',
  cheese: '/tʃiːz/',
  leave: '/liːv/',
  eat: '/iːt/',
  please: '/pliːz/',
  glass: '/glɑːs/',
  heart: '/hɑːt/',
  after: '/ˈɑːftə/',
  start: '/stɑːt/',
  talk: '/tɔːk/',
  daughter: '/ˈdɔːtə/',
  walk: '/wɔːk/',
  door: '/dɔː/',
  nurse: '/nɜːs/',
  early: '/ˈɜːli/',
  bird: '/bɜːd/',
  learn: '/lɜːn/',
  food: '/fuːd/',
  blue: '/bluː/',
  two: '/tuː/',
  fruit: '/fruːt/',
  afternoon: '/ˌɑːftəˈnuːn/',
  cake: '/keɪk/',
  chocolate: '/ˈtʃɒklət/',
  tough: '/tʌf/',
  bought: '/bɔːt/',
  my: '/maɪ/',
  rain: '/reɪn/',
  great: '/greɪt/',
  boat: '/bəʊt/',
  although: '/ɔːlˈðəʊ/',
  near: '/nɪə/',
  hair: '/heə/',
  share: '/ʃeə/',
  pear: '/peə/',
  where: '/weə/',
  tour: '/tʊə/',
  pure: '/pjʊə/',
  during: '/ˈdjʊərɪŋ/',
  rural: '/ˈrʊərəl/',
  late: '/leɪt/',
  let: '/let/',
  pain: '/peɪn/',
  pen: '/pen/',
  wait: '/weɪt/',
  wet: '/wet/',
  light: '/laɪt/',
  white: '/waɪt/',
  rice: '/raɪs/',
  race: '/reɪs/',
  buy: '/baɪ/',
  toy: '/tɔɪ/',
  tie: '/taɪ/',
  no: '/nəʊ/',
  load: '/ləʊd/',
  loud: '/laʊd/',
  tone: '/təʊn/',
  town: '/taʊn/',
  here: '/hɪə/',
  beer: '/bɪə/',
  year: '/jɪə/',
  cheer: '/tʃɪə/',
  bear: '/beə/',
  fear: '/fɪə/',
  fair: '/feə/',
  tore: '/tɔː/',
  poor: '/pʊə/',
  paw: '/pɔː/',
  sure: '/ʃʊə/',
  shore: '/ʃɔː/',
}

function phoneticsFor(text: string): string | undefined {
  const key = text.trim().toLowerCase().replace(/[’']/g, "'")
  return wordPhonetics[key]
}

export type IpaExample = {
  sound: string
  example: string
  phonetics: string
}

export const ipaChart: {
  vowels: IpaExample[]
  diphthongs: IpaExample[]
  consonants: IpaExample[][]
} = {
  vowels: [
    { sound: '/iː/', example: 'eat', phonetics: '/iːt/' },
    { sound: '/ɪ/', example: 'sit', phonetics: '/sɪt/' },
    { sound: '/e/', example: 'bed', phonetics: '/bed/' },
    { sound: '/æ/', example: 'cat', phonetics: '/kæt/' },
    { sound: '/ɑː/', example: 'car', phonetics: '/kɑː/' },
    { sound: '/ɒ/', example: 'hot', phonetics: '/hɒt/' },
    { sound: '/ɔː/', example: 'saw', phonetics: '/sɔː/' },
    { sound: '/ʊ/', example: 'put', phonetics: '/pʊt/' },
    { sound: '/uː/', example: 'food', phonetics: '/fuːd/' },
    { sound: '/ʌ/', example: 'cup', phonetics: '/kʌp/' },
    { sound: '/ɜː/', example: 'bird', phonetics: '/bɜːd/' },
    { sound: '/ə/', example: 'about', phonetics: '/əˈbaʊt/' },
  ],
  diphthongs: [
    { sound: '/eɪ/', example: 'day', phonetics: '/deɪ/' },
    { sound: '/aɪ/', example: 'time', phonetics: '/taɪm/' },
    { sound: '/ɔɪ/', example: 'boy', phonetics: '/bɔɪ/' },
    { sound: '/əʊ/', example: 'go', phonetics: '/gəʊ/' },
    { sound: '/aʊ/', example: 'now', phonetics: '/naʊ/' },
    { sound: '/ɪə/', example: 'near', phonetics: '/nɪə/' },
    { sound: '/eə/', example: 'hair', phonetics: '/heə/' },
    { sound: '/ʊə/', example: 'pure', phonetics: '/pjʊə/' },
  ],
  consonants: [
    [
      { sound: '/p/', example: 'pen', phonetics: '/pen/' },
      { sound: '/b/', example: 'bag', phonetics: '/bæg/' },
      { sound: '/t/', example: 'tea', phonetics: '/tiː/' },
      { sound: '/d/', example: 'dog', phonetics: '/dɒg/' },
      { sound: '/k/', example: 'key', phonetics: '/kiː/' },
      { sound: '/g/', example: 'get', phonetics: '/get/' },
      { sound: '/tʃ/', example: 'cheese', phonetics: '/tʃiːz/' },
      { sound: '/dʒ/', example: 'job', phonetics: '/dʒɒb/' },
    ],
    [
      { sound: '/f/', example: 'fish', phonetics: '/fɪʃ/' },
      { sound: '/v/', example: 'very', phonetics: '/ˈveri/' },
      { sound: '/θ/', example: 'think', phonetics: '/θɪŋk/' },
      { sound: '/ð/', example: 'this', phonetics: '/ðɪs/' },
      { sound: '/s/', example: 'see', phonetics: '/siː/' },
      { sound: '/z/', example: 'zoo', phonetics: '/zuː/' },
      { sound: '/ʃ/', example: 'she', phonetics: '/ʃiː/' },
      { sound: '/ʒ/', example: 'vision', phonetics: '/ˈvɪʒən/' },
    ],
    [
      { sound: '/h/', example: 'house', phonetics: '/haʊs/' },
      { sound: '/m/', example: 'man', phonetics: '/mæn/' },
      { sound: '/n/', example: 'no', phonetics: '/nəʊ/' },
      { sound: '/ŋ/', example: 'sing', phonetics: '/sɪŋ/' },
      { sound: '/l/', example: 'leg', phonetics: '/leg/' },
      { sound: '/ɹ/', example: 'red', phonetics: '/ɹed/' },
      { sound: '/w/', example: 'wet', phonetics: '/wet/' },
      { sound: '/j/', example: 'yes', phonetics: '/jes/' },
    ],
  ],
}

function ipaExampleClips(): PronunciationClipContent[] {
  const rows = [
    ...ipaChart.vowels.map((row) => ({ ...row, group: 'Vowels' })),
    ...ipaChart.diphthongs.map((row) => ({ ...row, group: 'Diphthongs' })),
    ...ipaChart.consonants.flat().map((row) => ({ ...row, group: 'Consonants' })),
  ]
  return clips(
    'welcome-ipa',
    rows.map((row) => ({
      label: row.example,
      group: row.group,
    }))
  )
}

const minimalPairQuiz: PronunciationQuizQuestionContent[] = [
  sentenceQuestion('sheep-ship', 'Short /ɪ/ or long /iː/', 'vowels-ae-uh', '2.2 Long vowel sounds', 'We saw a sheep from the window.', 'sheep', ['ship', 'sheep']),
  sentenceQuestion('cup-cap', '/æ/ or /ʌ/', 'vowels-length', '2.1 Short vowel sounds', 'Can I borrow a cup?', 'cup', ['cap', 'cup']),
  sentenceQuestion('bug-bag', '/æ/ or /ʌ/', 'vowels-length', '2.1 Short vowel sounds', "There's a bug on the floor.", 'bug', ['bag', 'bug']),
  sentenceQuestion('man-men', '/e/ or /æ/', 'vowels-length', '2.1 Short vowel sounds', 'I spoke to the man.', 'man', ['men', 'man']),
  sentenceQuestion('match-march', '/æ/ or /ɑː/', 'vowels-ae-uh', '2.2 Long vowel sounds', 'The match is on Saturday.', 'match', ['march', 'match']),
  sentenceQuestion('tone-town', '/əʊ/ or /aʊ/', 'vowels-diphthongs', '2.4 Diphthongs', "I don't like the tone.", 'tone', ['town', 'tone']),
  sentenceQuestion('short-shot', '/ɒ/ or /ɔː/', 'vowels-ae-uh', '2.2 Long vowel sounds', 'The film was short.', 'short', ['shot', 'short']),
  sentenceQuestion('girls-gulls', '/ʌ/ or /ɜː/', 'vowels-ae-uh', '2.2 Long vowel sounds', 'We saw several girls on the beach.', 'girls', ['gulls', 'girls']),
  sentenceQuestion('bear-beer', '/ɪə/ or /eə/', 'vowels-diphthongs', '2.4 Diphthongs', 'Can you see the bear?', 'bear', ['beer', 'bear']),
  sentenceQuestion('think-sink', 'TH /θ/ or S', 'consonants-th', '3.1 The TH sounds /θ/ and /ð/', 'She started to think.', 'think', ['think', 'sink']),
  sentenceQuestion('thirty-thirteen', 'TH /θ/ or T', 'consonants-th', '3.1 The TH sounds /θ/ and /ð/', "That's thirty pounds, please.", 'thirty', ['thirty', 'thirteen']),
  sentenceQuestion('mouse-mouth', 'TH /θ/ or S', 'consonants-th', '3.1 The TH sounds /θ/ and /ð/', 'Can you see the mouse?', 'mouse', ['mouse', 'mouth']),
  sentenceQuestion('three-tree', 'TH /θ/ or T', 'consonants-th', '3.1 The TH sounds /θ/ and /ð/', 'She drew a three.', 'three', ['tree', 'three']),
  sentenceQuestion('air-hair', 'H, or no H', 'consonants-h', '3.2 The H sound /h/', 'The air feels dry.', 'air', ['hair', 'air']),
  sentenceQuestion('price-prize', 'Final /s/ or /z/', 'consonants-final', '3.5 Final consonants and consonant clusters', "What's the price?", 'price', ['prize', 'price']),
]

function sentenceQuestion(
  id: string,
  focus: string,
  reviewLessonId: string,
  reviewTitle: string,
  spoken: string,
  answer: string,
  choices: [string, string]
): PronunciationQuizQuestionContent {
  return {
    id,
    focus,
    reviewLessonId,
    reviewTitle,
    spoken,
    answer,
    choices,
    audioFile: sentenceAudioFile(spoken),
    clipId: '',
  }
}

export const pronunciationCourse = {
  id: 'pronunciation-course',
  title: 'English Pronunciation for French Speakers',
  titleFr: 'Prononciation de l’anglais pour les francophones',
  summary: [
    'This is a self-paced pronunciation course for French-speaking adults.',
    'The course will take you about two hours, including time to practise and repeat.',
    'You can leave at any time and come back later. Your progress is saved.',
    'You will receive a certificate of completion from Brizzle English School at the end of the course.',
  ].join('\n'),
  summaryFr: [
    'C’est un cours de prononciation en autonomie pour les adultes francophones.',
    'Le cours dure environ deux heures, avec le temps de vous entraîner et de répéter.',
    'Vous pouvez vous arrêter quand vous voulez et revenir plus tard. Votre progression est enregistrée.',
    'À la fin du cours, vous recevrez une attestation de fin de cours de Brizzle English School.',
  ].join('\n'),
  modules: [
    {
      id: 'welcome',
      title: 'About this course',
      summary: 'About X minutes.',
      lessons: [
        lesson(
          'welcome-course',
          '1.1 Welcome to the course',
          [
            'Hello, and welcome to "English Pronunciation for French Speakers". My name is Georgina and I am the founder of Brizzle English School. I am a CELTA-qualified teacher of English to speakers of other languages (TESOL), with almost 20 years\' experience teaching students of all ages and levels in Australia, in England, and now in France.',
            '',
            'This is a pronunciation course for French-speaking adults. This self-paced course will probably take you around two hours, including time to practise and repeat the words and phrases, but you can go at your own pace. Take a break whenever you need to, and come back later. Your progress will be saved. At the end of the course, you will receive a certificate of completion from Brizzle English School.',
            '',
            'Throughout this course, you will watch a series of videos in which I will explain different pronunciation points. I speak British English with an accent from the south of England, so that is the model we will be using. Obviously there are many other accents, both within the UK and in other English-speaking countries, and I\'m certainly not suggesting that one particular accent is "better" or "more correct" than another, but hey, this is my accent so this is the one I\'m going to use!',
            '',
            'Another important point is that I\'m not suggesting you try to erase your French accent. It is part of you, part of your identity, and in my opinion you shouldn\'t want to hide that. Plus, did you know that Babbel recently conducted a study of over 15 thousand people in nine different countries, and the French accent was voted the most charming accent in the world? So the aim of this course is not to learn to speak like the King of England! But simply to feel more at ease speaking in clear, confident English. Like I always say to my students, we need to focus on communication and not perfection.',
            '',
            'I hope you\'re feeling motivated and ready to start. In the next video, I\'ll explain how to get the best out of this course.',
          ].join('\n'),
          [],
          [],
          null,
          [],
          [],
          [
            'Bonjour, et bienvenue dans « Prononciation de l\'anglais pour les francophones ». Je m\'appelle Georgina et je suis la fondatrice de Brizzle English School. Je suis professeure d\'anglais diplômée du CELTA (TESOL), avec près de 20 ans d\'expérience auprès d\'élèves de tous âges et de tous niveaux, en Australie, en Angleterre, et maintenant en France.',
            '',
            'Ceci est un cours de prononciation destiné aux adultes francophones. Ce cours à votre rythme vous prendra probablement environ deux heures, en comptant le temps de vous exercer et de répéter les mots et les phrases, mais vous pouvez avancer à votre propre rythme. Faites une pause dès que vous en avez besoin, puis revenez plus tard. Votre progression sera enregistrée. À la fin du cours, vous recevrez un certificat de fin de formation délivré par Brizzle English School.',
            '',
            'Tout au long de ce cours, vous regarderez une série de vidéos dans lesquelles j\'expliquerai différents points de prononciation. Je parle l\'anglais britannique, avec un accent du sud de l\'Angleterre, et c\'est donc le modèle que nous utiliserons. Il existe bien sûr beaucoup d\'autres accents, au Royaume-Uni comme dans d\'autres pays anglophones, et je ne suggère certainement pas qu\'un accent soit « meilleur » ou « plus correct » qu\'un autre. Mais bon, c\'est mon accent, alors c\'est celui-là que je vais utiliser !',
            '',
            'Autre point important : je ne vous suggère pas d\'essayer d\'effacer votre accent français. Il fait partie de vous, de votre identité, et à mon avis, vous ne devriez pas vouloir le cacher. Et puis, saviez-vous que Babbel a récemment mené une étude auprès de plus de 15 000 personnes dans neuf pays différents, et que l\'accent français a été élu l\'accent le plus charmant du monde ? Le but de ce cours n\'est donc pas d\'apprendre à parler comme le roi d\'Angleterre ! Mais simplement de vous sentir plus à l\'aise pour parler un anglais clair et assuré. Comme je le dis toujours à mes élèves, nous devons nous concentrer sur la communication, et non sur la perfection.',
            '',
            'J\'espère que vous vous sentez motivé et prêt à commencer. Dans la prochaine vidéo, j\'expliquerai comment tirer le meilleur parti de ce cours.',
          ].join('\n'),
          'video-1.1.mp4'
        ),
        lesson(
          'welcome-how-to',
          '1.2 How to use this course',
          [
            'Welcome back. In this video, I am going to explain the outline of this course and give you some advice about how to approach it. Each lesson has a video, like this one, which you can play as many times as you want and pause at any time. Under the video there is a transcript; you can read it in English or in French, or you can hide it. My advice would be to listen to each video first with the transcript hidden; this trains your listening skills. Then, read the English transcript while listening to the video for a second time. This way you can see the words at the same time as they are spoken to check that you have understood everything correctly. If there is something you still don\'t understand, you can refer to the French transcript - or the French translation - as a last resort.',
            '',
            'I suggest that you move through this course in order. Section 1 introduces the course. Section 2 covers English vowel sounds. Section 3 covers English consonant sounds. Section 4 covers word stress and sentence stress. Section 5 covers specific vocabulary that may be challenging for French speakers. And finally, section 6 brings everything that you have learned together and includes your final quiz.',
            '',
            'You can always go back to the main course page and check your progress by clicking the "All lessons" button above the title. And you can use the search bar at the top to find specific sounds or words within the course.',
            '',
            'In some lessons you will also see a drawing of a mouth, like the example below. These images show the position that your mouth, lips and tongue should be in to make different sounds. Further down the page, most lessons have a section called "Listen and repeat". Usually this will be a list of words or phrases to help you practise a certain sound. Below you can see an example of an audio clip. First, you should try reading the word or sentence aloud by yourself, before you play it, because this will show what your pronunciation habit currently is. Then, you should listen to the recording and compare what you hear with what you said. Repeat the word or sentence again. You can replay the audio clip as many times as you need, and there is a speed control: normal speed, and a slightly slower speed.',
            '',
            'As I mentioned in the previous video, at the end of this course you will receive a certificate of completion. In order to receive this certificate, you need to watch all the videos and listen to all the audio clips in all the lessons. When you have played a recording, a tick will appear beside it to help you keep track of your progress. At the end of the course, there is a short listening quiz, and you also need to complete this before receiving the certificate.',
            '',
            'The most useful things that you can do during this course are to listen carefully and to practise regularly. A little practice often will help a lot more than rushing through the lessons. When a sound feels awkward or challenging, stay with it. You\'ll need more practice in some lessons than in others.',
          ].join('\n'),
          clips('welcome-how-to', [{ label: 'think', audioFile: 'think.mp3' }]),
          [],
          'th',
          [],
          [],
          [
            'Rebonjour. Dans cette vidéo, je vais vous expliquer le plan de ce cours et vous donner quelques conseils pour l\'aborder. Chaque leçon comporte une vidéo, comme celle-ci, que vous pouvez regarder autant de fois que vous le souhaitez et mettre en pause à tout moment. Sous la vidéo se trouve une transcription : vous pouvez la lire en anglais ou en français, ou la masquer. Je vous conseille d\'écouter d\'abord chaque vidéo avec la transcription masquée ; cela entraîne votre compréhension orale. Ensuite, lisez la transcription anglaise tout en écoutant la vidéo une deuxième fois. Ainsi, vous voyez les mots en même temps qu\'ils sont prononcés, afin de vérifier que vous avez bien tout compris. S\'il reste quelque chose que vous ne comprenez pas, vous pouvez vous reporter à la transcription française — ou à la traduction française — en dernier recours.',
            '',
            'Je vous suggère de suivre ce cours dans l\'ordre. La section 1 présente le cours. La section 2 porte sur les voyelles anglaises. La section 3 porte sur les consonnes anglaises. La section 4 porte sur l\'accent des mots et l\'accent de la phrase. La section 5 porte sur du vocabulaire précis qui peut être difficile pour les francophones. Et enfin, la section 6 rassemble tout ce que vous avez appris et comprend votre quiz final.',
            '',
            'Vous pouvez toujours revenir à la page principale du cours et vérifier votre progression en cliquant sur le bouton « All lessons », au-dessus du titre. Et vous pouvez utiliser la barre de recherche en haut de la page pour trouver des sons ou des mots précis dans le cours.',
            '',
            'Dans certaines leçons, vous verrez aussi un dessin de la bouche, comme l\'exemple ci-dessous. Ces images montrent la position de la bouche, des lèvres et de la langue pour produire différents sons. Plus bas sur la page, la plupart des leçons ont une section intitulée « Listen and repeat ». Il s\'agit en général d\'une liste de mots ou de phrases pour vous aider à vous exercer sur un son précis. Vous pouvez voir ci-dessous l\'exemple d\'un extrait audio. D\'abord, essayez de lire le mot ou la phrase à voix haute, seul, avant de lancer la lecture, car cela montre quelle est votre habitude de prononciation actuelle. Ensuite, écoutez l\'enregistrement et comparez ce que vous entendez avec ce que vous avez dit. Répétez le mot ou la phrase. Vous pouvez réécouter l\'extrait audio autant de fois que nécessaire, et il y a un réglage de vitesse : la vitesse normale, et une vitesse un peu plus lente.',
            '',
            'Comme je l\'ai dit dans la vidéo précédente, à la fin de ce cours vous recevrez un certificat de fin de formation. Pour recevoir ce certificat, vous devez regarder toutes les vidéos et écouter tous les extraits audio de toutes les leçons. Lorsque vous avez écouté un enregistrement, une coche apparaît à côté pour vous aider à suivre votre progression. À la fin du cours, il y a un court quiz d\'écoute, et vous devez aussi le terminer avant de recevoir le certificat.',
            '',
            'Les choses les plus utiles que vous puissiez faire pendant ce cours sont d\'écouter attentivement et de vous exercer régulièrement. Un peu de pratique, souvent, vous aidera bien plus que de parcourir les leçons trop vite. Lorsqu\'un son vous semble gênant ou difficile, restez dessus. Vous aurez besoin de plus de pratique dans certaines leçons que dans d\'autres.',
          ].join('\n'),
          'video-1.2.mp4'
        ),
        lesson(
          'welcome-ipa',
          '1.3 International Phonetic Alphabet (IPA)',
          [
            'English is not a phonetic language. That means that, unfortunately, you cannot always look at a word and know how it\'s pronounced based on its spelling. English words are often written differently from the way they\'re pronounced because the spelling was fixed centuries ago, but the pronunciation has kept changing. One letter can stand for several sounds, and two or three letters can stand for one sound.',
            '',
            'The good news is that there is a solution to this problem! The International Phonetic Alphabet, also called the "IPA", is a very helpful tool when studying English pronunciation. You do not need to memorise it, but I will refer to it during this course so it\'s a great idea to familiarise yourself with it. You can download a copy of the IPA chart below, and it\'s also displayed in this lesson so you can listen to all the audio clips.',
            '',
            'Remember you need to listen to all the audio clips throughout this course before your completion certificate will be issued. You should see green ticks next to all the audio clips.',
            '',
            'Each sound on the IPA chart includes an English word as an example, with the phonetics beside it and an audio clip. For example, for the first sound on the chart /iː/ you can see the symbol, which actually looks like the letter i followed by a colon. With the word "eat" written as we spell it, then written as it\'s pronounced phonetically, and finally the audio clip of the word. You\'ll notice that there are slanted lines, forward slashes, around the symbols. This is the usual way to mark a sound, as opposed to a letter.',
            '',
            'There are three sections on this IPA chart: vowels, diphthongs and consonants. A vowel is a single sound you can hold. When you see two dots after a symbol, it means it\'s a long sound, such as the /iː/ in "eat" or the /ɑː/ in "car".',
            '',
            'A diphthong is a vowel that moves from one shape to another inside the same syllable. For example, the vowel sound in "day" sounds like /eɪ/, moving from one vowel to another inside the same sound.',
            '',
            'The third section of the IPA chart is the consonants.',
            '',
            'In all words that have more than one syllable, the small mark, like an apostrophe, shows the strongest syllable. For example, in the word "about" the second syllable is the strongest, but in the word "vision" the first syllable is stressed.',
            '',
            'Come back to this chart whenever a symbol appears later in the course. As I said before, you don\'t need to memorise it. You will just need to reference it from time to time.',
          ].join('\n'),
          ipaExampleClips(),
          [
            {
              label: 'International Phonetic Alphabet',
              href: '/pronunciation/international-phonetic-alphabet.pdf',
            },
          ],
          null,
          [],
          [],
          [
            'L\'anglais n\'est pas une langue phonétique. Cela signifie que, malheureusement, vous ne pouvez pas toujours regarder un mot et savoir comment il se prononce d\'après son orthographe. Les mots anglais sont souvent écrits différemment de la façon dont ils se prononcent, parce que l\'orthographe a été fixée il y a des siècles, mais la prononciation n\'a cessé de changer. Une lettre peut représenter plusieurs sons, et deux ou trois lettres peuvent représenter un seul son.',
            '',
            'La bonne nouvelle, c\'est qu\'il existe une solution à ce problème ! L\'alphabet phonétique international, aussi appelé « IPA », est un outil très utile pour étudier la prononciation anglaise. Vous n\'avez pas besoin de le mémoriser, mais j\'y ferai référence pendant ce cours, donc c\'est une très bonne idée de vous familiariser avec lui. Vous pouvez télécharger une copie du tableau de l\'IPA ci-dessous, et il est aussi affiché dans cette leçon afin que vous puissiez écouter tous les extraits audio.',
            '',
            'N\'oubliez pas que vous devez écouter tous les extraits audio de ce cours avant que votre certificat de fin de formation ne soit délivré. Vous devriez voir des coches vertes à côté de tous les extraits audio.',
            '',
            'Chaque son du tableau de l\'IPA comprend un mot anglais en exemple, avec la phonétique à côté et un extrait audio. Par exemple, pour le premier son du tableau, /iː/, vous voyez le symbole, qui ressemble en fait à la lettre i suivie de deux-points. Avec le mot « eat », écrit comme on l\'orthographie, puis écrit comme il se prononce phonétiquement, et enfin l\'extrait audio du mot. Vous remarquerez qu\'il y a des lignes obliques, des barres obliques, autour des symboles. C\'est la façon habituelle d\'indiquer un son, par opposition à une lettre.',
            '',
            'Ce tableau de l\'IPA comporte trois sections : les voyelles, les diphtongues et les consonnes. Une voyelle est un son unique que vous pouvez tenir. Lorsque vous voyez deux points après un symbole, cela signifie que c\'est un son long, comme le /iː/ de « eat » ou le /ɑː/ de « car ».',
            '',
            'Une diphtongue est une voyelle qui passe d\'une forme à une autre à l\'intérieur de la même syllabe. Par exemple, le son vocalique de « day » se prononce /eɪ/, en passant d\'une voyelle à une autre à l\'intérieur du même son.',
            '',
            'La troisième section du tableau de l\'IPA, ce sont les consonnes.',
            '',
            'Dans tous les mots qui ont plus d\'une syllabe, le petit signe, comme une apostrophe, indique la syllabe la plus forte. Par exemple, dans le mot « about », c\'est la deuxième syllabe qui est la plus forte, mais dans le mot « vision », c\'est la première syllabe qui est accentuée.',
            '',
            'Revenez à ce tableau chaque fois qu\'un symbole apparaît plus tard dans le cours. Comme je l\'ai déjà dit, vous n\'avez pas besoin de le mémoriser. Vous aurez simplement besoin de vous y reporter de temps en temps.',
          ].join('\n'),
          'video-1.3.mp4'
        ),
        lesson(
          'understanding-different',
          '1.4 Challenges with English pronunciation for French speakers',
          [
            'Although English and French words use the same alphabet, the two languages are full of different sounds. When you are practising your English pronunciation and a sound feels strange in your mouth, it is usually because the French language has never required you to make this sound. This feeling of awkwardness is useful, as it tells you that the sound is new to you and needs some training.',
            '',
            'For example, the famous "th" sound does not exist in French, so French speakers often pronounce "thinking" as "sinking" and "mouth" as "mouse". "H" is another tricky consonant. In French, the letter "h" is a spelling detail that is not pronounced, but in English "h" is a real sound. French speakers tend to drop this "h" as they would in French, so "house" and "hotel" become more like "ouse" and "otel". Sometimes, to compensate for this, an "h" is even added where it doesn\'t belong!',
            '',
            'Another challenge is that in French, final consonants are not usually pronounced, but in English they are. The same base word can end in several different sounds, for example "bed", "bet", "bell" and "beg". If a French speaker drops the final consonant, all the words sound the same and the listener has no way to know which word was meant.',
            '',
            'The vowel sounds in English are also different. Unfortunately, you cannot rely on the spelling of the word to know the pronunciation. For example, listen to the letter "A" in "cat", in "car", and in "cake". "Cat", "car", "cake". It\'s the same one letter, but three different vowel sounds.',
            '',
            'English also has diphthongs, vowels that move while you are still inside one syllable. For example, the word "go" is only spelt with one vowel, the "o", but the vowel sound moves from one vowel to another.',
            '',
            'So, we can already see that we can\'t usually rely on English spelling for the pronunciation of a word. Some letters are written but not said at all. Think about the words "Wednesday" and "chocolate". They\'re not pronounced at all how they are written. Some combinations of letters, like OUGH, have several different pronunciation options. For example, "tough", "though", "bought" and "cough". So you have to learn the pronunciation when you learn each word. You can\'t, unfortunately, learn a rule that covers every case.',
            '',
            'If you have been saying English words with French habits, that is completely understandable. Your mouth is using the rules it already knows, and those rules are good rules for speaking French, but you need to retrain your mouth to pronounce English words more clearly.',
            '',
            'This course will explain all the common English pronunciation mistakes made by French speakers, and give you plenty of opportunity to practise these challenging sounds.',
            '',
            'In section 2 we are going to study English vowel sounds. Then in section 3 we\'ll move on to consonants. Are you ready? Let\'s begin!',
          ].join('\n'),
          clips('understanding-different', [
            { label: 'thinking', phonetics: '/ˈθɪŋkɪŋ/', group: 'The TH sound' },
            { label: 'mouth', phonetics: '/maʊθ/', group: 'The TH sound' },
            { label: 'house', phonetics: '/haʊs/', group: 'The H sound' },
            { label: 'hotel', phonetics: '/həʊˈtel/', group: 'The H sound' },
            { label: 'bed', phonetics: '/bed/', group: 'Final consonants' },
            { label: 'bet', phonetics: '/bet/', group: 'Final consonants' },
            { label: 'bell', phonetics: '/bel/', group: 'Final consonants' },
            { label: 'beg', phonetics: '/beg/', group: 'Final consonants' },
            { label: 'cat', phonetics: '/kæt/', group: 'Vowel sounds' },
            { label: 'car', phonetics: '/kɑː/', group: 'Vowel sounds' },
            { label: 'cake', phonetics: '/keɪk/', group: 'Vowel sounds' },
            { label: 'go', phonetics: '/gəʊ/', group: 'Vowel sounds' },
            { label: 'Wednesday', phonetics: '/ˈwenzdeɪ/', group: 'Silent letters' },
            { label: 'chocolate', phonetics: '/ˈtʃɒklət/', group: 'Silent letters' },
            { label: 'tough', phonetics: '/tʌf/', group: 'OUGH' },
            { label: 'though', phonetics: '/ðəʊ/', group: 'OUGH' },
            { label: 'bought', phonetics: '/bɔːt/', group: 'OUGH' },
            { label: 'cough', phonetics: '/kɒf/', group: 'OUGH' },
          ]),
          [],
          null,
          [],
          [],
          [
            'Bien que les mots anglais et les mots français utilisent le même alphabet, les deux langues sont pleines de sons différents. Lorsque vous vous exercez à la prononciation anglaise et qu\'un son vous semble étrange dans la bouche, c\'est en général parce que le français ne vous a jamais demandé de produire ce son. Ce sentiment de gêne est utile, car il vous indique que le son est nouveau pour vous et qu\'il a besoin d\'un peu d\'entraînement.',
            '',
            'Par exemple, le fameux son « th » n\'existe pas en français, donc les francophones prononcent souvent « thinking » comme « sinking » et « mouth » comme « mouse ». Le « h » est une autre consonne difficile. En français, la lettre « h » est un détail d\'orthographe qui ne se prononce pas, mais en anglais le « h » est un vrai son. Les francophones ont tendance à laisser tomber ce « h », comme ils le feraient en français, si bien que « house » et « hotel » deviennent plutôt « ouse » et « otel ». Parfois, pour compenser, un « h » est même ajouté là où il n\'a pas sa place !',
            '',
            'Une autre difficulté, c\'est qu\'en français les consonnes finales ne se prononcent généralement pas, alors qu\'en anglais elles se prononcent. Le même radical peut se terminer par plusieurs sons différents, par exemple « bed », « bet », « bell » et « beg ». Si un francophone laisse tomber la consonne finale, tous ces mots sonnent pareil, et l\'auditeur n\'a aucun moyen de savoir quel mot était visé.',
            '',
            'Les voyelles de l\'anglais sont elles aussi différentes. Malheureusement, vous ne pouvez pas vous fier à l\'orthographe du mot pour connaître la prononciation. Par exemple, écoutez la lettre « A » dans « cat », dans « car » et dans « cake ». « Cat », « car », « cake ». C\'est la même lettre, mais trois voyelles différentes.',
            '',
            'L\'anglais a aussi des diphtongues, des voyelles qui bougent alors que vous êtes encore dans la même syllabe. Par exemple, le mot « go » ne s\'écrit qu\'avec une voyelle, le « o », mais le son vocalique passe d\'une voyelle à une autre.',
            '',
            'Nous pouvons donc déjà voir que nous ne pouvons généralement pas nous fier à l\'orthographe anglaise pour la prononciation d\'un mot. Certaines lettres sont écrites, mais ne se disent pas du tout. Pensez aux mots « Wednesday » et « chocolate ». Ils ne se prononcent pas du tout comme ils s\'écrivent. Certaines combinaisons de lettres, comme OUGH, ont plusieurs prononciations possibles. Par exemple, « tough », « though », « bought » et « cough ». Vous devez donc apprendre la prononciation en même temps que chaque mot. Vous ne pouvez malheureusement pas apprendre une règle qui couvre tous les cas.',
            '',
            'Si vous avez prononcé des mots anglais avec des habitudes françaises, c\'est tout à fait compréhensible. Votre bouche utilise les règles qu\'elle connaît déjà, et ces règles sont de bonnes règles pour parler français, mais vous devez rééduquer votre bouche pour prononcer les mots anglais plus clairement.',
            '',
            'Ce cours expliquera toutes les erreurs de prononciation anglaise courantes chez les francophones, et vous donnera beaucoup d\'occasions de vous exercer sur ces sons difficiles.',
            '',
            'Dans la section 2, nous allons étudier les voyelles anglaises. Puis, dans la section 3, nous passerons aux consonnes. Vous êtes prêt ? Commençons !',
          ].join('\n'),
          'video-1.4.mp4'
        ),
      ],
    },
    {
      id: 'vowels',
      title: 'English vowel sounds',
      summary: 'About X minutes.',
      lessons: [
        lesson(
          'vowels-length',
          '2.1 Short vowel sounds',
          [
            'Welcome to the first lesson on English vowel sounds. English has five traditional vowel letters: A, E, I, O and U. However, English has considerably more vowel sounds. Let\'s start with the short vowel sounds. We\'ll look at the /ɪ/ in "sit", the /e/ in "bed", the /æ/ in "cat", the /ʌ/ in "cup", the /ɒ/ in "dog" and the /ʊ/ in "good".',
            '',
            'Below you will find several examples of words which include each of these short vowel sounds. Listen to the audio clips and then repeat the words. Do this as many times as you need. Then, listen to the sentences and identify the given vowel sounds. The sentences may seem a little bizarre, not the usual things that you would say, but that\'s because they are written specifically to test certain sounds.',
            '',
            'Finally, in this lesson, you will listen to some minimal pairs. This is great practice for differentiating similar vowel sounds. Good luck!',
          ].join('\n'),
          clips('vowels-length', [
            ...words('/ɪ/', ['sit', 'ship', 'big', 'milk', 'dinner']),
            ...words('/e/', ['bed', 'ten', 'friend', 'said', 'head']),
            ...words('/æ/', ['cat', 'apple', 'happy', 'black', 'sandwich']),
            ...words('/ʌ/', ['cup', 'love', 'money', 'lunch', 'country']),
            ...words('/ɒ/', ['hot', 'dog', 'coffee', 'shop', 'chocolate']),
            ...words('/ʊ/', ['book', 'good', 'put', 'foot', 'sugar']),
            ...words('pair:/ɪ/ – /e/', ['bit', 'bet', 'sit', 'set']),
            ...words('pair:/e/ – /æ/', ['bed', 'bad', 'men', 'man']),
            ...words('pair:/æ/ – /ʌ/', ['cap', 'cup', 'bag', 'bug']),
            ...words('pair:/ʌ/ – /ɒ/', ['cut', 'cot', 'luck', 'lock']),
            ...words('pair:/ɒ/ – /ʌ/', ['not', 'nut', 'stock', 'stuck']),
            ...words('pair:/ʊ/ – /ʌ/', ['put', 'putt', 'look', 'luck']),
          ]),
          [],
          null,
          [],
          [
            spot(
              '/ɪ/',
              'Identify the /ɪ/ sounds in this sentence:',
              'My l{i}ttle s{i}ster l{i}ves {i}n a b{i}g c{i}ty and v{i}s{i}ts her friends every w{i}nter.'
            ),
            spot(
              '/e/',
              'Identify the /e/ sounds in this sentence:',
              "T{e}n r{e}d h{e}ns sl{e}pt in the sh{e}d n{e}xt to my b{e}st fr{ie}nd's b{e}droom."
            ),
            spot(
              '/æ/',
              'Identify the /æ/ sounds in this sentence:',
              'My f{a}mily p{a}cked a bl{a}ck b{a}g with {a}pples, s{a}ndwiches and sn{a}cks.'
            ),
            spot(
              '/ʌ/',
              'Identify the /ʌ/ sounds in this sentence:',
              'My br{o}ther l{o}ves r{u}nning, j{u}mping and having f{u}n in the s{u}n.'
            ),
            spot(
              '/ɒ/',
              'Identify the /ɒ/ sounds in this sentence:',
              'T{o}m g{o}t a h{o}t c{o}ffee from the sh{o}p {o}n the corner.'
            ),
            spot(
              '/ʊ/',
              'Identify the /ʊ/ sounds in this sentence:',
              'The g{oo}d-l{oo}king c{oo}k p{u}t some s{u}gar in the p{u}dding.'
            ),
          ],
          [
            'Bienvenue dans la première leçon sur les voyelles anglaises. L\'anglais a cinq lettres voyelles traditionnelles : A, E, I, O et U. Cependant, l\'anglais a beaucoup plus de sons vocaliques. Commençons par les voyelles courtes. Nous allons regarder le /ɪ/ de « sit », le /e/ de « bed », le /æ/ de « cat », le /ʌ/ de « cup », le /ɒ/ de « dog » et le /ʊ/ de « good ».',
            '',
            'Ci-dessous, vous trouverez plusieurs exemples de mots qui contiennent chacun de ces sons vocaliques courts. Écoutez les extraits audio, puis répétez les mots. Faites-le autant de fois que nécessaire. Ensuite, écoutez les phrases et repérez les sons vocaliques indiqués. Les phrases peuvent sembler un peu bizarres, pas le genre de choses que vous diriez d\'habitude, mais c\'est parce qu\'elles sont écrites spécialement pour tester certains sons.',
            '',
            'Enfin, dans cette leçon, vous écouterez des paires minimales. C\'est un excellent exercice pour distinguer des sons vocaliques proches. Bonne chance !',
          ].join('\n'),
          'video-2.1.mp4'
        ),
        lesson(
          'vowels-ae-uh',
          '2.2 Long vowel sounds',
          [
            'In the previous lesson, we looked at short vowel sounds in English. Now we are going to switch our attention to long vowel sounds. You can recognise these sounds on the International Phonetic Alphabet chart, the IPA chart, because they have two dots after them, like the punctuation mark we call a "colon" in English.',
            '',
            'Our first long vowel sound is /iː/ like the vowel sound in "cheese". Your mouth is in a smiling position for this sound, which is why we say "cheese" in English when posing for photos. The next long vowel sound is the /ɑː/ in "father". Open your mouth and keep the sound steady. "Father". The next long vowel sound is the /ɔː/ sound in "morning". Your lips should be rounded. "Morning". And the sound should be held smoothly. Next, the /ɜː/ sound in "Thursday". Keep your tongue relaxed and central in your mouth. This one may be a bit tricky as French doesn\'t have an equivalent sound. Finally, the /uː/ you can hear in "blue". Again, your lips should be rounded. "Blue".',
            '',
            'Study the diagrams below of the mouth positions, and practise the different long vowel sounds on their own and as part of the words. Then identify the long vowel sound in each of the sentences. Finally, compare the minimal pairs. This time you are comparing long vowel sounds to short vowel sounds.',
            '',
            'The more you practise, the more natural these sounds will become.',
          ].join('\n'),
          clips('vowels-ae-uh', [
            ...words('/iː/', ['cheap', 'cheese', 'leave', 'eat', 'please']),
            ...words('/ɑː/', ['glass', 'heart', 'after', 'start', 'car']),
            ...words('/ɔː/', ['talk', 'daughter', 'walk', 'water', 'door']),
            ...words('/ɜː/', ['nurse', 'early', 'world', 'bird', 'learn']),
            ...words('/uː/', ['food', 'blue', 'two', 'fruit', 'afternoon']),
            ...words('pair:/ɪ/ – /iː/', ['ship', 'sheep', 'sit', 'seat', 'fit', 'feet', 'hit', 'heat', 'chip', 'cheap']),
            ...words('pair:/æ/ – /ɑː/', ['cat', 'cart', 'hat', 'heart', 'pack', 'park', 'match', 'march']),
            ...words('pair:/ɒ/ – /ɔː/', ['cot', 'caught', 'pot', 'port', 'shot', 'short', 'stock', 'stalk']),
            ...words('pair:/ʌ/ – /ɜː/', ['bud', 'bird', 'bun', 'burn', 'hut', 'hurt', 'gull', 'girl']),
            ...words('pair:/ʊ/ – /uː/', ['full', 'fool', 'pull', 'pool']),
          ]),
          [],
          'long-vowels',
          [],
          [
            spot(
              '/iː/',
              'Identify the /iː/ sounds in this sentence:',
              'W{e} spent thr{ee} w{ee}ks in Gr{ee}ce last year.'
            ),
            spot(
              '/ɑː/',
              'Identify the /ɑː/ sounds in this sentence:',
              'My f{a}ther has a c{ar} p{ar}ked in the g{ar}den.'
            ),
            spot(
              '/ɔː/',
              'Identify the /ɔː/ sounds in this sentence:',
              'I b{ough}t f{our} new books this m{or}ning.'
            ),
            spot(
              '/ɜː/',
              'Identify the /ɜː/ sounds in this sentence:',
              'Th{ur}sday is my f{ir}st day back at w{or}k.'
            ),
            spot(
              '/uː/',
              'Identify the /uː/ sounds in this sentence:',
              'I need to ch{oo}se a n{ew} pair of sh{oe}s.'
            ),
          ],
          [
            'Dans la leçon précédente, nous avons regardé les voyelles courtes de l\'anglais. Maintenant, nous allons porter notre attention sur les voyelles longues. Vous pouvez reconnaître ces sons sur le tableau de l\'alphabet phonétique international, le tableau de l\'IPA, parce qu\'ils ont deux points après eux, comme le signe de ponctuation que nous appelons « deux-points » en anglais.',
            '',
            'Notre première voyelle longue est /iː/, comme le son vocalique de « cheese ». Votre bouche est en position de sourire pour ce son, et c\'est pour cela que nous disons « cheese » en anglais quand nous posons pour une photo. La voyelle longue suivante est le /ɑː/ de « father ». Ouvrez la bouche et gardez le son stable. « Father ». La voyelle longue suivante est le son /ɔː/ de « morning ». Vos lèvres doivent être arrondies. « Morning ». Et le son doit être tenu de façon fluide. Ensuite, le son /ɜː/ de « Thursday ». Gardez la langue détendue et au centre de la bouche. Celui-ci peut être un peu difficile, car le français n\'a pas de son équivalent. Enfin, le /uː/ que vous pouvez entendre dans « blue ». Là encore, vos lèvres doivent être arrondies. « Blue ».',
            '',
            'Étudiez les schémas ci-dessous des positions de la bouche, et exercez-vous aux différentes voyelles longues, seules et à l\'intérieur des mots. Ensuite, repérez la voyelle longue dans chacune des phrases. Enfin, comparez les paires minimales. Cette fois, vous comparez des voyelles longues à des voyelles courtes.',
            '',
            'Plus vous vous exercez, plus ces sons deviendront naturels.',
          ].join('\n'),
          'video-2.2.mp4'
        ),
        lesson(
          'vowels-schwa',
          '2.3 The schwa /ə/',
          [
            'The next vowel sound in English is so common and so important that it gets its own lesson. It also has its own name, the schwa. The schwa is the most common vowel sound in English. It is the weak, relaxed uh sound you hear in many unstressed syllables and words.',
            '',
            'To illustrate this, let\'s take a piece of fruit. What\'s this? It\'s a banana. The word banana has three syllables, so I\'m going to cut this banana into three. Now there are three pieces of banana to represent the three syllables, but these syllables are not equal. If you look at the spelling, you would think the pronunciation of each syllable is the same. First syllable BA, second syllable NA, third syllable NA. But if you pronounce each syllable in the same way, the word will sound odd. Ba, na, na. I sound like a minion. That\'s why the minion speech sounds so funny, because it\'s not the way we pronounce words in English.',
            '',
            'This three-syllable word has one stressed syllable. Banana. Can you identify which one it is? That\'s right, it\'s the middle syllable. Banana. So I\'m going to remove the banana peel from the first syllable and the last syllable to show that they are different. And now we can put the banana back again, and we have banana, banana. And these weak, unstressed syllables are schwas.',
            '',
            'The mouth is in a neutral position, with the tongue central and the lips relaxed. The schwa is short, quiet, and never stressed. In fact, a schwa can\'t be stressed by definition. If you stress it, it becomes a different vowel sound.',
            '',
            'The English language has a rhythm. Stressed syllables arrive at roughly regular intervals, and the unstressed syllables between them or around them are squeezed and reduced, usually to a schwa. That reduction is what gives English its characteristic rise and fall. So, the strong syllable of the word keeps a full vowel. Banana. But the weak syllables give their vowel away and become the schwa.',
            '',
            'Listen for the schwa in the following words: about, support, teacher, problem, today. In about, the schwa is the first syllable. In teacher, it\'s the other way round. The first syllable is stressed, and the ending is weak.',
            '',
            'Here\'s the difficult bit. The schwa can be spelled with any vowel letter. In banana, the first and third A are schwas. In element, the final E is a schwa. In photograph, the second O is a schwa. In support, the U. Doing this schwa may feel lazy or wrong, as many learners have been taught that clear, careful pronunciation equals good pronunciation, so reducing vowels can feel sloppy or even disrespectful to the language. But I promise you it\'s fine. We do it all the time.',
            '',
            'The schwa can also be hard to hear. Because it is unstressed and short, learners often don\'t notice it at all, which makes it difficult to imitate. But the schwa isn\'t an error or a shortcut. It\'s the background that makes other stressed syllables stand out. It\'s the most common vowel in spoken English, even if most of the time you do not notice it. That\'s the point. It\'s the vowel sound that English uses when a syllable is not important.',
            '',
            'Practise the words below, and listen for the weak syllable. Say the strong one clearly. Let the schwa stay unstressed, short, and a little lazy.',
          ].join('\n'),
          clips('vowels-schwa', words('Schwa /ə/', ['banana', 'about', 'support', 'teacher', 'problem', 'today', 'element', 'photograph'])),
          [],
          null,
          [],
          [
            spot(
              'Sentences',
              'How many schwa sounds are there?',
              'What\'s th{e} time? / It\'s quart{er} t{o} sev{e}n.'
            ),
            spot(
              'Sentences',
              '',
              'Andre{a} took {a} phot{o}graph {o}f h{er} moth{er} {a}nd fath{er}.'
            ),
            spot(
              'Sentences',
              '',
              'You mustn\'t f{or}get t{o} h{a}ve s{o}me breakf{a}st.'
            ),
            spot(
              'Sentences',
              '',
              'I spent Sat{ur}day aft{er}noon looking {a}t {a} beautif{u}l book {a}bout South {A}meric{a}.'
            ),
            spot(
              'Sentences',
              '',
              'Pet{er} wants t{o} go t{o} th{e} shops f{or} {a} bit.'
            ),
            spot(
              'Sentences',
              '',
              'I\'ll j{u}st h{a}ve {a} glass {o}f wat{er} {a}nd {a} cup {o}f tea.'
            ),
          ],
          [
            'Le son vocalique suivant en anglais est tellement courant et tellement important qu\'il a sa propre leçon. Il a aussi son propre nom, le schwa. Le schwa est le son vocalique le plus courant en anglais. C\'est le son « uh », faible et détendu, que vous entendez dans beaucoup de syllabes et de mots non accentués.',
            '',
            'Pour illustrer cela, prenons un fruit. Qu\'est-ce que c\'est ? C\'est une banane. Le mot « banana » a trois syllabes, alors je vais couper cette banane en trois. Il y a maintenant trois morceaux de banane pour représenter les trois syllabes, mais ces syllabes ne sont pas égales. Si vous regardez l\'orthographe, vous penseriez que la prononciation de chaque syllabe est la même. Première syllabe BA, deuxième syllabe NA, troisième syllabe NA. Mais si vous prononcez chaque syllabe de la même façon, le mot sonnera bizarre. Ba, na, na. Je parle comme un Minion. C\'est pour cela que la façon de parler des Minions est si drôle, parce que ce n\'est pas comme ça que nous prononçons les mots en anglais.',
            '',
            'Ce mot de trois syllabes a une syllabe accentuée. Banana. Pouvez-vous trouver laquelle ? C\'est ça, c\'est la syllabe du milieu. Banana. Je vais donc enlever la peau de banane de la première syllabe et de la dernière syllabe pour montrer qu\'elles sont différentes. Et maintenant, nous pouvons remettre la banane, et nous avons banana, banana. Et ces syllabes faibles, non accentuées, sont des schwas.',
            '',
            'La bouche est dans une position neutre, avec la langue au centre et les lèvres détendues. Le schwa est court, discret, et jamais accentué. En fait, un schwa ne peut pas être accentué, par définition. Si vous l\'accentuez, il devient un autre son vocalique.',
            '',
            'L\'anglais a un rythme. Les syllabes accentuées arrivent à intervalles à peu près réguliers, et les syllabes non accentuées, entre elles ou autour d\'elles, sont compressées et réduites, en général en schwa. C\'est cette réduction qui donne à l\'anglais sa montée et sa descente caractéristiques. Ainsi, la syllabe forte du mot garde une voyelle pleine. Banana. Mais les syllabes faibles abandonnent leur voyelle et deviennent le schwa.',
            '',
            'Écoutez le schwa dans les mots suivants : about, support, teacher, problem, today. Dans « about », le schwa est la première syllabe. Dans « teacher », c\'est l\'inverse. La première syllabe est accentuée, et la fin est faible.',
            '',
            'Voici la partie difficile. Le schwa peut s\'écrire avec n\'importe quelle lettre voyelle. Dans « banana », le premier et le troisième A sont des schwas. Dans « element », le E final est un schwa. Dans « photograph », le deuxième O est un schwa. Dans « support », le U. Faire ce schwa peut sembler paresseux ou faux, car on a souvent appris aux apprenants qu\'une prononciation claire et soignée est une bonne prononciation. Réduire les voyelles peut donc sembler négligé, voire irrespectueux envers la langue. Mais je vous promets que c\'est très bien. Nous le faisons tout le temps.',
            '',
            'Le schwa peut aussi être difficile à entendre. Comme il est court et non accentué, les apprenants ne le remarquent souvent pas du tout, ce qui le rend difficile à imiter. Mais le schwa n\'est pas une erreur, ni un raccourci. C\'est l\'arrière-plan qui fait ressortir les autres syllabes accentuées. C\'est la voyelle la plus courante de l\'anglais parlé, même si, la plupart du temps, vous ne la remarquez pas. C\'est justement le but. C\'est le son vocalique que l\'anglais utilise quand une syllabe n\'est pas importante.',
            '',
            'Exercez-vous avec les mots ci-dessous, et écoutez la syllabe faible. Prononcez clairement la syllabe forte. Laissez le schwa non accentué, court, et un peu paresseux.',
          ].join('\n'),
          'video-2.3.mp4'
        ),
        lesson(
          'vowels-diphthongs',
          '2.4 Diphthongs',
          [
            'Over the last three lessons, we have looked at short vowels, long vowels and the schwa sound. Now we come to the final group of English vowel sounds, the diphthongs.',
            '',
            'The word "diphthong" sounds scary enough as it is, but the idea is quite simple. "Di" means two, and a diphthong is a vowel sound made of two parts. Your mouth starts in one position and glides smoothly to another. On the IPA chart, you can recognise diphthongs because they\'re written with two symbols together.',
            '',
            'Let\'s listen to an example. /aɪ/, like the vowel sound in "my". Your mouth starts wide open and then closes slightly. Say it slowly. /aɪ/. Now say it quickly, without stopping in the middle. My. It\'s one syllable, but it\'s made up of two sounds.',
            '',
            'There are eight diphthongs in English, and we can divide them into two groups. In the first group, the mouth closes a little as you speak. We have /aɪ/ in "my", /eɪ/ in "day", /ɔɪ/ in "boy", /əʊ/ in "go", and /aʊ/ in "now". Listen again and notice how your jaw moves. In "boy", your lips start rounded and then relaxed. In "now", they start open and then round at the end.',
            '',
            'The second group ends with a schwa. Yep, our friend the schwa is back from the previous lesson. We have /ɪə/ in "near", /eə/ in "hair", and /ʊə/ in "tour". For these sounds, you start with the first vowel and then let your mouth relax into the lazy schwa.',
            '',
            'One more thing. The first part of the diphthong is the strongest and the longest. The second part is just a quick, light glide.',
            '',
            'Also, be careful with the spelling. Diphthongs can be written in lots of different ways. The sound /eɪ/ appears in "day", "rain", "cake", "eight" and "great". And the sound /əʊ/ appears in "go", "boat", "phone" and "although". This is another good example of how English spelling is really unreliable when you\'re trying to work out how to pronounce a word.',
            '',
            'Practise the sounds below on their own and then in words. Next, listen to the sentences and identify the diphthongs. Finally, compare the minimal pairs.',
            '',
            'Don\'t rush. Take your time to glide from one sound to the other. Listening to the audio clips at the slower speed might help you here too.',
          ].join('\n'),
          clips('vowels-diphthongs', [
            ...words('/aɪ/', ['my', 'five', 'sky', 'child', 'smile']),
            ...words('/eɪ/', ['day', 'rain', 'cake', 'great']),
            ...words('/ɔɪ/', ['boy', 'coin', 'choice', 'joy', 'oil']),
            ...words('/əʊ/', ['go', 'boat', 'phone', 'although']),
            ...words('/aʊ/', ['now', 'cloud', 'towel', 'round', 'mouse']),
            ...words('/ɪə/', ['near', 'beer', 'year', 'cheer']),
            ...words('/eə/', ['hair', 'share', 'pear', 'where']),
            ...words('/ʊə/', ['tour', 'pure', 'during', 'rural']),
            ...words('pair:/eɪ/ – /e/', ['late', 'let', 'pain', 'pen', 'wait', 'wet']),
            ...words('pair:/aɪ/ – /eɪ/', ['light', 'late', 'white', 'wait', 'rice', 'race']),
            ...words('pair:/ɔɪ/ – /aɪ/', ['boy', 'buy', 'toy', 'tie']),
            ...words('pair:/əʊ/ – /aʊ/', ['no', 'now', 'load', 'loud', 'tone', 'town']),
            ...words('pair:/ɪə/ – /eə/', ['here', 'hair', 'beer', 'bear', 'fear', 'fair']),
          ]),
          [],
          null,
          [],
          [
            spot(
              '/aɪ/',
              'Identify the /aɪ/ sounds in this sentence:',
              'M{y} w{i}fe l{i}kes eating wh{i}te r{i}ce at n{igh}t.'
            ),
            spot(
              '/eɪ/',
              'Identify the /eɪ/ sounds in this sentence:',
              'J{a}ne m{a}de a c{a}ke and {a}te it on the tr{ai}n.'
            ),
            spot(
              '/ɔɪ/',
              'Identify the /ɔɪ/ sounds in this sentence:',
              'The b{oy}s enj{oy}ed the n{oi}sy t{oy}s.'
            ),
            spot(
              '/əʊ/',
              'Identify the /əʊ/ sounds in this sentence:',
              'J{oe} ph{o}ned h{o}me because the b{oa}t was sl{ow}.'
            ),
            spot(
              '/aʊ/',
              'Identify the /aʊ/ sounds in this sentence:',
              'N{ow} a br{ow}n c{ow} is sitting d{ow}n near the h{ou}se.'
            ),
            spot(
              '/ɪə/',
              'Identify the /ɪə/ sounds in this sentence:',
              'Can you h{ear} me cl{ear}ly from h{ere}?'
            ),
            spot(
              '/eə/',
              'Identify the /eə/ sounds in this sentence:',
              'The b{ear} with f{air} h{air} sat on a ch{air}.'
            ),
            spot(
              '/ʊə/',
              'Identify the /ʊə/ sounds in this sentence:',
              'The t{our}ists weren\'t s{ure} which t{our} to book.'
            ),
          ],
          [
            'Au cours des trois dernières leçons, nous avons regardé les voyelles courtes, les voyelles longues et le son schwa. Nous arrivons maintenant au dernier groupe de sons vocaliques anglais, les diphtongues.',
            '',
            'Le mot « diphthong » fait déjà assez peur, mais l\'idée est assez simple. « Di » veut dire deux, et une diphtongue est un son vocalique fait de deux parties. Votre bouche commence dans une position et glisse en douceur vers une autre. Sur le tableau de l\'IPA, vous pouvez reconnaître les diphtongues parce qu\'elles s\'écrivent avec deux symboles ensemble.',
            '',
            'Écoutons un exemple. /aɪ/, comme le son vocalique de « my ». Votre bouche commence grande ouverte, puis se ferme un peu. Dites-le lentement. /aɪ/. Maintenant, dites-le vite, sans vous arrêter au milieu. My. C\'est une seule syllabe, mais elle est faite de deux sons.',
            '',
            'Il y a huit diphtongues en anglais, et nous pouvons les diviser en deux groupes. Dans le premier groupe, la bouche se ferme un peu pendant que vous parlez. Nous avons /aɪ/ dans « my », /eɪ/ dans « day », /ɔɪ/ dans « boy », /əʊ/ dans « go », et /aʊ/ dans « now ». Écoutez encore, et remarquez comment votre mâchoire bouge. Dans « boy », vos lèvres commencent arrondies, puis se détendent. Dans « now », elles commencent ouvertes, puis s\'arrondissent à la fin.',
            '',
            'Le deuxième groupe se termine par un schwa. Eh oui, notre ami le schwa est de retour, depuis la leçon précédente. Nous avons /ɪə/ dans « near », /eə/ dans « hair », et /ʊə/ dans « tour ». Pour ces sons, vous commencez par la première voyelle, puis vous laissez votre bouche se détendre vers le schwa paresseux.',
            '',
            'Une dernière chose. La première partie de la diphtongue est la plus forte et la plus longue. La deuxième partie n\'est qu\'une glissade rapide et légère.',
            '',
            'Faites aussi attention à l\'orthographe. Les diphtongues peuvent s\'écrire de beaucoup de façons différentes. Le son /eɪ/ apparaît dans « day », « rain », « cake », « eight » et « great ». Et le son /əʊ/ apparaît dans « go », « boat », « phone » et « although ». C\'est un autre bon exemple du fait que l\'orthographe anglaise est vraiment peu fiable quand on essaie de trouver comment prononcer un mot.',
            '',
            'Exercez-vous avec les sons ci-dessous, seuls, puis dans des mots. Ensuite, écoutez les phrases et repérez les diphtongues. Enfin, comparez les paires minimales.',
            '',
            'Ne vous précipitez pas. Prenez le temps de glisser d\'un son à l\'autre. Écouter les extraits audio à la vitesse plus lente peut vous aider ici aussi.',
          ].join('\n'),
          'video-2.4.mp4'
        ),
      ],
    },
    {
      id: 'consonants',
      title: 'The English consonant sounds',
      summary: 'About X minutes.',
      lessons: [
        lesson(
          'consonants-th',
          '3.1 The TH sounds /θ/ and /ð/',
          [
            'Welcome to the consonant section of the course. We are going to start with a sound that is probably the most challenging in English pronunciation for French speakers. The sound.',
            '',
            'Why is it so difficult? Well, because the French language doesn\'t have this sound. And to make the sound correctly, you have to do something that most French people don\'t feel very comfortable doing. You have to poke your tongue outside your mouth. I know, it feels strange.',
            '',
            'In the French language, the tongue stays tucked safely behind your teeth. But in English, the tip of your tongue has to poke out between your teeth, just a little bit, as you can see in this diagram below. There is no way around it. If you keep your tongue inside your mouth, you\'ll make a different sound.',
            '',
            'And if the TH sound is wrong, the word can be wrong too. If you say "thinking" without poking the tongue out, it becomes "sinking". And imagine you go to the doctor because you have a problem with your mouth, only to be sent to the vet because the doctor thinks you have a problem with your mouse.',
            '',
            'Anyway, it\'s not so much about having a perfect accent, but more about being understood.',
            '',
            'There are actually two TH sounds in English, and the tongue position is exactly the same for both. The difference is the voice. Now this is a new idea in this course, so let\'s take a moment to understand it.',
            '',
            'Every consonant sound is either voiced or unvoiced. What does that mean? Well, inside your throat, you have your vocal cords. When they vibrate, you make a voiced sound. When they don\'t vibrate, and only air passes through, you make an unvoiced sound.',
            '',
            'Let\'s try it. Put your hands on your throat, just below your chin. Now say "mmm". Can you feel a buzzing? That is your voice, so "mmm" is a voiced sound. Now say "sss", like a snake. Nothing is vibrating, only air is coming out. So "sss" is an unvoiced sound. Now say "zzz", like a bee. The buzzing is back. "zzz" is voiced. Look at your mouth when you say "sss" and "zzz". Your tongue and lips are in exactly the same position. The only difference is the voice.',
            '',
            'Here is another trick. Put your fingers in your ears, or cover your ears with your hands, and say "zzz". You\'ll hear a loud buzzing inside your head. Now say "sss". Silence. So that buzzing is your voice.',
            '',
            'And the two sounds work in exactly the same way, so you can think of them as a pair, just like "sss" and "zzz".',
            '',
            'The first is the unvoiced, like the beginning of "think". Put the tip of your tongue between your teeth and blow air gently over it. There is no voice, just air. Think. Keep your hand on your throat. You shouldn\'t feel anything vibrating.',
            '',
            'The second is the voiced, like the beginning of "this". Your tongue is in exactly the same position, but this time you add your voice. Keep your hand on your throat and you should feel a buzzing. This. Try switching between the voiced and unvoiced. This. Think. This. Think.',
            '',
            'Listen to all the examples below. Notice that the TH sound can come at the beginning, in the middle, or at the end of a word. Repeat the words as many times as you need. Don\'t be shy about your tongue. It might help to practise in front of a mirror, so you can check that you can see the tip of your tongue between your teeth every time. Another trick is to place your finger in front of your mouth to make sure the tip of the tongue touches your finger when you speak. Wash your hands first, obviously. And don\'t forget to put your other hand on your throat to check the voice. This is a really challenging sound for French speakers, so make sure you get lots of practice.',
          ].join('\n'),
          clips(
            'consonants-th',
            [
              ...words('Unvoiced TH /θ/', ['think', 'thank', 'three', 'Thursday', 'thirty', 'teeth', 'birthday', 'something']),
              ...words('Voiced TH /ð/', ['this', 'that', 'these', 'those', 'mother', 'brother', 'weather', 'together']),
            ],
            { audio: true }
          ),
          [],
          'th',
          [],
          [],
          [
            'Bienvenue dans la partie consonnes du cours. Nous allons commencer par un son qui est probablement le plus difficile de la prononciation anglaise pour les francophones. Le son.',
            '',
            'Pourquoi est-ce si difficile ? Eh bien, parce que le français n\'a pas ce son. Et pour le produire correctement, vous devez faire quelque chose que la plupart des Français ne se sentent pas très à l\'aise de faire. Vous devez sortir la langue de la bouche. Je sais, ça fait bizarre.',
            '',
            'En français, la langue reste bien à l\'abri derrière les dents. Mais en anglais, le bout de la langue doit sortir entre les dents, juste un peu, comme vous pouvez le voir sur ce schéma ci-dessous. Il n\'y a pas moyen de faire autrement. Si vous gardez la langue à l\'intérieur de la bouche, vous ferez un son différent.',
            '',
            'Et si le son TH est faux, le mot peut être faux aussi. Si vous dites « thinking » sans sortir la langue, ça devient « sinking ». Et imaginez que vous alliez chez le médecin parce que vous avez un problème avec votre « mouth », pour finalement être envoyé chez le vétérinaire, parce que le médecin croit que vous avez un problème avec votre « mouse ».',
            '',
            'Bref, il ne s\'agit pas tant d\'avoir un accent parfait que d\'être compris.',
            '',
            'Il y a en fait deux sons TH en anglais, et la position de la langue est exactement la même pour les deux. La différence, c\'est la voix. Alors, c\'est une idée nouvelle dans ce cours, prenons donc un moment pour la comprendre.',
            '',
            'Chaque son consonne est soit voisé, soit non voisé. Qu\'est-ce que cela veut dire ? Eh bien, dans la gorge, vous avez vos cordes vocales. Quand elles vibrent, vous produisez un son voisé. Quand elles ne vibrent pas, et que seul l\'air passe, vous produisez un son non voisé.',
            '',
            'Essayons. Posez vos mains sur la gorge, juste sous le menton. Maintenant, dites « mmm ». Vous sentez un bourdonnement ? C\'est votre voix, donc « mmm » est un son voisé. Maintenant, dites « sss », comme un serpent. Rien ne vibre, il n\'y a que de l\'air qui sort. Donc « sss » est un son non voisé. Maintenant, dites « zzz », comme une abeille. Le bourdonnement est de retour. « zzz » est voisé. Regardez votre bouche quand vous dites « sss » et « zzz ». Votre langue et vos lèvres sont exactement dans la même position. La seule différence, c\'est la voix.',
            '',
            'Voici une autre astuce. Mettez les doigts dans les oreilles, ou couvrez les oreilles avec les mains, et dites « zzz ». Vous entendrez un fort bourdonnement dans la tête. Maintenant, dites « sss ». Silence. Donc ce bourdonnement, c\'est votre voix.',
            '',
            'Et les deux sons fonctionnent exactement de la même façon, vous pouvez donc les considérer comme une paire, tout comme « sss » et « zzz ».',
            '',
            'Le premier est le son non voisé, comme le début de « think ». Mettez le bout de la langue entre les dents et soufflez doucement de l\'air dessus. Il n\'y a pas de voix, seulement de l\'air. Think. Gardez la main sur la gorge. Vous ne devriez rien sentir vibrer.',
            '',
            'Le deuxième est le son voisé, comme le début de « this ». La langue est exactement dans la même position, mais cette fois vous ajoutez la voix. Gardez la main sur la gorge, et vous devriez sentir un bourdonnement. This. Essayez d\'alterner entre le voisé et le non voisé. This. Think. This. Think.',
            '',
            'Écoutez tous les exemples ci-dessous. Remarquez que le son TH peut venir au début, au milieu, ou à la fin d\'un mot. Répétez les mots autant de fois que nécessaire. N\'ayez pas honte de votre langue. Ça peut aider de vous exercer devant un miroir, pour vérifier que vous voyez le bout de la langue entre les dents à chaque fois. Une autre astuce est de placer un doigt devant la bouche pour vous assurer que le bout de la langue touche le doigt quand vous parlez. Lavez-vous les mains d\'abord, évidemment. Et n\'oubliez pas de mettre l\'autre main sur la gorge pour vérifier la voix. C\'est un son vraiment difficile pour les francophones, alors assurez-vous de beaucoup vous exercer.',
          ].join('\n'),
          'video-3.1.mp4'
        ),
        lesson(
          'consonants-h',
          '3.2 The H sound /h/',
          [
            'Next up is a sound that looks easy but catches a lot of French speakers out: the English H.',
            '',
            'In English, the H sound is usually pronounced. It\'s a small puff of air from the throat. Imagine you\'re cleaning your glasses. You just open your throat and let a little air out before the vowel. It\'s an unvoiced sound, so there\'s only air, and no buzzing in the throat. But if you hold your hand in front of your mouth, you can feel the puff of air.',
            '',
            'This is a difficult habit for French speakers, because the letter H is not pronounced in French. So, if you see the word "hotel" or "hospital" in English, you will likely recognise the words because the spelling is so similar to the French equivalent, and you may be tempted to pronounce the word similarly to the French equivalents too. But in English we need that puff of air at the beginning. Hotel, hospital.',
            '',
            'In the vast majority of English words, you do pronounce the H: house, happy, hungry, hello, holiday. And don\'t forget the H in the middle of a word, like "behind" and "perhaps".',
            '',
            'However, there is a small group of words where English did keep the French silent H, just four of them. Hour, honest, honour and heir. These four words came into English from French, after French had already stopped pronouncing the H, so English kept the silence too. So my advice would be to learn this short silent list by heart, and then pronounce the H in everything else.',
            '',
            'Now, there is also an opposite problem. Once learners discover that English has this H sound, they can get a little over-enthusiastic and add extra sounds where they don\'t belong. It\'s completely understandable: you\'re trying to get the H right. But keep an eye on it. If a word starts with a vowel, start straight on the vowel, with no puff of air.',
            '',
            'One last thing. In some British accents, people do drop their H\'s at the beginning of words. You\'ll likely hear it, and it\'s a real accent, but it\'s not the model for this course.',
            '',
            'When you\'re practising the words on the first list below, hold your hand in front of your mouth to feel the puff of air.',
          ].join('\n'),
          clips(
            'consonants-h',
            [
              ...words('Pronounced H', ['hotel', 'hospital', 'house', 'happy', 'hungry', 'hello', 'behind', 'perhaps', 'holiday']),
              ...words('Silent H', ['hour', 'honest', 'honour', 'heir']),
            ],
            { audio: true }
          ),
          [],
          null,
          [],
          [],
          [
            'Ensuite, un son qui a l\'air facile, mais qui piège beaucoup de francophones : le H anglais.',
            '',
            'En anglais, le son H se prononce en général. C\'est une petite bouffée d\'air qui vient de la gorge. Imaginez que vous nettoyiez vos lunettes. Vous ouvrez simplement la gorge et vous laissez sortir un peu d\'air avant la voyelle. C\'est un son non voisé, donc il n\'y a que de l\'air, et pas de bourdonnement dans la gorge. Mais si vous placez la main devant la bouche, vous pouvez sentir la bouffée d\'air.',
            '',
            'C\'est une habitude difficile pour les francophones, parce que la lettre H ne se prononce pas en français. Donc, si vous voyez le mot « hotel » ou « hospital » en anglais, vous reconnaîtrez probablement les mots, parce que l\'orthographe est très proche de l\'équivalent français, et vous serez peut-être tenté de prononcer le mot de la même façon que les équivalents français. Mais en anglais, il nous faut cette bouffée d\'air au début. Hotel, hospital.',
            '',
            'Dans la grande majorité des mots anglais, on prononce le H : house, happy, hungry, hello, holiday. Et n\'oubliez pas le H au milieu d\'un mot, comme dans « behind » et « perhaps ».',
            '',
            'Cependant, il y a un petit groupe de mots où l\'anglais a gardé le H muet du français, quatre seulement. Hour, honest, honour et heir. Ces quatre mots sont passés du français à l\'anglais après que le français avait déjà cessé de prononcer le H, donc l\'anglais a gardé le silence lui aussi. Mon conseil serait donc d\'apprendre par cœur cette courte liste de H muets, puis de prononcer le H dans tout le reste.',
            '',
            'Maintenant, il y a aussi un problème inverse. Une fois que les apprenants découvrent que l\'anglais a ce son H, ils peuvent devenir un peu trop enthousiastes et ajouter des sons en trop, là où ils n\'ont pas leur place. C\'est tout à fait compréhensible : vous essayez de réussir le H. Mais surveillez ça. Si un mot commence par une voyelle, commencez directement sur la voyelle, sans bouffée d\'air.',
            '',
            'Une dernière chose. Dans certains accents britanniques, les gens ne prononcent pas leur H au début des mots. Vous l\'entendrez probablement, et c\'est un vrai accent, mais ce n\'est pas le modèle de ce cours.',
            '',
            'Quand vous vous exercez avec les mots de la première liste ci-dessous, placez la main devant la bouche pour sentir la bouffée d\'air.',
          ].join('\n'),
          'video-3.2.mp4'
        ),
        lesson(
          'consonants-r',
          '3.3 The R sound /ɹ/',
          [
            'Next up is another English sound that\'s very different from its French cousin. The English R.',
            '',
            'The French R is made at the back of the throat, whereas the English R is made much further forward. What colour is this? Think about the name of the colour in French and in English. The French R is a kind of vibrating, a scraping, right at the back of your throat. Say the word "rouge" and you will feel it.',
            '',
            'Now say "red". The English R sound is made much further forward. Your tongue points towards the roof of your mouth, but it doesn\'t touch anything. Your mouth is open wider. The sound is smooth, with no scraping and no vibrating. If you can still feel it in your throat, it\'s too far back.',
            '',
            'Now, in the British English accent we are using as a model in this course, mine, there\'s one more thing to know. When the R comes after a vowel at the end of the word, we don\'t pronounce it. "Car" and "bird" both have an R in the spelling, but not in the sound. This is very different from, for example, many American English accents that emphasise the R sound at the end. I\'m not going to attempt an American accent, don\'t worry, but I have included a couple of clips below so you can hear the difference.',
            '',
            'Now I\'ve just told you that when the R comes after a vowel at the end of the word, it\'s not pronounced in British English. The exception, however, is when the next word starts with a vowel. So, in "far away", for example, the R of "far" comes back, because it\'s now before a vowel. This is called a linking R, and it stops the two words crashing into each other.',
            '',
            'Practise the words below, and keep the R sound at the front of your mouth, light and relaxed.',
          ].join('\n'),
          clips(
            'consonants-r',
            [
              ...words('English R /ɹ/', ['red', 'right', 'around', 'very', 'correct', 'sorry', 'three', 'Friday']),
              { label: 'car', group: 'columns:British English – American English', audioFile: 'car.mp3', phonetics: '/kɑː/' },
              { label: 'car', spoken: 'car-us', group: 'columns:British English – American English', audioFile: 'car (1).mp3', phonetics: '/kɑːɹ/' },
              { label: 'bird', group: 'columns:British English – American English', audioFile: 'bird.mp3', phonetics: '/bɜːd/' },
              { label: 'bird', spoken: 'bird-us', group: 'columns:British English – American English', audioFile: 'bird (1).mp3', phonetics: '/bɜːɹd/' },
            ],
            { audio: true }
          ),
          [],
          'english-r',
          [],
          [],
          [
            'Ensuite, un autre son anglais, très différent de son cousin français. Le R anglais.',
            '',
            'Le R français se fait au fond de la gorge, alors que le R anglais se fait beaucoup plus en avant. De quelle couleur est-ce ? Pensez au nom de la couleur en français et en anglais. Le R français est une sorte de vibration, un grattement, tout au fond de la gorge. Dites le mot « rouge » et vous le sentirez.',
            '',
            'Maintenant, dites « red ». Le son R anglais se fait beaucoup plus en avant. La langue pointe vers le palais, mais elle ne touche rien. La bouche est plus ouverte. Le son est lisse, sans grattement et sans vibration. Si vous le sentez encore dans la gorge, il est trop en arrière.',
            '',
            'Alors, dans l\'accent anglais britannique que nous utilisons comme modèle dans ce cours, le mien, il y a encore une chose à savoir. Quand le R vient après une voyelle à la fin du mot, on ne le prononce pas. « Car » et « bird » ont tous les deux un R dans l\'orthographe, mais pas dans le son. C\'est très différent, par exemple, de beaucoup d\'accents anglais américains qui insistent sur le son R à la fin. Je ne vais pas tenter un accent américain, ne vous inquiétez pas, mais j\'ai inclus quelques extraits ci-dessous pour que vous puissiez entendre la différence.',
            '',
            'Alors, je viens de vous dire que quand le R vient après une voyelle à la fin du mot, il ne se prononce pas en anglais britannique. L\'exception, cependant, c\'est quand le mot suivant commence par une voyelle. Donc, dans « far away », par exemple, le R de « far » revient, parce qu\'il est maintenant devant une voyelle. Cela s\'appelle un linking R, et ça empêche les deux mots de se télescoper.',
            '',
            'Exercez-vous avec les mots ci-dessous, et gardez le son R à l\'avant de la bouche, léger et détendu.',
          ].join('\n'),
          'video-3.3.mp4'
        ),
        lesson(
          'consonants-ed',
          '3.4 Words ending in -ED',
          [
            'Are you ready for another challenging aspect of English pronunciation? Welcome to words ending in -ED. This mostly refers to regular past tense verbs, like asked and opened, but also to some adjectives, like tired. The problem is that a lot of French speakers see the ED ending and automatically add another syllable to the word. So, let\'s say you know how to pronounce the word "ask" in the present simple tense, and you also know that it\'s a regular verb that takes an ED ending in the past simple tense. So, you presume that you add another syllable to "ask" so it becomes something like "asked". Logical, right? But unfortunately this is incorrect.',
            '',
            'In English, -ED endings are always spelt the same way, ED, but they\'re not always pronounced the same way. Actually, there are three possibilities. A /t/ sound at the end of the word, like in "asked". It\'s almost like you\'re spitting. This is an unvoiced sound, just like an extra consonant on the end of the word, but not an extra syllable. The second sound is a /d/ sound, like an "opened". This time the sound is voiced, but it\'s still not a syllable, just an extra consonant on the end. The third option is an /ɪd/ sound, like the end of "wanted". This is the only one of the three options where you are adding a syllable to the word.',
            '',
            'So, how do you know which ending to use? Well, it depends on the last sound of the base word. This is where the idea of voiced and unvoiced sounds comes back. Put your hand back on your throat if you need to check.',
            '',
            'So, if the word ends in an unvoiced sound, then the -ED is an unvoiced /t/: worked, stopped, watched, washed, laughed, missed. But if the word ends in a voiced sound, the -ED becomes a voiced /d/. This includes all the vowel sounds too, because vowels are always voiced: played, lived, cleaned, called, opened, enjoyed, used.',
            '',
            'The third ending, /ɪd/, the extra syllable, is the exception. So this happens only when the word already ends in a /t/ or a /d/ sound, like want, wanted, needed, started, decided, waited, visited.',
            '',
            'All these examples have been past tense verbs. But the same rules apply when -ED is used as an adjective. "Relaxed" ends with a /t/, "worried" ends with a /d/, and "exhausted" ends with an /ɪd/.',
            '',
            'Listen to the examples below and repeat them. Be patient with yourself. This is a challenging lesson, and you probably need plenty of practice.',
          ].join('\n'),
          clips('consonants-ed', [
            ...words('-ED /t/', ['asked', 'worked', 'stopped', 'watched', 'washed', 'laughed', 'missed', 'relaxed']),
            ...words('-ED /d/', ['opened', 'tired', 'played', 'lived', 'cleaned', 'called', 'enjoyed', 'used', 'worried']),
            ...words('-ED /ɪd/', ['wanted', 'needed', 'started', 'decided', 'waited', 'visited', 'exhausted']),
          ]),
          [],
          null,
          [],
          [],
          [
            'Êtes-vous prêt pour un autre aspect difficile de la prononciation anglaise ? Bienvenue dans les mots qui se terminent par -ED. Cela concerne surtout les verbes réguliers au passé, comme asked et opened, mais aussi certains adjectifs, comme tired. Le problème, c\'est que beaucoup de francophones voient la terminaison ED et ajoutent automatiquement une syllabe au mot. Imaginons que vous sachiez prononcer le mot « ask » au présent, et que vous sachiez aussi que c\'est un verbe régulier qui prend une terminaison ED au passé. Vous supposez donc que vous ajoutez une syllabe à « ask », et que ça devient quelque chose comme « asked ». Logique, non ? Mais malheureusement, c\'est incorrect.',
            '',
            'En anglais, les terminaisons -ED s\'écrivent toujours de la même façon, ED, mais elles ne se prononcent pas toujours de la même façon. En fait, il y a trois possibilités. Un son /t/ à la fin du mot, comme dans « asked ». C\'est presque comme si vous crachiez. C\'est un son non voisé, comme une consonne en plus à la fin du mot, mais pas une syllabe en plus. Le deuxième son est un son /d/, comme un « opened ». Cette fois le son est voisé, mais ce n\'est toujours pas une syllabe, juste une consonne en plus à la fin. La troisième possibilité est un son /ɪd/, comme la fin de « wanted ». C\'est la seule des trois possibilités où vous ajoutez une syllabe au mot.',
            '',
            'Alors, comment savoir quelle terminaison utiliser ? Eh bien, cela dépend du dernier son du mot de base. C\'est là que l\'idée des sons voisés et non voisés revient. Remettez la main sur la gorge si vous avez besoin de vérifier.',
            '',
            'Donc, si le mot se termine par un son non voisé, le -ED est un /t/ non voisé : worked, stopped, watched, washed, laughed, missed. Mais si le mot se termine par un son voisé, le -ED devient un /d/ voisé. Cela comprend aussi tous les sons vocaliques, parce que les voyelles sont toujours voisées : played, lived, cleaned, called, opened, enjoyed, used.',
            '',
            'La troisième terminaison, /ɪd/, la syllabe en plus, est l\'exception. Cela n\'arrive donc que lorsque le mot se termine déjà par un son /t/ ou /d/, comme want, wanted, needed, started, decided, waited, visited.',
            '',
            'Tous ces exemples étaient des verbes au passé. Mais les mêmes règles s\'appliquent quand -ED est utilisé comme adjectif. « Relaxed » se termine par un /t/, « worried » par un /d/, et « exhausted » par un /ɪd/.',
            '',
            'Écoutez les exemples ci-dessous et répétez-les. Soyez patient avec vous-même. C\'est une leçon difficile, et vous avez probablement besoin de beaucoup de pratique.',
          ].join('\n'),
          'video-3.4.mp4'
        ),
        lesson(
          'consonants-final',
          '3.5 Final consonants and consonant clusters',
          [
            'Hello again. We\'ve reached the final lesson of section 3, and it concerns consonants at the end of words, and consonants that sit next to each other, called consonant clusters.',
            '',
            'In the introductory section, I said that French speakers often drop the final consonant. Think. Think about the French words for wine and the number twenty. They have different consonants at the end, but the pronunciation is the same: "vin". In English, this doesn\'t happen. The final consonant is part of the word, and it\'s often the only thing that tells you which word you\'re hearing. Take "cap", "cat", "can" and "cash" as examples. The beginning of the word, the sounds are identical, but it\'s the last sound that does all the work. So don\'t let your words fade out. Finish them.',
            '',
            'Here\'s another tip. Don\'t feel that you have to add a vowel to finish the word. It\'s tempting to say something like "cat-uh" or "cash-uh", because in French a word often ends on a soft vowel sound. But in English we just stop. Say "cat" and finish on the T. Nothing comes after it.',
            '',
            'Do you remember the voiced and unvoiced idea, with the hand on your throat? Well, it\'s back again. "Rice" ends with an unvoiced S, just air. "Rise" ends with a voiced Z, with the buzz. That tiny difference changes the pronunciation of the word and the meaning of the word. The same goes for "pick" and "pig", "safe" and "save", "seat" and "seed", and "price" and "prize".',
            '',
            'Now for consonant clusters. A cluster is two or more consonant sounds together, with no vowel between them. The English language loves them, and they\'re very common. They can appear at the beginning of a word, like "play", "black", "small", "street", "spring", and the trick is to pronounce each consonant clearly without adding an extra vowel in between. For example, in "street", you move smoothly from the S to the T to the R. "Street". Don\'t let an extra vowel creep in.',
            '',
            'Consonant clusters are even more common at the end of words. "Desk", "help", "hand", "next", "want". The longest clusters have three or even four consonants. "Friends", "thanks", "texts", "months". Take your time with these, and don\'t give up if they feel a bit clumsy at first. "Clothes" is a good example of this. This is where French speakers often drop one of the consonants, or try to squeeze in a little vowel between the consonants. Both of these things change the word. This word is one syllable only. All the consonants are pronounced, and it\'s got the famous sound in the middle. So, all in all, it\'s a very difficult word for French speakers to pronounce correctly.',
            '',
            'Sometimes, like in the word "clothes", you look at a word and you see a vowel in the spelling, but actually you don\'t hear it. The word looks like it has two syllables, "clothes", but it only has one, "clothes", and it ends with a cluster of consonants.',
            '',
            'You already know this from the lesson on ED endings. "Asked" is an example, with all these consonant sounds squashed together at the end.',
            '',
            'Listen to all the examples below and repeat them. Do you remember my advice at the beginning of the course? It was to read each word aloud first, then listen to the audio clip, so you can see what your current pronunciation habits are and take it from there. But well done! You\'ve already covered all the tricky vowel and consonant sounds in English, and in the next section we will move on to stress and rhythm.',
          ].join('\n'),
          clips('consonants-final', [
            ...words('Final consonants', ['cap', 'cat', 'can', 'cash']),
            ...words('columns:Unvoiced – Voiced', ['rice', 'rise', 'pick', 'pig', 'safe', 'save', 'seat', 'seed', 'price', 'prize']),
            ...words('Clusters at the start', ['play', 'black', 'small', 'street', 'spring']),
            ...words('Clusters at the end', ['desk', 'help', 'hand', 'next', 'want', 'six', 'friends', 'thanks', 'texts', 'months', 'clothes', 'asked']),
          ]),
          [],
          null,
          [],
          [],
          [
            'Rebonjour. Nous voici à la dernière leçon de la section 3. Elle porte sur les consonnes à la fin des mots, et sur les consonnes qui se suivent, appelées « consonant clusters ».',
            '',
            'Dans la section d\'introduction, j\'ai dit que les francophones laissent souvent tomber la consonne finale. Pensez. Pensez aux mots français pour « wine » et le nombre « twenty ». Ils ont des consonnes différentes à la fin, mais la prononciation est la même : « vin ». En anglais, cela n\'arrive pas. La consonne finale fait partie du mot, et c\'est souvent la seule chose qui vous dit quel mot vous entendez. Prenez « cap », « cat », « can » et « cash » comme exemples. Le début du mot, les sons sont identiques, mais c\'est le dernier son qui fait tout le travail. Alors ne laissez pas vos mots s\'éteindre. Terminez-les.',
            '',
            'Voici un autre conseil. Ne croyez pas qu\'il faut ajouter une voyelle pour finir le mot. Il est tentant de dire quelque chose comme « cat-uh » ou « cash-uh », parce qu\'en français un mot se termine souvent sur une voyelle douce. Mais en anglais, on s\'arrête, tout simplement. Dites « cat » et finissez sur le T. Rien ne vient après.',
            '',
            'Vous vous souvenez de l\'idée des sons voisés et non voisés, avec la main sur la gorge ? Eh bien, la revoilà. « Rice » se termine par un S non voisé, juste de l\'air. « Rise » se termine par un Z voisé, avec le bourdonnement. Cette toute petite différence change la prononciation du mot, et le sens du mot. Il en va de même pour « pick » et « pig », « safe » et « save », « seat » et « seed », et « price » et « prize ».',
            '',
            'Passons maintenant aux groupes de consonnes. Un cluster, c\'est deux sons consonnes ou plus ensemble, sans voyelle entre eux. La langue anglaise les adore, et ils sont très courants. Ils peuvent apparaître au début d\'un mot, comme « play », « black », « small », « street », « spring », et l\'astuce, c\'est de prononcer chaque consonne clairement, sans ajouter une voyelle en plus entre elles. Par exemple, dans « street », vous passez sans à-coup du S au T, puis au R. « Street ». Ne laissez pas une voyelle en plus s\'y glisser.',
            '',
            'Les groupes de consonnes sont encore plus courants à la fin des mots. « Desk », « help », « hand », « next », « want ». Les groupes les plus longs ont trois, voire quatre consonnes. « Friends », « thanks », « texts », « months ». Prenez votre temps avec ceux-là, et ne baissez pas les bras s\'ils vous semblent un peu maladroits au début. « Clothes » en est un bon exemple. C\'est là que les francophones laissent souvent tomber une des consonnes, ou essaient de glisser une petite voyelle entre les consonnes. Ces deux choses changent le mot. Ce mot n\'a qu\'une seule syllabe. Toutes les consonnes se prononcent, et il contient le fameux son au milieu. Au total, c\'est donc un mot très difficile à prononcer correctement pour les francophones.',
            '',
            'Parfois, comme dans le mot « clothes », vous regardez un mot et vous voyez une voyelle dans l\'orthographe, mais en fait vous ne l\'entendez pas. Le mot a l\'air d\'avoir deux syllabes, « clothes », mais il n\'en a qu\'une, « clothes », et il se termine par un groupe de consonnes.',
            '',
            'Vous le savez déjà grâce à la leçon sur les terminaisons ED. « Asked » en est un exemple, avec tous ces sons consonnes tassés ensemble à la fin.',
            '',
            'Écoutez tous les exemples ci-dessous et répétez-les. Vous souvenez-vous de mon conseil au début du cours ? C\'était de lire d\'abord chaque mot à voix haute, puis d\'écouter l\'extrait audio, afin de voir quelles sont vos habitudes de prononciation actuelles, et de partir de là. Mais bravo ! Vous avez déjà vu tous les sons vocaliques et consonantiques délicats de l\'anglais, et dans la prochaine section nous passerons à l\'accentuation et au rythme.',
          ].join('\n'),
          'video-3.5.mp4'
        ),
      ],
    },
    {
      id: 'rhythm',
      title: 'Word stress, sentence stress and rhythm',
      summary: 'About X minutes.',
      lessons: [
        lesson(
          'rhythm-word-stress',
          '4.1 Word stress',
          [
            'Welcome to the fourth section of this pronunciation course: stress and rhythm. We\'ve worked on vowels and consonants, and now we\'re going to put words and sentences together, using the correct stress patterns. This is one of the biggest things that makes English sound like English.',
            '',
            'Let\'s start with word stress. Every English word with more than one syllable has one syllable that is stronger than the others. That\'s the stressed syllable. Think about the word "syllable", which has three syllables. We stress on the first syllable. If we stress on the second syllable, or the third syllable, the pronunciation of the word sounds strange. This is a very difficult concept to grasp for many French speakers, as the French language is much more even, generally without stress on particular syllables. Think about a word that is spelt the same in both English and French, like the word "important", for example. The French pronunciation is even. The syllables have the same amount of stress, but in English it\'s the second syllable that is strong, and the first and the third are weaker. "Important."',
            '',
            'You\'ve already seen that when words are written phonetically, there is an apostrophe before the stressed syllable. So if you look up a word online or in a dictionary, you\'ll be able to see the stress pattern. In this section of the course, I will also show the syllables marked as the letter O. A capital letter O for stressed syllables, and a lower-case letter O for unstressed syllables.',
            '',
            'Stress isn\'t simply about speaking louder. It\'s a combination of different things: loudness, pitch, length, and vowel clarity. The stressed syllable is a little higher, a little longer, a little louder, and it has a clear, full vowel. The unstressed syllables aren\'t silent or important. They\'re just less prominent, kind of like the background that makes the strong syllables stand out.',
            '',
            'Do you remember the banana from the schwa lesson? "Banana" has three syllables, and the middle one is stressed. This stressed syllable keeps its full vowel, and the weak ones become schwas. So stress doesn\'t only change how long or how loud a syllable is, it can also change the unstressed vowels too.',
            '',
            'Stress can even change the meaning of a word. If it\'s a noun, "record", as in "I bought a new record", the stress is on the first syllable: "record". If it\'s the verb form, "to record", as in "The artist has recorded a new album", the stress moves to the second syllable: "record". The same thing happens with the noun "present", to give someone a present, and the verb form "to present", to demonstrate or to show something. These words have the same spelling, but a different function, and different stress.',
            '',
            'Stress can also move to a different syllable when a word gets longer. "Photograph" has the stress on the first syllable, but "photographer" has it on the second.',
            '',
            'So how do you know where the stress goes? Well, unfortunately, it\'s not easy to know. The best method is to learn the stress together with each word. There\'s no single rule that covers every word, although there are some useful patterns. For example, words ending in "shun", T-I-O-M, are stressed on the syllable just before the ending. For example, "information", "education", and "communication". And words ending in EE or WER have the stress on the final syllable, such as "employee", "refugee", "engineer" and "volunteer".',
            '',
            'Listen to the examples below. Practise the pattern first, following the big and small O\'s. You can clap your hands or hum if it helps. For example, for "information". After practising the pattern on its own, apply it to each word, reading them aloud and then listening to the audio clips.',
          ].join('\n'),
          clips('rhythm-word-stress', [
            { label: 'syllable', phonetics: '/ˈsɪləbl/ = Ooo', group: 'Word stress' },
            { label: 'important', phonetics: '/ɪmˈpɔːtənt/ = oOo', group: 'Word stress' },
            { label: 'banana', phonetics: '/bəˈnɑːnə/ = oOo', group: 'Word stress' },
            { label: 'a record', spoken: 'a-record', phonetics: '/ˈrekɔːd/ = Oo', group: 'Word stress' },
            { label: 'to record', spoken: 'to-record', phonetics: '/rɪˈkɔːd/ = oO', group: 'Word stress' },
            { label: 'a present', spoken: 'a-present', phonetics: '/ˈprezənt/ = Oo', group: 'Word stress' },
            { label: 'to present', spoken: 'to-present', phonetics: '/prɪˈzent/ = oO', group: 'Word stress' },
            { label: 'photograph', phonetics: '/ˈfəʊtəɡrɑːf/ = Ooo', group: 'Word stress' },
            { label: 'photographer', phonetics: '/fəˈtɒɡrəfə/ = oOoo', group: 'Word stress' },
            { label: 'information', phonetics: '/ˌɪnfəˈmeɪʃn/ = ooOo', group: 'Word stress' },
            { label: 'education', phonetics: '/ˌedʒuˈkeɪʃn/ = ooOo', group: 'Word stress' },
            { label: 'communication', phonetics: '/kəˌmjuːnɪˈkeɪʃn/ = oooOo', group: 'Word stress' },
            { label: 'employee', phonetics: '/ˌemplɔɪˈiː/ = ooO', group: 'Word stress' },
            { label: 'refugee', phonetics: '/ˌrefjuˈdʒiː/ = ooO', group: 'Word stress' },
            { label: 'engineer', phonetics: '/ˌendʒɪˈnɪə/ = ooO', group: 'Word stress' },
            { label: 'volunteer', phonetics: '/ˌvɒlənˈtɪə/ = ooO', group: 'Word stress' },
          ]),
          [],
          null,
          [],
          [],
          [
            'Bienvenue dans la quatrième section de ce cours de prononciation : l\'accentuation et le rythme. Nous avons travaillé les voyelles et les consonnes, et maintenant nous allons assembler les mots et les phrases, avec les bons schémas d\'accentuation. C\'est l\'une des choses les plus importantes qui font que l\'anglais sonne comme de l\'anglais.',
            '',
            'Commençons par l\'accentuation des mots. Chaque mot anglais de plus d\'une syllabe a une syllabe plus forte que les autres. C\'est la syllabe accentuée. Pensez au mot « syllable », qui a trois syllabes. Nous accentuons la première syllabe. Si nous accentuons la deuxième syllabe, ou la troisième syllabe, la prononciation du mot semble étrange. C\'est un concept très difficile à saisir pour beaucoup de francophones, car le français est beaucoup plus régulier, en général sans accent sur une syllabe en particulier. Pensez à un mot qui s\'écrit de la même façon en anglais et en français, comme le mot « important », par exemple. La prononciation française est régulière. Les syllabes ont la même force, mais en anglais, c\'est la deuxième syllabe qui est forte, et la première et la troisième sont plus faibles. « Important. »',
            '',
            'Vous avez déjà vu que, quand les mots sont écrits en phonétique, il y a une apostrophe avant la syllabe accentuée. Donc, si vous cherchez un mot en ligne ou dans un dictionnaire, vous pourrez voir le schéma d\'accentuation. Dans cette section du cours, je montrerai aussi les syllabes marquées avec la lettre O. Un O majuscule pour les syllabes accentuées, et un O minuscule pour les syllabes non accentuées.',
            '',
            'L\'accentuation ne consiste pas simplement à parler plus fort. C\'est une combinaison de différentes choses : le volume, la hauteur, la durée, et la clarté de la voyelle. La syllabe accentuée est un peu plus haute, un peu plus longue, un peu plus forte, et elle a une voyelle claire et pleine. Les syllabes non accentuées ne sont pas silencieuses, ni importantes. Elles sont seulement moins en avant, un peu comme l\'arrière-plan qui fait ressortir les syllabes fortes.',
            '',
            'Vous vous souvenez de la banane de la leçon sur le schwa ? « Banana » a trois syllabes, et celle du milieu est accentuée. Cette syllabe accentuée garde sa voyelle pleine, et les syllabes faibles deviennent des schwas. Donc l\'accentuation ne change pas seulement la durée ou le volume d\'une syllabe, elle peut aussi changer les voyelles non accentuées.',
            '',
            'L\'accentuation peut même changer le sens d\'un mot. S\'il s\'agit du nom « record », comme dans « I bought a new record », l\'accent est sur la première syllabe : « record ». S\'il s\'agit de la forme verbale « to record », comme dans « The artist has recorded a new album », l\'accent passe sur la deuxième syllabe : « record ». Il en va de même pour le nom « present », offrir un cadeau à quelqu\'un, et la forme verbale « to present », démontrer ou montrer quelque chose. Ces mots ont la même orthographe, mais une fonction différente, et une accentuation différente.',
            '',
            'L\'accent peut aussi se déplacer sur une autre syllabe quand un mot s\'allonge. « Photograph » a l\'accent sur la première syllabe, mais « photographer » l\'a sur la deuxième.',
            '',
            'Alors, comment savoir où va l\'accent ? Eh bien, malheureusement, ce n\'est pas facile à savoir. La meilleure méthode est d\'apprendre l\'accent en même temps que chaque mot. Il n\'y a pas une seule règle qui couvre tous les mots, même s\'il existe quelques schémas utiles. Par exemple, les mots qui se terminent par « shun », T-I-O-M, sont accentués sur la syllabe juste avant la terminaison. Par exemple, « information », « education » et « communication ». Et les mots qui se terminent par EE ou WER ont l\'accent sur la dernière syllabe, comme « employee », « refugee », « engineer » et « volunteer ».',
            '',
            'Écoutez les exemples ci-dessous. Exercez-vous d\'abord au schéma, en suivant les grands et les petits O. Vous pouvez frapper dans vos mains ou fredonner si cela vous aide. Par exemple, pour « information ». Après avoir travaillé le schéma seul, appliquez-le à chaque mot, en les lisant à voix haute, puis en écoutant les extraits audio.',
          ].join('\n'),
          'video-4.1.mp4'
        ),
        lesson(
          'rhythm-sentence-stress',
          '4.2 Sentence stress and rhythm',
          [
            'In the last lesson, we looked at word stress, giving emphasis to one syllable in each word. So we know that syllables within words have stress, but did you know that words within a sentence also have stress? Sentence stress, or rhythm, is what we\'re going to look at in this lesson. In a sentence, the words don\'t all have the same job, so in English they don\'t all have the same strength.',
            '',
            'If I say the sentence, "We moved to the Var in 2021", certain words are more important than others. The words "moved", "Var" and "2021" are the key words, and so they\'re stressed. First, if I cut out the unstressed words and just say the stressed ones, "moved", "Var", "2021", you will probably understand the gist of what I\'m talking about, even though the sentence is no longer grammatically correct. However, if I cut out the stressed words, the most important words, we\'re left with "we", "to", "the", "in" and "and", and people have no idea what I\'m talking about.',
            '',
            'So, here\'s the key idea. Stop giving every word equal importance. Make the important parts stand out, and let the other parts become lighter and weaker. The strong words are like the beats of the sentence, giving the language its rhythm.',
            '',
            'And how do we know which words are the important ones? Well, content words are usually stressed. These are the words that carry the meaning: nouns, main verbs, adjectives and adverbs. Function words give the sentence its grammatical structure: articles, prepositions, pronouns and auxiliary verbs. These are usually weak and quick.',
            '',
            'Listen to another sentence. "I want to go to the shops." The words "want", "go" and "shops" are the most important words, the stressed words. So even though the sentence has seven words, it sounds like three beats, because only three of the words are stressed. "I want to go to the shops." "I want to go to the shops."',
            '',
            'The weak, unstressed words often lose their full vowel. "To" becomes a quick "tuh", "a" becomes "uh", "of" becomes "uhv", and so on. This is our friend the schwa at work again, and its lazy pronunciation is completely normal in spoken English.',
            '',
            'Let\'s listen to the shape, the rhythm, of a few sentences. "She\'s gone to London." "Gone" and "London" carry the sentence. "She\'s" and "to" are light. "Would you like a cup of tea?" "Like", "cup" and "tea" are the beats. The other words are weak.',
            '',
            'Sentence stress isn\'t only about rhythm, it\'s also about meaning. Listen to this sentence, and how the meaning changes depending on the word I stress. "I didn\'t say he stole the money." Someone else said it. "I didn\'t say he stole the money." I absolutely deny saying it. "I didn\'t say he stole the money." Someone else stole it. "I didn\'t say he stole the money." He stole something else. So it\'s the same words, but four different messages, just by moving the stress.',
            '',
            'However, be careful not to overdo this. If you stress too many syllables or too many words, it can make you sound angry or regressive. In English, the stress is something you choose, so choose only the words that matter.',
            '',
            'One more thing: intonation, the music of the sentence. Your voice doesn\'t stay on one note. It goes up and down, and the biggest movement usually happens on the last important word. In a statement, the voice usually falls at the end. "We\'re meeting at the station." Falling. In a yes-no question, it usually rises. "Are you coming tonight?" Rising. And intonation shows your attitude too. A flat, even voice can sound bored, while a lively voice sounds interested and friendly.',
            '',
            'Have a look at the sentences under the video. Read them aloud and tap only the strong words. Then you can reveal the sentence stress by clicking on the Reveal stress buttons. Finally, you can listen to the audio clips and repeat the sentences as many times as you need.',
          ].join('\n'),
          clips('rhythm-sentence-stress', [
            { label: 'We moved to the Var in 2021.', phonetics: '/wi ˈmuːvd tə ðə ˈvɑː ɪn ˈtwenti ˌtwentiwʌn/', stress: 'o O o o O o OoOoo', group: 'Sentence stress' },
            { label: 'I want to go to the shops.', phonetics: '/aɪ ˈwɒnt tə ˈɡəʊ tə ðə ˈʃɒps/', stress: 'o O o O o o O', group: 'Sentence stress' },
            { label: 'She\'s gone to London.', phonetics: '/ʃiːz ˈɡɒn tə ˈlʌndən/', stress: 'o O o Oo', group: 'Sentence stress' },
            { label: 'Would you like a cup of tea?', phonetics: '/wʊdʒu ˈlaɪk ə ˈkʌp əv ˈtiː/', stress: 'o o O o O o O', group: 'Sentence stress' },
            { label: 'We\'re meeting at the station.', phonetics: '/wɪə ˈmiːtɪŋ ət ðə ˈsteɪʃn/', stress: 'o Oo o o Oo', group: 'Sentence stress' },
            { label: 'Are you coming tonight?', phonetics: '/ə ju ˈkʌmɪŋ təˈnaɪt/', stress: 'o o Oo oO', group: 'Sentence stress' },
            { label: 'She works in Paris.', phonetics: '/ʃi ˈwɜːks ɪn ˈpærɪs/', stress: 'o O o Oo', group: 'Sentence stress' },
            { label: 'I need a cup of coffee.', phonetics: '/aɪ ˈniːd ə ˈkʌp əv ˈkɒfi/', stress: 'o O o O o Oo', group: 'Sentence stress' },
            { label: 'He bought a new car.', phonetics: '/hi ˈbɔːt ə ˈnjuː ˈkɑː/', stress: 'o O o O O', group: 'Sentence stress' },
            { label: 'I\'ll call you tomorrow.', phonetics: '/aɪl ˈkɔːl ju təˈmɒrəʊ/', stress: 'o O o oOo', group: 'Sentence stress' },
          ]),
          [],
          null,
          [],
          [],
          [
            'Dans la leçon précédente, nous avons vu l\'accentuation des mots, en mettant l\'accent sur une syllabe dans chaque mot. Nous savons donc que les syllabes à l\'intérieur des mots portent un accent, mais saviez-vous que les mots à l\'intérieur d\'une phrase portent aussi un accent ? L\'accentuation de la phrase, ou le rythme, c\'est ce que nous allons voir dans cette leçon. Dans une phrase, les mots n\'ont pas tous le même rôle, donc en anglais ils n\'ont pas tous la même force.',
            '',
            'Si je dis la phrase « We moved to the Var in 2021 », certains mots sont plus importants que d\'autres. Les mots « moved », « Var » et « 2021 » sont les mots clés, et ils sont donc accentués. D\'abord, si je retire les mots non accentués et que je ne dis que les mots accentués, « moved », « Var », « 2021 », vous comprendrez probablement l\'essentiel de ce dont je parle, même si la phrase n\'est plus grammaticalement correcte. En revanche, si je retire les mots accentués, les mots les plus importants, il reste « we », « to », « the », « in » et « and », et les gens n\'ont aucune idée de ce dont je parle.',
            '',
            'Voici donc l\'idée essentielle. Arrêtez de donner la même importance à chaque mot. Faites ressortir les parties importantes, et laissez les autres devenir plus légères et plus faibles. Les mots forts sont comme les temps de la phrase, et ils donnent à la langue son rythme.',
            '',
            'Et comment savoir quels sont les mots importants ? Eh bien, les mots de contenu sont généralement accentués. Ce sont les mots qui portent le sens : les noms, les verbes principaux, les adjectifs et les adverbes. Les mots grammaticaux donnent à la phrase sa structure : les articles, les prépositions, les pronoms et les auxiliaires. Ils sont généralement faibles et rapides.',
            '',
            'Écoutez une autre phrase. « I want to go to the shops. » Les mots « want », « go » et « shops » sont les plus importants, les mots accentués. Donc, même si la phrase compte sept mots, on entend trois temps, parce que seulement trois des mots sont accentués. « I want to go to the shops. » « I want to go to the shops. »',
            '',
            'Les mots faibles, non accentués, perdent souvent leur voyelle pleine. « To » devient un « tuh » rapide, « a » devient « uh », « of » devient « uhv », et ainsi de suite. C\'est encore notre ami le schwa à l\'œuvre, et cette prononciation paresseuse est tout à fait normale en anglais parlé.',
            '',
            'Écoutons la forme, le rythme, de quelques phrases. « She\'s gone to London. » « Gone » et « London » portent la phrase. « She\'s » et « to » sont légers. « Would you like a cup of tea? » « Like », « cup » et « tea » sont les temps. Les autres mots sont faibles.',
            '',
            'L\'accentuation de la phrase ne concerne pas seulement le rythme, elle concerne aussi le sens. Écoutez cette phrase, et comment le sens change selon le mot que j\'accentue. « I didn\'t say he stole the money. » Quelqu\'un d\'autre l\'a dit. « I didn\'t say he stole the money. » Je nie absolument l\'avoir dit. « I didn\'t say he stole the money. » Quelqu\'un d\'autre l\'a volé. « I didn\'t say he stole the money. » Il a volé autre chose. Ce sont donc les mêmes mots, mais quatre messages différents, simplement en déplaçant l\'accent.',
            '',
            'Cependant, faites attention à ne pas en faire trop. Si vous accentuez trop de syllabes ou trop de mots, vous pouvez avoir l\'air en colère ou régressif. En anglais, l\'accent est quelque chose que vous choisissez, alors ne choisissez que les mots qui comptent.',
            '',
            'Une dernière chose : l\'intonation, la musique de la phrase. Votre voix ne reste pas sur une seule note. Elle monte et elle descend, et le plus grand mouvement se place en général sur le dernier mot important. Dans une affirmation, la voix descend généralement à la fin. « We\'re meeting at the station. » Descendante. Dans une question oui/non, elle monte généralement. « Are you coming tonight? » Montante. Et l\'intonation montre aussi votre attitude. Une voix plate et régulière peut sembler ennuyée, tandis qu\'une voix vivante semble intéressée et amicale.',
            '',
            'Regardez les phrases sous la vidéo. Lisez-les à voix haute et tapez seulement sur les mots forts. Ensuite, vous pouvez révéler l\'accentuation de la phrase en cliquant sur les boutons Reveal stress. Enfin, vous pouvez écouter les extraits audio et répéter les phrases autant de fois que vous en avez besoin.',
          ].join('\n'),
          'video-4.2.mp4'
        ),
      ],
    },
    {
      id: 'tricky-words',
      title: 'Words that trick French speakers',
      summary: 'About X minutes.',
      lessons: [
        lesson(
          'tricky-familiar',
          '5.1 Heteronyms and Homophones',
          [
            'Welcome to section 5 of this pronunciation course, which looks at specific words that may cause confusion for French speakers, and also a lot of English speakers, if we\'re honest. In this lesson, we\'re going to look at heteronyms, words that have the same spelling but different pronunciation, and homophones, words that have a different spelling but the same pronunciation.',
            '',
            'Let\'s start with heteronyms. Same spelling, different pronunciation. We\'ve already looked at how shifting the stress in a word can change the meaning. For example, "present". "We need to buy a birthday present for your mum." Or "present". "She\'s going to present her idea at the next staff meeting." But sometimes it has nothing to do with stress. We can have a single-syllable word that can be pronounced in different ways. Think about the verb "read". This word is pronounced differently depending on whether it\'s in the present or past tense, even though the spelling is the same. "I read the news every morning", present tense, or "I read a great book in the summer holidays", past tense. There are quite a few of these, words that are spelt the same but pronounced differently. For example, the word B-O-W. "I tied a pink bow in my daughter\'s hair", or the violinist took a bow at the end of the concert. The word L-I-V-E. "I live in a small village", or the live stream has just started. Even the common word "number" can be pronounced differently depending on the context. "My arm became number after the second injection." There are even a couple of words where the pronunciation changes with a capital letter. "I need to polish my car", or "I love Polish food." "He\'s reading the second Harry Potter book", or the head office is in Reading. You\'ll find more examples in the lists below.',
            '',
            'Now, onto homophones. These are words that have different spellings, but the same pronunciation. And these are often the words that confuse even native speakers. For example, the ones I constantly see being misused are there, their and they\'re. "The bank is over there." "We\'re going to their house." "They\'re from Brazil." Also, your and you\'re. "Is this your bag?" "I think you\'re going to win." There is also "ate". "I ate an apple", and "eight". "It starts at eight o\'clock." "Allowed." "The kids are not allowed to watch TV during the week." And "aloud". "Read the text aloud." And many, many more. Again, you\'ll find examples in the lists below.',
            '',
            'As I have put this list together, I have realised that there are a lot more heteronyms and homophones in the English language than I had initially thought. The English language really does enjoy making life difficult for learners sometimes. So good luck working through these lists.',
          ].join('\n'),
          clips('tricky-familiar', [
            ...twoSounds('pairs:Same spelling, different pronunciation (heteronyms)', [
              { label: "It's a birthday present.", spoken: "It's a birthday present.", phonetics: '/ˈprezənt/', focus: 'present' },
              { label: 'She will present her idea.', spoken: 'She will present her idea.', phonetics: '/prɪˈzent/', focus: 'present' },
              { label: 'I like to read the newspaper on the train.', spoken: 'I like to read the newspaper on the train.', phonetics: '/riːd/', focus: 'read' },
              { label: 'I read it yesterday.', spoken: 'I read it yesterday.', phonetics: '/red/', focus: 'read' },
              { label: 'I live in a small village.', spoken: 'I live in a small village.', phonetics: '/lɪv/', focus: 'live' },
              { label: 'The live stream has started.', spoken: 'The live stream has started.', phonetics: '/laɪv/', focus: 'live' },
              { label: 'Please lead the way.', spoken: 'Please lead the way.', phonetics: '/liːd/', focus: 'lead' },
              { label: 'The pipe is made of lead.', spoken: 'The pipe is made of lead.', phonetics: '/led/', focus: 'lead' },
              { label: 'The wind is strong today.', spoken: 'The wind is strong today.', phonetics: '/wɪnd/', focus: 'wind' },
              { label: 'Please wind the clock.', spoken: 'Please wind the clock.', phonetics: '/waɪnd/', focus: 'wind' },
              { label: 'He cleaned the wound.', spoken: 'He cleaned the wound.', phonetics: '/wuːnd/', focus: 'wound' },
              { label: 'She wound the rope.', spoken: 'She wound the rope.', phonetics: '/waʊnd/', focus: 'wound' },
              { label: 'Please stay close.', spoken: 'Please stay close.', phonetics: '/kləʊs/', focus: 'close' },
              { label: 'Please close the door.', spoken: 'Please close the door.', phonetics: '/kləʊz/', focus: 'close' },
              { label: "That's no excuse.", spoken: "That's no excuse.", phonetics: '/ɪkˈskjuːs/', focus: 'excuse' },
              { label: 'Please excuse me.', spoken: 'Please excuse me.', phonetics: '/ɪkˈskjuːz/', focus: 'excuse' },
              { label: 'Wait by the entrance.', spoken: 'Wait by the entrance.', phonetics: '/ˈentrəns/', focus: 'entrance' },
              { label: 'The music will entrance you.', spoken: 'The music will entrance you.', phonetics: '/ɪnˈtrɑːns/', focus: 'entrance' },
              { label: 'I need to polish the car.', spoken: 'I need to polish the car.', phonetics: '/ˈpɒlɪʃ/', focus: 'polish' },
              { label: 'I love Polish food.', spoken: 'I love Polish food.', phonetics: '/ˈpəʊlɪʃ/', focus: 'Polish' },
              { label: "That's nice.", spoken: "That's nice.", phonetics: '/naɪs/', focus: 'nice' },
              { label: 'We flew to Nice.', spoken: 'We flew to Nice.', phonetics: '/niːs/', focus: 'Nice' },
              { label: 'She loves reading.', spoken: 'She loves reading.', phonetics: '/ˈriːdɪŋ/', focus: 'reading' },
              { label: 'The office is in Reading.', spoken: 'The office is in Reading.', phonetics: '/ˈredɪŋ/', focus: 'Reading' },
            ]),
            ...sameSound('Same pronunciation, different spelling (homophones)', [
              { words: ['there', 'their', "they're"], phonetics: '/ðeə/' },
              { words: ['by', 'buy', 'bye'], phonetics: '/baɪ/' },
              { words: ['to', 'too', 'two'], phonetics: '/tuː/' },
              { words: ['right', 'write', 'rite'], phonetics: '/raɪt/' },
              { words: ['for', 'four', 'fore'], phonetics: '/fɔː/' },
              { words: ['your', "you're"], phonetics: '/jɔː/' },
              { words: ['ate', 'eight'], phonetics: '/eɪt/' },
              { words: ['allowed', 'aloud'], phonetics: '/əˈlaʊd/' },
              { words: ['be', 'bee'], phonetics: '/biː/' },
              { words: ['blew', 'blue'], phonetics: '/bluː/' },
              { words: ['bored', 'board'], phonetics: '/bɔːd/' },
              { words: ['break', 'brake'], phonetics: '/breɪk/' },
              { words: ['cell', 'sell'], phonetics: '/sel/' },
              { words: ['chews', 'choose'], phonetics: '/tʃuːz/' },
              { words: ['dear', 'deer'], phonetics: '/dɪə/' },
              { words: ['die', 'dye'], phonetics: '/daɪ/' },
              { words: ['flour', 'flower'], phonetics: '/ˈflaʊə/' },
              { words: ['genes', 'jeans'], phonetics: '/dʒiːnz/' },
              { words: ['great', 'grate'], phonetics: '/ɡreɪt/' },
              { words: ['groan', 'grown'], phonetics: '/ɡrəʊn/' },
              { words: ['guessed', 'guest'], phonetics: '/ɡest/' },
              { words: ['here', 'hear'], phonetics: '/hɪə/' },
              { words: ['higher', 'hire'], phonetics: '/ˈhaɪə/' },
              { words: ['hole', 'whole'], phonetics: '/həʊl/' },
              { words: ['knight', 'night'], phonetics: '/naɪt/' },
              { words: ['know', 'no'], phonetics: '/nəʊ/' },
              { words: ['knew', 'new'], phonetics: '/njuː/' },
              { words: ['mail', 'male'], phonetics: '/meɪl/' },
              { words: ['meat', 'meet'], phonetics: '/miːt/' },
              { words: ['muscle', 'mussel'], phonetics: '/ˈmʌsl/' },
              { words: ['none', 'nun'], phonetics: '/nʌn/' },
              { words: ['one', 'won'], phonetics: '/wʌn/' },
              { words: ['peace', 'piece'], phonetics: '/piːs/' },
              { words: ['plain', 'plane'], phonetics: '/pleɪn/' },
              { words: ['profit', 'prophet'], phonetics: '/ˈprɒfɪt/' },
              { words: ['rap', 'wrap'], phonetics: '/ræp/' },
              { words: ['sail', 'sale'], phonetics: '/seɪl/' },
              { words: ['tail', 'tale'], phonetics: '/teɪl/' },
              { words: ['threw', 'through'], phonetics: '/θruː/' },
              { words: ['waist', 'waste'], phonetics: '/weɪst/' },
              { words: ['wait', 'weight'], phonetics: '/weɪt/' },
              { words: ['weak', 'week'], phonetics: '/wiːk/' },
              { words: ['weather', 'whether'], phonetics: '/ˈweðə/' },
              { words: ['pair', 'pear'], phonetics: '/peə/' },
            ]),
          ]),
          [],
          null,
          [],
          [],
          [
            'Bienvenue dans la section 5 de ce cours de prononciation, qui porte sur des mots précis pouvant prêter à confusion pour les francophones, et aussi pour beaucoup d\'anglophones, si nous sommes honnêtes. Dans cette leçon, nous allons voir les hétéronymes, des mots qui ont la même orthographe mais une prononciation différente, et les homophones, des mots qui ont une orthographe différente mais la même prononciation.',
            '',
            'Commençons par les hétéronymes. Même orthographe, prononciation différente. Nous avons déjà vu que déplacer l\'accent dans un mot peut changer le sens. Par exemple, « present ». « We need to buy a birthday present for your mum. » Ou « present ». « She\'s going to present her idea at the next staff meeting. » Mais parfois, cela n\'a rien à voir avec l\'accent. Un mot d\'une seule syllabe peut se prononcer de différentes façons. Pensez au verbe « read ». Ce mot se prononce différemment selon qu\'il est au présent ou au passé, même si l\'orthographe est la même. « I read the news every morning », au présent, ou « I read a great book in the summer holidays », au passé. Il y en a un certain nombre, des mots qui s\'écrivent de la même façon mais se prononcent différemment. Par exemple, le mot B-O-W. « I tied a pink bow in my daughter\'s hair », ou « the violinist took a bow at the end of the concert ». Le mot L-I-V-E. « I live in a small village », ou « the live stream has just started ». Même le mot courant « number » peut se prononcer différemment selon le contexte. « My arm became number after the second injection. » Il y a même quelques mots dont la prononciation change avec une majuscule. « I need to polish my car », ou « I love Polish food. » « He\'s reading the second Harry Potter book », ou « the head office is in Reading ». Vous trouverez d\'autres exemples dans les listes ci-dessous.',
            '',
            'Passons maintenant aux homophones. Ce sont des mots qui ont des orthographes différentes, mais la même prononciation. Et ce sont souvent les mots qui troublent même les locuteurs natifs. Par exemple, ceux que je vois constamment mal employés sont there, their et they\'re. « The bank is over there. » « We\'re going to their house. » « They\'re from Brazil. » Aussi, your et you\'re. « Is this your bag? » « I think you\'re going to win. » Il y a aussi « ate ». « I ate an apple », et « eight ». « It starts at eight o\'clock. » « Allowed. » « The kids are not allowed to watch TV during the week. » Et « aloud ». « Read the text aloud. » Et beaucoup, beaucoup d\'autres. Là encore, vous trouverez des exemples dans les listes ci-dessous.',
            '',
            'En préparant cette liste, je me suis rendu compte qu\'il y a beaucoup plus d\'hétéronymes et d\'homophones en anglais que je ne le pensais au départ. L\'anglais aime vraiment parfois compliquer la vie des apprenants. Alors, bon courage pour travailler ces listes.',
          ].join('\n'),
          'video-5.1.mp4'
        ),
        lesson(
          'tricky-unexpected',
          '5.2 Common English words with unexpected pronunciation',
          [
            'Welcome back. In this lesson, we\'re going to look at English words that simply don\'t sound the way they look. Some of them even catch native speakers out, so don\'t be too hard on yourself.',
            '',
            'Let\'s start with a group of words that have two forms, words which end with the letters A-T-E. Many people look at these words and think that the pronunciation of A-T-E is like the number eight. Well, sometimes it is. When the word is a verb, the ending is full and clear, like the number eight. However, when this A-T-E is at the end of a noun or an adjective, it\'s weak and quick, like "uh". It\'s the schwa again.',
            '',
            'Listen to the difference in these two sentences. "Please separate the egg whites from the egg yolks", and "We sleep in separate rooms." Notice that when "separate" is a verb, it has the strong ending, like the number, but when it\'s an adjective, that famous schwa is back again. "Separate." Here\'s another example. "It was a deliberate mistake." That\'s the adjective. Or "The jury will deliberate for two hours", and that\'s the verb. There are many more examples in the list below.',
            '',
            'Now let\'s look at some more examples of words that sound nothing like their spelling. English is full of them, and the only way to deal with them is to meet them one at a time.',
            '',
            'Take the day of the week, "Wednesday". It looks like "Wed-nes-day", but we say "Wednesday", with no D sound and only two syllables. Or "chocolate". There are three syllables in the spelling, but in British English we usually just say two. "Chocolate." The same thing happens with "uncomfortable". Instead of five syllables, most people say four.',
            '',
            'And don\'t even get me started on silent letters. "Island" has a silent S, "answer" has a silent W, "knocked" has a silent K, "iron" has a silent R. The list goes on.',
            '',
            'As you can see, English spelling really can be unpredictable, and it often hides what\'s really going on with the pronunciation. So the best approach is to listen to a word first, and then check the spelling. Have fun with the lists below, and don\'t forget to practise out loud. Your mouth needs the exercise just as much as your brain.',
          ].join('\n'),
          clips('tricky-unexpected', [
            ...twoSounds('pairs:Words ending in -ate', [
              { label: 'We sleep in separate rooms.', spoken: 'We sleep in separate rooms.', phonetics: '/ˈseprət/', focus: 'separate' },
              { label: 'Please separate the eggs.', spoken: 'Please separate the eggs.', phonetics: '/ˈsepəreɪt/', focus: 'separate' },
              { label: 'It was a deliberate mistake.', spoken: 'It was a deliberate mistake.', phonetics: '/dɪˈlɪbərət/', focus: 'deliberate' },
              { label: 'The jury will deliberate.', spoken: 'The jury will deliberate.', phonetics: '/dɪˈlɪbəreɪt/', focus: 'deliberate' },
              { label: 'The pace was moderate.', spoken: 'The pace was moderate.', phonetics: '/ˈmɒdərət/', focus: 'moderate' },
              { label: 'She will moderate the meeting.', spoken: 'She will moderate the meeting.', phonetics: '/ˈmɒdəreɪt/', focus: 'moderate' },
              { label: 'Ask for an estimate.', spoken: 'Ask for an estimate.', phonetics: '/ˈestɪmət/', focus: 'estimate' },
              { label: 'We estimate the cost.', spoken: 'We estimate the cost.', phonetics: '/ˈestɪmeɪt/', focus: 'estimate' },
              { label: 'She is a graduate.', spoken: 'She is a graduate.', phonetics: '/ˈɡrædʒuət/', focus: 'graduate' },
              { label: 'They graduate in June.', spoken: 'They graduate in June.', phonetics: '/ˈɡrædʒueɪt/', focus: 'graduate' },
            ]),
            { label: 'Wednesday', phonetics: '/ˈwenzdeɪ/', group: 'Words that don\'t sound like their spelling' },
            { label: 'chocolate', phonetics: '/ˈtʃɒklət/', group: 'Words that don\'t sound like their spelling' },
            { label: 'island', phonetics: '/ˈaɪlənd/', group: 'Words that don\'t sound like their spelling' },
            { label: 'answer', phonetics: '/ˈɑːnsə/', group: 'Words that don\'t sound like their spelling' },
            { label: 'knocked', phonetics: '/nɒkt/', group: 'Words that don\'t sound like their spelling' },
            { label: 'iron', phonetics: '/ˈaɪən/', group: 'Words that don\'t sound like their spelling' },
            { label: 'colleague', phonetics: '/ˈkɒliːɡ/', group: 'Words that don\'t sound like their spelling' },
            { label: 'though', phonetics: '/ðəʊ/', group: 'Words that don\'t sound like their spelling' },
            { label: 'through', phonetics: '/θruː/', group: 'Words that don\'t sound like their spelling' },
            { label: 'thought', phonetics: '/θɔːt/', group: 'Words that don\'t sound like their spelling' },
            { label: 'enough', phonetics: '/ɪˈnʌf/', group: 'Words that don\'t sound like their spelling' },
            { label: 'cough', phonetics: '/kɒf/', group: 'Words that don\'t sound like their spelling' },
            { label: 'thorough', phonetics: '/ˈθʌrə/', group: 'Words that don\'t sound like their spelling' },
            { label: 'throughout', phonetics: '/θruːˈaʊt/', group: 'Words that don\'t sound like their spelling' },
            { label: 'healthy', phonetics: '/ˈhelθi/', group: 'Words that don\'t sound like their spelling' },
            { label: 'squirrel', phonetics: '/ˈskwɪrəl/', group: 'Words that don\'t sound like their spelling' },
            { label: 'rural', phonetics: '/ˈrʊərəl/', group: 'Words that don\'t sound like their spelling' },
            { label: 'clothes', phonetics: '/kləʊðz/', group: 'Words that don\'t sound like their spelling' },
          ]),
          [],
          null,
          [],
          [],
          [
            'Bon retour. Dans cette leçon, nous allons voir des mots anglais qui ne se prononcent tout simplement pas comme ils s\'écrivent. Certains d\'entre eux piègent même les locuteurs natifs, alors ne soyez pas trop sévère avec vous-même.',
            '',
            'Commençons par un groupe de mots qui ont deux formes, les mots qui se terminent par les lettres A-T-E. Beaucoup de gens regardent ces mots et pensent que la prononciation de A-T-E est comme le chiffre eight. Eh bien, parfois, c\'est le cas. Quand le mot est un verbe, la terminaison est pleine et claire, comme le chiffre eight. En revanche, quand ce A-T-E est à la fin d\'un nom ou d\'un adjectif, elle est faible et rapide, comme « uh ». C\'est encore le schwa.',
            '',
            'Écoutez la différence dans ces deux phrases. « Please separate the egg whites from the egg yolks », et « We sleep in separate rooms. » Remarquez que lorsque « separate » est un verbe, il a la terminaison forte, comme le chiffre, mais lorsqu\'il est adjectif, ce fameux schwa est de retour. « Separate. » Voici un autre exemple. « It was a deliberate mistake. » C\'est l\'adjectif. Ou « The jury will deliberate for two hours », et ça, c\'est le verbe. Vous trouverez beaucoup d\'autres exemples dans la liste ci-dessous.',
            '',
            'Maintenant, regardons d\'autres exemples de mots qui ne ressemblent pas du tout à leur orthographe. L\'anglais en est plein, et la seule façon de s\'en sortir est de les rencontrer un par un.',
            '',
            'Prenez le jour de la semaine, « Wednesday ». On dirait « Wed-nes-day », mais nous disons « Wednesday », sans le son D et avec seulement deux syllabes. Ou « chocolate ». Il y a trois syllabes dans l\'orthographe, mais en anglais britannique nous n\'en disons généralement que deux. « Chocolate. » La même chose se produit avec « uncomfortable ». Au lieu de cinq syllabes, la plupart des gens en disent quatre.',
            '',
            'Et je ne vous parle même pas des lettres muettes. « Island » a un S muet, « answer » a un W muet, « knocked » a un K muet, « iron » a un R muet. La liste continue.',
            '',
            'Comme vous pouvez le voir, l\'orthographe anglaise peut vraiment être imprévisible, et elle cache souvent ce qui se passe vraiment dans la prononciation. La meilleure approche est donc d\'écouter d\'abord un mot, puis de vérifier l\'orthographe. Amusez-vous avec les listes ci-dessous, et n\'oubliez pas de vous entraîner à voix haute. Votre bouche a besoin de l\'exercice tout autant que votre cerveau.',
          ].join('\n'),
          'video-5.2.mp4'
        ),
      ],
    },
    {
      id: 'together',
      title: 'Putting it all together',
      summary: 'About X minutes.',
      lessons: [
        lesson(
          'together-final',
          '6.1 Final pronunciation practice',
          [
            'Congratulations! You have reached the final section of this pronunciation course. I hope you have enjoyed it and learned a lot, and that you are ready to go out into the world and start practising some of the things we have talked about! I just have two challenges for you before you finish the course and receive your certificate. In the final lesson, you will complete a listening quiz, but before that I have a challenge for you based on the International Phonetic Alphabet. Do you remember right at the beginning of the course I gave you a link to this resource and suggested downloading or printing it so that you could refer to it during the course? Well, it\'s going to be useful to have this to hand for this challenge. Below this video you can see a version of the IPA chart with its 44 symbols; there are also 44 cards featuring different food and drink items. You have guessed it! You need to match each card to the correct sound on the chart. The target sound is highlighted on each card. For example, on the "bacon" card the "b" is highlighted so you have to match it to the "b" sound on the IPA chart. I would recommend starting with the consonants first, as you will probably find these easier to match than the vowels and diphthongs.',
            '',
            'You can drag and drop the cards into position, or you can click on the card and then click on the place you want it to go. If you change your mind, simply click again and the card will go back into the bank. When you are ready, with all 44 food and drink cards in place, you can click the "Check answers" button to see how you have done. You can attempt this as many times as you like, but all 44 cards have to be in the correct position before you can move on to the final lesson. Good luck! And I\'ll see you in the next lesson with a final video!',
          ].join('\n'),
          [],
          [],
          null,
          [],
          [],
          [
            'Félicitations ! Vous avez atteint la dernière section de ce cours de prononciation. J\'espère que vous l\'avez apprécié et que vous avez beaucoup appris, et que vous êtes prêt à aller dans le monde et à commencer à mettre en pratique certaines des choses dont nous avons parlé ! Il me reste juste deux défis pour vous avant que vous terminiez le cours et receviez votre certificat. Dans la dernière leçon, vous ferez un quiz d\'écoute, mais avant cela, j\'ai un défi pour vous, basé sur l\'alphabet phonétique international. Vous souvenez-vous, tout au début du cours, je vous ai donné un lien vers cette ressource et je vous ai suggéré de la télécharger ou de l\'imprimer pour pouvoir vous y reporter pendant le cours ? Eh bien, il va être utile de l\'avoir sous la main pour ce défi. Sous cette vidéo, vous pouvez voir une version du tableau de l\'IPA avec ses 44 symboles ; il y a aussi 44 cartes qui présentent différents aliments et boissons. Vous avez deviné ! Vous devez associer chaque carte au son correct sur le tableau. Le son cible est surligné sur chaque carte. Par exemple, sur la carte « bacon », le « b » est surligné, donc vous devez l\'associer au son « b » sur le tableau de l\'IPA. Je vous recommande de commencer par les consonnes, car vous les trouverez probablement plus faciles à associer que les voyelles et les diphtongues.',
            '',
            'Vous pouvez glisser-déposer les cartes pour les mettre en place, ou cliquer sur la carte, puis cliquer à l\'endroit où vous voulez la placer. Si vous changez d\'avis, cliquez simplement à nouveau et la carte retournera dans la réserve. Quand vous êtes prêt, avec les 44 cartes d\'aliments et de boissons en place, vous pouvez cliquer sur le bouton « Check answers » pour voir votre résultat. Vous pouvez essayer autant de fois que vous le voulez, mais les 44 cartes doivent être à la bonne place avant que vous puissiez passer à la dernière leçon. Bonne chance ! Et je vous retrouve dans la prochaine leçon, avec une dernière vidéo !',
          ].join('\n')
        ),
        lesson(
          'minimal-pairs-quiz',
          '6.2 Minimal pairs quiz',
          [
            'Welcome to the final lesson of the course!',
            '',
            'Before we finish, I\'d like to say a big thank you. Brizzle English School is a small, independent business, so every one of you really matters to us. If you enjoyed the course, a review would mean the world, and if you know a friend or colleague who\'d like to sharpen their pronunciation, please pass on the details. You\'ll find a few links below this video, including our social media. Do follow along, and if you ever want to talk about your English training needs in the future, don\'t hesitate to get in touch.',
            '',
            'Now, onto this final lesson, which is a minimal pairs quiz. Play each of the audio clips from number 1 to number 15 and choose which word you hear from the two options. When you come to the end, check your answers. If you get any of the words wrong, you can try again. When all the answers are green, you can click on the "Finish course" button at the bottom to receive your certificate. Thank you so much!',
          ].join('\n'),
          [],
          [
            { label: 'Facebook', href: 'https://www.facebook.com/brizzleenglish' },
            { label: 'Instagram', href: 'https://www.instagram.com/brizzleenglish/' },
            { label: 'LinkedIn', href: 'https://www.linkedin.com/company/107009437/' },
            { label: 'Brizzle English School', href: 'https://www.brizzle-english.com' },
          ],
          null,
          minimalPairQuiz,
          [],
          [
            'Bienvenue dans la dernière leçon du cours !',
            '',
            'Avant de terminer, je voudrais vous dire un grand merci. Brizzle English School est une petite entreprise indépendante, donc chacun d\'entre vous compte vraiment pour nous. Si vous avez aimé le cours, un avis nous ferait extrêmement plaisir, et si vous connaissez un ami ou un collègue qui aimerait améliorer sa prononciation, merci de lui transmettre les informations. Vous trouverez quelques liens sous cette vidéo, dont nos réseaux sociaux. Suivez-nous, et si vous souhaitez parler de vos besoins en formation d\'anglais à l\'avenir, n\'hésitez pas à nous contacter.',
            '',
            'Passons maintenant à cette dernière leçon, qui est un quiz de paires minimales. Écoutez chacun des extraits audio, du numéro 1 au numéro 15, et choisissez le mot que vous entendez parmi les deux options. Quand vous arrivez à la fin, vérifiez vos réponses. Si vous vous trompez sur un mot, vous pouvez réessayer. Quand toutes les réponses sont vertes, vous pouvez cliquer sur le bouton « Finish course » en bas de la page pour recevoir votre certificat. Merci beaucoup !',
          ].join('\n')
        ),
      ],
    },
  ] satisfies PronunciationModuleContent[],
}
