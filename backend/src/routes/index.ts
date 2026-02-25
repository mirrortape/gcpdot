import { FastifyInstance } from "fastify";
import { z } from "zod";
import { google } from "googleapis";
import { prisma } from "../lib/prisma.js";

const defaultUserEmail = "demo@example.com";

async function ensureDemoUser() {
  return prisma.user.upsert({
    where: { email: defaultUserEmail },
    update: {},
    create: {
      email: defaultUserEmail,
      notificationSettings: {
        create: {
          frequencyMinutes: 120,
          quietHoursStart: 22,
          quietHoursEnd: 8,
          timezone: "UTC",
          maxItemsPerDigest: 5
        }
      }
    }
  });
}

export async function registerRoutes(app: FastifyInstance) {
  app.get("/health", async () => ({ ok: true }));

  app.get("/auth/youtube", async () => {
    const oauth = new google.auth.OAuth2(process.env.YT_CLIENT_ID, process.env.YT_CLIENT_SECRET, process.env.YT_REDIRECT_URI);
    const url = oauth.generateAuthUrl({ access_type: "offline", scope: ["https://www.googleapis.com/auth/youtube.readonly"] });
    return { url };
  });

  app.post("/auth/youtube/callback", async (req) => {
    const body = z.object({ code: z.string() }).parse(req.body);
    const oauth = new google.auth.OAuth2(process.env.YT_CLIENT_ID, process.env.YT_CLIENT_SECRET, process.env.YT_REDIRECT_URI);
    const { tokens } = await oauth.getToken(body.code);
    const user = await ensureDemoUser();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        youtubeAccessToken: tokens.access_token ?? undefined,
        youtubeRefreshToken: tokens.refresh_token ?? undefined,
        tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined
      }
    });
    return { ok: true };
  });

  app.get("/videos", async () => {
    const user = await ensureDemoUser();
    return prisma.trackedVideo.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  });

  app.post("/videos", async (req) => {
    const user = await ensureDemoUser();
    const body = z.object({ videoId: z.string(), title: z.string() }).parse(req.body);
    return prisma.trackedVideo.upsert({
      where: { userId_videoId: { userId: user.id, videoId: body.videoId } },
      update: { title: body.title },
      create: { userId: user.id, videoId: body.videoId, title: body.title }
    });
  });

  app.get("/settings", async () => {
    const user = await ensureDemoUser();
    return prisma.notificationSettings.findUnique({ where: { userId: user.id } });
  });

  app.put("/settings", async (req) => {
    const user = await ensureDemoUser();
    const body = z
      .object({ frequencyMinutes: z.number().int().min(5), quietHoursStart: z.number().int().min(0).max(23), quietHoursEnd: z.number().int().min(0).max(23), timezone: z.string(), maxItemsPerDigest: z.number().int().min(1).max(20) })
      .parse(req.body);
    return prisma.notificationSettings.update({ where: { userId: user.id }, data: body });
  });

  app.get("/reply-queue", async () => {
    const user = await ensureDemoUser();
    return prisma.replyQueueItem.findMany({
      where: { comment: { trackedVideo: { userId: user.id } } },
      include: { comment: { include: { trackedVideo: true } } },
      orderBy: [{ status: "asc" }, { score: "desc" }]
    });
  });

  app.put("/reply-queue/:id", async (req) => {
    const params = z.object({ id: z.string() }).parse(req.params);
    const body = z.object({ status: z.enum(["new", "done", "ignored", "snoozed"]) }).parse(req.body);
    return prisma.replyQueueItem.update({ where: { id: params.id }, data: body });
  });
}
