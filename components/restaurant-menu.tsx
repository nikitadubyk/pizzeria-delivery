import {
  Button,
  EmptyState,
  PromoSlider,
  type PromoSliderItem,
} from "@/components/ui";
import { formatStorefrontPrice } from "@/lib/price";
import type { StorefrontMenuCategory } from "@/lib/storefront-menu";

import { LinkedRestaurantMenuProduct } from "./restaurant-menu-product";
import type {
  MenuProduct,
  MenuProductCardProps,
  RestaurantMenuProps,
} from "./types";

function getProductPrice(
  product: MenuProduct
): ReturnType<typeof formatStorefrontPrice> | undefined {
  const prices = product.variants.map(({ price }) => price);
  if (prices.length === 0) return undefined;

  return formatStorefrontPrice(
    Math.min(...prices),
    product.discountPercent,
    Math.max(...prices)
  );
}

function MenuProductCard({ menuPath, product }: MenuProductCardProps) {
  const price = getProductPrice(product);
  if (!price) return null;

  return (
    <LinkedRestaurantMenuProduct
      menuPath={menuPath}
      price={price}
      product={product}
    />
  );
}

function getFeaturedItems(
  categories: StorefrontMenuCategory[]
): PromoSliderItem[] {
  return categories
    .flatMap(({ products }) => products)
    .filter(({ variants }) => variants.length > 0)
    .slice(0, 3)
    .map((product) => {
      const description = product.description || product.baseComposition;

      return {
        id: product.id,
        title: product.name,
        eyebrow: "Из меню",
        description: description && (
          <span className="line-clamp-3">{description}</span>
        ),
        price: getProductPrice(product)?.price,
        imageSrc: product.imageUrl ?? undefined,
        imageAlt: product.name,
        action: (
          <Button component="a" href={`#product-${product.id}`}>
            Смотреть в меню
          </Button>
        ),
      };
    });
}

export function RestaurantMenu({
  restaurantName,
  categories,
  menuPath,
}: RestaurantMenuProps) {
  const featured = getFeaturedItems(categories);

  return (
    <>
      <h1 className="sr-only">Меню {restaurantName}</h1>
      <PromoSlider
        ariaLabel="Подборка из меню"
        className="mb-8"
        items={featured}
      />
      <section
        aria-label="Меню"
        className="scroll-mt-(--storefront-scroll-offset)"
        id="menu"
      >
        {categories.length > 0 ? (
          <div className="grid gap-10">
            {categories.map((category) => (
              <section
                aria-labelledby={`${category.id}-name`}
                className="scroll-mt-(--storefront-scroll-offset)"
                id={category.id}
                key={category.id}
              >
                <h2
                  className="text-text text-h3 mb-4"
                  id={`${category.id}-name`}
                >
                  {category.name}
                </h2>
                <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
                  {category.products.map((product) => (
                    <MenuProductCard
                      key={product.id}
                      menuPath={menuPath}
                      product={product}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState title="Меню пока не опубликовано" />
        )}
      </section>
    </>
  );
}
