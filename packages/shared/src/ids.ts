import { randomBytes, randomUUID } from 'node:crypto';

/** UUID v4 (Node 20+ has v4 native; v7 polyfill below for ordering). */
export function uuid(): string {
  return randomUUID();
}

/**
 * UUID v7 — time-ordered. Useful as a primary key so rows roughly cluster
 * by insertion time (helps cache locality and pagination).
 *
 * Spec: https://www.rfc-editor.org/rfc/rfc9562#name-uuid-version-7
 */
export function uuidv7(): string {
  const bytes = randomBytes(16);
  const ts = BigInt(Date.now());
  // 48-bit unix_ts_ms in big-endian
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  // version 7
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  // variant 10xx
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A site key is a public, URL-safe random ID embedded in script tags. */
export function siteKey(): string {
  return randomBytes(18).toString('base64url');
}

/** UTC date string (YYYY-MM-DD) used to enforce "1 pop-by per day per site". */
export function utcDateOf(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}
