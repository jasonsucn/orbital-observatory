// Edge-mode verification for ORBITAL: reduced motion, no-JS, no-WebGL, offline file://, keyboard basics.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const shots = join(root, 'docs', 'shots'); mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const URLBASE = 'http://127.0.0.1:5595/';
let failed = 0; const log = (...a) => console.log(...a); const check = (n, c, d = '') => { if (!c) { failed++; log('FAIL', n, d); } else log('ok  ', n, d); };

// ── reduced motion ──
{
  log('\n===== reduced motion =====');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(URLBASE + '?quality=high', { waitUntil: 'load' }); await page.waitForTimeout(900);
  const st1 = await page.evaluate(() => ({ reduced: window.__ORBITAL__.state.reduced, t: window.__ORBITAL__.state.time, ot: window.__ORBITAL__.state.orbitTime, cursorDisplay: getComputedStyle(document.querySelector('#cursor')).display, hasCursor: document.documentElement.classList.contains('has-cursor'), reveal: getComputedStyle(document.querySelector('.hero__kicker')).opacity, ch: getComputedStyle(document.querySelector('.hero__title .word')).opacity, mq: matchMedia('(prefers-reduced-motion: reduce)').matches, stats: window.__ORBITAL__.stats() }));
  await page.waitForTimeout(650);
  const st2 = await page.evaluate(() => ({ t: window.__ORBITAL__.state.time, ot: window.__ORBITAL__.state.orbitTime, fps: window.__ORBITAL__.stats().fps }));
  check('reduced flag & media', st1.reduced && st1.mq && st1.stats.reduced, JSON.stringify({ reduced: st1.reduced, mq: st1.mq }));
  check('reduced freezes animation clock', st1.t === st2.t && st1.ot === st2.ot, JSON.stringify({ t1: st1.t, t2: st2.t }));
  check('reduced disables custom cursor', st1.cursorDisplay === 'none' && !st1.hasCursor, JSON.stringify({ d: st1.cursorDisplay }));
  check('reduced reveals content', parseFloat(st1.reveal) > .98 && parseFloat(st1.ch) > .98, JSON.stringify({ reveal: st1.reveal, ch: st1.ch }));
  check('reduced still renders WebGL static frame', st1.stats.gl === true, 'gl=' + st1.stats.gl);
  await page.screenshot({ path: join(shots, 'edge-reduced.png') });
  // interactions still complete under reduced motion
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(2)); await page.waitForTimeout(500);
  await page.click('#tab-reason'); await page.waitForTimeout(150);
  await page.click('.ask-chip[data-ask*="risk"]'); await page.waitForTimeout(160);
  let a = await page.evaluate(() => ({ title: document.querySelector('#answerTitle').textContent, scanning: document.querySelector('#reasonAnswer').classList.contains('is-scanning') }));
  check('reduced reason instant answer', a.title.includes('EU-West') && !a.scanning, JSON.stringify(a));
  await page.click('#tab-act'); await page.waitForTimeout(120); await page.click('#runPlaybook'); await page.waitForTimeout(160);
  a = await page.evaluate(() => ({ done: document.querySelector('#actStatus').classList.contains('is-done'), achieved: document.querySelector('#actOutcomes').classList.contains('is-achieved'), label: document.querySelector('#runLabel').textContent }));
  check('reduced playbook instant completion', a.done && a.achieved && a.label === 'RUN AGAIN', JSON.stringify(a));
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(3)); await page.waitForTimeout(450);
  a = await page.evaluate(() => ({ counted: window.__ORBITAL__.SCALE.counted, vals: Array.from(document.querySelectorAll('.stat__value b')).map((b) => b.textContent) }));
  check('reduced scale count instant final', a.counted && a.vals.join(',') === '1.2,99.999,142', JSON.stringify(a));
  await page.evaluate(() => window.__ORBITAL__.scrollToAct(4)); await page.waitForTimeout(350);
  await page.fill('#accessEmail', 'reduce@orbital.demo'); await page.click('#accessSubmit'); await page.waitForTimeout(160);
  a = await page.evaluate(() => ({ ok: !document.querySelector('#accessSuccess').hidden, email: document.querySelector('#successEmail').textContent }));
  check('reduced access instant success', a.ok && a.email === 'reduce@orbital.demo', JSON.stringify(a));
  log('ERRORS', errs.length ? errs.join(' | ') : 'none'); if (errs.length) failed += errs.length;
  await ctx.close();
}

// ── no-JS ──
{
  log('\n===== no-JS =====');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage(); await page.goto(URLBASE + 'index.html', { waitUntil: 'load' }); await page.waitForTimeout(600);
  const info = await page.evaluate(() => ({ htmlClass: document.documentElement.className, h1: document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim(), kicker: getComputedStyle(document.querySelector('.hero__kicker')).opacity, rule: getComputedStyle(document.querySelector('.hero__rule')).transform, title: document.querySelector('.hero__title').getBoundingClientRect().toJSON(), docH: document.documentElement.scrollHeight, actHeights: Array.from(document.querySelectorAll('.act')).map((a) => a.offsetHeight), fallback: getComputedStyle(document.querySelector('.universe-fallback')).display, noscript: getComputedStyle(document.querySelector('.noscript')).display, atlasCanvas: getComputedStyle(document.querySelector('#atlas')).display, modesHidden: Array.from(document.querySelectorAll('.deck-mode')).filter((m) => getComputedStyle(m).display === 'none').length }));
  check('no-JS root has no js class', !info.htmlClass.includes('js'), 'html=' + info.htmlClass);
  check('no-JS hero title readable & visible', info.h1 === 'SEE EVERYTHING' && info.kicker === '1' && info.title.height > 100, JSON.stringify({ h1: info.h1, op: info.kicker, h: Math.round(info.title.height) }));
  check('no-JS rule visible', info.rule === 'none' || info.rule === 'matrix(1, 0, 0, 1, 0, 0)', info.rule);
  check('no-JS fallback & noscript shown', info.fallback === 'block' && info.noscript === 'block', JSON.stringify({ fb: info.fallback, ns: info.noscript }));
  check('no-JS all acts flow & readable', info.actHeights.every((h) => h > 400), JSON.stringify(info.actHeights));
  await page.screenshot({ path: join(shots, 'edge-nojs.png'), fullPage: false });
  await ctx.close();
}

// ── no-WebGL ──
{
  log('\n===== no-WebGL fallback =====');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { if (String(type).startsWith('webgl')) return null; return orig.call(this, type, ...args); }; });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(URLBASE + '?quality=high', { waitUntil: 'load' }); await page.waitForTimeout(2400);
  const info = await page.evaluate(() => ({ cls: document.documentElement.className, gl: window.__ORBITAL__.stats().gl, glErr: window.__ORBITAL__.stats().glError, fbBg: getComputedStyle(document.querySelector('.universe-fallback')).backgroundImage.slice(0, 60), canvasOp: getComputedStyle(document.querySelector('#universe')).opacity, title: getComputedStyle(document.querySelector('.hero__title .word')).opacity, fps: window.__ORBITAL__.stats().fps, atlasCanvasW: document.querySelector('#atlas').width, senseW: document.querySelector('#senseCanvas').width }));
  check('no-WebGL class & fallback', info.cls.includes('no-webgl') && info.gl === false && info.glErr.length > 0 && info.canvasOp === '0', JSON.stringify({ cls: info.cls, gl: info.gl, err: info.glErr.slice(0, 40) }));
  check('no-WebGL CSS nebula background', info.fbBg.includes('radial-gradient'), info.fbBg);
  check('no-WebGL title & 2D modules still work', parseFloat(info.title) > .9 && info.atlasCanvasW > 10 && info.senseW > 10, JSON.stringify({ title: info.title, atlasW: info.atlasCanvasW, senseW: info.senseW }));
  await page.screenshot({ path: join(shots, 'edge-nowebgl.png') });
  log('ERRORS', errs.length ? errs.join(' | ') : 'none'); if (errs.length) failed += errs.length;
  await ctx.close();
}

// ── offline file:// ──
{
  log('\n===== offline file:// =====');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const errs = []; const reqs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) reqs.push(r.url()); });
  const fileUrl = pathToFileURL(join(root, 'ORBITAL.html')).href;
  await page.goto(fileUrl, { waitUntil: 'load' }); await page.waitForTimeout(2400);
  const info = await page.evaluate(() => ({ gl: window.__ORBITAL__.stats().gl, fps: window.__ORBITAL__.stats().fps, bodoni: document.fonts.check('20px "Bodoni Moda"'), instrument: document.fonts.check('16px "Instrument Sans"'), mono: document.fonts.check('12px "IBM Plex Mono"'), fontsLoaded: Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family), src: location.href.slice(-28) }));
  check('file:// loads offline', info.gl === true && info.fontsLoaded.length >= 4 && reqs.filter((u) => !u.includes('127.0.0.1')).length === 0, JSON.stringify({ gl: info.gl, loaded: info.fontsLoaded, external: reqs.filter((u) => !u.includes('127.0.0.1')) }));
  check('file:// no errors', errs.length === 0, errs.join(' | ')); if (errs.length) failed += errs.length;
  await page.screenshot({ path: join(shots, 'edge-offline.png') });
  await ctx.close();
}

// ── keyboard basics ──
{
  log('\n===== keyboard =====');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(URLBASE + '?quality=high', { waitUntil: 'load' }); await page.waitForTimeout(2500);
  await page.keyboard.press('Tab');
  let f = await page.evaluate(() => ({ tag: document.activeElement.tagName, cls: document.activeElement.className, text: document.activeElement.textContent.trim().slice(0, 24), outline: getComputedStyle(document.activeElement).outlineStyle }));
  check('keyboard first tab hits skip-link', f.tag === 'A' && f.cls.includes('skip-link'), JSON.stringify(f));
  const seq = []; for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); seq.push(await page.evaluate(() => ({ tag: document.activeElement.tagName, cls: (document.activeElement.className || '').toString().slice(0, 26), id: document.activeElement.id, text: (document.activeElement.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 26) }))); }
  log('tab sequence', JSON.stringify(seq));
  check('keyboard reaches nav, sound & access', seq.some((e) => e.cls.includes('nav__link')) && seq.some((e) => e.id === 'soundBtn') && seq.some((e) => e.cls.includes('btn-access') || e.text.includes('REQUEST ACCESS')), '');
  // focus outline on nav link
  await page.locator('.nav__link').first().focus(); const of = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { outlineColor: cs.outlineColor, outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle }; });
  check('keyboard focus visible', of.outlineStyle !== 'none' && parseFloat(of.outlineWidth) > 0, JSON.stringify(of));
  // skip link native jump
  await page.keyboard.press('Tab'); // whatever next
  await page.locator('.skip-link').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  const skipInfo = await page.evaluate(() => ({ hash: location.hash, y: Math.round(scrollY), active: document.activeElement && document.activeElement.id }));
  log('after skip link', skipInfo);
  log('ERRORS', errs.length ? errs.join(' | ') : 'none'); if (errs.length) failed += errs.length;
  await ctx.close();
}
log('\nFAILED:', failed); await browser.close(); process.exit(failed ? 1 : 0);
