import type Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { StorefrontSession } from "@/api-contracts/customer-auth";

export type Storefront = {
  name: string;
  slug: string;
  isActive: boolean;
  primaryColor?: string | null;
  session?: StorefrontSession | null;
};

export type StorefrontProviderProps = {
  value: Storefront;
  children: ReactNode;
};

export type StorefrontHomeLinkProps = Pick<
  ComponentProps<typeof Link>,
  "children" | "className"
>;
