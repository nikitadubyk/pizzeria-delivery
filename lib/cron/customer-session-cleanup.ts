import type { ScheduledTask } from "node-cron";
import type { cleanupCustomerSessions } from "@/lib/auth/customer-session-cleanup";

const retryDelay = 60 * 60 * 1000;

export function recoverCustomerSessionCleanup(
  task: ScheduledTask,
  cleanup: typeof cleanupCustomerSessions
): void {
  function retry({ date }: { date: Date }) {
    if ((task.msToNext() ?? 0) > retryDelay) {
      setTimeout(run, retryDelay, date).unref();
    }
  }

  function run(date: Date) {
    void cleanup({ date }).catch((error) => {
      console.error("Customer session cleanup failed", error);
      retry({ date });
    });
  }

  task.on("execution:failed", retry);
  const cutoff = task.getNextRun();
  if (!cutoff) return;
  cutoff.setUTCDate(cutoff.getUTCDate() - 7);
  run(cutoff);
}
