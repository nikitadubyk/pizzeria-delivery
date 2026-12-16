import { randomUUID } from "node:crypto";
import {
  MAX_CART_LINES,
  MAX_QUANTITY,
  type CartItem,
  type AddCartItem,
  type UpdateCartItem,
  type RemoveCartItems,
  type CartEntry,
} from "@/api-contracts/cart";
import { ApiError, HttpStatus } from "@/app/api/common/api-response";

export function selectionKey(item: CartItem) {
  return JSON.stringify([
    item.productId,
    item.variantId,
    [...item.addonIds].sort(),
  ]);
}

function findLine(items: CartEntry[], id: string) {
  const line = items.find((item) => item.id === id);
  if (!line) throw new ApiError("Позиция не найдена", HttpStatus.NOT_FOUND);
  return line;
}

export function addCartItem(items: CartEntry[], item: AddCartItem) {
  return saveItem(items, { ...item, id: randomUUID() });
}

export function updateCartItem(items: CartEntry[], patch: UpdateCartItem) {
  const previous = findLine(items, patch.id);
  return saveItem(items, { ...previous, ...patch }, previous);
}

export function removeCartItems(items: CartEntry[], input: RemoveCartItems) {
  if (input.target === "all") return { items: [] };
  if (input.target === "unavailable") return { items, prune: true };
  const line = findLine(items, input.id);
  return { items: items.filter((item) => item !== line) };
}

function saveItem(items: CartEntry[], next: CartEntry, previous?: CartEntry) {
  const rest = previous ? items.filter((item) => item !== previous) : items;
  const selection = selectionKey(next);
  const match = rest.find((item) => selectionKey(item) === selection);
  if (match) {
    const quantity = match.quantity + next.quantity;
    if (quantity > MAX_QUANTITY)
      throw new ApiError(
        `В одной позиции может быть не больше ${MAX_QUANTITY} шт.`,
        HttpStatus.BAD_REQUEST
      );
    return {
      items: rest.map((item) =>
        item === match ? { ...item, quantity } : item
      ),
      changedId: match.id,
    };
  }
  if (rest.length >= MAX_CART_LINES)
    throw new ApiError(
      "В корзине слишком много позиций",
      HttpStatus.BAD_REQUEST
    );
  return {
    items: previous
      ? items.map((item) => (item === previous ? next : item))
      : [...items, next],
    changedId: next.id,
  };
}
