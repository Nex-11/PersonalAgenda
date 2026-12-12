---
name: alterar-modelo
description: Checklist para mudar o modelo de dados ou de eventos (tipos de serviço, campos de um evento, entidades) de ponta a ponta. Usar quando uma mudança toca em packages/shared/src/domain.ts.
---

Uma mudança ao modelo passa por quatro camadas, **por esta ordem**. Não saltar nenhuma.

1. **`packages/shared/src/domain.ts`** (e `sync.ts` / `api.ts` se o contrato mudar): tipos, Zod, campos por tipo de serviço. Ler `docs/decisoes.md` (a lista de tipos de serviço é fixa na v1).
2. **API** (`apps/api`): `src/db/schema.ts` e migração (skill `migracao-bd`), `src/sync/service.ts` (push/pull), rotas em `src/routes/`.
3. **Mobile** (`apps/mobile`): `src/lib/db.ts` (Dexie; subir a versão do esquema local se mudar índices), `src/lib/repo.ts` (toda a escrita passa aqui), formulário `src/app/evento/[id].tsx`, `src/components/EventCard.tsx`.
4. **Admin** (`apps/admin`): páginas que mostrem o campo, se aplicável.

Compatibilidade: o telemóvel do motorista pode ter dados antigos offline. Campos novos devem ser opcionais ou ter valor por omissão, para o sync de um cliente desatualizado não falhar.

No fim: `pnpm typecheck && pnpm test`, e atualizar `docs/especificacao.md` ou `docs/decisoes.md` se a regra de negócio mudou.
