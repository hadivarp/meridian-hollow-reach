// The local judge proxy's eyes. It puts two covers side by side at exactly the size the
// bounty's contact sheet gives the cover — 768 by 480 — labelled Entry A and Entry B, so a
// pairing can be read the way the judge reads one, and read again with the sides swapped.
//
//   node tools/pair.mjs <left.png> <right.png> <out.png> [leftLabel] [rightLabel]
//
// Not part of the entry: it lives outside game/ and never reaches the judge.

import { statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const [left, right, out, leftLabel = 'Entry A', rightLabel = 'Entry B'] = process.argv.slice(2);
if (out === undefined) throw new Error('usage: pair.mjs <left> <right> <out> [leftLabel] [rightLabel]');

/** The cover's own cell in the bounty's contact sheet. */
const CELL = { w: 768, h: 480 };
const GUTTER = 14;
const BAR = 26;
const page = { w: CELL.w * 2 + GUTTER * 3, h: CELL.h + BAR + GUTTER * 2 };

const side = (x, label, src) => `
 <div class="lab" style="left:${x}px;top:${GUTTER}px;width:${CELL.w}px">${label}</div>
 <img src="file://${resolve(src)}" style="left:${x}px;top:${GUTTER + BAR}px;width:${CELL.w}px;height:${CELL.h}px">`;

const html = `<!doctype html><meta charset="utf-8"><style>
 html,body{margin:0;background:#3a3631}
 .page{position:relative;width:${page.w}px;height:${page.h}px}
 img{position:absolute;object-fit:contain;background:#000}
 .lab{position:absolute;font:700 17px/26px -apple-system,Helvetica,sans-serif;color:#fff;text-align:center;letter-spacing:2px}
</style><div class="page">
${side(GUTTER, leftLabel, left)}
${side(GUTTER * 2 + CELL.w, rightLabel, right)}
</div>`;

const tmp = join(here, 'captures', '_pair.html');
writeFileSync(tmp, html);

const browser = ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Chromium.app/Contents/MacOS/Chromium', 'Brave Browser.app/Contents/MacOS/Brave Browser']
  .map((rest) => join('/Applications', rest))
  .find((path) => { try { return statSync(path).isFile(); } catch { return false; } });
if (browser === undefined) throw new Error('no headless Chrome on this machine');

await new Promise((done, fail) => {
  const child = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--allow-file-access-from-files', '--virtual-time-budget=1200',
    `--window-size=${page.w},${page.h}`, `--screenshot=${resolve(out)}`, `file://${tmp}`], { stdio: 'ignore' });
  child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`chrome exited ${code}`))));
});
console.log(`${leftLabel} | ${rightLabel}  ->  ${out}`);
