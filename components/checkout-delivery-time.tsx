"use client";

import { useState } from "react";
import {
  DeliveryTimePicker,
  type DeliverySchedule,
} from "@/components/ui/delivery-time-picker";

export const CheckoutDeliveryTime = ({
  schedule,
}: {
  schedule: DeliverySchedule;
}) => {
  const [value, setValue] = useState("");
  return (
    <div className="gap-sm grid min-w-0">
      <DeliveryTimePicker
        schedule={schedule}
        value={value}
        onChange={setValue}
      />
      <p className="text-body-sm text-muted">Время указано по Москве.</p>
    </div>
  );
};
