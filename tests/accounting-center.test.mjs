import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('accounting center exposes all seven financial workspaces inside the accounting tab', async () => {
 const js = await read('premium-livx-dashboard.js');
 for (const action of ["['ledger'","['coworkers'","['debt'","['bank-ledger'","['day'","['cash'","['due'","['reports'"]) assert.ok(js.includes(action),action);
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
 assert.match(js,/if\(k==='debt'\)\{hesLegacyAction\('list','debt'\);return\}/);
 assert.match(js,/if\(k==='coworkers'\)\{hesLegacyAction\('list','col'\);return\}/);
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

test('accounting registration actions invoke the existing save form for income, expenses, coworkers and debts', async () => {
 const js = await read('premium-livx-dashboard.js');
 const tx = await read('premium-transactions.js');
 assert.match(js,/function hesLegacyAction\(action,key,id\)/);
 assert.match(js,/hesLegacyAction\('add','inc'\)/);
 assert.match(js,/hesLegacyAction\('add','exp'\)/);
 assert.match(js,/hesLegacyAction\('list','col'\)/);
 assert.match(js,/hesLegacyAction\('list','debt'\)/);
 assert.match(tx,/q\.dataset\.a='add'/);
 assert.match(tx,/q\.dataset\.k=action==='add-inc'\?'inc':'exp'/);
 assert.match(tx,/q\.click\(\)/);
});
test('bank is a dedicated sixth bottom navigation tab and swipe destination', async () => {
 const js = await read('premium-livx-dashboard.js');
 assert.match(js,/data-hes-nav="bank"/);
 assert.match(js,/route\(name\)[\s\S]*name==='bank'[\s\S]*openBankSection\('accounts'\)/);
 assert.match(js,/grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
 assert.match(js,/const navOrder=\['home','accounting','reports','savings','bank','more'\]/);
});
