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
