import { formatKopecks } from "./money";

type StorefrontPrice = {
  price: string;
  originalPrice?: string;
  discountPercent?: number;
};

export function formatStorefrontPrice(
  basePrice: number,
  discountPercent?: number | null,
  maxBasePrice = basePrice
): StorefrontPrice {
  const payablePercent = 100 - (discountPercent ?? 0);
  const currentPrice = Math.round((basePrice * payablePercent) / 100);
  const maxCurrentPrice = Math.round((maxBasePrice * payablePercent) / 100);
  const prefix = currentPrice < maxCurrentPrice ? "от " : "";

  return {
    price: `${prefix}${formatKopecks(currentPrice)}`,
    ...(currentPrice < basePrice && discountPercent
      ? {
          originalPrice: `${basePrice < maxBasePrice ? "от " : ""}${formatKopecks(basePrice)}`,
          discountPercent,
        }
      : {}),
  };
}
