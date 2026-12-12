# Deploy (custo zero)

Produção = uma VM Oracle Always Free (micro x86, 1 GB, Ubuntu 24.04) com três contentores:
`db` (Postgres), `api` e `web` (Caddy com a PWA e o back office). Cada push para `main` faz deploy sozinho.

## 1. VM na Oracle (uma vez)

1. Usar uma instância **VM.Standard.E2.1.Micro** (Always Free) com Ubuntu 24.04, um IP público e swap de 2 GB.
   A VM atual é partilhada com a aplicação `stock` (só acessível por Tailscale): por isso `BIND_IP` no `.env`
   tem o IP privado da VM, e os contentores da agenda têm limite de memória.
   Reservar o IP (Networking › Reserved public IPs) para não mudar.
2. Na **Security List** (ou NSG) da subnet: Ingress TCP 80 e 443 de `0.0.0.0/0`.
3. Na VM, correr `infra/vm-setup.sh` (instala Docker e rclone, cria `/opt/personal-agenda`).
4. Sair e voltar a entrar por SSH (grupo `docker`).

## 2. Domínio grátis (DuckDNS)

1. Entrar em https://www.duckdns.org com GitHub/Google.
2. Criar um subdomínio, ex.: `agenda-motorista` → `agenda-motorista.duckdns.org`.
3. Pôr o IP público (reservado) da VM. Como é fixo, não é preciso atualizador automático.

O Caddy obtém e renova o certificado Let's Encrypt sozinho no primeiro arranque (precisa das portas 80 e 443 abertas).

## 3. Email (Resend, grátis)

1. Criar conta em https://resend.com e uma API key.
2. Sem domínio próprio, usar `EMAIL_FROM=Agenda <onboarding@resend.dev>`; nesse modo o Resend só envia para o email da própria conta, que é o que queremos (`ALERT_EMAIL_TO`).

## 4. `.env` de produção

Na VM, criar `/opt/personal-agenda/.env` a partir de `.env.example`:

```ini
POSTGRES_USER=agenda
POSTGRES_PASSWORD=<openssl rand -hex 24>
POSTGRES_DB=agenda
JWT_SECRET=<openssl rand -hex 32>
PIN_PEPPER=<openssl rand -hex 32>        # nunca mudar depois de criar utilizadores
REFRESH_TOKEN_DAYS=180
ADMIN_USERNAME=bruno
ADMIN_PASSWORD_HASH='$2b$12$...'          # entre plicas por causa dos $
RESEND_API_KEY=re_...
EMAIL_FROM=Agenda <onboarding@resend.dev>
ALERT_EMAIL_TO=<o teu email>
DIGEST_CRON=0 21 * * *
DOMAIN=agenda-motorista.duckdns.org
BIND_IP=10.0.0.48                         # IP privado da VM (vazio = todos os IPs)
API_IMAGE=ghcr.io/<owner>/personal-agenda-api:latest
WEB_IMAGE=ghcr.io/<owner>/personal-agenda-web:latest
```

`DATABASE_URL` é montado pelo `docker-compose.prod.yml`, não é preciso pô-lo aqui.

## 5. GitHub

0. Os workflows estão em `.github/workflows/`.
1. Criar o repositório e fazer push deste projeto.
2. Settings › Environments › criar `production`.
3. Settings › Secrets and variables › Actions:
   | Secret | Valor |
   |---|---|
   | `VM_HOST` | IP público da VM |
   | `VM_USER` | `ubuntu` |
   | `VM_SSH_KEY` | chave privada SSH com acesso à VM (gerar uma só para o deploy) |
4. As imagens vão para o GHCR do teu utilizador com o `GITHUB_TOKEN`, sem configuração extra.

## Pipeline

- **CI** (`ci.yml`, em PRs): `pnpm install` → `typecheck` → `test` → `build`.
- **Deploy** (`deploy.yml`, push em `main` ou manual):
  1. Corre o CI.
  2. Constrói `personal-agenda-api` e `personal-agenda-web` para `linux/amd64` e publica no GHCR (`latest` + SHA do commit).
     O runner do GitHub e a VM são ambos x86, por isso não há emulação.
  3. Copia `docker-compose.prod.yml` e `infra/backup/` para a VM, faz `docker compose pull && up -d` com as imagens desse commit e testa `/api/health`.

**Voltar atrás**: re-executar o workflow de um commit anterior (Actions › Deploy › Re-run), ou na VM:
`API_IMAGE=ghcr.io/<owner>/personal-agenda-api:<sha> WEB_IMAGE=... docker compose -f docker-compose.prod.yml up -d`.

## Instalar no telemóvel do motorista

O motorista usa um iPhone:

1. Abrir `https://agenda-motorista.duckdns.org` no **Safari**.
2. Partilhar › **Adicionar ao ecrã principal**.
3. Abrir pelo ícone e escrever o PIN uma vez. Aceitar o Face ID é opcional.

O iOS não atualiza o ícone de uma app já instalada. Para mudar o ícone: primeiro **Sincronizar agora** (em Conta;
apagar a app pode apagar o que ainda não foi enviado), remover o ícone e voltar aos passos 1 a 3.

Num Android: Chrome, menu ⋮ › **Adicionar ao ecrã principal** / **Instalar app**.

## Backups

1. Na consola da Oracle: Object Storage › criar bucket `agenda-backups`; Identity › o teu utilizador › **Customer secret keys** › gerar (dá access key + secret).
2. Na VM: `rclone config` → novo remote `oci`, tipo **S3**, provider **Other**/Oracle, endpoint
   `https://<namespace>.compat.objectstorage.<região>.oraclecloud.com`, com as chaves do passo anterior.
3. `crontab -e`:
   ```
   30 3 * * * bash /opt/personal-agenda/infra/backup/backup.sh >> /opt/personal-agenda/backups/backup.log 2>&1
   ```
4. Testar já: `bash /opt/personal-agenda/infra/backup/backup.sh`.
5. Restaurar: `infra/backup/restore.sh <ficheiro.sql.gz>`.

## Verificar

- `https://<domínio>/api/health` → `{"ok":true}`
- `https://<domínio>/admin/` → back office
- `docker compose -f docker-compose.prod.yml logs -f api`
