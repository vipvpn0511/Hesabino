/* Hesabino business tools: real shop/VPN profit, bank reconciliation, printable invoices and recurring reminders. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function'||typeof open!=='function')return;
const $=q=>document.querySelector(q);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(String(v??0).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.-]/g,''))||0;
const money=v=>Math.round(Number(v)||0).toLocaleString('fa-IR')+' تومان';
const ensure=()=>{S.tx=Array.isArray(S.tx)?S.tx:[];S.ba=Array.isArray(S.ba)?S.ba:[];S.vs=Array.isArray(S.vs)?S.vs:[];S.vx=Array.isArray(S.vx)?S.vx:[];S.invoices=Array.isArray(S.invoices)?S.invoices:[];S.recon=Array.isArray(S.recon)?S.recon:[];S.recurring=Array.isArray(S.recurring)?S.recurring:[];S.invoiceSeq=Number(S.invoiceSeq)||1001};
const today=()=>typeof D==='function'?D():new Date().toISOString().slice(0,10);
const currentMonth=()=>typeof mk==='function'?mk(today()):today().slice(0,7);
const monthOptions=()=>typeof months==='function'?months():[{m:currentMonth(),l:currentMonth()}];
function accountScope(id){
 const a=S.ba.find(x=>String(x.id)===String(id));
 if(!a)return 'personal';
 const s=String((a.bank||'')+' '+(a.n||'')).toLowerCase();
 if(a.scope==='shop'||/بلو|blu|پست بانک|post bank/.test(s))return 'shop';
 return 'personal';
}
function isLegacyVpnCost(x){return !!(x&&x.telegram&&/(?:اشتراک|تمدید).*(?:با\s*موفقیت|موفقیت)|با\s*موفقیت.*(?:تمدید|ساخته)/i.test(String(x.t||'')))}
function profitData(m){
 ensure();
 const rows=S.tx.filter(x=>['inc','exp'].includes(x.k)&&(!m||((typeof mk==='function'?mk(x.d):String(x.d||'').slice(0,7))===m))&&!x.vpnSale&&accountScope(x.acc)==='shop');
 const shopIncome=rows.filter(x=>x.k==='inc').reduce((a,x)=>a+n(x.a),0);
 const shopExpense=rows.filter(x=>x.k==='exp').reduce((a,x)=>a+n(x.a),0);
 const sales=S.vs.filter(x=>!m||(typeof mk==='function'?mk(x.d):String(x.d||'').slice(0,7))===m);
 const costs=S.vx.filter(x=>(!m||(typeof mk==='function'?mk(x.d):String(x.d||'').slice(0,7))===m)&&!isLegacyVpnCost(x));
 const vpnRevenue=sales.reduce((a,x)=>a+n(x.sale),0);
 const vpnPurchase=sales.reduce((a,x)=>a+n(x.cost),0);
 const vpnExtra=costs.reduce((a,x)=>a+n(x.a),0);
 return {shopIncome,shopExpense,vpnRevenue,vpnPurchase,vpnExtra,totalIncome:shopIncome+vpnRevenue,totalExpense:shopExpense+vpnPurchase+vpnExtra,net:shopIncome+vpnRevenue-shopExpense-vpnPurchase-vpnExtra,sales:sales.length,legacyExcluded:S.vx.filter(x=>(!m||(typeof mk==='function'?mk(x.d):String(x.d||'').slice(0,7))===m)&&isLegacyVpnCost(x)).length};
}
function profitScreen(m){
 ensure();m=m||currentMonth();const d=profitData(m),label=(monthOptions().find(x=>x.m===m)||{}).l||m;
 const card=(t,v,c)=>'<div class="item g" style="display:block;margin:0;padding:12px"><small style="color:var(--mu)">'+t+'</small><b style="display:block;margin-top:5px;color:'+c+'">'+money(v)+'</b></div>';
 open('<h2>سود واقعی کسب‌وکار</h2><p class="empty">محاسبه جداگانه دفتر مغازه و پنل VPN؛ فروش‌های VPN که در دفتر اصلی هم ثبت شده‌اند دوباره شمرده نمی‌شوند.</p><select class="f" id="hesProfitMonth">'+monthOptions().map(x=>'<option value="'+esc(x.m)+'"'+(x.m===m?' selected':'')+'>'+esc(x.l)+'</option>').join('')+'</select><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+card('درآمد مغازه',d.shopIncome,'var(--gr)')+card('هزینه مغازه',d.shopExpense,'var(--rd)')+card('فروش VPN',d.vpnRevenue,'var(--gr)')+card('هزینه خرید و جانبی VPN',d.vpnPurchase+d.vpnExtra,'var(--rd)')+card('کل درآمد',d.totalIncome,'var(--gr)')+card('کل هزینه',d.totalExpense,'var(--rd)')+card('سود خالص واقعی',d.net,d.net>=0?'var(--pr)':'var(--rd)')+'</div><p class="empty">'+esc(label)+' · '+d.sales.toLocaleString('fa-IR')+' فروش VPN'+(d.legacyExcluded?' · '+d.legacyExcluded.toLocaleString('fa-IR')+' هزینه قدیمی مشکوک از محاسبه کنار گذاشته شد':'')+'</p><small style="color:var(--mu)">انتقال بین حساب‌ها، پس‌انداز و بدهی به‌عنوان درآمد یا هزینه عملیاتی شمرده نمی‌شوند. تراکنش‌های مغازه باید به حساب بانکی مغازه متصل باشند تا در سود مغازه لحاظ شوند.</small>');
 const sel=$('#hesProfitMonth');if(sel)sel.onchange=()=>profitScreen(sel.value);
}
function ledgerBalance(a){
 try{if(typeof abal==='function')return n(abal(a))}catch(_){}
 const tx=S.tx.filter(x=>String(x.acc)===String(a.id)&&['inc','exp'].includes(x.k));
 return n(a.open)+tx.filter(x=>x.k==='inc').reduce((s,x)=>s+n(x.a),0)-tx.filter(x=>x.k==='exp').reduce((s,x)=>s+n(x.a),0);
}
function reconcileScreen(){
 ensure();const accounts=S.ba;
 const opts=accounts.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.n||a.bank||'حساب بانکی')+' · '+esc(a.bank||'')+'</option>').join('');
 const rows=S.recon.slice().reverse().slice(0,20).map(x=>'<div class="item g" style="display:block"><div class="row"><b>'+esc(x.accountName)+'</b><small>'+esc(x.atLabel||x.date)+'</small></div><div class="row"><span>دفتر حسابینو</span><b>'+money(x.expected)+'</b></div><div class="row"><span>مانده واقعی بانک</span><b>'+money(x.actual)+'</b></div><div class="row"><span>اختلاف</span><b style="color:'+(x.diff===0?'var(--gr)':'var(--or)')+'">'+money(x.diff)+'</b></div></div>').join('');
 open('<h2>مغایرت‌گیری حساب بانکی</h2><p class="empty">مانده ثبت‌شده در حسابینو را با موجودی واقعی اپلیکیشن بانک مقایسه کن. این ابزار هیچ تراکنشی را خودکار ایجاد یا حذف نمی‌کند.</p>'+(accounts.length?'<select class="f" id="hesReconAccount">'+opts+'</select><div class="item g" id="hesReconExpected" style="display:block">مانده دفتر: '+money(ledgerBalance(accounts[0]))+'</div><input class="f" id="hesReconActual" inputmode="numeric" placeholder="مانده واقعی بانک به تومان"><button class="btn" data-bt="reconcile">ثبت نتیجه تطبیق</button>':'<div class="empty">ابتدا از بخش حساب بانکی، یک حساب تعریف کن.</div>')+'<h3>سوابق تطبیق</h3>'+(rows||'<div class="empty">هنوز مغایرت‌گیری ثبت نشده است.</div>'));
 const sel=$('#hesReconAccount'),show=()=>{const a=accounts.find(x=>String(x.id)===String(sel?.value));const el=$('#hesReconExpected');if(a&&el)el.textContent='مانده دفتر: '+money(ledgerBalance(a))};
 if(sel){sel.onchange=show;show()}
}
function invoiceHtml(x){
 const profile=S.invoiceProfile||{},shop=esc(profile.name||S.shopName||S.settings?.shopName||'حسابینو'),phone=esc(profile.phone||S.shopPhone||S.settings?.shopPhone||''),address=esc(profile.address||S.shopAddress||S.settings?.shopAddress||''),thankYou=esc(profile.thankYou||'از اعتماد شما سپاسگزاریم 🌷');
 const status=n(x.paid)>=n(x.amount)?'تسویه شده':'باقی‌مانده: '+money(n(x.amount)-n(x.paid));
 return '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>رسید '+esc(x.no)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;margin:0;padding:24px;color:#17233d;background:#fff}.paper{max-width:760px;margin:auto;border:1px solid #d8e0ee;border-radius:18px;padding:26px}.head{display:flex;justify-content:space-between;gap:12px;border-bottom:2px solid #245fd1;padding-bottom:18px}.brand{font-size:22px;font-weight:bold;color:#174a9e}.muted{color:#64748b;font-size:12px;line-height:2}.row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #e8edf5}.total{font-size:20px;font-weight:bold;color:#174a9e}.foot{text-align:center;margin-top:28px;color:#64748b;font-size:12px}@media print{body{padding:0}.paper{border:0}}</style><div class="paper"><div class="head"><div><div class="brand">'+shop+'</div><div class="muted">'+address+'<br>'+phone+'</div></div><div><b>فاکتور / رسید</b><div class="muted">شماره: '+esc(x.no)+'<br>تاریخ: '+esc(x.date)+'</div></div></div><div class="row"><span>مشتری</span><b>'+esc(x.customer)+'</b></div><div class="row"><span>شماره تماس</span><b>'+esc(x.phone||'—')+'</b></div><div class="row"><span>شرح خدمات / کالا</span><b>'+esc(x.description)+'</b></div><div class="row"><span>مبلغ کل</span><b>'+money(x.amount)+'</b></div><div class="row"><span>مبلغ پرداخت‌شده</span><b>'+money(x.paid)+'</b></div><div class="row"><span>وضعیت</span><b>'+esc(status)+'</b></div><div class="row total"><span>مانده قابل پرداخت</span><span>'+money(Math.max(0,n(x.amount)-n(x.paid)))+'</span></div><div class="foot">'+thankYou+'</div></div><script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></html>';
}
function invoicesScreen(){
 ensure();const profile=S.invoiceProfile||{name:S.shopName||'',phone:S.shopPhone||'',address:S.shopAddress||'',thankYou:'از اعتماد شما سپاسگزاریم 🌷'};const rows=S.invoices.slice().reverse().map(x=>'<div class="item g" style="display:block"><div class="row"><b>فاکتور '+esc(x.no)+'</b><small>'+esc(x.date)+'</small></div><div class="row"><span>'+esc(x.customer)+'</span><b>'+money(x.amount)+'</b></div><div class="row"><small>مانده</small><b>'+money(Math.max(0,n(x.amount)-n(x.paid)))+'</b></div><button class="btn s" data-bt="invoice-print" data-id="'+esc(x.id)+'">چاپ / ذخیره PDF</button></div>').join('');
 open('<h2>فاکتور و رسید حرفه‌ای</h2><div class="item g" style="display:block"><b>مشخصات سربرگ فاکتور</b><input class="f" id="hesInvBrand" value="'+esc(profile.name)+'" placeholder="نام مغازه / مجموعه"><input class="f" id="hesInvBrandPhone" value="'+esc(profile.phone)+'" placeholder="تلفن مغازه"><input class="f" id="hesInvBrandAddress" value="'+esc(profile.address)+'" placeholder="آدرس مغازه"><input class="f" id="hesInvThanks" value="'+esc(profile.thankYou)+'" placeholder="متن تشکر پایین فاکتور"><hr style="border:0;border-top:1px solid var(--gl);margin:12px 0"><b>مشخصات مشتری و خدمات</b><input class="f" id="hesInvCustomer" placeholder="نام مشتری"><input class="f" id="hesInvPhone" inputmode="tel" placeholder="شماره تماس (اختیاری)"><input class="f" id="hesInvDesc" placeholder="شرح تعمیر یا خدمات"><input class="f" id="hesInvAmount" inputmode="numeric" placeholder="مبلغ کل به تومان"><input class="f" id="hesInvPaid" inputmode="numeric" placeholder="مبلغ دریافتی (اختیاری)"><input class="f" id="hesInvDate" type="date" value="'+today()+'"><button class="btn" data-bt="invoice-create">ساخت فاکتور</button><small style="display:block;color:var(--mu);margin-top:8px">ساخت فاکتور به‌تنهایی درآمد بانکی ثبت نمی‌کند؛ دریافتی را جداگانه در دفتر تراکنش‌ها ثبت کن تا دوباره‌شماری نشود.</small></div><h3>فاکتورهای اخیر</h3>'+(rows||'<div class="empty">هنوز فاکتوری ثبت نشده است.</div>'));
}
function remindersScreen(){
 ensure();const rows=S.recurring.slice().sort((a,b)=>String(a.due).localeCompare(String(b.due))).map(x=>'<div class="item g" style="display:block"><div class="row"><b>'+esc(x.title)+'</b><small>'+esc(x.due)+'</small></div><div class="row"><span>'+esc(x.cadence)+'</span><b>'+money(x.amount)+'</b></div><div class="row"><button class="btn s" data-bt="reminder-paid" data-id="'+esc(x.id)+'">انجام شد / سررسید بعدی</button><button class="btn s" style="background:var(--rd)" data-bt="reminder-delete" data-id="'+esc(x.id)+'">حذف</button></div></div>').join('');
 open('<h2>یادآور اقساط و پرداخت‌های تکراری</h2><div class="item g" style="display:block"><input class="f" id="hesRemTitle" placeholder="عنوان؛ اجاره، اینترنت، قسط و..."><input class="f" id="hesRemAmount" inputmode="numeric" placeholder="مبلغ به تومان"><input class="f" id="hesRemDue" type="date" value="'+today()+'"><select class="f" id="hesRemCadence"><option>یک‌بار</option><option>ماهانه</option><option>هفتگی</option><option>سالانه</option></select><button class="btn" data-bt="reminder-create">ثبت یادآور</button></div><h3>پرداخت‌های برنامه‌ریزی‌شده</h3>'+(rows||'<div class="empty">یادآوری ثبت نشده است.</div>')+'<p class="empty">با جابه‌جایی سررسید، فقط یادآور به‌روزرسانی می‌شود و تراکنش مالی خودکار ساخته نمی‌شود. برای ثبت هزینه، آن را جداگانه در دفتر ثبت کن.</p>');
}
function addMonth(date,delta,unit){const d=new Date(date+'T12:00:00');if(unit==='ماهانه')d.setMonth(d.getMonth()+delta);else if(unit==='سالانه')d.setFullYear(d.getFullYear()+delta);else d.setDate(d.getDate()+delta);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
if(typeof window.settingsTilesHTML==='function'){
 const base=window.settingsTilesHTML;
 window.settingsTilesHTML=function(){return base()+
 '<div class="set g"><span>📈 سود واقعی مغازه و VPN</span><button class="btn s" data-bt="profit">گزارش</button></div>'+
 '<div class="set g"><span>🏦 مغایرت‌گیری بانکی</span><button class="btn s" data-bt="reconcile-open">بررسی</button></div>'+
 '<div class="set g"><span>🧾 فاکتور و رسید مشتری</span><button class="btn s" data-bt="invoices">ساخت / مشاهده</button></div>'+
 '<div class="set g"><span>⏰ یادآور پرداخت‌های تکراری</span><button class="btn s" data-bt="reminders">مدیریت</button></div>'}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-bt]');if(!b)return;const a=b.dataset.bt;
 if(a==='profit'){e.preventDefault();e.stopImmediatePropagation();profitScreen();return}
 if(a==='reconcile-open'){e.preventDefault();e.stopImmediatePropagation();reconcileScreen();return}
 if(a==='invoices'){e.preventDefault();e.stopImmediatePropagation();invoicesScreen();return}
 if(a==='reminders'){e.preventDefault();e.stopImmediatePropagation();remindersScreen();return}
 if(a==='reconcile'){
  e.preventDefault();e.stopImmediatePropagation();ensure();const account=S.ba.find(x=>String(x.id)===String($('#hesReconAccount')?.value)),actual=n($('#hesReconActual')?.value);
  if(!account||!$('#hesReconActual')?.value||actual<0)return toast('حساب و مانده واقعی معتبر را وارد کن');
  const expected=ledgerBalance(account),diff=actual-expected;
  S.recon.push({id:'recon-'+Date.now(),accountId:account.id,accountName:account.n||account.bank,expected,actual,diff,date:today(),atLabel:new Date().toLocaleString('fa-IR')});
  save();reconcileScreen();toast(diff===0?'مانده‌ها کاملاً منطبق است':'نتیجه مغایرت ثبت شد؛ هیچ تراکنشی تغییر نکرد');
  return;
 }
 if(a==='invoice-create'){
  e.preventDefault();e.stopImmediatePropagation();ensure();const customer=$('#hesInvCustomer')?.value.trim(),description=$('#hesInvDesc')?.value.trim(),amount=n($('#hesInvAmount')?.value),paid=n($('#hesInvPaid')?.value),date=$('#hesInvDate')?.value||today();
  if(!customer||!description||amount<=0||paid<0||paid>amount)return toast('نام مشتری، شرح و مبلغ معتبر لازم است');
  const x={id:'inv-'+Date.now(),no:String(S.invoiceSeq++),customer,phone:$('#hesInvPhone')?.value.trim()||'',description,amount,paid,date,createdAt:new Date().toISOString()};
  S.invoiceProfile={name:$('#hesInvBrand')?.value.trim()||'حسابینو',phone:$('#hesInvBrandPhone')?.value.trim()||'',address:$('#hesInvBrandAddress')?.value.trim()||'',thankYou:$('#hesInvThanks')?.value.trim()||'از اعتماد شما سپاسگزاریم 🌷'};S.invoices.push(x);save();invoicesScreen();toast('فاکتور ذخیره شد؛ برای چاپ دکمه فاکتور را بزن');return;
 }
 if(a==='invoice-print'){
  e.preventDefault();e.stopImmediatePropagation();const x=S.invoices.find(z=>String(z.id)===String(b.dataset.id));if(!x)return;
  const w=window.open('','_blank');if(!w)return toast('اجازه بازشدن پنجره چاپ را فعال کن');w.document.open();w.document.write(invoiceHtml(x));w.document.close();return;
 }
 if(a==='reminder-create'){
  e.preventDefault();e.stopImmediatePropagation();ensure();const title=$('#hesRemTitle')?.value.trim(),amount=n($('#hesRemAmount')?.value),due=$('#hesRemDue')?.value||today(),cadence=$('#hesRemCadence')?.value||'یک‌بار';
  if(!title||amount<=0)return toast('عنوان و مبلغ معتبر را وارد کن');
  S.recurring.push({id:'rem-'+Date.now(),title,amount,due,cadence,createdAt:new Date().toISOString()});save();remindersScreen();toast('یادآور ذخیره شد');return;
 }
 if(a==='reminder-paid'){
  e.preventDefault();e.stopImmediatePropagation();ensure();const x=S.recurring.find(z=>String(z.id)===String(b.dataset.id));if(!x)return;
  if(x.cadence==='یک‌بار')S.recurring=S.recurring.filter(z=>z.id!==x.id);else x.due=addMonth(x.due,x.cadence==='هفتگی'?7:1,x.cadence);
  save();remindersScreen();toast('سررسید بعدی به‌روزرسانی شد');return;
 }
 if(a==='reminder-delete'){
  e.preventDefault();e.stopImmediatePropagation();if(!confirm('این یادآور حذف شود؟'))return;S.recurring=S.recurring.filter(z=>String(z.id)!==String(b.dataset.id));save();remindersScreen();return;
 }
},true);
window.hesabinoProfitData=profitData;
window.hesabinoBankLedgerBalance=ledgerBalance;
})();