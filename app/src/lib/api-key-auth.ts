import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Pure API key authentication helpers for the Commercial API Platform (P4-13).
 * No database or server-only imports so routes and unit tests can share them.
 */

export interface Rfc9457Problem {
  type: string;
  title: string;
  status: number;
  detail?: string;
}

const SHA256_HEX_LENGTH = 64;
const SHA256_HEX_PATTERN = /^[0-9a-f]{64}$/;
const BEARER_TOKEN_PATTERN = /^Bearer[ \t]+([A-Za-z0-9._~+/=-]+)$/i;

/** Returns the lowercase SHA-256 hex digest of a raw API key. */
export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey, "utf8").digest("hex");
}

/**
 * Constant-time verification of a raw API key against a stored SHA-256 hex hash.
 * Fails closed (returns false) for non-string inputs, malformed hashes, or any mismatch.
 */
export function verifyApiKeyHash(
  rawKey: string,
  expectedHexHash: string
): boolean {
  if (typeof rawKey !== "string" || typeof expectedHexHash !== "string") {
    return false;
  }

  const normalizedExpected = expectedHexHash.trim().toLowerCase();
  if (
    normalizedExpected.length !== SHA256_HEX_LENGTH ||
    !SHA256_HEX_PATTERN.test(normalizedExpected)
  ) {
    return false;
  }

  const actualDigest = Buffer.from(hashApiKey(rawKey), "hex");
  const expectedDigest = Buffer.from(normalizedExpected, "hex");

  if (actualDigest.length !== expectedDigest.length) {
    return false;
  }

  try {
    return timingSafeEqual(actualDigest, expectedDigest);
  } catch {
    return false;
  }
}

/**
 * Extracts a Bearer token from an Authorization header (e.g. `Bearer haat_...`).
 * Returns null for missing, malformed, or non-Bearer headers.
 */
export function extractBearerApiKey(authHeader: string | null): string | null {
  if (typeof authHeader !== "string") {
    return null;
  }

  const match = BEARER_TOKEN_PATTERN.exec(authHeader.trim());
  return match?.[1] ?? null;
}

/** Builds a clean RFC 9457 Problem Details JSON object. */
export function rfc9457Error(
  status: number,
  title: string,
  detail?: string
): Rfc9457Problem {
  const problem: Rfc9457Problem = {
    type: "about:blank",
    title,
    status,
  };

  if (typeof detail === "string" && detail.trim().length > 0) {
    problem.detail = detail;
  }

  return problem;
}
