import type { formatStorefrontPrice } from "@/lib/price";
import type { StorefrontMenuCategory } from "@/lib/storefront-menu";

export type MenuProduct = StorefrontMenuCategory["products"][number];

export type RestaurantMenuProps = {
  categories: StorefrontMenuCategory[];
};

export type MenuProductCardProps = {
  product: MenuProduct;
};

export type LinkedRestaurantMenuProductProps = MenuProductCardProps & {
  price: ReturnType<typeof formatStorefrontPrice>;
};

export type RestaurantMenuProductProps = LinkedRestaurantMenuProductProps & {
  opened: boolean;
  onOpen: () => void;
  onClose: () => void;
};
