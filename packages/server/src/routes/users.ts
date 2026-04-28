import type { FastifyInstance } from 'fastify';
import { HttpError } from '../auth/plugin.js';
import { findUserByHandle, publicUserOf } from '../repos/users.js';
import { listSitesByOwner } from '../repos/sites.js';

export async function userRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Params: { handle: string } }>('/users/:handle', async (req) => {
    const handle = req.params.handle.replace(/^@/, '').toLowerCase();
    const user = findUserByHandle(handle);
    if (!user) throw new HttpError(404, 'user not found', 'not_found');
    const sites = listSitesByOwner(user.id)
      .filter((s) => s.verified_at !== null)
      .map((s) => ({ domain: s.domain, siteName: s.site_name, resourceType: s.resource_type }));
    return { user: publicUserOf(user, false), sites };
  });
}
