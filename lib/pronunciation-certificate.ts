import { readFileSync } from 'fs'
import path from 'path'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const TEMPLATE_PATH = path.join(process.cwd(), 'assets/pronunciation/certificate-blank.pdf')

/** British day + month + year, e.g. 6 December 2026 */
export function formatCertificateDate(when: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(when)
}

export async function buildPronunciationCertificatePdf(input: {
  name: string
  completedAt?: Date
}): Promise<Uint8Array> {
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (!name) throw new Error('A name is required for the certificate')

  const bytes = readFileSync(TEMPLATE_PATH)
  const doc = await PDFDocument.load(bytes)
  const page = doc.getPages()[0]
  const font = await doc.embedFont(StandardFonts.Helvetica)

  // Text column under "THIS IS TO CERTIFY THAT" on the A4 landscape template.
  const colLeft = 284
  const colRight = 551
  const colCenter = (colLeft + colRight) / 2

  let nameSize = 36
  let nameWidth = font.widthOfTextAtSize(name, nameSize)
  while (nameWidth > colRight - colLeft + 24 && nameSize > 18) {
    nameSize -= 1
    nameWidth = font.widthOfTextAtSize(name, nameSize)
  }

  page.drawText(name, {
    x: colCenter - nameWidth / 2,
    y: 272,
    size: nameSize,
    font,
    color: rgb(0, 0, 0),
  })

  const date = formatCertificateDate(input.completedAt || new Date())
  page.drawText(date, {
    x: colLeft,
    y: 64,
    size: 18,
    font,
    color: rgb(0, 0, 0),
  })

  return doc.save()
}

export function certificateFileName(name: string): string {
  const slug = name
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60)
  return `${slug || 'certificate'}_pronunciation_certificate.pdf`
}
