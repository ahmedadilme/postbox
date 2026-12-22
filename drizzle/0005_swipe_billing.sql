CREATE TABLE IF NOT EXISTS "swipe_config" (
  "id" serial PRIMARY KEY NOT NULL,
  "environment" text DEFAULT 'production' NOT NULL,
  "baseUrl" text,
  "clientId" text NOT NULL,
  "encryptedClientSecret" text NOT NULL,
  "secretHint" text NOT NULL,
  "encryptedWebhookSecret" text,
  "webhookSecretHint" text,
  "currency" text DEFAULT 'USD' NOT NULL,
  "mvrPerUsd" text DEFAULT '15.42' NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "swipe_checkout" (
  "id" serial PRIMARY KEY NOT NULL,
  "teamId" uuid NOT NULL REFERENCES "team"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "planId" text NOT NULL,
  "seatCount" integer DEFAULT 1 NOT NULL,
  "amount" text NOT NULL,
  "currency" text NOT NULL,
  "swipePaymentId" text NOT NULL UNIQUE,
  "swipeReference" text,
  "paymentUrl" text,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "webhookEventId" text,
  "completedAt" timestamp,
  "createdAt" timestamp DEFAULT now() NOT NULL
);
