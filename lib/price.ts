import { getDiscountedPrice } from "./pricing";
export { getDiscountedPrice } from "./pricing";
import { formatKopecks } from "./money";

type StorefrontPrice = {
  price: string;
  originalPrice?: string;
  discountPercent?: number;
};

export function getProductPrice(product: {
  variants: readonly { price: number }[];
  discountPercent?: number | null;
}): StorefrontPrice | undefined {
  const prices = product.variants.map(({ price }) => price);
  if (prices.length === 0) return undefined;

  return formatStorefrontPrice(
    Math.min(...prices),
    product.discountPercent,
    Math.max(...prices)
  );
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
