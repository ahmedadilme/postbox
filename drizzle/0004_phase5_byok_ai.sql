CREATE TABLE IF NOT EXISTS "ai_settings" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" text NOT NULL UNIQUE REFERENCES "user"("id") ON DELETE CASCADE,
  "provider" text NOT NULL,
  "model" text,
  "encryptedApiKey" text NOT NULL,
  "keyHint" text NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
