import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StorefrontLayout } from "@/components/storefront-layout";
import { storefrontAccess, storefrontHeader } from "../storefront-access";

export const metadata: Metadata = {
  title: "Мой профиль",
  robots: { index: false },
};

export default async function Page({ params }: PageProps<"/r/[slug]/profile">) {
  const { slug } = await params;
  const access = await storefrontAccess(slug);
  const customerAuth = await access.getCustomerAuth();
  if (!customerAuth?.session) redirect(`/r/${slug}`);

  return (
    <StorefrontLayout
      header={storefrontHeader(access, customerAuth, "profile")}
      primaryColor={access.restaurant.primaryColor}
    >
      {null}
    </StorefrontLayout>
  );
}
