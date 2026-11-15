-- Phase 1 migration: custom folder association, draft Bcc/attachment storage, and Postgres FTS GIN index
ALTER TABLE "message" ADD COLUMN IF NOT EXISTS "customFolderId" integer REFERENCES "folder"("id") ON DELETE SET NULL;
ALTER TABLE "message" ADD COLUMN IF NOT EXISTS "bccAddresses" text NOT NULL DEFAULT '';
ALTER TABLE "message" ADD COLUMN IF NOT EXISTS "messageIdHeader" text;
ALTER TABLE "message" ADD COLUMN IF NOT EXISTS "inReplyTo" text;
ALTER TABLE "message" ADD COLUMN IF NOT EXISTS "threadKey" text;
ALTER TABLE "attachment" ADD COLUMN IF NOT EXISTS "contentBase64" text;

CREATE INDEX IF NOT EXISTS "message_custom_folder_idx" ON "message" ("teamId", "customFolderId");
CREATE INDEX IF NOT EXISTS "message_thread_key_idx" ON "message" ("teamId", "accountId", "threadKey");
CREATE INDEX IF NOT EXISTS "message_fts_gin_idx" ON "message" USING GIN (
  to_tsvector(
    'simple',
    coalesce("subject", '') || ' ' ||
    coalesce("fromName", '') || ' ' ||
    coalesce("fromAddress", '') || ' ' ||
    coalesce("toAddresses", '') || ' ' ||
    left(coalesce("body", ''), 200000)
  )
);
