export function joinStrings(
  values: readonly (string | false | null | undefined)[],
  separator: string
): string {
  return values.filter(Boolean).join(separator);
}
