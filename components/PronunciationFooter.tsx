export default function PronunciationFooter() {
  return (
    <footer className="bg-[#38438f] text-white">
      <div className="mx-auto max-w-3xl px-4 py-8 text-center">
        <p className="text-base font-medium leading-relaxed sm:text-lg">
          Do you have a question or a comment about this pronunciation course? Please email us at{' '}
          <a
            href="mailto:pron@brizzle-english.com"
            className="underline decoration-white/70 underline-offset-2 hover:decoration-white"
          >
            pron@brizzle-english.com
          </a>
          . We would love to hear from you!
        </p>
        <p className="mt-5 text-sm leading-relaxed text-white/80">
          Brizzle English School
          <br />
          RDC, 9 rue Maréchal Foch, 83570 Carcès
          <br />
          SIRET 10261295900019
          <br />
          NDA : organisme de formation enregistré sous le numéro 93 83 08842 83.
        </p>
      </div>
    </footer>
  )
}
