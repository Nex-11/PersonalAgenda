// PostToolUse (Edit|Write): formata com Biome o ficheiro acabado de editar.
// Nunca bloqueia: se algo falhar, sai com 0 para não atrapalhar a edição.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const ficheiro = input.tool_input?.file_path ?? "";
if (!/\.(ts|tsx|js|jsx|mjs|cjs|json|jsonc|css)$/.test(ficheiro)) process.exit(0);
if (/[\\/](drizzle|node_modules|dist|web-build)[\\/]/.test(ficheiro)) process.exit(0);
if (/pnpm-lock\.yaml$/.test(ficheiro)) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
spawnSync(
  "pnpm",
  ["exec", "biome", "format", "--write", "--no-errors-on-unmatched", `"${ficheiro}"`],
  { cwd, shell: true, stdio: "ignore", timeout: 30000 },
);
process.exit(0);
