"use client";

import { use, useState } from "react";
import Link from "next/link";
import { IconArrowLeft, IconEdit } from "@tabler/icons-react";
import { Details } from "@/components/details";
import { RestaurantFormDialog } from "@/components/restaurant-form-dialog";
import { Badge, Button } from "@/components/ui";
import { ROUTES } from "@/config/routes";
import { useGetRestaurantQuery } from "@/store/api/super-admin.api";
import { AdminPageWrapper } from "../../admin-page-wrapper";
import { CostReportPanel } from "../../verification-costs/cost-report-panel";
import { statusPresentation } from "../config";
import { getRestaurantDetails } from "./config";

export default function RestaurantPage({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const { restaurantId } = use(params);
  const [editing, setEditing] = useState(false);
  const query = useGetRestaurantQuery({ restaurantId });
  const restaurant = query.currentData;
  const status = restaurant && statusPresentation[restaurant.status];

  return (
    <AdminPageWrapper className="grid-rows-[auto_1fr] md:overflow-y-auto">
      <div>
        <Button
          component={Link}
          href={ROUTES.SUPER_ADMIN.RESTAURANTS}
          variant="ghost"
          size="sm"
          leftSection={<IconArrowLeft size={16} aria-hidden />}
        >
          Рестораны
        </Button>
      </div>
      <Details
        className="gap-lg flex min-h-0 flex-col"
        query={query}
        errorMessage="Не удалось загрузить ресторан"
      >
        {restaurant && status && (
          <>
            <div className="gap-md flex flex-wrap items-center">
              <h1 className="text-h1 text-text m-0 break-all">
                {restaurant.name}
              </h1>
              <Badge tone={status.tone}>{status.label}</Badge>
              <Button
                className="sm:ml-auto"
                size="sm"
                variant="secondary"
                leftSection={<IconEdit size={16} aria-hidden />}
                onClick={() => setEditing(true)}
              >
                Изменить
              </Button>
            </div>
            <dl className="gap-md border-border pb-md m-0 grid grid-cols-2 border-b xl:grid-cols-4">
              {getRestaurantDetails(restaurant).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted text-caption-strong">{label}</dt>
                  <dd className="text-body-sm m-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
            <CostReportPanel key={restaurantId} restaurantId={restaurantId} />
            <RestaurantFormDialog
              opened={editing}
              onClose={() => setEditing(false)}
              restaurant={restaurant}
            />
          </>
        )}
      </Details>
    </AdminPageWrapper>
  );
}
