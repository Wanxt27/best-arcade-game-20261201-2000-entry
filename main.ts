// NEON COMET — Arcade Rush: the entry program.
//
// It hands the game in: it copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json there,
// built by the kit's buildDossier from vendor/makefun-game.ts.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR set to a scratch
// directory; inside the grader /output is the target. The program
// never deletes the output directory itself — it only clears the three
// entries it owns (game/, screenshots/, dossier.json) before refilling
// them, so two runs over the same directory write the same bytes.

import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(
  process.env.MAKEFUN_OUTPUT_DIR ?? '/output',
);

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOwnedEntries(dir: string): void {
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const target = join(dir, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): void {
  cpSync(from, to, { recursive: true, dereference: false });
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

// Count every file under a directory, recursively, for the run log.
function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    total += entry.isDirectory() ? countFiles(full) : 1;
  }
  return total;
}

mkdirSync(outputDir, { recursive: true });
clearOwnedEntries(outputDir);
copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

const gameFiles = countFiles(join(outputDir, 'game'));
const shotFiles = readdirSync(join(outputDir, 'screenshots')).filter(
  (name) => statSync(join(outputDir, 'screenshots', name)).isFile(),
).length;
console.log(`output: ${outputDir}`);
console.log(`game files: ${gameFiles}, screenshots: ${shotFiles}`);
console.log(`dossier.json: ${dossier.length} bytes sha256 ${sha256Hex(dossier)}`);
