import type { CartDto } from "@/api-contracts/cart";

export type OrderSummaryProps = {
  cart: CartDto;
  fulfillment: "delivery" | "pickup";
  disabled?: boolean;
};
