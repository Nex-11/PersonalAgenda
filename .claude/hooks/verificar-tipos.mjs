// Stop: antes de o Claude terminar, corre `tsc --noEmit` nos pacotes com ficheiros TS alterados.
// Saída 2 = o Claude não pode terminar; o stderr (erros do tsc) volta para ele corrigir.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  // sem entrada: continua com valores por omissão
}

const cwd = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();

const git = spawnSync("git", ["status", "--porcelain", "-uall"], { cwd, encoding: "utf8" });
if (git.status !== 0) process.exit(0);

const alterados = git.stdout
  .split("\n")
  .map((l) => l.slice(3).trim().replaceAll("\\", "/"))
  .filter((f) => /\.(ts|tsx)$/.test(f));
if (alterados.length === 0) process.exit(0);

const pacotes = {
  "apps/api/": "@pa/api",
  "apps/admin/": "@pa/admin",
  "apps/mobile/": "@pa/mobile",
  "packages/shared/": "@pa/shared",
};

const tocados = new Set();
for (const f of alterados) {
  for (const [prefixo, nome] of Object.entries(pacotes)) {
    if (f.startsWith(prefixo)) tocados.add(nome);
  }
}
// O pacote partilhado é importado por todos: se mudou, verifica tudo.
if (tocados.has("@pa/shared")) for (const nome of Object.values(pacotes)) tocados.add(nome);

const falhas = [];
for (const nome of tocados) {
  const r = spawnSync("pnpm", ["--filter", nome, "typecheck"], {
    cwd,
    shell: true,
    encoding: "utf8",
    timeout: 150000,
  });
  if (r.status !== 0) falhas.push(`--- ${nome} ---\n${r.stdout ?? ""}${r.stderr ?? ""}`);
}

if (falhas.length > 0) {
  console.error(`O typecheck falhou. Corrige antes de terminar:\n\n${falhas.join("\n")}`);
  process.exit(2);
}
process.exit(0);
