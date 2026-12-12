# Agenda do Motorista

Agenda digital para um motorista de autocarro substituir a agenda em papel: funciona como **folha de serviço**.
O motorista tem um horário fixo (garagem) e, ao longo do dia, regista os serviços que surgem:
substituir colegas em carreiras, trocas de autocarro, recolhas e entregas.

- **App do motorista**: PWA (Expo / React Native Web) pensada para **iPhone**, instalável sem passar pelas lojas, funciona **offline**.
- **Back office**: web app para gerir utilizadores e acompanhar sincronizações e notificações.
- **API**: Node + TypeScript (Fastify) com PostgreSQL (Drizzle).
- **Infra**: Docker na VM Oracle Always Free (ARM), HTTPS grátis com DuckDNS + Caddy, CI/CD com GitHub Actions.

## Estrutura

```
apps/
  mobile/     App do motorista (Expo Router → PWA)
  admin/      Back office (React + Vite), servido em /admin
  api/        API (Fastify + Drizzle + PostgreSQL)
packages/
  shared/     Tipos, validações (Zod) e regras partilhadas
infra/
  web/        Imagem Caddy (HTTPS + PWA + back office)
  backup/     Backups diários da BD
  vm-setup.sh Preparação única da VM
docs/         Documentação do projeto
```

> Os workflows de CI e deploy estão em `.github/workflows/` (ver [docs/deploy.md](docs/deploy.md)).

## Começar (desenvolvimento)

Requisitos: Node 22+, pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install
cp .env.example .env              # e preencher (ver docs/desenvolvimento.md)
pnpm db:up                        # Postgres local em Docker
pnpm dev:api                      # API em http://localhost:3000 (aplica migrações ao arrancar)
pnpm dev:admin                    # Back office em http://localhost:5174/admin/
pnpm dev:mobile                   # App: carregar "w" para abrir no browser
```

Detalhes em [docs/desenvolvimento.md](docs/desenvolvimento.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [Especificação](docs/especificacao.md) | O que a app faz, para quem, ecrãs e regras |
| [Arquitetura](docs/arquitetura.md) | Modelo de dados, sincronização offline, autenticação, notificações |
| [Decisões](docs/decisoes.md) | Registo das decisões de design (e porquê) |
| [Desenvolvimento](docs/desenvolvimento.md) | Correr localmente, migrações, testes |
| [Arranque local](docs/arranque-local.md) | Passo a passo no Windows, do zero até testar |
| [Deploy](docs/deploy.md) | VM Oracle, DuckDNS, HTTPS, GitHub Actions, emails, backups |
| [Backlog](docs/backlog.md) | O que fica para depois da v1 |
