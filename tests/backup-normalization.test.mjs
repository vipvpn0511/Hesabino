import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

async function getNormalizer() {
  const html = await read('index.html');
  const start = html.indexOf('function normalizeHesabinoBackup(input){');
  const end = html.indexOf('\n\nlet lastSavedRaw', start);
  assert.ok(start >= 0 && end > start, 'legacy backup normalizer must remain present');
  const context = { D: () => '2026-12-25' };
  runInNewContext(html.slice(start, end) + '\n;globalThis.__normalize = normalizeHesabinoBackup;', context);
  return context.__normalize;
}

test('legacy nested backup wrappers normalize without mutating the imported object', async () => {
  const normalize = await getNormalizer();
  const source = {
    data: {
      state: {
        transactions: [
          { id: 'a1', type: 'income', amount: '125000', date: '2026/12/24', title: 'فروش تعمیرات' },
          { id: 'b2', type: 'expense', amount: 25000, date: '2026-12-23', title: 'خرید قطعه' }
        ],
        accounts: [{ id: 'bank-1', name: 'حساب اصلی' }]
      }
    }
  };
  const before = JSON.stringify(source);
  const result = normalize(source);
  assert.equal(result.tx.length, 2);
  assert.equal(result.tx[0].k, 'inc');
  assert.equal(result.tx[0].a, 125000);
  assert.equal(result.tx[0].d, '2026-12-24');
  assert.equal(result.tx[1].k, 'exp');
  assert.equal(result.ba[0].id, 'bank-1');
  assert.equal(JSON.stringify(source), before);
});

test('legacy separate income and expense arrays are converted into one transaction ledger', async () => {
  const normalize = await getNormalizer();
  const result = normalize({
    income: [{ amount: 90000, date: '2026-12-20', title: 'دریافتی' }],
    expenses: [{ amount: 30000, date: '2026-12-21', title: 'هزینه' }]
  });
  assert.deepEqual(Array.from(result.tx, row => row.k), ['inc', 'exp']);
  assert.deepEqual(Array.from(result.tx, row => row.a), [90000, 30000]);
});

test('invalid or transaction-free backup files are rejected instead of becoming an empty ledger', async () => {
  const normalize = await getNormalizer();
  assert.throws(() => normalize({ data: { settings: {} } }), /no_transactions/);
  assert.throws(() => normalize({ tx: [{ amount: 'not-a-number' }] }), /empty_transactions/);
});

test('missing or malformed legacy dates receive the current local app date fallback', async () => {
  const normalize = await getNormalizer();
  const result = normalize({ transactions: [{ type: 'income', amount: 1000, date: 'bad-date' }] });
  assert.equal(result.tx[0].d, '2026-12-25');
});

test('coworker ledger rows retain their category and unknown types are rejected', async () => {
  const normalize = await getNormalizer();
  const coworker = normalize({ transactions: [{ type: 'coworker', amount: 45000, date: '2026-12-22', title: 'سهم همکار' }] });
  assert.equal(coworker.tx[0].k, 'col');
  assert.throws(() => normalize({ transactions: [{ type: 'transfer', amount: 100000, date: '2026-12-22' }] }), /unsupported_transaction_type/);
  assert.throws(() => normalize({ tx: [{ amount: 100000, date: '2026-12-22' }] }), /unsupported_transaction_type/);
});
