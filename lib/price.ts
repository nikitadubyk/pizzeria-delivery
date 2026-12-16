import { joinStrings } from "./join-strings";
import { formatKopecks } from "./money";
import { getDiscountedPrice } from "./pricing";
export { getDiscountedPrice } from "./pricing";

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

function formatPriceRange(min: number, max: number): string {
  return joinStrings([min < max && "от", formatKopecks(min)], " ");
}

export function formatStorefrontPrice(
  basePrice: number,
  discountPercent?: number | null,
  maxBasePrice = basePrice
): StorefrontPrice {
  const currentPrice = getDiscountedPrice(basePrice, discountPercent);
  const maxCurrentPrice = getDiscountedPrice(maxBasePrice, discountPercent);

  return {
    price: formatPriceRange(currentPrice, maxCurrentPrice),
    ...(currentPrice < basePrice && discountPercent
      ? {
          originalPrice: formatPriceRange(basePrice, maxBasePrice),
          discountPercent,
        }
      : {}),
  };
}
