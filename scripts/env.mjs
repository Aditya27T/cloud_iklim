// Membaca .env.local tanpa library tambahan. Variabel dari terminal lebih diutamakan.
import { readFileSync, existsSync } from "node:fs";

export function muatEnv(file = ".env.local") {
  if (!existsSync(file)) return;
  for (const baris of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = baris.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
    }
  }
}
