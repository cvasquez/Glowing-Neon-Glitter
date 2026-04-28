import type { FastifyInstance } from 'fastify';
import { requireUser } from '../auth/plugin.js';
import { getBalances } from '../repos/users.js';
import { recentLedger } from '../repos/ledger.js';

export async function resourceRoutes(app: FastifyInstance): Promise<void> {
  app.get('/resources/me', async (req) => {
    const user = requireUser(req);
    return {
      balances: getBalances(user.id),
      ledger: recentLedger(user.id, 20).map((row) => ({
        id: row.id,
        resourceType: row.resource_type,
        amount: row.amount,
        reason: row.reason,
        refId: row.ref_id,
        createdAt: row.created_at,
      })),
    };
  });
}
