# @gng/server

Fastify backend for Glowing Neon Glitter.

## Local development

```bash
pnpm install
pnpm db:migrate           # creates ./data/glitter.db
pnpm dev                  # runs the server on :8787 with tsx --watch
```

Environment variables (all optional in dev — sensible defaults):

| Var                   | Default               | Notes                                               |
| --------------------- | --------------------- | --------------------------------------------------- |
| `PORT`                | `8787`                |                                                     |
| `HOST`                | `0.0.0.0`             |                                                     |
| `DATABASE_URL`        | `./data/glitter.db`   | SQLite file path                                    |
| `SESSION_SECRET`      | dev value             | Sign session cookies; **set in production**         |
| `WIDGET_PUBLIC_DIR`   | `../widget/public`    | Where to serve `widget.js` from                     |
| `DEV_AUTOVERIFY`      | `false`               | Auto-verify newly claimed sites (handy for local)   |
| `ALLOWED_ORIGINS`     | `*` in dev            | CORS allowlist for the web app and example hosts    |

## Endpoints

See PRD §9 — implemented under `/api/v1/*`. Highlights:

- `POST /api/v1/auth/signup` `{email, password, handle, displayName?}`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET  /api/v1/auth/me`
- `GET  /api/v1/character`, `PUT /api/v1/character`
- `GET  /api/v1/character/:userId/render.svg`
- `POST /api/v1/sites`, `POST /api/v1/sites/:id/verify`
- `GET  /api/v1/sites/by-key/:key`
- `POST /api/v1/visits`, `GET /api/v1/sites/:id/visits`
- `GET  /api/v1/resources/me`
- `GET  /api/v1/wander`
- `GET  /api/v1/users/:handle`
