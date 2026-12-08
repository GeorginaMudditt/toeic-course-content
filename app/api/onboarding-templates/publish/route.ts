import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { supabaseServer } from '@/lib/supabase'
import { randomUUID } from 'crypto'
import {
  getToeicDocumentPack,
  getWelcomeBookletTemplate,
  type ToeicDocumentPackFile,
  type WelcomeBookletTemplate,
} from '@/lib/onboarding-templates'
import {
  getChecklistItemDefinition,
  isTemplatePackUploadItem,
  isTemplatePickUploadType,
  mergeChecklistWithRecords,
  type OnboardingChecklistItemRecord,
} from '@/lib/student-onboarding-checklist'
import { loadLinkedChecklistDocuments } from '@/lib/load-student-onboarding-checklist'
import { isMissingWorkflowStateColumn } from '@/lib/student-document-checklist'

async function deleteExistingPublishedDocuments(studentId: string, checklistItemSlug: string) {
  const { data: existing } = await supabaseServer
    .from('StudentDocument')
    .select('id, fileUrl')
    .eq('studentId', studentId)
    .eq('checklistItemSlug', checklistItemSlug)

  for (const document of existing || []) {
    const fileUrl = decodeURIComponent(document.fileUrl || '')
    const pathMatch = fileUrl.match(/(student-docs\/[^?]+)/)
    const filePath = pathMatch ? pathMatch[1] : null

    if (filePath) {
      await supabaseServer.storage.from('resources').remove([filePath])
    }

    await supabaseServer.from('StudentDocument').delete().eq('id', document.id)
  }
}

async function publishOnePdf(input: {
  studentId: string
  teacherId: string
  checklistItemSlug: string
  documentTitle: string
  storageBucket: string
  storagePath: string
  publishFileName: string
  studentNote: string | null
  now: string
}) {
  const { data: fileBlob, error: downloadError } = await supabaseServer.storage
    .from(input.storageBucket)
    .download(input.storagePath)

  if (downloadError || !fileBlob) {
    console.error('Error downloading onboarding template:', downloadError)
    return {
      error: `Template PDF not found (${input.storageBucket}/${input.storagePath}).`,
      status: 404 as const,
    }
  }

  const fileBuffer = Buffer.from(await fileBlob.arrayBuffer())
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 9)
  const sanitizedName = input.publishFileName.replace(/[^a-zA-Z0-9.-]/g, '_')
  const destPath = `student-docs/${input.studentId}/${timestamp}-${random}-${sanitizedName}`

  const { error: uploadError } = await supabaseServer.storage.from('resources').upload(destPath, fileBuffer, {
    contentType: 'application/pdf',
    upsert: false,
  })

  if (uploadError) {
    console.error('Error uploading onboarding template for student:', uploadError)
    return { error: 'Failed to publish document', status: 500 as const }
  }

  const expiresIn = 365 * 24 * 60 * 60
  const { data: signedUrlData, error: signedUrlError } = await supabaseServer.storage
    .from('resources')
    .createSignedUrl(destPath, expiresIn)

  if (signedUrlError || !signedUrlData?.signedUrl) {
    await supabaseServer.storage.from('resources').remove([destPath])
    return { error: 'Failed to prepare published document', status: 500 as const }
  }

  const insertPayload: Record<string, unknown> = {
    id: randomUUID(),
    studentId: input.studentId,
    title: input.documentTitle,
    fileName: input.publishFileName,
    fileUrl: signedUrlData.signedUrl,
    fileSize: fileBuffer.byteLength,
    mimeType: 'application/pdf',
    uploadedBy: input.teacherId,
    checklistItemSlug: input.checklistItemSlug,
    createdAt: input.now,
    updatedAt: input.now,
  }

  if (input.studentNote) {
    insertPayload.studentNote = input.studentNote
  }

  const { error: insertError } = await supabaseServer.from('StudentDocument').insert(insertPayload)

  if (insertError) {
    console.error('Error saving published document:', insertError)
    await supabaseServer.storage.from('resources').remove([destPath])
    return { error: 'Failed to save document record', status: 500 as const }
  }

  return { ok: true as const }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { studentId, checklistItemSlug, templateKey } = await request.json()

    if (!studentId || typeof studentId !== 'string') {
      return NextResponse.json({ error: 'Student ID is required' }, { status: 400 })
    }

    if (!checklistItemSlug || typeof checklistItemSlug !== 'string') {
      return NextResponse.json({ error: 'Checklist item is required' }, { status: 400 })
    }

    if (!templateKey || typeof templateKey !== 'string') {
      return NextResponse.json({ error: 'Template option is required' }, { status: 400 })
    }

    const checklistItem = getChecklistItemDefinition(checklistItemSlug)
    if (!checklistItem || !isTemplatePickUploadType(checklistItem.type)) {
      return NextResponse.json({ error: 'Invalid checklist item' }, { status: 400 })
    }

    const option = checklistItem.templatePickOptions?.find((entry) => entry.key === templateKey)
    if (!option) {
      return NextResponse.json({ error: 'Invalid template option' }, { status: 400 })
    }

    const welcomeTemplate =
      checklistItemSlug === 'welcome-booklet' ? getWelcomeBookletTemplate(templateKey) : null
    const toeicPack =
      checklistItemSlug === 'toeic-documents-folder' ? getToeicDocumentPack(templateKey) : null

    if (!welcomeTemplate && !toeicPack) {
      return NextResponse.json({ error: 'Invalid template option' }, { status: 400 })
    }

    const { data: existingDocs } = await supabaseServer
      .from('StudentDocument')
      .select('studentNote')
      .eq('studentId', studentId)
      .eq('checklistItemSlug', checklistItemSlug)

    let preservedStudentNote: string | null = null
    for (const doc of existingDocs || []) {
      if (typeof doc.studentNote === 'string' && doc.studentNote.trim()) {
        preservedStudentNote = doc.studentNote
      }
    }

    const { data: student, error: studentError } = await supabaseServer
      .from('User')
      .select('id')
      .eq('id', studentId)
      .eq('role', 'STUDENT')
      .single()

    if (studentError || !student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    await deleteExistingPublishedDocuments(studentId, checklistItemSlug)

    const now = new Date().toISOString()
    const filesToPublish: Array<WelcomeBookletTemplate | ToeicDocumentPackFile> = toeicPack
      ? toeicPack.files
      : welcomeTemplate
        ? [
            {
              ...welcomeTemplate,
              documentTitle: checklistItem.documentTitle || 'Welcome booklet',
            },
          ]
        : []

    for (const file of filesToPublish) {
      const documentTitle =
        'documentTitle' in file && typeof file.documentTitle === 'string'
          ? file.documentTitle
          : checklistItem.documentTitle || option.label
      const result = await publishOnePdf({
        studentId,
        teacherId: session.user.id,
        checklistItemSlug,
        documentTitle,
        storageBucket: file.storageBucket,
        storagePath: file.storagePath,
        publishFileName: file.publishFileName,
        studentNote: preservedStudentNote,
        now,
      })
      if ('error' in result) {
        await deleteExistingPublishedDocuments(studentId, checklistItemSlug)
        return NextResponse.json({ error: result.error }, { status: result.status })
      }
    }

    const workflowState = {
      selectedVariant: option.key,
      selectedVariantLabel: option.label,
    }

    const { data: existingWorkflow } = await supabaseServer
      .from('StudentOnboardingChecklistItem')
      .select('id')
      .eq('studentId', studentId)
      .eq('itemSlug', checklistItemSlug)
      .maybeSingle()

    if (existingWorkflow) {
      const { error: workflowError } = await supabaseServer
        .from('StudentOnboardingChecklistItem')
        .update({
          status: 'COMPLETED',
          completedAt: now,
          workflowState,
          updatedBy: session.user.id,
          updatedAt: now,
        })
        .eq('id', existingWorkflow.id)

      if (workflowError && !isMissingWorkflowStateColumn(workflowError)) {
        console.error('Error updating publish workflow:', workflowError)
      }
    } else {
      const { error: workflowError } = await supabaseServer
        .from('StudentOnboardingChecklistItem')
        .insert({
          id: randomUUID(),
          studentId,
          itemSlug: checklistItemSlug,
          status: 'COMPLETED',
          note: null,
          completedAt: now,
          workflowState,
          updatedBy: session.user.id,
          createdAt: now,
          updatedAt: now,
        })

      if (workflowError && !isMissingWorkflowStateColumn(workflowError)) {
        console.error('Error creating publish workflow:', workflowError)
      }
    }

    const { data: checklistRecords } = await supabaseServer
      .from('StudentOnboardingChecklistItem')
      .select('*')
      .eq('studentId', studentId)

    const linkedDocuments = await loadLinkedChecklistDocuments(studentId)
    const items = mergeChecklistWithRecords(
      (checklistRecords || []) as OnboardingChecklistItemRecord[],
      linkedDocuments
    )
    const item = items.find((entry) => entry.slug === checklistItemSlug)

    return NextResponse.json({
      success: true,
      item,
      pack: Boolean(isTemplatePackUploadItem(checklistItem)),
    })
  } catch (error) {
    console.error('Error in POST /api/onboarding-templates/publish:', error)
    return NextResponse.json({ error: 'Failed to publish template' }, { status: 500 })
  }
}
