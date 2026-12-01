-- Run this file on its own, before create-pronunciation-course.sql.
-- New enum values cannot be used in the same transaction that adds them.

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'LEARNER';
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'COMPANY_ADMIN';
