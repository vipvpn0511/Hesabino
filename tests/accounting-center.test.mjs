import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('accounting center exposes all seven financial workspaces inside the accounting tab', async () => {
 const js = await read('premium-livx-dashboard.js');
 for (const action of ['ledger','coworkers','debt','bank-ledger','day','cash','due','reports']) {
  assert.match(js, new RegExp("data-hes-action=\\\""+action+"\\\""));
 }
 assert.match(js,/if\(name==='accounting'\)\{accountingHub\(\);return\}/);
 assert.match(js,/function accountingHub\(\)/);
 assert.match(js,/function bankLedgerSheet\(\)/);
 assert.match(js,/function dueSheet\(\)/);
 assert.match(js,/function exportFinanceCsv\(\)/);
 assert.match(js,/function printFinanceReport\(\)/);
});

test('accounting hub keeps debt and coworkers out of More and routes them to existing ledgers', async () => {
 const js = await read('premium-livx-dashboard.js');
 const more = js.slice(js.indexOf('function moreHub(){'),js.indexOf('function route(name){'));
 assert.doesNotMatch(more,/action:'debt'/);
 assert.doesNotMatch(more,/action:'coworkers'/);
 assert.match(js,/if\(k==='debt'\)\{if\(typeof debtSheet==='function'\)debtSheet\(\);return\}/);
 assert.match(js,/if\(k==='coworkers'\)\{if\(typeof colSheet==='function'\)colSheet\(\);return\}/);
});

test('bank ledger includes account-linked income, expenses, and internal transfers without creating transactions', async () => {
 const js = await read('premium-livx-dashboard.js');
 const section = js.slice(js.indexOf('function bankLedgerSheet(){'),js.indexOf('function dueSheet(){'));
 assert.match(section,/x\.acc/);
 assert.match(section,/TFS\(\)/);
 assert.match(section,/انتقال بین حساب‌ها/);
 assert.doesNotMatch(section,/S\.tx\.push|S\.tx\.unshift|save\(\)/);
});

test('due reminders include installment due dates and unpaid debt balances', async () => {
 const js = await read('premium-livx-dashboard.js');
 const section = js.slice(js.indexOf('function dueSheet(){'),js.indexOf('function exportFinanceCsv(){'));
 assert.match(section,/x\.k==='ins'\?x\.d:x\.k==='debt'\?x\.due/);
 assert.match(section,/dr\(x\)/);
});

test('accounting transactions render as compact rows with dividers, dates, seconds and edit/delete actions', async () => {
 const js = await read('premium-transactions.js');
 assert.match(js,/class="ptx-row"/);
 assert.match(js,/class="ptx-row-meta"/);
 assert.match(js,/class="ptx-row-actions"/);
 assert.match(js,/second:'2-digit'/);
 assert.match(js,/border-bottom:1px solid var\(--gl\)/);
 assert.match(js,/data-ptx="edit"/);
 assert.match(js,/data-ptx="delete"/);
 assert.match(js,/ساعت دقیق برای این رکورد ثبت نشده/);
});

test('CSV export and printable PDF report are generated from existing records only', async () => {
 const js = await read('premium-livx-dashboard.js');
 const csv = js.slice(js.indexOf('function exportFinanceCsv(){'),js.indexOf('function printFinanceReport(){'));
 const pdf = js.slice(js.indexOf('function printFinanceReport(){'),js.indexOf('function moreHub(){'));
 assert.match(csv,/hesabino-finance-/);
 assert.match(csv,/S\.tx/);
 assert.match(pdf,/window\.print\(\)/);
 assert.match(pdf,/گزارش مالی حسابینو/);
});
