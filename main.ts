// Harbor Lights Pinball — hand-in program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: same input files, same output bytes, every time.
// It also verifies its own output before finishing: game/index.html and
// dossier.json must be present, and at least one screenshot must be there.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (from the kit's RULES.txt): only text_max_bytes
// shapes the dossier's bytes; the others refuse an entry the scorer would
// refuse (more than 4 screenshots or one over 256 KiB; more than 993 files
// in game/ or 48 MiB of game files in all).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) n += countFiles(path);
    else if (entry.isFile()) n += 1;
  }
  return n;
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; say plainly what it refused
    // so a local run (above) shows it before anything is submitted.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error(
      `main.ts: caps are ${DOSSIER_MAX_IMAGES} screenshots of at most ${DOSSIER_MAX_BYTES} bytes each, ` +
        `game/ at most 993 files and 48 MiB in all; check the files above against them.`,
    );
    process.exitCode = 1;
    return;
  }
  // Verify the output before finishing: the page, the dossier and the shots.
  const gameFiles = countFiles(join(out, 'game'));
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  if (!existsSync(join(out, 'game', 'index.html'))) {
    console.error('main.ts: output is missing game/index.html');
    process.exitCode = 1;
    return;
  }
  if (shots.length === 0) {
    console.error('main.ts: output holds no screenshots');
    process.exitCode = 1;
    return;
  }
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  console.log(
    `main.ts: wrote ${out}/game (${gameFiles} files), ${out}/screenshots (${shots.length} images) ` +
      `and ${out}/dossier.json (${dossierBytes} bytes)`,
  );
}

handIn();
