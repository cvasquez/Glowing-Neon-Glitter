import type { ResourceType } from '@gng/shared';
import { uuidv7 } from '@gng/shared/ids';
import { getDb } from '../db/index.js';

export type LedgerReason =
  | 'visit_earn'        // visitor earns from popping by a site
  | 'host_earn'         // host earns when someone pops by their site
  | 'spend'             // future: spending resources
  | 'admin_adjust';     // manual adjustments

export interface LedgerRow {
  id: string;
  user_id: string;
  resource_type: ResourceType;
  amount: number;
  reason: LedgerReason;
  ref_id: string | null;
  created_at: number;
}

/**
 * Append a ledger entry **and** update the cached balance atomically.
 *
 * Caller is responsible for batching multiple writes inside a transaction
 * via `withTransaction` if they should commit together.
 */
export function appendLedger(input: {
  userId: string;
  resourceType: ResourceType;
  amount: number;
  reason: LedgerReason;
  refId?: string;
}): LedgerRow {
  const id = uuidv7();
  const now = Date.now();
  const db = getDb();
  db.prepare(
    'INSERT INTO resource_ledger (id, user_id, resource_type, amount, reason, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, input.userId, input.resourceType, input.amount, input.reason, input.refId ?? null, now);
  db.prepare(
    `INSERT INTO resource_balances (user_id, resource_type, balance) VALUES (?, ?, ?)
     ON CONFLICT(user_id, resource_type) DO UPDATE SET balance = balance + excluded.balance`,
  ).run(input.userId, input.resourceType, input.amount);
  return {
    id,
    user_id: input.userId,
    resource_type: input.resourceType,
    amount: input.amount,
    reason: input.reason,
    ref_id: input.refId ?? null,
    created_at: now,
  };
}

export function recentLedger(userId: string, limit = 20): LedgerRow[] {
  return getDb()
    .prepare(
      'SELECT * FROM resource_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    )
    .all(userId, limit) as LedgerRow[];
}

/** Run a function inside a SQLite transaction. */
export function withTransaction<T>(fn: () => T): T {
  const db = getDb();
  const tx = db.transaction(fn);
  return tx() as T;
}
