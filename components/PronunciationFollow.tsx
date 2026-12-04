const socials = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/brizzleenglish',
    className: 'bg-[#1877F2] hover:bg-[#1464cc]',
    icon: FacebookIcon,
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/brizzleenglish/',
    className: 'bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] hover:brightness-105',
    icon: InstagramIcon,
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/107009437/',
    className: 'bg-[#0A66C2] hover:bg-[#084e96]',
    icon: LinkedInIcon,
  },
] as const

export default function PronunciationFollow() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#f3d2ea] bg-gradient-to-br from-[#fff6df] via-[#ffe4f1] to-[#e4e8ff] px-5 py-6 shadow-sm">
      <span className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-[#f6c445]/50" aria-hidden />
      <span className="pointer-events-none absolute -right-10 bottom-6 h-28 w-28 rounded-full bg-[#7aa2ff]/35" aria-hidden />
      <span className="pointer-events-none absolute right-10 top-5 h-8 w-8 rounded-full bg-[#ee2a7b]/30" aria-hidden />
      <div className="relative">
        <h2 className="text-center text-lg font-semibold text-gray-900">Follow us</h2>
        <ul className="mt-4 flex justify-center gap-6">
          {socials.map((social) => (
            <li key={social.name}>
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center gap-2"
              >
                <span
                  className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md transition group-hover:-translate-y-0.5 group-hover:shadow-lg ${social.className}`}
                >
                  <social.icon />
                </span>
                <span className="text-xs font-medium text-gray-700">{social.name}</span>
              </a>
            </li>
          ))}
        </ul>
        <a
          href="https://g.page/r/CUEcjhZ7kwWJEAI/review"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex items-center justify-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-[#f0c48a] transition hover:-translate-y-0.5 hover:bg-[#fff8ea]"
        >
          <span className="text-lg tracking-wide text-[#f0b429]" aria-hidden>
            ★★★★★
          </span>
          <span className="text-base font-semibold text-[#c45b4a]">Leave us a review</span>
        </a>
      </div>
    </section>
  )
}

function FacebookIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M14.5 8.5V6.8c0-.7.5-1 1.2-1H17V3h-2.1C12.4 3 11 4.4 11 6.6v1.9H9v2.8h2V21h3.2v-9.7h2.2l.4-2.8h-2.3z" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M6.5 9.5H3.7V20h2.8V9.5zM5.1 4.2a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM20.3 20h-2.8v-5.6c0-1.6-.6-2.6-2-2.6-1 0-1.6.7-1.9 1.4-.1.2-.1.6-.1.9V20H10.7s.1-9.3 0-10.5h2.8v1.7c.4-.6 1.1-1.9 3.2-1.9 2.3 0 4 1.5 4 4.8V20z" />
    </svg>
  )
}
