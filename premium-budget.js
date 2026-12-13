/* Hesabino Premium budget center — local, backward-compatible. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function'||typeof open!=='function')return;
const $=q=>document.querySelector(q);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Math.round(Number(n)||0).toLocaleString('fa-IR')+' تومان';
const ensure=()=>{S.tx=Array.isArray(S.tx)?S.tx:[];S.budgets=Array.isArray(S.budgets)?S.budgets:[]};
const currentMonth=()=>mk(D());
const monthName=m=>(typeof months==='function'?(months().find(x=>x.m===m)||{}).l:null)||m;
const spent=(m,c)=>S.tx.filter(x=>x.k==='exp'&&mk(x.d)===m&&(x.cat||'سایر هزینه‌ها')===c).reduce((n,x)=>n+(Number(x.a)||0),0);
const safeId=()=> 'budget-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
function render(){
 ensure();
 const m=currentMonth(),rows=S.budgets.filter(x=>x.month===m);
 const total=rows.reduce((n,x)=>n+(+x.limit||0),0),used=rows.reduce((n,x)=>n+spent(m,x.cat),0);
 const body=rows.length?rows.map(x=>{
  const s=spent(m,x.cat),lim=Math.max(0,+x.limit||0),pct=lim?Math.min(100,Math.round(s/lim*100)):0,over=s>lim;
  const color=over?'var(--rd)':pct>=80?'var(--or)':'var(--gr)';
  return '<div class="item g" style="display:block"><div class="row"><b>'+esc(x.cat)+'</b><button class="x" data-pb="delete" data-id="'+esc(x.id)+'" aria-label="حذف بودجه">✕</button></div><div class="row" style="margin-top:8px"><small>هزینه‌شده</small><b>'+money(s)+'</b></div><div style="height:8px;border-radius:8px;background:var(--gl);overflow:hidden;margin:8px 0"><i style="display:block;width:'+pct+'%;height:100%;background:'+color+'"></i></div><div class="row"><small>سقف: '+money(lim)+'</small><b style="color:'+color+'">'+(over?'بیش از سقف · '+money(s-lim):'باقی‌مانده · '+money(lim-s))+'</b></div><small style="color:var(--mu)">'+pct.toLocaleString('fa-IR')+'٪ مصرف بودجه</small></div>';
 }).join(''):'<div class="empty">برای این ماه هنوز بودجه‌ای تعریف نشده است.</div>';
 const cats=[...new Set(S.tx.filter(x=>x.k==='exp').map(x=>x.cat||'سایر هزینه‌ها'))].sort();
 open('<h2>بودجه‌بندی ماهانه</h2><p class="empty">'+esc(monthName(m))+' · محاسبه بر اساس هزینه‌های دفتر اصلی حسابینو</p>'+
 '<div class="item g" style="display:block"><div class="row"><span>مجموع سقف بودجه‌ها</span><b>'+money(total)+'</b></div><div class="row"><span>هزینه در دسته‌های بودجه‌بندی‌شده</span><b>'+money(used)+'</b></div><div class="row"><span>مانده کل بودجه</span><b style="color:'+(total-used<0?'var(--rd)':'var(--gr)')+'">'+money(total-used)+'</b></div></div>'+
 '<div class="item g" style="display:block"><b>تعریف بودجه جدید</b><input class="f" id="pb-cat" list="pb-cats" maxlength="50" placeholder="دسته هزینه؛ مثلاً خوراک یا قطعات"><datalist id="pb-cats">'+cats.map(c=>'<option value="'+esc(c)+'"></option>').join('')+'</datalist><input class="f" id="pb-limit" inputmode="numeric" placeholder="سقف ماهانه به تومان"><button class="btn" data-pb="add">ذخیره بودجه این ماه</button></div>'+
 '<h3>بودجه‌های تعریف‌شده</h3>'+body+
 '<div class="row" style="gap:8px;margin:10px 0"><button class="btn s" style="flex:1" data-pb="report">گزارش این ماه</button><button class="btn s" style="flex:1" data-pb="csv">خروجی CSV</button></div>'+
 '<p class="empty">هشدار ۸۰٪ و عبور از سقف در اعلان‌ها نیز نمایش داده می‌شود. بودجه خودش تراکنش یا موجودی ایجاد نمی‌کند. هزینه‌های دفتر VPN در این محاسبه وارد نمی‌شوند.</p>');
}
function add(){
 const cat=($('#pb-cat')?.value||'').trim(),raw=($('#pb-limit')?.value||'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)),limit=Number(raw.replace(/[^0-9]/g,''));
 if(!cat||!Number.isSafeInteger(limit)||limit<=0)return toast('دسته هزینه و سقف معتبر را وارد کن');
 ensure();const month=currentMonth(),old=S.budgets.find(x=>x.month===month&&x.cat.toLocaleLowerCase()===cat.toLocaleLowerCase());
 if(old){if(!confirm('برای این دسته در این ماه بودجه وجود دارد. سقف قبلی جایگزین شود؟'))return;old.limit=limit}
 else S.budgets.push({id:safeId(),month,cat,limit,createdAt:new Date().toISOString()});
 save();render();toast('بودجه ذخیره شد');
}
function remove(id){ensure();const x=S.budgets.find(v=>String(v.id)===String(id));if(!x)return;if(!confirm('بودجه «'+x.cat+'» حذف شود؟ تراکنش‌ها حذف نمی‌شوند.'))return;S.budgets=S.budgets.filter(v=>String(v.id)!==String(id));save();render();toast('بودجه حذف شد')}
function reportRows(){
 ensure();const m=currentMonth(),rows=S.budgets.filter(x=>x.month===m).map(x=>{const s=spent(m,x.cat),lim=+x.limit||0;return {cat:x.cat,limit:lim,spent:s,left:lim-s,pct:lim?Math.round(s/lim*100):0}});
 return {m,rows,totalLimit:rows.reduce((n,x)=>n+x.limit,0),totalSpent:rows.reduce((n,x)=>n+x.spent,0)};
}
function reportScreen(){
 const r=reportRows(),body=r.rows.length?r.rows.map(x=>'<div class="item g" style="display:block"><div class="row"><b>'+esc(x.cat)+'</b><b>'+x.pct.toLocaleString('fa-IR')+'٪</b></div><div class="row"><small>سقف</small><b>'+money(x.limit)+'</b></div><div class="row"><small>هزینه</small><b>'+money(x.spent)+'</b></div><div class="row"><small>مانده</small><b style="color:'+(x.left<0?'var(--rd)':'var(--gr)')+'">'+money(x.left)+'</b></div></div>').join(''):'<div class="empty">برای این ماه بودجه‌ای تعریف نشده است.</div>';
 open('<h2>گزارش بودجه ماهانه</h2><p class="empty">'+esc(monthName(r.m))+'</p><div class="item g" style="display:block"><div class="row"><span>مجموع سقف</span><b>'+money(r.totalLimit)+'</b></div><div class="row"><span>هزینه ثبت‌شده</span><b>'+money(r.totalSpent)+'</b></div><div class="row"><span>مانده</span><b>'+money(r.totalLimit-r.totalSpent)+'</b></div></div>'+body+'<div class="row" style="gap:8px"><button class="btn s" style="flex:1" data-pb="csv">دریافت Excel/CSV</button><button class="btn s" style="flex:1" data-pb="print">چاپ / ذخیره PDF</button></div>');
}
function exportCSV(){
 const r=reportRows(),rows=[['ماه',r.m],['دسته هزینه','سقف بودجه','هزینه ثبت‌شده','مانده','درصد مصرف'],...r.rows.map(x=>[x.cat,x.limit,x.spent,x.left,x.pct+'%']),['جمع کل',r.totalLimit,r.totalSpent,r.totalLimit-r.totalSpent,'']];
 const csv='\\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\\r\\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hesabino-budget-'+r.m+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('گزارش CSV آماده شد');
}
function printReport(){
 const r=reportRows(),rows=r.rows.map(x=>'<tr><td>'+esc(x.cat)+'</td><td>'+money(x.limit)+'</td><td>'+money(x.spent)+'</td><td>'+money(x.left)+'</td><td>'+x.pct+'٪</td></tr>').join('');
 const w=window.open('','_blank');if(!w)return toast('مرورگر اجازه بازکردن پنجره چاپ را نداد');
 w.document.write('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>گزارش بودجه حسابینو</title><style>body{font-family:Tahoma,Arial;padding:28px;color:#172033}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border:1px solid #ccd3df;padding:10px;text-align:right}th{background:#edf3fb}.sum{margin:18px 0;line-height:2}</style><h1>گزارش بودجه حسابینو</h1><p>'+esc(monthName(r.m))+'</p><div class="sum">مجموع سقف: '+money(r.totalLimit)+'<br>هزینه ثبت‌شده: '+money(r.totalSpent)+'<br>مانده: '+money(r.totalLimit-r.totalSpent)+'</div><table><thead><tr><th>دسته</th><th>سقف</th><th>هزینه</th><th>مانده</th><th>مصرف</th></tr></thead><tbody>'+rows+'</tbody></table><script>window.onload=()=>window.print()<\\/script></html>');
 w.document.close();
}
function insight(q){
 ensure();const m=currentMonth(),rows=S.tx.filter(x=>x.k==='exp'&&mk(x.d)===m),sum=rows.reduce((n,x)=>n+(+x.a||0),0),groups={};
 rows.forEach(x=>{const c=x.cat||'سایر هزینه‌ها';groups[c]=(groups[c]||0)+(+x.a||0)});
 const sorted=Object.entries(groups).sort((a,b)=>b[1]-a[1]),budgets=S.budgets.filter(x=>x.month===m);
 if(/بودجه|سقف|مانده/.test(q)){
  if(!budgets.length)return 'برای این ماه هنوز بودجه‌ای تعریف نشده است. از بخش بودجه‌بندی، سقف هر دسته را ثبت کن.';
  return budgets.map(b=>{const s=spent(m,b.cat),p=b.limit?Math.round(s/b.limit*100):0;return b.cat+': هزینه '+money(s)+' از '+money(b.limit)+' ('+p+'٪). '+(s>b.limit?'از سقف عبور کرده‌ای.':p>=80?'به ۸۰٪ سقف رسیده‌ای.':'در محدوده بودجه است.')}).join('\n');
 }
 if(/بیشترین|سنگین.?ترین|بزرگ.?ترین/.test(q))return sorted.length?'بیشترین هزینه این ماه در دسته «'+sorted[0][0]+'» با '+money(sorted[0][1])+' بوده است.':'هزینه‌ای در این ماه ثبت نشده است.';
 if(/جمع|کل|چقدر|مجموع/.test(q))return 'جمع هزینه‌های ثبت‌شده این ماه '+money(sum)+' است.';
 if(/قسط|بدهی|طلب|سررسید/.test(q)){
  const due=S.tx.filter(x=>(x.k==='ins'&&x.d>=D())||(x.k==='debt'&&x.due&&x.due>=D())).sort((a,b)=>String(a.d||a.due).localeCompare(String(b.d||b.due))).slice(0,8);
  return due.length?'موارد پیش‌رو: '+due.map(x=>(x.k==='ins'?'قسط ':'بدهی/طلب ')+(x.t||'بدون عنوان')+' · '+money(x.a)+' · '+String(x.due||x.d)).join('؛ '):'قسط یا سررسید آینده‌ای در دفتر ثبت نشده است.';
 }
 return 'می‌توانی بپرسی: «بودجه‌هایم چقدر مصرف شده؟»، «بیشترین هزینه این ماه چیست؟»، «جمع هزینه‌ها چقدر است؟» یا «چه سررسیدهایی دارم؟»';
}
function analyst(){
 open('<h2>تحلیلگر مالی محلی</h2><p class="empty">پاسخ‌ها با داده‌های همین دستگاه و بدون ارسال اطلاعات مالی به سرور یا API بیرونی ساخته می‌شوند.</p><div id="pb-answer" class="item g" style="display:block;min-height:90px">یک سؤال درباره هزینه‌ها، بودجه‌ها یا سررسیدها بپرس.</div><textarea class="f" id="pb-question" rows="2" placeholder="مثلاً بودجه‌هایم چقدر مصرف شده؟"></textarea><button class="btn" data-pb="ask">تحلیل کن</button>');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-pb]');if(!b)return;
 const a=b.dataset.pb;
 if(a==='add'){e.preventDefault();e.stopImmediatePropagation();add()}
 else if(a==='delete'){e.preventDefault();e.stopImmediatePropagation();remove(b.dataset.id)}
 else if(a==='report'){e.preventDefault();e.stopImmediatePropagation();reportScreen()}
 else if(a==='csv'){e.preventDefault();e.stopImmediatePropagation();exportCSV()}
 else if(a==='print'){e.preventDefault();e.stopImmediatePropagation();printReport()}
 else if(a==='ask'){e.preventDefault();e.stopImmediatePropagation();const q=$('#pb-question')?.value?.trim();if(!q)return toast('سؤال را بنویس');const el=$('#pb-answer');if(el)el.textContent=insight(q)}
},true);
if(typeof window.settingsTilesHTML==='function'){
 const base=window.settingsTilesHTML;
 window.settingsTilesHTML=function(){return base()+
 '<div class="set g"><span>🎯 بودجه‌بندی ماهانه</span><button class="btn s" data-pb-open="budget">مدیریت</button></div>'+
 '<div class="set g"><span>🧠 تحلیلگر مالی محلی</span><button class="btn s" data-pb-open="analyst">پرسش</button></div>';};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pb-open]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(b.dataset.pbOpen==='budget')render();else analyst()},true);
/* Add budget threshold alerts to the app's existing notification center. */
try{
 const original=window.alerts;
 if(typeof original==='function'&&!original.__hesBudgetWrapped){
  const wrapped=function(){
   const list=original.apply(this,arguments)||[];
   try{ensure();const m=currentMonth();S.budgets.filter(x=>x.month===m).forEach(x=>{
    const spentNow=spent(m,x.cat),limit=+x.limit||0;if(!limit)return;
    const pct=spentNow/limit*100;if(pct<80)return;
    const over=spentNow>limit,dayKey=D();
    list.push({c:over?'var(--rd)':'var(--or)',t:over?'سقف بودجه «'+esc(x.cat)+'» رد شد':'مصرف بودجه «'+esc(x.cat)+'» به ۸۰٪ رسید',s:money(spentNow)+' از '+money(limit)+' · '+Math.round(pct)+'٪',b:'گزارش',at:'data-pb-open="budget"'});
   })}catch(_){}
   return list;
  };
  wrapped.__hesBudgetWrapped=true;window.alerts=wrapped;
 }
}catch(_){}
window.hesabinoBudgetReport=reportScreen;
window.hesabinoBudgetCenter=render;
})();
