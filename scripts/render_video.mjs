import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const DIST_DIR = path.resolve('dist');
const OUT_DIR = path.resolve('out_render');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const STILLS_DIR = path.join(OUT_DIR, 'stills');
const FPS = Number(process.env.RENDER_FPS || 24);
const WIDTH = Number(process.env.RENDER_W || 720);
const HEIGHT = Number(process.env.RENDER_H || 1280);
const CHUNK_IDX = Number(process.env.CHUNK_IDX ?? 0);
const CHUNK_TOTAL = Number(process.env.CHUNK_TOTAL ?? 1);
const CAPTURE_STILLS = process.env.CAPTURE_STILLS !== '0' && CHUNK_IDX === 0;

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(STILLS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.ttf': 'font/ttf',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(4177, '127.0.0.1', r));
console.log(`Static server listening on http://127.0.0.1:4177 (chunk ${CHUNK_IDX + 1}/${CHUNK_TOTAL})`);

const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});

const page = await browser.newPage({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1,
});

page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('[PAGE ERROR]', msg.text());
});
page.on('pageerror', (err) => console.error('[PAGE EXCEPTION]', err.message));

await page.goto('http://127.0.0.1:4177/', { waitUntil: 'networkidle' });
await page.evaluate(() => {
  document.body.classList.add('render-mode');
  window.dispatchEvent(new Event('resize'));
});
await page.waitForTimeout(800);

const info = await page.evaluate(() => {
  const c = document.getElementById('gl-canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  return {
    duration: window.__SKILS3D__?.duration || 120,
    beats: window.__SKILS3D__?.beats || [],
    w: c.width,
    h: c.height,
    gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
  };
});
console.log('Renderer probe:', JSON.stringify({ duration: info.duration, beats: info.beats.length, w: info.w, h: info.h, gpu: info.gpu }));

// Capture 1 mid-shot QA still for EVERY beat (Per-Scene Expression Audit!)
if (CAPTURE_STILLS && info.beats.length > 0) {
  for (const b of info.beats) {
    const mid = (b.t0 + b.t1) * 0.5;
    await page.evaluate((sec) => window.__SKILS3D__.renderAt(sec, true), mid);
    await page.waitForTimeout(80);
    const outPng = path.join(STILLS_DIR, `beat${String(b.id).padStart(2, '0')}.png`);
    await page.screenshot({ path: outPng, type: 'png' });
    console.log(`Saved QA still beat${String(b.id).padStart(2, '0')}.png @ ${mid.toFixed(2)}s`);
  }
}

const totalFrames = Math.round(info.duration * FPS);
const perChunk = Math.ceil(totalFrames / CHUNK_TOTAL);
const startF = CHUNK_IDX * perChunk;
const endF = Math.min(totalFrames, startF + perChunk);

console.log(`Chunk ${CHUNK_IDX}: rendering frames ${startF}..${endF - 1} / ${totalFrames} @ ${FPS} fps (${WIDTH}x${HEIGHT})...`);
const t0 = Date.now();
for (let f = startF; f < endF; f++) {
  const sec = f / FPS;
  await page.evaluate((s) => window.__SKILS3D__.renderAt(s, true), sec);
  const localIdx = f - startF;
  const outName = path.join(FRAMES_DIR, `frame_${String(localIdx).padStart(5, '0')}.jpg`);
  await page.screenshot({ path: outName, type: 'jpeg', quality: 92 });
  if (localIdx % 60 === 0 || f === endF - 1) {
    const dt = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  [chunk ${CHUNK_IDX}] frame ${localIdx + 1}/${endF - startF} (${dt}s)`);
  }
}

await browser.close();
server.close();

// Encode intermediate crisp chunk MP4 (upscaled to 1080x1920 Lanczos) for ultra-fast merge!
const chunkMp4 = path.join(OUT_DIR, `chunk_${CHUNK_IDX}.mp4`);
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'warning',
  '-framerate', String(FPS),
  '-i', path.join(FRAMES_DIR, 'frame_%05d.jpg'),
  '-vf', 'scale=1080:1920:flags=lanczos',
  '-c:v', 'libx264', '-crf', '15', '-preset', 'fast', '-pix_fmt', 'yuv420p',
  chunkMp4,
], { stdio: 'inherit' });
console.log(`DONE chunk_${CHUNK_IDX}.mp4`);
