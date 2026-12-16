ALTER TABLE "VerificationAttempt"
  ADD COLUMN "failureReason" VARCHAR(40),
  ADD COLUMN "providerErrorCode" SMALLINT,
  ADD COLUMN "httpStatus" SMALLINT,
  ADD COLUMN "durationMs" INTEGER;
