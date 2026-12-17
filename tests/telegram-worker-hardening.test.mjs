import test from 'node:test';
import assert from 'node:assert/strict';
import { canApprovePending, modeKey, parseMessage, parseSubscription } from '../cloud/telegram-worker/src/index.js';

test('Telegram registration mode is isolated by chat and cannot collide across users', () => {
  const owner = modeKey('123456789');
  const admin = modeKey('987654321');
  assert.notEqual(owner, admin);
  assert.match(owner, /^mode_123456789$/);
  assert.match(admin, /^mode_987654321$/);
  assert.equal(modeKey('123456789'), owner);
});

test('Telegram ordinary income and expense parsing keeps explicit amount and type', () => {
  const income = parseMessage('درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی');
  const expense = parseMessage('هزینه ۱۵۰۰۰۰ تومان بابت خرید قطعه');
  assert.equal(income.kind, 'inc');
  assert.equal(income.amount, 500000);
  assert.equal(expense.kind, 'exp');
  assert.equal(expense.amount, 150000);
});

test('VPN subscription receipts never invent a fallback sale price', () => {
  const receipt = [
    '📦 بسته: اشتراک 1 ماهه (30 روز)',
    '👤 نام کاربری: saro_user_1234',
    '📱 پلتفرم: اندروید'
  ].join('\n');
  const parsed = parseSubscription(receipt);
  assert.ok(parsed?.error);
  assert.match(parsed.error, /مبلغ فروش/);
});

test('VPN subscription receipt uses the explicit amount and account count', () => {
  const receipt = [
    '📦 بسته: اشتراک 1 ماهه (30 روز)',
    '👤 نام کاربری: saro_user_1234',
    '👤 نام کاربری: saro_user_5678',
    '💵 مبلغ: ۲۵۰۰۰۰ تومان',
    '📱 پلتفرم: اندروید'
  ].join('\n');
  const parsed = parseSubscription(receipt);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.unitPrice, 250000);
  assert.equal(parsed.amount, 500000);
  assert.equal(parsed.usernames.length, 2);
});

test('Telegram registration mode is cleared only for the originating chat', async () => {
  const worker = await (await import('node:fs/promises')).readFile(new URL('../cloud/telegram-worker/src/index.js', import.meta.url), 'utf8');
  assert.match(worker, /await setting\(env\.DB,modeKey\(chat\),\"\"\)/);
  assert.doesNotMatch(worker, /await setting\(env\.DB,\"mode\",\"\"\)/);
});

test('Only the originating chat or owner can approve or cancel a pending transaction', () => {
  const pending = { chat_id: '123456789', kind: 'inc', amount: 500000 };
  assert.equal(canApprovePending(pending, '123456789', '999999999'), true);
  assert.equal(canApprovePending(pending, '999999999', '999999999'), true);
  assert.equal(canApprovePending(pending, '888888888', '999999999'), false);
  assert.equal(canApprovePending({}, '888888888', '999999999'), false);
});

test('Worker status endpoint does not disclose internal binding names', async () => {
  const worker = await (await import('node:fs/promises')).readFile(new URL('../cloud/telegram-worker/src/index.js', import.meta.url), 'utf8');
  assert.match(worker, /admin_key_property_present:/);
  assert.doesNotMatch(worker, /available_binding_names/);
});

test('Cloud pairing limits invalid attempts and stores only hashed IPs with short retention', async () => {
  const worker = await (await import('node:fs/promises')).readFile(new URL('../cloud/telegram-worker/src/index.js', import.meta.url), 'utf8');
  const migration = await (await import('node:fs/promises')).readFile(new URL('../cloud/telegram-worker/migrations/0004_pair_rate_limits.sql', import.meta.url), 'utf8');
  assert.match(worker, /CF-Connecting-IP/);
  assert.match(worker, /const ipHash=await hash\(ip\)/);
  assert.match(worker, /Number\(rate\?\.attempts\|\|0\)>8/);
  assert.match(worker, /-15 minutes/);
  assert.match(worker, /DELETE FROM pair_attempts WHERE window_started/);
  assert.match(migration, /ip_hash TEXT PRIMARY KEY/);
  assert.match(migration, /attempts INTEGER NOT NULL DEFAULT 0/);
  assert.doesNotMatch(migration, /ip_address|raw_ip/i);
});
