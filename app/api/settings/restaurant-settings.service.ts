import {
  requireRecord,
  withRepositoryErrors,
} from "@/app/api/common/repository-errors";
import type {
  RestaurantSettingsDto,
  UpdateRestaurantSettingsRequest,
} from "@/api-contracts";
import {
  restaurantSettingsRepository,
  type RestaurantSettingsRepository,
} from "./restaurant-settings.repository";
export type { RestaurantSettingsRepository } from "./restaurant-settings.repository";

export class RestaurantSettingsService {
  constructor(private readonly repository: RestaurantSettingsRepository) {}

  async get(restaurantId: string): Promise<RestaurantSettingsDto> {
    return requireRecord(
      "restaurant",
      await this.repository.find(restaurantId)
    );
  }

  async update(
    restaurantId: string,
    input: UpdateRestaurantSettingsRequest
  ): Promise<RestaurantSettingsDto> {
    return withRepositoryErrors("restaurant", () =>
      this.repository.update(restaurantId, input)
    );
  }
}

export const restaurantSettingsService = new RestaurantSettingsService(
  restaurantSettingsRepository
);
