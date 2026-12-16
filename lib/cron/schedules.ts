import { schedule, type ScheduledTask } from "node-cron";
import { cleanupCustomerSessions } from "@/lib/auth/customer-session-cleanup";
import { recoverCustomerSessionCleanup } from "./customer-session-cleanup";

export function scheduleCustomerSessionCleanup(
  cleanup = cleanupCustomerSessions
): ScheduledTask {
  const task = schedule("0 3 * * 1", cleanup, {
    timezone: "UTC",
    noOverlap: true,
    unref: true,
  });
  recoverCustomerSessionCleanup(task, cleanup);
  return task;
}
