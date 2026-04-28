import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const SCRYPT_N = 1 << 14; // 16384 — fits Node's default maxmem
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
const KEY_LEN = 64;
const SALT_LEN = 16;

/**
 * Hashes a password with scrypt. Returned format: `scrypt$N$saltHex$keyHex`.
 * scrypt is built into Node and gives us a sensible default without a native
 * argon2 dependency. Swap to argon2id later if we need it.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LEN);
  const key = scryptSync(password.normalize('NFKC'), salt, KEY_LEN, {
    N: SCRYPT_N,
    maxmem: SCRYPT_MAXMEM,
  });
  return `scrypt$${SCRYPT_N}$${salt.toString('hex')}$${key.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'scrypt') return false;
  const n = Number(parts[1]);
  const salt = Buffer.from(parts[2]!, 'hex');
  const key = Buffer.from(parts[3]!, 'hex');
  if (!Number.isFinite(n) || salt.length === 0 || key.length === 0) return false;
  const test = scryptSync(password.normalize('NFKC'), salt, key.length, {
    N: n,
    maxmem: SCRYPT_MAXMEM,
  });
  return key.length === test.length && timingSafeEqual(key, test);
}
