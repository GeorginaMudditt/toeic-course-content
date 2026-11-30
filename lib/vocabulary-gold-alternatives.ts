/** Extra accepted English answers for gold challenge typing (beyond word_english). */
const GOLD_ALTERNATIVES: Record<string, string[]> = {
  'a1|Seasons & Holidays|Merry Christmas!': ['happy christmas', 'Happy Christmas!'],
  'a1|Places|café': ['cafe'],
  'a1|Food & Drink (B)|ice-cream': ['ice cream', 'icecream'],
  'a1|Food & Drink (B)|ice cream': ['ice-cream', 'icecream'],
  'a1|Travel & Transport|aeroplane': ['airplane', 'plane'],
  'a1|Travel & Transport|airplane': ['aeroplane', 'plane'],
  'a1|Travel & Transport|plane': ['aeroplane', 'airplane'],
  'a1|Home|flat': ['apartment'],
  'a1|Home|toilet': ['WC'],
  'a1|Home|living room': ['lounge'],
  'a1|Nouns|desk': ['office'],
  'a1|Nouns|toy': ['game'],
  'a1|Nouns|mobile phone': ['cellphone', 'cell phone', 'cell-phone'],
  'a1|Verbs (A)|to love': ['to adore'],
  'a1|Verbs (A)|to sit': ['to sit down'],
  'a1|Verbs (B)|to ask': ['to demand'],
  'a1|Verbs (B)|to talk': ['to speak'],
  'a1|Verbs (C)|to answer': ['to respond', 'to reply'],
  'a1|Verbs (C)|to practise': ['to practice'],
  'a1|Verbs (C)|to speak': ['to talk'],
  'a2|Activities (B)|spare time': ['free time'],
  'a2|Adjectives (B)|amazing': ['incredible'],
  'a2|Adjectives (B)|good-looking': ['good looking'],
  'a2|Adjectives (B)|well-known': ['well known'],
  'a2|Arts|hip-hop': ['hip hop'],
  'a2|Buildings|bookshop': ['book shop'],
  'a2|Buildings|chemist': ['pharmacy'],
  'a2|Buildings|lift': ['elevator'],
  'a2|Buildings|secondary school': ['high school'],
  'a2|Buildings|sports centre': ['sports center'],
  'a2|Clothes|earring': ['earing'],
  'a2|Clothes|jewellery': ['jewelery'],
  'a2|Clothes|swimming costume': ['swimsuit'],
  'a2|Clothes|trainers': ['sneakers'],
  'a2|Communication|How about ...?': ['what about ...?', 'what about'],
  'a2|Communication|I don\'t mind': ['i do not mind'],
  'a2|Communication|mistake': ['error'],
  'a2|Communication|surname': ['family name'],
  'a2|Communication|You\'re welcome': ['you are welcome'],
  'a2|Education|headteacher': ['headmaster'],
  'a2|Education|maths': ['mathematics'],
  'a2|Education|pupil': ['student'],
  'a2|Education|term': ['semester'],
  'a2|Education|textbook': ['text book'],
  'a2|Food & Drink (A)|lunchtime': ['lunch time'],
  'a2|Food & Drink (A)|main course': ['main', 'main meal'],
  'a2|Food & Drink (A)|yoghurt': ['yogurt'],
  'a2|Food & Drink (B)|soft drink': ['fizzy drink'],
  'a2|Food & Drink (B)|sweets': ['candy'],
  'a2|Home (A)|carpet': ['rug'],
  'a2|Home (A)|cooker': ['stove'],
  'a2|Home (A)|fridge': ['refridgerator', 'refrigerator'],
  'a2|Home (B)|sitting room': ['living room'],
  'a2|Jobs (A)|writer': ['author'],
  'a2|Jobs (B)|occupation': ['profession', 'job'],
  'a2|Media|advertisement': ['advert'],
  'a2|Media|programme': ['program'],
  'a2|Money|discount': ['reduction'],
  'a2|Money|half-price': ['half price'],
  'a2|Natural World|area': ['region'],
  'a2|Natural World|storm': ['thunderstorm'],
  'a2|Nouns (A)|blackboard': ['board', 'whiteboard'],
  'a2|People|aunt': ['aunty'],
  'a2|People|customer': ['client'],
  'a2|People|grandfather': ['grandpa'],
  'a2|People|grandmother': ['grandma'],
  'a2|People|kid': ['child'],
  'a2|Technology|web page': ['website', 'web site'],
  'a2|Travel (A)|aeroplane': ['plane', 'airplane'],
  'a2|Travel (A)|bicycle': ['bike'],
  'a2|Travel (A)|car park': ['carpark'],
  'a2|Travel (A)|driving licence': ['driving license'],
  'a2|Travel (B)|underground': ['subway'],
  'a2|Verbs (B)|to book': ['to reserve'],
  'b1|Activities (A)|ice skating': ['ice-skating', 'iceskating'],
  'b1|Activities (A)|windsurfing': ['wind-surfing', 'wind surfing'],
  'b1|Activities (B)|coach': ['trainer'],
  'b1|Activities (B)|contest': ['competition'],
  'b1|Activities (B)|ice hockey': ['ice-hockey', 'icehockey'],
  'b1|Adjectives (A)|absent': ['missing'],
  'b1|Adjectives (A)|certain': ['sure'],
  'b1|Adjectives (A)|convenient': ['practical'],
  'b1|Adjectives (A)|delighted': ['pleased'],
  'b1|Adjectives (A)|elderly': ['old'],
  'b1|Adjectives (A)|nasty': ['naughty', 'mean'],
  'b1|Adjectives (A)|silly': ['idiotic', 'stupid'],
  'b1|Adjectives (B)|challenging': ['demanding'],
  'b1|Adjectives (D)|cheerful': ['happy'],
  'b1|Adjectives (D)|female': ['feminine'],
  'b1|Adjectives (D)|full-time': ['full time', 'fulltime'],
  'b1|Adjectives (D)|male': ['masculine'],
  'b1|Adjectives (D)|part-time': ['part time', 'parttime'],
  'b1|Adjectives (E)|colourful': ['colorful'],
  'b1|Adjectives (E)|suitable': ['appropriate'],
  'b1|Adjectives (F)|gentle': ['soft'],
  'b1|Adjectives (F)|keen': ['enthusiastic'],
  'b1|Adjectives (F)|messy': ['in disorder'],
  'b1|Adjectives (F)|spare': ['supplementary', 'additional', 'extra'],
  'b1|Animals|bug': ['insect'],
  'b1|Appearance|second-hand': ['secondhand', 'second hand'],
  'b1|Adjectives (G)|due': ['expected'],
  'b1|Adjectives (G)|gorgeous': ['magnificent'],
  'b1|Adjectives (G)|huge': ['immense'],
  'b1|Adjectives (G)|middle-aged': ['middle aged'],
  'b1|Adjectives (G)|plain': ['simple'],
  'b1|Adjectives (G)|unbelievable': ['incredible'],
  'b1|Adjectives (H)|dull': ['boring'],
  'b1|Adjectives (H)|lively': ['animated'],
  'b1|Adjectives (H)|mild': ['soft', 'gentle'],
  'b1|Adjectives (H)|obvious': ['evident'],
  'b1|Adjectives (I)|careless': ['negligent'],
  'b1|Adjectives (I)|damaged': ['broken'],
  'b1|Adjectives (I)|miserable': ['unhappy'],
  'b1|Adjectives (I)|old-fashioned': ['outdated', 'old fashioned'],
  'b1|Adjectives (I)|shut': ['closed'],
  'b1|Adjectives (I)|teenage': ['adolescent'],
  'b1|Adjectives (I)|unpleasant': ['disagreeable'],
  'b1|Adjectives (J)|rude': ['impolite'],
  'b1|Adjectives (J)|untidy': ['disorganised'],
  'b1|Adjectives (J)|casual': ['relaxed'],
  'b1|Adjectives (B)|valuable': ['precious'],
  'b1|Adjectives (C)|accurate': ['precise'],
  'b1|Adjectives (C)|bold': ['audacious'],
  'b1|Adjectives (C)|cosy': ['cozy'],
  'b1|Adjectives (C)|main': ['principal'],
  'b1|Adjectives (C)|near': ['close'],
  'b1|Adjectives (C)|stylish': ['elegant'],
  'b1|Adjectives (C)|unfriendly': ['unkind'],
}

/**
 * Pairs that accept either English word on either card.
 * Each card keeps its own French. The other English word is also a correct answer.
 */
const INTERCHANGEABLE_GROUPS: Record<string, string[][]> = {
  'b1|Adjectives (A)': [['frightened', 'scared']],
  'b1|Adjectives (B)': [['frightening', 'scary']],
}

export function interchangeableEnglishWords(
  level: string,
  topic: string,
  wordEnglish: string
): string[] {
  const key = `${level.toLowerCase()}|${topic.trim()}`
  const group = (INTERCHANGEABLE_GROUPS[key] ?? []).find((words) =>
    words.some((word) => word.toLocaleLowerCase() === wordEnglish.toLocaleLowerCase())
  )
  if (!group) return []
  return group.filter((word) => word.toLocaleLowerCase() !== wordEnglish.toLocaleLowerCase())
}

export interface VocabularyWord {
  word_english: string
  translation_french: string
}

function normalizeGoldAnswer(value: string): string {
  return value
    .replace(/\.{3,}/g, ' ')
    .replace(/[!?…]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase()
}

/** Infinitives are stored as "to work". Challenge 3 also accepts the bare verb. */
function goldAnswerForms(value: string): string[] {
  const normalized = normalizeGoldAnswer(value)
  if (!normalized) return []
  if (!normalized.startsWith('to ')) return [normalized]
  const bare = normalized.slice(3).trim()
  return bare ? [normalized, bare] : [normalized]
}

function groupIndicesByFrench(words: VocabularyWord[]): Map<string, number[]> {
  const byFrench = new Map<string, number[]>()
  words.forEach((word, index) => {
    const french = word.translation_french
    if (!byFrench.has(french)) byFrench.set(french, [])
    byFrench.get(french)!.push(index)
  })
  return byFrench
}

/** Gold challenge: duplicate French (e.g. femme → woman/wife) accepts answers in any order. */
export function isGoldChallengeCorrect(
  words: VocabularyWord[],
  goldInputs: Record<number, string>,
  level: string,
  topic: string
): boolean {
  if (!words.length) return false
  for (let i = 0; i < words.length; i++) {
    if (!goldInputs[i]?.trim()) return false
  }

  for (const indices of groupIndicesByFrench(words).values()) {
    const unmatched = indices.map((index) => words[index].word_english)
    for (const index of indices) {
      const userRaw = goldInputs[index] || ''
      const matchAt = unmatched.findIndex((expected) =>
        isGoldEnglishAnswerCorrect(
          userRaw,
          expected,
          getGoldAlternatives(level, topic, expected)
        )
      )
      if (matchAt < 0) return false
      unmatched.splice(matchAt, 1)
    }
  }

  return true
}

export function getGoldSlotCorrectness(
  words: VocabularyWord[],
  goldInputs: Record<number, string>,
  level: string,
  topic: string
): Record<number, boolean> {
  const correctness: Record<number, boolean> = {}

  for (const indices of groupIndicesByFrench(words).values()) {
    const unmatched = indices.map((index) => words[index].word_english)
    for (const index of indices) {
      const userRaw = goldInputs[index] || ''
      if (!userRaw.trim()) {
        correctness[index] = false
        continue
      }
      const matchAt = unmatched.findIndex((expected) =>
        isGoldEnglishAnswerCorrect(
          userRaw,
          expected,
          getGoldAlternatives(level, topic, expected)
        )
      )
      if (matchAt >= 0) {
        correctness[index] = true
        unmatched.splice(matchAt, 1)
      } else {
        correctness[index] = false
      }
    }
  }

  return correctness
}

export function getGoldAlternatives(
  level: string,
  topic: string,
  wordEnglish: string
): string[] {
  const key = `${level.toLowerCase()}|${topic.trim()}|${wordEnglish}`
  return [...(GOLD_ALTERNATIVES[key] ?? []), ...interchangeableEnglishWords(level, topic, wordEnglish)]
}

export function isGoldEnglishAnswerCorrect(
  userInput: string,
  expectedEnglish: string,
  alternatives: string[] = []
): boolean {
  const user = normalizeGoldAnswer(userInput)
  if (!user) return false
  return [expectedEnglish, ...alternatives].some((candidate) =>
    goldAnswerForms(candidate).includes(user)
  )
}
