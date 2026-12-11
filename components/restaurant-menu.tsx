import {
  Button,
  Card,
  EmptyState,
  PromoSlider,
  type PromoSliderItem,
} from "@/components/ui";
import { formatStorefrontPrice } from "@/lib/price";
import type { StorefrontMenuCategory } from "@/lib/storefront-menu";

type MenuProduct = StorefrontMenuCategory["products"][number];

function getProductPrice(
  product: MenuProduct
): ReturnType<typeof formatStorefrontPrice> | undefined {
  const cheapest = product.variants[0];
  if (!cheapest) return undefined;

  return formatStorefrontPrice(
    cheapest.price,
    product.discountPercent,
    product.variants.at(-1)?.price
  );
}

function MenuProductCard({ product }: { product: MenuProduct }) {
  const price = getProductPrice(product);
  if (!price) return null;

  return (
    <Card
      badge={product.badge}
      className="scroll-mt-(--storefront-scroll-offset)"
      id={`product-${product.id}`}
      imageLabel="Фото пока нет"
      imageSrc={product.imageUrl ?? undefined}
      title={product.name}
      {...price}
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
}: {
  restaurantName: string;
  categories: StorefrontMenuCategory[];
}) {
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
                  className="text-text mb-4 text-2xl font-extrabold"
                  id={`${category.id}-name`}
                >
                  {category.name}
                </h2>
                <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
                  {category.products.map((product) => (
                    <MenuProductCard key={product.id} product={product} />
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
