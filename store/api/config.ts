export enum URL {
  RESTAURANT_CATEGORIES = "/admin/categories",
  RESTAURANT_EMPLOYEES = "/admin/employees",
  RESTAURANT_ADDONS = "/admin/addons",
  RESTAURANT_ADDON_OPTIONS = "/admin/addons/options",
  RESTAURANT_CATEGORY_OPTIONS = "/admin/categories/options",
  RESTAURANT_PRODUCTS = "/admin/products",
  RESTAURANT_SETTINGS = "/admin/settings",
  RESTAURANT_UPLOADS = "/admin/uploads",
  RESTAURANT_LOGIN = "/admin/login",
  RESTAURANT_ME = "/admin/me",
  SUPER_ADMIN_LOGIN = "/super-admin/login",
  SUPER_ADMIN_ME = "/super-admin/me",
  SUPER_ADMIN_REFRESH = "/super-admin/refresh",
  SUPER_ADMIN_RESTAURANTS = "/super-admin/restaurants",
  SUPER_ADMIN_USERS = "/super-admin/users",
  VERIFICATION_REPORT = "/super-admin/verification-report",
}

export const API_ROUTES = {
  restaurantAddon: (addonId: string) => `${URL.RESTAURANT_ADDONS}/${addonId}`,
  restaurantAddonImage: (addonId: string) =>
    `${URL.RESTAURANT_ADDONS}/${addonId}/image`,
  restaurantAddonAvailability: (addonId: string) =>
    `${URL.RESTAURANT_ADDONS}/${addonId}/availability`,
  restaurantCategory: (categoryId: string) =>
    `${URL.RESTAURANT_CATEGORIES}/${categoryId}`,
  restaurantCategoryVisibility: (categoryId: string) =>
    `${URL.RESTAURANT_CATEGORIES}/${categoryId}/visibility`,
  restaurantEmployee: (employeeId: string) =>
    `${URL.RESTAURANT_EMPLOYEES}/${employeeId}`,
  restaurantEmployeeStatus: (employeeId: string) =>
    `${URL.RESTAURANT_EMPLOYEES}/${employeeId}/status`,
  restaurantProduct: (productId: string) =>
    `${URL.RESTAURANT_PRODUCTS}/${productId}`,
  restaurantProductImage: (productId: string) =>
    `${URL.RESTAURANT_PRODUCTS}/${productId}/image`,
  restaurantProductAvailability: (productId: string) =>
    `${URL.RESTAURANT_PRODUCTS}/${productId}/availability`,
  restaurantProductPosition: (productId: string) =>
    `${URL.RESTAURANT_PRODUCTS}/${productId}/position`,
  superAdminRestaurant: (restaurantId: string) =>
    `${URL.SUPER_ADMIN_RESTAURANTS}/${restaurantId}`,
  superAdminUser: (userId: string) => `${URL.SUPER_ADMIN_USERS}/${userId}`,
} as const;

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";
