import type { CostReport, CostRow } from "@/api-contracts/verification-costs";

export type CostListActions = {
  onInvoice: (row: CostRow) => void;
  onHistory: (row: CostRow) => void;
  onRestaurant?: (id: string) => void;
};

export type VerificationCostListProps = CostListActions & {
  report: CostReport;
  onPageChange: (page: number) => void;
};
