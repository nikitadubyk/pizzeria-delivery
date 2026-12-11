import type { ReactNode } from "react";
import { RestaurantAuthGuard } from "@/components/admin/restaurant-auth-guard";

export default function RestaurantLoginLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <RestaurantAuthGuard guest>{children}</RestaurantAuthGuard>;
}
