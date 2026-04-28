import type { FastifyInstance } from 'fastify';
import { popbySchema, HOST_EARN, VISITOR_EARN } from '@gng/shared';
import { HttpError, requireUser } from '../auth/plugin.js';
import { findSiteById, findSiteByKey } from '../repos/sites.js';
import {
  hasVisitedToday,
  recentVisits,
  recordVisit,
  uniqueVisitorsToday,
  uniqueVisitorsThisWeek,
} from '../repos/visits.js';
import { appendLedger, withTransaction } from '../repos/ledger.js';
import { getBalances } from '../repos/users.js';

export async function visitRoutes(app: FastifyInstance): Promise<void> {
  app.post('/visits', async (req) => {
    const user = requireUser(req);
    const body = popbySchema.parse(req.body);
    const site = findSiteByKey(body.siteKey);
    if (!site) throw new HttpError(404, 'unknown site', 'not_found');
    if (!site.verified_at) throw new HttpError(403, 'site not verified', 'not_verified');
    if (site.owner_id === user.id) {
      throw new HttpError(400, 'cannot pop by your own site', 'self_popby');
    }
    if (hasVisitedToday(user.id, site.id)) {
      throw new HttpError(409, 'already popped by today', 'daily_cap');
    }

    const { visit, balances } = withTransaction(() => {
      const v = recordVisit({
        visitorId: user.id,
        siteId: site.id,
        emoji: body.emoji,
        note: body.note ?? '',
      });
      // Visitor earns the host site's resource.
      appendLedger({
        userId: user.id,
        resourceType: site.resource_type,
        amount: VISITOR_EARN,
        reason: 'visit_earn',
        refId: v.id,
      });
      // Host earns their own site's resource — even though it's the same
      // type as what the visitor earned in v1, we model it as a separate
      // ledger entry so future per-host bonuses can diverge.
      appendLedger({
        userId: site.owner_id,
        resourceType: site.resource_type,
        amount: HOST_EARN,
        reason: 'host_earn',
        refId: v.id,
      });
      return { visit: v, balances: getBalances(user.id) };
    });

    return {
      visit: { id: visit.id, emoji: visit.emoji, note: visit.note, createdAt: visit.created_at },
      balances,
      earned: { resource: site.resource_type, amount: VISITOR_EARN },
    };
  });

  app.get<{ Params: { id: string } }>('/sites/:id/visits', async (req) => {
    const site = findSiteById(req.params.id);
    if (!site) throw new HttpError(404, 'site not found', 'not_found');
    return {
      site: { id: site.id, domain: site.domain },
      visits: recentVisits(site.id, 12),
      visitorsToday: uniqueVisitorsToday(site.id),
      visitorsThisWeek: uniqueVisitorsThisWeek(site.id),
    };
  });

  // Convenience: parade by site key so the widget doesn't need to know id.
  app.get<{ Params: { key: string } }>('/sites/by-key/:key/visits', async (req) => {
    const site = findSiteByKey(req.params.key);
    if (!site) throw new HttpError(404, 'unknown site', 'not_found');
    return {
      visits: recentVisits(site.id, 12),
      visitorsToday: uniqueVisitorsToday(site.id),
    };
  });
}
