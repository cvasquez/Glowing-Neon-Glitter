import type { FastifyInstance } from 'fastify';
import { loginSchema, signupSchema } from '@gng/shared';
import { HttpError, requireUser } from '../auth/plugin.js';
import { verifyPassword } from '../auth/passwords.js';
import { createSession, deleteSession, SESSION_COOKIE } from '../auth/sessions.js';
import {
  createUser,
  findUserByEmail,
  findUserByHandle,
  publicUserOf,
} from '../repos/users.js';
import { CONFIG } from '../config.js';

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/auth/signup', async (req, reply) => {
    const body = signupSchema.parse(req.body);
    if (findUserByEmail(body.email)) {
      throw new HttpError(409, 'email already registered', 'email_taken');
    }
    if (findUserByHandle(body.handle)) {
      throw new HttpError(409, 'handle already taken', 'handle_taken');
    }
    const user = createUser(body);
    const session = createSession(user.id);
    setSessionCookie(reply, session.id, session.expiresAt);
    return { user: publicUserOf(user, true) };
  });

  app.post('/auth/login', async (req, reply) => {
    const body = loginSchema.parse(req.body);
    const user = findUserByEmail(body.email);
    if (!user || !user.password_hash || !verifyPassword(body.password, user.password_hash)) {
      throw new HttpError(401, 'wrong email or password', 'bad_credentials');
    }
    const session = createSession(user.id);
    setSessionCookie(reply, session.id, session.expiresAt);
    return { user: publicUserOf(user, true) };
  });

  app.post('/auth/logout', async (req, reply) => {
    if (req.session) deleteSession(req.session.id);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/auth/me', async (req) => {
    const user = req.user;
    if (!user) return { user: null };
    return { user: publicUserOf(user, true) };
  });

  // Stub OAuth endpoints — not built in this slice (Phase 6 in PRD §11).
  app.get('/auth/oauth/:provider', async () => {
    throw new HttpError(501, 'OAuth coming in phase 6', 'not_implemented');
  });
}

function setSessionCookie(
  reply: import('fastify').FastifyReply,
  sessionId: string,
  expiresAt: number,
): void {
  reply.setCookie(SESSION_COOKIE, sessionId, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: CONFIG.isProduction,
    expires: new Date(expiresAt),
    signed: false,
  });
}

// Re-export so visit routes can also clear the cookie if needed.
export { requireUser };
