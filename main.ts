// Paper Lantern Deck — Make.fun hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory and
// writes dossier.json with the vendored make.fun library, exactly as the
// bounty contract requires. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(repoDir, 'game', 'index.html'))) {
  console.error('Paper Lantern Deck: game/index.html is missing beside main.ts.');
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsSource = join(repoDir, 'screenshots');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: dossier text budget, at most four
// screenshots of 256 KiB each, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log('Paper Lantern Deck: game/, screenshots/ and dossier.json written to ' + outputDir);
  console.log('dossier.json bytes: ' + Buffer.byteLength(dossier));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Paper Lantern Deck: buildDossier refused this entry: ' + err.message);
    console.error('Check game/ file counts and sizes, screenshot count (3-4) and screenshot sizes (<=256 KiB each).');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
