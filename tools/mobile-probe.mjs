// Mobile layout probe: widths, overflows, tap target sizes, screenshots.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'docs', 'shots'); mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const sizes = [[390, 844], [375, 667], [360, 640], [768, 1024]];
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('http://127.0.0.1:5595/?quality=high', { waitUntil: 'load' }); await page.waitForTimeout(2300);
  console.log(`\n===== ${w}×${h} =====`);
  const info = await page.evaluate(() => {
    const vw = innerWidth, out = { vw, docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, scrollH: document.documentElement.scrollHeight, acts: [] };
    document.querySelectorAll('.act').forEach((act) => { const r = act.getBoundingClientRect(); const sy = scrollY; out.acts.push({ id: act.id, top: Math.round(r.top + sy), h: Math.round(r.height), scrollW: act.scrollWidth, clientW: act.clientWidth }); });
    const bad = [];
    for (const el of document.querySelectorAll('h1,h2,h3,p,a,button,input,span,b,em,small,.dossier,.instrument__panel,.sense__scope,.scale__metrics,.footer,.flow,.reason__answer,.success__text')) {
      const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue; if (getComputedStyle(el).visibility === 'hidden') continue; const cs = getComputedStyle(el); if (cs.display === 'none') continue;
      if (r.right > vw + 1.5 || r.left < -1.5) {
        if (el.closest('.atlas__domains') && el.closest('.atlas__domains').scrollWidth > el.closest('.atlas__domains').clientWidth) continue;
        if (el.closest('.hero__title')) continue;
        bad.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 40), id: el.id, l: Math.round(r.left), r: Math.round(r.right), text: (el.textContent || '').trim().slice(0, 28) });
      }
    }
    out.overflowEls = bad.slice(0, 24);
    const tappables = Array.from(document.querySelectorAll('button, a.btn-access, .domain, .ask-chip, .playbook, .deck-tab, .deck-action, .explore, .menu-btn, .sound-btn, .nav__link, .dossier__next, .success__reset, .footer__col a'));
    out.smallTargets = [];
    for (const el of tappables) { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; if (el.offsetParent === null) continue; if (r.height < 38 || r.width < 30) out.smallTargets.push({ cls: (el.className || '').toString().slice(0, 34), id: el.id, w: Math.round(r.width), h: Math.round(r.height), text: (el.textContent || '').trim().slice(0, 20) }); }
    return out;
  });
  console.log(JSON.stringify(info, null, 1));
  const actTops = await page.evaluate(() => Array.from(document.querySelectorAll('.act')).map((a) => a.offsetTop));
  const actHeights = await page.evaluate(() => Array.from(document.querySelectorAll('.act')).map((a) => a.offsetHeight));
  for (let i = 0; i < 5; i++) {
    const base = i === 0 ? 0 : actTops[i];
    // For long mobile sections, take two screenshots: top and a point further down.
    await page.evaluate((y) => window.scrollTo(0, y), base); await page.waitForTimeout(i === 0 ? 1800 : 1000);
    await page.screenshot({ path: join(shots, `m${w}-${i}.png`) });
    if (i > 0 && actHeights[i] > h + 80) { await page.evaluate((y) => window.scrollTo(0, y), Math.min(actTops[i] + actHeights[i] - h, base + Math.round(h * .85))); await page.waitForTimeout(650); await page.screenshot({ path: join(shots, `m${w}-${i}b.png`) }); }
  }
  console.log('ERRORS', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
}
await browser.close();
