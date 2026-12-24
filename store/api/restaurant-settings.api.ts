import type {
  RestaurantSettingsDto,
  UpdateRestaurantSettingsRequest,
} from "@/api-contracts";

import { URL } from "./config";
import type { RootState } from "../store";
import { restaurantAuthApi } from "./restaurant-auth.api";

export const restaurantSettingsMutationOptions = {
  fixedCacheKey: "restaurant-settings",
};

export const restaurantSettingsApi = restaurantAuthApi.injectEndpoints({
  endpoints: (builder) => ({
    getRestaurantSettings: builder.query<RestaurantSettingsDto, void>({
      query: () => ({
        url: URL.RESTAURANT_SETTINGS,
        method: "GET",
      }),
    }),
    updateRestaurantSettings: builder.mutation<
      RestaurantSettingsDto,
      UpdateRestaurantSettingsRequest
    >({
      query: (data) => ({
        url: URL.RESTAURANT_SETTINGS,
        method: "PATCH",
        data,
      }),
      onQueryStarted: async (_, { dispatch, getState, queryFulfilled }) => {
        const sessionRevision = () =>
          (getState() as RootState).restaurantAuth.revision;
        const revision = sessionRevision();
        const result = await queryFulfilled.catch(() => null);
        if (!result || revision !== sessionRevision()) return;
        dispatch(
          restaurantSettingsApi.util.updateQueryData(
            "getRestaurantSettings",
            undefined,
            () => result.data
          )
        );
      },
    }),
  }),
});

export const {
  useGetRestaurantSettingsQuery,
  useUpdateRestaurantSettingsMutation,
} = restaurantSettingsApi;
