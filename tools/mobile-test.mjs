// Mobile functional checks for ORBITAL.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const shots = join(root, 'docs', 'shots'); mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
let failed = 0; const log = (...a) => console.log(...a); const check = (n, c, d = '') => { if (!c) { failed++; log('FAIL', n, d); } else log('ok  ', n, d); };
for (const [w, h] of [[390, 844], [375, 667], [360, 640]]) {
  log(`\n===== ${w}×${h} =====`);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('http://127.0.0.1:5595/?quality=high', { waitUntil: 'load' }); await page.waitForTimeout(2300);
  let m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, gl: window.__ORBITAL__.stats().gl, cursor: document.documentElement.classList.contains('has-cursor'), titleRects: Array.from(document.querySelectorAll('.hero__line--everything .ch')).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }), vw: innerWidth }));
  check('no horizontal overflow', m.sw <= m.iw, JSON.stringify({ sw: m.sw, iw: m.iw }));
  check('webgl on mobile', m.gl); check('no native cursor hidden on touch', !m.cursor);
  const badTitle = m.titleRects.filter(([l, r]) => r > m.vw - 4 || l < 0); check('hero title within viewport', badTitle.length === 0, JSON.stringify(badTitle));
  // touch tap pulse on hero
  await page.touchscreen.tap(Math.round(w * .42), Math.round(h * .25)); await page.waitForTimeout(260);
  m = await page.evaluate(() => ({ pulse: window.__ORBITAL__.state.pulse.strength, sparks: window.__ORBITAL__.stats().fx.freeSparks }));
  check('touch pulse', m.pulse > 0 && m.sparks > 0, JSON.stringify(m));
  // menu open / esc / link
  await page.click('#menuBtn'); await page.waitForTimeout(450);
  m = await page.evaluate(() => ({ open: document.body.classList.contains('menu-open'), exp: document.querySelector('#menuBtn').getAttribute('aria-expanded'), hid: document.querySelector('#mobileMenu').getAttribute('aria-hidden'), active: document.activeElement && document.activeElement.closest('#mobileMenu') !== null, ov: getComputedStyle(document.body).overflow }));
  check('mobile menu opens & focuses link', m.open && m.exp === 'true' && m.hid === 'false' && m.active && m.ov === 'hidden', JSON.stringify(m));
  await page.screenshot({ path: join(shots, `m${w}-menu.png`) });
  await page.keyboard.press('Escape'); await page.waitForTimeout(350);
  m = await page.evaluate(() => ({ open: document.body.classList.contains('menu-open'), focus: document.activeElement.id }));
  check('menu Escape closes & restores focus', !m.open && m.focus === 'menuBtn', JSON.stringify(m));
  await page.click('#menuBtn'); await page.waitForTimeout(400);
  await page.click('#mobileMenu a[href="#instrument"]'); await page.waitForTimeout(1600);
  m = await page.evaluate(() => ({ open: document.body.classList.contains('menu-open'), act: window.__ORBITAL__.state.activeAct, name: document.querySelector('.instrument').dataset.mode }));
  check('menu link scrolls to instrument', !m.open && m.act === 2 && m.name === 'sense', JSON.stringify(m));
  await page.screenshot({ path: join(shots, `m${w}-deck.png`) });
  // Deck: reason & ask chip
  await page.click('#tab-reason'); await page.waitForTimeout(550);
  m = await page.evaluate(() => ({ mode: window.__ORBITAL__.DECK.mode, hidden: document.querySelector('#panel-reason').hidden, panelRect: document.querySelector('#deckPanel').getBoundingClientRect().toJSON() }));
  check('mobile reason tab', m.mode === 'reason' && !m.hidden, JSON.stringify({ mode: m.mode, h: Math.round(m.panelRect.height) }));
  await page.click('.ask-chip[data-ask*="revenue"]'); await page.waitForTimeout(1100);
  m = await page.evaluate(() => ({ title: document.querySelector('#answerTitle').textContent, metric: document.querySelector('#answerMetric').textContent, rect: document.querySelector('#reasonAnswer').getBoundingClientRect().toJSON() }));
  check('mobile reason answer', m.title.includes('DACH') && m.metric === '+18.6%', JSON.stringify({ title: m.title, h: Math.round(m.rect.height) }));
  await page.screenshot({ path: join(shots, `m${w}-reason.png`) });
  // Act playbook run
  await page.click('#tab-act'); await page.waitForTimeout(550);
  await page.click('.playbook[data-playbook="2"]'); await page.waitForTimeout(200);
  await page.click('#runPlaybook'); await page.waitForTimeout(3400);
  m = await page.evaluate(() => ({ done: document.querySelector('#actStatus').classList.contains('is-done'), achieved: document.querySelector('#actOutcomes').classList.contains('is-achieved'), label: document.querySelector('#runLabel').textContent, nodes: document.querySelectorAll('.flow-node.is-done').length, panelR: document.querySelector('#deckPanel').getBoundingClientRect().toJSON() }));
  check('mobile playbook completes', m.done && m.achieved && m.label === 'RUN AGAIN' && m.nodes === 5, JSON.stringify({ done: m.done, label: m.label }));
  await page.screenshot({ path: join(shots, `m${w}-act.png`) });
  await page.click('#tab-sense'); await page.waitForTimeout(400);
  await page.click('#senseSurge'); await page.waitForTimeout(260);
  m = await page.evaluate(() => ({ txt: document.querySelector('#sensePrimary').textContent, dis: document.querySelector('#senseSurge').disabled }));
  check('mobile sense surge', m.txt === '2.9T' && m.dis, JSON.stringify(m));
  // Atlas filter & next
  await page.locator('.domain[data-domain="risk"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(350);
  await page.click('.domain[data-domain="risk"]'); await page.waitForTimeout(400);
  m = await page.evaluate(() => ({ filter: window.__ORBITAL__.ATLAS.filter, dom: document.querySelector('#dossier').dataset.domain, sel: window.__ORBITAL__.ATLAS.selectedId }));
  check('mobile atlas filter', m.filter === 'risk' && m.dom === 'risk' && m.sel.startsWith('RSK-'), JSON.stringify(m));
  await page.locator('#dosNext').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.click('#dosNext'); await page.waitForTimeout(350);
  const sel2 = await page.evaluate(() => window.__ORBITAL__.ATLAS.selectedId); check('mobile atlas next', sel2 !== m.sel && sel2.startsWith('RSK-'), `${m.sel}->${sel2}`);
  await page.screenshot({ path: join(shots, `m${w}-atlas.png`) });
  // Scale
  await page.locator('.stat[data-stat="2"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(2100);
  await page.click('.stat[data-stat="2"]'); await page.waitForTimeout(350);
  m = await page.evaluate(() => ({ active: window.__ORBITAL__.SCALE.active, counted: window.__ORBITAL__.SCALE.counted, vals: Array.from(document.querySelectorAll('.stat__value b')).map((b) => b.textContent), coords: document.querySelector('#scaleProbeCoords').textContent }));
  check('mobile scale probe & counted', m.active === 2 && m.counted && m.vals[0] === '1.2' && m.vals[1] === '99.999' && m.vals[2] === '142', JSON.stringify(m));
  await page.screenshot({ path: join(shots, `m${w}-scale.png`) });
  // Access form
  await page.locator('#accessEmail').scrollIntoViewIfNeeded(); await page.waitForTimeout(450);
  await page.fill('#accessEmail', 'bad'); await page.click('#accessSubmit'); await page.waitForTimeout(180);
  m = await page.evaluate(() => ({ err: document.querySelector('#accessError').textContent, inv: document.querySelector('#accessEmail').getAttribute('aria-invalid') }));
  check('mobile access invalid', m.err.length > 3 && m.inv === 'true', JSON.stringify(m));
  await page.fill('#accessEmail', 'mobile@orbital.demo'); await page.click('#accessSubmit'); await page.waitForTimeout(1000);
  m = await page.evaluate(() => ({ hidden: document.querySelector('#accessSuccess').hidden, email: document.querySelector('#successEmail').textContent, overflow: document.documentElement.scrollWidth - innerWidth }));
  check('mobile access success', !m.hidden && m.email === 'mobile@orbital.demo' && m.overflow <= 0, JSON.stringify(m));
  await page.screenshot({ path: join(shots, `m${w}-success.png`) });
  await page.click('#accessReset'); await page.waitForTimeout(250);
  m = await page.evaluate(() => ({ formHidden: document.querySelector('#accessForm').hidden, successHidden: document.querySelector('#accessSuccess').hidden, overflow: document.documentElement.scrollWidth - innerWidth }));
  check('mobile access reset', !m.formHidden && m.successHidden && m.overflow <= 0, JSON.stringify(m));
  // scroll through auto sections verifying visible text at end: footer link exists
  const foot = await page.evaluate(() => { const a = document.querySelector('.footer__col a'); const r = a.getBoundingClientRect(); return { fs: getComputedStyle(a).fontSize, h: r.height }; });
  check('footer link readable', parseFloat(foot.fs) >= 12, JSON.stringify(foot));
  log('ERRORS', errs.length ? errs.join(' | ') : 'none'); if (errs.length) failed += errs.length;
  await ctx.close();
}
log('\nFAILED:', failed); await browser.close(); process.exit(failed ? 1 : 0);
