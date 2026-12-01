-- Let one email have a student login and a separate pronunciation login.
-- Each login keeps its own password.
-- Run this once in the Supabase SQL editor.

DROP INDEX IF EXISTS "User_email_key";

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_role_key" ON "User" ("email", "role");
