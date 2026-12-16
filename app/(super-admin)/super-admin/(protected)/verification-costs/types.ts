import type {
  CostRow,
  VerificationInvoiceDto,
} from "@/api-contracts/verification-costs";

export type RestaurantOption = { value: string; label: string };
export type RestaurantFilterProps = {
  value: RestaurantOption | null;
  onChange: (option: RestaurantOption | null) => void;
};

export type CostReportPanelProps = { restaurantId?: string };

export type InvoiceSelection = { row: CostRow; mode: "issue" | "history" };
export type InvoiceProps = { invoice: VerificationInvoiceDto };
export type InvoiceDialogProps = {
  selection: InvoiceSelection;
  onClose: () => void;
};
