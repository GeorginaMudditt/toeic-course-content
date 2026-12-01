-- Learner access and progress for the pronunciation course.
-- The lessons themselves live in lib/pronunciation-content.ts.
-- Run add-pronunciation-roles.sql first, then this file.

CREATE TABLE IF NOT EXISTS "PronunciationEnrolment" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "courseId" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'GIFT',
  "giftedById" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "completedAt" TIMESTAMPTZ,
  UNIQUE ("userId", "courseId")
);

CREATE INDEX IF NOT EXISTS "PronunciationEnrolment_courseId_idx"
  ON "PronunciationEnrolment" ("courseId");

CREATE TABLE IF NOT EXISTS "PronunciationLessonProgress" (
  "id" TEXT PRIMARY KEY,
  "enrolmentId" TEXT NOT NULL REFERENCES "PronunciationEnrolment"("id") ON DELETE CASCADE,
  "lessonId" TEXT NOT NULL,
  "watchedSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "positionSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "durationSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "completedAt" TIMESTAMPTZ,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("enrolmentId", "lessonId")
);

CREATE TABLE IF NOT EXISTS "PronunciationClipProgress" (
  "id" TEXT PRIMARY KEY,
  "enrolmentId" TEXT NOT NULL REFERENCES "PronunciationEnrolment"("id") ON DELETE CASCADE,
  "clipId" TEXT NOT NULL,
  "playedSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "durationSeconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "completedAt" TIMESTAMPTZ,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("enrolmentId", "clipId")
);

ALTER TABLE "PronunciationEnrolment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PronunciationLessonProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PronunciationClipProgress" ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'PronunciationEnrolment',
    'PronunciationLessonProgress',
    'PronunciationClipProgress'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Service role can access %1$s" ON %1$I', tbl);
    EXECUTE format(
      'CREATE POLICY "Service role can access %1$s" ON %1$I FOR ALL TO service_role USING (true) WITH CHECK (true)',
      tbl
    );
    EXECUTE format('DROP POLICY IF EXISTS "Anon cannot access %1$s" ON %1$I', tbl);
    EXECUTE format(
      'CREATE POLICY "Anon cannot access %1$s" ON %1$I FOR ALL TO anon USING (false) WITH CHECK (false)',
      tbl
    );
  END LOOP;
END $$;
