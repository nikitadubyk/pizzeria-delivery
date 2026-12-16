import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/app/api/customer-auth/session";
import { StorefrontLayout } from "@/components/storefront-layout";
import { storefrontAccess, storefrontHeader } from "../storefront-access";

export const metadata: Metadata = {
  title: "Мой профиль",
  robots: { index: false },
};

export default async function Page({ params }: PageProps<"/r/[slug]/profile">) {
  const { slug } = await params;
  const access = await storefrontAccess(slug);
  const { restaurant, authEnabled } = access;
  if (!authEnabled || !(await currentCustomer(restaurant.id)))
    redirect(`/r/${slug}`);

  return (
    <StorefrontLayout
      header={storefrontHeader(access, true, "profile")}
      primaryColor={restaurant.primaryColor}
    >
      {null}
    </StorefrontLayout>
  );
}
