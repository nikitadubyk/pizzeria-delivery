import type { Dayjs } from "dayjs";

export type DeliveryShift = { open: string; close: string };

export type DeliverySchedule = {
  timeZone: string;
  hours: Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, readonly DeliveryShift[]>>;
  intervalMinutes?: number;
  leadMinutes?: number;
};

export type DeliverySlot = {
  start: Dayjs;
  end: Dayjs;
};

export type DeliveryDay = {
  date: string;
  slots: DeliverySlot[];
};
