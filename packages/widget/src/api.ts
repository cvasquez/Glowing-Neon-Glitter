import type {
  PopbyInput,
  PublicSite,
  PublicUser,
  PublicVisit,
  ResourceBalances,
  ResourceType,
} from '@gng/shared';

declare const GNG_API_BASE: string;

const API_BASE: string =
  typeof GNG_API_BASE === 'string' ? GNG_API_BASE : 'http://localhost:8787/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    let code = 'http_error';
    let msg = res.statusText;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      code = body.error ?? code;
      msg = body.message ?? msg;
    } catch {
      // ignore
    }
    throw new ApiError(res.status, code, msg);
  }
  return (await res.json()) as T;
}

export interface SiteContext {
  site: PublicSite;
  visitorsToday: number;
}

export interface MeResponse {
  user: (PublicUser & { balances: ResourceBalances }) | null;
}

export const api = {
  me(): Promise<MeResponse> {
    return request<MeResponse>('/auth/me');
  },
  logout(): Promise<{ ok: boolean }> {
    return request('/auth/logout', { method: 'POST' });
  },
  siteByKey(key: string): Promise<SiteContext> {
    return request<SiteContext>(`/sites/by-key/${encodeURIComponent(key)}`);
  },
  visitsByKey(key: string): Promise<{ visits: PublicVisit[]; visitorsToday: number }> {
    return request(`/sites/by-key/${encodeURIComponent(key)}/visits`);
  },
  popby(input: PopbyInput): Promise<{
    visit: { id: string };
    balances: ResourceBalances;
    earned: { resource: ResourceType; amount: number };
  }> {
    return request('/visits', { method: 'POST', body: JSON.stringify(input) });
  },
  wander(fromKey?: string): Promise<{ url: string; domain: string; siteName: string }> {
    const q = fromKey ? `?from=${encodeURIComponent(fromKey)}` : '';
    return request(`/wander${q}`);
  },
};

/** Public root of the Glitter web app, used for "make a character" links. */
export const WEB_BASE: string = API_BASE.replace(/\/api\/v\d+\/?$/, '');
