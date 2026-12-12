---
name: verificar
description: Corre typecheck, testes, build e lint do monorepo e mostra o output real. Usar antes de dar uma tarefa por concluída ou quando o Bruno pedir para verificar.
---

Corre, a partir da raiz do repo e por esta ordem, parando no primeiro erro para o corrigir:

1. `pnpm typecheck`
2. `pnpm test`
3. `pnpm lint`
4. `pnpm build`

Se uma etapa falhar, corrige e volta a correr **só essa etapa** até passar; no fim corre a sequência completa uma vez.

Resposta final em PT-PT, com: o comando, se passou ou falhou, e as linhas relevantes do output (não só "passou"). Se não correste alguma etapa, diz qual e porquê.

Nota: o mobile e o admin não têm testes (`(sem testes)`); isso não é uma falha.
