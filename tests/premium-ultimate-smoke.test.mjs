import test from 'node:test';
import assert from 'node:assert/strict';
const workerSource = await readFile(new URL('../cloud/telegram-worker/src/index.js', import.meta.url), 'utf8');
const { parseMessage } = await import('data:text/javascript;base64,' + Buffer.from(workerSource).toString('base64'));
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
 assert.match(worker,/const unitPrice=moneyMatch\?amountOf\(moneyMatch\[0\]\):0/);
 assert.match(worker,/if\(!unitPrice\)return \{error:/);
 assert.match(worker,/password\)\\s\*:/i);
 assert.match(worker,/usernames:unique/);
 assert.match(worker,/محل ثبت: .*پنل فروش VPN و درآمد حسابینو/s);
});
test('Telegram VPN subscription approval creates VPN sale and finance income', async () => {
 const bridge = await read('telegram-ledger.js');
 assert.match(bridge,/if\(p\.vpnSale&&kind==='inc'\)/);
 assert.match(bridge,/S\.vs\.push\(/);
 assert.match(bridge,/فروش VPN:/);
 assert.ok(bridge.includes("tx.telegramCloudId=id+':'+index"));
 assert.match(bridge,/function isPersisted\(p\)/);
 assert.match(bridge,/names\.every\(\(name,index\)/);
 assert.match(bridge,/tx\.some\(x=>String\(x\.telegramCloudId\|\|''\)===id\+':'\+index\)/);
 const isolation = await read('vpn-isolation.js');
 assert.match(isolation,/!!x\.telegramCloudId \|\| !\//);
});

test('structured Saronet package receipt without success phrase is accepted', () => {
 const message = [
  '📦 بسته: اشتـراک 1 مـاهـه (30 روز)',
  '👤 نام کاربری: saronet179727613665',
  '🔐 رمز عبور: [redacted]',
  '💵 مبلغ: ۲۰۰۰۰۰ تومان',
  '📱 پلتفرم: اندروید'
 ].join('\n');
 const order = parseMessage(message);
 assert.equal(order.vpnSale,true);
 assert.equal(order.amount,200000);
 assert.deepEqual(order.usernames,['saronet179727613665']);
 assert.equal(order.platform,'اندروید');
 assert.doesNotMatch(order.description,/saronet|redacted/i);
});

test('Saronet renewal notices with emoji usernames never parse username digits as VPN costs', () => {
 const message = [
  'اشتراک با موفقیت تمدید شد!',
  '👤 saronet179197709884',
  'مدت فعلی: 31 روز',
  '📦 اشتراک 1 ماهه · 30 روز',
  '💵 مبلغ کسر شده: 102,000 تومان'
 ].join('\n');
 const order = parseMessage(message);
 assert.equal(order.vpnSale,true);
 assert.equal(order.amount,102000);
 assert.deepEqual(order.usernames,['saronet179197709884']);
 assert.doesNotMatch(order.description,/179197709884/);
});

test('forwarded Tunnelino create and renewal notices create one safe priced order per account', () => {
 const message = [
  'تونلینو | سرویس کاهش پینگ:',
  'اکانت شما با موفقیت ساخته شد!',
  'بسته: یک ماهه',
  'نام کاربری:',
  'tunnelino1464571',
  'رمز عبور:',
  '18304',
  'https://deep.tunnelino.com/?username=tunnelino1464571&password=18304',
  'تمدید با موفقیت انجام شد!',
  'اکانت: tunnelino2195657',
  'بسته: یک ماهه',
  'مدت اعتبار: 30 روز',
  'مبلغ هر اکانت: ۲۰۰۰۰۰ تومان'
 ].join('\n');
 const order = parseMessage(message);
 assert.equal(order.vpnSale,true);
 assert.equal(order.service,'tunnelino');
 assert.equal(order.unitPrice,200000);
 assert.equal(order.amount,400000);
 assert.deepEqual(order.usernames,['tunnelino1464571','tunnelino2195657']);
 assert.doesNotMatch(order.description,/18304|password|deep\\.tunnelino/);
});

test('business tools module is loaded and cached offline', async () => {
 const [html, sw, module, intelligence] = await Promise.all([read('index.html'), read('sw.js'), read('premium-business-tools.js'), read('finance-intelligence.js')]);
 assert.ok(html.includes('premium-business-tools.js'));
 assert.ok(sw.includes('premium-business-tools.js'));
 for (const marker of ['سود واقعی مغازه و VPN','مغایرت‌گیری بانکی','فاکتور و رسید مشتری','یادآور پرداخت‌های تکراری']) assert.ok(module.includes(marker), marker);
 assert.match(module,/window\.hesabinoProfitData=profitData/);
 assert.match(module,/S\.recon\.push/);
 assert.match(module,/S\.invoices\.push/);
 assert.match(module,/S\.recurring\.push/);
 assert.match(intelligence,/const syncKeys=.*invoices.*recon.*recurring/);
 assert.match(intelligence,/meta:\{invoiceProfile/);
 assert.match(intelligence,/pkg\.meta\?\.invoiceProfile/);
 assert.ok(html.includes('S.recurring||[]'));
 assert.ok(html.includes('data-bt="reminders"'));
});
