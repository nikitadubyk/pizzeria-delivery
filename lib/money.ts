const rubleFractionDigits = 2;
const kopecksPerRuble = 10 ** rubleFractionDigits;

const rubleFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  trailingZeroDisplay: "stripIfInteger",
});

export function toKopecks(amount: number | string): number {
  const decimal =
    typeof amount === "string" ? amount.trim() : amount.toString();
  const parts = /^([+-]?)(\d*)(?:[.,](\d*))?(?:e([+-]?\d+))?$/.exec(decimal);
  if (
    !parts ||
    (!parts[2] && !parts[3]) ||
    (parts[4] && typeof amount === "string")
  ) {
    throw new RangeError("Expected a decimal amount in rubles");
  }

  // Keep the decimal digits intact until the amount has been rounded to kopecks.
  const [, sign, whole, fraction = "", exponent = "0"] = parts;
  const digits = whole + fraction;
  const boundary = whole.length + Number(exponent) + rubleFractionDigits;
  const length = Math.max(boundary, 0);
  const wholeKopecks = Number(digits.slice(0, length).padEnd(length, "0"));
  const kopecks = wholeKopecks + (Number(digits[boundary]) >= 5 ? 1 : 0);

  if (!Number.isSafeInteger(kopecks)) {
    throw new RangeError("Amount in kopecks must be a safe integer");
  }

  return sign === "-" && kopecks !== 0 ? -kopecks : kopecks;
}

export function fromKopecks(kopecks: number): number {
  return kopecks / kopecksPerRuble;
}

export function formatKopecks(kopecks: number): string {
  if (!Number.isSafeInteger(kopecks)) {
    throw new RangeError("Amount in kopecks must be a safe integer");
  }

  const rubles =
    `${kopecks}e-${rubleFractionDigits}` as Intl.StringNumericLiteral;
  return rubleFormatter.format(rubles);
}

export function normalizePriceInput(value: string): string | null {
  const normalized = value.replace(",", ".");
  return /^\d*(?:\.\d{0,2})?$/.test(normalized) ? normalized : null;
}
