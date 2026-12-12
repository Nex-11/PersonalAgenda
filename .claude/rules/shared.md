---
paths:
  - "packages/shared/**"
---

- `packages/shared` é TypeScript puro, **sem build**: API, mobile e admin importam diretamente de `src/`. Qualquer mudança de tipo afeta as três apps, por isso correr `pnpm typecheck` na raiz, não só neste pacote.
- `domain.ts` define entidades, tipos de serviço e campos por tipo. A lista de tipos de serviço é fixa na v1 (`docs/decisoes.md`, decisão 5).
- `time.ts` faz as conversões Lisboa ↔ UTC e tem testes (`time.test.ts`). Ao mexer, acrescentar casos (mudança de hora em março e outubro incluída).
- `sync.ts` e `api.ts` são o contrato entre telemóvel e servidor. Mudar campos obriga a nova migração na API (skill `/migracao-bd`) e a atualizar o mobile.
- Ver a skill `/alterar-modelo` para a ordem de alterações.
