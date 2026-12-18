import { schedule, type ScheduledTask } from "node-cron";

const retryDelay = 60 * 60 * 1000;

export function scheduleWeeklyCleanup(
  name: string,
  cleanup: (context: { date: Date }) => Promise<number>
): ScheduledTask {
  const task = schedule("0 3 * * 1", cleanup, {
    name,
    timezone: "UTC",
    noOverlap: true,
    unref: true,
  });

  function retry({ date }: { date: Date }) {
    if ((task.msToNext() ?? 0) > retryDelay) {
      setTimeout(run, retryDelay, date).unref();
    }
  }

  function run(date: Date) {
    void cleanup({ date }).catch((error) => {
      console.error(`${name} failed`, error);
      retry({ date });
    });
  }

  task.on("execution:failed", retry);
  const cutoff = task.getNextRun();
  if (cutoff) {
    cutoff.setUTCDate(cutoff.getUTCDate() - 7);
    run(cutoff);
  }
  return task;
}
