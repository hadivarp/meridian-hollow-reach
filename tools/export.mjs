// Exports the captures into screenshots/ as JPEGs that pass the bounty's gate: 3 or 4 images,
// long side at most 1280, short side at least 480, each at most 256 KiB. It steps the JPEG
// quality down until a file fits, and refuses to write one that cannot.
//
//   node tools/export.mjs

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const captures = join(here, 'captures');
const out = resolve(here, '..', 'screenshots');
/** The cap is 256 KiB; this leaves room so a re-encode never creeps over it. */
const MAX_BYTES = 246000;
const LONG_SIDE = 1280;
const SHORT_SIDE = 480;

const NAMES = {
  '1-chart.png': '1-the-hollow-reach.jpg',
  '2-rover.png': '2-rover-down-on-wren-light.jpg',
  '3-quay.png': '3-candle-quay.jpg',
  '4-over.png': '4-the-commission-is-over.jpg',
};

mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) rmSync(join(out, name));

const sources = readdirSync(captures).filter((n) => NAMES[n] !== undefined).sort();
if (sources.length < 3) throw new Error(`need 3 or 4 captures, found ${sources.length}`);

for (const source of sources) {
  const target = join(out, NAMES[source]);
  let quality = 92;
  let size = Infinity;
  while (quality >= 40) {
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), join(captures, source), '--out', target], { stdio: 'ignore' });
    size = statSync(target).size;
    if (size <= MAX_BYTES) break;
    quality -= 4;
  }
  const dims = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', target], { encoding: 'utf8' });
  const w = Number(/pixelWidth: (\d+)/.exec(dims)[1]);
  const h = Number(/pixelHeight: (\d+)/.exec(dims)[1]);
  const long = Math.max(w, h);
  const short = Math.min(w, h);
  const bad = [];
  if (size > MAX_BYTES) bad.push(`${size} bytes over ${MAX_BYTES}`);
  if (long > LONG_SIDE) bad.push(`long side ${long} over ${LONG_SIDE}`);
  if (short < SHORT_SIDE) bad.push(`short side ${short} under ${SHORT_SIDE}`);
  console.log(`${NAMES[source].padEnd(32)} ${String(size).padStart(7)} bytes  ${w}x${h}  q=${quality}  ${bad.length === 0 ? 'ok' : `REFUSED: ${bad.join('; ')}`}`);
  if (bad.length > 0) process.exitCode = 1;
}
