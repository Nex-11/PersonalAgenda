---
name: migracao-bd
description: Alterar o esquema da base de dados (Drizzle) e gerar a migração com segurança. Usar sempre que for preciso mudar tabelas ou colunas em apps/api/src/db/schema.ts.
---

Estado atual da API:

!`git status --short apps/api packages/shared`

Passos:

1. Alterar `apps/api/src/db/schema.ts`. Todas as tabelas de dados têm `user_id`; manter assim. Datas em UTC.
2. Se o campo faz parte do modelo de sincronização, ver a skill `alterar-modelo` antes de continuar.
3. Correr `pnpm db:generate` na raiz. Isto cria SQL novo em `apps/api/drizzle/` e atualiza `meta/`.
4. **Ler o SQL gerado.** Parar e perguntar ao Bruno se tiver `DROP`, `ALTER COLUMN ... TYPE`, ou colunas `NOT NULL` sem valor por omissão em tabelas que já têm dados (a BD de produção não é vazia).
5. Nunca editar SQL ou `meta/` já existentes. Se a migração estiver errada e ainda não tiver sido commitada, apagar só os ficheiros novos e gerar de novo.
6. Correr `pnpm typecheck` e `pnpm --filter @pa/api test`.
7. Não correr `pnpm db:migrate`; a API aplica as migrações ao arrancar.

Terminar com um resumo curto: o que mudou no esquema e o nome do ficheiro SQL criado.
