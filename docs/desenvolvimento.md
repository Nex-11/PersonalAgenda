# Desenvolvimento

## Requisitos
- Node 22 ou superior (as imagens Docker usam Node 24)
- pnpm 10: `corepack enable` (a versão vem de `packageManager` no `package.json`)
- Docker Desktop (para o Postgres local)

## Primeira vez

```bash
pnpm install
cp .env.example .env
```

No `.env`, para desenvolvimento chega:

```ini
DATABASE_URL=postgres://agenda:muda-isto@localhost:5432/agenda
JWT_SECRET=<openssl rand -hex 32>
PIN_PEPPER=<openssl rand -hex 32>
ADMIN_USERNAME=bruno
ADMIN_PASSWORD_HASH=<ver abaixo>
```

Gerar o hash da palavra-passe do back office:

```bash
pnpm --filter @pa/api hash-password 'a-minha-password'
```

> No `.env`, um hash bcrypt tem `$`. Com Docker Compose escreve-o entre plicas ou duplica cada `$` (`$$`).

## Correr

```bash
pnpm db:up          # Postgres 18 em Docker (porta 5432)
pnpm dev:api        # http://localhost:3000 — aplica as migrações ao arrancar
pnpm dev:admin      # http://localhost:5174/admin/ — /api é encaminhado para a API
pnpm dev:mobile     # Expo; carregar "w" para abrir no browser
```

A app em dev fala com a API através de `EXPO_PUBLIC_API_URL`. Cria `apps/mobile/.env.local`:

```ini
EXPO_PUBLIC_API_URL=http://localhost:3000/api
```

Para testar no telemóvel na mesma rede Wi-Fi, usa o IP do PC (ex.: `http://192.168.1.50:3000/api`).
O service worker só é registado fora de `localhost`, por isso em dev não há cache a atrapalhar.

Primeiro passo depois de arrancar: entrar no back office e criar o utilizador com o PIN.

## Base de dados / migrações

1. Alterar `apps/api/src/db/schema.ts`
2. `pnpm db:generate` → cria um SQL novo em `apps/api/drizzle/`
3. Rever o SQL e fazer commit. A API aplica-o sozinha ao arrancar (também em produção).

`pnpm db:migrate` aplica as migrações sem arrancar a API.

## Verificações (as mesmas do CI)

```bash
pnpm typecheck
pnpm test
pnpm build
```

## Pastas importantes

| Onde | O quê |
|---|---|
| `packages/shared/src/domain.ts` | Entidades, tipos de serviço e campos por tipo |
| `packages/shared/src/time.ts` | Conversões de hora de Portugal ↔ UTC |
| `apps/api/src/sync/service.ts` | Push/pull com last-write-wins |
| `apps/api/src/routes/` | Rotas (auth, sync, admin) |
| `apps/api/src/notify/` | Emails e resumo diário |
| `apps/mobile/src/lib/sync.ts` | Motor de sincronização do telemóvel |
| `apps/mobile/src/lib/repo.ts` | Todas as escritas locais |
| `apps/mobile/src/app/` | Ecrãs (Expo Router) |

## Notas sobre o Expo
- SDK 58. Instala dependências com `npx expo install <pacote>` dentro de `apps/mobile` para ficar com versões compatíveis.
- `web.output = "single"` (SPA). O `public/index.html` foi personalizado (manifesto e service worker).

## Claude Code neste repo

A configuração está em `.claude/` e nos `CLAUDE.md` (raiz e uma por app).

> Em Windows os hooks precisam do **Git Bash**: instalar o Git (`winget install -e --id Git.Git`) e reabrir o Claude Code. Sem ele, todas as edições ficam bloqueadas.

- **Hooks** (`.claude/hooks/`, em Node): `proteger-ficheiros` bloqueia edições a `.env`, `pnpm-lock.yaml`, migrações já geradas e pastas nativas; `formatar` corre o Biome depois de cada edição; `verificar-tipos` corre `tsc` nos pacotes alterados antes de o Claude terminar.
- **Skills**: `/verificar`, `/migracao-bd`, `/alterar-modelo` e `/deploy` (esta só se chamada à mão).
- **Permissões** em `.claude/settings.json`: comandos de verificação sem pedir; `git push`, `ssh` e produção pedem sempre; `.env` está em deny. Preferências pessoais vão para `.claude/settings.local.json` (ignorado pelo git) e `CLAUDE.local.md`.
- **Lint e formatação**: `pnpm lint` (verifica) e `pnpm format` (corrige), com Biome. Configuração em `biome.json`.
