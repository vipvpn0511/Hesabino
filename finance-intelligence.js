/* Hesabino intelligence pack: radar, cash calendar, comparisons, assistant, goals, encrypted sync, audit and voice entry. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function'||typeof open!=='function')return;
const $=q=>document.querySelector(q),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Math.round(Number(n)||0).toLocaleString('fa-IR')+' تومان',clone=o=>JSON.parse(JSON.stringify(o));
const keys=['tx','ba','tf','vc','vp','vs','vx','ck','cc','goals','archives','audit','budgets','invoices','recon','recurring'];
const ensure=()=>{S.tx=Array.isArray(S.tx)?S.tx:[];['ba','tf','vc','vp','vs','vx','ck','cc','goals','archives','audit','budgets','invoices','recon','recurring'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]})};
const today=()=>D(),month=()=>mk(D()),monthLabel=m=>(months().find(x=>x.m===m)||{}).l||m;
function radar(){
 ensure();const cur=month(),all=S.tx.filter(x=>x.k==='exp'),recent=all.filter(x=>mk(x.d)===cur),prevKeys=months().slice(1,4).map(x=>x.m),cats={};
 recent.forEach(x=>{const c=x.cat||'سایر هزینه‌ها';cats[c]=(cats[c]||0)+(Number(x.a)||0)});
 const warnings=[];
 const dup=new Map();S.tx.forEach(x=>{if(!x||!x.d||!['inc','exp','ins','debt','sav'].includes(x.k))return;const k=[x.k,x.a,String(x.t||'').trim().toLowerCase(),x.d,x.acc||''].join('|');dup.set(k,(dup.get(k)||0)+1)});
 const dn=[...dup.values()].filter(x=>x>1).length;if(dn)warnings.push('تعداد '+dn+' گروه تراکنش مشابه پیدا شد؛ پیش از حذف، موارد را بررسی کن.');
 Object.entries(cats).forEach(([c,v])=>{const hist=prevKeys.map(m=>all.filter(x=>mk(x.d)===m&&(x.cat||'سایر هزینه‌ها')===c).reduce((n,x)=>n+(+x.a||0),0));const avg=hist.reduce((a,b)=>a+b,0)/Math.max(1,hist.length);if(avg>0&&v>avg*1.8)warnings.push('هزینه «'+c+'» این ماه '+money(v)+' است؛ حدود '+Math.round(v/avg*100)+'٪ میانگین سه ماه قبل.')});
 const amounts=recent.map(x=>+x.a||0).filter(x=>x>0).sort((a,b)=>a-b),med=amounts.length?amounts[Math.floor(amounts.length/2)]:0;
 recent.filter(x=>med&&x.a>med*3).forEach(x=>warnings.push('هزینه بزرگ‌تر از حد معمول: '+esc(x.t)+' · '+money(x.a)+'.'));
 open('<h2>رادار مالی</h2><p class="empty">هشدارها با مقایسه داده‌های ثبت‌شده همین دستگاه ساخته می‌شوند؛ مورد مشکوک به معنی خطای قطعی نیست.</p>'+
 (warnings.length?warnings.map(x=>'<div class="item g" style="display:block;margin-bottom:8px">⚠️ '+x+'</div>').join(''):'<div class="item g">هشدار غیرعادی مهمی در داده‌های فعلی پیدا نشد.</div>')+
 '<h3>هزینه‌های این ماه</h3>'+Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([c,v])=>'<div class="item g"><div class="row"><span>'+esc(c)+'</span><b>'+money(v)+'</b></div></div>').join(''));
}
function calendar(){
 ensure();const m=month(),events=[];
 const add=(d,t,a,kind)=>{if(d&&mk(d)===m)events.push({d,t,a,kind})};
 S.tx.forEach(x=>{if(x.k==='ins')add(x.d,'قسط: '+x.t,x.a,'قسط');if(x.k==='debt'&&x.due)add(x.due,(x.s<0?'پرداخت بدهی: ':'دریافت طلب: ')+x.t,Math.max(0,(+x.a||0)-(+x.paid||0)),'بدهی/طلب')});
 (S.ck||[]).forEach(x=>add(x.due||x.d,(x.dir>0?'چک دریافتی: ':'چک پرداختی: ')+(x.n||'بدون عنوان'),x.a,'چک'));
 events.sort((a,b)=>a.d.localeCompare(b.d));
 const body=events.length?events.map(x=>'<div class="item g"><div class="m"><b>'+esc(x.t)+'</b><small>'+esc(jf(x.d,{day:'numeric',month:'long'}))+' · '+x.kind+'</small></div><b>'+money(x.a)+'</b></div>').join(''):'<div class="empty">برای این ماه سررسید ثبت‌شده‌ای پیدا نشد.</div>';
 open('<h2>تقویم جریان نقدینگی</h2><p class="empty">'+esc(monthLabel(m))+' · اقساط، بدهی‌ها و چک‌های ثبت‌شده</p>'+body+
 '<div class="item g" style="display:block"><small>اقساط و تعهدات آینده نزدیک</small><b style="display:block">'+money(events.filter(x=>x.kind!=='دریافت طلب').reduce((n,x)=>n+(+x.a||0),0))+'</b></div>');
}
function comparison(){
 const cur=month(),p=prevKey(),sum=(k,m)=>S.tx.filter(x=>x.k===k&&mk(x.d)===m).reduce((n,x)=>n+(+x.a||0),0);
 const ci=sum('inc',cur),ce=sum('exp',cur),pi=sum('inc',p),pe=sum('exp',p);
 const delta=(a,b)=>b?Math.round((a-b)/b*100):null;
 const row=(name,a,b)=>'<div class="item g" style="display:block"><b>'+name+'</b><div class="row"><span>این ماه</span><b>'+money(a)+'</b></div><div class="row"><span>ماه قبل</span><b>'+money(b)+'</b></div><small style="color:var(--mu)">'+(delta(a,b)===null?'مبنای مقایسه وجود ندارد':(delta(a,b)>0?'+':'')+delta(a,b).toLocaleString('fa-IR')+'٪ نسبت به ماه قبل')+'</small></div>';
 open('<h2>مقایسه ماهانه</h2><p class="empty">'+esc(monthLabel(cur))+' در برابر '+esc(monthLabel(p))+'</p>'+row('درآمد',ci,pi)+row('هزینه',ce,pe)+row('مانده درآمد منهای هزینه',ci-ce,pi-pe)+
 '<p class="empty">این گزارش از دفتر بانکی حسابینو محاسبه شده؛ گردش پنل VPN جدا باقی می‌ماند.</p>');
}
function goals(){
 ensure();const list=S.goals;
 const rows=list.length?list.map(g=>{const pct=Math.min(100,Math.round((+g.saved||0)/Math.max(1,+g.target||1)*100));return '<div class="item g" style="display:block"><div class="row"><b>'+esc(g.name)+'</b><b>'+pct.toLocaleString('fa-IR')+'٪</b></div><div style="height:7px;border-radius:8px;background:var(--gl);overflow:hidden;margin:8px 0"><i style="display:block;width:'+pct+'%;height:100%;background:var(--pr)"></i></div><small>'+money(g.saved)+' از '+money(g.target)+'</small><div class="row" style="margin-top:8px"><input class="f" style="margin:0;max-width:145px" inputmode="numeric" id="goaladd-'+g.id+'" placeholder="افزودن مبلغ"><button class="btn s" data-fi="goal-add" data-id="'+g.id+'">افزودن</button><button class="btn s" data-fi="goal-del" data-id="'+g.id+'" style="background:var(--rd)">حذف</button></div></div>'}).join(''):'<div class="empty">هنوز هدفی تعریف نشده است.</div>';
 open('<h2>هدف‌های پس‌انداز</h2><div class="item g" style="display:block"><input class="f" id="goalname" placeholder="نام هدف؛ مثلاً خرید دستگاه تعمیرات"><input class="f" id="goaltarget" inputmode="numeric" placeholder="مبلغ هدف به تومان"><button class="btn" data-fi="goal-create">ساخت هدف</button></div>'+rows+
 '<p class="empty">مبالغ این بخش برای پیگیری هدف‌اند و به‌تنهایی تراکنش بانکی یا هزینه/درآمد جدید ایجاد نمی‌کنند.</p>');
}
function auditView(){
 ensure();const list=S.audit.slice().reverse();
 open('<h2>دفتر حسابرسی</h2><p class="empty">تاریخچه ایجاد، ویرایش و حذف تراکنش‌های دفتر اصلی از زمان فعال‌شدن این قابلیت در همین دستگاه ثبت می‌شود.</p>'+
 (list.length?list.map(x=>'<div class="item g" style="display:block"><div class="row"><b>'+esc(x.action)+'</b><small>'+esc(new Date(x.at).toLocaleString('fa-IR'))+'</small></div><b>'+esc(x.title||'بدون عنوان')+'</b><small style="display:block">'+esc(x.detail||'')+'</small></div>').join(''):'<div class="empty">هنوز رویدادی ثبت نشده است.</div>'));
}
const chatHistory=[];
function answer(q){
 const t=String(q||'').toLowerCase(),tx=S.tx||[],cur=month(),inc=tx.filter(x=>x.k==='inc'&&mk(x.d)===cur).reduce((n,x)=>n+(+x.a||0),0),exp=tx.filter(x=>x.k==='exp'&&mk(x.d)===cur).reduce((n,x)=>n+(+x.a||0),0);
 if(/بیشترین|بزرگ.?ترین|سنگین.?ترین/.test(t)){const x=tx.filter(x=>x.k==='exp'&&mk(x.d)===cur).sort((a,b)=>b.a-a.a)[0];return x?'بزرگ‌ترین هزینه این ماه «'+x.t+'» به مبلغ '+money(x.a)+' بوده است.':'هزینه‌ای برای این ماه ثبت نشده است.'}
 if(/قسط|سررسید|موعد/.test(t)){const due=tx.filter(x=>x.k==='ins'&&x.d>=D()).sort((a,b)=>a.d.localeCompare(b.d)).slice(0,5);return due.length?'سررسیدهای پیش رو: '+due.map(x=>x.t+' ('+jf(x.d,{day:'numeric',month:'long'})+') · '+money(x.a)).join('؛ '):'قسط آینده‌ای در دفتر ثبت نشده است.'}
 if(/هزینه|خرج/.test(t)&&/ماه|این ماه|امروز/.test(t))return 'جمع هزینه‌های این ماه: '+money(exp)+'.';
 if(/درآمد|فروش|دریافت/.test(t)&&/ماه|این ماه|امروز/.test(t))return 'جمع درآمدهای این ماه: '+money(inc)+'.';
 if(/مانده|سود|خالص/.test(t))return 'مانده درآمد منهای هزینه دفتر بانکی این ماه: '+money(inc-exp)+'. پنل VPN جداگانه محاسبه می‌شود.';
 if(/موجودی|حساب/.test(t)){const balance=tx.filter(x=>x.k==='inc').reduce((n,x)=>n+(+x.a||0),0)-tx.filter(x=>x.k==='exp').reduce((n,x)=>n+(+x.a||0),0)+(S.ba||[]).reduce((n,x)=>n+(+x.open||0),0);return 'برآورد خالص ثبت‌شده در دفتر بانکی: '+money(balance)+'. برای موجودی قطعی، مانده هر بانک را با صورت‌حساب تطبیق بده.'}
 if(/vpn|فیلترشکن/.test(t)){const sales=S.vs||[],costs=S.vx||[];return 'دفتر مستقل VPN: فروش ثبت‌شده '+money(sales.filter(x=>mk(x.d)===cur).reduce((n,x)=>n+(+x.sale||0),0))+'؛ هزینه جانبی '+money(costs.filter(x=>mk(x.d)===cur).reduce((n,x)=>n+(+x.a||0),0))+'.'}
 return 'می‌توانی بپرسی: درآمد این ماه چقدر است؟ بیشترین هزینه‌ام چیست؟ چه قسط‌هایی دارم؟ مانده ثبت‌شده چقدر است؟';
}
function assistant(){
 open('<h2>دستیار مالی حسابینو</h2><p class="empty">پاسخ‌ها با داده‌های ذخیره‌شده روی همین دستگاه و بدون API پولی تولید می‌شوند.</p><div id="finchat" class="item g" style="display:block;min-height:110px;max-height:40vh;overflow:auto">'+chatHistory.map(x=>'<div style="margin:7px 0"><small>'+x.role+'</small><div>'+esc(x.text)+'</div></div>').join('')+'</div><textarea class="f" id="finquestion" rows="2" placeholder="مثلاً این ماه چقدر هزینه کردم؟"></textarea><button class="btn" data-fi="ask">پرسیدن سؤال</button>');
}
function ask(){const q=$('#finquestion')?.value?.trim();if(!q)return;chatHistory.push({role:'شما',text:q},{role:'حسابینو',text:answer(q)});if(chatHistory.length>20)chatHistory.splice(0,2);assistant();}
function parseAmount(text){
 const m=String(text).match(/([0-9۰-۹٠-٩][0-9۰-۹٠-٩,٬،.]*)\s*(میلیارد|میلیون|هزار)?/);
 if(!m)return 0;const digits=m[1].replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[,٬،.]/g,'').replace(/\D/g,'');
 const n=Number(digits);return Math.round(n*(m[2]==='میلیارد'?1e9:m[2]==='میلیون'?1e6:m[2]==='هزار'?1e3:1));
}
function naturalEntry(){
 open('<h2>ثبت با متن یا صدا</h2><p class="empty">مثال: «امروز ۸۰۰ هزار تومان بابت خرید قطعات هزینه کردم»</p><textarea class="f" id="naturaltext" rows="3" placeholder="شرح و مبلغ را بنویس یا با میکروفون بگو"></textarea><div class="row"><button class="btn s" data-fi="voice" style="flex:1">🎙️ گفتار به متن</button><button class="btn" data-fi="parse" style="flex:1">بررسی و ادامه</button></div><p class="empty">ثبت نهایی بعد از بررسی فرم درآمد/هزینه و لمس ذخیره انجام می‌شود. تشخیص گفتار به پشتیبانی مرورگر و دستگاه وابسته است.</p>');
}
function parseNatural(){
 const text=$('#naturaltext')?.value?.trim()||'',amount=parseAmount(text);
 if(!text||!amount)return toast('شرح و مبلغ قابل تشخیص نیست');
 const inc=/درآمد|دریافت|فروش|واریز/.test(text),exp=/هزینه|خرج|خرید|پرداخت|برداشت/.test(text);
 if(inc===exp)return toast('نوع تراکنش روشن نیست؛ واژه درآمد یا هزینه را مشخص کن');
 const title=text.replace(/امروز|دیروز|پریروز|تومان|تومن|ریال|درآمد|هزینه|خرج|دریافت|فروش|واریز|خرید|پرداخت|برداشت/g,' ').replace(/[0-9۰-۹٠-٩,٬،.]+\s*(میلیارد|میلیون|هزار)?/g,' ').replace(/\s+/g,' ').trim()||'ثبت از متن';
 addSheet(inc?'inc':'exp');if($('#ft'))$('#ft').value=title.slice(0,60);if($('#fa'))$('#fa').value=String(amount);toast('اطلاعات تشخیص داده شد؛ بررسی و ذخیره کن');
}
function voice(){
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;if(!API)return toast('تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود');
 try{const r=new API();r.lang='fa-IR';r.interimResults=false;r.maxAlternatives=1;r.onresult=e=>{if($('#naturaltext'))$('#naturaltext').value=e.results[0][0].transcript};r.onerror=()=>toast('تشخیص صدا انجام نشد');r.start()}catch(_){toast('فعال‌سازی میکروفون ممکن نشد')}
}
const syncKeys=['tx','ba','tf','vc','vp','vs','vx','ck','cc','goals','archives','audit','invoices','recon','recurring'];
function b64(bytes){let s='';bytes.forEach(x=>s+=String.fromCharCode(x));return btoa(s)}
function un64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function derive(pass,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function exportSync(){
 const pass=$('#syncpass')?.value||'';if(pass.length<8)return toast('رمز همگام‌سازی حداقل ۸ نویسه باشد');
 try{ensure();const data={format:'hesabino-secure-sync-v1',createdAt:new Date().toISOString(),data:Object.fromEntries(syncKeys.map(k=>[k,clone(S[k]||[])])),meta:{invoiceProfile:clone(S.invoiceProfile||{}),invoiceSeq:Number(S.invoiceSeq)||1001}},salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await derive(pass,salt),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(data))),file={format:'hesabino-encrypted-v1',salt:b64(salt),iv:b64(iv),cipher:b64(new Uint8Array(cipher))};
 const blob=new Blob([JSON.stringify(file)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hesabino-secure-sync.json';a.click();URL.revokeObjectURL(url);toast('فایل همگام‌سازی رمزگذاری‌شده ساخته شد');
 }catch(e){toast('ساخت فایل امن ممکن نشد؛ مرورگر باید از رمزنگاری امن پشتیبانی کند')}
}
async function importSync(file){
 const pass=$('#syncpass')?.value||'';if(pass.length<8)return toast('همان رمز همگام‌سازی را وارد کن');
 try{const env=JSON.parse(await file.text());if(env.format!=='hesabino-encrypted-v1')throw Error('format');const key=await derive(pass,un64(env.salt)),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(env.iv)},key,un64(env.cipher)),pkg=JSON.parse(new TextDecoder().decode(plain));if(pkg.format!=='hesabino-secure-sync-v1'||!pkg.data?.tx)throw Error('data');
 if(!confirm('اطلاعات فایل به داده‌های فعلی اضافه می‌شود؛ داده‌های موجود حذف نمی‌شوند. ادامه می‌دهید؟'))return;
 ensure();let added=0,conflicts=0;
 for(const k of syncKeys){if(!Array.isArray(pkg.data[k]))continue;S[k]=Array.isArray(S[k])?S[k]:[];for(const item of pkg.data[k]){const id=item&&item.id;if(id==null){S[k].push({...item,id:'sync-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)});added++;continue}const old=S[k].find(x=>String(x.id)===String(id));if(!old){S[k].push(clone(item));added++}else if(JSON.stringify(old)!==JSON.stringify(item)){conflicts++;}}}
 if(pkg.meta?.invoiceProfile&&!S.invoiceProfile)S.invoiceProfile=clone(pkg.meta.invoiceProfile);S.invoiceSeq=Math.max(Number(S.invoiceSeq)||1001,Number(pkg.meta?.invoiceSeq)||1001);
 save();render();toast('همگام‌سازی انجام شد؛ '+added+' مورد افزوده شد'+(conflicts?' · '+conflicts+' مورد هم‌ شناسه نیازمند بررسی':''));
 }catch(e){toast('رمز اشتباه است یا فایل همگام‌سازی معتبر نیست')}
}
function syncScreen(){
 open('<h2>همگام‌سازی امن دستگاه‌ها</h2><p class="empty">این نسخه همگام‌سازی ابری ندارد؛ فایل رمزگذاری‌شده را از یک دستگاه صادر و در دستگاه دیگر وارد کن. رمز را در هر دو دستگاه یکسان وارد کن.</p><input class="f" id="syncpass" type="password" placeholder="رمز مشترک حداقل ۸ نویسه"><div class="row"><button class="btn" data-fi="sync-export" style="flex:1">خروجی رمزگذاری‌شده</button><button class="btn s" data-fi="sync-pick" style="flex:1">ورود فایل</button></div><input id="syncfile" type="file" accept=".json,application/json" hidden><small class="empty">رمز روی سرور ارسال نمی‌شود. فایل بدون رمز صحیح قابل خواندن نیست. همگام‌سازی، رکوردهای جدید را اضافه می‌کند و موارد دارای شناسه یکسان و محتوای متفاوت را خودکار بازنویسی نمی‌کند.</small>');
}
function auditCapture(e){
 const b=e.target.closest('button');if(!b)return;
 let before;try{before=clone(S.tx||[])}catch(_){return}
 Promise.resolve().then(()=>{
  try{
   const after=S.tx||[],map=new Map(before.map(x=>[String(x.id),x])),now=new Map(after.map(x=>[String(x.id),x]));
   const events=[];
   for(const [id,x] of now){const old=map.get(id);if(!old)events.push({action:'ایجاد تراکنش',title:x.t,detail:money(x.a)+' · '+(x.k==='inc'?'درآمد':x.k==='exp'?'هزینه':x.k),id});else if(JSON.stringify(old)!==JSON.stringify(x))events.push({action:'ویرایش تراکنش',title:x.t,detail:money(x.a)+' · '+(x.k==='inc'?'درآمد':x.k==='exp'?'هزینه':x.k),id})}
   for(const [id,x] of map)if(!now.has(id))events.push({action:'حذف تراکنش',title:x.t,detail:money(x.a)+' · '+(x.k==='inc'?'درآمد':x.k==='exp'?'هزینه':x.k),id});
   if(events.length){ensure();events.forEach(x=>S.audit.push({...x,at:new Date().toISOString()}));S.audit=S.audit.slice(-300);save()}
  }catch(_){}
 });
}
document.addEventListener('click',auditCapture,true);
if(typeof window.settingsTilesHTML==='function'){
 const old=window.settingsTilesHTML;
 window.settingsTilesHTML=function(){return old()+
 '<div class="set g"><span>🚨 رادار مالی</span><button class="btn s" data-fi="radar">بررسی</button></div>'+
 '<div class="set g"><span>🗓️ تقویم جریان نقدینگی</span><button class="btn s" data-fi="calendar">باز کردن</button></div>'+
 '<div class="set g"><span>📊 مقایسه هوشمند ماه‌ها</span><button class="btn s" data-fi="compare">مقایسه</button></div>'+
 '<div class="set g"><span>🤖 دستیار گفت‌وگویی مالی</span><button class="btn s" data-fi="assistant">پرسش</button></div>'+
 '<div class="set g"><span>🎯 هدف‌های پس‌انداز</span><button class="btn s" data-fi="goals">مدیریت</button></div>'+
 '<div class="set g"><span>🔐 همگام‌سازی امن دستگاه‌ها</span><button class="btn s" data-fi="sync">مدیریت</button></div>'+
 '<div class="set g"><span>📚 دفتر حسابرسی</span><button class="btn s" data-fi="audit">مشاهده</button></div>'+
 '<div class="set g"><span>🎙️ ثبت با متن یا صدا</span><button class="btn s" data-fi="natural">شروع</button></div>';};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fi]');if(!b)return;const a=b.dataset.fi;
 if(['radar','calendar','compare','assistant','goals','sync','audit','natural'].includes(a)){e.preventDefault();e.stopImmediatePropagation();({radar,calendar,compare,assistant,goals,sync:syncScreen,audit:auditView,natural:naturalEntry}[a])()}
 else if(a==='goal-create'){e.preventDefault();e.stopImmediatePropagation();const name=$('#goalname')?.value.trim(),target=parseAmount($('#goaltarget')?.value||'');if(!name||!target)return toast('نام و مبلغ هدف را وارد کن');ensure();S.goals.push({id:'goal-'+Date.now(),name,target,saved:0,createdAt:new Date().toISOString()});save();goals()}
 else if(a==='goal-add'){e.preventDefault();e.stopImmediatePropagation();const g=S.goals.find(x=>x.id===b.dataset.id),n=parseAmount($('#goaladd-'+b.dataset.id)?.value||'');if(!g||!n)return toast('مبلغ معتبر وارد کن');g.saved=(+g.saved||0)+n;save();goals()}
 else if(a==='goal-del'){e.preventDefault();e.stopImmediatePropagation();if(confirm('این هدف حذف شود؟')){S.goals=S.goals.filter(x=>x.id!==b.dataset.id);save();goals()}}
 else if(a==='ask'){e.preventDefault();e.stopImmediatePropagation();ask()}
 else if(a==='parse'){e.preventDefault();e.stopImmediatePropagation();parseNatural()}
 else if(a==='voice'){e.preventDefault();e.stopImmediatePropagation();voice()}
 else if(a==='sync-export'){e.preventDefault();e.stopImmediatePropagation();exportSync()}
 else if(a==='sync-pick'){e.preventDefault();e.stopImmediatePropagation();$('#syncfile')?.click()}
});
document.addEventListener('change',e=>{if(e.target.id==='syncfile'&&e.target.files?.[0])importSync(e.target.files[0])});
// Floating entry point for the existing offline finance assistant.
try{if(!document.getElementById('hes-fin-assistant-fab')){const st=document.createElement('style');st.textContent='#hes-fin-assistant-fab{position:fixed;left:16px;bottom:calc(94px + env(safe-area-inset-bottom,0px));z-index:40;border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:11px 15px;background:linear-gradient(135deg,#193a78,#315fe8);color:#fff;font:700 12px Vazirmatn,Tahoma,sans-serif;box-shadow:0 8px 24px rgba(30,75,180,.28);display:flex;align-items:center;gap:7px}#hes-fin-assistant-fab:active{transform:scale(.97)}@media(min-width:700px){#hes-fin-assistant-fab{left:calc(50% - 260px)}}';document.head.appendChild(st);const b=document.createElement('button');b.id='hes-fin-assistant-fab';b.type='button';b.innerHTML='<span aria-hidden="true">✦</span><span>دستیار مالی</span>';b.setAttribute('aria-label','باز کردن دستیار مالی حسابینو');b.addEventListener('click',()=>assistant());document.body.appendChild(b)}}catch(_){/* Optional UI enhancement. */}
})();