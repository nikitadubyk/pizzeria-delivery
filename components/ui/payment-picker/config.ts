import {
  IconCoins,
  IconCreditCard,
  IconWallet,
  type Icon,
} from "@tabler/icons-react";
import {
  PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
} from "@/api-contracts/payments";

const methodIcons: Partial<Record<PaymentMethod, Icon>> = {
  cash: IconWallet,
  card: IconCreditCard,
};

export const methods = PAYMENT_METHOD_OPTIONS.map(({ value, label }) => ({
  value,
  label,
  icon: methodIcons[value] ?? IconCoins,
}));

export const changeOptions = [
  { label: "Да", value: true },
  { label: "Без сдачи", value: false },
];
