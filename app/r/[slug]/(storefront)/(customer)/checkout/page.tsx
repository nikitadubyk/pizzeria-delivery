import type { Metadata } from "next";
import { restaurantSettingsService } from "@/app/api/settings/restaurant-settings.service";
import { CheckoutDeliveryTime } from "@/components/checkout-delivery-time";
import { requireCustomer } from "../../storefront-access";

const title = "Оформление заказа";
export const metadata: Metadata = { title, robots: { index: false } };

export default async function Page({
  params,
}: PageProps<"/r/[slug]/checkout">) {
  const { slug } = await params;
  const restaurantId = await requireCustomer(slug);
  const schedule =
    await restaurantSettingsService.getDeliverySchedule(restaurantId);
  return (
    <section className="gap-lg grid min-w-0">
      <h1 className="text-h1">{title}</h1>
      <CheckoutDeliveryTime schedule={schedule} />
    </section>
  );
}
