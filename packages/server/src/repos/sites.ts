import type { PublicSite, ResourceType } from '@gng/shared';
import { siteKey, uuidv7 } from '@gng/shared/ids';
import { getDb } from '../db/index.js';

export interface SiteRow {
  id: string;
  owner_id: string;
  domain: string;
  site_name: string;
  resource_type: ResourceType;
  site_key: string;
  verified_at: number | null;
  created_at: number;
}

export function createSite(input: {
  ownerId: string;
  domain: string;
  siteName: string;
  resourceType: ResourceType;
  preVerify?: boolean;
}): SiteRow {
  const id = uuidv7();
  const key = siteKey();
  const now = Date.now();
  const verifiedAt = input.preVerify ? now : null;
  getDb()
    .prepare(
      'INSERT INTO sites (id, owner_id, domain, site_name, resource_type, site_key, verified_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(id, input.ownerId, input.domain, input.siteName, input.resourceType, key, verifiedAt, now);
  return {
    id,
    owner_id: input.ownerId,
    domain: input.domain,
    site_name: input.siteName,
    resource_type: input.resourceType,
    site_key: key,
    verified_at: verifiedAt,
    created_at: now,
  };
}

export function findSiteById(id: string): SiteRow | null {
  return (
    (getDb().prepare('SELECT * FROM sites WHERE id = ?').get(id) as SiteRow | undefined) ?? null
  );
}

export function findSiteByKey(key: string): SiteRow | null {
  return (
    (getDb().prepare('SELECT * FROM sites WHERE site_key = ?').get(key) as SiteRow | undefined) ??
    null
  );
}

export function findSiteByDomain(domain: string): SiteRow | null {
  return (
    (getDb()
      .prepare('SELECT * FROM sites WHERE domain = ?')
      .get(domain.toLowerCase()) as SiteRow | undefined) ?? null
  );
}

export function listSitesByOwner(ownerId: string): SiteRow[] {
  return getDb()
    .prepare('SELECT * FROM sites WHERE owner_id = ? ORDER BY created_at DESC')
    .all(ownerId) as SiteRow[];
}

export function markVerified(id: string): void {
  getDb().prepare('UPDATE sites SET verified_at = ? WHERE id = ?').run(Date.now(), id);
}

export function updateSite(
  id: string,
  patch: { siteName?: string; resourceType?: ResourceType },
): void {
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if (patch.siteName !== undefined) {
    sets.push('site_name = ?');
    args.push(patch.siteName);
  }
  if (patch.resourceType !== undefined) {
    sets.push('resource_type = ?');
    args.push(patch.resourceType);
  }
  if (sets.length === 0) return;
  args.push(id);
  getDb()
    .prepare(`UPDATE sites SET ${sets.join(', ')} WHERE id = ?`)
    .run(...args);
}

/**
 * Returns a random verified site (excluding `excludeIds`). Uses ORDER BY
 * RANDOM() — fine at MVP scale; revisit when the directory grows.
 */
export function pickRandomVerifiedSite(excludeIds: string[]): SiteRow | null {
  const placeholders = excludeIds.map(() => '?').join(',');
  const sql = excludeIds.length
    ? `SELECT * FROM sites WHERE verified_at IS NOT NULL AND id NOT IN (${placeholders}) ORDER BY RANDOM() LIMIT 1`
    : 'SELECT * FROM sites WHERE verified_at IS NOT NULL ORDER BY RANDOM() LIMIT 1';
  const row = getDb()
    .prepare(sql)
    .get(...excludeIds) as SiteRow | undefined;
  return row ?? null;
}

export function siteRowToPublic(row: SiteRow, ownerHandle: string): PublicSite {
  return {
    id: row.id,
    domain: row.domain,
    siteName: row.site_name,
    resourceType: row.resource_type,
    verified: row.verified_at !== null,
    ownerHandle,
  };
}
