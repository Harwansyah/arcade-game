// NOVA SALVAGE — the hand-in program for the make.fun "best arcade game"
// bounty (Node 22, standard library only).
//
// The game itself is plain static files in game/ beside this file: open
// game/index.html in a desktop browser and it plays offline, no build step,
// no network request. This program's only job is to hand those files in: it
// copies game/ and screenshots/ into the output directory the grader reads
// (/output, or MAKEFUN_OUTPUT_DIR when run locally) and writes
// output/dossier.json there with the vendored make.fun library, which is the
// summary the judge reads.
//
// Run it locally like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it locally like this:
//   node serve.ts        (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

function checkTree() {
  // A short pre-flight list of the problems buildDossier would refuse on,
  // so a local run names them all instead of stopping at the first.
  const problems = [];
  const gameDir = join(root, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images (needs 3 or 4)`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name} has a name the gate rejects`);
      }
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const problems = checkTree();
if (problems.length > 0) {
  fail(`entry is not ready:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
} else {
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    console.log(`main.ts: wrote ${join(outDir, 'dossier.json')}`);
  } catch (err) {
    if (err instanceof DossierError) {
      fail(`no dossier.json written: ${err.message}`);
    } else {
      throw err;
    }
  }
}
