# Arrancar o projeto localmente (Windows)

Passo a passo para pôr a base de dados, a API, o back office e a app do motorista a correr no PC.
Os comandos são para PowerShell. Para mais detalhe, ver [desenvolvimento.md](desenvolvimento.md).

## 1. Instalar as ferramentas (só uma vez)

1. **Node.js** 22 ou superior. Confirmar com `node -v`.
2. **pnpm**:

   ```powershell
   npm i -g pnpm@10.34.9
   ```

3. **WSL** e o componente de virtualização, num PowerShell **como administrador**:

   ```powershell
   wsl --install --no-distribution
   ```

   Reiniciar o PC.
4. **Docker Desktop**:

   ```powershell
   winget install -e --id Docker.DockerDesktop
   ```

   Abrir o Docker Desktop, aceitar os termos e esperar que fique a correr.

Depois de instalar, abrir uma janela nova do PowerShell.

## 2. Preparar o projeto (só uma vez)

Todos os comandos daqui em diante correm na raiz do projeto:

```powershell
cd C:\GitHub\PersonalAgenda
```

Instalar as dependências:

```powershell
pnpm install
```

Criar o `.env`, **apenas se ainda não existir**:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Preencher no `.env`:

| Variável | Valor em desenvolvimento |
|---|---|
| `DATABASE_URL` | `postgres://agenda:muda-isto@localhost:5432/agenda` |
| `JWT_SECRET` | um segredo aleatório (ver abaixo) |
| `PIN_PEPPER` | outro segredo aleatório. Não mudar depois de criar utilizadores |
| `ADMIN_USERNAME` | o utilizador do back office, por exemplo `bruno` |
| `ADMIN_PASSWORD_HASH` | o hash da palavra-passe, entre plicas |

Gerar um segredo (correr duas vezes, um para cada variável):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Gerar o hash da palavra-passe do back office:

```powershell
pnpm --filter @pa/api hash-password 'a-tua-password'
```

Dizer à app onde está a API:

```powershell
Set-Content apps\mobile\.env.local 'EXPO_PUBLIC_API_URL=http://localhost:3000/api' -Encoding ascii
```

## 3. Arrancar (sempre que quiseres testar)

Abrir o Docker Desktop e depois três janelas do PowerShell na raiz do projeto.

**Janela 1: base de dados e API**

```powershell
pnpm db:up
```

```powershell
pnpm dev:api
```

A API aplica as migrações sozinha ao arrancar.

**Janela 2: back office**

```powershell
pnpm dev:admin
```

**Janela 3: app do motorista** (quando arrancar, carregar em `w`)

```powershell
pnpm dev:mobile
```

## 4. Testar

| O quê | Endereço |
|---|---|
| Back office | http://localhost:5174/admin/ |
| App do motorista | http://localhost:8081 |
| API | http://localhost:3000 |

1. Entrar no back office com o `ADMIN_USERNAME` e a palavra-passe.
2. Criar um utilizador com um PIN de 4 dígitos.
3. Entrar na app com esse utilizador e PIN.

## 5. Parar

Ctrl+C em cada janela. Para parar também a base de dados (os dados ficam guardados):

```powershell
docker compose -f docker-compose.dev.yml stop
```

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| `pnpm` ou `docker` não é reconhecido | Abrir uma janela nova do PowerShell depois de instalar |
| Docker: "virtualisation is not enabled" | Correr o passo 1.3 e reiniciar. Se continuar, ligar a virtualização na BIOS/UEFI |
| A API não liga à base de dados | No Docker Desktop, confirmar que `personalagenda-db-1` está a correr (botão ▶) |
| O back office não aceita a palavra-passe | Gerar um hash novo, colar no `.env` e reiniciar a API |
