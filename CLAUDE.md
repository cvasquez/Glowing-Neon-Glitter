# CLAUDE.md — Glowing Neon Glitter

This file is the working memory for Claude Code (and humans) when developing
this repository. It captures the stack, conventions, current phase, and the
acceptance criteria for that phase.

> **Source of truth for product:** the PRD (kept alongside this file in
> `docs/PRD.md`). When in doubt, the PRD wins.

---

## Stack

- **Language:** TypeScript everywhere, Node 20+.
- **Backend:** Fastify, Drizzle ORM, `better-sqlite3` (Postgres-friendly
  schema), Zod for input validation.
- **Auth:** Session cookies (Lucia-style) — email/password + (later) GitHub
  and Google OAuth via Arctic.
- **Widget:** TypeScript + esbuild → IIFE bundle. Web Components with
  Shadow DOM for style isolation. No framework. **Bundle target: < 40KB
  gzipped.**
- **Character rendering:** SVG composition. Each part is a 200×200 SVG
  snippet. The composed SVG is the canonical character render (cacheable
  per character version).
- **Tests:** Vitest. Add tests at the boundary you care about — schema
  validation, ledger math, composition output.
- **Hosting:** Single Node process behind a reverse proxy. SQLite +
  LiteFS for replication later. Self-hosting is a stretch goal.

## Repo layout

```
packages/
  shared/    — types + Zod schemas, shared between server and widget
  character/ — SVG parts library and composition function
  server/    — Fastify backend + DB schema + migrations
  widget/    — embeddable script (built to a single widget.js)
apps/
  web/       — glitter.example.com (auth, character creator, dashboard, profile)
examples/
  host-site/ — sample HTML host using the widget
```

## Conventions

- **Always run `pnpm typecheck && pnpm test`** before claiming a phase is done.
- Prefer **named exports**. Default exports only for framework conventions
  (e.g. Fastify plugins).
- **Zod at the edges.** Every HTTP body, query, and param is parsed by a Zod
  schema; types flow inward via `z.infer`.
- **All resource changes go through the ledger.** Balances are derived from
  the ledger and cached in `resource_balances`. Never mutate `balance`
  without writing a `resource_ledger` row in the same transaction.
- **No CSS leaks.** The widget renders entirely inside a Shadow DOM. The
  only external knobs are documented CSS custom properties (`--gng-*`).
- **No tracking.** The widget does not load third-party analytics, fonts,
  or pixels. Everything it needs ships with `widget.js`.
- **Domain verification gates writes.** Pop-bys to an unverified site are
  rejected. The widget refuses to function on an unverified domain.

## Visual identity

Saturated neon palette on a deep purple-black background. Glow halos via
`box-shadow: 0 0 20px var(--accent)`. Chunky rounded shapes. Sparkles on
key actions.

| Token              | Value     |
| ------------------ | --------- |
| `--gng-pink`       | `#FF2EB6` |
| `--gng-cyan`       | `#3DF0FF` |
| `--gng-purple`     | `#B14DFF` |
| `--gng-lime`       | `#A1FF3D` |
| `--gng-yellow`     | `#FFD93D` |
| `--gng-bg`         | `#14091F` |
| `--gng-bg-elev`    | `#1F0F30` |

Display headings use a chunky display font (Silkscreen / VT323 / system
fallback). Body uses system sans.

---

## Current phase

**Phase 0 → 5 — initial MVP scaffold.** This repo currently lays out the
workspace and ships an end-to-end-capable, but not battle-hardened, vertical
slice across the MVP phases:

- Accounts (email/password) + sessions
- Character creator (3 of each part as a v0 library; expandable)
- Site claim with meta-tag verification
- Embeddable widget with states A/B/C and pop-by
- Resource ledger with daily-cap enforcement
- `/api/wander` endpoint

OAuth, parade animation polish, sound, sparkles, email digests, and abuse
flows are explicitly **not** in this slice — they are Phases 6 and 7.

### Phase acceptance criteria (from PRD §11)

- **Phase 0:** server boots, widget bundle builds, healthcheck passes.
- **Phase 1:** two test users can sign up, build characters, view profiles.
- **Phase 2:** a real test domain can be verified end-to-end.
- **Phase 3:** install on a verified test site; a different signed-in
  account pops by; both balances increment; second pop-by same day blocked.
- **Phase 4:** parade renders correctly across desktop Chrome, Firefox,
  Safari, and mobile Safari.
- **Phase 5:** wandering across 5+ test sites works without dead-ends or
  loops.

---

## Gotchas (running list)

- **`better-sqlite3` is native.** Requires `python3` + a C++ toolchain on
  install. CI must install build deps before `pnpm install`.
- **`UNIQUE (visitor_id, site_id, DATE(created_at))`** in SQLite uses
  `unixepoch` math; we store `created_at` as ms since epoch and derive the
  UTC date in a generated column to make the unique index portable.
- **Shadow DOM + `<dialog>`** — modals must be portaled into the host
  document `<body>` if we ever need true viewport modal stacking. For v1,
  we just use absolutely-positioned divs inside the shadow root.
- **CORS for widget calls** is keyed on the verified domain, not on a wildcard.
  Adding a domain mid-session requires the widget to re-bootstrap.
- **`data-site-key` is public.** Treat it like a public ID, not a secret.
  Site verification is what gates writes.
