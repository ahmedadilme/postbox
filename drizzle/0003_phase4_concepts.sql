-- Phase 4 migration: follow-up reminders, templates, and inbox rules
ALTER TABLE "message" ADD COLUMN IF NOT EXISTS "followUpAt" timestamp;

CREATE TABLE IF NOT EXISTS "mail_template" (
  "id" serial PRIMARY KEY,
  "teamId" uuid NOT NULL REFERENCES "team"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "subject" text NOT NULL DEFAULT '',
  "bodyHtml" text NOT NULL DEFAULT '',
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "inbox_rule" (
  "id" serial PRIMARY KEY,
  "teamId" uuid NOT NULL REFERENCES "team"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "enabled" boolean NOT NULL DEFAULT true,
  "matchField" text NOT NULL DEFAULT 'from',
  "matchValue" text NOT NULL,
  "actionType" text NOT NULL,
  "actionLabelId" integer,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
