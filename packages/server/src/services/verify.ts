import { promises as dns } from 'node:dns';
import { CONFIG } from '../config.js';

const FETCH_TIMEOUT_MS = 5000;

/**
 * Returns true if the given domain proves ownership of the given site key
 * via either:
 *
 *   1. An HTML `<meta name="gng-site-key" content="…">` tag on the home page.
 *   2. A DNS TXT record at `_gng-verify.<domain>` containing the key.
 *
 * In dev with DEV_AUTOVERIFY=true this is bypassed at the route level — sites
 * are pre-verified at claim time.
 */
export async function verifyDomainOwnership(domain: string, siteKey: string): Promise<boolean> {
  if (CONFIG.devAutoverify) return true;
  const [meta, txt] = await Promise.allSettled([
    checkMetaTag(domain, siteKey),
    checkDnsTxt(domain, siteKey),
  ]);
  return (meta.status === 'fulfilled' && meta.value) || (txt.status === 'fulfilled' && txt.value);
}

async function checkMetaTag(domain: string, key: string): Promise<boolean> {
  const candidates = [`https://${domain}/`, `http://${domain}/`];
  for (const url of candidates) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          signal: ctrl.signal,
          redirect: 'follow',
          headers: { 'user-agent': 'GlowingNeonGlitter/0.1 (+https://glitter.example.com)' },
        });
        if (!res.ok) continue;
        const html = (await res.text()).slice(0, 200_000); // cap response size
        const re = /<meta[^>]+name=["']gng-site-key["'][^>]+content=["']([^"']+)["']/i;
        const m = re.exec(html);
        if (m && m[1] === key) return true;
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // try next candidate
    }
  }
  return false;
}

async function checkDnsTxt(domain: string, key: string): Promise<boolean> {
  try {
    const records = await dns.resolveTxt(`_gng-verify.${domain}`);
    return records.some((rec) => rec.join('') === key);
  } catch {
    return false;
  }
}
