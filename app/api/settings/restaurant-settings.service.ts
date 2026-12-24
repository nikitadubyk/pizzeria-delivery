import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  RestaurantSettingsDto,
  UpdateRestaurantSettingsRequest,
} from "@/api-contracts";
import type { DeliverySchedule } from "@/lib/delivery-time";
import {
  toDeliverySchedule,
  toRestaurantSettingsDto,
} from "./restaurant-settings.mapper";
import {
  restaurantSettingsRepository,
  type RestaurantSettingsRepository,
} from "./restaurant-settings.repository";
export type { RestaurantSettingsRepository } from "./restaurant-settings.repository";

export class RestaurantSettingsService {
  constructor(private readonly repository: RestaurantSettingsRepository) {}

  async get(restaurantId: string): Promise<RestaurantSettingsDto> {
    return toRestaurantSettingsDto(
      requireRecord("restaurant", await this.repository.find(restaurantId))
    );
  }

  async getDeliverySchedule(restaurantId: string): Promise<DeliverySchedule> {
    return toDeliverySchedule(
      requireRecord(
        "restaurant",
        await this.repository.findSchedule(restaurantId)
      )
    );
  }

  async update(
    restaurantId: string,
    input: UpdateRestaurantSettingsRequest
  ): Promise<RestaurantSettingsDto> {
    const updated = await withRepositoryErrors("restaurant", () =>
      this.repository.update(restaurantId, input)
    );
    return toRestaurantSettingsDto(updated);
  }
}

export const restaurantSettingsService = new RestaurantSettingsService(
  restaurantSettingsRepository
);
