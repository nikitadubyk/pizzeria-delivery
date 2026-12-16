BEGIN;

-- Dropping reservedKopecks also dropped the check that referenced it.
ALTER TABLE "VerificationAttempt"
  ADD CONSTRAINT "VerificationAttempt_amounts_check" CHECK (
    "billableKopecks" >= 0 AND (
      (status IN ('PENDING', 'UNKNOWN') AND "costKopecks" IS NULL AND "billableKopecks" = 0)
      OR (status = 'ACCEPTED' AND "operationId" IS NOT NULL AND "costKopecks" IS NOT NULL
          AND "costKopecks" >= 0)
      OR (status = 'REJECTED' AND "costKopecks" IS NOT DISTINCT FROM 0 AND "billableKopecks" = 0)
    )
  ),
  ALTER COLUMN "verificationId" DROP NOT NULL,
  DROP CONSTRAINT "VerificationAttempt_restaurantId_fkey",
  DROP CONSTRAINT "VerificationAttempt_restaurantId_verificationId_fkey",
  ADD CONSTRAINT "VerificationAttempt_restaurantId_fkey"
    FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "VerificationAttempt_restaurantId_verificationId_fkey"
    FOREIGN KEY ("restaurantId", "verificationId") REFERENCES "PhoneVerification"("restaurantId", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "VerificationAttempt_verificationId_idx" ON "VerificationAttempt" ("verificationId");
CREATE INDEX "PhoneVerification_expiresAt_idx" ON "PhoneVerification" ("expiresAt");
CREATE INDEX "CustomerSession_expiresAt_idx" ON "CustomerSession" ("expiresAt");
CREATE INDEX "CustomerSession_revokedAt_idx" ON "CustomerSession" ("revokedAt") WHERE "revokedAt" IS NOT NULL;

COMMIT;
