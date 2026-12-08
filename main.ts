// Liga Kampung — the entrypoint: hands the game in.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with buildDossier from the
// kit's vendor/makefun-game.ts. Node 22, standard library only, no
// network, no build step: `node main.ts` with MAKEFUN_OUTPUT_DIR set
// (or /output when it is not) writes the whole entry, twice the same.

import { copyFileSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in, wherever the
// grader checks the repository out.
const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));

// The grader writes to /output; outside it MAKEFUN_OUTPUT_DIR stands in.
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Copy one directory tree, plain files and directories only, in a fixed
// order so the two grader runs write the same bytes.
function copyTree(fromDir: string, toDir: string): number {
  let copied = 0;
  mkdirSync(toDir, { recursive: true });
  const entries = readdirSync(fromDir, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(fromDir, entry.name);
    const to = join(toDir, entry.name);
    const st = lstatSync(from);
    if (st.isSymbolicLink()) throw new Error(`${from}: a symbolic link (game/ holds plain files only)`);
    if (entry.isDirectory()) {
      copied += copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
      copied++;
    } else {
      throw new Error(`${from}: not a plain file or directory`);
    }
  }
  return copied;
}

function handIn(): void {
  // The grader's /output is a mount point this program may not remove,
  // rename or chmod (rmSync on it fails EPERM and the run exits 1):
  // clear only the entries inside it, never the directory itself.
  // It starts empty there; this only keeps local runs identical.
  mkdirSync(OUT_DIR, { recursive: true });
  for (const name of readdirSync(OUT_DIR)) {
    rmSync(join(OUT_DIR, name), { recursive: true, force: true });
  }
  const gameFiles = copyTree(join(REPO_ROOT, 'game'), join(OUT_DIR, 'game'));
  const shotFiles = copyTree(join(REPO_ROOT, 'screenshots'), join(OUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
  console.log(`liga-kampung: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes -> ${OUT_DIR}`);
}

handIn();
