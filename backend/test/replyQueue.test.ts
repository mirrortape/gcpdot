import { describe, expect, it, vi } from "vitest";
import { enqueueIfEligible } from "../src/services/replyQueue.js";

describe("enqueueIfEligible", () => {
  it("does not enqueue resolved comments", async () => {
    const prisma: any = {
      replyQueueItem: {
        findUnique: vi.fn().mockResolvedValue({ status: "done" }),
        upsert: vi.fn()
      }
    };

    const result = await enqueueIfEligible(prisma, { commentId: "a", score: 5, reasons: ["x"] });
    expect(result).toBeNull();
    expect(prisma.replyQueueItem.upsert).not.toHaveBeenCalled();
  });

  it("upserts only once for new comments", async () => {
    const prisma: any = {
      replyQueueItem: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn().mockResolvedValue({ id: "1" })
      }
    };

    await enqueueIfEligible(prisma, { commentId: "a", score: 5, reasons: ["x"] });
    expect(prisma.replyQueueItem.upsert).toHaveBeenCalledTimes(1);
  });
});
