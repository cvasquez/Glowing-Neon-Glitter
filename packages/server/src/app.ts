import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { ZodError } from 'zod';
import { CONFIG } from './config.js';
import { runMigrations } from './db/migrate.js';
import { attachAuth, HttpError } from './auth/plugin.js';
import { authRoutes } from './routes/auth.js';
import { characterRoutes } from './routes/character.js';
import { siteRoutes } from './routes/sites.js';
import { visitRoutes } from './routes/visits.js';
import { resourceRoutes } from './routes/resources.js';
import { wanderRoutes } from './routes/wander.js';
import { userRoutes } from './routes/users.js';

export async function buildApp(): Promise<FastifyInstance> {
  // Ensure schema is up-to-date before we start serving.
  runMigrations();

  const app = Fastify({
    logger: { level: CONFIG.isProduction ? 'info' : 'debug' },
    trustProxy: true,
  });

  await app.register(cookie, { secret: CONFIG.sessionSecret });
  await app.register(cors, {
    origin: CONFIG.allowedOrigins.includes('*') ? true : CONFIG.allowedOrigins,
    credentials: true,
  });
  attachAuth(app);

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof HttpError) {
      reply.code(err.status).send({ error: err.code, message: err.message });
      return;
    }
    if (err instanceof ZodError) {
      reply
        .code(400)
        .send({ error: 'validation', message: 'invalid input', issues: err.issues });
      return;
    }
    if ((err as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') {
      reply.code(409).send({ error: 'conflict', message: 'unique constraint' });
      return;
    }
    app.log.error(err);
    reply.code(500).send({ error: 'internal', message: 'something broke' });
  });

  app.get('/healthz', async () => ({ ok: true, time: Date.now() }));

  await app.register(
    async (api) => {
      await authRoutes(api);
      await characterRoutes(api);
      await siteRoutes(api);
      await visitRoutes(api);
      await resourceRoutes(api);
      await wanderRoutes(api);
      await userRoutes(api);
    },
    { prefix: '/api/v1' },
  );

  // Serve the built widget bundle if it's there. Optional in tests.
  if (existsSync(CONFIG.widgetPublicDir)) {
    await app.register(fastifyStatic, {
      root: CONFIG.widgetPublicDir,
      prefix: '/widget/',
      decorateReply: false,
    });
    // Convenience: /widget.js → public/widget.js
    app.get('/widget.js', async (_req, reply) =>
      reply.sendFile('widget.js', CONFIG.widgetPublicDir),
    );
  }

  // Serve the web app (apps/web/public) at /web/* and /.
  if (existsSync(CONFIG.webPublicDir)) {
    await app.register(fastifyStatic, {
      root: CONFIG.webPublicDir,
      prefix: '/web/',
      decorateReply: true,
    });
    app.get('/', async (_req, reply) => reply.sendFile('index.html', CONFIG.webPublicDir));
  }

  return app;
}
