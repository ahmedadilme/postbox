ALTER TABLE "swipe_config"
  ADD COLUMN IF NOT EXISTS "hubUrl" text DEFAULT 'https://checkout.boliflow.com' NOT NULL,
  ADD COLUMN IF NOT EXISTS "encryptedApiKey" text,
  ADD COLUMN IF NOT EXISTS "apiKeyHint" text,
  ALTER COLUMN "clientId" DROP NOT NULL,
  ALTER COLUMN "encryptedClientSecret" DROP NOT NULL,
  ALTER COLUMN "secretHint" DROP NOT NULL;

ALTER TABLE "swipe_checkout"
  ADD COLUMN IF NOT EXISTS "sessionId" text,
  ADD COLUMN IF NOT EXISTS "externalOrderId" text;
