import type { Metadata } from "next";
import { requireCustomer } from "../../storefront-access";

export const metadata: Metadata = {
  title: "Мой профиль",
  robots: { index: false },
};

export default async function Page({ params }: PageProps<"/r/[slug]/profile">) {
  const { slug } = await params;
  await requireCustomer(slug);
  return null;
}
