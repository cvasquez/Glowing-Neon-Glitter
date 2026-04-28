# syntax=docker/dockerfile:1.6
FROM node:20-bookworm-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    NODE_ENV=production
RUN corepack enable

# better-sqlite3 needs build tools at install time.
RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 build-essential ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json   packages/shared/
COPY packages/character/package.json packages/character/
COPY packages/widget/package.json   packages/widget/
COPY packages/server/package.json   packages/server/
COPY apps/web/package.json          apps/web/

# Use a separate stage to keep dev deps out of the final image.
FROM base AS deps
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile=false

FROM deps AS build
COPY . .
RUN pnpm -r run build

FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    DATABASE_URL=/data/glitter.db \
    WIDGET_PUBLIC_DIR=/app/packages/widget/public \
    WEB_PUBLIC_DIR=/app/apps/web/public
WORKDIR /app
COPY --from=build /app /app
EXPOSE 8787
VOLUME ["/data"]
CMD ["node", "packages/server/dist/index.js"]
