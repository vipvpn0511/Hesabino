import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('Premium budget module is loaded and cached offline', async () => {
  const html = await read('index.html');
  const sw = await read('sw.js');
  assert.match(html, /premium-budget\.js/);
  assert.match(sw, /premium-budget\.js/);
});

test('budget module is local-only, category based, and backward compatible', async () => {
  const js = await read('premium-budget.js');
  const html = await read('index.html');
  assert.match(js, /S\.budgets=Array\.isArray\(S\.budgets\)\?S\.budgets:\[\]/);
  assert.match(js, /x\.k==='exp'/);
  assert.match(js, /save\(\)/);
  assert.match(js, /پیش‌بینی|بودجه/);
  assert.match(js, /window\.alerts=wrapped/);
  assert.match(html, /S\\.budgets/);
  assert.match(html, /data-pb-open/);
  assert.match(js, /function exportCSV/);
  assert.match(js, /function printReport/);
  assert.doesNotMatch(js, /fetch\s*\(|XMLHttpRequest|api\.telegram\.org/i);
});
