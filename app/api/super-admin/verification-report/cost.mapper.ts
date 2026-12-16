import type { VerificationInvoice } from "@/app/generated/prisma/client";
import type { VerificationInvoiceDto } from "@/api-contracts/verification-costs";

export const toInvoiceDto = ({
  issuedAt,
  amountKopecks,
  ...invoice
}: VerificationInvoice): VerificationInvoiceDto => ({
  ...invoice,
  issuedAt: issuedAt.toISOString(),
  amountKopecks: Number(amountKopecks),
});
