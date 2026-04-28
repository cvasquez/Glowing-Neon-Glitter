import type { FastifyInstance } from 'fastify';
import { HttpError, requireUser } from '../auth/plugin.js';
import { findSiteByKey, listSitesByOwner, pickRandomVerifiedSite } from '../repos/sites.js';
import { recentSiteIdsForVisitor } from '../repos/visits.js';

export async function wanderRoutes(app: FastifyInstance): Promise<void> {
  /**
   * Returns a random verified site URL that is:
   *   - not owned by the current user
   *   - not the site the user is currently on (passed via ?from=site_key)
   *   - not in the visitor's last 5 wandered sites
   */
  app.get<{ Querystring: { from?: string } }>('/wander', async (req) => {
    const user = requireUser(req);
    const exclude = new Set<string>();

    // Exclude all of the user's own sites — collective self-pop-by mitigation.
    for (const s of listSitesByOwner(user.id)) exclude.add(s.id);

    // Exclude current site if provided.
    if (req.query.from) {
      const current = findSiteByKey(req.query.from);
      if (current) exclude.add(current.id);
    }

    // Exclude recent destinations.
    for (const id of recentSiteIdsForVisitor(user.id, 5)) exclude.add(id);

    const pick = pickRandomVerifiedSite([...exclude]);
    if (!pick) throw new HttpError(404, 'no other sites to wander to', 'empty_directory');
    return {
      domain: pick.domain,
      siteName: pick.site_name,
      url: `https://${pick.domain}/`,
    };
  });
}
