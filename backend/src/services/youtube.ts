import { google } from "googleapis";
import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";
import { scoreComment } from "./scoring.js";
import { enqueueIfEligible } from "./replyQueue.js";

export async function buildYoutubeClient(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const oauth2 = new google.auth.OAuth2(
    process.env.YT_CLIENT_ID,
    process.env.YT_CLIENT_SECRET,
    process.env.YT_REDIRECT_URI
  );
  oauth2.setCredentials({
    access_token: user.youtubeAccessToken ?? undefined,
    refresh_token: user.youtubeRefreshToken ?? undefined,
    expiry_date: user.tokenExpiry?.getTime()
  });
  return google.youtube({ version: "v3", auth: oauth2 });
}

export async function ingestVideoComments(trackedVideoId: string, userId: string) {
  const trackedVideo = await prisma.trackedVideo.findUniqueOrThrow({ where: { id: trackedVideoId } });
  const youtube = await buildYoutubeClient(userId);

  let pageToken: string | undefined;
  let newest = trackedVideo.lastSeenPublishedAt;
  const candidates: { commentId: string; score: number; reasons: string[] }[] = [];

  do {
    const response = await youtube.commentThreads.list({
      videoId: trackedVideo.videoId,
      part: ["snippet"],
      order: "time",
      maxResults: 100,
      pageToken
    });
    pageToken = response.data.nextPageToken ?? undefined;
    const items = response.data.items ?? [];

    let hitKnown = false;
    for (const thread of items) {
      const top = thread.snippet?.topLevelComment?.snippet;
      const commentId = thread.snippet?.topLevelComment?.id;
      if (!top || !commentId || !top.publishedAt) continue;
      const publishedAt = new Date(top.publishedAt);

      if (trackedVideo.lastSeenPublishedAt && publishedAt <= trackedVideo.lastSeenPublishedAt) {
        hitKnown = true;
        break;
      }

      await prisma.comment.upsert({
        where: { commentId },
        update: {
          author: top.authorDisplayName ?? "Unknown",
          text: top.textDisplay ?? "",
          likeCount: top.likeCount ?? 0,
          replyCount: thread.snippet?.totalReplyCount ?? 0,
          rawJson: thread as object
        },
        create: {
          trackedVideoId: trackedVideo.id,
          commentId,
          videoId: trackedVideo.videoId,
          author: top.authorDisplayName ?? "Unknown",
          text: top.textDisplay ?? "",
          publishedAt,
          likeCount: top.likeCount ?? 0,
          replyCount: thread.snippet?.totalReplyCount ?? 0,
          rawJson: thread as object
        }
      });

      const scored = scoreComment({ text: top.textDisplay ?? "", likeCount: top.likeCount ?? 0, replyCount: thread.snippet?.totalReplyCount ?? 0 });
      if (!scored.spam && scored.score >= 3) {
        candidates.push({ commentId, score: scored.score, reasons: scored.reasons });
      }
      if (!newest || publishedAt > newest) newest = publishedAt;
    }

    if (hitKnown) break;
  } while (pageToken);

  const topN = candidates.sort((a, b) => b.score - a.score).slice(0, 10);
  for (const item of topN) {
    await enqueueIfEligible(prisma, item);
  }

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentCount = await prisma.comment.count({
    where: {
      trackedVideoId,
      publishedAt: { gte: hourAgo }
    }
  });
  const pollTier = recentCount >= 20 ? "hot" : recentCount >= 3 ? "normal" : "cold";

  await prisma.trackedVideo.update({
    where: { id: trackedVideoId },
    data: {
      lastSeenPublishedAt: newest,
      lastPolledAt: new Date(),
      commentsPerHour: recentCount,
      pollTier
    }
  });

  logger.info("Ingested video comments", { trackedVideoId, candidates: topN.length, pollTier });
}

export function buildCommentDeepLink(videoId: string, commentId: string) {
  return `https://www.youtube.com/watch?v=${videoId}&lc=${commentId}`;
}
