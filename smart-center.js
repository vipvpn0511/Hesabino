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
 const costs=(S.vx||[]).filter(x=>mk(x.d)===m);
 const revenue=sales.reduce((n,x)=>n+(+x.sale||0),0);
 const received=sales.reduce((n,x)=>n+(+x.paid||0),0);
 const purchase=sales.reduce((n,x)=>n+(+x.cost||0),0);
 const extra=costs.reduce((n,x)=>n+(+x.a||0),0);
 const net=revenue-purchase-extra;
 const ml=(months().find(x=>x.m===m)||{}).l||m;
 const card=(l,v,c)=>'<div class="item g" style="display:block;margin:0;padding:12px"><small style="color:var(--mu)">'+l+'</small><b style="display:block;margin-top:4px;color:'+c+'">'+v+'</b></div>';
 const detail=costs.length?costs.map(x=>'<div class="item g"><div class="m"><b>'+esc(x.t)+'</b><small>'+jf(x.d,{day:'numeric',month:'long'})+'</small></div><b style="color:var(--rd)">'+fa(x.a)+'</b></div>').join(''):'<div class="empty">هزینه‌ای ثبت نشده است.</div>';
 open('<h2>گزارش مستقل فروش VPN</h2><div class="reportPager" style="display:flex;gap:7px;margin-bottom:12px"><button class="btn s" data-report-scope="shop" style="flex:1">مغازه</button><button class="btn s" data-report-scope="personal" style="flex:1">شخصی</button><button class="btn s" style="flex:1;background:var(--pr)">VPN</button></div><select class="f" id="reportMonth">'+months().map(x=>'<option value="'+x.m+'"'+(x.m===m?' selected':'')+'>'+x.l+'</option>').join('')+'</select><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+card('فروش ثبت‌شده',fa(revenue)+' تومان','var(--gr)')+card('مبلغ دریافت‌شده',fa(received)+' تومان','var(--gr)')+card('هزینه خرید سرویس',fa(purchase)+' تومان','var(--rd)')+card('هزینه جانبی',fa(extra)+' تومان','var(--rd)')+card('سود خالص VPN',fa(net)+' تومان',net>=0?'var(--pr)':'var(--rd)')+card('مانده از مشتری‌ها',fa(Math.max(0,revenue-received))+' تومان','var(--or)')+'</div><h3 style="margin:16px 0 8px">هزینه‌های VPN</h3>'+detail+'<small style="display:block;color:var(--mu);margin-top:12px">این گزارش فقط از دفتر مستقل VPN محاسبه شده و در درآمد و هزینه حساب‌های بانکی وارد نمی‌شود.</small><div style="margin-top:12px">'+shr('گزارش VPN · '+ml+'\nفروش: '+fa(revenue)+' تومان\nدریافتی: '+fa(received)+' تومان\nخرید سرویس: '+fa(purchase)+' تومان\nهزینه جانبی: '+fa(extra)+' تومان\nسود خالص: '+fa(net)+' تومان')+'</div>');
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
window.addEventListener('load',()=>setTimeout(syncWidget,800),{once:true});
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
  const keep={pin:S.pin,bio:S.bio,bioId:S.bioId,tg:S.tg,sfh:S.sfh,px:S.px};
  S=o;Object.keys(keep).forEach(k=>{if(keep[k]!==undefined)S[k]=keep[k]});
  S.vc=S.vc||[];S.vp=S.vp||[];S.vs=S.vs||[];S.vx=S.vx||[];S.tf=S.tf||[];S.ba=S.ba||[];
  save();if(typeof render==='function')render();if(typeof close==='function')close();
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