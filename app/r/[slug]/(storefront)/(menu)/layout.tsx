import { initialCart, storefrontCart } from "@/app/api/cart/cart.service";
import { AppFooter } from "@/components/app-footer";
import { StorefrontBody } from "@/components/storefront-layout";
import { joinStrings } from "@/lib/join-strings";
import { loadMenu } from "./storefront";

export default async function MenuLayout({
  children,
  params,
}: LayoutProps<"/r/[slug]">) {
  const { slug } = await params;
  const menu = await loadMenu(slug);
  const { restaurant, isActive, session } = menu;
  const [categories, customer, entries] = await Promise.all([
    menu.categories,
    session,
    isActive
      ? session.then((current) =>
          storefrontCart(restaurant, current?.customerId)
        )
      : [],
  ]);
  const products = categories.flatMap((category) => category.products);

  return (
    <StorefrontBody
      key={joinStrings([restaurant.id, customer?.customerId ?? "guest"], ":")}
      cart={
        isActive
          ? {
              products,
              initial: initialCart(restaurant, entries, products),
            }
          : undefined
      }
      categories={categories.map(({ id, name }) => ({ id, label: name }))}
      footer={<AppFooter description={null} salesPoints={[]} />}
    >
      {children}
    </StorefrontBody>
  );
}
