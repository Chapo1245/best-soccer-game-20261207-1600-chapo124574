// main.ts — hands the game in: copies game/ and screenshots/ from this
// repository to the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library only.
// Deterministic: two runs write byte-identical output. It never deletes the
// output directory — it only adds and overwrites its own files.
import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO = dirname(fileURLToPath(import.meta.url));
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Copy a directory tree in sorted order so the copy is deterministic.
function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  const entries = readdirSync(src).sort();
  for (const name of entries) {
    const from = join(src, name);
    const to = join(dst, name);
    const st = statSync(from);
    if (st.isDirectory()) copyTree(from, to);
    else if (st.isFile()) cpSync(from, to);
  }
}

copyTree(join(REPO, 'game'), join(OUT, 'game'));
copyTree(join(REPO, 'screenshots'), join(OUT, 'screenshots'));
const dossier = buildDossier(OUT, CAPS);
writeFileSync(join(OUT, 'dossier.json'), dossier);
