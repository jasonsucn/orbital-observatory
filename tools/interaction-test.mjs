// Desktop interaction smoke test for ORBITAL.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'docs', 'shots'); mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
const log = (...a) => console.log(...a);
const stats = () => page.evaluate(() => window.__ORBITAL__.stats());
const wait = (ms) => page.waitForTimeout(ms);
let failed = 0;
const check = (name, cond, detail = '') => { if (!cond) { failed++; log('FAIL', name, detail); } else log('ok  ', name, detail); };
await page.goto('http://127.0.0.1:5595/?quality=high', { waitUntil: 'load' });
await wait(2900);
let s = await stats(); check('webgl init', s.gl && !s.glError, JSON.stringify({ fps: s.fps, rendered: s.rendered, err: s.glError }));
await page.screenshot({ path: join(shots, 'hero-v8.png') });

// hero pulse
await page.mouse.click(620, 240); await wait(180);
s = await stats(); check('hero pulse sparks', s.pulse.strength > 0 && s.fx.freeSparks > 0 && s.fx.rings > 0, JSON.stringify(s.fx));
await page.screenshot({ path: join(shots, 'hero-pulse.png') });
// hero drag
await page.mouse.move(600, 240); await page.mouse.down(); await page.mouse.move(760, 270, { steps: 12 }); await wait(80);
let drag = await page.evaluate(() => ({ active: window.__ORBITAL__.state.drag.active, yaw: window.__ORBITAL__.state.drag.yaw, pitch: window.__ORBITAL__.state.drag.pitch, cur: document.querySelector('#cursor').classList.contains('is-hover'), label: document.querySelector('#cursorLabel').textContent }));
check('hero drag active', drag.active && Math.abs(drag.yaw) > 0.1, JSON.stringify(drag));
await page.mouse.up(); await wait(450);
s = await stats(); check('hero drag inertia', Math.abs(s.u.roll - 0.235) > 0.05, 'roll=' + s.u.roll.toFixed(3));

// nav smooth scroll -> atlas
await page.click('.nav__link[data-act="1"]'); await wait(1700);
let y = await page.evaluate(() => window.scrollY); let atlasTop = await page.evaluate(() => document.querySelectorAll('.act')[1].offsetTop);
log('scroll after nav', y, 'atlasTop', atlasTop, 'act', (await stats()).activeAct);
check('nav smooth scroll to atlas', Math.abs(y - atlasTop) < 14 && (await stats()).activeAct === 1, `y=${y} top=${atlasTop}`);
await wait(800);
await page.screenshot({ path: join(shots, 'atlas-v2.png') });
// atlas hover + click
const pick = await page.evaluate(() => { const c = document.querySelector('#atlas'); const r = c.getBoundingClientRect(); const list = window.__ORBITAL__.ATLAS.getProjected().filter((p) => p.x > 60 && p.x < r.width - 90 && p.y > 50 && p.y < r.height - 60); const p = list.find((q) => q.id !== 'REV-001') || list[0]; return { x: p.x, y: p.y, id: p.id, left: r.left, top: r.top }; });
log('atlas pick', pick);
await page.mouse.move(pick.left + pick.x, pick.top + pick.y); await wait(300);
let tip = await page.evaluate(() => ({ on: document.querySelector('#atlasTip').classList.contains('is-on'), html: document.querySelector('#atlasTip').textContent }));
check('atlas hover tip', tip.on && tip.html.length > 4, JSON.stringify(tip).slice(0, 120));
await page.mouse.click(pick.left + pick.x, pick.top + pick.y); await wait(500);
let atl = await page.evaluate(() => ({ selected: window.__ORBITAL__.ATLAS.selectedId, title: document.querySelector('#dosTitle').textContent, dom: document.querySelector('#dossier').dataset.domain }));
check('atlas select node', atl.selected === pick.id, JSON.stringify(atl));
await page.screenshot({ path: join(shots, 'atlas-selected.png') });
// domain filter
await page.click('.domain[data-domain="product"]'); await wait(500);
atl = await page.evaluate(() => ({ filter: window.__ORBITAL__.ATLAS.filter, selected: window.__ORBITAL__.ATLAS.selectedId, dosDom: document.querySelector('#dossier').dataset.domain, count: document.querySelector('#atlasCount').textContent }));
check('atlas domain filter', atl.filter === 'product' && atl.dosDom === 'product' && atl.selected.startsWith('PRD-'), JSON.stringify(atl));
const beforeSel = atl.selected;
await page.click('#dosNext'); await wait(450);
const afterSel = await page.evaluate(() => window.__ORBITAL__.ATLAS.selectedId);
check('atlas next signal', afterSel !== beforeSel && afterSel.startsWith('PRD-'), `${beforeSel} -> ${afterSel}`);
await page.screenshot({ path: join(shots, 'atlas-filter.png') });
await page.click('.domain[data-domain="all"]'); await wait(200);

// deck
await page.click('.nav__link[data-act="2"]'); await wait(1600);
s = await stats(); check('nav scroll to deck', s.activeAct === 2, 'act=' + s.activeAct + ' y=' + s.scrollY);
await page.screenshot({ path: join(shots, 'deck-v2.png') });
// sense surge
await page.click('#senseSurge'); await wait(250);
let sense = await page.evaluate(() => ({ text: document.querySelector('#sensePrimary').textContent, disabled: document.querySelector('#senseSurge').disabled, foot: document.querySelector('#senseFoot').textContent }));
check('sense surge', sense.disabled && sense.text === '2.9T', JSON.stringify(sense));
await page.screenshot({ path: join(shots, 'deck-sense-surge.png') });
await wait(1800);
sense = await page.evaluate(() => ({ disabled: document.querySelector('#senseSurge').disabled, label: document.querySelector('#senseSurge').textContent.trim() }));
check('sense surge resets', !sense.disabled, JSON.stringify(sense));
// reason
await page.click('#tab-reason'); await wait(650);
let mode = await page.evaluate(() => ({ mode: window.__ORBITAL__.DECK.mode, panel: !document.querySelector('#panel-reason').hidden, arc: document.querySelector('#deckModeArc').style.transform, code: document.querySelector('#deckCode').textContent }));
check('deck tab reason', mode.mode === 'reason' && mode.panel && mode.arc.includes('120'), JSON.stringify(mode));
await page.screenshot({ path: join(shots, 'deck-reason.png') });
await page.fill('#askInput', 'Which region is at risk?'); await page.press('#askInput', 'Enter'); await wait(120);
let scanning = await page.evaluate(() => document.querySelector('#reasonAnswer').classList.contains('is-scanning'));
check('reason scanning overlay', scanning);
await page.screenshot({ path: join(shots, 'deck-reason-scanning.png') });
await wait(1050);
let ans = await page.evaluate(() => ({ title: document.querySelector('#answerTitle').textContent, metric: document.querySelector('#answerMetric').textContent, scanning: document.querySelector('#reasonAnswer').classList.contains('is-scanning'), line: document.querySelector('#answerLine').getAttribute('d') || '' }));
check('reason answer risk', ans.title.includes('EU-West') && ans.metric === '3.2×' && !ans.scanning && ans.line.length > 20, JSON.stringify(ans).slice(0, 200));
await page.screenshot({ path: join(shots, 'deck-reason-answer.png') });
await page.click('.ask-chip[data-ask*="revenue"]'); await wait(1050);
ans = await page.evaluate(() => ({ title: document.querySelector('#answerTitle').textContent, metric: document.querySelector('#answerMetric').textContent }));
check('reason chip revenue', ans.title.includes('DACH') && ans.metric === '+18.6%', JSON.stringify(ans));
// keyboard tabs: focus reason tab then ArrowDown -> act
await page.focus('#tab-reason'); await page.keyboard.press('ArrowDown'); await wait(600);
mode = await page.evaluate(() => ({ mode: window.__ORBITAL__.DECK.mode, focus: document.activeElement.id, actSel: document.querySelector('#tab-act').getAttribute('aria-selected') }));
check('deck keyboard arrows', mode.mode === 'act' && mode.focus === 'tab-act' && mode.actSel === 'true', JSON.stringify(mode));
await page.screenshot({ path: join(shots, 'deck-act.png') });
// playbooks
await page.click('.playbook[data-playbook="1"]'); await wait(250);
let pb = await page.evaluate(() => ({ name: document.querySelector('.playbook.is-active').textContent.trim(), outcomes: Array.from(document.querySelectorAll('#actOutcomes b')).map((b) => b.textContent), status: document.querySelector('#actStatusText').textContent }));
log('playbook 1', pb); check('playbook select', pb.name.includes('ANOMALY') && pb.outcomes[0] === '0.8s', JSON.stringify(pb));
await page.click('#runPlaybook'); await wait(600);
let run = await page.evaluate(() => ({ running: window.__ORBITAL__.DECK ? document.querySelector('#actStatus').classList.contains('is-running') : false, status: document.querySelector('#actStatusText').textContent, disabled: document.querySelector('#runPlaybook').disabled, activeNodes: document.querySelectorAll('.flow-node.is-active').length }));
log('run mid', run); check('playbook running', run.running && run.disabled, JSON.stringify(run));
await page.screenshot({ path: join(shots, 'deck-act-running.png') });
await wait(3000);
run = await page.evaluate(() => ({ done: document.querySelector('#actStatus').classList.contains('is-done'), achieved: document.querySelector('#actOutcomes').classList.contains('is-achieved'), label: document.querySelector('#runLabel').textContent, disabled: document.querySelector('#runPlaybook').disabled, doneNodes: document.querySelectorAll('.flow-node.is-done').length }));
check('playbook done', run.done && run.achieved && run.label === 'RUN AGAIN' && !run.disabled && run.doneNodes === 5, JSON.stringify(run));
await page.screenshot({ path: join(shots, 'deck-act-done.png') });
// back to sense
await page.click('#tab-sense'); await wait(500);

// scale
await page.evaluate(() => window.__ORBITAL__.scrollToAct(3)); await wait(1600);
s = await stats(); check('scroll to scale', s.activeAct === 3, 'act=' + s.activeAct);
await page.waitForFunction(() => window.__ORBITAL__.SCALE.counted, { timeout: 3000 }).catch(() => {});
let sc = await page.evaluate(() => ({ counted: window.__ORBITAL__.SCALE.counted, vals: Array.from(document.querySelectorAll('.stat__value b')).map((b) => b.textContent), probe: document.querySelector('#scaleProbeText').textContent }));
check('scale count-up', sc.counted && sc.vals[0] === '1.2' && sc.vals[1] === '99.999' && sc.vals[2] === '142', JSON.stringify(sc));
await page.click('.stat[data-stat="1"]'); await wait(500);
sc = await page.evaluate(() => ({ active: window.__ORBITAL__.SCALE.active, probed: document.querySelector('.stat.is-probed').dataset.stat, coords: document.querySelector('#scaleProbeCoords').textContent }));
check('scale probe click', sc.active === 1 && sc.probed === '1' && sc.coords.includes('CERTAINTY'), JSON.stringify(sc));
await page.screenshot({ path: join(shots, 'scale-v2.png') });

// access
await page.evaluate(() => window.__ORBITAL__.scrollToAct(4)); await wait(1600);
s = await stats(); check('scroll to access', s.activeAct === 4, 'act=' + s.activeAct + ' y=' + s.scrollY);
await page.screenshot({ path: join(shots, 'access-v2.png') });
await page.click('#accessSubmit'); await wait(200);
let err = await page.evaluate(() => ({ err: document.querySelector('#accessError').textContent, invalid: document.querySelector('#accessEmail').getAttribute('aria-invalid'), cls: document.querySelector('#accessField').className }));
check('access empty validation', err.err.length > 4 && err.invalid === 'true' && err.cls.includes('is-error'), JSON.stringify(err));
await page.fill('#accessEmail', 'not-an-email'); await page.click('#accessSubmit'); await wait(200);
err = await page.evaluate(() => document.querySelector('#accessError').textContent); check('access invalid validation', err.includes('例如'), err);
await page.fill('#accessEmail', 'ada@lovelace.dev'); await page.click('#accessSubmit'); await wait(150);
let calibr = await page.evaluate(() => ({ text: document.querySelector('#accessSubmitText').textContent, disabled: document.querySelector('#accessSubmit').disabled }));
check('access calibrating', calibr.disabled && calibr.text.includes('CALIBRATING'), JSON.stringify(calibr));
await wait(950);
let succ = await page.evaluate(() => ({ hidden: document.querySelector('#accessSuccess').hidden, email: document.querySelector('#successEmail').textContent, formHidden: document.querySelector('#accessForm').hidden, flare: window.__ORBITAL__.state.flare, sparks: window.__ORBITAL__.stats().fx.freeSparks, rings: window.__ORBITAL__.stats().fx.rings }));
check('access success celebration', !succ.hidden && succ.email === 'ada@lovelace.dev' && succ.formHidden && succ.sparks > 20, JSON.stringify(succ).slice(0, 230));
await page.screenshot({ path: join(shots, 'access-success.png') });
await wait(600);
await page.click('#accessReset'); await wait(250);
let reset = await page.evaluate(() => ({ formHidden: document.querySelector('#accessForm').hidden, successHidden: document.querySelector('#accessSuccess').hidden, val: document.querySelector('#accessEmail').value }));
check('access reset', !reset.formHidden && reset.successHidden && reset.val === '', JSON.stringify(reset));

// sound
await page.click('#soundBtn'); await wait(700);
let snd = await page.evaluate(() => ({ pressed: document.querySelector('#soundBtn').getAttribute('aria-pressed'), label: document.querySelector('#soundLabel').textContent, st: window.__ORBITAL__.stats().audio }));
check('sound on', snd.pressed === 'true' && snd.label === 'SOUND ON' && snd.st.available === true, JSON.stringify(snd).slice(0, 260));
await page.click('#soundBtn'); await wait(350);
snd = await page.evaluate(() => ({ pressed: document.querySelector('#soundBtn').getAttribute('aria-pressed'), label: document.querySelector('#soundLabel').textContent, enabled: window.__ORBITAL__.audio.enabled }));
check('sound off', snd.pressed === 'false' && snd.label === 'SOUND OFF' && !snd.enabled, JSON.stringify(snd));

log('\nERRORS:', errs.length ? errs.join('\n') : 'none');
log('FAILED:', failed);
await browser.close();
process.exit(failed ? 1 : 0);
