// Ember Deck hand-in program.
// Copies the playable game and its screenshots into the output folder,
// then asks the vendored library to summarise them into dossier.json.
// Locally, MAKEFUN_OUTPUT_DIR picks the destination; in grading it is /output.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function handIn(): void {
  mkdirSync(destination, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    cpSync(join(here, folder), join(destination, folder), { recursive: true });
  }
  const dossier = buildDossier(here, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`Ember Deck handed in to ${destination}`);
}

handIn();
