const plural = new Intl.PluralRules("ru");
export function formatCartCount(count: number): string {
  const form = plural.select(count);
  return `${count} ${form === "one" ? "товар" : form === "few" ? "товара" : "товаров"}`;
}
