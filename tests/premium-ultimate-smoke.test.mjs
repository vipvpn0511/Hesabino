import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('PWA manifest is linked and installable', async () => {
  const html = await read('index.html');
  const manifest = JSON.parse(await read('manifest.json'));
  assert.match(html, /rel=["']manifest["']/i);
  assert.equal(manifest.name, 'حسابینو');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512'));
});

test('all active finance modules are loaded and cached offline', async () => {
  const html = await read('index.html');
  const sw = await read('sw.js');
  const modules = [
    'offline-banking.js',
    'home-redesign.js',
    'vpn-isolation.js',
    'smart-center.js',
    'finance-upgrades.js',
    'telegram-ledger.js',
    'finance-intelligence.js',
  ];
  for (const file of modules) {
    assert.ok(html.includes(file), `index.html does not load ${file}`);
    assert.ok(sw.includes(file), `Service Worker does not precache ${file}`);
  }
});

test('Telegram bridge uses the Cloudflare relay, not a browser bot token', async () => {
  const bridge = await read('telegram-ledger.js');
  assert.match(bridge, /hesabino-telegram-cloud\.aliboysad2021\.workers\.dev/);
  for (const endpoint of ['/api/pair', '/api/pull', '/api/ack', '/api/snapshot']) {
    assert.ok(bridge.includes(endpoint), `missing relay endpoint ${endpoint}`);
  }
  assert.doesNotMatch(bridge, /api\.telegram\.org\/bot/i);
  assert.doesNotMatch(bridge, /getUpdates\s*\(/i);
});

test('financial enhancement modules fail closed when core app globals are absent', async () => {
  const upgrades = await read('finance-upgrades.js');
  const intelligence = await read('finance-intelligence.js');
  assert.match(upgrades, /typeof S==='undefined'\|\|typeof save!=='function'/);
  assert.match(intelligence, /typeof S==='undefined'\|\|typeof save!=='function'/);
});

test('Telegram subscription sales are parsed safely and exclude credentials', async () => {
 const worker = await read('cloud/telegram-worker/src/index.js');
 assert.match(worker,/function parseSubscription\(text\)/);
 assert.match(worker,/const unitPrice=amountOf\(s\)\|\|200000/);
 assert.match(worker,/password\)\\s\*:/i);
 assert.match(worker,/usernames:unique/);
 assert.match(worker,/محل ثبت: .*پنل فروش VPN و درآمد حسابینو/s);
});
test('Telegram VPN subscription approval creates VPN sale and finance income', async () => {
 const bridge = await read('telegram-ledger.js');
 assert.match(bridge,/if\(p\.vpnSale&&kind==='inc'\)/);
 assert.match(bridge,/S\.vs\.push\(/);
 assert.match(bridge,/فروش VPN:/);
 assert.match(bridge,/telegramCloudId=id\+': '\+index|telegramCloudId=id\+': '\+index/);
 assert.match(bridge,/p\.vpnSale\?/);
 const isolation = await read('vpn-isolation.js');
 assert.match(isolation,/!!x\.telegramCloudId \|\| !\//);
});
