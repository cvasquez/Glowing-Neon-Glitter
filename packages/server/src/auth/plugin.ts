import type { FastifyInstance, FastifyRequest } from 'fastify';
import { readSession, SESSION_COOKIE, type Session } from './sessions.js';
import { findUserById, type UserRow } from '../repos/users.js';

declare module 'fastify' {
  interface FastifyRequest {
    session: Session | null;
    user: UserRow | null;
  }
}

/**
 * Adds `request.session` and `request.user` for every request.
 * Routes that need auth should call `requireUser(request)` themselves.
 *
 * This is intentionally **not** a Fastify plugin — Fastify plugins are
 * encapsulated, which means decorators and hooks don't apply to the parent
 * scope. We want the auth context to apply globally, so we attach directly.
 */
export function attachAuth(app: FastifyInstance): void {
  app.decorateRequest('session', null);
  app.decorateRequest('user', null);

  app.addHook('preHandler', async (req) => {
    const cookie = req.cookies[SESSION_COOKIE];
    const session = readSession(cookie);
    req.session = session;
    req.user = session ? findUserById(session.userId) : null;
  });
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code: string = 'error',
  ) {
    super(message);
  }
}

export function requireUser(req: FastifyRequest): UserRow {
  if (!req.user) throw new HttpError(401, 'sign in required', 'unauthenticated');
  return req.user;
}
