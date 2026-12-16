import * as schedules from "./schedules";

export * from "./schedules";

let started = false;

export function startCronJobs(): void {
  if (started) return;

  for (const schedule of Object.values(schedules)) {
    schedule();
  }
  started = true;
}
