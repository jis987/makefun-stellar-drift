// Stellar Drift — the hand-in program for make.fun's space exploration bounty.
//
// It copies the game and its screenshots into the output directory and writes
// /output/dossier.json with buildDossier from the kit's vendor/makefun-game.ts,
// exactly as the scorer re-derives it. Standard library only; no network;
// both runs write the same bytes.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Fail loudly instead of handing in a half-empty output directory.
for (const name of ["game", "screenshots"]) {
  if (!existsSync(join(repoRoot, name))) {
    throw new Error(`Stellar Drift: ${name}/ is missing from the repository`);
  }
}
if (!existsSync(join(repoRoot, "game", "index.html"))) {
  throw new Error("Stellar Drift: game/index.html is missing from the repository");
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log(`Stellar Drift: wrote ${join(outDir, "dossier.json")} (${dossier.length} bytes)`);
