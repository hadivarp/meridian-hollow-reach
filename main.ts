// The program the grader runs. It has one job: put the entry where the scorer looks for it.
//
// Everything the judge is shown comes out of this: game/ copied whole, the four screenshots
// copied in name order (the first is the cover), and dossier.json, the summary the scorer
// builds from both. The game itself is static files under game/ and never runs here — this
// hands it in, nothing more.
//
//   node serve.ts                              play it at http://localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts    build the dossier as the grader does
//
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output. The grader runs
// this twice and the two runs must write the same bytes, so nothing here reads a clock, a
// random number or anything outside this directory.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entry = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The scorer's own caps, from the bounty's gate. Only text_max_bytes shapes what is written;
 * the rest make this program refuse here whatever the grader would refuse there, so a mistake
 * is found on this machine and not in a submission.
 */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });
cpSync(join(entry, 'game'), join(output, 'game'), { recursive: true });
mkdirSync(join(output, 'screenshots'), { recursive: true });
if (existsSync(join(entry, 'screenshots'))) {
  cpSync(join(entry, 'screenshots'), join(output, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, CAPS));
  report();
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`dossier refused: ${error.message}`);
  console.error(survey().join('\n'));
  process.exitCode = 1;
}

/** What was handed in, so a local run says plainly what the judge will be given. */
function report(): void {
  const lines = survey();
  console.log(lines.join('\n'));
}

/**
 * The entry as it stands: every file under game/ with its bytes, the screenshots in the order
 * the dossier takes them, and how much of the text cap the sources leave. buildDossier stops
 * at its first refusal, so this is here to show the whole picture either way.
 */
function survey(): string[] {
  const lines: string[] = [];
  const gameDir = join(output, 'game');
  let files = 0;
  let bytes = 0;
  let longestPath = 0;
  const walk = (relative: string): void => {
    for (const item of readdirSync(relative === '' ? gameDir : join(gameDir, relative), { withFileTypes: true })) {
      const path = relative === '' ? item.name : `${relative}/${item.name}`;
      if (item.isDirectory()) { walk(path); continue; }
      files += 1;
      bytes += statSync(join(gameDir, path)).size;
      longestPath = Math.max(longestPath, Buffer.byteLength(path));
    }
  };
  walk('');
  lines.push(`game/      ${files} files, ${bytes.toLocaleString('en-US')} bytes, longest path ${longestPath} bytes`);
  if (files > CAPS.game_max_files!) lines.push(`  OVER the ${CAPS.game_max_files} file cap`);
  if (bytes > CAPS.game_max_bytes!) lines.push(`  OVER the ${CAPS.game_max_bytes} byte cap`);
  if (longestPath > CAPS.game_path_max_bytes!) lines.push(`  a path is OVER the ${CAPS.game_path_max_bytes} byte cap`);

  const shotDir = join(output, 'screenshots');
  const shots = existsSync(shotDir) ? readdirSync(shotDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort() : [];
  lines.push(`screenshots/ ${shots.length} (the cover is ${shots[0] ?? 'missing'})`);
  for (const name of shots) {
    const size = statSync(join(shotDir, name)).size;
    const over = size > CAPS.screenshots!.max_bytes ? '  OVER the 256 KiB cap' : '';
    lines.push(`  ${name.padEnd(34)} ${size.toLocaleString('en-US').padStart(9)} bytes${over}`);
  }
  if (shots.length < 3) lines.push('  FEWER than the 3 screenshots an entry hands in');
  if (shots.length > CAPS.screenshots!.max) lines.push(`  MORE than the ${CAPS.screenshots!.max} an entry may hand in`);

  const dossier = join(output, 'dossier.json');
  if (existsSync(dossier)) {
    const written = statSync(dossier).size;
    lines.push(`dossier.json ${written.toLocaleString('en-US')} bytes, text cap ${CAPS.text_max_bytes.toLocaleString('en-US')}`);
  }
  return lines;
}
