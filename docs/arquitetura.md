# Arquitetura

```
 Telemóvel (PWA)                         VM Oracle (Docker)
┌──────────────────────┐   HTTPS   ┌─────────────────────────────────────┐
│ Expo Router (RN Web) │ ────────► │ Caddy  ── /        → PWA (estático)  │
│ IndexedDB (Dexie)    │           │        ── /admin/* → back office     │
│ Service worker       │           │        ── /api/*   → API (Fastify)   │
└──────────────────────┘           │                       │              │
 Browser (back office) ──────────► │                  PostgreSQL          │
                                   └─────────────────────────────────────┘
                                         │ alertas e resumo diário
                                         ▼
                                      Resend (email)
```

## Monorepo

pnpm workspaces com `nodeLinker: hoisted` (em `pnpm-workspace.yaml`) (recomendado para React Native).
`packages/shared` é TypeScript puro consumido diretamente (sem build): a app (Metro), o back office (Vite) e a API (esbuild) compilam-no cada um.

## Modelo de dados

Todas as tabelas sincronizáveis partilham:

| Coluna | Significado |
|---|---|
| `id` (uuid) | Gerado **no telemóvel** (`crypto.randomUUID`) → criar offline sem colisões |
| `user_id` | Dono do registo (preparado para vários utilizadores) |
| `updated_at` | Hora da última alteração **no cliente** → usado para last-write-wins |
| `deleted_at` | Soft delete (o servidor precisa de saber o que foi apagado) |
| `server_version` | `nextval('sync_version_seq')` em cada escrita → cursor do pull |

Tabelas: `buses`, `routes` (carreiras), `colleagues`, `schedule_blocks`, `day_offs`, `events`.
Outras: `users`, `refresh_tokens`, `sync_logs`, `notifications`.

Regras:
- `buses`: nº de frota e matrícula únicos por utilizador (índices parciais `where deleted_at is null`).
- `events.ended_at = null` significa "em curso". "Só um em curso" é garantido pela app (não pela BD, para a sincronização nunca falhar por isso).
- Datas: timestamps em UTC; dias e horas do horário em hora local de Portugal (`Europe/Lisbon`), convertidos em `packages/shared/src/time.ts`.

O schema está em `apps/api/src/db/schema.ts`; migrações em `apps/api/drizzle/`.

## Sincronização offline

A app trabalha **sempre** contra a base local (IndexedDB via Dexie). O servidor é a cópia de segurança.

Cada registo local tem `_dirty` (por enviar) e `_rejected` (motivo, se o servidor o recusou).

**Quando corre**: 2 s depois de qualquer alteração, a cada 60 s, quando a rede volta (`online`) e quando a app volta ao ecrã.

**Ciclo**:
1. **Push** — `POST /api/sync/push` com todos os registos sujos.
   O servidor faz `INSERT … ON CONFLICT (id) DO UPDATE … WHERE updated_at < excluded.updated_at` (last-write-wins).
   Responde `{ accepted, stale, rejected[] }`. Cada registo é tratado à parte: um duplicado não bloqueia os outros.
   No cliente, um registo só fica limpo se não foi alterado durante o envio.
   Rejeitados ficam marcados (`_rejected`) e deixam de ser reenviados; aparecem a vermelho no cartão do serviço.
2. **Pull** — `GET /api/sync/pull?since=<cursor>` devolve o que mudou desde o cursor (páginas de 500).
   O cliente aplica com last-write-wins (não estraga uma alteração local mais recente ainda por enviar).

**Porquê um cursor do servidor e não datas?** O relógio do telemóvel pode estar errado; a sequência do servidor não.

**Limitação conhecida**: com escritas concorrentes (vários dispositivos do mesmo utilizador ao mesmo tempo) uma transação pode confirmar com um `server_version` inferior a um já lido. Com um utilizador num telemóvel não acontece; se um dia houver vários dispositivos, passar a atribuir a versão num trigger com lock por utilizador.

## Autenticação

**Motorista** — só PIN de 4 dígitos (decisão consciente; ver decisoes.md).
- O PIN identifica o utilizador: guarda-se `HMAC-SHA256(PIN_PEPPER, pin)` com índice único → dois utilizadores não podem ter o mesmo PIN.
- `POST /api/auth/pin` → access token JWT (15 min, só em memória) + refresh token opaco (180 dias, `localStorage`, guardado na BD como SHA-256).
- `POST /api/auth/refresh` prolonga o prazo (sliding). Sem rotação, para não perder a sessão se a resposta se perder numa rede fraca.
- Mudar o PIN ou desativar o utilizador no back office revoga as sessões.
- Se outro utilizador entrar no mesmo telemóvel, os dados locais do anterior são apagados.

**Bloqueio por inatividade** — `apps/mobile/src/lib/lock.ts`.
- Passados 5 minutos sem tocar na app (aberta, em segundo plano ou fechada) pede o PIN ou o Face ID. A hora da última atividade fica em `localStorage`, por isso fechar e reabrir não contorna.
- Só tapa o ecrã: a sessão e a sincronização continuam.
- O PIN é confirmado no telemóvel (resumo SHA-256 com sal, guardado depois de um login aceite), para funcionar sem rede; se não coincidir, pergunta ao servidor. Quem já tinha sessão antes desta versão precisa de rede no primeiro desbloqueio (sem rede e sem forma de desbloquear, não bloqueia).

**Face ID (opcional)** — `apps/mobile/src/lib/faceid.ts`.
- Não faz login: desbloqueia o ecrã. Passkey de plataforma (WebAuthn, `userVerification: required`), com o `id` em `localStorage`. Nada vai para a API.
- No ecrã bloqueado é pedido logo e há uma tecla «Face ID» no teclado do PIN. O iOS aceita o código do iPhone quando a cara falha.
- Oferecido uma vez depois de um PIN certo; liga-se e desliga-se em Configurações › Conta. «Terminar sessão» desliga-o, e sem sessão é preciso o PIN.
- Não cifra os dados locais: protege de quem pega no telemóvel desbloqueado, não de quem tenha acesso técnico ao browser.
- A passkey pertence ao domínio: mudar de domínio obriga a ativar de novo.

**Administrador** — utilizador + hash bcrypt no `.env`, JWT de 12 h guardado em `sessionStorage`.

## Notificações

| Evento | Back office | Email |
|---|---|---|
| Falha de sincronização (payload inválido, registo rejeitado, erro do servidor, erro reportado pelo cliente) | Sempre | Imediato, no máximo 1 por utilizador a cada 15 min |
| Resumo diário (21:00, configurável em `DIGEST_CRON`) | Sim | Sim |

O resumo inclui sincronizações OK, erros, registos recebidos e utilizadores sem sincronizações nas últimas 24 h (deteta telemóveis que deixaram de sincronizar sem dar erro).
Sem `RESEND_API_KEY` os emails só vão para o log (útil em dev).

## PWA

- `apps/mobile/public/manifest.json` + ícones; `public/index.html` liga o manifesto e regista `/sw.js`.
- `pnpm --filter @pa/mobile build` = `expo export -p web` + Workbox `generateSW` (precache de todos os ficheiros, fallback para `index.html`).
- Caddy serve `sw.js` e `index.html` com `no-cache` para as atualizações chegarem; ficheiros com hash ficam em cache um ano.
- Armazenamento local é IndexedDB (Dexie): **funciona só na web**. Para uma app nativa no futuro, trocar `src/lib/db.ts` por `expo-sqlite`.

### iPhone (iOS)

- `viewport-fit=cover` e as metas `apple-mobile-web-app-*` em `public/index.html`; a barra de tabs soma a área segura (`useSafeAreaInsets`).
- O teclado numérico do iOS não tem ":": os campos de hora usam `formatTimeInput` (`src/components/time.ts`).

## Interface

- App: cores, tamanhos e espaçamentos em `apps/mobile/src/components/theme.ts`; componentes base (`Button`, `Chip`, `Card`, `Field`, `Empty`, `SectionHeader`) em `ui.tsx`.
- Back office: variáveis CSS e estilos em `apps/admin/src/styles.css`.

## API

| Método | Rota | Auth |
|---|---|---|
| GET | `/api/health` | — |
| POST | `/api/auth/pin` · `/api/auth/refresh` · `/api/auth/logout` | — |
| POST | `/api/sync/push` · `/api/sync/client-error` | motorista |
| GET | `/api/sync/pull?since=` | motorista |
| POST | `/api/admin/login` | — |
| GET/POST | `/api/admin/users` | admin |
| PATCH | `/api/admin/users/:id` | admin |
| GET | `/api/admin/sync-logs` | admin |
| GET | `/api/admin/notifications` · POST `/api/admin/notifications/read` | admin |

Esquemas de pedido/resposta: `packages/shared/src/{sync,api}.ts`.
