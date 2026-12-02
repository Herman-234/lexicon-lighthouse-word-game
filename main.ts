// The Lexicon Lighthouse — entry program (Node 22, standard library only).
// Copies this repo's game/ and screenshots/ into the grader's output directory and
// writes dossier.json, the summary the judge reads, using the vendored make.fun library.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game: node --run serve  (see serve.ts) then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));

// Pick the first writable output directory: the grader's variable, then /output,
// then a local ./output folder, so a run never dies on a read-only path.
function pickOutputDir(): string {
  const candidates = [process.env.MAKEFUN_OUTPUT_DIR, "/output", join(repoRoot, "output")];
  for (const dir of candidates) {
    if (!dir) continue;
    try {
      mkdirSync(dir, { recursive: true });
      const probe = join(dir, ".lexicon-lighthouse-write-probe");
      writeFileSync(probe, "ok");
      unlinkSync(probe);
      return dir;
    } catch {
      // Not writable here — try the next candidate.
    }
  }
  throw new Error("no writable output directory found (tried MAKEFUN_OUTPUT_DIR, /output, ./output)");
}

const outDir = pickOutputDir();
cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

// The scorer's caps for a game entry: dossier text, at most 4 screenshots of 256 KiB,
// at most 993 files / 48 MiB under game/, and no game path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log(`lexicon-lighthouse: wrote ${join(outDir, "dossier.json")} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`lexicon-lighthouse: dossier refused — ${err.message}`);
    console.error(`(limits: screenshots ≤ ${DOSSIER_MAX_IMAGES} × ${DOSSIER_MAX_BYTES} B, game paths ≤ ${GAME_PATH_MAX_BYTES} B)`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
