// Form serializers produce plain data. Array order matters for product variants.
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a))
    return (
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((v, i) => sameValue(v, b[i]))
    );
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(b)
  )
    return false;
  const entries = Object.entries(a);
  return (
    entries.length === Object.keys(b).length &&
    entries.every(
      ([key, value]) =>
        Object.hasOwn(b, key) && sameValue(value, Reflect.get(b, key))
    )
  );
}

export function getChangedFields<T extends object>(
  fields: T,
  baseline: NoInfer<T>
): Partial<T> | null {
  const patch: Partial<T> = {};
  for (const key of Object.keys(fields) as (keyof T)[]) {
    if (fields[key] !== undefined && !sameValue(fields[key], baseline[key]))
      patch[key] = fields[key];
  }
  return Object.keys(patch).length ? patch : null;
}
