export type OnboardingTemplateVariant = {
  key: string
  label: string
  googleDocumentId: string
  downloadFileName?: string
}

export const ONBOARDING_TEMPLATE_SETS: Record<string, { variants: OnboardingTemplateVariant[] }> = {
  'language-assessment': {
    variants: [
      {
        key: 'default',
        label: 'Pre-enrollment Language Assessment',
        googleDocumentId: '11ApbHFR-PKHcvo7GtfpDbO1Dqinm2NDQ93hA7SIRBsM',
        downloadFileName: 'Pre-enrollment Language Assessment.docx',
      },
    ],
  },
  'convention-contract': {
    variants: [
      {
        key: 'convention',
        label: 'Convention',
        googleDocumentId: '1rjCcTtljHQJZdzNTxH1wHv2yFJShEeTVV_3SYlQYIpg',
        downloadFileName: 'Convention.docx',
      },
      {
        key: 'contract',
        label: 'Contract',
        googleDocumentId: '1rEpd6PMPzoqDSjazAY6u_CUtJLgv_84Xn5YrNrOJvoE',
        downloadFileName: 'Contract.docx',
      },
    ],
  },
  'end-of-course-certificate': {
    variants: [
      {
        key: 'default',
        label: 'End-of-course certificate',
        googleDocumentId: '19hhYXTJ8r-G8KRNahZ5RUMKBl4wHg3AK',
        downloadFileName: 'End-of-course certificate.docx',
      },
    ],
  },
  'end-of-course-assessment': {
    variants: [
      {
        key: 'default',
        label: 'End-of-course assessment against objectives',
        googleDocumentId: '14zZ5p38qJ9UidRnqsYeY-Qh3YEAnfDF26siiCDSitTw',
        downloadFileName: 'End-of-course assessment against objectives.docx',
      },
    ],
  },
  'toeic-documents-received': {
    variants: [
      {
        key: 'default',
        label: 'TOEIC documents received',
        googleDocumentId: '1LpmckIoo_hg7Ch_TSTeGpa95B6sZOUymS6kMjbK_PUc',
        downloadFileName: 'TOEIC documents received.docx',
      },
    ],
  },
}

export type OnboardingTemplateSlug = keyof typeof ONBOARDING_TEMPLATE_SETS

export function isValidOnboardingTemplateSlug(slug: string): slug is OnboardingTemplateSlug {
  return slug in ONBOARDING_TEMPLATE_SETS
}

export function listOnboardingTemplateVariants(slug: string): OnboardingTemplateVariant[] {
  if (!isValidOnboardingTemplateSlug(slug)) {
    return []
  }
  return ONBOARDING_TEMPLATE_SETS[slug].variants
}

export function getOnboardingTemplateVariant(slug: string, variantKey: string) {
  return listOnboardingTemplateVariants(slug).find((variant) => variant.key === variantKey)
}

export function getGoogleDocCopyUrl(documentId: string): string {
  return `https://docs.google.com/document/d/${documentId}/copy`
}

export function getGoogleDocDocxExportUrl(documentId: string): string {
  return `https://docs.google.com/document/d/${documentId}/export?format=docx`
}

export function getOnboardingTemplateUrls(slug: string, variantKey: string) {
  const variant = getOnboardingTemplateVariant(slug, variantKey)
  if (!variant) {
    return null
  }

  return {
    copyUrl: getGoogleDocCopyUrl(variant.googleDocumentId),
    downloadUrl: getGoogleDocDocxExportUrl(variant.googleDocumentId),
    fileName: variant.downloadFileName ?? `${variant.label}.docx`,
    label: variant.label,
    variantKey: variant.key,
  }
}

export type OnboardingPdfDownload = {
  /** Supabase Storage bucket (defaults to resources). */
  storageBucket?: string
  storagePath: string
  downloadFileName: string
}

/** Fixed PDFs in Supabase Storage — download only, no editing. */
export const ONBOARDING_PDF_DOWNLOADS: Record<string, OnboardingPdfDownload> = {
  'cgv-reglement-interieur': {
    storageBucket: 'onboarding-templates',
    storagePath: 'CGV.pdf',
    downloadFileName: 'CGV et Reglement Interieur.pdf',
  },
}

export function isValidOnboardingPdfDownloadSlug(slug: string): boolean {
  return slug in ONBOARDING_PDF_DOWNLOADS
}

export function getOnboardingPdfDownload(slug: string): OnboardingPdfDownload | undefined {
  return ONBOARDING_PDF_DOWNLOADS[slug]
}

export type WelcomeBookletTemplate = {
  key: string
  label: string
  storageBucket: string
  storagePath: string
  publishFileName: string
}

export const WELCOME_BOOKLET_TEMPLATES: WelcomeBookletTemplate[] = [
  {
    key: 'online-nov26',
    label: 'Online student',
    storageBucket: 'onboarding-templates',
    storagePath: 'welcome-online-v25Nov26.pdf',
    publishFileName: 'Welcome booklet - Online student.pdf',
  },
  {
    key: 'inperson-nov26',
    label: 'In-person student',
    storageBucket: 'onboarding-templates',
    storagePath: 'welcome-inperson-v25Nov26.pdf',
    publishFileName: 'Welcome booklet - In-person student.pdf',
  },
]

export function getWelcomeBookletTemplate(templateKey: string): WelcomeBookletTemplate | undefined {
  return WELCOME_BOOKLET_TEMPLATES.find((template) => template.key === templateKey)
}

export type ToeicDocumentPackFile = {
  slotKey: string
  documentTitle: string
  storageBucket: string
  storagePath: string
  publishFileName: string
}

export type ToeicDocumentPack = {
  key: string
  label: string
  files: ToeicDocumentPackFile[]
}

/** Mid-course CPF pack: three FR or three EN TOEIC PDFs from Supabase Storage. */
export const TOEIC_DOCUMENT_PACKS: ToeicDocumentPack[] = [
  {
    key: 'english',
    label: 'English documents',
    files: [
      {
        slotKey: 'examinee-handbook',
        documentTitle: 'TOEIC Examinee Handbook',
        storageBucket: 'toeic',
        storagePath: 'onboarding-student-docs/TOEIC-Examinee-Handbook.pdf',
        publishFileName: 'TOEIC-Examinee-Handbook.pdf',
      },
      {
        slotKey: 'technical-requirements',
        documentTitle: 'TOEIC Technical Requirements Handbook',
        storageBucket: 'toeic',
        storagePath: 'onboarding-student-docs/TOEIC-Technical-Requirements Handbook.pdf',
        publishFileName: 'TOEIC-Technical-Requirements-Handbook.pdf',
      },
      {
        slotKey: 'remote-proctoring',
        documentTitle: 'TOEIC User Guide – Remote Proctoring',
        storageBucket: 'toeic',
        storagePath: 'onboarding-student-docs/TOEIC-User-Guide-Remote-Proctoring.pdf',
        publishFileName: 'TOEIC-User-Guide-Remote-Proctoring.pdf',
      },
    ],
  },
  {
    key: 'french',
    label: 'French documents',
    files: [
      {
        slotKey: 'examinee-handbook',
        documentTitle: 'TOEIC Manuel candidat',
        storageBucket: 'toeic',
        storagePath: 'onboarding-student-docs/TOEIC_Manuel-Candidat.pdf',
        publishFileName: 'TOEIC-Manuel-Candidat.pdf',
      },
      {
        slotKey: 'technical-requirements',
        documentTitle: 'TOEIC Manuel prérequis',
        storageBucket: 'toeic',
        storagePath: 'onboarding-student-docs/TOEIC-Manuel-prerequis.pdf',
        publishFileName: 'TOEIC-Manuel-prerequis.pdf',
      },
      {
        slotKey: 'remote-proctoring',
        documentTitle: 'TOEIC Mode d’emploi – Surveillance à distance',
        storageBucket: 'toeic',
        storagePath: 'onboarding-student-docs/TOEIC-mode-demploi- Surveillance-distance.pdf',
        publishFileName: 'TOEIC-Mode-demploi-Surveillance-distance.pdf',
      },
    ],
  },
]

export function getToeicDocumentPack(templateKey: string): ToeicDocumentPack | undefined {
  return TOEIC_DOCUMENT_PACKS.find((pack) => pack.key === templateKey)
}
