// Final curated screenshots for ORBITAL (desktop + mobile).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const shots = join(root, 'docs', 'shots'); mkdirSync(shots, { recursive: true });
const BASE = 'http://127.0.0.1:5595/?quality=high';
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const hideCursor = (page) => page.evaluate(() => { document.documentElement.classList.remove('has-cursor'); const c = document.querySelector('#cursor'); if (c) { c.classList.remove('is-on'); c.style.opacity = '0'; } if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
const shot = async (page, name) => { await hideCursor(page); await page.waitForTimeout(180); await page.screenshot({ path: join(shots, name), fullPage: false }); console.log('shot', name); };

// ── desktop ──
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(3200);
  await shot(page, 'final-01-hero.png');
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(1)); await page.waitForTimeout(1700);
  await shot(page, 'final-02-atlas.png');
  await page.click('.domain[data-domain="product"]'); await page.waitForTimeout(550); await page.click('#dosNext'); await page.waitForTimeout(480); await page.mouse.move(720, 130); await page.waitForTimeout(220);
  await shot(page, 'final-02b-atlas-product.png');
  await page.click('.domain[data-domain="all"]'); await page.waitForTimeout(200);
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(2)); await page.waitForTimeout(1700);
  await shot(page, 'final-03-deck-sense.png');
  await page.click('#tab-reason'); await page.waitForTimeout(700);
  await page.click('.ask-chip[data-ask*="revenue"]'); await page.waitForTimeout(1100);
  await page.mouse.move(720, 130); await page.waitForTimeout(250);
  await shot(page, 'final-04-deck-reason.png');
  await page.click('#tab-act'); await page.waitForTimeout(700);
  await page.click('.playbook[data-playbook="0"]'); await page.waitForTimeout(250);
  await page.click('#runPlaybook'); await page.waitForTimeout(3450);
  await page.mouse.move(720, 130); await page.waitForTimeout(250);
  await shot(page, 'final-05-deck-act.png');
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(3)); await page.waitForTimeout(2300);
  await shot(page, 'final-06-scale.png');
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(4)); await page.waitForTimeout(1800);
  await shot(page, 'final-07-access.png');
  await page.fill('#accessEmail', 'ada@lovelace.dev'); await page.click('#accessSubmit'); await page.waitForTimeout(1150);
  await page.mouse.move(720, 130); await page.waitForTimeout(120);
  await shot(page, 'final-08-access-success.png');
  console.log('desktop errors:', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
}
// ── mobile ──
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(2900);
  await shot(page, 'final-m-hero.png');
  await page.click('#menuBtn'); await page.waitForTimeout(480);
  await shot(page, 'final-m-menu.png');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(1)); await page.waitForTimeout(1300);
  await shot(page, 'final-m-atlas-top.png');
  await page.evaluate(() => { const a = document.querySelector('#atlas'); window.scrollTo(0, window.scrollY + a.getBoundingClientRect().top - 90); }); await page.waitForTimeout(750);
  await shot(page, 'final-m-atlas-stage.png');
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(2)); await page.waitForTimeout(1200);
  await page.evaluate(() => { const p = document.querySelector('#instrumentBox'); window.scrollTo(0, window.scrollY + p.getBoundingClientRect().top - 70); }); await page.waitForTimeout(750);
  await shot(page, 'final-m-deck-sense.png');
  await page.click('#tab-reason'); await page.waitForTimeout(700);
  await page.click('.ask-chip[data-ask*="risk"]'); await page.waitForTimeout(1250);
  await shot(page, 'final-m-deck-reason.png');
  await page.click('#tab-act'); await page.waitForTimeout(750);
  await page.click('.playbook[data-playbook="1"]'); await page.waitForTimeout(200);
  await page.click('#runPlaybook'); await page.waitForTimeout(3450);
  await shot(page, 'final-m-deck-act.png');
  await page.locator('.stat[data-stat="1"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(1400);
  await page.click('.stat[data-stat="1"]'); await page.waitForTimeout(650);
  await shot(page, 'final-m-scale.png');
  await page.locator('#accessEmail').scrollIntoViewIfNeeded(); await page.waitForTimeout(750);
  await shot(page, 'final-m-access.png');
  await page.fill('#accessEmail', 'ada@lovelace.dev'); await page.click('#accessSubmit'); await page.waitForTimeout(1250);
  await page.locator('#accessSuccess').scrollIntoViewIfNeeded(); await page.waitForTimeout(350);
  await shot(page, 'final-m-access-success.png');
  console.log('mobile errors:', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
}
await browser.close();
