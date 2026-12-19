import { createHash, timingSafeEqual } from "node:crypto";

const MIN_SECRET_LENGTH = 16;
const BEARER_PREFIX = "Bearer ";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Verifies an `Authorization: Bearer <CRON_SECRET>` header using constant-time
 * comparison of SHA-256 digests so neither token length nor byte content leaks
 * through timing. Fails closed when the expected secret is missing/empty/too short.
 */
export function verifyCronBearer(
  authHeader: string | null,
  expectedSecret: string | undefined
): boolean {
  if (!expectedSecret || expectedSecret.length < MIN_SECRET_LENGTH) {
    return false;
  }
  if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
    return false;
  }

  const provided = authHeader.slice(BEARER_PREFIX.length);
  if (provided.length === 0) {
    return false;
  }

  return timingSafeEqual(sha256(provided), sha256(expectedSecret));
}
