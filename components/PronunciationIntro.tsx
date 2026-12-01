export default function PronunciationIntro({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-3xl font-semibold text-gray-900">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-center text-xs leading-relaxed text-gray-500">
        Brizzle English School
        <br />
        RDC, 9 rue Maréchal Foch, 83570 Carcès
        <br />
        SIRET 10261295900019
        <br />
        Organisme de formation enregistré sous le numéro 93 83 08842 83.
      </p>
    </div>
  )
}
