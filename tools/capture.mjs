// Photographs the staged scenes. It serves game/ the way a static host would, opens each
// scene's URL in headless Chrome at exactly the canvas's own 1280x800, and saves the frame.
// Nothing is drawn here: every pixel is the shipped game's own render, staged by src/shots.js.
//
//   node tools/capture.mjs [scene ...]     default: cover deep quay over
//
// Not part of the entry: it lives outside game/ and never reaches the judge.

import { createReadStream, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '..', 'game');
const outDir = resolve(here, 'captures');
const SEED = Number(process.env.SEED ?? 11);
const scenes = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['cover', 'surface', 'quay', 'over'];

/** Content types, keyed by extension without its dot: enough for a game of static files. */
const TYPES = new Map(Object.entries({
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
}));

/** The type for a path, or a byte stream when the extension is not one we serve. */
function typeFor(path) {
  return TYPES.get(extname(path).slice(1).toLowerCase()) ?? 'application/octet-stream';
}

/** Where a headless Chrome lives, in the order this looks for one. */
const BROWSER_PATHS = [
  ['/Applications', 'Google Chrome.app/Contents/MacOS/Google Chrome'],
  ['/Applications', 'Chromium.app/Contents/MacOS/Chromium'],
  ['/Applications', 'Brave Browser.app/Contents/MacOS/Brave Browser'],
  ['/usr/bin', 'google-chrome'],
  ['/usr/bin', 'chromium'],
].map(([dir, rest]) => join(dir, rest));

/** The first browser on this machine that exists. */
function findBrowser() {
  const found = BROWSER_PATHS.find((path) => {
    try { return statSync(path).isFile(); } catch { return false; }
  });
  if (found === undefined) throw new Error('no headless Chrome on this machine');
  return found;
}

/** Serve game/ on `port`, refusing anything outside it. */
function serve(port) {
  return new Promise((ready) => {
    const server = createServer((request, response) => {
      let pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = resolve(join(root, normalize(pathname)));
      if (file !== root && !file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
      try {
        const size = statSync(file).size;
        response.writeHead(200, { 'content-type': typeFor(file), 'content-length': size, 'cache-control': 'no-store' });
        createReadStream(file).pipe(response);
      } catch { response.writeHead(404).end(); }
    });
    server.listen(port, '127.0.0.1', () => ready(server));
  });
}

/** One scene, photographed at the canvas's own size. */
function shoot(browser, url, out) {
  return new Promise((done, fail) => {
    const child = spawn(browser, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--default-background-color=00000000', '--virtual-time-budget=2500',
      '--window-size=1280,800', `--screenshot=${out}`, url,
    ], { stdio: 'ignore' });
    child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`chrome exited ${code}`))));
    child.on('error', fail);
  });
}

const port = 8711 + (process.pid % 97);
const server = await serve(port);
mkdirSync(outDir, { recursive: true });
const browser = findBrowser();
for (const scene of scenes) {
  const out = join(outDir, `${scene}.png`);
  await shoot(browser, `http://127.0.0.1:${port}/?shot=${scene}&seed=${SEED}`, out);
  console.log(`${scene.padEnd(6)} -> ${out} (${statSync(out).size} bytes)`);
}
server.close();
