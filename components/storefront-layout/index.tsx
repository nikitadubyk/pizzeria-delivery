import type { ReactNode } from "react";

import { AppHeader, type AppHeaderProps } from "@/components/app-header";
import { PageContainer } from "@/components/page-container";
import type { MenuProduct } from "@/components/restaurant-menu/types";
import { StorefrontCart } from "@/components/storefront-cart";
import type { CategoryTabItem } from "@/components/ui";
import { cn } from "@/lib/class-names";

import { RestaurantCategoryTabs } from "./restaurant-category-tabs";
import { StorefrontTheme } from "./storefront-theme";

type StorefrontLayoutProps = {
  cart?: { slug: string; products: MenuProduct[] };
  categories?: CategoryTabItem[];
  children: ReactNode;
  footer?: ReactNode;
  header: Omit<AppHeaderProps, "children">;
  primaryColor?: string | null;
};

export function StorefrontLayout({
  cart,
  categories = [],
  children,
  footer,
  header,
  primaryColor,
}: StorefrontLayoutProps) {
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
    <StorefrontTheme
      className={cn(
        "flex flex-1 flex-col [--storefront-brand-height:var(--spacing-storefront-brand)] [--storefront-scroll-offset:calc(var(--storefront-brand-height)+var(--storefront-body-inset)+var(--storefront-filters-height,0px)+1rem)] lg:[--storefront-brand-height:var(--spacing-storefront-brand-lg)]",
        hasFilters
          ? "[--storefront-body-inset:0.5rem] [--storefront-filters-height:3.5rem] lg:[--storefront-body-inset:1rem]"
          : "[--storefront-body-inset:1.5rem] lg:[--storefront-body-inset:3rem]"
      )}
      primaryColor={primaryColor}
    >
      {cart ? (
        <StorefrontCart
          key={cart.slug}
          {...cart}
          header={{ ...header, children: filters }}
        >
          {main}
        </StorefrontCart>
      ) : (
        <>
          <AppHeader {...header}>{filters}</AppHeader>
          {main}
        </>
      )}
      {footer}
    </StorefrontTheme>
  );
}
