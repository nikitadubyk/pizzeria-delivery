BEGIN;

ALTER TABLE "VerificationAttempt" ADD COLUMN "invoiceId" INTEGER;

CREATE TABLE "VerificationInvoice" (
    "id" SERIAL NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "restaurantName" TEXT NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "amountKopecks" BIGINT NOT NULL CHECK ("amountKopecks" > 0),
    CONSTRAINT "VerificationInvoice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VerificationInvoice_restaurantId_month_idx" ON "VerificationInvoice"("restaurantId", "month");
CREATE UNIQUE INDEX "VerificationInvoice_restaurantId_id_key" ON "VerificationInvoice"("restaurantId", "id");
CREATE INDEX "VerificationAttempt_restaurantId_invoiceId_idx" ON "VerificationAttempt"("restaurantId", "invoiceId");

ALTER TABLE "VerificationAttempt" ADD CONSTRAINT "VerificationAttempt_restaurantId_invoiceId_fkey" FOREIGN KEY ("restaurantId", "invoiceId") REFERENCES "VerificationInvoice"("restaurantId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "VerificationInvoice" ADD CONSTRAINT "VerificationInvoice_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
