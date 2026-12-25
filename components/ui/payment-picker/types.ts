import type { PaymentMethod } from "@/api-contracts/payments";

export type PaymentSelection =
  | { method: "cash"; changeFrom: string | null }
  | { method: Exclude<PaymentMethod, "cash"> };

export type PaymentPickerProps = {
  name: string;
};
