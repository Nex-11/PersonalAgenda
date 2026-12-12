# Imagem "web": Caddy (HTTPS automático) + PWA do motorista + back office.
# Build a partir da raiz do monorepo: docker build -f infra/web/Dockerfile .
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/mobile/package.json apps/mobile/
COPY apps/admin/package.json apps/admin/
RUN pnpm install --frozen-lockfile --filter @pa/mobile... --filter @pa/admin...
COPY packages/shared packages/shared
COPY apps/mobile apps/mobile
COPY apps/admin apps/admin
RUN pnpm --filter @pa/admin build && pnpm --filter @pa/mobile build

FROM caddy:2-alpine
COPY infra/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/mobile/dist /srv/mobile
COPY --from=build /repo/apps/admin/dist /srv/admin
