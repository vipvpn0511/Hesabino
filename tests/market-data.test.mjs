import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTgjuMarketFeed } from '../cloud/telegram-worker/src/index.js';

test('TGJU market feed converts rial values to toman and preserves update stamps', () => {
  const feed = { current: {
    price_dollar_rl: { p: '1,234,560', ts: '12:34:56' },
    price_eur: { p: '1,350,000', ts: '12:34:55' },
    geram18: { p: '98,765,430', ts: '12:34:54' },
    sekee: { p: '1,234,000,000', ts: '12:34:53' },
    nim: { p: '700,000,000', ts: '12:34:52' },
    rob: { p: '400,000,000', ts: '12:34:51' }
  }};
  const result = parseTgjuMarketFeed(feed, '2026-12-15T12:35:00.000Z');
  assert.equal(result.source, 'TGJU');
  assert.equal(result.unit, 'toman');
  assert.equal(result.prices.usd, 123456);
  assert.equal(result.prices.gold18, 9876543);
  assert.equal(result.prices.coin, 123400000);
  assert.equal(result.marketTimes.usd, '12:34:56');
  assert.equal(result.fetchedAt, '2026-12-15T12:35:00.000Z');
});

test('TGJU parser accepts Persian digits and refuses missing core prices', () => {
  const good = { current: {
    price_dollar_rl: { p: '۱٬۲۳۴٬۵۶۰' },
    geram18: { p: '۹۸٬۷۶۵٬۴۳۰' }
  }};
  const result = parseTgjuMarketFeed(good);
  assert.equal(result.prices.usd, 123456);
  assert.equal(result.prices.gold18, 9876543);
  assert.throws(() => parseTgjuMarketFeed({ current: { price_dollar_rl: { p: '1000' } } }), /قیمت دلار یا طلای ۱۸ عیار/);
});
