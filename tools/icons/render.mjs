// Rendert die PWA-Icons aus tools/icons/icon.svg: node tools/icons/render.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const svg = readFileSync(new URL('./icon.svg', import.meta.url), 'utf8');
const b = await chromium.launch();
const p = await b.newPage({ deviceScaleFactor: 1 });
for (const [name, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-512-maskable.png', 512, 0.12], ['apple-touch-icon.png', 180, 0]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<body style="margin:0;background:#1f2a36"><div style="width:${size}px;height:${size}px;display:grid;place-items:center"><div style="width:${size * (1 - 2 * pad)}px;height:${size * (1 - 2 * pad)}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body>`);
  await p.screenshot({ path: `public/${name}` });
}
await b.close();
