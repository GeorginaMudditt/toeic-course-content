const longVowelMouths = [
  {
    src: '/images/pronunciation/vowel-ee-mouth.png',
    sound: '/iː/',
    alt: 'Lips spread in a smile, with the teeth showing.',
  },
  {
    src: '/images/pronunciation/vowel-ah-mouth.png',
    sound: '/ɑː/',
    alt: 'Mouth open, with the tongue low and relaxed.',
  },
  {
    src: '/images/pronunciation/vowel-rounded-mouth.png',
    sound: '/ɔː/',
    alt: 'Lips rounded, with a small opening.',
  },
  {
    src: '/images/pronunciation/vowel-er-mouth.png',
    sound: '/ɜː/',
    alt: 'Lips relaxed and slightly open, with the teeth showing.',
  },
  {
    src: '/images/pronunciation/vowel-rounded-mouth.png',
    sound: '/uː/',
    alt: 'Lips rounded, with a small opening.',
  },
]

export default function PronunciationMouthDiagrams({
  diagram,
  caption = true,
}: {
  diagram: 'th' | 'long-vowels' | 'english-r' | null
  caption?: boolean
}) {
  if (diagram === 'long-vowels') {
    return (
      <section className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
        <h2 className="text-lg font-semibold text-gray-900">Mouth positions</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {longVowelMouths.map((mouth) => (
            <figure key={mouth.sound} className="min-w-0 text-center">
              <img
                src={mouth.src}
                alt={mouth.alt}
                className="mx-auto h-36 w-full max-w-[14rem] rounded-2xl border border-gray-200 bg-white object-contain p-2 shadow-[0_8px_22px_rgba(26,29,54,0.16)]"
              />
              <figcaption className="mt-2 text-sm font-semibold text-[#38438f]">{mouth.sound}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    )
  }

  if (diagram === 'english-r') {
    const image = (
      <img
        src="/images/pronunciation/english-r-mouth.png"
        alt="The mouth is open, and the tongue points up towards the roof of the mouth without touching it."
        className={`h-auto w-full max-w-[14rem] rounded-[30%] border border-gray-200 bg-white shadow-[0_8px_22px_rgba(26,29,54,0.16)] ${
          caption ? 'mx-auto mt-4' : 'shrink-0'
        }`}
      />
    )
    if (!caption) return image
    return (
      <section className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
        <h2 className="text-lg font-semibold text-gray-900">Tongue position</h2>
        <p className="mt-1 text-sm text-gray-600">
          The tongue points towards the roof of the mouth and does not touch it. The mouth stays open.
        </p>
        {image}
      </section>
    )
  }

  if (diagram !== 'th') return null

  const image = (
    <img
      src="/images/pronunciation/th-tongue-position.png"
      alt="The tongue tip rests between the upper and lower teeth, with air passing over it."
      className={`h-auto w-full max-w-[14rem] rounded-[30%] border border-gray-200 shadow-[0_8px_22px_rgba(26,29,54,0.16)] ${
        caption ? 'mx-auto mt-4' : 'shrink-0'
      }`}
    />
  )

  if (!caption) return image

  return (
    <section className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
      <h2 className="text-lg font-semibold text-gray-900">Tongue position</h2>
      <p className="mt-1 text-sm text-gray-600">
        Both TH sounds use this position. The tip of the tongue rests lightly between the teeth.
      </p>
      {image}
    </section>
  )
}
