import type {
  CharacterInput,
  PublicSite,
  PublicUser,
  ResourceBalances,
  ResourceType,
} from '@gng/shared';

declare const GNG_API_BASE: string;
const API_BASE: string = typeof GNG_API_BASE === 'string' ? GNG_API_BASE : '/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly issues?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      ...(init.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    let body: { error?: string; message?: string; issues?: unknown } = {};
    try {
      body = (await res.json()) as never;
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, body.error ?? 'http', body.message ?? res.statusText, body.issues);
  }
  return (await res.json()) as T;
}

export const api = {
  signup(payload: { email: string; password: string; handle: string; displayName?: string }) {
    return request<{ user: PublicUser & { balances: ResourceBalances } }>(
      '/auth/signup',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },
  login(payload: { email: string; password: string }) {
    return request<{ user: PublicUser & { balances: ResourceBalances } }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },
  logout() {
    return request<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  },
  me() {
    return request<{ user: (PublicUser & { balances: ResourceBalances }) | null }>('/auth/me');
  },
  getCharacter() {
    return request<{ character: CharacterInput | null }>('/character');
  },
  putCharacter(c: CharacterInput) {
    return request<{ character: CharacterInput }>('/character', {
      method: 'PUT',
      body: JSON.stringify(c),
    });
  },
  getParts() {
    return request<{
      bodies: { id: string; label: string }[];
      heads: { id: string; label: string }[];
      eyes: { id: string; label: string }[];
      noses: { id: string; label: string }[];
      mouths: { id: string; label: string }[];
    }>('/character/parts');
  },
  claimSite(payload: { domain: string; siteName: string; resourceType: ResourceType }) {
    return request<{ site: PublicSite; siteKey: string }>('/sites', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  mySites() {
    return request<{
      sites: (PublicSite & {
        siteKey: string;
        visitorsToday: number;
        visitorsThisWeek: number;
      })[];
    }>('/sites/mine');
  },
  verifySite(id: string) {
    return request<{ verified: boolean }>(`/sites/${encodeURIComponent(id)}/verify`, {
      method: 'POST',
    });
  },
};
