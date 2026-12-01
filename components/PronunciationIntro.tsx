import Image from 'next/image'

const photos = [
  { src: '/pron/point-self.jpg', alt: 'Smiling woman pointing to herself' },
  { src: '/pron/megaphone.jpg', alt: 'Man speaking into a megaphone' },
  { src: '/pron/surprised.jpg', alt: 'Surprised woman raising her finger' },
  { src: '/pron/point-up.jpg', alt: 'Surprised man with glasses raising his finger' },
] as const

export default function PronunciationIntro({
  title,
  showDetails = true,
}: {
  title: string
  showDetails?: boolean
}) {
  return (
    <div>
      <ul className="mb-6 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {photos.map((photo) => (
          <li key={photo.src} className="relative aspect-[3/2] overflow-hidden rounded-lg shadow-md">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 18vw, 45vw" className="object-cover" />
          </li>
        ))}
      </ul>
      <h1 className="text-center text-3xl font-semibold text-gray-900">{title}</h1>
      {showDetails ? (
        <p className="mx-auto mt-3 max-w-md text-center text-xs leading-relaxed text-gray-500">
          Brizzle English School
          <br />
          RDC, 9 rue Maréchal Foch, 83570 Carcès
          <br />
          SIRET 10261295900019
          <br />
          Organisme de formation enregistré sous le numéro 93 83 08842 83.
        </p>
      ) : null}
    </div>
  )
}
