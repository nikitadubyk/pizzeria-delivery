import type { ScheduledTask } from "node-cron";
import { cleanupCustomerSessions } from "@/lib/auth/customer-session-cleanup";
import { cleanupGuestCarts } from "@/lib/cart/guest-cart-cleanup";
import { scheduleWeeklyCleanup } from "./weekly-cleanup";

export function scheduleCustomerSessionCleanup(
  cleanup = cleanupCustomerSessions
): ScheduledTask {
  return scheduleWeeklyCleanup("Customer session cleanup", cleanup);
}

export function scheduleGuestCartCleanup(
  cleanup = cleanupGuestCarts
): ScheduledTask {
  return scheduleWeeklyCleanup("Guest cart cleanup", cleanup);
}
