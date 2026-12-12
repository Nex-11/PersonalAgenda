# Build a partir da raiz do monorepo: docker build -f apps/api/Dockerfile .
# O stage de build corre na arquitetura da máquina que compila ($BUILDPLATFORM) e gera só JavaScript,
# por isso a imagem arm64 para a VM da Oracle compila depressa no GitHub Actions, sem emulação.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @pa/api...
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @pa/api build \
 && pnpm --filter @pa/api deploy --prod --legacy /out

FROM node:24-alpine
ENV NODE_ENV=production MIGRATIONS_DIR=/app/drizzle
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/package.json ./package.json
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/drizzle ./drizzle
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "dist/index.js"]
