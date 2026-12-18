export function storefrontRoot(slug: string | null): string {
  return slug === null ? "/" : `/r/${encodeURIComponent(slug)}`;
}

export const customerPages = ["profile", "checkout"] as const;

export type ProductDestination = { productSlug: string };
export type StorefrontDestination =
  "home" | (typeof customerPages)[number] | ProductDestination;

export function storefrontHref(
  root: string,
  destination: StorefrontDestination
): string {
  if (destination === "home") return root;
  const path =
    typeof destination === "string"
      ? destination
      : `product/${encodeURIComponent(destination.productSlug)}`;
  return root === "/" ? `/${path}` : `${root}/${path}`;
}

export function restaurantAdminRoutes(slug: string) {
  const root = `/r/${encodeURIComponent(slug)}/admin`;

  return {
    ROOT: root,
    LOGIN: `${root}/login`,
    CATEGORIES: `${root}/categories`,
    ADDONS: `${root}/addons`,
    MENU: `${root}/menu`,
    MENU_CREATE_PRODUCT: `${root}/menu/new`,
    menuProduct: (productId: string) => `${root}/menu/${productId}`,
    menuEditProduct: (productId: string) => `${root}/menu/${productId}/edit`,
    ORDERS: `${root}/orders`,
    SETTINGS: `${root}/settings`,
    EMPLOYEES: `${root}/employees`,
  } as const;
}

export const ROUTES = {
  SUPER_ADMIN: {
    LOGIN: "/super-admin/login",
    RESTAURANTS: "/super-admin/restaurants",
    restaurant: (id: string) =>
      `/super-admin/restaurants/${encodeURIComponent(id)}`,
    VERIFICATION_COSTS: "/super-admin/verification-costs",
    ROOT: "/super-admin",
    USERS: "/super-admin/users",
  },
} as const;
