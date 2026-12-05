// Builds the judge's own view of the entry and nothing else: the contact sheet, as RULES.txt
// describes it — the cover fitted inside 768 by 480, the other three in a row beneath, each
// in a smaller cell, never enlarged. This is the size the first criterion is decided at, so
// every screenshot is checked here before it is exported, not at 1280.
//
//   node tools/sheet.mjs            reads screenshots/ if it has images, else tools/captures/

import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const shots = resolve(here, '..', 'screenshots');
const captures = resolve(here, 'captures');
const COVER = { w: 768, h: 480 };
const ROW = 3;

function imagesIn(dir) {
  try {
    return readdirSync(dir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort();
  } catch { return []; }
}

const dir = imagesIn(shots).length > 0 ? shots : captures;
const names = imagesIn(dir);
if (names.length === 0) throw new Error(`no images in ${dir}`);

const cellW = Math.floor(COVER.w / ROW);
const cellH = Math.round(cellW * 0.625);
const page = { w: COVER.w, h: COVER.h + 10 + cellH };

const cells = names.slice(1, 1 + ROW).map((name, i) => ({
  src: join(dir, name), x: i * cellW, y: COVER.h + 10, w: cellW - 6, h: cellH,
}));

const html = `<!doctype html><meta charset="utf-8"><style>
 html,body{margin:0;background:#58504a}
 .page{position:relative;width:${page.w}px;height:${page.h}px;background:#58504a}
 img{position:absolute;object-fit:contain;background:#000}
 .cap{position:absolute;font:700 10px/1 -apple-system,sans-serif;color:#fff;opacity:.8}
</style><div class="page">
 <img src="file://${join(dir, names[0])}" style="left:0;top:0;width:${COVER.w}px;height:${COVER.h}px">
 ${cells.map((c) => `<img src="file://${c.src}" style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px">`).join('\n')}
</div>`;

const tmp = join(here, 'captures', '_sheet.html');
writeFileSync(tmp, html);

const browser = ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Chromium.app/Contents/MacOS/Chromium', 'Brave Browser.app/Contents/MacOS/Brave Browser']
  .map((rest) => join('/Applications', rest))
  .find((path) => { try { return statSync(path).isFile(); } catch { return false; } });
if (browser === undefined) throw new Error('no headless Chrome on this machine');
const out = join(here, 'captures', 'contact-sheet.png');
await new Promise((done, fail) => {
  const child = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--allow-file-access-from-files', '--virtual-time-budget=1500',
    `--window-size=${page.w},${page.h}`, `--screenshot=${out}`, `file://${tmp}`], { stdio: 'ignore' });
  child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`chrome exited ${code}`))));
});
console.log(`sheet (${page.w}x${page.h}, cover ${COVER.w}x${COVER.h}, cells ${cellW - 6}x${cellH}) -> ${out}`);
console.log(`order: ${names.slice(0, 4).join('  ')}`);
