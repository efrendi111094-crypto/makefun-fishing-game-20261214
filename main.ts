// Dusk Catch — entry hand-in program (Node 22+, standard library only).
// The game itself is the static site under game/ (index.html, canvas 2D + DOM,
// no build step, no network). This program copies game/ and screenshots/ next
// to the dossier the judge reads, using the kit's vendored buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with: node serve.ts   →   http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Caps mirror the scorer's reference/gate.json for this competition: the
// dossier text budget, at most 4 screenshots of 256 KiB each, and the game
// tree limits (file count, total bytes, path length).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  const shots = existsSync(join(here, "screenshots"))
    ? "screenshots copied"
    : "no screenshots directory";
  console.log(`dusk-catch: dossier.json written to ${out} (${dossier.length} bytes, ${shots})`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dusk-catch: buildDossier refused this entry: ${err.message}`);
    console.error("Check: game/index.html exists, 3-4 screenshots <= 256 KiB each, no symlinks under game/.");
    process.exitCode = 1;
  } else {
    throw err;
  }
}
