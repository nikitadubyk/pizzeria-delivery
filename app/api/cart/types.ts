import type { CartEntry } from "@/api-contracts/cart";
import type { RestaurantDb } from "@/lib/prisma";

export type CartOwner = { customerId: string } | { guestTokenHash: string };
export type Transaction = Pick<RestaurantDb, "cart" | "$executeRaw">;

export type Change = (items: CartEntry[]) => {
  items: CartEntry[];
  changedId?: string;
  prune?: boolean;
};
