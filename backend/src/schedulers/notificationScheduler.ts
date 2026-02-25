import cron from "node-cron";
import { runNotificationScheduler } from "../services/notifications.js";

export function startNotificationScheduler() {
  cron.schedule("*/5 * * * *", async () => {
    await runNotificationScheduler();
  });
}
