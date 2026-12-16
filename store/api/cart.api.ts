import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import type {
  CartEntry,
  AddCartItem,
  UpdateCartItem,
  RemoveCartItems,
  CartDto,
} from "@/api-contracts/cart";

type CartState = { slug: string; items: CartEntry[] };
type CartRequest<T> = CartState & { input: T };

function cartRequest(
  {
    slug,
    items,
    input,
  }: CartState & { input?: AddCartItem | UpdateCartItem | RemoveCartItems },
  method: "POST" | "PATCH" | "DELETE",
  url = ""
) {
  return {
    url,
    method,
    headers: { [RESTAURANT_SLUG_HEADER]: slug },
    body: { items, ...input },
  };
}

export const cartApi = createApi({
  reducerPath: "cartApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/cart",
    credentials: "omit",
    timeout: 15000,
  }),
  endpoints: (builder) => ({
    addItem: builder.mutation<CartDto, CartRequest<AddCartItem>>({
      query: (request) => cartRequest(request, "POST"),
    }),
    updateItem: builder.mutation<CartDto, CartRequest<UpdateCartItem>>({
      query: (request) => cartRequest(request, "PATCH"),
    }),
    removeItems: builder.mutation<CartDto, CartRequest<RemoveCartItems>>({
      query: (request) => cartRequest(request, "DELETE"),
    }),
    refresh: builder.mutation<CartDto, CartState>({
      query: (request) => cartRequest(request, "POST", "refresh"),
    }),
  }),
});
