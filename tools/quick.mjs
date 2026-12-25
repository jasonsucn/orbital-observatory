// Quick QA screenshot / stats helper for ORBITAL.
// Usage: node tools/quick.mjs [name] [act] [viewport: desktop|mobile] [extra query]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'docs', 'shots'); mkdirSync(shots, { recursive: true });
const name = process.argv[2] || 'hero';
const act = Number(process.argv[3] ?? 0);
const mode = process.argv[4] || 'desktop';
const extra = process.argv[5] || '';
const base = process.env.ORBITAL_URL || 'http://127.0.0.1:5595/';
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const mobile = mode === 'mobile';
const [vw, vh] = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : (mobile ? [390, 844] : [1440, 900]);
const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
await page.goto(base + '?quality=high' + (extra ? '&' + extra : ''), { waitUntil: 'load' });
await page.waitForTimeout(2800);
if (act > 0) {
  const top = await page.evaluate((i) => document.querySelectorAll('.act')[i].offsetTop, act);
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await page.waitForTimeout(2200);
}
if (process.env.MOVE) { const [x, y] = process.env.MOVE.split(',').map(Number); await page.mouse.move(x, y); await page.waitForTimeout(500); }
if (process.env.CLICK) { const [x, y] = process.env.CLICK.split(',').map(Number); await page.mouse.click(x, y); await page.waitForTimeout(900); }
await page.screenshot({ path: join(shots, name + '.png'), fullPage: false });
console.log(JSON.stringify(await page.evaluate(() => window.__ORBITAL__ && window.__ORBITAL__.stats()), null, 2));
console.log('ERRORS:', errs.length ? errs.join(' | ') : 'none');
await browser.close();
