import { IconArrowRight } from "@tabler/icons-react";

import { StorefrontName } from "@/components/storefront-layout/storefront-context";
import {
  Badge,
  Button,
  Card,
  PromoSlider,
  type PromoSliderItem,
} from "@/components/ui";
import { toKopecks } from "@/lib/money";
import { formatStorefrontPrice } from "@/lib/price";

import { menuCategories, promoOffers } from "./config";

const promoItems: PromoSliderItem[] = promoOffers.map((offer) => ({
  ...offer,
  action: (
    <Button rightSection={<IconArrowRight aria-hidden="true" size={18} />}>
      Заказать
    </Button>
  ),
  badge: <Badge tone="warning">{offer.badge}</Badge>,
  eyebrow: <StorefrontName />,
}));

function MenuSections() {
  return (
    <div className="grid gap-12">
      {menuCategories.map((category) => (
        <section
          className="scroll-mt-(--storefront-scroll-offset)"
          id={category.id}
          key={category.id}
        >
          <div className="mb-5 flex flex-wrap items-baseline gap-2">
            <h2 className="text-text text-h3 m-0">{category.label}</h2>
            <span className="text-muted text-body-sm">
              {category.products.length} позиции
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {category.products.map((product) => (
              <Card
                badge={product.badge}
                imageSrc={`/menu/${product.id}.webp`}
                key={product.id}
                title={product.name}
                {...formatStorefrontPrice(
                  toKopecks(product.price),
                  product.discountPercent
                )}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export const HomePage = () => (
  <>
    <h1 className="sr-only">
      Меню пиццерии <StorefrontName />
    </h1>

    <div id="promotions" className="scroll-mt-(--storefront-scroll-offset)">
      <PromoSlider items={promoItems} />
    </div>

    <section
      aria-label="Меню"
      className="mt-8 scroll-mt-(--storefront-scroll-offset)"
      id="menu"
    >
      <MenuSections />
    </section>
  </>
);
