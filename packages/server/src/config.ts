import { resolve } from 'node:path';

const env = process.env;

function bool(v: string | undefined, fallback: boolean): boolean {
  if (v == null) return fallback;
  return v === '1' || v.toLowerCase() === 'true';
}

export const CONFIG = {
  port: Number(env['PORT'] ?? 8787),
  host: env['HOST'] ?? '0.0.0.0',
  databaseUrl: env['DATABASE_URL'] ?? resolve(process.cwd(), 'data/glitter.db'),
  sessionSecret:
    env['SESSION_SECRET'] ??
    'dev-only-please-change-me-this-must-be-32+-chars-in-production',
  widgetPublicDir:
    env['WIDGET_PUBLIC_DIR'] ?? resolve(process.cwd(), '../widget/public'),
  webPublicDir: env['WEB_PUBLIC_DIR'] ?? resolve(process.cwd(), '../../apps/web/public'),
  devAutoverify: bool(env['DEV_AUTOVERIFY'], env['NODE_ENV'] !== 'production'),
  allowedOrigins: (env['ALLOWED_ORIGINS'] ?? '*')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  isProduction: env['NODE_ENV'] === 'production',
} as const;
