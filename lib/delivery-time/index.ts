import dayjs, { type Dayjs } from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import type { DeliveryDay, DeliverySchedule, DeliverySlot } from "./types";

dayjs.extend(utc);
dayjs.extend(timezone);

export type {
  DeliveryDay,
  DeliverySchedule,
  DeliveryShift,
  DeliverySlot,
} from "./types";

export const deliveryTimeUnavailable = "Выберите другое время доставки";
export const deliveryDayCount = 8;
export const daysInWeek = 7;
const defaultInterval = 15;
const dateFormat = "YYYY-MM-DD";
export const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function deliveryCutoff(leadMinutes = 0, now = dayjs()) {
  return now.add(leadMinutes, "minute").valueOf();
}

function restaurantTime(timeZone: string, now: Dayjs): Dayjs | null {
  if (!timeZone || !now.isValid()) return null;
  try {
    return now.tz(timeZone);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

function scheduleDates(
  {
    timeZone,
    intervalMinutes = defaultInterval,
    leadMinutes = 0,
  }: DeliverySchedule,
  now: Dayjs,
  selected?: Dayjs
) {
  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes <= 0 ||
    !Number.isInteger(leadMinutes) ||
    leadMinutes < 0
  ) {
    return [];
  }

  const today = restaurantTime(timeZone, now);
  if (!today) return [];

  const dates = Array.from({ length: deliveryDayCount }, (_, index) =>
    today.add(index, "day")
  );
  if (!selected) return dates;
  const selectedDate = selected.tz(timeZone).format(dateFormat);
  return dates.filter((day) => day.format(dateFormat) === selectedDate);
}

type ShiftPeriod = { from: Dayjs; until: Dayjs };

function shiftsStartingOn(
  day: Dayjs,
  { hours, timeZone }: DeliverySchedule,
  overnightOnly = false
): ShiftPeriod[] {
  const periods: ShiftPeriod[] = [];
  for (const { open, close } of hours[day.day()] ?? []) {
    if (overnightOnly && close >= open) continue;
    if (!timePattern.test(open) || open === close) continue;
    if (close !== "24:00" && !timePattern.test(close)) continue;

    const lastDay = close < open || close === "24:00" ? day.add(1, "day") : day;
    const closeTime = close === "24:00" ? "00:00" : close;
    periods.push({
      from: dayjs.tz(`${day.format(dateFormat)} ${open}`, timeZone),
      until: dayjs.tz(`${lastDay.format(dateFormat)} ${closeTime}`, timeZone),
    });
  }
  return periods;
}

function shiftsForDates(
  dates: Dayjs[],
  schedule: DeliverySchedule
): ShiftPeriod[] {
  const previous = dates[0].subtract(1, "day");
  return [
    ...shiftsStartingOn(previous, schedule, true),
    ...dates.flatMap((day) => shiftsStartingOn(day, schedule)),
  ];
}

export function isRestaurantOpen(
  schedule: DeliverySchedule,
  now: Dayjs = dayjs()
): boolean {
  const today = restaurantTime(schedule.timeZone, now);
  if (!today) return false;

  const timestamp = now.valueOf();
  return shiftsForDates([today], schedule).some(
    ({ from, until }) =>
      from.valueOf() <= timestamp && timestamp < until.valueOf()
  );
}

export function getNextOpeningTime(
  schedule: DeliverySchedule,
  now: Dayjs = dayjs()
): Dayjs | null {
  const today = restaurantTime(schedule.timeZone, now);
  if (!today) return null;

  let openUntil = now.valueOf();
  for (let offset = -1; offset <= daysInWeek; offset++) {
    const day = today.add(offset, "day");
    const shifts = shiftsStartingOn(day, schedule, offset < 0);
    shifts.sort((a, b) => a.from.valueOf() - b.from.valueOf());
    for (const { from, until } of shifts) {
      if (from.valueOf() > openUntil) return from;
      openUntil = Math.max(openUntil, until.valueOf());
    }
  }
  return null;
}

function shiftSlots(
  { from, until }: ShiftPeriod,
  { timeZone, intervalMinutes = defaultInterval }: DeliverySchedule,
  cutoff: number
): DeliverySlot[] {
  const offsetChanges = from.utcOffset() !== until.utcOffset();
  const slots: DeliverySlot[] = [];

  const count = Math.floor(until.diff(from, "minute") / intervalMinutes);
  for (let index = 0; index < count; index++) {
    const start = from.add(index * intervalMinutes, "minute");
    if (start.valueOf() <= cutoff) continue;
    const end = start.add(intervalMinutes, "minute");
    slots.push(
      offsetChanges
        ? { start: start.tz(timeZone), end: end.tz(timeZone) }
        : { start, end }
    );
  }
  return slots;
}

export function getDeliveryDays(
  schedule: DeliverySchedule,
  now: Dayjs = dayjs(),
  selected?: Dayjs
): DeliveryDay[] {
  const dates = scheduleDates(schedule, now, selected);
  if (!dates.length) return [];

  const slotsByDate = new Map<string, Map<number, DeliverySlot>>();
  for (const date of dates) slotsByDate.set(date.format(dateFormat), new Map());
  const cutoff = deliveryCutoff(schedule.leadMinutes, now);
  for (const period of shiftsForDates(dates, schedule)) {
    for (const slot of shiftSlots(period, schedule, cutoff)) {
      const date = slot.start.format(dateFormat);
      slotsByDate.get(date)?.set(slot.start.valueOf(), slot);
    }
  }

  return Array.from(slotsByDate, ([date, slots]) => ({
    date,
    slots: [...slots.values()].sort((a, b) => a.start.diff(b.start)),
  }));
}

export function isDeliveryTimeAvailable(
  schedule: DeliverySchedule,
  value: string
) {
  const now = dayjs();
  const start = dayjs(value);
  if (
    !start.isValid() ||
    start.valueOf() <= deliveryCutoff(schedule.leadMinutes, now)
  )
    return false;
  const days = getDeliveryDays(schedule, now, start);
  return !!findDeliverySlot(days, value);
}

export function findDeliverySlot(days: DeliveryDay[], value: string) {
  for (const day of days) {
    const slot = day.slots.find(({ start }) => start.toISOString() === value);
    if (slot) return { day, slot };
  }
}
