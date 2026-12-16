-- Shared provider account. PostgreSQL allows multiple pending rows with no operation ID.
CREATE UNIQUE INDEX "VerificationAttempt_provider_operationId_key"
    ON "VerificationAttempt" ("provider", "operationId");

ALTER TABLE "VerificationAttempt" ADD CONSTRAINT "VerificationAttempt_amounts_check" CHECK (
    "reservedKopecks" >= 0 AND "billableKopecks" >= 0 AND "costKopecks" >= 0
    AND (
        (status IN ('PENDING','UNKNOWN') AND "costKopecks" IS NULL AND "billableKopecks" = 0)
        OR (status = 'ACCEPTED' AND "operationId" IS NOT NULL AND "costKopecks" IS NOT NULL AND "reservedKopecks" = 0)
        OR (status = 'REJECTED' AND "costKopecks" IS NOT DISTINCT FROM 0 AND "billableKopecks" = 0 AND "reservedKopecks" = 0)
    )
);
