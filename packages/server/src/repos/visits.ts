import type { PublicVisit } from '@gng/shared';
import { utcDateOf, uuidv7 } from '@gng/shared/ids';
import { getDb } from '../db/index.js';
import { characterRowToPublic } from './users.js';

export interface VisitRow {
  id: string;
  visitor_id: string;
  site_id: string;
  emoji: string;
  note: string;
  created_at: number;
  visit_date: string;
}

/** Throws on the unique constraint when a same-day pop-by already exists. */
export function recordVisit(input: {
  visitorId: string;
  siteId: string;
  emoji: string;
  note: string;
}): VisitRow {
  const id = uuidv7();
  const now = Date.now();
  const date = utcDateOf(now);
  getDb()
    .prepare(
      'INSERT INTO visits (id, visitor_id, site_id, emoji, note, created_at, visit_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(id, input.visitorId, input.siteId, input.emoji, input.note, now, date);
  return {
    id,
    visitor_id: input.visitorId,
    site_id: input.siteId,
    emoji: input.emoji,
    note: input.note,
    created_at: now,
    visit_date: date,
  };
}

export function uniqueVisitorsToday(siteId: string): number {
  const date = utcDateOf(Date.now());
  const row = getDb()
    .prepare(
      'SELECT COUNT(DISTINCT visitor_id) AS n FROM visits WHERE site_id = ? AND visit_date = ?',
    )
    .get(siteId, date) as { n: number };
  return row.n;
}

export function uniqueVisitorsThisWeek(siteId: string): number {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const row = getDb()
    .prepare(
      'SELECT COUNT(DISTINCT visitor_id) AS n FROM visits WHERE site_id = ? AND created_at >= ?',
    )
    .get(siteId, sevenDaysAgo) as { n: number };
  return row.n;
}

/** Returns up to `limit` recent visits with the visitor's character joined. */
export function recentVisits(siteId: string, limit = 12): PublicVisit[] {
  const rows = getDb()
    .prepare(
      `SELECT
         v.id, v.emoji, v.note, v.created_at,
         u.handle, u.display_name,
         c.name AS c_name, c.body_id, c.body_color, c.head_id, c.eyes_id,
         c.nose_id, c.mouth_id, c.accessory_ids
       FROM visits v
       JOIN users u ON u.id = v.visitor_id
       LEFT JOIN characters c ON c.user_id = v.visitor_id
       WHERE v.site_id = ?
       ORDER BY v.created_at DESC
       LIMIT ?`,
    )
    .all(siteId, limit) as Array<{
      id: string;
      emoji: string;
      note: string;
      created_at: number;
      handle: string;
      display_name: string;
      c_name: string | null;
      body_id: string | null;
      body_color: string | null;
      head_id: string | null;
      eyes_id: string | null;
      nose_id: string | null;
      mouth_id: string | null;
      accessory_ids: string | null;
    }>;
  return rows.map((r) => ({
    id: r.id,
    emoji: r.emoji,
    note: r.note,
    createdAt: r.created_at,
    visitor: {
      handle: r.handle,
      displayName: r.display_name,
      character:
        r.c_name && r.body_id && r.body_color && r.head_id && r.eyes_id && r.nose_id && r.mouth_id
          ? characterRowToPublic({
              user_id: '',
              name: r.c_name,
              body_id: r.body_id,
              body_color: r.body_color,
              head_id: r.head_id,
              eyes_id: r.eyes_id,
              nose_id: r.nose_id,
              mouth_id: r.mouth_id,
              accessory_ids: r.accessory_ids ?? '[]',
              updated_at: 0,
            })
          : null,
    },
  }));
}

export function recentSiteIdsForVisitor(visitorId: string, limit = 5): string[] {
  const rows = getDb()
    .prepare(
      'SELECT DISTINCT site_id FROM visits WHERE visitor_id = ? ORDER BY created_at DESC LIMIT ?',
    )
    .all(visitorId, limit) as { site_id: string }[];
  return rows.map((r) => r.site_id);
}

export function hasVisitedToday(visitorId: string, siteId: string): boolean {
  const date = utcDateOf(Date.now());
  const row = getDb()
    .prepare(
      'SELECT 1 AS x FROM visits WHERE visitor_id = ? AND site_id = ? AND visit_date = ? LIMIT 1',
    )
    .get(visitorId, siteId, date) as { x: number } | undefined;
  return row != null;
}
