import type { formatStorefrontPrice } from "@/lib/price";
import type { StorefrontMenuCategory } from "@/lib/storefront-menu";

export type MenuProduct = StorefrontMenuCategory["products"][number];

export type RestaurantMenuProps = {
  categories: StorefrontMenuCategory[];
  menuPath: string;
  restaurantName: string;
};

export type MenuProductCardProps = Pick<RestaurantMenuProps, "menuPath"> & {
  product: MenuProduct;
};

export type LinkedRestaurantMenuProductProps = MenuProductCardProps & {
  price: ReturnType<typeof formatStorefrontPrice>;
};

export type RestaurantMenuProductProps = Pick<
  LinkedRestaurantMenuProductProps,
  "price" | "product"
> & {
  opened: boolean;
  onOpen: () => void;
  onClose: () => void;
};
