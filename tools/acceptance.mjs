// Runs the complete ORBITAL acceptance suite sequentially.
// Prerequisite: preview server at http://127.0.0.1:5595 (python -m http.server 5595 --bind 127.0.0.1)
// Usage: node tools/acceptance.mjs
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const steps = [
  ['desktop-interactions', 'interaction-test.mjs'],
  ['mobile-interactions', 'mobile-test.mjs'],
  ['edge-modes', 'edge-test.mjs'],
  ['performance', 'perf-test.mjs'],
];
let failed = 0;
for (const [label, script] of steps) {
  console.log(`\n${'═'.repeat(64)}\n▶ ${label}  (${script})\n${'═'.repeat(64)}`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [join(root, 'tools', script)], { cwd: root, env: process.env, stdio: 'inherit' });
  (r.status === 0 ? console.log : console.error)(`\n${r.status === 0 ? '✔' : '✖'} ${label} — exit ${r.status} · ${Math.round((Date.now() - t0) / 1000)}s`);
  if (r.status !== 0) failed++;
}
console.log(`\n${'═'.repeat(64)}\nACCEPTANCE RESULT: ${failed === 0 ? 'ALL SUITES GREEN' : failed + ' SUITE(S) FAILED'}\n${'═'.repeat(64)}`);
process.exit(failed ? 1 : 0);
