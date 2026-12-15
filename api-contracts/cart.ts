export const MAX_QUANTITY = 99;
export const MAX_CART_LINES = 100;

export type CartItem = {
  productId: string;
  variantId: string;
  addonIds: string[];
  quantity: number;
};

export type CartLineDto = {
  id: string;
  item: CartItem;
  name: string;
  imageUrl: string | null;
  variantLabel: string;
  addonNames: string[];
  unitPrice: number;
  lineTotal: number;
};

export type CartDto = {
  lines: CartLineDto[];
  unavailable: CartEntry[];
  count: number;
  originalSubtotal: number;
  discount: number;
  subtotal: number;
  deliveryPrice: number;
  total: number;
};

export type CartEntry = CartItem & { id: string };
export type AddCartItem = CartItem;
export type UpdateCartItem = { id: string } & Partial<
  Omit<CartItem, "productId">
>;
export type RemoveCartItems =
  | { target: "line"; id: string }
  | { target: "all" }
  | { target: "unavailable" };

export const EMPTY_CART: CartDto = {
  lines: [],
  unavailable: [],
  count: 0,
  originalSubtotal: 0,
  discount: 0,
  subtotal: 0,
  deliveryPrice: 0,
  total: 0,
};

export function cartEntries(cart: CartDto): CartEntry[] {
  return [
    ...cart.lines.map(({ id, item }) => ({ id, ...item })),
    ...cart.unavailable,
  ];
}
