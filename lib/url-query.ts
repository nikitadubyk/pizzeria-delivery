export function createQueryUrl(
  pathname: string,
  search: string,
  updates: Readonly<Record<string, string | null>>
): string {
  const params = new URLSearchParams(search);

  for (const [name, value] of Object.entries(updates)) {
    if (value === null) {
      params.delete(name);
    } else {
      params.set(name, value);
    }
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
