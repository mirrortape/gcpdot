import cron from "node-cron";
import { prisma } from "../lib/prisma.js";
import { ingestVideoComments } from "../services/youtube.js";
import { logger } from "../lib/logger.js";

const intervals = {
  hot: "*/1 * * * *",
  normal: "*/10 * * * *",
  cold: "0 */6 * * *"
} as const;

export function startIngestionScheduler() {
  (Object.keys(intervals) as Array<keyof typeof intervals>).forEach((tier) => {
    cron.schedule(intervals[tier], async () => {
      const videos = await prisma.trackedVideo.findMany({ where: { pollTier: tier } });
      for (const video of videos) {
        await ingestVideoComments(video.id, video.userId);
      }
      logger.info("Ingestion tick", { tier, videos: videos.length });
    });
  });
}
