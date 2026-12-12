# Registo de decisões

Decisões tomadas na sessão de design de 6 de dezembro de 2026.

| # | Tema | Decisão | Porquê |
|---|---|---|---|
| 1 | Utilizadores | Um utilizador agora, sistema preparado para vários (`user_id` em tudo) | Evitar migração depois |
| 2 | Plataforma | Expo / React Native exportado como PWA | Bruno trabalha com Expo; sem lojas; código pronto para nativo |
| 3 | Dados | BD PostgreSQL no servidor; cache local no telemóvel | Backup e acesso centralizado |
| 4 | Objetivo | Folha de serviço para trocar o papel; uso interno do motorista | — |
| 5 | Tipos de serviço | Lista fixa: garagem, substituição, troca, recolha, entrega, outro | Rever após a v1 |
| 6 | Horário | Fixo, semanal, configurável na app; vários blocos por dia | Turnos partidos sem migração |
| 7 | UX | App para uso durante o trabalho por um utilizador de ~50 anos: grande, simples, rápida | Tem de parecer melhor que o papel |
| 8 | Hosting | VM Oracle Always Free (ARM) com Docker | Custo zero |
| 9 | Login | **Só PIN de 4 dígitos**, PINs fracos permitidos, **sem limite de tentativas**; refresh token de meses | Escolha consciente do Bruno: um só utilizador por agora. Rever quando houver mais utilizadores |
| 10 | Offline | Obrigatório; sincronização silenciosa | Garagem sem rede; perder registos = voltar ao papel |
| 11 | Monitorização | Email imediato em falhas (com limite) + resumo diário, via Resend; também no back office | A Oracle bloqueia a porta 25 |
| 12 | Conflitos | UUID do cliente, last-write-wins por `updatedAt`, soft delete | Simples e suficiente para um telemóvel |
| 13 | Folgas | Marcar dias como folga/férias/baixa/outro | — |
| 14 | Turno | Aparece sozinho; o motorista só regista eventos | — |
| 15 | Autocarros | Nº de frota + matrícula, ambos obrigatórios e únicos, com dropdown | — |
| 16 | Carreiras e colegas | Mesmo padrão: escrever uma vez, depois dropdown | — |
| 17 | Eventos | Um de cada vez; pode editar/apagar qualquer dia | — |
| 18 | Ecrãs | Hoje, Agenda, Autocarros, Definições | — |
| 19 | HTTPS | DuckDNS + Caddy (Let's Encrypt), sem VPN, sem custos | — |
| 20 | Back office | App web à parte em `/admin`, login de admin próprio | App do motorista leve |
| 21 | Backend | Node + TypeScript (Fastify), PostgreSQL, Drizzle, Zod partilhado | — |
| 22 | Backups | `pg_dump` diário → Oracle Object Storage, 30 dias | VM única gratuita |
| 23 | Repo/CI | Monorepo pnpm; GitHub Actions → imagens amd64 no GHCR → deploy por SSH | Fácil de distribuir |
| 24 | Idioma | Português de Portugal, fuso Europe/Lisbon, UTC na BD | — |
| 25 | Horas extra | Fora da v1 (backlog) | — |
| 26 | Exportação | Fora da v1 | Uso interno |

Decisões de 12 de dezembro de 2026 (redesign do frontend).

| # | Tema | Decisão | Porquê |
|---|---|---|---|
| 27 | Telemóvel | A app do motorista é usada num **iPhone** | É o telemóvel onde vai correr |
| 28 | Aspeto | Moderno e minimalista, a seguir os padrões do iOS; azul `#0B5394`, branco e amarelo `#FFD500` na app do motorista | Familiar no iPhone e legível ao sol, sem perder os alvos grandes (#7) |
| 29 | Horas | A app insere os ":" nos campos de hora | O teclado numérico do iOS não tem ":" |
| 30 | Ecrãs | Hoje, Agenda, Configurações; os autocarros passam para as Configurações (substitui #18) | Menos opções na barra |
| 31 | Configurações | Cartões quadrados com contorno, um ecrã por configuração (exceção a "cartões sem contorno") | Cada coisa no seu sítio, sem uma página longa |
| 32 | Horas extra | Tempo de serviço fora do horário fixo, com totais por dia, semana e mês (substitui #25) | Deixa de ser preciso somar à mão |
| 33 | Serviço de garagem | Sai das opções (ficar na garagem é o turno do horário); entra "Serviço de carreira", com carreira obrigatória e autocarro opcional (altera #5) | Não é um serviço a registar |
| 34 | Cores | Principal #03203D, secundária #639CC5, terciária #EB2F33 | Escolha do Bruno |
| 35 | Análise de horas | Horas normais = turno cumprido segundo o horário; total = normais + extra | O turno não é registado como serviço |
| 36 | Tipos de serviço | O motorista cria, edita e remove tipos em Configurações › Serviços (substitui #5) | Os serviços variam e não devem depender de código |
| 37 | Face ID | **Opcional**, com uma passkey do próprio iPhone (WebAuthn), para desbloquear; o PIN continua a ser o login (#9) e a alternativa | Comodidade; numa PWA não há outro acesso ao Face ID |
| 38 | Face ID | Verificado só no telemóvel, sem nada na API | Tem de abrir sem rede (#10); a API não teria o que proteger, a sessão já está no telemóvel |
| 39 | Ícone | O autocarro vermelho (#EB2F33) sobre azul escuro (#03203D) do ecrã de login | Pedido do Bruno |
| 40 | Bloqueio | Ao fim de 5 minutos sem usar, pede PIN ou Face ID; o PIN é confirmado no telemóvel | Pedido do Bruno; tem de funcionar sem rede (#10) |
