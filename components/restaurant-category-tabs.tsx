import { CategoryTabs, type CategoryTabItem } from "@/components/ui";

export function RestaurantCategoryTabs({
  items,
}: {
  items: CategoryTabItem[];
}) {
  return (
    <CategoryTabs
      className="h-(--storefront-filters-height) py-1"
      items={items.map(({ id, label }) => ({ id, label }))}
      offset="scroll-margin"
      sticky={false}
      withBackground={false}
    />
  );
}
