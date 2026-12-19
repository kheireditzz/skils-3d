import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST_DIR = path.resolve('dist');
const OUT_DIR = path.resolve('out_render');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const STILLS_DIR = path.join(OUT_DIR, 'stills');
const FPS = Number(process.env.RENDER_FPS || 30);
// Render at crisp 720x1280 for blazing SwiftShader CPU speed (FFmpeg upscales cleanly to 1080x1920 Lanczos)
const WIDTH = Number(process.env.RENDER_W || 720);
const HEIGHT = Number(process.env.RENDER_H || 1280);

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(STILLS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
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
console.log('Static server listening on http://127.0.0.1:4177');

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
    duration: window.__SKILS3D__?.duration || 14,
    w: c.width,
    h: c.height,
    glErr: gl?.getError?.(),
    gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
  };
});
console.log('Renderer probe:', JSON.stringify(info));

// Render 4 high-res QA stills first
const STILLS = [
  ['shot1_garasi_golden.png', 1.4],
  ['shot2_evidence_ui.png', 5.2],
  ['shot3_toren_backyard.png', 8.8],
  ['shot4_kantin_arisan.png', 12.2],
];
for (const [name, t] of STILLS) {
  await page.evaluate((sec) => {
    window.__SKILS3D__.renderAt(sec, true);
  }, t);
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(STILLS_DIR, name), type: 'png' });
  console.log('Saved still:', name, '@', t, 's');
}

// Render full deterministic timeline
const totalFrames = Math.round(info.duration * FPS);
console.log(`Rendering ${totalFrames} frames @ ${FPS} fps (${WIDTH}x${HEIGHT})...`);
const t0 = Date.now();
for (let f = 0; f < totalFrames; f++) {
  const sec = f / FPS;
  await page.evaluate((s) => {
    window.__SKILS3D__.renderAt(s, true);
  }, sec);
  const outName = path.join(FRAMES_DIR, `frame_${String(f).padStart(5, '0')}.jpg`);
  await page.screenshot({ path: outName, type: 'jpeg', quality: 93 });
  if (f % 30 === 0 || f === totalFrames - 1) {
    const dt = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  frame ${f + 1}/${totalFrames} (${dt}s)`);
  }
}

await browser.close();
server.close();
console.log('DONE rendering frames.');
