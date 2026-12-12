function entityTags<T extends string>(type: T) {
  const item = (id: string) => ({ type, id });
  const list = item("LIST");
  return {
    item,
    list,
    options: item("OPTIONS"),
    page: (result?: { items: readonly { id: string }[] }) => [
      list,
      ...(result?.items ?? []).map(({ id }) => item(id)),
    ],
    relation: (id: string) => item("related:" + id),
  };
}
export const categoryTags = entityTags("Category");
export const addonTags = entityTags("Addon");
export const productTags = entityTags("Product");
export const employeeTags = entityTags("Employee");
