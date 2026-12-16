import type { RestaurantDto } from "@/api-contracts";
import { formatDateTime } from "@/lib/date";

export const getRestaurantDetails = (restaurant: RestaurantDto) =>
  [
    ["Slug", restaurant.slug],
    ["ID ресторана", restaurant.id],
    ["Создан", formatDateTime(restaurant.createdAt)],
    ["Обновлён", formatDateTime(restaurant.updatedAt)],
  ] as const;
