import { addonTags as tags } from "./entity-tags";
import type {
  AddonDto,
  AddonListResponse,
  AddonOptionDto,
  AddonPathParams,
  CreateAddonRequest,
  RemoveAddonImageApiRequest,
  ResolvedSearchPaginationQuery,
  UpdateAddonApiRequest,
  UpdateAddonAvailabilityApiRequest,
} from "@/api-contracts";
import { API_ROUTES, URL } from "./config";
import { restaurantAuthApi } from "./restaurant-auth.api";

export const addonsApi = restaurantAuthApi.injectEndpoints({
  endpoints: (builder) => ({
    getAddons: builder.query<AddonListResponse, ResolvedSearchPaginationQuery>({
      query: (params) => ({
        url: URL.RESTAURANT_ADDONS,
        method: "GET",
        params,
      }),
      providesTags: tags.page,
    }),
    getAddonOptions: builder.query<AddonOptionDto[], void>({
      query: () => ({
        url: URL.RESTAURANT_ADDON_OPTIONS,
        method: "GET",
      }),
      providesTags: [tags.options],
    }),
    getAddon: builder.query<AddonDto, AddonPathParams>({
      query: ({ addonId }) => ({
        url: API_ROUTES.restaurantAddon(addonId),
        method: "GET",
      }),
      providesTags: (_, __, { addonId }) => [tags.item(addonId)],
    }),
    createAddon: builder.mutation<AddonDto, CreateAddonRequest>({
      query: (data) => ({ url: URL.RESTAURANT_ADDONS, method: "POST", data }),
      invalidatesTags: (_, error) => (error ? [] : [tags.list, tags.options]),
    }),
    updateAddon: builder.mutation<AddonDto, UpdateAddonApiRequest>({
      query: ({ addonId, data }) => ({
        url: API_ROUTES.restaurantAddon(addonId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, error, { addonId: id, data }) =>
        error
          ? []
          : [
              tags.item(id),
              tags.options,
              tags.relation(id),
              ...(data.name !== undefined ? [tags.list] : []),
            ],
    }),
    updateAddonAvailability: builder.mutation<
      AddonDto,
      UpdateAddonAvailabilityApiRequest
    >({
      query: ({ addonId, data }) => ({
        url: API_ROUTES.restaurantAddonAvailability(addonId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, error, { addonId: id }) =>
        error ? [] : [tags.item(id), tags.options, tags.relation(id)],
    }),
    removeAddonImage: builder.mutation<AddonDto, RemoveAddonImageApiRequest>({
      query: ({ addonId, imageRevision }) => ({
        url: API_ROUTES.restaurantAddonImage(addonId),
        method: "DELETE",
        params: { imageRevision },
      }),
      invalidatesTags: (_, error, { addonId: id }) =>
        error ? [] : [tags.item(id)],
    }),
    deleteAddon: builder.mutation<AddonDto, AddonPathParams>({
      query: ({ addonId }) => ({
        url: API_ROUTES.restaurantAddon(addonId),
        method: "DELETE",
      }),
      invalidatesTags: (_, error, { addonId: id }) =>
        error
          ? []
          : [tags.list, tags.item(id), tags.options, tags.relation(id)],
    }),
  }),
});

export const {
  useGetAddonsQuery,
  useGetAddonOptionsQuery,
  useGetAddonQuery,
  useCreateAddonMutation,
  useUpdateAddonMutation,
  useUpdateAddonAvailabilityMutation,
  useRemoveAddonImageMutation,
  useDeleteAddonMutation,
} = addonsApi;
