import { RestaurantStorefront, storefrontMetadata } from "../../storefront";

export const metadata = storefrontMetadata;

export default async function Page({
  params,
}: PageProps<"/r/[slug]/product/[productSlug]">) {
  const { slug, productSlug } = await params;
  return <RestaurantStorefront productSlug={productSlug} slug={slug} />;
}
