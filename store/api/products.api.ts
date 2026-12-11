import type {
  CreateProductRequest,
  MoveProductApiRequest,
  ProductDto,
  ProductListQuery,
  ProductListResponse,
  ProductPathParams,
  ResolvedSearchPaginationQuery,
  UpdateProductApiRequest,
  UpdateProductAvailabilityApiRequest,
} from "@/api-contracts";

import { API_ROUTES, URL } from "./config";
import { restaurantAuthApi } from "./restaurant-auth.api";

export const PRODUCT_TAG = "Product" as const;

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
      providesTags: [PRODUCT_TAG, "Category"],
    }),
    getProduct: builder.query<ProductDto, ProductPathParams>({
      query: ({ productId }) => ({
        url: API_ROUTES.restaurantProduct(productId),
        method: "GET",
      }),
      providesTags: [PRODUCT_TAG, "Category"],
    }),
    createProduct: builder.mutation<ProductDto, CreateProductRequest>({
      query: (data) => ({
        url: URL.RESTAURANT_PRODUCTS,
        method: "POST",
        data,
      }),
      invalidatesTags: [PRODUCT_TAG],
    }),
    updateProduct: builder.mutation<ProductDto, UpdateProductApiRequest>({
      query: ({ productId, data }) => ({
        url: API_ROUTES.restaurantProduct(productId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: [PRODUCT_TAG],
    }),
    moveProduct: builder.mutation<null, MoveProductApiRequest>({
      query: ({ productId, data }) => ({
        url: API_ROUTES.restaurantProductPosition(productId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: [PRODUCT_TAG],
    }),
    updateProductAvailability: builder.mutation<
      ProductDto,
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
                  if (product) product.isAvailable = data.isAvailable;
                }
              )
            )
          );
        const productPatch = dispatch(
          productsApi.util.updateQueryData(
            "getProduct",
            { productId },
            (draft) => {
              draft.isAvailable = data.isAvailable;
            }
          )
        );

        try {
          await queryFulfilled;
        } catch {
          productPatch.undo();
          listPatches.forEach((patch) => patch.undo());
        }
      },
      invalidatesTags: [PRODUCT_TAG],
    }),
    deleteProduct: builder.mutation<ProductDto, ProductPathParams>({
      query: ({ productId }) => ({
        url: API_ROUTES.restaurantProduct(productId),
        method: "DELETE",
      }),
      invalidatesTags: [PRODUCT_TAG],
    }),
    removeProductImage: builder.mutation<ProductDto, ProductPathParams>({
      query: ({ productId }) => ({
        url: API_ROUTES.restaurantProductImage(productId),
        method: "DELETE",
      }),
      invalidatesTags: [PRODUCT_TAG],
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
