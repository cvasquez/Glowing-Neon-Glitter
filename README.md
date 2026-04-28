# Glowing Neon Glitter ✨

A wandering social layer for the open web — pop by your friends' sites,
collect resources, build out your character.

Drop a script on your site, design a little character, and your site becomes
a place visitors can "pop by" — leaving their avatar and a note. Pop-bys earn
resources you'll eventually spend on character upgrades, accessories, and
structures. Animal Crossing energy. GeoCities aesthetic.

## What's in the box

```
glitter/
├── packages/
│   ├── server/        # Fastify + Drizzle + better-sqlite3 backend
│   ├── widget/        # Embeddable JS widget (Web Components, Shadow DOM)
│   ├── character/     # SVG part library + composition
│   └── shared/        # Types and Zod schemas
├── apps/
│   └── web/           # glitter.example.com — auth, profiles, dashboard
└── examples/
    └── host-site/     # Sample site demonstrating the widget
```

A `pnpm` workspace, TypeScript end-to-end.

## Quick start

```bash
pnpm install
pnpm db:migrate          # create local SQLite at ./data/glitter.db
pnpm dev                 # run server + widget watcher + web app
```

Then:

- Visit `http://localhost:3000` for the Glitter web app.
- Sign up, build a character, claim a domain (use the dev bypass key for
  local testing — see `packages/server/README.md`).
- Open `examples/host-site/index.html` in a browser to see the widget
  embedded on a host page.

## Scripts

| Command            | What it does                              |
| ------------------ | ----------------------------------------- |
| `pnpm dev`         | Run all packages in watch mode            |
| `pnpm build`       | Build all packages                        |
| `pnpm typecheck`   | TypeScript checks across the workspace    |
| `pnpm test`        | Run Vitest across packages                |
| `pnpm lint`        | Lint via tsc strict mode                  |
| `pnpm db:migrate`  | Apply schema migrations                   |
| `pnpm db:reset`    | Drop and recreate the local SQLite DB     |

## Testing

### Automated tests

Run before claiming any phase done:

```bash
pnpm typecheck    # TS across the workspace
pnpm test         # Vitest in every package that defines tests
```

Tests live next to the code they cover — schema validation in
`packages/shared`, ledger and route tests in `packages/server`, SVG
composition in `packages/character`, and widget bootstrap in
`packages/widget`. Add a test at the boundary you care about; don't aim
for coverage as such.

To run a single package's tests:

```bash
pnpm --filter @gng/server test
pnpm --filter @gng/server test -- --watch    # watch mode
```

### Manual end-to-end smoke test

This walks the MVP vertical slice (Phases 0–5 in `CLAUDE.md`). You'll
need two browser profiles (or one normal + one incognito) so you can be
signed in as two different users at once.

**1. Boot the stack.** From a clean checkout:

```bash
pnpm install
pnpm db:reset                      # fresh SQLite at ./data/glitter.db
DEV_AUTOVERIFY=true pnpm dev       # server :8787, web app :3000, widget watcher
```

`DEV_AUTOVERIFY=true` skips the meta-tag verification step so you can
claim `localhost` as a site without hosting anything. See
`packages/server/README.md` for the full env var list.

**2. Healthcheck (Phase 0).**

```bash
curl http://localhost:8787/healthz                       # → {"ok":true}
curl -I http://localhost:8787/widget.js                  # → 200, JS bundle
ls -lh packages/widget/public/widget.js                  # < 40KB gzipped
```

**3. Sign up + build characters (Phase 1).** In browser profile **A**:

- Visit `http://localhost:3000`, sign up as `alice@example.com`.
- Open the character creator, pick parts, save.
- Visit `http://localhost:3000/@alice` — your profile renders the
  composed SVG.

Repeat in profile **B** as `bob@example.com`.

**4. Claim and verify a site (Phase 2).** As alice:

- Dashboard → "Add a site" → enter `localhost`.
- With `DEV_AUTOVERIFY=true` it flips to `verified` immediately. Copy
  the `data-site-key` from the dashboard.

To exercise the real meta-tag flow instead, leave `DEV_AUTOVERIFY` unset
and add the printed `<meta name="gng-verify" content="…">` tag to the
host site before clicking "Verify".

**5. Install the widget on a host page (Phase 3).**

```bash
# replace SITE_KEY_HERE in examples/host-site/index.html with alice's key
python3 -m http.server 5173
# open http://localhost:5173/examples/host-site/
```

You should see the Glitter widget render in **State A** (signed-out).

**6. Pop by (Phase 3).** Switch to profile **B** (bob, signed in):

- Reload the host page. Widget renders **State B** (signed-in, can pop by).
- Click "Pop by" → confetti, widget moves to **State C**.
- Check both ledgers:

```bash
# bob's balance (cookie from profile B)
curl --cookie "gng_session=…" http://localhost:8787/api/v1/resources/me
# alice should also see her balance increment in the dashboard
```

- Click "Pop by" a second time the same day → server returns 409 and
  the widget shows the daily-cap message. ✅

**7. Wander (Phase 5).** Claim 2–3 more sites (any hostnames work with
autoverify) so there's a graph to walk:

```bash
curl http://localhost:8787/api/v1/wander | jq         # random verified site
curl "http://localhost:8787/api/v1/wander?from=<site_id>" | jq
```

Repeat a handful of times — you should hop between distinct sites with
no dead ends.

### Resetting between runs

```bash
pnpm db:reset        # wipes users, sites, ledger; re-applies migrations
```

Tear down the dev server with Ctrl-C; the SQLite file is the only
persistent state.

### Known testing gotchas

- **`better-sqlite3` install fails** → you're missing `python3` or a C++
  toolchain. On Debian/Ubuntu: `apt install -y python3 build-essential`.
- **Widget shows "domain not verified"** on the example host → the
  `data-site-key` in `index.html` doesn't match a verified site, or
  you forgot `DEV_AUTOVERIFY=true` and didn't add the meta tag.
- **CORS errors from the host page** → `ALLOWED_ORIGINS` doesn't
  include `http://localhost:5173`. In dev it defaults to `*`; if you
  set it explicitly, include the host-site origin.
- **Pop-by silently does nothing** → check the browser devtools network
  tab for `POST /api/v1/visits`. A 401 means profile B isn't signed in
  to the Glitter app at `:3000` in that browser profile.

## Embedding the widget

```html
<script
  src="https://glitter.example.com/widget.js"
  data-site-key="abc123..."
  defer
></script>
```

That's the whole installation. Optional config:

```html
<script>
  window.GlowingNeonGlitter = {
    position: 'bottom-left',
    accent: '#FF2EB6',
    parade: 'auto',
  };
</script>
```

## Build phases

The PRD breaks the build into phases (0 → 7+). The active phase is tracked
in [`CLAUDE.md`](./CLAUDE.md). The MVP is phases 0–5.

## License

MIT — see [`LICENSE`](./LICENSE).
