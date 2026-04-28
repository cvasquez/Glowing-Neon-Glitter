import { afterEach, describe, expect, it, vi } from 'vitest';

declare global {
  // The widget bundle reads this define-injected value.
  var GNG_API_BASE: string;
}
globalThis.GNG_API_BASE = 'http://api.test/api/v1';

afterEach(() => {
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  vi.restoreAllMocks();
});

describe('widget bootstrap', () => {
  it('mounts a <gng-widget> element when a script tag with data-site-key is on the page', async () => {
    // Stub network calls — bootstrap calls /sites/by-key/* and /auth/me.
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/sites/by-key/')) {
          return new Response(
            JSON.stringify({
              site: {
                id: 's1',
                domain: 'test.example.com',
                siteName: 'Test',
                resourceType: 'berries',
                verified: true,
                ownerHandle: 'someone',
              },
              visitorsToday: 3,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.includes('/auth/me')) {
          return new Response(JSON.stringify({ user: null }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response('not found', { status: 404 });
      }),
    );

    // The bootstrap matches any `<script data-site-key>` so we don't need src.
    document.head.innerHTML = '<script data-site-key="abc"></script>';

    await import('./widget.js');
    // Allow microtasks to drain so async bootstrap completes.
    await new Promise((r) => setTimeout(r, 0));

    const el = document.querySelector('gng-widget');
    expect(el).not.toBeNull();
  });
});
