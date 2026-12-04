-- Name and email confirmed for the pronunciation certificate.
-- Run this in the Supabase SQL editor before a learner can confirm Finish course.

ALTER TABLE "PronunciationEnrolment"
  ADD COLUMN IF NOT EXISTS "certificateName" TEXT,
  ADD COLUMN IF NOT EXISTS "certificateEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "certificateRequestedAt" TIMESTAMPTZ;
