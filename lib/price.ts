import { formatKopecks } from "./money";

type StorefrontPrice = {
  price: string;
  originalPrice?: string;
  discountPercent?: number;
};

export function getDiscountedPrice(
  basePrice: number,
  discountPercent?: number | null
): number {
  return Math.round((basePrice * (100 - (discountPercent ?? 0))) / 100);
}

export function formatStorefrontPrice(
  basePrice: number,
  discountPercent?: number | null,
  maxBasePrice = basePrice
): StorefrontPrice {
  const currentPrice = getDiscountedPrice(basePrice, discountPercent);
  const maxCurrentPrice = getDiscountedPrice(maxBasePrice, discountPercent);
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
