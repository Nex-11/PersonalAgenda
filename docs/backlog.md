# Backlog (depois da v1)

## Próximo
- [ ] Recolher feedback do motorista após 1–2 semanas de uso; rever a lista de tipos de serviço.
- [ ] Resumo mensal no ecrã (nº de substituições, trocas, recolhas, entregas).

## Depois
- [ ] Tipos de serviço configuráveis (se o feedback o pedir).
- [ ] Exportar folha de serviço (PDF por dia/mês).
- [ ] Segurança do login quando houver mais utilizadores: limite de tentativas, PIN mais longo ou utilizador + PIN.
- [ ] Ecrã no back office para ver os dados de um utilizador (só leitura).
- [ ] Notificação no back office em tempo real (SSE) em vez de atualizar a cada minuto.
- [ ] App nativa (iOS) com `expo-sqlite` no lugar de Dexie, se a PWA tiver limitações.
- [ ] Testar o Face ID e o ícone novo num iPhone verdadeiro (app no ecrã principal).
- [ ] Testar o redesign num iPhone verdadeiro (área segura, teclado, app no ecrã principal).
- [ ] Atribuição de `server_version` robusta para vários dispositivos por utilizador (ver arquitetura.md).
- [ ] Testes de integração da API contra Postgres no CI (serviço `postgres` no GitHub Actions).
- [ ] Monitorização externa de uptime (ex.: UptimeRobot gratuito a `/api/health`).
