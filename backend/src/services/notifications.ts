import nodemailer from "nodemailer";
import { prisma } from "../lib/prisma.js";
import { buildCommentDeepLink } from "./youtube.js";
import { logger } from "../lib/logger.js";

function inQuietHours(date: Date, start: number, end: number) {
  const hour = date.getHours();
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

async function sendDigestEmail(to: string, subject: string, html: string) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    logger.warn("SMTP not configured; digest logged only");
    logger.info(subject, html);
    return;
  }

  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, html });
}

export async function runNotificationScheduler() {
  const users = await prisma.user.findMany({ include: { notificationSettings: true } });

  for (const user of users) {
    const settings = user.notificationSettings;
    if (!settings) continue;
    const now = new Date();
    if (inQuietHours(now, settings.quietHoursStart, settings.quietHoursEnd)) continue;

    if (settings.lastSentAt) {
      const elapsed = now.getTime() - settings.lastSentAt.getTime();
      if (elapsed < settings.frequencyMinutes * 60 * 1000) continue;
    }

    const items = await prisma.replyQueueItem.findMany({
      where: {
        status: "new",
        comment: { trackedVideo: { userId: user.id } }
      },
      include: { comment: { include: { trackedVideo: true } } },
      take: settings.maxItemsPerDigest,
      orderBy: [{ score: "desc" }, { createdAt: "asc" }]
    });

    if (!items.length) continue;

    const html = `<h2>Best comments to reply to</h2><ul>${items
      .map(
        (item) =>
          `<li><strong>${item.comment.trackedVideo.title}</strong><br/>${item.comment.text}<br/>Score: ${item.score} (${item.reasons.join(", "
          )})<br/><a href="${buildCommentDeepLink(item.comment.videoId, item.comment.commentId)}">Reply on YouTube</a></li>`
      )
      .join("")}</ul>`;

    await sendDigestEmail(user.email, "Your YouTube reply queue digest", html);
    await prisma.notificationSettings.update({ where: { userId: user.id }, data: { lastSentAt: now } });
    logger.info("Sent digest", { userId: user.id, count: items.length });
  }
}
