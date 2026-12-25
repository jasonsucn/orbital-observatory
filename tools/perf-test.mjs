// Performance probe for ORBITAL — desktop, mobile and auto-quality.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const docs = join(root, 'docs'); mkdirSync(docs, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const BASE = 'http://127.0.0.1:5595/';
async function measure(page, ms = 3000) {
  return await page.evaluate((ms) => new Promise((resolve) => {
    const stamps = []; let last = performance.now(); const t0 = last; let maxGap = 0, peakSparks = 0, peakRings = 0;
    function tick(now) { const gap = now - last; last = now; stamps.push(gap); maxGap = Math.max(maxGap, gap); if (stamps.length % 3 === 0) { const s = window.__ORBITAL__.stats(); peakSparks = Math.max(peakSparks, s.fx.freeSparks); peakRings = Math.max(peakRings, s.fx.rings); } if (now - t0 < ms) requestAnimationFrame(tick); else { const sorted = stamps.slice().sort((a, b) => a - b); const sum = stamps.reduce((a, b) => a + b, 0); const st = window.__ORBITAL__.stats(); resolve({ frames: stamps.length, seconds: +(sum / 1000).toFixed(2), fps: +(1000 * stamps.length / sum).toFixed(1), avgMs: +(sum / stamps.length).toFixed(2), p95Ms: +sorted[Math.floor(sorted.length * .95)].toFixed(2), maxGapMs: +maxGap.toFixed(2), peakSparks, peakRings, stats: st }); } }
    requestAnimationFrame(tick);
  }), ms);
}
async function run(label, viewport, dsf, mobile, query) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dsf, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE + query, { waitUntil: 'load' }); await page.waitForTimeout(2600);
  const acts = ['hero', 'atlas', 'deck', 'scale', 'access']; const results = [];
  for (let i = 0; i < acts.length; i++) {
    if (i > 0) { await page.evaluate((i) => window.__ORBITAL__.scrollToAct(i), i); await page.waitForTimeout(i === 1 || i === 2 ? 1800 : 1300); }
    if (i === 2) { await page.click('#senseSurge').catch(() => {}); await page.waitForTimeout(120); }
    const m = await measure(page, 2600);
    results.push({ act: acts[i], fps: m.fps, avgMs: m.avgMs, p95Ms: m.p95Ms, maxGapMs: m.maxGapMs, frames: m.frames, peakSparks: m.peakSparks, peakRings: m.peakRings, rendered: m.stats.rendered, scale: m.stats.scale, ms: m.stats.ms, freeSparks: m.stats.fx.freeSparks, rings: m.stats.fx.rings, activeAct: m.stats.activeAct, activeActExpected: i });
  }
  // pulse stress on desktop hero
  let stress = null;
  if (!mobile) { await page.evaluate(() => window.__ORBITAL__.scrollToAct(0)); await page.waitForTimeout(700); for (let k = 0; k < 3; k++) { await page.mouse.click(420 + k * 80, 260 + k * 30); await page.waitForTimeout(120); } stress = await measure(page, 2200); }
  const final = await page.evaluate(() => window.__ORBITAL__.stats());
  console.log(`\n[${label}] ${query} ${viewport.width}×${viewport.height} dsf${dsf}`);
  results.forEach((r) => console.log(` ${r.act.padEnd(6)} fps=${r.fps} avg=${r.avgMs}ms p95=${r.p95Ms}ms rendered=${r.rendered.join('×')} scale=${r.scale} JS=${r.ms.total.toFixed(2)}ms act=${r.activeAct}/${r.activeActExpected}`));
  if (stress) console.log(` pulse-stress fps=${stress.fps} avg=${stress.avgMs}ms p95=${stress.p95Ms}ms peakSparks=${stress.peakSparks} peakRings=${stress.peakRings}`);
  console.log(' errors:', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
  return { label, query, viewport, dsf, mobile, results, stress: stress ? { fps: stress.fps, avgMs: stress.avgMs, p95Ms: stress.p95Ms, peakSparks: stress.peakSparks, peakRings: stress.peakRings } : null, final, errors: errs };
}
const report = { generatedAt: new Date().toISOString(), browser: 'Chromium headless + D3D11 / NVIDIA RTX 4060 Laptop (Playwright)', runs: [] };
report.runs.push(await run('desktop-high', { width: 1440, height: 900 }, 1, false, '?quality=high'));
report.runs.push(await run('desktop-auto', { width: 1440, height: 900 }, 1, false, ''));
report.runs.push(await run('mobile-high', { width: 390, height: 844 }, 2, true, '?quality=high'));
report.runs.push(await run('mobile-auto', { width: 390, height: 844 }, 2, true, ''));
writeFileSync(join(docs, 'perf-report.json'), JSON.stringify(report, null, 2));
const bad = report.runs.flatMap((r) => r.errors.map((e) => r.label + ': ' + e));
console.log('\nPerf report written. Errors:', bad.length ? bad.join(' | ') : 'none');
await browser.close(); process.exit(bad.length ? 1 : 0);
