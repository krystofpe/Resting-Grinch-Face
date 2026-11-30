// Runs every tests/*.test.mjs in game order and reports which passed.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ORDER = ['intro', 'gift', 'question', 'lights', 'form', 'finale', 'flow', 'look'];
const rank = f => { const i = ORDER.indexOf(f.replace('.test.mjs', '')); return i < 0 ? ORDER.length : i; };
const files = readdirSync(here).filter(f => f.endsWith('.test.mjs')).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
const results = [];
for (const file of files){
  console.log(`\n── ${file}`);
  const started = Date.now();
  const { status } = spawnSync(process.execPath, [path.join(here, file)], { stdio: 'inherit' });
  results.push({ file, ok: status === 0, seconds: ((Date.now() - started) / 1000).toFixed(1) });
}
console.log('\n── summary');
for (const r of results) console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.file}  (${r.seconds} s)`);
process.exit(results.length && results.every(r => r.ok) ? 0 : 1);
