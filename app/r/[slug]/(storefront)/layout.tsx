import { sessionTiming } from "@/app/api/customer-auth/session";
import { StorefrontLayout } from "@/components/storefront-layout";
import { StorefrontProvider } from "@/components/storefront-layout/storefront-context";
import { storefrontAccess } from "./storefront-access";

export default async function Layout({
  children,
  params,
}: LayoutProps<"/r/[slug]">) {
  const { slug } = await params;
  const { restaurant, isActive, session } = await storefrontAccess(slug);
  const customer = await session;

  return (
    <StorefrontProvider
      value={{
        name: restaurant.name,
        slug,
        isActive,
        primaryColor: restaurant.primaryColor,
        session: customer ? sessionTiming(customer.expiresAt) : customer,
      }}
    >
      <StorefrontLayout>{children}</StorefrontLayout>
    </StorefrontProvider>
  );
}
