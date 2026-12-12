# PersonalAgenda

Folha de serviço digital para um motorista de autocarro (substitui o papel). Uso interno, um só utilizador por agora.
Toda a UI e documentação em **português de Portugal**; fuso `Europe/Lisbon`, UTC na BD. Responder ao Bruno em PT-PT.

## Mapa do monorepo (pnpm, `nodeLinker: hoisted`)

- `apps/mobile`: Expo SDK 58 exportado como PWA (sem lojas). Ver `apps/mobile/CLAUDE.md`.
- `apps/api`: Fastify + Drizzle + PostgreSQL. Ver `apps/api/CLAUDE.md`.
- `apps/admin`: back office em Vite, servido em `/admin`. Ver `apps/admin/CLAUDE.md`.
- `packages/shared`: Zod, tipos e tempo. TypeScript puro, sem build.
- `docs/`: `especificacao.md`, `arquitetura.md`, `decisoes.md`, `deploy.md`, `desenvolvimento.md`, `backlog.md`.

Ler `docs/especificacao.md`, `docs/arquitetura.md` e `docs/decisoes.md` antes de mudar comportamento.

## Comandos (a partir da raiz)

```bash
pnpm db:up                 # Postgres 18 em Docker
pnpm dev:api | dev:admin | dev:mobile
pnpm db:generate           # gerar migração depois de mexer em schema.ts
pnpm typecheck && pnpm test && pnpm build   # as mesmas verificações do CI
pnpm lint                  # Biome (lint + formatação, só verifica)
pnpm format                # Biome: formatar tudo
```

## Regras

- Decisão deliberada do dono do projeto: login só por PIN de 4 dígitos, sem limite de tentativas. **Não "corrigir" sem pedido.** O registo completo está em `docs/decisoes.md`.
- Nunca ler nem editar `.env` (tem segredos). Usar `.env.example` como referência.
- Migrações Drizzle já geradas nunca se editam; gera-se uma nova (skill `/migracao-bd`).
- Mudanças que tocam em `packages/shared` afetam as três apps (skill `/alterar-modelo`).
- Conteúdo de utilizador e mensagens de erro em PT-PT; nomes de código em inglês.

## Automação deste repo (`.claude/`)

- Hooks: protegem ficheiros sensíveis, formatam após cada edição e correm `tsc` nos pacotes alterados antes de o Claude terminar.
- Skills: `/verificar`, `/migracao-bd`, `/alterar-modelo`, `/deploy` (esta só por pedido explícito).
