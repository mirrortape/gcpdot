export type ScoreResult = { score: number; reasons: string[]; spam: boolean };

const PROMO_REGEX = /(buy now|subscribe\s+to\s+my|check\s+out\s+my|free\s+crypto|dm me)/i;
const QUESTION_REGEX = /(\?|how do i|can you|what is|where can i)/i;
const KEYWORDS: Record<string, number> = {
  bug: 2,
  issue: 2,
  request: 2,
  feature: 2,
  collab: 2,
  feedback: 2
};

export function scoreComment(input: { text: string; likeCount: number; replyCount: number }): ScoreResult {
  const text = input.text.trim();
  const reasons: string[] = [];
  let score = 0;

  if (QUESTION_REGEX.test(text)) {
    score += 4;
    reasons.push("contains a direct question");
  }

  if (text.length >= 20 && text.length <= 400) {
    score += 2;
    reasons.push("healthy comment length");
  } else if (text.length < 5) {
    score -= 4;
    reasons.push("too short / low-signal");
  }

  if (input.likeCount > 0) {
    score += Math.min(3, input.likeCount);
    reasons.push(`has likes (${input.likeCount})`);
  }

  if (input.replyCount > 0) {
    score += 2;
    reasons.push("already driving discussion");
  }

  Object.entries(KEYWORDS).forEach(([keyword, pts]) => {
    if (text.toLowerCase().includes(keyword)) {
      score += pts;
      reasons.push(`contains keyword: ${keyword}`);
    }
  });

  const hasLink = /https?:\/\//i.test(text);
  const repeatedText = /(.)\1{6,}/.test(text) || /(\b\w+\b)(?:\s+\1){2,}/i.test(text);
  const promo = PROMO_REGEX.test(text);

  if (hasLink || repeatedText || promo) {
    score -= 8;
    reasons.push("possible spam/promo detected");
  }

  return { score, reasons, spam: score < -1 };
}
