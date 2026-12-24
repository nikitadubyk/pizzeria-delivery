import type { WorkingDay } from "@/api-contracts/restaurant-settings";

export const createWorkingWeek = (
  day: WorkingDay = { open: "", close: "", closed: true }
): WorkingDay[] => Array.from({ length: 7 }, () => ({ ...day }));
