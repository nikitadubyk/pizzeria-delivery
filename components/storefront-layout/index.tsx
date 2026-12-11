import type { ReactNode } from "react";

import { AppHeader, type AppHeaderProps } from "@/components/app-header";
import { PageContainer } from "@/components/page-container";
import { RestaurantCategoryTabs } from "@/components/restaurant-category-tabs";
import type { CategoryTabItem } from "@/components/ui";
import { cn } from "@/lib/class-names";

import { StorefrontTheme } from "./storefront-theme";

type StorefrontLayoutProps = {
  categories?: CategoryTabItem[];
  children: ReactNode;
  footer?: ReactNode;
  header: Omit<AppHeaderProps, "children">;
  primaryColor?: string | null;
};

export function StorefrontLayout({
  categories = [],
  children,
  footer,
  header,
  primaryColor,
}: StorefrontLayoutProps) {
  const hasFilters = categories.length > 1;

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
      <AppHeader {...header}>
        <div className="bg-background rounded-t-3xl pt-(--storefront-body-inset) lg:rounded-t-[3rem]">
          {hasFilters && (
            <PageContainer>
              <RestaurantCategoryTabs items={categories} />
            </PageContainer>
          )}
        </div>
      </AppHeader>
      <main className="bg-background text-text flex-1 pt-3 pb-20 lg:pt-4">
        <PageContainer>{children}</PageContainer>
      </main>
      {footer}
    </StorefrontTheme>
  );
}
