import { describe, expect, it } from "vitest";
import { scoreComment } from "../src/services/scoring.js";

describe("scoreComment", () => {
  it("scores high-signal questions higher", () => {
    const result = scoreComment({
      text: "How do I fix this bug in your API? I keep getting errors.",
      likeCount: 2,
      replyCount: 1
    });
    expect(result.score).toBeGreaterThan(5);
    expect(result.reasons.join(" ")).toContain("question");
  });

  it("flags spammy comments", () => {
    const result = scoreComment({ text: "buy now https://spam.test buy now", likeCount: 0, replyCount: 0 });
    expect(result.spam).toBe(true);
  });
});
