export type FoodPart = { text: string; bold?: boolean }

export type FoodSound = {
  id: string
  sound: string
  /** Spoken hint for the bold letters, when the letters alone would be ambiguous. */
  boldHint?: string
  parts: FoodPart[]
}

export const foodSounds: FoodSound[] = [
  { id: 'cheese', sound: '/iː/', parts: [{ text: 'ch' }, { text: 'ee', bold: true }, { text: 'se' }] },
  { id: 'fish', sound: '/ɪ/', parts: [{ text: 'f' }, { text: 'i', bold: true }, { text: 'sh' }] },
  { id: 'bread', sound: '/e/', parts: [{ text: 'br' }, { text: 'ea', bold: true }, { text: 'd' }] },
  { id: 'jam', sound: '/æ/', parts: [{ text: 'j' }, { text: 'a', bold: true }, { text: 'm' }] },
  { id: 'parsley', sound: '/ɑː/', parts: [{ text: 'p' }, { text: 'ar', bold: true }, { text: 'sley' }] },
  { id: 'orange', sound: '/ɒ/', parts: [{ text: 'o', bold: true }, { text: 'range' }] },
  { id: 'pork', sound: '/ɔː/', parts: [{ text: 'p' }, { text: 'or', bold: true }, { text: 'k' }] },
  { id: 'sugar', sound: '/ʊ/', parts: [{ text: 's' }, { text: 'u', bold: true }, { text: 'gar' }] },
  { id: 'juice', sound: '/uː/', parts: [{ text: 'j' }, { text: 'ui', bold: true }, { text: 'ce' }] },
  { id: 'butter', sound: '/ʌ/', parts: [{ text: 'b' }, { text: 'u', bold: true }, { text: 'tter' }] },
  { id: 'burger', sound: '/ɜː/', parts: [{ text: 'b' }, { text: 'ur', bold: true }, { text: 'ger' }] },
  {
    id: 'banana',
    sound: '/ə/',
    boldHint: 'the first a and the last a',
    parts: [{ text: 'b' }, { text: 'a', bold: true }, { text: 'nan' }, { text: 'a', bold: true }],
  },
  { id: 'steak', sound: '/eɪ/', parts: [{ text: 'st' }, { text: 'ea', bold: true }, { text: 'k' }] },
  { id: 'rice', sound: '/aɪ/', parts: [{ text: 'r' }, { text: 'i', bold: true }, { text: 'ce' }] },
  { id: 'olive-oil', sound: '/ɔɪ/', parts: [{ text: 'olive ' }, { text: 'oi', bold: true }, { text: 'l' }] },
  { id: 'coconut', sound: '/əʊ/', parts: [{ text: 'c' }, { text: 'o', bold: true }, { text: 'conut' }] },
  { id: 'brownie', sound: '/aʊ/', parts: [{ text: 'br' }, { text: 'ow', bold: true }, { text: 'nie' }] },
  { id: 'beer', sound: '/ɪə/', parts: [{ text: 'b' }, { text: 'ee', bold: true }, { text: 'r' }] },
  { id: 'pear', sound: '/eə/', parts: [{ text: 'p' }, { text: 'ea', bold: true }, { text: 'r' }] },
  { id: 'mature', sound: '/ʊə/', parts: [{ text: 'mat' }, { text: 'u', bold: true }, { text: 're' }] },
  { id: 'pizza', sound: '/p/', parts: [{ text: 'p', bold: true }, { text: 'izza' }] },
  { id: 'bacon', sound: '/b/', parts: [{ text: 'b', bold: true }, { text: 'acon' }] },
  { id: 'tuna', sound: '/t/', parts: [{ text: 't', bold: true }, { text: 'una' }] },
  { id: 'dates', sound: '/d/', parts: [{ text: 'd', bold: true }, { text: 'ates' }] },
  { id: 'coffee', sound: '/k/', parts: [{ text: 'c', bold: true }, { text: 'offee' }] },
  { id: 'garlic', sound: '/g/', parts: [{ text: 'g', bold: true }, { text: 'arlic' }] },
  { id: 'cherries', sound: '/tʃ/', parts: [{ text: 'ch', bold: true }, { text: 'erries' }] },
  {
    id: 'ginger',
    sound: '/dʒ/',
    boldHint: 'both g letters',
    parts: [{ text: 'g', bold: true }, { text: 'in' }, { text: 'g', bold: true }, { text: 'er' }],
  },
  { id: 'figs', sound: '/f/', parts: [{ text: 'f', bold: true }, { text: 'igs' }] },
  { id: 'vinegar', sound: '/v/', parts: [{ text: 'v', bold: true }, { text: 'inegar' }] },
  { id: 'broth', sound: '/θ/', parts: [{ text: 'bro' }, { text: 'th', bold: true }] },
  { id: 'smoothie', sound: '/ð/', parts: [{ text: 'smoo' }, { text: 'th', bold: true }, { text: 'ie' }] },
  { id: 'soup', sound: '/s/', parts: [{ text: 's', bold: true }, { text: 'oup' }] },
  {
    id: 'raisins',
    sound: '/z/',
    boldHint: 'both s letters',
    parts: [{ text: 'rai' }, { text: 's', bold: true }, { text: 'in' }, { text: 's', bold: true }],
  },
  { id: 'mushrooms', sound: '/ʃ/', parts: [{ text: 'mu' }, { text: 'sh', bold: true }, { text: 'rooms' }] },
  { id: 'courgette', sound: '/ʒ/', parts: [{ text: 'cour' }, { text: 'g', bold: true }, { text: 'ette' }] },
  { id: 'honey', sound: '/h/', parts: [{ text: 'h', bold: true }, { text: 'oney' }] },
  { id: 'milk', sound: '/m/', parts: [{ text: 'm', bold: true }, { text: 'ilk' }] },
  { id: 'nuts', sound: '/n/', parts: [{ text: 'n', bold: true }, { text: 'uts' }] },
  { id: 'spring-rolls', sound: '/ŋ/', parts: [{ text: 'spri' }, { text: 'ng', bold: true }, { text: ' rolls' }] },
  { id: 'lemon', sound: '/l/', parts: [{ text: 'l', bold: true }, { text: 'emon' }] },
  { id: 'raspberries', sound: '/ɹ/', parts: [{ text: 'r', bold: true }, { text: 'aspberries' }] },
  { id: 'watermelon', sound: '/w/', parts: [{ text: 'w', bold: true }, { text: 'atermelon' }] },
  { id: 'yoghurt', sound: '/j/', parts: [{ text: 'y', bold: true }, { text: 'oghurt' }] },
]

export function foodLabel(food: FoodSound): string {
  return food.parts.map((part) => part.text).join('')
}

export function foodBoldHint(food: FoodSound): string {
  if (food.boldHint) return food.boldHint
  return food.parts
    .filter((part) => part.bold)
    .map((part) => part.text)
    .join(', ')
}
