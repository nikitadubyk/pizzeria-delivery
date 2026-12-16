import type { PaginatedResponse, PaginationQuery } from "./pagination";

export const VERIFICATION_MONTH_PATTERN = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;

export type VerificationPeriod = { restaurantId: string; month: string };
export type CostFilters = Partial<VerificationPeriod>;
export type CostQuery = CostFilters & Required<PaginationQuery>;
export type CostTotals = {
  sms: number;
  flashCalls: number;
  unresolved: number;
  costKopecks: number;
  billableKopecks: number;
  unbilledKopecks: number;
};
export type CostRow = VerificationPeriod &
  CostTotals & {
    restaurantName: string;
    slug: string;
  };
export type CostReport = PaginatedResponse<CostRow> & { totals: CostTotals };

export type IssueInvoice = VerificationPeriod & {
  expectedKopecks: number;
  expectedBilledKopecks: number;
};
export type VerificationInvoiceDto = VerificationPeriod & {
  id: number;
  issuedAt: string;
  restaurantName: string;
  amountKopecks: number;
};
