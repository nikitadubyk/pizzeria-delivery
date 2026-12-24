import {
  DELIVERY_INTERVALS,
  type WorkingDay,
} from "@/api-contracts/restaurant-settings";
import { hasShift } from "@/lib/validation/restaurant-settings";

export const workingWeek = [
  { day: 1, label: "Понедельник" },
  { day: 2, label: "Вторник" },
  { day: 3, label: "Среда" },
  { day: 4, label: "Четверг" },
  { day: 5, label: "Пятница" },
  { day: 6, label: "Суббота" },
  { day: 0, label: "Воскресенье" },
];

export const getWeekFromFirstDay = (
  hours: WorkingDay[]
): WorkingDay[] | null => {
  const first = hours[workingWeek[0].day];
  if (!hasShift(first)) return null;

  const differs = hours.some(
    ({ closed, open, close }) =>
      closed || open !== first.open || close !== first.close
  );
  return differs ? hours.map(() => ({ ...first })) : null;
};

export const workingTimeFields = [
  { key: "open", label: "Открытие" },
  { key: "close", label: "Закрытие" },
] as const;

export const deliveryIntervalOptions = DELIVERY_INTERVALS.map((minutes) => ({
  label: `${minutes} минут`,
  value: minutes,
}));
