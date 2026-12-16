import type { RestaurantStatus } from "@/api-contracts";
import type { AppBadgeTone } from "@/components/ui";

export const statusPresentation: Record<
  RestaurantStatus,
  { label: string; tone: AppBadgeTone }
> = {
  ACTIVE: { label: "Активен", tone: "success" },
  SUSPENDED: { label: "Приостановлен", tone: "warning" },
  ARCHIVED: { label: "В архиве", tone: "neutral" },
};
