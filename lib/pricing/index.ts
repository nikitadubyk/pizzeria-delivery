export type CartLine = { unitPrice: number; quantity: number };
export type OrderTotal = {
  subtotal: number;
  deliveryPrice: number;
  total: number;
};

function kopecks(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new RangeError("Некорректная сумма в копейках");
  return value;
}

export function getDiscountedPrice(
  basePrice: number,
  discountPercent?: number | null
): number {
  const discount = discountPercent ?? 0;
  if (!Number.isInteger(discount) || discount < 0 || discount > 100)
    throw new RangeError("Некорректная скидка");
  const scaled = kopecks(kopecks(basePrice) * (100 - discount));
  return Math.round(scaled / 100);
}

export function calculateProductPrice(
  variantPrice: number,
  discountPercent: number | null | undefined,
  addons: readonly { price: number }[]
): number {
  return addons.reduce(
    (sum, { price }) => kopecks(sum + kopecks(price)),
    getDiscountedPrice(variantPrice, discountPercent)
  );
}

export function calculateCartTotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, { unitPrice, quantity }) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1)
      throw new RangeError("Некорректное количество");
    return kopecks(sum + kopecks(unitPrice) * quantity);
  }, 0);
}

export function calculateOrderTotal(
  lines: readonly CartLine[],
  deliveryPrice: number
): OrderTotal {
  const subtotal = calculateCartTotal(lines);
  return {
    subtotal,
    deliveryPrice,
    total: kopecks(subtotal + kopecks(deliveryPrice)),
  };
}
