-- Phase 3 migration: Web Push (VAPID) subscriptions
CREATE TABLE IF NOT EXISTS "push_subscription" (
  "id" serial PRIMARY KEY,
  "teamId" uuid NOT NULL REFERENCES "team"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "endpoint" text NOT NULL,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "push_subscription_endpoint_unique" ON "push_subscription" ("endpoint");
