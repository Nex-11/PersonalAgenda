# apps/api (Fastify + Drizzle + PostgreSQL)

- Entrada: `src/index.ts` e `src/server.ts`. Rotas em `src/routes/` (`auth`, `sync`, `admin`). Validar sempre com os schemas Zod de `@pa/shared`.
- Tempo: UTC na BD, conversões de/para `Europe/Lisbon` só nas bordas (`packages/shared/src/time.ts`).
- Sync (`src/sync/service.ts`): UUID do cliente, last-write-wins por `updatedAt`, soft delete. Não mudar a semântica sem ler `docs/arquitetura.md`.
- Notificações (`src/notify/`): email via Resend com limite de frequência e resumo diário.
- O `.env` fica na **raiz** do repo (os scripts usam `--env-file=../../.env`). Nunca o ler nem editar.
- A API aplica as migrações sozinha ao arrancar, também em produção.

## Base de dados

1. Alterar `src/db/schema.ts`.
2. `pnpm db:generate` (da raiz) cria SQL novo em `drizzle/`.
3. Rever o SQL e fazer commit. **Nunca editar SQL ou `meta/` já gerados**; corrigir = nova migração.

Ver a skill `/migracao-bd`.

## Verificar

`pnpm --filter @pa/api typecheck` e `pnpm --filter @pa/api test` (Vitest). Há poucos testes: ao mexer em lógica de sync ou de notificações, acrescentar um.
