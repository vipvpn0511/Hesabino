import test from 'node:test';
import assert from 'node:assert/strict';
import { modeKey, parseMessage, parseSubscription } from '../cloud/telegram-worker/src/index.js';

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
