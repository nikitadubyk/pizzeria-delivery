export const PAYMENT_METHOD_OPTIONS = [
  { value: "cash", label: "Наличными" },
  { value: "card", label: "Картой при получении" },
] as const;

export const PAYMENT_METHODS = PAYMENT_METHOD_OPTIONS.map(({ value }) => value);
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
