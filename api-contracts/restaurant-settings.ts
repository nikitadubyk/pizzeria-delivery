export const DELIVERY_PRICE_MAX = 2_147_483_647;
export const RESTAURANT_PRIMARY_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

export type RestaurantSettingsDto = {
  deliveryPrice: number;
  primaryColor: string | null;
};

export type UpdateRestaurantSettingsRequest = {
  deliveryPrice: number;
  primaryColor?: string | null;
};
