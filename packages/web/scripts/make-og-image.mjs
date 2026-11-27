// One-off generator for the social-card image (public/og-image.png, 1200x630).
// The site is a static export, so the card is a committed PNG, not a runtime ImageResponse.
// Re-run after changing the wording or the theme colours: node scripts/make-og-image.mjs
// Uses the Playwright Chromium already installed for e2e; fonts come from node_modules.
/* global console, document */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
// Inlined as data: URLs (setContent pages cannot load file: URLs).
const font = (p) =>
  `data:font/woff2;base64,${readFileSync(join(web, 'node_modules', p)).toString('base64')}`;
const lora = font('@fontsource-variable/lora/files/lora-latin-wght-normal.woff2');
const geist = font('geist/dist/fonts/geist-sans/Geist-Variable.woff2');
const out = join(web, 'public', 'og-image.png');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Lora; src: url(${lora}) format('woff2'); font-weight: 400 700; }
@font-face { font-family: Geist; src: url(${geist}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; width: 1200px; height: 630px; }
body { background: #f8f9f6; color: #29352f; font-family: Geist, sans-serif; display: flex;
  flex-direction: column; justify-content: space-between; padding: 72px 80px; box-sizing: border-box;
  border-top: 16px solid #34644e; }
.brand { display: flex; align-items: center; gap: 20px; font-family: Lora, serif; font-size: 44px;
  font-weight: 600; color: #34644e; }
h1 { font-family: Lora, serif; font-size: 68px; line-height: 1.12; font-weight: 600; margin: 0; }
p { font-size: 30px; line-height: 1.4; color: #596059; margin: 0; }
</style></head><body>
<div class="brand"><svg width="64" height="64" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#34644e"/><path d="M16 5 27 16 16 27 5 16Z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="#fff"/></svg>Jyotir</div>
<h1>Free Vedic birth chart (Kundli)<br>and Guna Milan matching</h1>
<p>Lahiri sidereal · North and South Indian charts · Vimshottari dasha<br>Computed in your browser; nothing is uploaded.</p>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log(`make-og-image: wrote ${out}`);
