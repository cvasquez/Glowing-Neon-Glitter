import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tmpDir = mkdtempSync(join(tmpdir(), 'gng-test-'));
process.env['DATABASE_URL'] = join(tmpDir, 'test.db');
process.env['DEV_AUTOVERIFY'] = '1';
process.env['NODE_ENV'] = 'test';
process.env['SESSION_SECRET'] = 'a'.repeat(40);

const { buildApp } = await import('./app.js');
const { closeDb, getDb } = await import('./db/index.js');

let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(async () => {
  app = await buildApp();
});

afterAll(async () => {
  await app.close();
  closeDb();
  rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  // Reset all data between tests so each one is independent.
  const db = getDb();
  db.exec(`
    DELETE FROM resource_ledger;
    DELETE FROM resource_balances;
    DELETE FROM visits;
    DELETE FROM sites;
    DELETE FROM characters;
    DELETE FROM sessions;
    DELETE FROM oauth_identities;
    DELETE FROM users;
  `);
});

async function signup(handle: string): Promise<{ cookie: string; userId: string }> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      email: `${handle}@example.com`,
      password: 'correct horse battery staple',
      handle,
      displayName: handle,
    },
  });
  expect(res.statusCode).toBe(200);
  const setCookie = res.headers['set-cookie'];
  const raw = Array.isArray(setCookie) ? setCookie[0]! : setCookie!;
  // Strip the attributes (Path=, HttpOnly, etc.) and keep just `name=value`.
  const cookie = raw.split(';')[0]!;
  const body = res.json() as { user: { id: string } };
  return { cookie, userId: body.user.id };
}

async function setCharacter(cookie: string): Promise<void> {
  const res = await app.inject({
    method: 'PUT',
    url: '/api/v1/character',
    headers: { cookie },
    payload: {
      name: 'Sparkle',
      bodyId: 'round',
      bodyColor: '#FF2EB6',
      headId: 'round',
      eyesId: 'sparkle',
      noseId: 'dot',
      mouthId: 'smile',
      accessoryIds: [],
    },
  });
  expect(res.statusCode).toBe(200);
}

async function claimSite(cookie: string, domain: string): Promise<{ id: string; siteKey: string }> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/sites',
    headers: { cookie },
    payload: { domain, siteName: 'My Place', resourceType: 'berries' },
  });
  expect(res.statusCode).toBe(200);
  const body = res.json() as { site: { id: string }; siteKey: string };
  return { id: body.site.id, siteKey: body.siteKey };
}

describe('healthz', () => {
  it('returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true });
  });
});

describe('signup → character → profile', () => {
  it('lets a user sign up, set a character, and view the public profile', async () => {
    const { cookie } = await signup('chris');
    await setCharacter(cookie);
    const profile = await app.inject({ method: 'GET', url: '/api/v1/users/chris' });
    expect(profile.statusCode).toBe(200);
    const body = profile.json() as { user: { handle: string; character: { name: string } | null } };
    expect(body.user.handle).toBe('chris');
    expect(body.user.character?.name).toBe('Sparkle');
  });

  it('renders the SVG', async () => {
    const { cookie, userId } = await signup('chris');
    await setCharacter(cookie);
    const res = await app.inject({ method: 'GET', url: `/api/v1/character/${userId}/render.svg` });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/image\/svg/);
    expect(res.body).toContain('<svg');
  });

  it('rejects duplicate handles', async () => {
    await signup('chris');
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/signup',
      payload: {
        email: 'chris2@example.com',
        password: 'correct horse battery staple',
        handle: 'chris',
      },
    });
    expect(res.statusCode).toBe(409);
  });
});

describe('pop-by economy', () => {
  it('credits visitor and host, and blocks self pop-bys and same-day repeats', async () => {
    const owner = await signup('owner');
    await setCharacter(owner.cookie);
    const site = await claimSite(owner.cookie, 'owner.example.com');

    const visitor = await signup('visitor');
    await setCharacter(visitor.cookie);

    // Self pop-by forbidden.
    const selfRes = await app.inject({
      method: 'POST',
      url: '/api/v1/visits',
      headers: { cookie: owner.cookie },
      payload: { siteKey: site.siteKey, emoji: '👋', note: 'hi me' },
    });
    expect(selfRes.statusCode).toBe(400);

    // Visitor pops by — both balances increment.
    const popRes = await app.inject({
      method: 'POST',
      url: '/api/v1/visits',
      headers: { cookie: visitor.cookie },
      payload: { siteKey: site.siteKey, emoji: '✨', note: 'cool yard' },
    });
    expect(popRes.statusCode).toBe(200);
    const popBody = popRes.json() as { earned: { resource: string; amount: number } };
    expect(popBody.earned).toEqual({ resource: 'berries', amount: 5 });

    // Visitor balances.
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/resources/me',
      headers: { cookie: visitor.cookie },
    });
    expect(meRes.statusCode).toBe(200);
    const meBody = meRes.json() as { balances: Record<string, number> };
    expect(meBody.balances.berries).toBe(5);

    // Host balances.
    const hostMe = await app.inject({
      method: 'GET',
      url: '/api/v1/resources/me',
      headers: { cookie: owner.cookie },
    });
    expect((hostMe.json() as { balances: { berries: number } }).balances.berries).toBe(2);

    // Second pop-by same day → blocked.
    const dupe = await app.inject({
      method: 'POST',
      url: '/api/v1/visits',
      headers: { cookie: visitor.cookie },
      payload: { siteKey: site.siteKey, emoji: '✨' },
    });
    expect(dupe.statusCode).toBe(409);
  });
});

describe('wander', () => {
  it('returns a random verified site that is not the visitor or owner', async () => {
    const a = await signup('alpha');
    const b = await signup('bravo');
    await claimSite(a.cookie, 'alpha.example.com');
    const bSite = await claimSite(b.cookie, 'bravo.example.com');

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/wander',
      headers: { cookie: a.cookie },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { domain: string };
    expect(body.domain).toBe('bravo.example.com');
    void bSite;
  });

  it('returns 404 when there is nowhere to wander', async () => {
    const a = await signup('alpha');
    await claimSite(a.cookie, 'alpha.example.com');
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/wander',
      headers: { cookie: a.cookie },
    });
    expect(res.statusCode).toBe(404);
  });
});
