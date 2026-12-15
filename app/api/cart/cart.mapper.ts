import type { CartDto, CartEntry } from "@/api-contracts/cart";
import type { OrderQuote } from "@/lib/pricing/quote-order";

export function toCartDto(items: CartEntry[], quote: OrderQuote): CartDto {
  const { lines: quotedLines, ...totals } = quote;
  const lines = quotedLines.map(
    ({
      index,
      name,
      imageUrl,
      variantLabel,
      addonNames,
      unitPrice,
      lineTotal,
    }) => {
      const { id, ...item } = items[index];
      return {
        id,
        item,
        name,
        imageUrl,
        variantLabel,
        addonNames,
        unitPrice,
        lineTotal,
      };
    }
  );
  const available = new Set(lines.map((line) => line.id));
  return {
    ...totals,
    lines,
    unavailable: items.filter((item) => !available.has(item.id)),
  };
}
