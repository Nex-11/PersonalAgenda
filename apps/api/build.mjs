// Empacota a API num único ficheiro (inclui @pa/shared, que é TypeScript)

import { readFileSync } from "node:fs";
import { build } from "esbuild";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const external = Object.keys(pkg.dependencies).filter((d) => !d.startsWith("@pa/"));

await build({
  entryPoints: ["src/index.ts", "src/scripts/hash-password.ts"],
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  sourcemap: true,
  external,
});
console.log("API build ok");
