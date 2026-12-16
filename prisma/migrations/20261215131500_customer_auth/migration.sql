-- CreateEnum
CREATE TYPE "VerificationMethod" AS ENUM ('FLASHCALL', 'SMS');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'UNKNOWN');

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "phone" VARCHAR(12) NOT NULL,
    "name" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLoginAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerSession" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "CustomerSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhoneVerification" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "phone" VARCHAR(12) NOT NULL,
    "currentAttemptId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "codeHash" TEXT,
    "remaining" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "retryAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "PhoneVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationAttempt" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "method" "VerificationMethod" NOT NULL,
    "provider" TEXT NOT NULL,
    "operationId" TEXT,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "ipHash" TEXT NOT NULL,
    "phoneHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reservedKopecks" INTEGER NOT NULL,
    "costKopecks" INTEGER,
    "billableKopecks" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "VerificationAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Customer_restaurantId_phone_key" ON "Customer"("restaurantId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_restaurantId_id_key" ON "Customer"("restaurantId", "id");

-- CreateIndex
CREATE INDEX "CustomerSession_restaurantId_customerId_idx" ON "CustomerSession"("restaurantId", "customerId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerSession_restaurantId_tokenHash_key" ON "CustomerSession"("restaurantId", "tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "PhoneVerification_currentAttemptId_key" ON "PhoneVerification"("currentAttemptId");

-- CreateIndex
CREATE UNIQUE INDEX "PhoneVerification_restaurantId_phone_key" ON "PhoneVerification"("restaurantId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "PhoneVerification_restaurantId_id_key" ON "PhoneVerification"("restaurantId", "id");

-- CreateIndex
CREATE INDEX "VerificationAttempt_restaurantId_createdAt_idx" ON "VerificationAttempt"("restaurantId", "createdAt");

-- CreateIndex
CREATE INDEX "VerificationAttempt_createdAt_idx" ON "VerificationAttempt"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationAttempt_restaurantId_requestId_key" ON "VerificationAttempt"("restaurantId", "requestId");

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerSession" ADD CONSTRAINT "CustomerSession_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerSession" ADD CONSTRAINT "CustomerSession_restaurantId_customerId_fkey" FOREIGN KEY ("restaurantId", "customerId") REFERENCES "Customer"("restaurantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhoneVerification" ADD CONSTRAINT "PhoneVerification_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationAttempt" ADD CONSTRAINT "VerificationAttempt_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationAttempt" ADD CONSTRAINT "VerificationAttempt_restaurantId_verificationId_fkey" FOREIGN KEY ("restaurantId", "verificationId") REFERENCES "PhoneVerification"("restaurantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
