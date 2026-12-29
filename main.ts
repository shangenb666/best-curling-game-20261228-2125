// "The Broom Decides Who Sleeps in the House" — a complete top-down curling
// game (Node 22, standard library only). The game itself is this directory's
// game/ folder: plain static files a desktop browser loads offline, no
// library and no network request. This program hands it in: it copies game/
// and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, using the vendored
// make.fun library in vendor/makefun-game.ts (copied from the kit unchanged).
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game: you throw RED stones against a Yellow skip over 4 ends of 6
// stones each. Aim with mouse or arrow keys, set the handle (curl) with
// Q/E, hold SPACE or the mouse to charge delivery weight and release to
// throw, then hold again while the stone runs to sweep it farther and
// straighter. Stones curl harder as they slow, collide near-elastically,
// and are removed past the back line, off the sheet, or short of the hog
// line. Only the closest stone's team scores; the hammer (last stone)
// passes to the team that did not score, and a blank end keeps it.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 entries in game/, 48 MiB of game
// files, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes) to ${out} — game/, screenshots/ and dossier ready`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from you, so a local run is where you
  // read this refusal before submitting.
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
