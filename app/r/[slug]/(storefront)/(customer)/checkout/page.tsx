import type { Metadata } from "next";
import { requireCustomer } from "../../storefront-access";

const title = "Оформление заказа";
export const metadata: Metadata = { title, robots: { index: false } };

export default async function Page({
  params,
}: PageProps<"/r/[slug]/checkout">) {
  const { slug } = await params;
  await requireCustomer(slug);
  return <h1 className="text-h1">{title}</h1>;
}
