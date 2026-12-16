/* Hesabino smart reports, duplicate checks and native finance widget bridge. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
const originalAlerts=alerts;
alerts=function(){
 const out=originalAlerts();
 const seen=new Map();
 (S.tx||[]).forEach(x=>{
  if(!x||!x.d||!['inc','exp','ins','debt','sav'].includes(x.k))return;
  const title=String(x.t||'').trim().replace(/\s+/g,' ').toLowerCase();
  const key=[x.k,Math.round(Number(x.a)||0),title,x.d].join('|');
  seen.set(key,(seen.get(key)||0)+1);
 });
 const duplicates=[...seen.entries()].filter(x=>x[1]>1);
 if(duplicates.length){
  out.unshift({c:'var(--rd)',t:'احتمال ثبت تراکنش تکراری',s:fa(duplicates.length)+' مورد با عنوان، مبلغ و تاریخ یکسان پیدا شد؛ قبل از حذف بررسی کنید.',b:'بررسی تراکنش‌ها',at:'data-a="list" data-k="all"'});
 }
 return out;
};
const baseRep=repSheet;
function vpnReport(m){
 m=m||cur;
 const sales=(S.vs||[]).filter(x=>mk(x.d)===m);
 const allCosts=(S.vx||[]).filter(x=>mk(x.d)===m);
 const isLegacyTelegramSubscription=x=>!!(x&&x.telegram&&/(?:اشتراک|تمدید).*(?:با\s*موفقیت|موفقیت)|با\s*موفقیت.*(?:تمدید|ساخته)/i.test(String(x.t||'')));
 const excludedCosts=allCosts.filter(isLegacyTelegramSubscription);
 const costs=allCosts.filter(x=>!isLegacyTelegramSubscription(x));
 const revenue=sales.reduce((n,x)=>n+(+x.sale||0),0);
 const received=sales.reduce((n,x)=>n+(+x.paid||0),0);
 const purchase=sales.reduce((n,x)=>n+(+x.cost||0),0);
 const extra=costs.reduce((n,x)=>n+(+x.a||0),0);
 const net=revenue-purchase-extra;
 const ml=(months().find(x=>x.m===m)||{}).l||m;
 const card=(l,v,c)=>'<div class="item g" style="display:block;margin:0;padding:12px"><small style="color:var(--mu)">'+l+'</small><b style="display:block;margin-top:4px;color:'+c+'">'+v+'</b></div>';
 const detail=costs.length?costs.map(x=>'<div class="item g"><div class="m"><b>'+esc(x.t)+'</b><small>'+jf(x.d,{day:'numeric',month:'long'})+'</small></div><b style="color:var(--rd)">'+fa(x.a)+'</b></div>').join(''):'<div class="empty">هزینه‌ای ثبت نشده است.</div>';
 open('<h2>گزارش مستقل فروش VPN</h2><div class="reportPager" style="display:flex;gap:7px;margin-bottom:12px"><button class="btn s" data-report-scope="shop" style="flex:1">مغازه</button><button class="btn s" data-report-scope="personal" style="flex:1">شخصی</button><button class="btn s" style="flex:1;background:var(--pr)">VPN</button></div><select class="f" id="reportMonth">'+months().map(x=>'<option value="'+x.m+'"'+(x.m===m?' selected':'')+'>'+x.l+'</option>').join('')+'</select><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+card('فروش ثبت‌شده',fa(revenue)+' تومان','var(--gr)')+card('مبلغ دریافت‌شده',fa(received)+' تومان','var(--gr)')+card('هزینه خرید سرویس',fa(purchase)+' تومان','var(--rd)')+card('هزینه جانبی',fa(extra)+' تومان','var(--rd)')+card('سود خالص VPN',fa(net)+' تومان',net>=0?'var(--pr)':'var(--rd)')+card('مانده از مشتری‌ها',fa(Math.max(0,revenue-received))+' تومان','var(--or)')+'</div><h3 style="margin:16px 0 8px">هزینه‌های VPN</h3>'+detail+(excludedCosts.length?'<div class="item g" style="display:block;margin-top:10px;border-color:var(--or)"><b style="color:var(--or)">بررسی یک هزینه قدیمی</b><p class="empty">'+fa(excludedCosts.length)+' پیام تمدید اشتراک تلگرام قبلاً اشتباهاً به‌عنوان هزینه ثبت شده بود؛ از محاسبه سود کنار گذاشته شد و اطلاعات اصلی حذف نشده است.</p></div>':'')+'<small style="display:block;color:var(--mu);margin-top:12px">این گزارش فقط از دفتر مستقل VPN محاسبه شده و در درآمد و هزینه حساب‌های بانکی وارد نمی‌شود.</small><div style="margin-top:12px">'+shr('گزارش VPN · '+ml+'\nفروش: '+fa(revenue)+' تومان\nدریافتی: '+fa(received)+' تومان\nخرید سرویس: '+fa(purchase)+' تومان\nهزینه جانبی: '+fa(extra)+' تومان\nسود خالص: '+fa(net)+' تومان')+'</div>');
 const p=document.querySelector('#sh #reportMonth');if(p)p.onchange=()=>vpnReport(p.value);
 const rp=document.querySelector('#sh .reportPager');if(rp)rp.querySelectorAll('[data-report-scope]').forEach(b=>b.onclick=()=>baseRep(m,b.dataset.reportScope));
}
repSheet=function(m,scope){
 if(scope==='vpn')return vpnReport(m);
 baseRep(m,scope);
 const head=document.querySelector('#sh h2');
 const pager=document.querySelector('#sh .reportPager');
 if(pager&&!pager.querySelector('[data-report-scope="vpn"]')){
  const b=document.createElement('button');b.className='btn s';b.textContent='VPN';b.dataset.reportScope='vpn';b.style.flex='1';pager.appendChild(b);b.onclick=()=>vpnReport(m||cur);
 }
 if(head&&!document.querySelector('#sh [data-smart-period]')){
  const bar=document.createElement('div');bar.dataset.smartPeriod='1';bar.className='row';bar.style.cssText='gap:7px;margin:0 0 12px;flex-wrap:wrap';
  bar.innerHTML='<button class="btn s" data-smart-range="day">امروز</button><button class="btn s" data-smart-range="week">۷ روز اخیر</button><button class="btn s" data-smart-range="forecast">پیش‌بینی ماه</button>';
  head.insertAdjacentElement('afterend',bar);
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-smart-range]');if(b){if(b.dataset.smartRange==='forecast')smartForecast();else periodReport(b.dataset.smartRange,scope||'shop')}});
 }
};
function periodReport(range,scope){
 const today=D(),start=range==='day'?today:D(-6);
 const tx=(S.tx||[]).filter(x=>x.d>=start&&x.d<=today&&['inc','exp'].includes(x.k));
 const accounts=S.ba||[];
 const accountScope=id=>{const a=accounts.find(x=>x.id===id);if(!a)return 'personal';return (a.bank==='بلو'||a.bank==='پست بانک'||/بلو|blu|پست بانک|post bank/i.test((a.n||'')+' '+(a.bank||'')))?'shop':(a.scope||'personal')};
 let income=0,expense=0,extra=0,cost=0,revenue=0;
 if(scope==='vpn'){
  const ss=(S.vs||[]).filter(x=>x.d>=start&&x.d<=today),xx=(S.vx||[]).filter(x=>x.d>=start&&x.d<=today);
  revenue=ss.reduce((n,x)=>n+(+x.sale||0),0);cost=ss.reduce((n,x)=>n+(+x.cost||0),0);extra=xx.reduce((n,x)=>n+(+x.a||0),0);
  income=revenue;expense=cost+extra;
 }else{
  const chosen=tx.filter(x=>accountScope(x.acc)===scope);
  income=chosen.filter(x=>x.k==='inc').reduce((n,x)=>n+(+x.a||0),0);
  expense=chosen.filter(x=>x.k==='exp').reduce((n,x)=>n+(+x.a||0),0);
  if(typeof TFS==='function')TFS().filter(x=>x.d>=start&&x.d<=today).forEach(x=>{if(accountScope(x.t)===scope)income+=+x.a||0;if(accountScope(x.f)===scope)expense+=+x.a||0});
 }
 const label=range==='day'?'امروز':'۷ روز اخیر',scopeName=scope==='shop'?'مغازه':scope==='personal'?'شخصی':'فروش VPN';
 const card=(l,v,c)=>'<div class="item g" style="display:block;margin:0;padding:12px"><small style="color:var(--mu)">'+l+'</small><b style="display:block;margin-top:4px;color:'+c+'">'+v+'</b></div>';
 open('<h2>گزارش '+label+'</h2><div class="tabs"><button class="'+(scope==='shop'?'on':'')+'" data-smart-scope="shop">مغازه</button><button class="'+(scope==='personal'?'on':'')+'" data-smart-scope="personal">شخصی</button><button class="'+(scope==='vpn'?'on':'')+'" data-smart-scope="vpn">VPN</button></div><p style="color:var(--mu);font-size:12px">'+scopeName+' · '+jf(start,{day:'numeric',month:'long'})+' تا '+jf(today,{day:'numeric',month:'long',year:'numeric'})+'</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+card(scope==='vpn'?'فروش':'درآمد',fa(income)+' تومان','var(--gr)')+card(scope==='vpn'?'خرید و هزینه':'هزینه',fa(expense)+' تومان','var(--rd)')+card('مانده',fa(income-expense)+' تومان','var(--pr)')+'</div><button class="btn" style="margin-top:14px" data-smart-back="1">بازگشت به گزارش ماهانه</button>');
 document.querySelectorAll('#sh [data-smart-scope]').forEach(b=>b.onclick=()=>periodReport(range,b.dataset.smartScope));
 const back=document.querySelector('#sh [data-smart-back]');if(back)back.onclick=()=>repSheet(cur,scope==='vpn'?'shop':scope);
}
function syncWidget(){
 try{
  const cap=window.Capacitor,plugin=cap&&cap.Plugins&&cap.Plugins.FinanceWidget;
  if(!plugin||!S)return;
  const month=mk(D()),income=(S.tx||[]).filter(x=>x.k==='inc'&&mk(x.d)===month).reduce((n,x)=>n+(+x.a||0),0);
  const expense=(S.tx||[]).filter(x=>x.k==='exp'&&mk(x.d)===month).reduce((n,x)=>n+(+x.a||0),0);
  const balance=(S.tx||[]).filter(x=>x.k==='inc').reduce((n,x)=>n+(+x.a||0),0)-(S.tx||[]).filter(x=>x.k==='exp').reduce((n,x)=>n+(+x.a||0),0)+(S.ba||[]).reduce((n,x)=>n+(+x.open||0),0);
  plugin.updateSummary({balance,income,expense}).catch(()=>{});
 }catch(_){}
}
window.hesSyncFinanceWidget=syncWidget;
// Keep the Android home-screen summary widget in step with every successful app render/save.
try{const baseRender=render;render=function(){const out=baseRender.apply(this,arguments);syncWidget();return out}}catch(_){}
window.addEventListener('load',()=>setTimeout(syncWidget,800),{once:true});
window.addEventListener('pageshow',()=>setTimeout(syncWidget,250));
window.addEventListener('focus',()=>setTimeout(syncWidget,250));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncWidget()});
if(typeof window.settingsTilesHTML==='function'){
 const oldSettings=window.settingsTilesHTML;
 window.settingsTilesHTML=function(){return oldSettings()+'<div class="set g"><span>📊 ویجت مالی صفحه اصلی</span><button class="btn s" data-v="financewidgetopen">افزودن</button></div>'};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v="financewidgetopen"]');if(!b)return;
 open('<button class="link" data-a="set">‹ بازگشت به تنظیمات</button><h2>ویجت مالی حسابینو</h2><div class="item g" style="display:block"><p class="empty">موجودی کل، درآمد ماه و هزینه ماه را روی صفحه اصلی اندروید نمایش می‌دهد. اطلاعات ویجت از داده‌های همین دستگاه به‌روزرسانی می‌شود و برای نمایش آن اینترنت لازم نیست.</p><button class="btn" data-v="financewidgetpin">افزودن ویجت مالی</button></div>');
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-v="financewidgetpin"]');if(!b)return;
 const p=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.FinanceWidget;
 if(!p)return toast('این قابلیت در APK جدید فعال می‌شود');
 try{const r=await p.pinSummaryWidget();toast(r.requested?'درخواست افزودن ویجت ارسال شد؛ تأیید لانچر را بزنید':'لانچر گوشی افزودن مستقیم را پشتیبانی نمی‌کند؛ از فهرست ویجت‌ها حسابینو را انتخاب کنید')}catch(_){toast('افزودن ویجت انجام نشد')}
});

// Daily on-device recovery snapshot: excludes credentials and keeps current security settings on restore.
if(typeof window.backupOnlyHTML==='function'){
 const backupBase=window.backupOnlyHTML;
 window.backupOnlyHTML=function(){
  return backupBase()+'<div class="item g" style="display:block"><b>نسخه پشتیبان خودکار</b><p class="empty">یک نسخه روزانه از اطلاعات مالی روی همین دستگاه نگهداری می‌شود؛ برای انتقال به گوشی دیگر، فایل پشتیبان دستی را هم ذخیره کنید.</p><button class="btn s" data-v="autorestore">بازیابی آخرین نسخه خودکار</button></div>';
 };
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v="autorestore"]');if(!b)return;
 try{
  const raw=localStorage.getItem('hesabino-auto-backup-v1');
  const o=raw&&JSON.parse(raw);
  if(!o||!Array.isArray(o.tx))throw new Error('invalid');
  if(!confirm('بازیابی نسخه خودکار، اطلاعات فعلی را جایگزین می‌کند. نسخه اضطراری ذخیره و ادامه داده شود؟'))return;
  const emergency={...S};delete emergency.pin;delete emergency.bio;delete emergency.bioId;delete emergency.tg;localStorage.setItem('hesabino-pre-restore-v1',JSON.stringify(emergency));
  const keep={pin:S.pin,bio:S.bio,bioId:S.bioId,tg:S.tg,sfh:S.sfh,px:S.px};
  S=o;Object.keys(keep).forEach(k=>{if(keep[k]!==undefined)S[k]=keep[k]});
  S.vc=S.vc||[];S.vp=S.vp||[];S.vs=S.vs||[];S.vx=S.vx||[];S.tf=S.tf||[];S.ba=S.ba||[];
  if(save()===false)throw new Error('save failed');if(typeof render==='function')render();if(typeof close==='function')close();
  if(typeof toast==='function')toast('آخرین نسخه خودکار بازیابی شد');
 }catch(_){if(typeof toast==='function')toast('نسخه پشتیبان خودکار معتبری پیدا نشد')}
});
function smartForecast(){
 const now=D(),[jy,jm,jd]=jp(now),days=jLastDay(jy,jm),key=mk(now);
 const rows=(S.tx||[]).filter(x=>mk(x.d)===key&&['inc','exp'].includes(x.k));
 const income=rows.filter(x=>x.k==='inc').reduce((n,x)=>n+(+x.a||0),0);
 const expense=rows.filter(x=>x.k==='exp').reduce((n,x)=>n+(+x.a||0),0);
 const elapsed=Math.max(1,jd),remain=Math.max(0,days-jd);
 const forecastExpense=Math.round(expense/elapsed*days);
 const forecastIncome=Math.round(income/elapsed*days);
 const budget=+S.bud||0,projectedNet=forecastIncome-forecastExpense;
 const money=n=>fa(Math.round(n))+' تومان';
 const pct=budget?Math.round(forecastExpense/budget*100):0;
 open('<h2>پیش‌بینی پایان ماه</h2><p class="empty">برآورد بر اساس میانگین روزانه تراکنش‌های ثبت‌شده تا امروز است؛ تضمین یا پیش‌بینی قطعی نیست.</p><div class="item g"><small>درآمد پیش‌بینی‌شده</small><b style="display:block;color:var(--gr)">'+money(forecastIncome)+'</b></div><div class="item g"><small>هزینه پیش‌بینی‌شده</small><b style="display:block;color:var(--rd)">'+money(forecastExpense)+'</b></div><div class="item g"><small>مانده احتمالی</small><b style="display:block;color:var(--pr)">'+money(projectedNet)+'</b></div>'+(budget?'<div class="item g"><small>مصرف پیش‌بینی‌شده از بودجه</small><b style="display:block">'+pct.toLocaleString('fa-IR')+'٪ · '+money(Math.max(0,budget-forecastExpense))+' باقی‌مانده احتمالی</b></div>':'<p class="empty">برای مقایسه با بودجه، مبلغ بودجه ماهانه را در تنظیمات ثبت کنید.</p>')+'<p class="empty">روز '+fa(jd)+' از '+fa(days)+' · '+fa(remain)+' روز باقی‌مانده</p>');
}

})();

/* Management dashboard: bank ledger scopes and isolated VPN ledger stay separate. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof open!=='function'||typeof months!=='function')return;
function previousMonth(m){
 const p=String(m||cur).split('-').map(Number),y=p[0],n=p[1];
 return n===1?(y-1)+'-12':y+'-'+(n-1);
}
function managerAccountScope(id){
 const a=(S.ba||[]).find(x=>String(x.id)===String(id));
 if(!a)return 'personal';
 const bank=String((a.bank||'')+' '+(a.n||'')).toLowerCase();
 if(a.scope==='shop'||/بلو|blu|پست بانک|post bank/.test(bank))return 'shop';
 return 'personal';
}
function managerTotals(m,scope){
 const bankRows=(S.tx||[]).filter(x=>mk(x.d)===m&&['inc','exp'].includes(x.k));
 const vpnSales=(S.vs||[]).filter(x=>mk(x.d)===m);
 const vpnCosts=(S.vx||[]).filter(x=>mk(x.d)===m);
 let income=0,expense=0,categories={};
 function addExpense(label,n){n=Number(n)||0;if(n>0)categories[label]=(categories[label]||0)+n;}
 if(scope==='vpn'||scope==='business'){
  const revenue=vpnSales.reduce((n,x)=>n+(Number(x.sale)||0),0);
  const purchase=vpnSales.reduce((n,x)=>n+(Number(x.cost)||0),0);
  const extra=vpnCosts.reduce((n,x)=>n+(Number(x.a)||0),0);
  income+=revenue;expense+=purchase+extra;
  addExpense('خرید سرویس VPN',purchase);addExpense('هزینه جانبی VPN',extra);
 }
 if(scope!=='vpn'){
  const selected=bankRows.filter(x=>managerAccountScope(x.acc)===(scope==='business'?'shop':scope));
  income+=selected.filter(x=>x.k==='inc').reduce((n,x)=>n+(Number(x.a)||0),0);
  const costs=selected.filter(x=>x.k==='exp');
  expense+=costs.reduce((n,x)=>n+(Number(x.a)||0),0);
  costs.forEach(x=>addExpense(x.cat||'سایر هزینه‌ها',x.a));
 }
 return {income:income,expense:expense,net:income-expense,categories:categories};
}
function managerDashboard(scope,month){
 scope=scope||'business';month=month||cur;
 const opts=months();
 const scopes=[['business','کسب‌وکار'],['shop','مغازه'],['personal','شخصی'],['vpn','VPN']];
 const data=managerTotals(month,scope),prev=managerTotals(previousMonth(month),scope);
 const label=(opts.find(x=>x.m===month)||{}).l||month;
 const prevLabel=(opts.find(x=>x.m===previousMonth(month))||{}).l||previousMonth(month);
 const pct=prev.income?Math.round((data.income-prev.income)/prev.income*100):null;
 const fmt=n=>fa(Math.round(n))+' تومان';
 const cats=Object.entries(data.categories).sort((a,b)=>b[1]-a[1]);
 const maxCat=Math.max(1,...cats.map(x=>x[1]));
 const trend=opts.slice().reverse().map(x=>({label:x.s,month:x.m,data:managerTotals(x.m,scope)}));
 const maxTrend=Math.max(1,...trend.map(x=>Math.max(x.data.income,x.data.expense)));
 const bars=trend.map(x=>{
  const ih=Math.max(2,Math.round(x.data.income/maxTrend*76));
  const eh=Math.max(2,Math.round(x.data.expense/maxTrend*76));
  return '<div style="flex:1;min-width:0;text-align:center"><div style="height:84px;display:flex;align-items:flex-end;justify-content:center;gap:3px"><i title="درآمد '+fmt(x.data.income)+'" style="display:block;width:11px;height:'+ih+'px;background:var(--gr);border-radius:5px 5px 2px 2px"></i><i title="هزینه '+fmt(x.data.expense)+'" style="display:block;width:11px;height:'+eh+'px;background:var(--rd);border-radius:5px 5px 2px 2px"></i></div><small style="display:block;color:var(--mu);font-size:10px;white-space:nowrap">'+esc(x.label)+'</small></div>';
 }).join('');
 const cards=[
  ['درآمد / فروش',fmt(data.income),'var(--gr)'],
  ['هزینه / بهای تمام‌شده',fmt(data.expense),'var(--rd)'],
  ['مانده عملیاتی',fmt(data.net),data.net>=0?'var(--pr)':'var(--rd)']
 ];
 const cardHtml=cards.map(x=>'<div class="item g" style="display:block;margin:0;padding:12px;min-width:0"><small style="color:var(--mu)">'+x[0]+'</small><b style="display:block;margin-top:6px;color:'+x[2]+';font-size:14px;overflow-wrap:anywhere">'+x[1]+'</b></div>').join('');
 const compare='<div class="item g" style="display:block"><b>مقایسه با ماه قبل</b><div class="row" style="margin-top:9px"><small style="color:var(--mu)">درآمد ماه قبل · '+esc(prevLabel)+'</small><b>'+fmt(prev.income)+'</b></div><div class="row" style="margin-top:7px"><small style="color:var(--mu)">تغییر درآمد</small><b style="color:'+(pct===null?'var(--mu)':pct>=0?'var(--gr)':'var(--rd)')+'">'+(pct===null?'داده کافی نیست':(pct>0?'+':'')+pct.toLocaleString('fa-IR')+'٪')+'</b></div><div class="row" style="margin-top:7px"><small style="color:var(--mu)">مانده ماه قبل</small><b>'+fmt(prev.net)+'</b></div></div>';
 const categoryHtml=cats.length?cats.slice(0,5).map(x=>'<div style="margin:9px 0"><div class="row"><small>'+esc(x[0])+'</small><small>'+fmt(x[1])+'</small></div><div class="bar" style="margin:5px 0 0"><i style="width:'+Math.max(2,Math.round(x[1]/maxCat*100))+'%;background:var(--rd)"></i></div></div>').join(''):'<div class="empty">برای این ماه هزینه‌ای ثبت نشده است.</div>';
 const note=scope==='business'?'شامل دفتر مغازه و دفتر مستقل VPN است؛ حساب شخصی در این جمع وارد نشده.':scope==='vpn'?'محاسبه فقط از دفتر مستقل VPN انجام شده و با گردش بانکی ترکیب نشده.':'فقط تراکنش‌های بانکی همین بخش محاسبه شده‌اند؛ انتقال‌های داخلی درآمد یا هزینه نیستند.';
 open('<h2>داشبورد مدیریتی</h2><div class="tabs">'+scopes.map(x=>'<button class="'+(scope===x[0]?'on':'')+'" data-manager-scope="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><select class="f" id="managerMonth" aria-label="انتخاب ماه">'+opts.map(x=>'<option value="'+x.m+'"'+(x.m===month?' selected':'')+'>'+x.l+'</option>').join('')+'</select><p style="font-size:12px;color:var(--mu);margin:0 2px 10px">'+esc(label)+'</p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">'+cardHtml+'</div>'+compare+'<div class="ch g"><div class="row"><h3>روند شش‌ماهه</h3><div class="lg"><span><i style="background:var(--gr)"></i>درآمد</span><span><i style="background:var(--rd)"></i>هزینه</span></div></div><div style="display:flex;align-items:flex-end;gap:7px;margin-top:14px">'+bars+'</div></div><div class="ch g"><h3>بیشترین دسته‌های هزینه</h3>'+categoryHtml+'</div><p class="empty" style="font-size:11px;padding:8px 2px">'+note+'</p>');
 const sel=document.querySelector('#sh #managerMonth');
 if(sel)sel.addEventListener('change',()=>managerDashboard(scope,sel.value));
 document.querySelectorAll('#sh [data-manager-scope]').forEach(b=>b.addEventListener('click',()=>managerDashboard(b.dataset.managerScope,month)));
}
const baseMore=typeof moreSheet==='function'?moreSheet:null;
if(baseMore){
 moreSheet=function(){
  baseMore();
  const grid=document.querySelector('#sh .tiles');
  if(grid&&!grid.querySelector('[data-v="manager"]')){
   const tile=document.createElement('button');
   tile.className='tile g';tile.setAttribute('data-v','manager');
   tile.innerHTML='<div class="ti" style="background:rgba(49,95,232,.14)">'+(typeof ic2==='function'?ic2('bar','var(--pr)'):'📊')+'</div><b>داشبورد مدیریتی</b><small style="color:var(--pr)">تحلیل عملکرد</small>';
   grid.insertBefore(tile,grid.firstChild);
  }
 };
}
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-v="manager"]');
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 managerDashboard('business',cur);
},true);
window.hesabinoManagerDashboard=managerDashboard;
})();
