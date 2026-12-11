/* Hesabino home refresh: separate personal/shop balances, compact assistant and local bank logos. */
(function(){
'use strict';
if(typeof S.txNotif==='undefined')S.txNotif=true;
if(typeof S.txSound==='undefined')S.txSound=true;
const q=s=>document.querySelector(s);
const slug={
'ملی':'melli','ملت':'mellat','سپه':'sepah','صادرات':'saderat','تجارت':'tejarat','رفاه کارگران':'refah','مسکن':'maskan','کشاورزی':'keshavarzi','پاسارگاد':'pasargad','بلو':'blu','پارسیان':'parsian','سامان':'saman','اقتصاد نوین':'eghtesad-novin','سینا':'sina','شهر':'shahr','آینده':'ayandeh','دی':'day','سرمایه':'sarmayeh','کارآفرین':'karafarin','ایران زمین':'iran-zamin','قوامین':'ghavamin','گردشگری':'gardeshgari','انصار':'ansar','حکمت ایرانیان':'hekmat','مهر ایران':'mehr-iran','توسعه صادرات':'tosee-saderat','توسعه تعاون':'tosee-taavon','پست بانک':'postbank','صنعت و معدن':'sanat-madan','رسالت':'resalat','خاورمیانه':'khavarmianeh','ملل':'melall'
};
function sc(a){return (a.bank==='بلو'||a.bank==='پست بانک'||/بلو|blu|پست بانک|post bank/i.test((a.n||'')+' '+(a.bank||'')))?'shop':(a.scope||'personal')}
function icon(a){
 const name=a.bank||'سایر',s=slug[name],fallback=(name||'بانک').slice(0,4);
 const color=(typeof BK!=='undefined'&&BK[name])?BK[name][0]:'#64748b';
 return '<span class="bankLogoWrap">'+(s?'<img src="./bank-logos/'+s+'.svg" alt="'+name+'" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'grid\'">':'')+'<span class="bankLogoFallback" style="background:'+color+'">'+fallback+'</span></span>';
}
function metrics(scope){
 const A=(S.ba||[]).filter(a=>sc(a)===scope),ids=A.map(a=>a.id);
 const bal=A.reduce((n,a)=>n+(typeof abal==='function'?abal(a):(a.open||0)),0);
 const tx=(S.tx||[]).filter(x=>ids.includes(x.acc));
 const inc=tx.filter(x=>x.k==='inc'&&mk(x.d)===cur).reduce((n,x)=>n+x.a,0);
 const exp=tx.filter(x=>x.k==='exp'&&mk(x.d)===cur).reduce((n,x)=>n+x.a,0);
 return {A,bal,inc,exp};
}
function panel(scope){
 const shop=scope==='shop',m=metrics(scope),title=shop?'حساب مغازه':'حساب شخصی',sub=shop?'موجودی کل حساب‌های مغازه':'موجودی کل حساب‌های شخصی';
 S.homeBankSelected=S.homeBankSelected||{};
 let selected=m.A.find(a=>a.id===S.homeBankSelected[scope])||m.A[0]||null;
 if(selected)S.homeBankSelected[scope]=selected.id;
 const buttons=m.A.map(a=>'<button type="button" class="homeBankPick '+(selected&&selected.id===a.id?'on':'')+'" data-home-bank="'+esc(String(a.id))+'" data-home-scope="'+scope+'">'+icon(a)+'<span>'+esc(String(a.n||a.bank||'حساب بانکی'))+'</span></button>').join('');
 const total=typeof mask==='function'?mask(fa(m.bal)):fa(m.bal);
 const selectedBalance=selected?(typeof abal==='function'?abal(selected):(selected.open||0)):0;
 const bankPanel=selected?'<div class="selectedBankBalance"><div><small>موجودی '+esc(String(selected.bank||selected.n||'حساب انتخاب‌شده'))+'</small><b>'+(typeof mask==='function'?mask(fa(selectedBalance)):fa(selectedBalance))+' <small>تومان</small></b></div>'+icon(selected)+'</div>':'<div class="selectedBankBalance empty">برای نمایش موجودی، حساب بانکی اضافه کنید.</div>';
 return '<div class="heroSlide '+(shop?'shop':'personal')+'"><section class="hero"><div class="row"><b style="font-size:17px">'+title+'</b><small style="opacity:.8">برای جابه‌جایی بکشید</small></div><div class="bal">'+total+' <small>تومان</small></div><div class="sub">'+sub+'</div><div class="stats"><div class="st"><span class="up">▲</span> <span>'+(shop?'واریزی‌ها':'درآمدها')+'</span><b>'+(typeof mask==='function'?mask(fa(m.inc)):fa(m.inc))+'</b><i>تومان · این ماه</i></div><div class="st"><span class="dn">▼</span> <span>'+(shop?'برداشت‌ها':'هزینه‌ها')+'</span><b>'+(typeof mask==='function'?mask(fa(m.exp)):fa(m.exp))+'</b><i>تومان · این ماه</i></div></div><div class="homeBankPicks">'+(buttons||'<small style="opacity:.75">هنوز حسابی در این بخش تعریف نشده است</small>')+'</div>'+bankPanel+'</section></div>';
}
function replaceHome(){
 const app=q('#app');if(!app)return;
 const hero=app.querySelector('.hero');
 if(hero&&!app.querySelector('.accountPager')){
  hero.outerHTML='<div class="accountPager" id="accountPager">'+panel('personal')+panel('shop')+'</div><div class="pagerHint"><i></i><i></i></div>';
 }
 const pager=q('#accountPager');
 if(pager){
  const hint=app.querySelector('.pagerHint');
  pager.onscroll=()=>{if(!hint)return;const idx=Math.round(Math.abs(pager.scrollLeft)/(pager.clientWidth+12));hint.querySelectorAll('i').forEach((el,i)=>el.style.opacity=i===Math.min(1,Math.max(0,idx))?'1':'.35')};
 }
 if(pager&&!app.querySelector('.hesDollarTile')){
  const tile=document.createElement('button');tile.type='button';tile.className='hesDollarTile item g';tile.setAttribute('data-v','px');
  const p=S.px||{};tile.innerHTML='<span class="dollarMark">$</span><span class="dollarText"><small>نرخ دلار</small><b>'+(p.usd?mask(fa(p.usd))+' تومان':'برای دریافت قیمت لمس کنید')+'</b><small>'+(p.t?'آخرین بروزرسانی: '+tstr(p.t):'قیمت آنلاین')+'</small></span><span class="dollarArrow">‹</span>';
  const hint=app.querySelector('.pagerHint');(hint||pager).insertAdjacentElement('afterend',tile);
 }
 const ai=[...app.querySelectorAll('section.item.g')].find(x=>x.textContent.includes('دستیار هوشمند حسابینو'));
 if(ai){
  const today=D(),items=aiDailyItems();
  if(!S.aiDay||S.aiDay.date!==today){S.aiDay={date:today,index:0};save()}
  const idx=((S.aiDay.index||0)%items.length+items.length)%items.length;
  ai.outerHTML='<button class="aiCompact g" data-home-ai="toggle"><span class="spark">✦</span><span class="m"><b>دستیار هوشمند حسابینو</b><small>پیشنهاد روزانه · آفلاین و رایگان</small></span><span class="pill">'+(S.aiOpen?'بستن':'مشاهده')+'</span></button>'+(S.aiOpen?'<section class="aiExpanded g"><div class="row"><small style="color:var(--mu)">پیشنهاد '+(idx+1).toLocaleString('fa-IR')+' از '+items.length.toLocaleString('fa-IR')+'</small><button class="link" data-a="aiNext">پیشنهاد بعدی ↻</button></div><p>'+items[idx]+'</p><button class="btn s" data-a="ana">تحلیل مالی</button></section>':'');
 }
 const oldSum=app.querySelector('.sum.g');
 if(oldSum){
  const inc=sum('inc',cur),exp=sum('exp',cur),net=inc-exp;
  oldSum.outerHTML='<section class="sum g" role="button" tabindex="0" onclick="repSheet(cur)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();repSheet(cur)}" aria-label="باز کردن تحلیل ماهانه" style="padding:13px;margin:12px 0;cursor:pointer"><h3>📊 خلاصه ماه</h3><div class="miniCharts"><div class="miniChart g"><b style="color:var(--gr)">▲ درآمد</b><div style="font-size:16px;font-weight:800;margin-top:6px">'+mask(fa(inc))+'</div><small>تومان</small><div class="bar"><i style="width:'+(inc+exp?inc/(inc+exp)*100:0)+'%;background:var(--gr)"></i></div></div><div class="miniChart g"><b style="color:var(--rd)">▼ هزینه</b><div style="font-size:16px;font-weight:800;margin-top:6px">'+mask(fa(exp))+'</div><small>تومان · مانده '+mask(fa(net))+'</small><div class="bar"><i style="width:'+(inc+exp?exp/(inc+exp)*100:0)+'%;background:var(--rd)"></i></div></div></div></section>';
 }
 const oldChart=app.querySelector('.ch.g');
 if(oldChart){
  const cats={};(S.tx||[]).filter(x=>x.k==='exp'&&mk(x.d)===cur).forEach(x=>{const c=x.cat||'سایر';cats[c]=(cats[c]||0)+x.a});
  const list=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,3),max=Math.max(1,...list.map(x=>x[1]));
  oldChart.outerHTML='<section class="ch g"><div class="row"><h3>هزینه‌های این ماه</h3><small style="color:var(--mu)">دسته‌بندی</small></div>'+(list.length?list.map(([name,value])=>'<div style="margin-top:10px"><div class="row"><small>'+name+'</small><b style="font-size:12px">'+mask(fa(value))+'</b></div><div class="bar"><i style="width:'+(value/max*100)+'%;background:var(--rd)"></i></div></div>').join(''):'<div class="empty" style="padding:12px">هنوز هزینه‌ای ثبت نشده است.</div>')+'</section>';
 }
}
const style=document.createElement('style');
style.textContent='.accountPager{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;margin:0 -1px 14px;padding:1px 1px 5px;direction:rtl}.accountPager::-webkit-scrollbar{display:none}.accountPager>.heroSlide{flex:0 0 100%;min-width:0;scroll-snap-align:center}.heroSlide .hero{height:100%;min-height:290px}.heroSlide.shop .hero{background:linear-gradient(135deg,#063b38 0%,#087e72 54%,#16a68a 100%);box-shadow:0 15px 34px rgba(8,126,114,.2),inset 0 1px 0 rgba(255,255,255,.15)}.heroSlide .stats{margin-top:16px!important}.pagerHint{display:flex;justify-content:center;gap:5px;margin:-5px 0 13px}.pagerHint i{width:6px;height:6px;border-radius:20px;background:var(--mu);opacity:.35}.pagerHint i:first-child{opacity:1;background:var(--pr)}.bankLogoWrap{width:30px;height:30px;flex:none;border-radius:9px;background:#fff;border:1px solid rgba(100,116,139,.14);display:grid;place-items:center;overflow:hidden;padding:3px}.bankLogoWrap img{width:100%;height:100%;object-fit:contain}.bankLogoFallback{display:none;width:100%;height:100%;place-items:center;border-radius:7px;color:#fff;font-size:8px;font-weight:800}.aiCompact{display:flex;align-items:center;gap:10px;padding:13px 14px;margin:12px 0;border:1px solid rgba(47,111,228,.2);background:linear-gradient(135deg,rgba(47,111,228,.10),rgba(124,92,240,.06));width:100%;text-align:right;color:var(--tx)}.aiCompact .spark{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:rgba(47,111,228,.14);font-size:23px;color:var(--pr);flex:none}.aiCompact .m{flex:1}.aiCompact .m b{display:block;font-size:14px}.aiCompact .m small{display:block;color:var(--mu);font-size:11px}.aiExpanded{padding:14px;margin:-4px 0 13px}.aiExpanded p{font-size:13px;line-height:2;margin:0 0 10px}.miniCharts{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0}.miniChart{padding:12px;border-radius:17px}.miniChart b{font-size:13px}.miniChart small{display:block;color:var(--mu);font-size:10px;margin-top:3px}.miniChart .bar{margin:8px 0 0;height:6px}@media(max-width:370px){.heroSlide .hero{padding:17px 14px}.heroSlide .bal{font-size:29px}}';
style.textContent+='.homeBankPicks{display:flex;gap:7px;flex-wrap:wrap;margin-top:13px}.homeBankPick{display:inline-flex;align-items:center;gap:7px;padding:6px 9px;border-radius:13px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.09);color:inherit;font:inherit;font-size:11px}.homeBankPick.on{border-color:rgba(125,205,255,.9);background:rgba(35,119,235,.22);box-shadow:0 0 0 1px rgba(125,205,255,.15)}.selectedBankBalance{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;padding:11px 13px;border:1px solid rgba(255,255,255,.19);border-radius:16px;background:rgba(4,16,43,.18);backdrop-filter:blur(14px)}.selectedBankBalance small{display:block;font-size:10px;opacity:.78}.selectedBankBalance b{display:block;font-size:18px;margin-top:3px}.selectedBankBalance .bankLogoWrap{width:37px;height:37px}.hesDollarTile{display:flex;align-items:center;gap:11px;width:100%;margin:0 0 13px;padding:10px 14px;text-align:right;color:var(--tx);background:linear-gradient(110deg,rgba(20,105,215,.12),rgba(17,183,167,.07));border:1px solid rgba(83,157,236,.18)}.dollarMark{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;background:rgba(39,126,230,.16);color:#4ba4ff;font-size:23px;font-weight:900}.dollarText{display:grid;gap:2px;flex:1}.dollarText small{font-size:10px;color:var(--mu)}.dollarText b{font-size:15px}.dollarArrow{font-size:25px;color:var(--pr)}';document.head.appendChild(style);
const originalRender=render;
render=function(){originalRender();replaceHome()};
const originalBankForm=bankForm;
bankForm=function(a){originalBankForm(a);const old=q('#bscope');if(old)return;const bank=q('#bb');if(!bank)return;const value=(a&&a.scope)||(a&&(a.bank==='بلو'||a.bank==='پست بانک'||/بلو|blu|پست بانک|post bank/i.test(a.n||''))?'shop':'personal');const s=document.createElement('select');s.className='f';s.id='bscope';s.setAttribute('aria-label','نوع حساب');s.innerHTML='<option value="personal">حساب شخصی</option><option value="shop">حساب مغازه</option>';s.value=value;bank.parentNode.insertBefore(s,bank)};
document.addEventListener('click',function(e){
 const bankPick=e.target.closest('[data-home-bank]');
 if(bankPick){S.homeBankSelected=S.homeBankSelected||{};S.homeBankSelected[bankPick.dataset.homeScope||'shop']=bankPick.dataset.homeBank;save();render();return}
 const nt=e.target.closest('[data-home-notif]');if(nt){S.txNotif=!S.txNotif;save();if(S.txNotif){const LN=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications;if(LN)LN.requestPermissions().then(p=>toast(p.display==='granted'?'اعلان‌ها فعال شد':'مجوز اعلان داده نشد')).catch(()=>toast('مجوز اعلان فعال نشد'))}setSheet();return}
 const ns=e.target.closest('[data-home-sound]');if(ns){S.txSound=!S.txSound;save();setSheet();return}
 const ai=e.target.closest('[data-home-ai="toggle"]');
 if(ai){S.aiOpen=!S.aiOpen;save();render();return}
 const btn=e.target.closest('[data-v="bnew"],[data-v="bedit"]');
 if(btn){const id=btn.dataset.i;setTimeout(()=>{const s=q('#bscope');if(s&&id){const a=(S.ba||[]).find(x=>x.id===id);if(a)s.value=sc(a)}},0)}
 const manual=e.target.closest('[data-a="save"]');if(manual){const kind=manual.dataset.k,amount=+dig(document.querySelector('#fa')?.value||'');const title=(document.querySelector('#ft')?.value||'').trim();setTimeout(()=>{if(manual.dataset.i||!amount||!title||(kind!=='inc'&&kind!=='exp'))return;const tx=[...S.tx].reverse().find(x=>x.k===kind&&x.a===amount&&x.t===title);if(tx&&window.hesTxnNotify){const acc=(S.ba||[]).find(a=>a.id===tx.acc);window.hesTxnNotify({dir:kind==='inc'?1:-1,amount,bank:acc?(acc.bank||acc.n):'نقد / بدون حساب',balance:acc&&typeof abal==='function'?abal(acc):null})}},0)}
 const saveBtn=e.target.closest('[data-v="bsave"]');
 if(saveBtn){const scope=(q('#bscope')||{}).value||'personal',id=saveBtn.dataset.i;setTimeout(()=>{const A=S.ba||[],a=id?A.find(x=>x.id===id):A[A.length-1];if(a){a.scope=scope;save();render()}},0)}
},true);

window.hesBankLogo=function(name){
 const s=slug[name],color=(typeof BK!=='undefined'&&BK[name])?BK[name][0]:'#64748b',fallback=String(name||'بانک').slice(0,4);
 return '<div class="ic bankLogoWrap">'+(s?'<img src="./bank-logos/'+s+'.svg" alt="'+name+'" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'grid\'">':'')+'<span class="bankLogoFallback" style="background:'+color+'">'+fallback+'</span></div>';
};
window.hesTxnNotify=function(o){
 try{
  if(S.txNotif===false)return;
  const LN=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications;
  if(!LN)return;
  const plus=o.dir>0,balance=o.balance==null?'':' · مانده '+fa(o.balance)+' تومان';
  LN.schedule({notifications:[{id:Math.max(1,Date.now()%2147483000),title:plus?'😍 واریزی جدید ثبت شد':'☹️ برداشت از حساب ثبت شد',body:(plus?'+':'−')+fa(o.amount||0)+' تومان · '+(o.bank||'حساب بانکی')+balance,...(S.txSound===false?{sound:null}:{}),schedule:{at:new Date(Date.now()+700)}}]}).catch(()=>{});
 }catch(_){}
};
const oldSetSheet=setSheet;
setSheet=function(){
 oldSetSheet();
 const sh=q('#sh');
 if(!sh||sh.querySelector('[data-home-notif]'))return;
 const box=document.createElement('section');
 box.className='item g';box.style.display='block';
 box.innerHTML='<b>اعلان تراکنش‌های بانکی</b><div class="row" style="margin-top:10px"><span>اعلان واریز و برداشت</span><button class="btn s" data-home-notif>'+(S.txNotif===false?'خاموش':'روشن')+'</button></div><div class="row" style="margin-top:8px"><span>صدای اعلان</span><button class="btn s" data-home-sound>'+(S.txSound===false?'خاموش':'روشن')+'</button></div><small style="display:block;color:var(--mu);margin-top:8px">اعلان پس از ثبت موفق تراکنش در برنامه نمایش داده می‌شود. مجوز اعلان اندروید را فعال کنید.</small>';
 sh.insertBefore(box,sh.firstChild);
};

if(S.txNotif!==false){setTimeout(()=>{const LN=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications;if(LN)LN.checkPermissions().then(p=>{if(p.display!=='granted')LN.requestPermissions()}).catch(()=>{})},1800)}
render();
})();
/* Performance guard: avoid expensive compositing in embedded Android WebView */
(function(){
 const css=document.createElement('style');
 css.id='hesabino-performance-guard';
 css.textContent=`
 .g,.nb,.sheet,.ov,.selectedBankBalance{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
 .logo,.fab,.hero:before,.hero:after,.nb button.on svg,.app>.hero,.app>.tiles,.app>.sum,.app>.ch,.app>.item,.app>.up-h{animation:none!important;transform:none!important}
 body{background-attachment:scroll!important}
 button,.sheet,.ov,.tile,.item{transition:background-color .12s ease,border-color .12s ease,opacity .12s ease!important}
 @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
 `;
 document.head.appendChild(css);
})();
