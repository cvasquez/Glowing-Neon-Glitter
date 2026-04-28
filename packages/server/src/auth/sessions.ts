import { randomBytes } from 'node:crypto';
import { getDb } from '../db/index.js';

export const SESSION_COOKIE = 'gng_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface Session {
  id: string;
  userId: string;
  expiresAt: number;
}

export function createSession(userId: string): Session {
  const id = randomBytes(32).toString('base64url');
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  getDb()
    .prepare('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(id, userId, expiresAt, now);
  return { id, userId, expiresAt };
}

export function readSession(id: string | undefined): Session | null {
  if (!id) return null;
  const row = getDb()
    .prepare('SELECT id, user_id, expires_at FROM sessions WHERE id = ?')
    .get(id) as { id: string; user_id: string; expires_at: number } | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    deleteSession(id);
    return null;
  }
  return { id: row.id, userId: row.user_id, expiresAt: row.expires_at };
}

export function deleteSession(id: string): void {
  getDb().prepare('DELETE FROM sessions WHERE id = ?').run(id);
}

export function purgeExpiredSessions(): void {
  getDb().prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
}
