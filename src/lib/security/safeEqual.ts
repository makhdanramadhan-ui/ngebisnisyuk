import crypto from "node:crypto";

/**
 * Constant-time string comparison for secrets (tokens, API keys).
 *
 * `a === b` returns at the first differing character, so response time leaks how many leading
 * characters of a guess were right. `timingSafeEqual` compares every byte, but throws when the
 * buffers differ in length, so both sides are hashed to a fixed 32 bytes first.
 */
export function safeEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}
