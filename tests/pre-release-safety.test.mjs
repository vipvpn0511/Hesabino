import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');
const readActiveServiceWorker = async () => {
  const html = await read('index.html');
  const registration = html.match(/register\(['"]([^'"]+)/);
  assert.ok(registration, 'index.html must register an active service worker');
  const path = registration[1].replace(/^\.\//, '');
  return read(path);
};

test('premium transaction module is included in web, offline cache, and Android sync', async () => {
  const [html, sw, workflow, gradle] = await Promise.all([read('index.html'), readActiveServiceWorker(), read('.github/workflows/build.yml'), read('android/app/build.gradle')]);
  assert.match(html, /premium-transactions\.js/);
  assert.match(html, /data-v="ptx"/);
  assert.match(sw, /premium-transactions\.js/);
  assert.match(sw, /hesabino-v\d+[^']*/);
  assert.match(html, /premium-livx-dashboard\.js/);
  assert.match(sw, /premium-livx-dashboard\.js/);
  assert.match(workflow, /cp premium-livx-dashboard\.js www\/premium-livx-dashboard\.js/);
  assert.match(workflow, /node --check premium-livx-dashboard\.js/);
  assert.match(workflow, /cp premium-transactions\.js www\/premium-transactions\.js/);
  assert.match(workflow, /node --check premium-transactions\.js/);
  assert.match(gradle, /applicationIdSuffix ".test"/);
  assert.match(gradle, /versionNameSuffix "-test"/);
  assert.match(workflow, /startsWith\(github\.ref, 'refs\/tags\/v'\)/);
  assert.match(workflow, /Could not locate buildTypes\.release block for signing/);
});

test('transaction ledger separates real income, expenses, and internal transfers', async () => {
  const js = await read('premium-transactions.js');
  assert.match(js, /x\.k==='inc'/);
  assert.match(js, /x\.k==='exp'/);
  assert.match(js, /TFS\(\)/);
  assert.match(js, /انتقال بین حساب‌ها/);
  assert.match(js, /جمع درآمد/);
  assert.match(js, /جمع هزینه/);
  assert.match(js, /مانده این بازه/);
  assert.match(js, /۷ روز اخیر/);
  assert.match(js, /امسال/);
  assert.match(js, /قدیمی‌ترین اول/);
});

test('exact local transaction time is entered and persisted without inventing legacy times', async () => {
  const [html, js] = await Promise.all([read('index.html'), read('premium-transactions.js')]);
  assert.match(html, /id="ftime" type="time" step="1"/);
  assert.match(html, /nx\.at=local\.toISOString\(\)/);
  assert.match(js, /ساعت دقیق برای این رکورد ثبت نشده/);
  assert.match(js, /toLocaleTimeString\('fa-IR'/);
});

test('deletion and restore require confirmation and create an emergency snapshot', async () => {
  const [html, smart] = await Promise.all([read('index.html'), read('smart-center.js')]);
  assert.match(html, /این تراکنش برای همیشه حذف شود/);
  assert.match(html, /پشتیبان شناسایی شد/);
  assert.match(html, /hesabino-pre-restore-v1/);
  assert.match(smart, /بازیابی نسخه خودکار، اطلاعات فعلی را جایگزین می‌کند/);
  assert.match(smart, /hesabino-pre-restore-v1/);
});

test('failed primary storage writes are reported and roll back in-memory state', async () => {
  const html = await read('index.html');
  assert.match(html, /Hesabino storage write failed/);
  assert.match(html, /return false/);
  assert.match(html, /Object\.assign\(S,prior/);
  assert.match(html, /lastSavedRaw/);
  assert.match(html, /if\(save\(\)===false\)return/);
});

test('similar sample-like real transactions are never bulk-deleted automatically', async () => {
  const html = await read('index.html');
  assert.doesNotMatch(html, /S\.tx=S\.tx\.filter\(x=>h\.indexOf\(x\)<0\)/);
  assert.match(html, /حذف خودکار تراکنش‌های مشابه نمونه/);
});

test('premium transactions remain local-first and do not call remote APIs', async () => {
  const js = await read('premium-transactions.js');
  assert.doesNotMatch(js, /fetch\s*\(|XMLHttpRequest|WebSocket|api\.telegram\.org/i);
});
import { runInNewContext } from 'node:vm';

test('transaction ledger renders real income, expenses, transfers and honest legacy time labels', async () => {
  const js = await read('premium-transactions.js');
  const today = new Date().toISOString().slice(0, 10);
  const app = { innerHTML: '' };
  const handlers = {};
  const doc = {
    addEventListener: (name, fn) => { handlers[name] = fn; },
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById: (id) => id === 'app' ? app : null,
    createElement: () => ({ style: {}, textContent: '' }),
    head: { appendChild: () => {} }
  };
  const context = {
    document: doc,
    window: {},
    S: { tx: [
      { id: 1, k: 'inc', t: 'فروش تعمیرات', a: 1250000, d: today },
      { id: 2, k: 'exp', t: 'خرید قطعه', a: 350000, d: today }
    ], tf: [{ id: 3, f: 'a', t: 'b', a: 100000, d: today }] },
    save: () => true,
    open: () => {},
    render: () => {},
    D: () => today,
    mk: (d) => d.slice(0, 7),
    jf: (d) => d,
    ACCS: () => [],
    TFS: function(){ return context.S.tf; },
    toast: () => {},
    confirm: () => true
  };
  runInNewContext(js, context);
  context.window.HesabinoTransactions.open();
  assert.match(app.innerHTML, /فروش تعمیرات/);
  assert.match(app.innerHTML, /خرید قطعه/);
  assert.match(app.innerHTML, /انتقال بین حساب‌ها/);
  assert.match(app.innerHTML, /ساعت دقیق برای این رکورد ثبت نشده/);
  assert.match(app.innerHTML, /۱٬۲۵۰٬۰۰۰/);
  assert.match(app.innerHTML, /۳۵۰٬۰۰۰/);
});

test('Telegram daily report schedule and configured background runner are aligned to 21:00', async () => {
  const [worker, bridge, config] = await Promise.all([
    read('cloud/telegram-worker/src/index.js'),
    read('telegram-ledger.js'),
    read('capacitor.config.json')
  ]);
  assert.doesNotThrow(() => JSON.parse(config));
  assert.match(worker, /if\(hh!==21\|\|mm>4\)return/);
  assert.match(bridge, /زمان‌بندی سرور/);
  assert.doesNotMatch(config, /BackgroundRunner/);
});

test('Telegram cloud transactions are acknowledged only after the exact record is persisted', async () => {
  const bridge = await read('telegram-ledger.js');
  assert.match(bridge, /if\(save\(\)===false\)throw new Error/);
  assert.match(bridge, /function isPersisted\(p\)/);
  assert.match(bridge, /if\(save\(\)===false\)throw new Error/);
  assert.match(bridge, /telegramCloudId/);
  assert.match(bridge, /تراکنش ابری در صف باقی می‌ماند/);
});

test('Liv X dashboard preserves existing accounts and provides two palettes with real monthly chart data', async () => {
  const js = await read('premium-livx-dashboard.js');
  assert.match(js, /accountPager/);
  assert.match(js, /accountPager/);
  assert.match(js, /S\.palette/);
  assert.match(js, /data-hes-palette="gold"/);
  assert.match(js, /data-hes-palette="blue"/);
  assert.match(js, /sum\('inc'/);
  assert.match(js, /sum\('exp'/);
  assert.match(js, /hes-bottom-nav/);
  assert.match(js, /data-hes-nav="reports"/);
  assert.match(js, /data-hes-nav="accounting"/);
});


test('premium dashboard uses fixed six-item vector navigation and safe horizontal section swipes', async () => {
 const [js, sw] = await Promise.all([read('premium-livx-dashboard.js'), readActiveServiceWorker()]);
 assert.match(js, /grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
 assert.match(js, /<svg viewBox="0 0 24 24"/);
 assert.match(js, /Stable horizontal swipe between primary sections/);
 assert.match(js, /Math\.abs\(dy\)>48/);
 assert.match(sw, /hesabino-v\d+[^']*/);
});


test('bank tab opens bank accounts, checks and installments inside a single section with reduced-motion-safe animation', async () => {
 const js = await read('premium-livx-dashboard.js');
 const sw = await readActiveServiceWorker();
 assert.match(js, /openBankSection\('accounts'\)/);
 assert.match(js, /data-hes-bank-section/);
 assert.match(js, /listSheet\('ins'\)/);
 assert.match(js, /chqSheet\(\)/);
 assert.match(js, /prefers-reduced-motion:reduce/);
 assert.match(sw, /hesabino-v\d+[^']*/);
});

test('bank opens as a true full-screen workspace with a working close control', async () => {
 const js = await read('premium-livx-dashboard.js');
 assert.match(js, /hes-bank-fullscreen/);
 assert.match(js, /data-hes-bank-close/);
 assert.match(js, /position:fixed;inset:0/);
 assert.match(js, /height:100dvh/);
 assert.match(js, /data-hes-bank-section/);
});
test('accounting ledger uses the available screen width and requires exact time for new and edited transactions', async () => {
 const [js, html, sw] = await Promise.all([read('premium-transactions.js'), read('index.html'), readActiveServiceWorker()]);
 assert.match(js, /ptx-ledger-mode/);
 assert.match(html, /برای ثبت دقیق، ساعت و دقیقه و ثانیه را وارد کنید/);
 assert.match(html, /id="ftime" type="time" step="1"/);
 assert.match(js, /toLocaleTimeString\('fa-IR'.*second:'2-digit'/);
 assert.match(sw, /hesabino-v\d+[^']*/);
});

test('home dashboard uses refined personal/shop cards and premium financial charts', async () => {
 const [js, home, sw] = await Promise.all([read('premium-livx-dashboard.js'), read('home-redesign.js'), readActiveServiceWorker()]);
 assert.match(js, /hes-premium-chart/);
 assert.match(js, /hes-chart-svg/);
 assert.match(js, /hes-chart-foot/);
 assert.match(js, /hes-balance-card \.heroSlide \.hero/);
 assert.match(home, /accountPager/);
 assert.match(home, /حساب مغازه/);
 assert.match(sw, /hesabino-v\d+[^']*/);
});


test('primary navigation opens the accounting ledger directly and security shortcuts invoke real screens', async () => {
 const [js, html] = await Promise.all([read('premium-livx-dashboard.js'), read('index.html')]);
 assert.match(js, /if\(k==='vault'\).*window\.hesSafeOpen/s);
 assert.match(js, /if\(k==='backup'\).*backupOnlyHTML/s);
 assert.match(js, /window\.HesabinoTransactions\.open\(\)/);
 assert.match(html, /window\.hesSafeOpen=\(\)=>/);
 assert.match(html, /window\.backupOnlyHTML\?window\.backupOnlyHTML\(\):backupHTML\(\)/);
});

test('backup shortcut opens the actual export and restore panel instead of settings placeholders', async () => {
 const html = await read('index.html');
 assert.match(html, /data-v="bsh"/);
 assert.match(html, /data-v="pick"/);
 assert.match(html, /data-v="restore"/);
 assert.match(html, /hesabino-pre-restore-v1/);
});


test('vault opens as a full-screen workspace and legacy backup formats can be normalized safely', async () => {
 const html = await read('index.html');
 assert.match(html, /openVault\(/);
 assert.match(html, /hes-vault-fullscreen/);
 assert.match(html, /data-sf="close"/);
 assert.match(html, /normalizeHesabinoBackup/);
 assert.match(html, /transactions/);
 assert.match(html, /bankAccounts/);
 assert.match(html, /hesabino-pre-restore-v1/);
 assert.match(html, /data-v="pick"/);
 assert.match(html, /فایل بارگذاری شد؛ اکنون بازگردانی را بزنید/);
});

test('dashboard includes deposit bell feedback and TGJU market source', async () => {
 const js = await read('premium-livx-dashboard.js');
 assert.match(js, /hes-bell-ring/);
 assert.match(js, /hesDepositAlert/);
 assert.match(js, /AudioContext/);
 assert.ok(js.includes("https://hesabino-telegram-cloud.aliboysad2021.workers.dev/market'"));
 assert.match(js, /S\.px\.freshness=feed\.stale\?'stale':'live'/);
 assert.match(js, /منبع TGJU/);
});

test('six-tab navigation keeps debt and coworkers in Accounting and gives bank its own tab', async () => {
 const js = await read('premium-livx-dashboard.js');
 assert.match(js, /data-hes-nav="reports"/);
 assert.match(js, /data-hes-nav="savings"/);
 assert.match(js, /data-hes-nav="more"/);
 const accounting=js.slice(js.indexOf('function accountingHub(){'),js.indexOf('function bankLedgerSheet(){'));
 assert.match(accounting, /\['debt','⚖️','طلب و بدهی‌ها'/);
 assert.match(accounting, /\['coworkers','🤝','همکاران'/);
 assert.match(js, /if\(k==='debt'\)\{debtSheet\(\);return\}/);
 assert.match(js, /if\(k==='coworkers'\)\{colSheet\(\);return\}/);
 assert.match(js, /action:'backup'.*پشتیبان‌گیری و بازیابی/);
});
test('TGJU quotes are used for USD and 18k gold, with rial-to-toman conversion and freshness labels', async () => {
 const [js, html, sw, worker] = await Promise.all([read('premium-livx-dashboard.js'), read('index.html'), readActiveServiceWorker(), read('cloud/telegram-worker/src/index.js')]);
 assert.ok(js.includes("https://hesabino-telegram-cloud.aliboysad2021.workers.dev/market'"));
 assert.ok(worker.includes('price_dollar_rl'));
 assert.ok(worker.includes('geram18'));
 assert.ok(worker.includes('Math.round(rial/10)'));
 assert.ok(worker.includes('"call1.tgju.org"'));
 assert.ok(worker.includes('"/ajax.json?hesabino="'));
 assert.ok(worker.includes('call3.tgju.org'));
 assert.match(js, /منبع TGJU/);
 assert.match(js, /60000/);
 assert.doesNotMatch(js, /persiantoolbox\.ir/);
 assert.match(html, /window\.refreshHesMarket\(\)/);
 assert.doesNotMatch(html, /render\(\);pxAuto\(\)/);
 assert.match(sw, /hesabino-v\d+[^']*/);
});

test('main pushes build and upload an installable debug APK while signed release remains protected', async () => {
 const workflow = await read('.github/workflows/build.yml');
 assert.match(workflow, /- name: Build debug APK\n\s+run: cd android && chmod \+x gradlew && \.\/gradlew assembleDebug/);
 assert.match(workflow, /- name: Upload debug APK\n\s+uses: actions\/upload-artifact@v4/);
 assert.match(workflow, /name: hesabino-debug-apk/);
 assert.match(workflow, /Build release APK \+ AAB \(signed\)\n\s+if: steps\.sign\.outputs\.has_sign == 'true' && startsWith\(github\.ref, 'refs\/tags\/v'\)/);
});

test('TGJU timestamps remain numeric for date formatting while human-readable update text is shown', async () => {
 const [js, html, sw] = await Promise.all([read('premium-livx-dashboard.js'), read('index.html'), readActiveServiceWorker()]);
 assert.match(js, /S\.px\.t=stamp/);
 assert.match(js, /S\.px\.updated=date/);
 assert.match(js, /function marketStamp\(t\)/);
 assert.match(html, /واحد نمایش: تومان/);
 assert.match(html, /g\?\{g18:g,gold:g\}/);
 assert.match(sw, /hesabino-v\d+[^']*/);
});

test('financial calendar is shipped to web, offline cache and Android build', async () => {
 const [html, sw, workflow, calendar] = await Promise.all([read('index.html'),readActiveServiceWorker(),read('.github/workflows/build.yml'),read('finance-calendar.js')]);
 assert.match(html,/finance-calendar\.js/);assert.match(sw,/finance-calendar\.js/);assert.match(workflow,/cp finance-calendar\.js www\/finance-calendar\.js/);
 assert.match(calendar,/S\.tx/);assert.match(calendar,/data-hes-cal-day/);assert.match(calendar,/daySheet\(date\)/);assert.match(calendar,/جمع|hes-cal-summary/);
});
test('market prices are proxied by the Cloudflare Worker and cached with stale fallback', async () => {
 const [dash,worker]=await Promise.all([read('premium-livx-dashboard.js'),read('cloud/telegram-worker/src/index.js')]);
 assert.match(dash,/hesabino-telegram-cloud\.aliboysad2021\.workers\.dev\/market'/);
 assert.doesNotMatch(dash,/const TGJU_ITEM='https:\/\/api\.tgju\.org/);
 assert.match(worker,/async function publicMarket/);assert.match(worker,/price_dollar_rl.*geram18/);assert.match(worker,/call1\.tgju\.org/);assert.match(worker,/call3\.tgju\.org/);assert.match(worker,/X-Hesabino-Price-State/);assert.match(worker,/cached\.body/);
});


test('Telegram webhook retries failed processing instead of permanently consuming the update ID', async () => {
 const worker=await read('cloud/telegram-worker/src/index.js');
 const handler=worker.slice(worker.indexOf('async function onUpdate('),worker.indexOf('async function processUpdate('));
 assert.match(handler,/await processUpdate\(u,env,id\)/);
 assert.ok(handler.indexOf('await processUpdate(u,env,id)')<handler.indexOf('INSERT OR IGNORE INTO updates'));
 assert.match(worker,/UPDATE pending SET status='approved' WHERE id=\? AND status='pending'/);
 assert.match(worker,/INSERT OR IGNORE INTO approved\(id,payload,status,created_at\) SELECT/);
});

test('Telegram approved transactions are acknowledged separately for each paired device', async () => {
 const [worker,migration]=await Promise.all([read('cloud/telegram-worker/src/index.js'),read('cloud/telegram-worker/migrations/0003_device_scoped_acks.sql')]);
 assert.match(worker,/approved_device_acks/);
 assert.match(worker,/d\.device_id=\?/);
 assert.match(worker,/INSERT OR IGNORE INTO approved_device_acks/);
 assert.match(migration,/PRIMARY KEY \(approved_id, device_id\)/);
});

test('Telegram ledger preserves the original server transaction date when syncing to a device', async () => {
 const bridge=await read('telegram-ledger.js');
 assert.match(bridge,/Date\.parse\(p\.created_at\|\|''\)/);
 assert.match(bridge,/stamp\.getFullYear\(\)/);
 assert.match(bridge,/Hesabino Telegram Cloud v13/);
});


test('Quick action plus opens income, expense and debt actions and no longer adds a second AI star', async () => {
 const quick=await read('quick-actions.js');
 assert.match(quick,/id='hes-quick-fab'/);
 assert.match(quick,/data-quick-kind="debt"/);
 assert.match(quick,/\[data-a="list"\]\[data-k="debt"\]/);
 assert.doesNotMatch(quick,/hes-ai-star/);
});

test('Daily AI card contains the financial chat entry and the duplicate floating assistant is removed', async () => {
 const [index,intelligence]=await Promise.all([read('index.html'),read('finance-intelligence.js')]);
 assert.match(index,/data-fi="assistant"[^>]*>گفتگو با دستیار مالی/);
 assert.doesNotMatch(intelligence,/hes-fin-assistant-fab/);
});


test('native USD home-screen widget is registered, pin-able and displays the cached USD rate in toman', async () => {
 const [manifest,plugin,provider,layout,info,index,worker,sw]=await Promise.all([
  read('android/app/src/main/AndroidManifest.xml'),
  read('android/app/src/main/java/com/mobaileali/hesabino/FinanceWidgetPlugin.java'),
  read('android/app/src/main/java/com/mobaileali/hesabino/DollarWidgetProvider.java'),
  read('android/app/src/main/res/layout/widget_dollar.xml'),
  read('android/app/src/main/res/xml/widget_dollar_info.xml'),
  read('index.html'),
  read('android/app/src/main/java/com/mobaileali/hesabino/FinanceWidgetProvider.java'),
  readActiveServiceWorker()
 ]);
 assert.match(manifest,/\.DollarWidgetProvider/);
 assert.match(plugin,/pinDollarWidget/);
 assert.match(provider,/usd_price/);
 assert.match(provider,/تومان/);
 assert.match(layout,/US Dollar/);
 assert.match(layout,/🇺🇸/);
 assert.match(info,/widget_dollar/);
 assert.match(index,/data-v="widgetpinusd"/);
 assert.match(worker,/DollarWidgetProvider\.updateAll/);
 assert.match(sw,/hesabino-v\d+[^']*/);
});
test('bank celebration has independent preview and settings controls in app settings', async () => {
  const html = await read('index.html');
  assert.ok(html.includes('data-party-action="preview"'));
  assert.ok(html.includes('data-party-action="settings"'));
  assert.ok(html.includes('window.hesBankPartyPreview=()=>show'));
  assert.ok(html.includes('window.hesBankPartySettings=settings'));
});



test('Telegram VPN income and expense are saved to the main ledger before cloud acknowledgement', async () => {
 const bridge=await read('telegram-ledger.js');
 const makeContext=(item,done=[])=>{
  const data={};
  const calls=[];
  const storage={
   getItem:key=>data[key]??null,
   setItem:(key,value)=>{data[key]=String(value);calls.push('save:'+key)}
  };
  const S={tg:{cloudToken:'test-token',incoming:true,cloudDone:done},tx:[],vs:[],vx:[],ba:[]};
  const context={
   S,localStorage:storage,
   save:()=>{storage.setItem('hesabino-v1',JSON.stringify(S));return true},
   T:(k,t,a,d)=>({id:Math.random(),k,t,a,d}),
   D:()=> '2026-12-17',mk:()=> '2026-12',
   document:{hidden:false,addEventListener:()=>{},querySelector:()=>null},
   window:{addEventListener:()=>{}},
   fetch:async(url,options={})=>{
    if(String(url).endsWith('/api/pull'))return {ok:true,json:async()=>({items:[item]})};
    if(String(url).endsWith('/api/ack')){calls.push('ack');return {ok:true,json:async()=>({ok:true,count:1})}}
    if(String(url).endsWith('/api/snapshot'))return {ok:true,json:async()=>({ok:true})};
    throw new Error('Unexpected request '+url);
   },
   setTimeout:()=>1,clearTimeout:()=>{},render:()=>{},toast:()=>{},
   console:{info:()=>{},warn:()=>{},error:()=>{}},
   Date,Math,JSON,Number,String,Array,Object,Promise,Error
  };
  runInNewContext(bridge,context);
  return {context,calls,data};
 };
 for(const item of [
  {id:'vpn-income-1',kind:'inc',amount:150000,description:'درآمد سرویس VPN',vpn:true,created_at:'2026-12-17T10:00:00.000Z'},
  {id:'vpn-expense-1',kind:'exp',amount:45000,description:'هزینه سرویس VPN',vpn:true,created_at:'2026-12-17T10:00:00.000Z'}
 ]){
  const {context,calls,data}=makeContext(item);
  await context.window.HesabinoTelegramCloud.syncNow(true);
  assert.equal(context.S.tx.length,1);
  assert.equal(context.S.tx[0].telegramCloudId,item.id);
  assert.equal(context.S.tx[0].k,item.kind);
  assert.equal(item.kind==='inc'?context.S.vs.length:context.S.vx.length,1);
  assert.ok(JSON.parse(data['hesabino-v1']).tx.some(x=>x.telegramCloudId===item.id));
  assert.ok(calls.indexOf('save:hesabino-v1')<calls.indexOf('ack'));
 }
});

test('Telegram sync repairs a stale cloudDone marker when its local ledger record is missing', async () => {
 const bridge=await read('telegram-ledger.js');
 const item={id:'vpn-repair-1',kind:'inc',amount:99000,description:'فروش VPN',vpn:true,created_at:'2026-12-17T10:00:00.000Z'};
 const data={};let acked=false;
 const storage={getItem:key=>data[key]??null,setItem:(key,value)=>{data[key]=String(value)}};
 const S={tg:{cloudToken:'test-token',incoming:true,cloudDone:['vpn-repair-1']},tx:[],vs:[],vx:[],ba:[]};
 const context={
  S,localStorage:storage,save:()=>{storage.setItem('hesabino-v1',JSON.stringify(S));return true},
  T:(k,t,a,d)=>({id:1,k,t,a,d}),D:()=> '2026-12-17',mk:()=> '2026-12',
  document:{hidden:false,addEventListener:()=>{},querySelector:()=>null},window:{addEventListener:()=>{}},
  fetch:async(url)=>{if(String(url).endsWith('/api/pull'))return{ok:true,json:async()=>({items:[item]})};if(String(url).endsWith('/api/ack')){acked=true;return{ok:true,json:async()=>({ok:true})}};return{ok:true,json:async()=>({ok:true})}},
  setTimeout:()=>1,clearTimeout:()=>{},render:()=>{},toast:()=>{},console:{info:()=>{},warn:()=>{},error:()=>{}},
  Date,Math,JSON,Number,String,Array,Object,Promise,Error
 };
 runInNewContext(bridge,context);
 await context.window.HesabinoTelegramCloud.syncNow(true);
 assert.equal(context.S.tx.length,1);
 assert.equal(context.S.vs.length,1);
 assert.equal(acked,true);
});


test('IndexedDB durability mirror is loaded, cached, and included in Android builds', async () => {
  const [html, sw, workflow, storage] = await Promise.all([
    read('index.html'), readActiveServiceWorker(), read('.github/workflows/build.yml'), read('hesabino-storage.js')
  ]);
  assert.match(html, /hesabino-storage\.js\?v=1/);
  assert.match(html, /HesabinoStorage\.writeSnapshot\(S\)/);
  assert.match(sw, /hesabino-v\d+[^']*/);
  assert.match(sw, /'hesabino-storage\.js'/);
  assert.match(workflow, /cp hesabino-storage\.js www\/hesabino-storage\.js/);
  assert.match(workflow, /node --check hesabino-storage\.js/);
  assert.match(storage, /const LEGACY_KEY = 'hesabino-v1'/);
  assert.match(storage, /const PREVIOUS_ID = 'previous'/);
  assert.match(storage, /schemaVersion: 1/);
  assert.doesNotMatch(storage, /localStorage\.removeItem|localStorage\.clear/);
});

test('IndexedDB recovery accepts only a valid transaction snapshot and rejects malformed payloads', async () => {
  const { runInNewContext } = await import('node:vm');
  const storage = await read('hesabino-storage.js');
  const context = {
    window: {},
    localStorage: { getItem: () => JSON.stringify({ tx: [] }) },
    console: { warn: () => {} }
  };
  runInNewContext(storage, context);
  const api = context.window.HesabinoStorage;
  assert.equal(api.isValidSnapshot({ tx: [] }), true);
  assert.equal(api.isValidSnapshot({ tx: [{ id: 1, a: 10 }] }), true);
  assert.equal(api.isValidSnapshot({ transactions: [] }), false);
  assert.equal(api.isValidSnapshot({ tx: 'not-an-array' }), false);
  assert.equal(api.isValidSnapshot(null), false);
});


test('cloud sync backs off after failures, deduplicates persisted items, and throttles snapshot writes', async () => {
  const bridge = await read('telegram-ledger.js');
  assert.match(bridge, /retryCount=Math\.min\(8,retryCount\+1\)/);
  assert.match(bridge, /RETRY_BASE=12000,RETRY_MAX=300000,SNAPSHOT_INTERVAL=60000/);
  assert.match(bridge, /Math\.pow\(2,Math\.min\(5,retryCount\)\)/);
  assert.match(bridge, /if\(isPersisted\(item\)\)/);
  assert.match(bridge, /if\(ack\.length\|\|snapshotDue\)/);
  assert.match(bridge, /c\.lastSnapshotPushAt=new Date\(\)\.toISOString\(\)/);
  assert.match(bridge, /timer=setTimeout\(tick,retryCount\?retryDelay\(\):RETRY_BASE\)/);
});

test('normal Telegram ledger imports are idempotent even if the completion marker is missing', async () => {
  const bridge = await read('telegram-ledger.js');
  assert.match(bridge, /if\(!S\.tx\.some\(row=>String\(row\.telegramCloudId\|\|''\)===id\)\)S\.tx\.push\(x\)/);
});


test('paired-device sessions can be listed and revoked from the active account device', async () => {
  const [worker, bridge] = await Promise.all([read('cloud/telegram-worker/src/index.js'), read('telegram-ledger.js')]);
  assert.match(worker, /url\.pathname===\"\/api\/devices\"&&req\.method===\"GET\"/);
  assert.match(worker, /url\.pathname===\"\/api\/devices\/revoke\"&&req\.method===\"POST\"/);
  assert.match(worker, /UPDATE devices SET active=0 WHERE id=\? AND active=1/);
  assert.match(worker, /if\(target===deviceId\)return json/);
  assert.match(bridge, /data-hes-tg=\"devices\"/);
  assert.match(bridge, /data-hes-tg-revoke=/);
  assert.match(bridge, /call\('\/api\/devices\/revoke','POST'/);
});


test('v132 service worker refreshes the old app shell without clearing financial storage', async () => {
  const [html, sw, workflow] = await Promise.all([
    read('index.html'), read('sw-v132.js'), read('.github/workflows/build.yml')
  ]);
  assert.match(html, /register\('\.\/sw-v132\.js'/);
  assert.match(html, /updateViaCache:'none'/);
  assert.match(html, /_hesfresh','132'/);
  assert.match(sw, /hesabino-v132-network-first/);
  assert.match(sw, /cache:'no-store'/);
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.match(sw, /key\.startsWith\('hesabino-'\)/);
  assert.match(workflow, /cp sw-v132\.js www\/sw-v132\.js/);
  assert.match(workflow, /cp sw-v132\.js www\/sw\.js/);
  assert.doesNotMatch(sw, /localStorage\.clear|localStorage\.removeItem/);
});

test('v132 HTML metadata contains real lines and activation listener is registered before skip', async () => {
  const html = await read('index.html');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.doesNotMatch(head, /\\\\n/);
  const listener = html.indexOf("addEventListener('controllerchange',reloadOnce");
  const skip = html.indexOf("reg.waiting.postMessage('skip')");
  assert.ok(listener >= 0 && skip >= 0 && listener < skip,
    'controllerchange listener must be attached before asking the waiting worker to skip');
});
