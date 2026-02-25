import { PrismaClient } from "@prisma/client";

export async function enqueueIfEligible(
  prisma: PrismaClient,
  item: { commentId: string; score: number; reasons: string[] }
) {
  const existing = await prisma.replyQueueItem.findUnique({ where: { commentId: item.commentId } });
  if (existing && ["done", "ignored", "snoozed"].includes(existing.status)) return null;

  return prisma.replyQueueItem.upsert({
    where: { commentId: item.commentId },
    update: {},
    create: {
      commentId: item.commentId,
      score: item.score,
      reasons: item.reasons,
      status: "new"
    }
  });
}
