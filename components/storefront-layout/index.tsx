import type { ReactNode } from "react";

import type { CartDto } from "@/api-contracts/cart";
import { AppHeader } from "@/components/app-header";
import { PageContainer } from "@/components/page-container";
import type { MenuProduct } from "@/components/restaurant-menu/types";
import { StorefrontCart } from "@/components/storefront-cart";
import type { CategoryTabItem } from "@/components/ui";
import { cn } from "@/lib/class-names";

import { RestaurantCategoryTabs } from "./restaurant-category-tabs";
import { StorefrontTheme } from "./storefront-theme";

export const StorefrontLayout = ({ children }: { children: ReactNode }) => (
  <StorefrontTheme className="flex flex-1 flex-col [--storefront-brand-height:var(--spacing-storefront-brand)] lg:[--storefront-brand-height:var(--spacing-storefront-brand-lg)]">
    {children}
  </StorefrontTheme>
);

type StorefrontBodyProps = {
  cart?: { products: MenuProduct[]; initial: CartDto };
  categories?: CategoryTabItem[];
  children: ReactNode;
  footer?: ReactNode;
};

export function StorefrontBody({
  cart,
  categories = [],
  children,
  footer,
}: StorefrontBodyProps) {
  const hasFilters = categories.length > 1;
  const filters = (
    <div className="bg-background rounded-t-3xl pt-(--storefront-body-inset) lg:rounded-t-[3rem]">
      {hasFilters && (
        <PageContainer>
          <RestaurantCategoryTabs items={categories} />
        </PageContainer>
      )}
    </div>
  );
  const main = (
    <main className="bg-background text-text flex-1 pt-3 pb-20 lg:pt-4">
      <PageContainer>{children}</PageContainer>
    </main>
  );

  return (
    <div
      className={cn(
        "flex flex-1 flex-col [--storefront-scroll-offset:calc(var(--storefront-brand-height)+var(--storefront-body-inset)+var(--storefront-filters-height,0px)+1rem)]",
        hasFilters
          ? "[--storefront-body-inset:0.5rem] [--storefront-filters-height:3.5rem] lg:[--storefront-body-inset:1rem]"
          : "[--storefront-body-inset:1.5rem] lg:[--storefront-body-inset:3rem]"
      )}
    >
      {cart ? (
        <StorefrontCart {...cart} filters={filters}>
          {main}
        </StorefrontCart>
      ) : (
        <>
          <AppHeader>{filters}</AppHeader>
          {main}
        </>
      )}
      {footer}
    </div>
  );
}
