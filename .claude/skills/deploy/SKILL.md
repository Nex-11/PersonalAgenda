---
name: deploy
description: Preparar e acompanhar um deploy para produção (push para main, GitHub Actions, VM Oracle). Só correr quando o Bruno pedir explicitamente.
disable-model-invocation: true
---

Cada push para `main` faz deploy sozinho (ver `docs/deploy.md`). Isto é irreversível para o utilizador final, por isso **confirmar com o Bruno antes de cada passo marcado com (!)**.

1. `git status`: a árvore tem de estar limpa e estar em `main` (ou num PR já aprovado). Se não, parar e perguntar.
2. Correr a skill `verificar`. Só avançar se tudo passar.
3. Se houver migrações novas em `apps/api/drizzle/`, listá-las e ler o SQL ao Bruno: a API aplica-as ao arrancar em produção.
4. (!) `git push origin main`.
5. Acompanhar o workflow em GitHub Actions (`gh run list` / `gh run watch`). Se falhar, mostrar o log da etapa e parar; não voltar a empurrar às cegas.
6. Confirmar `https://<domínio>/api/health` → `{"ok":true}` (domínio em `docs/deploy.md`).
7. Resumir ao Bruno: commit publicado, estado do workflow, resultado do health check.

Nunca editar `.env` nem segredos do GitHub; nunca correr comandos `ssh` ou `docker compose` de produção sem pedir.
