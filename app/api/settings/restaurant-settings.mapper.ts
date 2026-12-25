import type {
  RestaurantSettingsDto,
  WorkingDay,
} from "@/api-contracts/restaurant-settings";
import { daysInWeek, type DeliverySchedule } from "@/lib/delivery-time";
import {
  scheduleFields,
  workingHoursSchema,
} from "@/lib/validation/restaurant-settings";
import type {
  ScheduleRecord,
  SettingsRecord,
} from "./restaurant-settings.repository";

export const readWorkingHours = ({
  workingHours,
}: ScheduleRecord): WorkingDay[] =>
  workingHours === null
    ? Array.from({ length: daysInWeek }, () => ({
        open: "",
        close: "",
        closed: true,
      }))
    : workingHoursSchema.validateSync(workingHours, { strict: true });

export const toRestaurantSettingsDto = ({
  longitude,
  latitude,
  ...record
}: SettingsRecord): RestaurantSettingsDto => ({
  ...record,
  coordinates:
    longitude === null || latitude === null ? null : [longitude, latitude],
  intervalMinutes: scheduleFields.intervalMinutes.validateSync(
    record.intervalMinutes
  ),
  workingHours: readWorkingHours(record),
});

export const toDeliverySchedule = (
  record: ScheduleRecord
): DeliverySchedule => ({
  timeZone: "Europe/Moscow",
  intervalMinutes: record.intervalMinutes,
  leadMinutes: record.leadMinutes,
  hours: Object.fromEntries(
    readWorkingHours(record).map(({ closed, open, close }, day) => [
      day,
      closed ? [] : [{ open, close }],
    ])
  ),
});
