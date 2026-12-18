import { RestaurantStorefront, storefrontMetadata } from "./storefront";

export const metadata = storefrontMetadata;

export default async function Page({ params }: PageProps<"/r/[slug]">) {
  const { slug } = await params;
  return <RestaurantStorefront slug={slug} />;
}
