import type { FastifyInstance } from 'fastify';
import { claimSiteSchema, updateSiteSchema } from '@gng/shared';
import { HttpError, requireUser } from '../auth/plugin.js';
import {
  createSite,
  findSiteByDomain,
  findSiteById,
  findSiteByKey,
  listSitesByOwner,
  markVerified,
  siteRowToPublic,
  updateSite,
} from '../repos/sites.js';
import { findUserById } from '../repos/users.js';
import { uniqueVisitorsToday, uniqueVisitorsThisWeek } from '../repos/visits.js';
import { CONFIG } from '../config.js';
import { verifyDomainOwnership } from '../services/verify.js';

export async function siteRoutes(app: FastifyInstance): Promise<void> {
  app.post('/sites', async (req) => {
    const user = requireUser(req);
    const body = claimSiteSchema.parse(req.body);
    if (findSiteByDomain(body.domain)) {
      throw new HttpError(409, 'domain already claimed', 'domain_taken');
    }
    const site = createSite({
      ownerId: user.id,
      domain: body.domain,
      siteName: body.siteName,
      resourceType: body.resourceType,
      preVerify: CONFIG.devAutoverify,
    });
    return { site: siteRowToPublic(site, user.handle), siteKey: site.site_key };
  });

  app.get('/sites/mine', async (req) => {
    const user = requireUser(req);
    const sites = listSitesByOwner(user.id);
    return {
      sites: sites.map((s) => ({
        ...siteRowToPublic(s, user.handle),
        siteKey: s.site_key,
        visitorsToday: uniqueVisitorsToday(s.id),
        visitorsThisWeek: uniqueVisitorsThisWeek(s.id),
      })),
    };
  });

  app.post<{ Params: { id: string } }>('/sites/:id/verify', async (req) => {
    const user = requireUser(req);
    const site = findSiteById(req.params.id);
    if (!site) throw new HttpError(404, 'site not found', 'not_found');
    if (site.owner_id !== user.id) throw new HttpError(403, 'not your site', 'forbidden');
    if (site.verified_at) return { verified: true };
    const ok = await verifyDomainOwnership(site.domain, site.site_key);
    if (!ok) throw new HttpError(400, 'verification failed', 'verify_failed');
    markVerified(site.id);
    return { verified: true };
  });

  app.patch<{ Params: { id: string } }>('/sites/:id', async (req) => {
    const user = requireUser(req);
    const site = findSiteById(req.params.id);
    if (!site) throw new HttpError(404, 'site not found', 'not_found');
    if (site.owner_id !== user.id) throw new HttpError(403, 'not your site', 'forbidden');
    const body = updateSiteSchema.parse(req.body);
    updateSite(site.id, body);
    const updated = findSiteById(site.id)!;
    return { site: siteRowToPublic(updated, user.handle) };
  });

  // Public widget bootstrap — keyed by the (public) site key.
  app.get<{ Params: { key: string } }>('/sites/by-key/:key', async (req) => {
    const site = findSiteByKey(req.params.key);
    if (!site) throw new HttpError(404, 'unknown site key', 'not_found');
    if (!site.verified_at) {
      // Don't leak whether a key exists for an unverified site beyond this hint.
      throw new HttpError(403, 'site not verified', 'not_verified');
    }
    const owner = findUserById(site.owner_id);
    if (!owner) throw new HttpError(404, 'owner not found', 'not_found');
    return {
      site: siteRowToPublic(site, owner.handle),
      visitorsToday: uniqueVisitorsToday(site.id),
    };
  });
}
