"use client";

import { createContext } from "react";
import type { CartItem } from "@/api-contracts/cart";

export const AddToCartContext = createContext<
  | {
      busy: boolean;
      submit: (item: CartItem) => Promise<boolean>;
    }
  | undefined
>(undefined);
