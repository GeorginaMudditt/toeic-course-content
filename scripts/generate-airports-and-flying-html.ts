/**
 * Generates resources/airports-and-flying-vocabulary-html.html from vocab data.
 * Run: npx tsx scripts/generate-airports-and-flying-html.ts
 */
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const TITLE = 'Vocabulary: Airports and Flying'
const AUDIO_DIR =
  'https://ulrwcortyhassmytkcij.supabase.co/storage/v1/object/public/vocab-audio/airports-and-flying-vocab-audio/'

const VOCAB: ReadonlyArray<{ word: string; audio?: string; french: string; example: string }> = [
  { word: 'check-in desk', french: 'comptoir d\'enregistrement', example: 'We showed our passports at the check-in desk and left our large suitcases there.' },
  { word: 'boarding pass', french: 'carte d\'embarquement', example: 'The agent printed my boarding pass and told me the flight was on time.' },
  { word: 'hand luggage', french: 'bagage à main', example: 'You can take one small bag as hand luggage and keep it with you on the plane.' },
  { word: 'checked luggage', french: 'bagage en soute', example: 'The big suitcase was too heavy to carry, so it went in the checked luggage.' },
  { word: 'baggage allowance', french: 'franchise de bagages', example: 'On this ticket the baggage allowance is 23 kilos, so we had to pay for the extra suitcase.' },
  { word: 'departure gate', french: 'porte d\'embarquement', example: 'Our departure gate changed from B12 to B4 just before we boarded.' },
  { word: 'duty-free shop', french: 'boutique hors taxes', example: 'She bought perfume in the duty-free shop after she went through security.' },
  { word: 'customs', french: 'douane', example: 'At customs, an officer asked whether we had anything to declare.' },
  { word: 'cabin crew', french: 'personnel de cabine', example: 'The cabin crew welcomed the passengers and helped them find their seats.' },
  { word: 'flight attendant', french: 'membre du personnel navigant commercial (hôtesse / steward)', example: 'A flight attendant brought me some water and asked if I needed a blanket.' },
  { word: 'aisle seat', french: 'siège côté couloir', example: 'I chose an aisle seat so I could stand up without disturbing the person beside me.' },
  { word: 'window seat', french: 'siège côté hublot', example: 'From the window seat, we watched the clouds as the plane climbed.' },
  { word: 'seat belt', french: 'ceinture de sécurité', example: 'Please fasten your seat belt before the plane starts to move.' },
  { word: 'tray table', french: 'tablette (du siège)', example: 'I folded the tray table down and put my coffee on it.' },
  { word: 'overhead locker', french: 'compartiment à bagages au-dessus des sièges', example: 'There was no space left in the overhead locker, so I put my coat under the seat.' },
  { word: 'life jacket', french: 'gilet de sauvetage', example: 'The safety video shows where the life jacket is kept, under the seat.' },
  { word: 'emergency exit', french: 'sortie de secours', example: 'Passengers sitting by the emergency exit must be able to open the door if necessary.' },
  { word: 'to board', french: 'embarquer', example: 'We will board the plane in twenty minutes, so please stay near the gate.' },
  { word: 'to take off', french: 'décoller', example: 'The plane is ready to take off as soon as the runway is clear.' },
  { word: 'to land', french: 'atterrir', example: 'We will land in Lisbon at half past four.' },
]

const DISCUSSION = [
  'When you fly, do you prefer an aisle seat or a window seat? Why?',
  'What do you usually pack in your hand luggage, and what do you put in your checked luggage?',
  'Describe what happens from the check-in desk until the plane takes off. Which part is the most stressful?',
  'Has an airline ever told you that your bag was over the baggage allowance? What did you do?',
  'Would you like to sit next to the emergency exit? What must those passengers be able to do?',
  'What does the cabin crew do during a flight, from the moment passengers board until the plane lands?',
]

const ANSWER_KEY: ReadonlyArray<{ sentence: string; answer: string }> = [
  { sentence: 'I asked to move to a __________ because I feel ill if I cannot see outside.', answer: 'window seat' },
  { sentence: 'We were still in a café when our group was called __________.', answer: 'to board' },
  { sentence: 'After we collected our suitcases, we followed the signs through __________ and out of the airport.', answer: 'customs' },
  { sentence: 'A bag fell out of the __________ when the person in front opened it too quickly.', answer: 'overhead locker' },
  { sentence: 'I could not find my __________, so the staff sent a new one to my phone.', answer: 'boarding pass' },
  { sentence: 'The __________ is bright yellow, and it has a whistle so that rescue teams can find you in the sea.', answer: 'life jacket' },
  { sentence: 'On the airline website, the __________ for this fare includes one bag in the hold and one small bag in the cabin.', answer: 'baggage allowance' },
  { sentence: 'My ears hurt and the houses below got bigger as we began __________.', answer: 'to land' },
  { sentence: 'A __________ with a red scarf served the meals and later collected the trays.', answer: 'flight attendant' },
  { sentence: 'The screen says our __________ is A22, and boarding starts in fifteen minutes.', answer: 'departure gate' },
  { sentence: 'My __________ was twisted, so I had to undo it and put it on again.', answer: 'seat belt' },
  { sentence: 'I had to take my scissors out of my __________ at security, because sharp objects are not allowed in the cabin.', answer: 'hand luggage' },
  { sentence: 'The lights along the floor lead you to the nearest __________ if the cabin is dark.', answer: 'emergency exit' },
  { sentence: 'You do not pay tax in the __________, so the sunglasses were cheaper than in the shops in town.', answer: 'duty-free shop' },
  { sentence: 'We had already been sitting on the plane for forty minutes when we were finally allowed __________.', answer: 'to take off' },
  { sentence: 'There was a long wait at the belt before my __________ appeared, and one of the handles was broken.', answer: 'checked luggage' },
  { sentence: 'I booked an __________ so I could stretch my legs into the space beside the seats.', answer: 'aisle seat' },
  { sentence: 'The __________ speak several languages, and one of them made the safety announcement in French and English.', answer: 'cabin crew' },
  { sentence: 'I could not open my __________ because the lock was stuck, so I ate my sandwich from my lap.', answer: 'tray table' },
  { sentence: 'Bag drop at the __________ closes 45 minutes before the flight, so late passengers may not be accepted.', answer: 'check-in desk' },
]

function slug(word: string): string {
  return word.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

function listenCell(word: string, audioName: string): string {
  const id = `audio-${slug(word)}`
  const src = `${AUDIO_DIR}${encodeURIComponent(`${audioName}.mp3`)}`
  return `<div onclick="document.getElementById('${id}').play()" style="display: inline-block; background: linear-gradient(135deg, #ba3627 0%, #9a2d21 100%); color: white; padding: 4px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer; box-shadow: 0 2px 4px rgba(186,54,39,0.3); transition: transform 0.1s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">🔊 Listen</div><audio id="${id}" preload="auto"><source src="${src}" type="audio/mpeg"></audio>`
}

function vocabRows(): string {
  return VOCAB.map((item, i) => {
    const bg = i % 2 === 1 ? ' style="background: #e8eaf6;"' : ''
    return `        <tr${bg}>
          <td style="border: 1px solid #e5e7eb; padding: 8px; font-size: 16px; font-weight: bold; color: #1e293b;">${item.word}</td>
          <td style="border: 1px solid #e5e7eb; padding: 8px; font-size: 16px;">${listenCell(item.word, item.audio ?? item.word)}</td>
          <td style="border: 1px solid #e5e7eb; padding: 8px; font-size: 16px; font-style: italic; color: #64748b;">${item.french}</td>
          <td style="border: 1px solid #e5e7eb; padding: 8px; font-size: 16px;">${item.example}</td>
        </tr>`
  }).join('\n')
}

function discussionItems(): string {
  return DISCUSSION.map((q, i) => {
    const mb = i < DISCUSSION.length - 1 ? '15px' : '0'
    return `        <li style="margin-bottom: ${mb}; padding: 10px; background: white; border-radius: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">${q}</li>`
  }).join('\n')
}

function answerKeyItems(): string {
  return ANSWER_KEY.map((item) => {
    const html = item.sentence.replace('__________', `<strong style="color: #38438f;">${item.answer}</strong>`)
    return `        <li style="margin-bottom: 10px; padding: 8px; background: #f5e6e4; border-radius: 4px;">${html}</li>`
  }).join('\n')
}

const VSG_STYLES = readFileSync(join(process.cwd(), 'scripts', 'patch-vocab-gap-html.ts'), 'utf-8')
  .match(/const VSG_STYLES = `([\s\S]*?)`/)?.[1] ?? ''

const gapJson = readFileSync(join(process.cwd(), 'resources', 'vocab-gap-data', 'airports-and-flying.json'), 'utf-8').trim()

const html = `<!-- PAGE 1: Vocabulary List -->
<style>
  @media print {
    @page { margin: 1.5cm; }
    body { margin: 0; padding: 0; }
    .page-break { page-break-before: always; }
    .no-break { page-break-inside: avoid; break-inside: avoid; }
    .keep-together { page-break-inside: avoid; break-inside: avoid; }
    h2, h3 { page-break-after: avoid; break-after: avoid; }
    table { page-break-inside: avoid; break-inside: avoid; }
    ul, ol { page-break-inside: avoid; break-inside: avoid; }
  }
${VSG_STYLES}
</style>
<div style="max-width: 800px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; line-height: 1.5; color: #333; background: linear-gradient(to bottom, #e8eaf6, #ffffff);">

  <div style="text-align: center; margin-bottom: 25px; padding: 20px; background: linear-gradient(135deg, #38438f 0%, #2d3569 100%); border-radius: 12px; box-shadow: 0 4px 6px rgba(56,67,143,0.3);" class="no-break">
    <div style="display: inline-block; margin-bottom: 8px;">
      <img src="/brizzle-logo.png" alt="Brizzle Logo" style="width: 50px; height: 50px; object-fit: contain; background: white; padding: 5px; border-radius: 50%;" />
    </div>
    <h1 style="font-size: 28px; font-weight: bold; margin: 0; color: #ffffff; text-shadow: 0 2px 4px rgba(0,0,0,0.2);">${TITLE}</h1>
  </div>

  <div style="margin-bottom: 30px; padding: 20px; background: white; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);" class="keep-together">
    <h2 style="font-size: 20px; font-weight: bold; margin-bottom: 15px; color: #38438f; border-bottom: 3px solid #38438f; padding-bottom: 8px;">Part 1: Vocabulary List with Pronunciation and Translation</h2>

    <table style="width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 16px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.05);" class="no-break">
      <thead>
        <tr style="background: linear-gradient(135deg, #38438f 0%, #2d3569 100%);">
          <th style="border: 1px solid #e5e7eb; padding: 10px; text-align: left; font-weight: bold; font-size: 16px; width: 25%; color: white;">Word/Phrase</th>
          <th style="border: 1px solid #e5e7eb; padding: 10px; text-align: left; font-weight: bold; font-size: 16px; width: 15%; color: white;">Pronunciation</th>
          <th style="border: 1px solid #e5e7eb; padding: 10px; text-align: left; font-weight: bold; font-size: 16px; width: 20%; color: white;">French Translation</th>
          <th style="border: 1px solid #e5e7eb; padding: 10px; text-align: left; font-weight: bold; font-size: 16px; width: 40%; color: white;">Example Sentence</th>
        </tr>
      </thead>
      <tbody>
${vocabRows()}
      </tbody>
    </table>
  </div>
</div>

<!-- PAGE 2: Gap Fill Exercise -->
<div style="max-width: 800px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; line-height: 1.5; color: #333; background: linear-gradient(to bottom, #f5e6e4, #ffffff);" class="page-break">

  <div style="margin-bottom: 30px; padding: 20px; background: white; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);" class="keep-together">
    <h2 style="font-size: 20px; font-weight: bold; margin-bottom: 15px; color: #ba3627; border-bottom: 3px solid #ba3627; padding-bottom: 8px;">Part 2: Gap Fill Exercise</h2>
    <p style="font-size: 16px; margin-bottom: 15px; color: #475569;">Drag the word cards from the <strong>scrollable word bank on the right</strong> into the gaps in each sentence, or click a card and then click a gap. Use the <strong>Check answers</strong> button when you are ready.</p>

    <div data-vocab-gap-fill-mount="true" data-vocab-audio-dir="${AUDIO_DIR}" style="margin-top: 8px;">
      <div class="vocab-series-gap-data" hidden aria-hidden="true">${gapJson}</div>
    </div>
  </div>
</div>

<!-- PAGE 3: Discussion Questions -->
<div style="max-width: 800px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; line-height: 1.5; color: #333; background: linear-gradient(to bottom, #e8eaf6, #ffffff);" class="page-break">

  <div style="margin-bottom: 30px; padding: 20px; background: white; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);" class="keep-together">
    <h2 style="font-size: 20px; font-weight: bold; margin-bottom: 15px; color: #38438f; border-bottom: 3px solid #38438f; padding-bottom: 8px;">Part 3: Discussion Questions</h2>
    <p style="font-size: 16px; margin-bottom: 15px; color: #475569;">Use the vocabulary from this worksheet to answer the following questions.</p>

    <div style="background: linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%); padding: 20px; border-radius: 10px; border-left: 5px solid #38438f; box-shadow: 0 2px 4px rgba(56,67,143,0.1);">
      <ol style="padding-left: 25px; font-size: 16px; list-style-type: decimal; margin: 0;">
${discussionItems()}
      </ol>
    </div>
  </div>
</div>

<!-- PAGE 4: Answer Key -->
<div style="max-width: 800px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; line-height: 1.5; color: #333; background: linear-gradient(to bottom, #e8eaf6, #ffffff);" class="page-break">

  <div style="margin-top: 30px; padding-top: 20px; border-top: 3px solid #38438f;" class="no-break">
    <h2 style="font-size: 22px; font-weight: bold; margin-bottom: 20px; color: white; text-align: center; padding: 15px; background: linear-gradient(135deg, #38438f 0%, #2d3569 100%); border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">📝 Answer Key</h2>

    <div style="margin-bottom: 20px; padding: 20px; background: white; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
      <h3 style="font-size: 22px; font-weight: bold; margin-bottom: 15px; color: #ba3627; border-bottom: 2px solid #ba3627; padding-bottom: 6px;">Part 2: Gap Fill Exercise</h3>
      <ol style="padding-left: 25px; font-size: 16px; list-style-type: decimal;">
${answerKeyItems()}
      </ol>
    </div>
  </div>
</div>
`

writeFileSync(join(process.cwd(), 'resources', 'airports-and-flying-vocabulary-html.html'), html)
console.log('Wrote resources/airports-and-flying-vocabulary-html.html')
