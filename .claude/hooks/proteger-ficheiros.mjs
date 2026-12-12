// PreToolUse (Edit|Write): bloqueia edições a ficheiros que nunca devem ser alterados à mão.
// Entrada: JSON no stdin. Saída 0 = deixa seguir; saída 2 = bloqueia e o stderr vai para o Claude.
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  console.error("Bloqueado: não consegui ler a entrada do hook.");
  process.exit(2);
}

const original = input.tool_input?.file_path ?? "";
if (!original) process.exit(0);
const p = original.replaceAll("\\", "/");
const nome = basename(p);

function bloquear(motivo) {
  console.error(`Bloqueado: ${original}. ${motivo}`);
  process.exit(2);
}

if (nome === ".env" || (nome.startsWith(".env.") && nome !== ".env.example")) {
  bloquear("Os ficheiros .env têm segredos. Edita o .env.example e diz ao Bruno o que mudar no .env.");
}
if (nome === "pnpm-lock.yaml") {
  bloquear("O lockfile é gerado pelo pnpm. Usa `pnpm install` (ou `npx expo install` no mobile).");
}
if (/\/apps\/mobile\/(ios|android)\//.test(p)) {
  bloquear("As pastas nativas não existem neste projeto (só PWA). Configura em app.json.");
}
if (/\/apps\/api\/drizzle\//.test(p) && existsSync(original)) {
  bloquear("Migrações já geradas nunca se editam. Altera schema.ts e corre `pnpm db:generate` para criar uma nova.");
}
process.exit(0);
