import { productTags as tags, categoryTags, addonTags } from "./entity-tags";
import type {
  CreateProductRequest,
  MoveProductApiRequest,
  ProductDto,
  ProductAvailabilityDto,
  ProductImageDto,
  ProductListQuery,
  ProductListResponse,
  ProductPathParams,
  ResolvedSearchPaginationQuery,
  UpdateProductApiRequest,
  UpdateProductAvailabilityApiRequest,
} from "@/api-contracts";

import { API_ROUTES, URL } from "./config";
import { restaurantAuthApi } from "./restaurant-auth.api";

type ProductListApiQuery = ResolvedSearchPaginationQuery &
  Pick<ProductListQuery, "categoryId" | "groupByCategory" | "isAvailable">;

export const productsApi = restaurantAuthApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductListResponse, ProductListApiQuery>({
      query: (params) => ({
        url: URL.RESTAURANT_PRODUCTS,
        method: "GET",
        params,
      }),
      providesTags: (result, _, query) => [
        ...tags.page(result),
        ...[...new Set((result?.items ?? []).map((p) => p.categoryId))].map(
          categoryTags.relation
        ),
        ...(query.isAvailable !== undefined ? [tags.item("FILTERED")] : []),
      ],
    }),
    getProduct: builder.query<ProductDto, ProductPathParams>({
      query: ({ productId }) => ({
        url: API_ROUTES.restaurantProduct(productId),
        method: "GET",
      }),
      providesTags: (result, _, { productId }) => [
        tags.item(productId),
        ...(result
          ? [
              tags.relation(result.categoryId),
              categoryTags.relation(result.categoryId),
              ...result.addons.map(({ addonId }) =>
                addonTags.relation(addonId)
              ),
            ]
          : []),
      ],
    }),
    createProduct: builder.mutation<ProductDto, CreateProductRequest>({
      query: (data) => ({
        url: URL.RESTAURANT_PRODUCTS,
        method: "POST",
        data,
      }),
      invalidatesTags: (_, error) => (error ? [] : [tags.list]),
    }),
    updateProduct: builder.mutation<ProductDto, UpdateProductApiRequest>({
      query: ({ productId, data }) => ({
        url: API_ROUTES.restaurantProduct(productId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, error, { productId: id }) =>
        error ? [] : [tags.item(id), tags.list],
    }),
    moveProduct: builder.mutation<null, MoveProductApiRequest>({
      query: ({ productId, data }) => ({
        url: API_ROUTES.restaurantProductPosition(productId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, error, { productId: id, categoryId }) =>
        error ? [] : [tags.list, tags.item(id), tags.relation(categoryId)],
    }),
    updateProductAvailability: builder.mutation<
      ProductAvailabilityDto,
      UpdateProductAvailabilityApiRequest
    >({
      query: ({ productId, data }) => ({
        url: API_ROUTES.restaurantProductAvailability(productId),
        method: "PATCH",
        data,
      }),
      onQueryStarted: async (
        { productId, data },
        { dispatch, getState, queryFulfilled }
      ) => {
        const apply = (
          fields: Pick<ProductAvailabilityDto, "isAvailable"> &
            Partial<Pick<ProductAvailabilityDto, "updatedAt">>
        ) => {
          const listPatches = productsApi.util
            .selectCachedArgsForQuery(getState(), "getProducts")
            .filter((query) => query.isAvailable === undefined)
            .map((query) =>
              dispatch(
                productsApi.util.updateQueryData(
                  "getProducts",
                  query,
                  (draft) => {
                    const product = draft.items.find(
                      (item) => item.id === productId
                    );
                    if (product) Object.assign(product, fields);
                  }
                )
              )
            );
          const productPatch = dispatch(
            productsApi.util.updateQueryData(
              "getProduct",
              { productId },
              (draft) => {
                Object.assign(draft, fields);
              }
            )
          );

          return [productPatch, ...listPatches];
        };
        const patches = apply(data);
        try {
          const {
            data: { isAvailable, updatedAt },
          } = await queryFulfilled;
          apply({ isAvailable, updatedAt });
        } catch {
          patches.forEach((patch) => patch.undo());
        }
      },
      invalidatesTags: (_, error) => (error ? [] : [tags.item("FILTERED")]),
    }),
    deleteProduct: builder.mutation<ProductDto, ProductPathParams>({
      query: ({ productId }) => ({
        url: API_ROUTES.restaurantProduct(productId),
        method: "DELETE",
      }),
      invalidatesTags: (_, error, { productId: id }) =>
        error ? [] : [tags.list, tags.item(id)],
    }),
    removeProductImage: builder.mutation<
      ProductImageDto,
      ProductPathParams & { imageRevision: number }
    >({
      query: ({ productId, imageRevision }) => ({
        url: API_ROUTES.restaurantProductImage(productId),
        params: { imageRevision },
        method: "DELETE",
      }),
      invalidatesTags: (_, error, { productId: id }) =>
        error ? [] : [tags.item(id)],
    }),
  }),
});

export const {
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetProductQuery,
  useGetProductsQuery,
  useMoveProductMutation,
  useRemoveProductImageMutation,
  useUpdateProductMutation,
  useUpdateProductAvailabilityMutation,
} = productsApi;
