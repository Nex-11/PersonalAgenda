# apps/admin (back office, Vite + React)

- Servido em `/admin/` (`base: "/admin/"` em `vite.config.ts`); em dev corre em `http://localhost:5174/admin/` e encaminha `/api` para a API local.
- Login de admin próprio (`ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` na API). Páginas: Utilizadores, Notificações, Logs de sincronização.
- Chamadas à API só por `src/api.ts`. Tipos vêm de `@pa/shared`.
- UI em PT-PT. Não tem testes; verificar com `pnpm --filter @pa/admin typecheck` e `pnpm --filter @pa/admin build`.
